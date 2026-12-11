import express from "express";
import cors from "cors";
import http from "http";
import { Server } from "socket.io";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { Chess } from "chess.js";
import crypto from "crypto";
import pg from "pg";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = process.env.FTB_DATA_DIR || path.join(__dirname, "data");
const DB_FILE = path.join(DATA_DIR, "db.json");
const emptyDB = () => ({ users: [], rooms: [], matches: [] });
let memoryDB = emptyDB();
let saveQueue = Promise.resolve();
let pool = null;
if (process.env.DATABASE_URL) {
  pool = new pg.Pool({
    connectionString: process.env.DATABASE_URL,
    // Supabase pooler connections require TLS. Keep certificate verification enabled where supported.
    ssl: process.env.DATABASE_SSL === "disable" ? false : { rejectUnauthorized: false },
    max: 5,
    idleTimeoutMillis: 30000,
    connectionTimeoutMillis: 15000
  });
} else {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  if (!fs.existsSync(DB_FILE)) fs.writeFileSync(DB_FILE, JSON.stringify(emptyDB(), null, 2));
  memoryDB = JSON.parse(fs.readFileSync(DB_FILE, "utf8"));
}
const readDB = () => memoryDB;
const writeDB = data => {
  memoryDB = data;
  if (pool) {
    // One JSONB document keeps this starter compatible with the existing data model.
    // Writes are serialized to prevent an older snapshot overwriting a newer one.
    const snapshot = JSON.stringify(data);
    saveQueue = saveQueue.then(() => pool.query(
      `INSERT INTO ftbchess_state (id, data, updated_at) VALUES (1, $1::jsonb, NOW())
       ON CONFLICT (id) DO UPDATE SET data = EXCLUDED.data, updated_at = NOW()`, [snapshot]
    )).catch(err => console.error("Supabase kayıt hatası:", err.message));
  } else {
    const tmp = DB_FILE + ".tmp";
    fs.writeFileSync(tmp, JSON.stringify(data, null, 2));
    fs.renameSync(tmp, DB_FILE);
  }
};
async function initializeDatabase() {
  if (!pool) return;
  await pool.query(`CREATE TABLE IF NOT EXISTS ftbchess_state (
    id INTEGER PRIMARY KEY CHECK (id = 1),
    data JSONB NOT NULL DEFAULT '{"users":[],"rooms":[],"matches":[]}'::jsonb,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  )`);
  const result = await pool.query("SELECT data FROM ftbchess_state WHERE id = 1");
  if (result.rows.length) memoryDB = result.rows[0].data;
  else await pool.query("INSERT INTO ftbchess_state (id, data) VALUES (1, $1::jsonb)", [JSON.stringify(emptyDB())]);
  console.log("Supabase PostgreSQL bağlantısı hazır.");
}
const SECRET = process.env.JWT_SECRET || "CHANGE_THIS_SECRET_BEFORE_DEPLOYMENT";
const app = express();
app.use(cors({ origin: true, credentials: true }));
app.use(express.json({ limit: "32kb" }));
const CLIENT_DIR=process.env.FTB_PUBLIC_DIR||path.resolve(__dirname,"../dist");
app.use(express.static(CLIENT_DIR));
const server = http.createServer(app);
const io = new Server(server, { cors: { origin: true, credentials: true } });
const activeRooms = new Map();

function auth(req, res, next) {
  const token = (req.headers.authorization || "").replace(/^Bearer /, "");
  try { req.user = jwt.verify(token, SECRET); next(); }
  catch { res.status(401).json({ error: "Oturum geçersiz. Yeniden giriş yap." }); }
}
function safeUser(u) {
  return { id:u.id, username:u.username, rating:u.rating||1000,
    wins:u.wins||0, losses:u.losses||0, draws:u.draws||0,
    friends:u.friends||[], friendRequests:u.friendRequests||[], createdAt:u.createdAt };
}
function findUser(db,id) { return db.users.find(u=>u.id===id); }
function publicPlayer(u) { return { id:u.id, username:u.username, rating:u.rating||1000 }; }
function roomView(r) { return { code:r.code, status:r.status, host:r.host, guest:r.guest, fen:r.fen, moves:r.moves, createdAt:r.createdAt }; }
function makeCode() {
  let code;
  do { code = "FTB-" + crypto.randomInt(10000,99999); } while(activeRooms.has(code));
  return code;
}
function updateResult(room, chess) {
  if (room.resultSaved || !room.guest) return;
  room.resultSaved = true;
  const db=readDB(), white=findUser(db,room.host.id), black=findUser(db,room.guest.id);
  if (!white || !black) return;
  let result;
  if (chess.isCheckmate()) result = chess.turn()==="w" ? "black" : "white";
  else result = "draw";
  const expectedW=1/(1+Math.pow(10,((black.rating||1000)-(white.rating||1000))/400));
  const expectedB=1-expectedW, k=24;
  const actualW=result==="white"?1:result==="black"?0:0.5, actualB=1-actualW;
  white.rating=Math.max(100,Math.round((white.rating||1000)+k*(actualW-expectedW)));
  black.rating=Math.max(100,Math.round((black.rating||1000)+k*(actualB-expectedB)));
  if(result==="white"){white.wins=(white.wins||0)+1;black.losses=(black.losses||0)+1;}
  else if(result==="black"){black.wins=(black.wins||0)+1;white.losses=(white.losses||0)+1;}
  else {white.draws=(white.draws||0)+1;black.draws=(black.draws||0)+1;}
  db.matches.unshift({id:crypto.randomUUID(),roomCode:room.code,white:publicPlayer(white),black:publicPlayer(black),result,whiteRating:white.rating,blackRating:black.rating,moves:room.moves.slice(),endedAt:new Date().toISOString()});
  db.matches=db.matches.slice(0,5000); writeDB(db);
  room.result=result;
}

app.get("/api/health", (_,res)=>res.json({ok:true,app:"ftbChess API",version:"0.2.0"}));

const coachRateLimits = new Map();
app.post("/api/coach", async (req,res) => {
  const apiKey=process.env.OPENAI_API_KEY;
  if(!apiKey) return res.status(503).json({
    error:"Gerçek AI koçu henüz etkinleştirilmedi. Render Environment bölümüne OPENAI_API_KEY eklenmeli."
  });

  const ip=String(req.headers["x-forwarded-for"]||req.ip||req.socket.remoteAddress||"unknown").split(",")[0].trim();
  const now=Date.now();
  const bucket=coachRateLimits.get(ip)||{startedAt:now,count:0};
  if(now-bucket.startedAt>=60_000){bucket.startedAt=now;bucket.count=0;}
  bucket.count+=1;
  coachRateLimits.set(ip,bucket);
  if(coachRateLimits.size>5000){
    for(const [key,value] of coachRateLimits) if(now-value.startedAt>120_000) coachRateLimits.delete(key);
  }
  if(bucket.count>18) return res.status(429).json({error:"AI koçuna çok sık mesaj gönderildi. Bir dakika sonra tekrar dene."});

  const {fen,question="",mode="chat",moves=[],history=[]}=req.body||{};
  if(typeof fen!=="string"||fen.length>200) return res.status(400).json({error:"Satranç konumu geçersiz."});
  if(typeof question!=="string"||question.length>1200) return res.status(400).json({error:"Soru en fazla 1200 karakter olabilir."});
  if(!Array.isArray(moves)||moves.length>160) return res.status(400).json({error:"Hamle geçmişi geçersiz."});

  let chess;
  try{chess=new Chess(fen);}catch{return res.status(400).json({error:"Geçerli bir FEN satranç konumu gönder."});}
  const moveText=moves
    .filter(move=>typeof move==="string")
    .slice(-80)
    .map((move,index)=>`${index+1}. ${move.slice(0,24)}`)
    .join(" ");
  const recentHistory=Array.isArray(history)
    ? history.slice(-8).filter(item=>
        item&&["user","assistant"].includes(item.role)&&typeof item.content==="string"
      ).map(item=>({
        role:item.role,
        content:item.content.slice(0,1000)
      }))
    : [];
  const legalMoves=chess.moves().slice(0,80);
  const gameStatus=chess.isCheckmate()?"şah mat":
    chess.isDraw()?"berabere":
    chess.isCheck()?"şah çekilmiş":
    "oyun devam ediyor";
  const prompt=[
    "FTBCHESS CANLI SATRANÇ KOÇU",
    `İstenen yanıt biçimi: ${mode==="commentary"?"Hamle yorumu; Türkçe, doğal, en fazla 2 kısa cümle.":"Oyuncunun sorusuna Türkçe ve anlaşılır bir satranç öğretmeni gibi yanıt ver."}`,
    `Mevcut konum FEN: ${chess.fen()}`,
    `Sıra: ${chess.turn()==="w"?"Beyaz":"Siyah"}`,
    `Oyun durumu: ${gameStatus}`,
    `Yasal hamleler: ${legalMoves.join(", ")}`,
    `Hamle geçmişi (SAN): ${moveText||"Henüz hamle yapılmadı"}`,
    `Önceki sohbet:${recentHistory.length?"\n"+recentHistory.map(item=>(item.role==="user"?"Oyuncu: ":"Koç: ")+item.content).join("\n"):" yok"}`,
    `Oyuncunun isteği: ${question.trim()||"Son konumu kısaca yorumla."}`,
    "Kurallar: FEN ve yasal hamle listesini gerçek konum olarak kabul et. Tahtada olmayan taş, oynanmamış hamle veya kesin olmayan taktik uydurma. Geçerli hamle önereceksen yalnızca verilen yasal hamlelerden seç. Stockfish motoru konumsal hamleyi ayrı hesaplar; sen açıklama, plan, taktik fikir ve öğretici geri bildirim sun. Bilmediğin veya kesin çıkaramadığın şeyi açıkça belirt. Yanıtı Türkçe ver."
  ].join("\n\n");

  try{
    const response=await fetch("https://api.openai.com/v1/responses",{
      method:"POST",
      headers:{
        "Authorization":`Bearer ${apiKey}`,
        "Content-Type":"application/json"
      },
      body:JSON.stringify({
        model:process.env.OPENAI_MODEL||"gpt-6-luna",
        instructions:"Sen ftbChess içinde çalışan gerçek bir yapay zekâ satranç koçusun. Kısa, sıcak, öğretici ve dürüst ol. Oyuncuya hamleleri ezberletmek yerine nedenlerini anlat. Her zaman Türkçe yanıt ver.",
        input:prompt,
        max_output_tokens:300,
        store:false
      }),
      signal:AbortSignal.timeout(25000)
    });
    const data=await response.json().catch(()=>({}));
    if(!response.ok){
      const detail=data?.error?.message||"AI hizmeti isteği reddetti.";
      console.error("OpenAI coach API error:",response.status,detail);
      return res.status(response.status===429?429:502).json({
        error:response.status===429
          ?"AI hizmetinin kullanım sınırına ulaşıldı veya kredi gerekiyor. API kullanım ve bakiye ayarlarını kontrol et."
          :"AI koçu şu anda yanıt veremiyor. API anahtarı, model erişimi ve faturalandırmayı kontrol et."
      });
    }
    const answer=(data.output||[])
      .filter(item=>item.type==="message")
      .flatMap(item=>item.content||[])
      .filter(item=>item.type==="output_text"&&typeof item.text==="string")
      .map(item=>item.text)
      .join("\n")
      .trim();
    if(!answer) return res.status(502).json({error:"AI koçu boş yanıt döndürdü. Tekrar dene."});
    res.json({answer,model:data.model||process.env.OPENAI_MODEL||"gpt-6-luna"});
  }catch(err){
    console.error("OpenAI coach request failed:",err.message);
    res.status(504).json({error:"AI koçuna ulaşılamadı. Biraz sonra tekrar dene."});
  }
});
app.post("/api/register", async(req,res)=>{
  const {username,email,password}=req.body||{};
  if(!/^[a-zA-Z0-9_]{3,18}$/.test(username||""))return res.status(400).json({error:"Kullanıcı adı 3-18 karakter olmalı; harf, rakam ve _ kullanılabilir."});
  if(!/^\S+@\S+\.\S+$/.test(email||""))return res.status(400).json({error:"Geçerli bir e-posta adresi gir."});
  if(typeof password!=="string"||password.length<8)return res.status(400).json({error:"Şifre en az 8 karakter olmalı."});
  const db=readDB();
  if(db.users.some(u=>u.username.toLowerCase()===username.toLowerCase()||u.email.toLowerCase()===email.toLowerCase()))return res.status(409).json({error:"Bu kullanıcı adı veya e-posta zaten kayıtlı."});
  const user={id:crypto.randomUUID(),username,email,password:await bcrypt.hash(password,12),rating:1000,wins:0,losses:0,draws:0,friends:[],friendRequests:[],createdAt:new Date().toISOString()};
  db.users.push(user);writeDB(db);
  const token=jwt.sign({id:user.id,username:user.username},SECRET,{expiresIn:"30d"});
  res.json({token,user:safeUser(user)});
});
app.post("/api/login",async(req,res)=>{
  const {login,password}=req.body||{},db=readDB();
  const user=db.users.find(u=>u.username.toLowerCase()===String(login||"").toLowerCase()||u.email.toLowerCase()===String(login||"").toLowerCase());
  if(!user||!await bcrypt.compare(password||"",user.password))return res.status(401).json({error:"Kullanıcı adı/e-posta veya şifre hatalı."});
  const token=jwt.sign({id:user.id,username:user.username},SECRET,{expiresIn:"30d"});
  res.json({token,user:safeUser(user)});
});
app.get("/api/me",auth,(req,res)=>{
  const user=findUser(readDB(),req.user.id);
  if(!user)return res.status(404).json({error:"Kullanıcı bulunamadı."});
  res.json({user:safeUser(user)});
});
app.get("/api/leaderboard",(_,res)=>{
  const users=readDB().users.map(safeUser).sort((a,b)=>b.rating-a.rating).slice(0,100);
  res.json({users});
});
app.get("/api/matches",auth,(req,res)=>{
  const db=readDB(), matches=db.matches.filter(m=>m.white.id===req.user.id||m.black.id===req.user.id).slice(0,100);
  res.json({matches});
});
app.get("/api/friends",auth,(req,res)=>{
  const db=readDB(), me=findUser(db,req.user.id);
  const friends=(me.friends||[]).map(id=>findUser(db,id)).filter(Boolean).map(safeUser);
  const requests=(me.friendRequests||[]).map(id=>findUser(db,id)).filter(Boolean).map(safeUser);
  res.json({friends,requests});
});
app.post("/api/friends/request",auth,(req,res)=>{
  const {username}=req.body||{},db=readDB(),me=findUser(db,req.user.id);
  const target=db.users.find(u=>u.username.toLowerCase()===String(username||"").toLowerCase());
  if(!target)return res.status(404).json({error:"Oyuncu bulunamadı."});
  if(target.id===me.id)return res.status(400).json({error:"Kendine arkadaşlık isteği gönderemezsin."});
  if((me.friends||[]).includes(target.id))return res.status(409).json({error:"Bu oyuncu zaten arkadaşın."});
  target.friendRequests=target.friendRequests||[];
  if(!target.friendRequests.includes(me.id))target.friendRequests.push(me.id);
  writeDB(db);res.json({ok:true,message:"Arkadaşlık isteği gönderildi."});
});
app.post("/api/friends/accept",auth,(req,res)=>{
  const {userId}=req.body||{},db=readDB(),me=findUser(db,req.user.id),other=findUser(db,userId);
  if(!other||!(me.friendRequests||[]).includes(userId))return res.status(404).json({error:"İstek bulunamadı."});
  me.friendRequests=me.friendRequests.filter(id=>id!==userId);me.friends=me.friends||[];other.friends=other.friends||[];
  if(!me.friends.includes(userId))me.friends.push(userId);if(!other.friends.includes(me.id))other.friends.push(me.id);
  writeDB(db);res.json({ok:true});
});
app.post("/api/rooms",auth,(req,res)=>{
  const room={code:makeCode(),host:{id:req.user.id,username:req.user.username},guest:null,fen:new Chess().fen(),moves:[],status:"waiting",createdAt:Date.now(),resultSaved:false};
  activeRooms.set(room.code,room);res.json({room:roomView(room)});
});
app.get("/api/rooms/public",auth,(req,res)=>{
  const rooms=[...activeRooms.values()]
    .filter(room=>room.status==="waiting"&&!room.guest&&room.host.id!==req.user.id)
    .sort((a,b)=>a.createdAt-b.createdAt)
    .map(room=>({
      code:room.code,
      host:{username:room.host.username},
      status:room.status,
      createdAt:room.createdAt
    }));
  res.json({rooms});
});
app.get("/api/rooms/:code",auth,(req,res)=>{
  const room=activeRooms.get(req.params.code.toUpperCase());
  if(!room)return res.status(404).json({error:"Oda bulunamadı veya sunucu yeniden başladı."});
  res.json({room:roomView(room)});
});

io.use((socket,next)=>{
  try{socket.user=jwt.verify(socket.handshake.auth?.token,SECRET);next();}
  catch{next(new Error("AUTH_REQUIRED"));}
});
io.on("connection",socket=>{
  socket.on("room:join",({code}={},ack)=>{
    const room=activeRooms.get(String(code||"").toUpperCase());
    if(!room){
      const message="Oda bulunamadı veya sunucu yeniden başladı.";
      ack?.({ok:false,error:message});
      return socket.emit("room:error",message);
    }
    if(room.host.id!==socket.user.id&&room.guest&&room.guest.id!==socket.user.id){
      const message="Oda dolu.";
      ack?.({ok:false,error:message});
      return socket.emit("room:error",message);
    }
    if(room.host.id!==socket.user.id&&!room.guest){room.guest={id:socket.user.id,username:socket.user.username};room.status="playing";}
    Promise.resolve(socket.join(room.code)).then(()=>{
      io.to(room.code).emit("room:update",roomView(room));
      ack?.({ok:true,room:roomView(room)});
    }).catch(err=>{
      console.error("Odaya katılma hatası:",err);
      ack?.({ok:false,error:"Odaya katılırken bağlantı hatası oluştu."});
    });
  });
  socket.on("game:move",({code,from,to,promotion}={})=>{
    const room=activeRooms.get(String(code||"").toUpperCase());
    if(!room||room.status!=="playing"||room.resultSaved)return;
    const isHost=room.host.id===socket.user.id,isGuest=room.guest?.id===socket.user.id;
    if(!isHost&&!isGuest)return;
    const chess=new Chess(room.fen), whiteTurn=chess.turn()==="w";
    if((whiteTurn&&!isHost)||(!whiteTurn&&!isGuest))return socket.emit("game:error","Sıra rakibinde.");
    try{
      const move=chess.move({from,to,promotion:promotion||"q"});
      if(!move)return;
      room.fen=chess.fen();room.moves.push(move.san);
      if(chess.isGameOver()){room.status="finished";updateResult(room,chess);}
      io.to(room.code).emit("room:update",{...roomView(room),lastMove:move.san,lastMoveFrom:move.from,lastMoveTo:move.to,lastMovePiece:move.piece,lastMoveColor:move.color,lastMovePromotion:move.promotion||null,result:room.result||null});
    }catch{socket.emit("game:error","Geçersiz hamle.");}
  });
  socket.on("game:resign",({code}={})=>{
    const room=activeRooms.get(String(code||"").toUpperCase());
    if(!room||room.status!=="playing"||room.resultSaved)return;
    const isHost=room.host.id===socket.user.id,isGuest=room.guest?.id===socket.user.id;
    if(!isHost&&!isGuest)return;
    const chess=new Chess(room.fen);
    // A resignation is recorded as a decisive result; rating/stat updates share the normal result path.
    chess.load("8/8/8/8/8/8/4k3/4K3 w - - 0 1");
    room.status="finished";room.resignedBy=socket.user.id;
    const db=readDB(),white=findUser(db,room.host.id),black=findUser(db,room.guest.id);
    if(white&&black){
      const winner=isHost?"black":"white",ew=1/(1+Math.pow(10,((black.rating||1000)-(white.rating||1000))/400)),eb=1-ew,k=24;
      white.rating=Math.max(100,Math.round((white.rating||1000)+k*((winner==="white"?1:0)-ew)));
      black.rating=Math.max(100,Math.round((black.rating||1000)+k*((winner==="black"?1:0)-eb)));
      if(winner==="white"){white.wins=(white.wins||0)+1;black.losses=(black.losses||0)+1;}else{black.wins=(black.wins||0)+1;white.losses=(white.losses||0)+1;}
      db.matches.unshift({id:crypto.randomUUID(),roomCode:room.code,white:publicPlayer(white),black:publicPlayer(black),result:winner,whiteRating:white.rating,blackRating:black.rating,moves:room.moves.slice(),endedAt:new Date().toISOString(),resignation:true});
      writeDB(db);room.result=winner;room.resultSaved=true;
    }
    io.to(room.code).emit("room:update",{...roomView(room),result:room.result||null});
  });
  socket.on("room:leave",({code}={})=>{
    const room=activeRooms.get(String(code||"").toUpperCase());
    if(!room)return;
    socket.leave(room.code);
    if(room.guest?.id===socket.user.id){
      room.guest=null;room.status="waiting";room.fen=new Chess().fen();room.moves=[];room.resultSaved=false;room.result=null;
      io.to(room.code).emit("room:update",roomView(room));
    }else if(room.host.id===socket.user.id){
      activeRooms.delete(room.code);
      io.to(room.code).emit("room:error","Oda sahibi odadan ayrıldı; oda kapatıldı.");
    }
  });
  socket.on("room:chat",({code,message}={},ack)=>{
    const room=activeRooms.get(String(code||"").toUpperCase());
    if(!room||!socket.rooms.has(room.code)){
      ack?.({ok:false,error:"Sohbet için önce odaya katılmalısın."});
      return;
    }
    if(typeof message!=="string"){
      ack?.({ok:false,error:"Geçersiz mesaj."});
      return;
    }
    const clean=message.trim().slice(0,300);
    if(!clean){
      ack?.({ok:false,error:"Boş mesaj gönderilemez."});
      return;
    }
    io.to(room.code).emit("room:chat",{username:socket.user.username,message:clean,at:new Date().toISOString()});
    ack?.({ok:true});
  });
});

const PORT=process.env.PORT||3001;
initializeDatabase().then(() => {
  server.listen(PORT,"0.0.0.0",()=>console.log(`ftbChess API hazır: http://localhost:${PORT}`));
}).catch(err => {
  console.error("Veritabanı başlatılamadı:", err);
  process.exit(1);
});
