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
const defaultSettings = () => ({
  maintenanceMode:false, registrationOpen:true, announcementEnabled:false, announcement:"",
  startingRating:200, onlineGamesEnabled:true, publicRoomsEnabled:true, friendsEnabled:true,
  invitesEnabled:true, chatEnabled:true, leaderboardEnabled:true, practiceEnabled:true, aiEnabled:true,
  profileEnabled:true, showOnlinePlayers:true, maxPublicRooms:100, welcomeMessage:""
});
const defaultAnalytics = () => ({ pageViews:0, uniqueVisitors:0, visitorIds:[], daily:{} });
const defaultEconomy = () => ({ winReward:250, drawReward:125, lossReward:50, firstPrize:6000, secondPrize:4000, thirdPrize:3000, fourthPrize:2000, fifthPrize:1500, streak3Reward:100, streak5Reward:225, streak10Reward:450, dailyRewards:[40,60,80,100,140,180,250] });
const defaultMarket = () => [
  {id:"avatar-gold-knight",name:"Altın At",category:"avatar",description:"Altın renkli, özel çizilmiş satranç atı SVG görseli. Profilinde ve maçlarda görünür.",price:900,icon:"🐴",preview:"gold",active:true},
  {id:"avatar-royal-king",name:"Kraliyet Şahı",category:"avatar",description:"Kraliyet moru tonlarında şah SVG görseli. Profilinde ve maçlarda görünür.",price:1350,icon:"👑",preview:"royal",active:true},
  {id:"avatar-neon-queen",name:"Neon Vezir",category:"avatar",description:"Neon pembe vezir SVG görseli. Profilinde ve maçlarda görünür.",price:1650,icon:"💖",preview:"neon",active:true},
  {id:"avatar-silver-rook",name:"Gümüş Kale",category:"avatar",description:"Gümüş renkli kale SVG görseli. Profilinde ve maçlarda görünür.",price:1050,icon:"🏰",preview:"silver",active:true},
  {id:"avatar-ice-bishop",name:"Buz Fili",category:"avatar",description:"Sevimli fil emojisi. Profilinde ve maçlarda görünür.",price:1275,icon:"🐘",preview:"ice",active:true},
  {id:"avatar-crimson-pawn",name:"Kızıl Piyon",category:"avatar",description:"Kırmızı kalp emojisi. Profilinde ve maçlarda görünür.",price:675,icon:"❤️",preview:"crimson",active:true},
  {id:"avatar-emerald-queen",name:"Zümrüt Vezir",category:"avatar",description:"Zümrüt renkli vezir SVG görseli. Profilinde ve maçlarda görünür.",price:1950,icon:"💚",preview:"emerald",active:true},
  {id:"avatar-shadow-knight",name:"Gölge At",category:"avatar",description:"Gölge renkli satranç atı SVG görseli. Profilinde ve maçlarda görünür.",price:1725,icon:"🐈‍⬛",preview:"shadow",active:true},
  {id:"frame-gold",name:"Altın Profil Çerçevesi",category:"frame",description:"Profiline altın çerçeve ekler.",price:1875,icon:"🏅",active:true},
  {id:"frame-diamond",name:"Elmas Profil Çerçevesi",category:"frame",description:"Parlak elmas profil çerçevesi.",price:3750,icon:"💎",active:true},
  {id:"frame-flame",name:"Alev Çerçeve",category:"frame",description:"Kızıl alev efektli profil çerçevesi.",price:3150,icon:"🔥",active:true},
  {id:"frame-ice",name:"Buz Çerçeve",category:"frame",description:"Buz mavisi parıltılı profil çerçevesi.",price:3150,icon:"❄️",active:true},
  {id:"theme-wood",name:"Klasik Ahşap Tahta",category:"board",description:"Sıcak ahşap tonlarında satranç tahtası.",price:1125,icon:"🪵",active:true},
  {id:"theme-neon",name:"Neon Gece Tahtası",category:"board",description:"Neon mavi ve mor satranç tahtası.",price:2625,icon:"🌌",active:true},
  {id:"theme-marble",name:"Mermer Tahta",category:"board",description:"Mermer dokulu özel satranç tahtası.",price:3375,icon:"🏛️",active:true},
  {id:"theme-sunset",name:"Gün Batımı Tahtası",category:"board",description:"Turuncu ve bordo gün batımı renkleri.",price:2850,icon:"🌇",active:true},
  {id:"theme-emerald",name:"Zümrüt Tahta",category:"board",description:"Yeşil tonlarda özel satranç tahtası.",price:3150,icon:"💚",active:true},
  {id:"theme-arctic",name:"Kutup Tahtası",category:"board",description:"Buz ve kar tonlarında satranç tahtası.",price:3150,icon:"🧊",active:true},
  {id:"pieces-crystal",name:"Kristal Taş Seti",category:"pieces",description:"Kristal görünümlü satranç taşları.",price:2250,icon:"🔮",active:true},
  {id:"pieces-royal",name:"Kraliyet Taş Seti",category:"pieces",description:"Klasik kraliyet satranç taşları.",price:3000,icon:"👑",active:true},
  {id:"pieces-obsidian",name:"Obsidyen Taş Seti",category:"pieces",description:"Siyah obsidyen görünümlü taşlar.",price:3600,icon:"🖤",active:true},
  {id:"pieces-silver",name:"Gümüş Taş Seti",category:"pieces",description:"Parlak gümüş görünümlü taşlar.",price:3600,icon:"⚪",active:true},
  {id:"effect-checkmate",name:"Şah Mat Efekti",category:"effect",description:"Şah mat anında özel görsel efekt.",price:2100,icon:"✨",active:true},
  {id:"effect-victory",name:"Zafer Animasyonu",category:"effect",description:"Galibiyet ekranında özel animasyon.",price:2400,icon:"🎉",active:true},
  {id:"effect-check-warning",name:"Şah Uyarı Efekti",category:"effect",description:"Şah çekildiğinde özel uyarı görünümü.",price:1950,icon:"⚡",active:true},
  {id:"effect-streak",name:"Seri Galibiyet Efekti",category:"effect",description:"Galibiyet ekranında seri zafer parıltısı.",price:2925,icon:"🏆",active:true},
  {id:"avatar-aurora-queen",name:"Aurora Vezir",category:"avatar",description:"Kuzey ışıklarından ilham alan turkuaz ve mor tonlarda özel vezir profili.",price:1850,icon:"🌌",preview:"aurora",active:true},
  {id:"avatar-royal-knight",name:"Kraliyet Atı",category:"avatar",description:"Altın yeleli, lacivert zırhlı özel satranç atı profili.",price:1550,icon:"🐎",preview:"royal-knight",active:true},
  {id:"frame-aurora",name:"Kuzey Işıkları Çerçevesi",category:"frame",description:"Profil fotoğrafının çevresinde yeşil-mor aurora parıltısı.",price:3450,icon:"🌈",active:true},
  {id:"frame-royal",name:"Kraliyet Çerçevesi",category:"frame",description:"Altın köşe detayları ve koyu lacivert dış halkayla asil görünüm.",price:3900,icon:"👑",active:true},
  {id:"theme-ocean",name:"Okyanus Tahtası",category:"board",description:"Derin okyanus mavisi ve köpük tonlarında ferah satranç tahtası.",price:2950,icon:"🌊",active:true},
  {id:"theme-rose",name:"Gül Bahçesi Tahtası",category:"board",description:"Gül kurusu ve açık pudra karelerden oluşan zarif tahta.",price:2750,icon:"🌹",active:true},
  {id:"pieces-amethyst",name:"Ametist Taş Seti",category:"pieces",description:"Mor kristal dokulu, ışığı yansıtan özel satranç taşları.",price:3850,icon:"🔮",active:true},
  {id:"pieces-wood",name:"Oyma Ahşap Taş Seti",category:"pieces",description:"El işçiliği hissi veren sıcak ceviz tonlarında taş seti.",price:3200,icon:"🪵",active:true},
  {id:"pieces-duo-aurora",name:"Aurora İkili Taş Seti",category:"pieces",description:"Beyaz taraf için buz mavisi kristal, siyah taraf için gece laciverti taşlardan oluşan tam takım.",price:1800,icon:"🌌",active:true},
  {id:"pieces-duo-royal",name:"Kraliyet İkili Taş Seti",category:"pieces",description:"Beyaz tarafta şampanya altını, siyah tarafta koyu mor ve altın detaylı taşlardan oluşan tam takım.",price:2200,icon:"👑",active:true},
  {id:"pieces-duo-ember",name:"Kor İkili Taş Seti",category:"pieces",description:"Beyaz tarafta bakır ve mercan, siyah tarafta bordo ve koyu kızıl tonlarda iki taraflı takım.",price:1600,icon:"🔥",active:true},
  {id:"effect-lightning",name:"Şimşek Hamle Efekti",category:"effect",description:"Hamle yaptığında kare üzerinde kısa süreli elektrik parıltısı.",price:2600,icon:"⚡",active:true},
  {id:"effect-confetti",name:"Konfeti Zaferi",category:"effect",description:"Kazandığın maçların sonunda renkli konfeti animasyonu.",price:3100,icon:"🎊",active:true},
  {id:"membership-pro-1d",name:"ftb Pro · 1 Gün",category:"membership",tier:"pro",durationDays:1,description:"ftb Pro ayrıcalıkları, 24 saat boyunca.",price:3000,icon:"♟",active:true},
  {id:"membership-pro-7d",name:"ftb Pro · 7 Gün",category:"membership",tier:"pro",durationDays:7,description:"ftb Pro ayrıcalıkları, 7 gün boyunca.",price:10000,icon:"♟",active:true},
  {id:"membership-pro-30d",name:"ftb Pro · 30 Gün",category:"membership",tier:"pro",durationDays:30,description:"ftb Pro ayrıcalıkları, 30 gün boyunca.",price:30000,icon:"♟",active:true},
  {id:"membership-premium-1d",name:"ftb Premium · 1 Gün",category:"membership",tier:"premium",durationDays:1,description:"En üst düzey ftbChess ayrıcalıkları, 24 saat boyunca.",price:6000,icon:"👑",active:true},
  {id:"membership-premium-7d",name:"ftb Premium · 7 Gün",category:"membership",tier:"premium",durationDays:7,description:"En üst düzey ftbChess ayrıcalıkları, 7 gün boyunca.",price:20000,icon:"👑",active:true},
  {id:"membership-premium-30d",name:"ftb Premium · 30 Gün",category:"membership",tier:"premium",durationDays:30,description:"En üst düzey ftbChess ayrıcalıkları, 30 gün boyunca.",price:60000,icon:"👑",active:true}
];
const marketPresentationDescriptions={"avatar-gold-knight":"Altın kaplama hissi veren, ışık yansımaları ve kabartmalı at silüetiyle hazırlanmış özel SVG profil taşı.","avatar-royal-king":"Mor ametist tonlarında, taç detaylı ve metalik gölgeli şah tasarımı.","avatar-neon-queen":"Neon pembe ışık vurguları ve üç uçlu taç formuyla tasarlanmış vezir profili.","avatar-silver-rook":"Fırçalanmış gümüş görünümü, keskin mazgal detayları ve hacimli kale silüeti.","avatar-ice-bishop":"Buz mavisi kristal parlaklığı ve zarif fil silüetiyle özel profil taşı.","avatar-crimson-pawn":"Yakut kırmızısı gövde ve parlak kenar detaylarına sahip piyon tasarımı.","avatar-emerald-queen":"Zümrüt yeşili metalik yüzey ve ışıklı taç detaylarıyla özel vezir profili.","avatar-shadow-knight":"Koyu obsidyen tonları, keskin hatlar ve gölgeli at silüeti.","frame-gold":"Profil taşını çevreleyen altın metal halka, parlak kenar çizgisi ve sıcak ışık halesi.","frame-diamond":"Elmas kesim hissi veren buz mavisi çift halka ve kristal parıltı görünümü.","frame-flame":"Alev tonlarında sıcak dış ışık ve kızıl-turuncu metal çerçeve.","frame-ice":"Buz kristali tonlarında soğuk mavi halka ve ince parlak kontur.","theme-wood":"Doğal ceviz ve akçaağaç tonlarında, yüksek kontrastlı klasik ahşap tahta görünümü.","theme-neon":"Gece mavisi ve elektrik mavisi karelerden oluşan neon satranç tahtası.","theme-marble":"Açık mermer ve arduvaz gri karelerle zarif taş dokulu tahta.","theme-sunset":"Gün batımı turuncusu ve koyu bordo karelerden oluşan sıcak renk paleti.","theme-emerald":"Yumuşak yeşil ve derin zümrüt karelerle dengeli tahta teması.","theme-arctic":"Buz beyazı ve kutup mavisi karelerle ferah, soğuk tonlu tahta.","pieces-crystal":"Kristal cam parlaklığı ve mavi yansımalı taş görünümü.","pieces-royal":"Klasik turnuva taşlarını andıran, altın vurgulu kraliyet görünümü.","pieces-obsidian":"Derin siyah obsidyen yüzey ve çelik kenar ışıkları.","pieces-silver":"Parlak gümüş yüzey, soğuk metal yansımaları ve net taş silüetleri.","effect-checkmate":"Şah mat anında koyu zemin üzerinde altın ışık patlaması ve özel vurgu.","effect-victory":"Galibiyet ekranında mavi-mor enerji halkası ve ışık parçacıkları.","effect-check-warning":"Şah tehdidinde belirgin turuncu-kızıl uyarı parlaması.","effect-streak":"Seri galibiyetlerde altın yıldız ve zafer halesi animasyon teması.",
"membership-pro-1d":"ftb Pro ayrıcalıklarının tamamını 24 saat boyunca açar. Profil rozeti, kişiselleştirme ve Pro özellikleri.",
"membership-pro-7d":"ftb Pro ayrıcalıklarını 7 gün boyunca kullan. Profil rozeti, fotoğraf yükleme ve özel kişiselleştirme.",
"membership-pro-30d":"ftb Pro ayrıcalıklarını 30 gün boyunca kullan. Profil rozeti, fotoğraf yükleme ve özel kişiselleştirme.",
"membership-premium-1d":"ftb Premium'un tüm ayrıcalıklarını 24 saat boyunca açar. GIF profil fotoğrafı ve Premium görünümler dahil.",
"membership-premium-7d":"ftb Premium'un tüm ayrıcalıklarını 7 gün boyunca kullan. GIF profil fotoğrafı ve özel animasyonlar dahil.",
"membership-premium-30d":"ftb Premium'un tüm ayrıcalıklarını 30 gün boyunca kullan. GIF profil fotoğrafı ve özel animasyonlar dahil."};
function ensureEconomyData(db){
  let changed=false;
  if(!db.economy||typeof db.economy!=="object"){db.economy=defaultEconomy();changed=true;}
  else for(const [key,value] of Object.entries(defaultEconomy()))if(Array.isArray(value)?(!Array.isArray(db.economy[key])||db.economy[key].length!==value.length):!Number.isFinite(Number(db.economy[key]))){db.economy[key]=value;changed=true;}
  if(!Array.isArray(db.marketProducts)){db.marketProducts=[];changed=true;}
  for(const product of db.marketProducts){const polishedDescription=marketPresentationDescriptions[product.id];if(polishedDescription&&product.description!==polishedDescription){product.description=polishedDescription;changed=true;}}
  for(const product of defaultMarket()){
    const existing=db.marketProducts.find(item=>item.id===product.id);
    if(!existing){db.marketProducts.push(product);changed=true;}
    else {
      if(product.category==="membership"&&existing.price!==product.price){existing.price=product.price;changed=true;}
      if(!existing.name){existing.name=product.name;changed=true;}
      if(!existing.description){existing.description=product.description;changed=true;}
    }
  }
  if(!db.rewardBalanceMigrationV1){db.economy={...db.economy,...defaultEconomy()};db.rewardBalanceMigrationV1=true;changed=true;}
  if(!db.tournamentPrizeMigrationV2){const previous={firstPrize:1200,secondPrize:800,thirdPrize:500,fourthPrize:300,fifthPrize:200};for(const [key,value] of Object.entries(previous))if(Number(db.economy[key])===value)db.economy[key]=defaultEconomy()[key];db.tournamentPrizeMigrationV2=true;changed=true;}
  if(!db.rewardBoostMigrationV3){const previous={winReward:80,drawReward:40,lossReward:10,firstPrize:3000,secondPrize:2000,thirdPrize:1500,fourthPrize:1000,fifthPrize:750};for(const [key,value] of Object.entries(previous))if(Number(db.economy[key])===value)db.economy[key]=defaultEconomy()[key];db.rewardBoostMigrationV3=true;changed=true;}
  if(!db.matchRewardBoostMigrationV4){const previous={winReward:150,drawReward:75,lossReward:25};for(const [key,value] of Object.entries(previous))if(Number(db.economy[key])===value)db.economy[key]=defaultEconomy()[key];db.matchRewardBoostMigrationV4=true;changed=true;}
  if(!Array.isArray(db.economy.dailyRewards)||db.economy.dailyRewards.length!==7){db.economy.dailyRewards=defaultEconomy().dailyRewards;changed=true;}
  if(!Array.isArray(db.coinTransactions)){db.coinTransactions=[];changed=true;}
  for(const user of db.users||[]){
    if(!Number.isFinite(Number(user.coins))){user.coins=0;changed=true;}
    if(!Array.isArray(user.inventory)){user.inventory=[];changed=true;}
    if(!user.equipped||typeof user.equipped!=="object"){user.equipped={};changed=true;}
  }
  return changed;
}
function addCoins(db,user,amount,type,details={}){
  const value=Math.floor(Number(amount));
  if(!user||!Number.isSafeInteger(value)||value<=0)return false;
  db.coinTransactions=Array.isArray(db.coinTransactions)?db.coinTransactions:[];
  const reference=details.referenceId;
  if(reference&&db.coinTransactions.some(tx=>tx.referenceId===reference&&tx.userId===user.id&&tx.type===type))return false;
  user.coins=Math.max(0,Number(user.coins)||0)+value;
  db.coinTransactions.unshift({id:crypto.randomUUID(),userId:user.id,username:user.username,amount:value,balance:user.coins,type,details,referenceId:reference||null,createdAt:new Date().toISOString()});
  db.coinTransactions=db.coinTransactions.slice(0,10000);
  return true;
}

const emptyDB = () => ({ users: [], rooms: [], matches: [], settings:defaultSettings(), analytics:defaultAnalytics(), adminLogs:[], bugReports:[], tournaments:[] });
function ensureAdminData(db) {
  let changed=false;
  if(!db.settings||typeof db.settings!=="object"){db.settings=defaultSettings();changed=true;}
  else for(const [key,value] of Object.entries(defaultSettings())) if(db.settings[key]===undefined){db.settings[key]=value;changed=true;}
  if(!db.analytics||typeof db.analytics!=="object"){db.analytics=defaultAnalytics();changed=true;}
  if(!Array.isArray(db.adminLogs)){db.adminLogs=[];changed=true;}
  if(!Array.isArray(db.bugReports)){db.bugReports=[];changed=true;}
  if(!Array.isArray(db.userActivity)){db.userActivity=[];changed=true;}
  if(!Array.isArray(db.tournaments)){db.tournaments=[];changed=true;}
  else {
    if(!Number.isFinite(Number(db.analytics.pageViews))){db.analytics.pageViews=0;changed=true;}
    if(!Number.isFinite(Number(db.analytics.uniqueVisitors))){db.analytics.uniqueVisitors=0;changed=true;}
    if(!Array.isArray(db.analytics.visitorIds)){db.analytics.visitorIds=[];changed=true;}
    if(!db.analytics.daily||typeof db.analytics.daily!=="object"){db.analytics.daily={};changed=true;}
  }
  return changed;
}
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
function dedupeDuplicateUsers(db) {
  const users = Array.isArray(db.users) ? db.users : [];
  if (users.length < 2) return false;

  const parent = users.map((_, index) => index);
  const findRoot = index => {
    while (parent[index] !== index) {
      parent[index] = parent[parent[index]];
      index = parent[index];
    }
    return index;
  };
  const unite = (a, b) => {
    const rootA = findRoot(a), rootB = findRoot(b);
    if (rootA !== rootB) parent[rootB] = rootA;
  };
  const identityOwner = new Map();
  users.forEach((user, index) => {
    const username = String(user.username || "").trim().toLowerCase();
    const email = String(user.email || "").trim().toLowerCase();
    // Only merge records when BOTH identity fields match. Shared usernames or
    // emails alone are not enough evidence that two accounts belong together.
    if (!username || !email) return;
    const identity = username + "\\u0000" + email;
    if (identityOwner.has(identity)) unite(index, identityOwner.get(identity));
    else identityOwner.set(identity, index);
  });

  const groups = new Map();
  users.forEach((user, index) => {
    const root = findRoot(index);
    if (!groups.has(root)) groups.set(root, []);
    groups.get(root).push(user);
  });
  if ([...groups.values()].every(group => group.length === 1)) return false;

  const canonicalByRoot = new Map();
  const idMap = new Map();
  for (const [root, group] of groups) {
    const ordered = [...group].sort((a, b) => {
      const aTime = Date.parse(a.createdAt || "") || 0;
      const bTime = Date.parse(b.createdAt || "") || 0;
      return aTime - bTime;
    });
    const canonical = ordered[0];
    canonicalByRoot.set(root, canonical);
    for (const user of group) idMap.set(user.id, canonical.id);
    canonical.rating = Math.max(...group.map(user => Number(user.rating) || 250));
    canonical.wins = group.reduce((sum, user) => sum + (Number(user.wins) || 0), 0);
    canonical.losses = group.reduce((sum, user) => sum + (Number(user.losses) || 0), 0);
    canonical.draws = group.reduce((sum, user) => sum + (Number(user.draws) || 0), 0);
    canonical.createdAt = ordered.find(user => user.createdAt)?.createdAt || canonical.createdAt;
  }

  const canonicalById = new Map([...canonicalByRoot.values()].map(user => [user.id, user]));
  for (const [root, group] of groups) {
    const canonical = canonicalByRoot.get(root);
    const remapUnique = field => [...new Set(group.flatMap(user => Array.isArray(user[field]) ? user[field] : [])
      .map(id => idMap.get(id) || id)
      .filter(id => id && id !== canonical.id))];
    canonical.friends = remapUnique("friends");
    canonical.friendRequests = remapUnique("friendRequests");
  }

  for (const match of (Array.isArray(db.matches) ? db.matches : [])) {
    for (const side of ["white", "black"]) {
      const player = match?.[side];
      if (!player?.id) continue;
      const canonicalId = idMap.get(player.id) || player.id;
      player.id = canonicalId;
      const canonical = canonicalById.get(canonicalId);
      if (canonical) player.username = canonical.username;
    }
  }

  db.users = [...canonicalByRoot.values()];
  return true;
}

async function initializeDatabase() {
  if (!pool) {
    const adminDataReady = ensureAdminData(memoryDB);
    const economyReady = ensureEconomyData(memoryDB);
    const deduped = dedupeDuplicateUsers(memoryDB);
    const ratingsMigrated = migrateInitialRatings(memoryDB);
    const accountRatingsMigrated = migrateRequestedAccountChanges(memoryDB);
    if (adminDataReady || economyReady || deduped || ratingsMigrated || accountRatingsMigrated) {
      if (deduped) console.log("Yinelenen hesaplar birleştirildi.");
      if (ratingsMigrated) console.log("Başlangıç ELO değerleri bir kez güncellendi.");
      if (accountRatingsMigrated) console.log("İstenen hesap ve ELO düzenlemeleri bir kez uygulandı.");
      writeDB(memoryDB);
    }
    return;
  }
  await pool.query(`CREATE TABLE IF NOT EXISTS ftbchess_state (
    id INTEGER PRIMARY KEY CHECK (id = 1),
    data JSONB NOT NULL DEFAULT '{"users":[],"rooms":[],"matches":[]}'::jsonb,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  )`);
  const result = await pool.query("SELECT data FROM ftbchess_state WHERE id = 1");
  if (result.rows.length) memoryDB = result.rows[0].data;
  else await pool.query("INSERT INTO ftbchess_state (id, data) VALUES (1, $1::jsonb)", [JSON.stringify(emptyDB())]);
  const adminDataReady = ensureAdminData(memoryDB);
  const economyReady = ensureEconomyData(memoryDB);
  const deduped = dedupeDuplicateUsers(memoryDB);
  const ratingsMigrated = migrateInitialRatings(memoryDB);
  const accountRatingsMigrated = migrateRequestedAccountChanges(memoryDB);
  if (adminDataReady || economyReady || deduped || ratingsMigrated || accountRatingsMigrated) {
    await pool.query("UPDATE ftbchess_state SET data = $1::jsonb, updated_at = NOW() WHERE id = 1", [JSON.stringify(memoryDB)]);
    if (deduped) console.log("Yinelenen hesaplar birleştirildi.");
    if (ratingsMigrated) console.log("Başlangıç ELO değerleri bir kez güncellendi.");
  }
  console.log("Supabase PostgreSQL bağlantısı hazır.");
}
function migrateInitialRatings(db) {
  if (db.ratingScaleMigrationV1) return false;
  for (const user of (Array.isArray(db.users) ? db.users : [])) {
    const rating = Number(user.rating);
    if (rating === 1000) user.rating = 200;
    else if (rating === 1012) user.rating = 262;
  }
  db.ratingScaleMigrationV1 = true;
  return true;
}
function migrateRequestedAccountChanges(db) {
  if (db.accountRatingsMigrationV2) return false;
  db.users = Array.isArray(db.users) ? db.users : [];
  const removed = db.users.filter(user => String(user.username || "").trim().toLowerCase() === "nigapro");
  const removedIds = new Set(removed.map(user => user.id));
  db.users = db.users.filter(user => !removedIds.has(user.id));
  for (const user of db.users) {
    if (Array.isArray(user.friends)) user.friends = user.friends.filter(id => !removedIds.has(id));
    if (Array.isArray(user.friendRequests)) user.friendRequests = user.friendRequests.filter(id => !removedIds.has(id));
    const rating = Number(user.rating);
    if (rating === 262) user.rating = 212;
    else if (rating === 250) user.rating = 215;
  }
  db.accountRatingsMigrationV2 = true;
  return true;
}
const SECRET = process.env.JWT_SECRET || "CHANGE_THIS_SECRET_BEFORE_DEPLOYMENT";
const app = express();
app.set("trust proxy",1);
app.use(cors({ origin: true, credentials: true }));
app.use(express.json({ limit: "16mb" }));
app.use("/api", (req,res,next)=>{
  const apiPath=req.path||"";
  const allowed=apiPath==="/health"||apiPath==="/site-info"||apiPath==="/visit"||apiPath.startsWith("/admin");
  if(!readDB().settings?.maintenanceMode||allowed)return next();
  res.status(503).json({error:"ftbChess bakım modunda. Lütfen daha sonra tekrar dene.",maintenance:true});
});
const CLIENT_DIR=process.env.FTB_PUBLIC_DIR||path.resolve(__dirname,"../dist");
app.use(express.static(CLIENT_DIR));
const server = http.createServer(app);
const io = new Server(server, { cors: { origin: true, credentials: true } });
const activeRooms = new Map();

function auth(req, res, next) {
  const token = (req.headers.authorization || "").replace(/^Bearer /, "");
  try {
    const identity=jwt.verify(token, SECRET);
    if(identity.role==="admin")return res.status(403).json({error:"Bu işlem için oyuncu hesabı gerekli."});
    const account=findUser(readDB(),identity.id);
    if(!account)return res.status(401).json({error:"Hesap bulunamadı. Yeniden giriş yap."});
    if(account.banned)return res.status(403).json({error:"Yasaklandın. "+(account.banReason||"Hesabın yönetici tarafından yasaklandı."),banned:true});
    req.user={...identity,username:account.username};
    next();
  } catch { res.status(401).json({ error: "Oturum geçersiz. Yeniden giriş yap." }); }
}
const adminJwtSecret=()=>crypto.createHash("sha256").update("ftbChess-admin:"+String(process.env.FTB_ADMIN_PASSWORD||"")).digest("hex");
function adminAuth(req,res,next){
  const token=(req.headers.authorization||"").replace(/^Bearer /,"");
  try{
    const identity=jwt.verify(token,adminJwtSecret());
    if(identity.role!=="admin")return res.status(403).json({error:"Yönetici yetkisi gerekli."});
    req.admin=identity;
    next();
  }catch{return res.status(401).json({error:"Yönetici oturumu sona erdi. Yeniden giriş yap."});}
}
const ratingOf = user => Number.isFinite(Number(user?.rating)) ? Number(user.rating) : 200;
function safeUser(u) {
  if(!Number.isFinite(Number(u.coins)))u.coins=0;
  if(!Array.isArray(u.inventory))u.inventory=[];
  if(!u.equipped||typeof u.equipped!=="object")u.equipped={};

  return { id:u.id, username:u.username, guest:!!u.guest, rating:ratingOf(u),
    wins:u.wins||0, losses:u.losses||0, draws:u.draws||0,
    coins:Number(u.coins)||0, inventory:u.inventory||[], equipped:u.equipped||{}, membership:u.membership||null, avatar:u.avatar||null,
    friends:u.friends||[], friendRequests:u.friendRequests||[], createdAt:u.createdAt, lastLoginAt:u.lastLoginAt||null };
}
function findUser(db,id) { return db.users.find(u=>u.id===id); }
function roomPlayer(id) { const player=findUser(readDB(),id);return player?{id:player.id,username:player.username,rating:ratingOf(player),wins:player.wins||0,losses:player.losses||0,draws:player.draws||0,avatar:player.avatar||null,equipped:player.equipped||{},membership:player.membership||null}:null; }
function publicPlayer(u) { return { id:u.id, username:u.username, rating:ratingOf(u), avatar:u.avatar||null, equipped:u.equipped||{}, membership:u.membership||null }; }
function roomView(r,includeProfiles=true) {
  return {
    code:r.code, status:r.status, unrated:!!r.unrated, host:includeProfiles?(roomPlayer(r.host?.id)||r.host):r.host, guest:r.guest?(includeProfiles?(roomPlayer(r.guest.id)||r.guest):r.guest):null, fen:r.fen,
    moves:r.moves, createdAt:r.createdAt, result:r.result||null, matchId:r.matchId||null, resignedBy:r.resignedBy||null, finishReason:r.finishReason||null,
    timeControlMinutes:r.timeControlMinutes||10,
    clock:r.clock ? {...r.clock} : null
  };
}
function makeCode() {
  let code;
  do { code = "FTB-" + crypto.randomInt(10000,99999); } while(activeRooms.has(code));
  return code;
}
// Bekleyen ve sahipsiz kalan açık odaları otomatik temizle.
const WAITING_ROOM_TTL_MS = 15 * 60 * 1000;
function cleanupStaleWaitingRooms(now=Date.now()) {
  let removed = 0;
  for (const [code, room] of activeRooms) {
    if (room.status !== "waiting" || room.guest) continue;
    const createdAt = Number(room.createdAt) || 0;
    if (createdAt && now - createdAt < WAITING_ROOM_TTL_MS) continue;
    io.to(code).emit("room:error", "Oda 15 dakika boyunca beklediği için otomatik kapatıldı.");
    activeRooms.delete(code);
    removed++;
  }
  return removed;
}

function updateResult(room, chess, forcedWinner=null) {
  if (room.resultSaved || !room.guest) return;
  room.resultSaved = true;
  const db=readDB(), white=findUser(db,room.host.id), black=findUser(db,room.guest.id);
  if (!white || !black) return;
  let result;
  if (forcedWinner) result = forcedWinner;
  else if (chess.isCheckmate()) { result = chess.turn()==="w" ? "black" : "white"; room.finishReason="checkmate"; }
  else result = "draw";
  const expectedW=1/(1+Math.pow(10,((ratingOf(black)-ratingOf(white)))/400));
  const expectedB=1-expectedW, k=24;
  const actualW=result==="white"?1:result==="black"?0:0.5, actualB=1-actualW;
  white.rating=Math.max(100,Math.round(ratingOf(white)+k*(actualW-expectedW)));
  black.rating=Math.max(100,Math.round(ratingOf(black)+k*(actualB-expectedB)));
  if(result==="white"){white.wins=(white.wins||0)+1;black.losses=(black.losses||0)+1;}
  else if(result==="black"){black.wins=(black.wins||0)+1;white.losses=(white.losses||0)+1;}
  else {white.draws=(white.draws||0)+1;black.draws=(black.draws||0)+1;}
  const matchId=crypto.randomUUID();
  room.matchId=matchId;
  db.matches.unshift({id:matchId,roomCode:room.code,white:publicPlayer(white),black:publicPlayer(black),result,whiteRating:white.rating,blackRating:black.rating,moves:room.moves.slice(),endedAt:new Date().toISOString()});
  ensureEconomyData(db);
  const winner=result==="white"?white:result==="black"?black:null;
  if(winner){
    const loser=winner.id===white.id?black:white;
    addCoins(db,winner,Number(db.economy.winReward??80),"match_win",{matchId,opponent:loser.username,roomCode:room.code});
    addCoins(db,loser,Number(db.economy.lossReward??10),"match_loss",{matchId,opponent:winner.username,roomCode:room.code});
    winner.winStreak=(Number(winner.winStreak)||0)+1;loser.winStreak=0;
    const streakRewards={3:Number(db.economy.streak3Reward)||0,5:Number(db.economy.streak5Reward)||0,10:Number(db.economy.streak10Reward)||0};
    const streakBonus=streakRewards[winner.winStreak]||0;
    if(streakBonus)addCoins(db,winner,streakBonus,"win_streak_bonus",{matchId,streak:winner.winStreak,roomCode:room.code});
  } else {
    addCoins(db,white,Number(db.economy.drawReward??40),"match_draw",{matchId,roomCode:room.code});
    addCoins(db,black,Number(db.economy.drawReward??40),"match_draw",{matchId,roomCode:room.code});
    white.winStreak=0;black.winStreak=0;
  }
  db.matches=db.matches.slice(0,5000); writeDB(db);
  room.result=result;
}

app.get("/api/health", (_,res)=>res.json({ok:true,app:"ftbChess API",version:"0.2.0"}));
app.get("/api/site-info",(_,res)=>{
  const settings={...defaultSettings(),...(readDB().settings||{})};
  res.json({
    maintenanceMode:!!settings.maintenanceMode,registrationOpen:settings.registrationOpen!==false,
    announcementEnabled:!!settings.announcementEnabled,announcement:String(settings.announcement||""),
    onlineGamesEnabled:settings.onlineGamesEnabled!==false,publicRoomsEnabled:settings.publicRoomsEnabled!==false,
    friendsEnabled:settings.friendsEnabled!==false,invitesEnabled:settings.invitesEnabled!==false,
    chatEnabled:settings.chatEnabled!==false,leaderboardEnabled:settings.leaderboardEnabled!==false,
    practiceEnabled:settings.practiceEnabled!==false,aiEnabled:settings.aiEnabled!==false,
    profileEnabled:settings.profileEnabled!==false,showOnlinePlayers:settings.showOnlinePlayers!==false,
    welcomeMessage:String(settings.welcomeMessage||"")
  });
});
app.post("/api/visit",(req,res)=>{
  const visitorId=String(req.body?.visitorId||"").slice(0,80);
  if(!/^[a-zA-Z0-9_-]{12,80}$/.test(visitorId))return res.status(400).json({error:"Ziyaretçi kimliği geçersiz."});
  const db=readDB();ensureAdminData(db);
  const analytics=db.analytics,alreadySeen=analytics.visitorIds.includes(visitorId);
  if(!alreadySeen){analytics.uniqueVisitors++;analytics.visitorIds.push(visitorId);if(analytics.visitorIds.length>100000)analytics.visitorIds.splice(0,analytics.visitorIds.length-100000);}
  analytics.pageViews++;
  const day=new Date().toISOString().slice(0,10);
  const daily=analytics.daily[day]||(analytics.daily[day]={views:0,uniqueVisitors:0,visitorIds:[]});
  daily.views++;
  if(!daily.visitorIds.includes(visitorId)){daily.visitorIds.push(visitorId);daily.uniqueVisitors++;}
  const keepDays=Object.keys(analytics.daily).sort().slice(-30);
  for(const key of Object.keys(analytics.daily))if(!keepDays.includes(key))delete analytics.daily[key];
  writeDB(db);res.json({ok:true});
});

let registrationQueue = Promise.resolve();
function serializeRegistration(task) {
  const operation = registrationQueue.then(task, task);
  registrationQueue = operation.then(() => undefined, () => undefined);
  return operation;
}

app.post("/api/register", async(req,res)=>{
  if(readDB().settings?.registrationOpen===false)return res.status(403).json({error:"Yeni hesap oluşturma şu anda yönetici tarafından kapatıldı."});
  const username=String(req.body?.username||"").trim();
  const rawEmail=String(req.body?.email||"").trim().toLowerCase();
  // E-posta isteğe bağlıdır. Geçerli biçimde değilse boş kabul edilir; kayıt e-postaya bağlı değildir.
  const email = rawEmail.length === 0 ? "" : (/^\S+@\S+\.\S+$/.test(rawEmail) ? rawEmail : "");
  const password=req.body?.password;
  if(!/^[a-zA-Z0-9_]{3,18}$/.test(username))return res.status(400).json({error:"Kullanıcı adı 3-18 karakter olmalı; harf, rakam ve _ kullanılabilir."});
  if(typeof password!=="string"||password.length<8)return res.status(400).json({error:"Şifre en az 8 karakter olmalı."});

  try {
    // Hash outside the critical section, then check identity again inside the queue.
    // Concurrent requests can no longer pass the duplicate check at the same time.
    const passwordHash = await bcrypt.hash(password,12);
    const user = await serializeRegistration(async()=>{
      const db=readDB();
      db.users=Array.isArray(db.users)?db.users:[];
      const usernameKey=username.toLowerCase();
      const emailKey=email.toLowerCase();
      const duplicate=db.users.some(u=>
        String(u.username||"").trim().toLowerCase()===usernameKey ||
        (emailKey&&String(u.email||"").trim().toLowerCase()===emailKey)
      );
      if(duplicate) {
        const error = new Error("Bu kullanıcı adı veya e-posta zaten kayıtlı.");
        error.status = 409;
        throw error;
      }
      const startingRating=Number(readDB().settings?.startingRating);
      const createdAt=new Date().toISOString();
      const created={id:crypto.randomUUID(),username,email,password:passwordHash,rating:Number.isInteger(startingRating)&&startingRating>=100&&startingRating<=2000?startingRating:200,wins:0,losses:0,draws:0,friends:[],friendRequests:[],createdAt,lastLoginAt:createdAt};
      db.users.push(created);
      writeDB(db);
      recordUserActivity("account_created",created,{source:"registration"});
      return created;
    });
    const token=jwt.sign({id:user.id,username:user.username},SECRET,{expiresIn:"30d"});
    res.json({token,user:safeUser(user)});
  } catch(error) {
    console.error("Kayıt hatası:", error);
    res.status(error.status||500).json({error:error.status===409?error.message:"Hesap oluşturulurken bir hata oluştu. Tekrar dene."});
  }
});
app.post("/api/login",async(req,res)=>{
  const {login,password}=req.body||{},db=readDB();
  const loginKey=String(login||"").trim().toLowerCase();
  const user=db.users.find(u=>String(u.username||"").toLowerCase()===loginKey||(u.email&&String(u.email).toLowerCase()===loginKey));
  if(!user||!await bcrypt.compare(password||"",user.password))return res.status(401).json({error:"Kullanıcı adı/e-posta veya şifre hatalı."});
  if(user.banned)return res.status(403).json({error:"Yasaklandın. "+(user.banReason||"Bu hesap yönetici tarafından yasaklandı."),banned:true,reason:user.banReason||""});
  user.lastLoginAt=new Date().toISOString();
  writeDB(db);
  recordUserActivity("login",user,{source:"password"});
  const token=jwt.sign({id:user.id,username:user.username},SECRET,{expiresIn:"30d"});
  res.json({token,user:safeUser(user)});
});
app.delete("/api/account",auth,async(req,res)=>{
  const password=String(req.body?.password||"");
  const db=readDB(),target=findUser(db,req.user.id);
  if(!target)return res.status(404).json({error:"Hesap bulunamadı."});
  if(!password||!await bcrypt.compare(password,target.password))return res.status(401).json({error:"Şifre hatalı. Hesap silinmedi."});
  db.users=(db.users||[]).filter(user=>user.id!==target.id);
  for(const user of db.users){
    user.friends=(user.friends||[]).filter(id=>id!==target.id);
    user.friendRequests=(user.friendRequests||[]).filter(id=>id!==target.id);
    user.gameInvites=(user.gameInvites||[]).filter(invite=>invite.fromId!==target.id&&invite.toId!==target.id);
    user.sentGameInvites=(user.sentGameInvites||[]).filter(invite=>invite.toId!==target.id&&invite.fromId!==target.id);
  }
  db.matches=(db.matches||[]).filter(match=>match.white?.id!==target.id&&match.black?.id!==target.id);
  for(const [code,room] of activeRooms){
    if(room.host?.id===target.id||room.guest?.id===target.id){
      io.to(code).emit("room:error","Bir oyuncu hesabını sildi; oda kapatıldı.");
      activeRooms.delete(code);
    }
  }
  io.in("user:"+target.id).disconnectSockets(true);
  writeDB(db);
  recordAdminAction("player_account_deleted",{id:target.id,username:target.username});
  res.json({ok:true});
});
app.post("/api/logout",auth,(req,res)=>{
  const user=findUser(readDB(),req.user.id);
  if(user)recordUserActivity("logout",user);
  res.json({ok:true});
});
function ensureSocialData(db){if(!Array.isArray(db.news))db.news=[];if(!Array.isArray(db.communityPosts))db.communityPosts=[];}
const validImage=data=>typeof data==="string"&&/^data:image\/(png|jpeg|webp|gif);base64,[A-Za-z0-9+/=]+$/.test(data)&&data.length<=7000000;
app.get("/api/news",auth,(req,res)=>{const db=readDB();ensureSocialData(db);res.json({news:[...db.news].sort((a,b)=>Date.parse(b.createdAt)-Date.parse(a.createdAt))});});
app.get("/api/community",auth,(req,res)=>{const db=readDB();ensureSocialData(db);res.json({posts:[...db.communityPosts].sort((a,b)=>Date.parse(b.createdAt)-Date.parse(a.createdAt))});});
app.post("/api/community",auth,(req,res)=>{const db=readDB();ensureSocialData(db);const text=String(req.body?.text||"").trim().slice(0,2000),image=String(req.body?.image||""),overlayText=String(req.body?.overlayText||"").trim().slice(0,180),sticker=String(req.body?.sticker||"").slice(0,12);if(!text&&!image&&!sticker)return res.status(400).json({error:"Bir yazı, fotoğraf veya çıkartma eklemelisin."});if(image&&!validImage(image))return res.status(400).json({error:"Fotoğraf PNG, JPG, WEBP veya GIF olmalı ve 5 MB sınırını aşmamalı."});const post={id:crypto.randomUUID(),userId:req.user.id,username:req.user.username,text,image:image||null,overlayText,sticker,createdAt:new Date().toISOString()};db.communityPosts.unshift(post);db.communityPosts=db.communityPosts.slice(0,1000);writeDB(db);res.json({ok:true,post});});
app.delete("/api/community/:id",auth,(req,res)=>{const db=readDB();ensureSocialData(db);const post=db.communityPosts.find(item=>item.id===req.params.id);if(!post)return res.status(404).json({error:"Gönderi bulunamadı."});if(post.userId!==req.user.id)return res.status(403).json({error:"Yalnızca kendi gönderini silebilirsin."});db.communityPosts=db.communityPosts.filter(item=>item.id!==post.id);writeDB(db);res.json({ok:true});});
app.post("/api/social/:kind/:id/comments",auth,(req,res)=>{const db=readDB();ensureSocialData(db);const kind=req.params.kind==="news"?"news":req.params.kind==="community"?"communityPosts":null;if(!kind)return res.status(404).json({error:"İçerik bulunamadı."});const item=db[kind].find(entry=>entry.id===req.params.id);if(!item)return res.status(404).json({error:"İçerik bulunamadı."});const text=String(req.body?.text||"").trim().slice(0,500);if(!text)return res.status(400).json({error:"Yorum boş olamaz."});if(!Array.isArray(item.comments))item.comments=[];if(item.comments.length>=500)return res.status(400).json({error:"Bu içerik yorum sınırına ulaştı."});item.comments.push({id:crypto.randomUUID(),userId:req.user.id,username:req.user.username,text,createdAt:new Date().toISOString()});writeDB(db);res.json({ok:true,item});});
app.post("/api/social/:kind/:id/reaction",auth,(req,res)=>{const db=readDB();ensureSocialData(db);const kind=req.params.kind==="news"?"news":req.params.kind==="community"?"communityPosts":null;if(!kind)return res.status(404).json({error:"İçerik bulunamadı."});const item=db[kind].find(entry=>entry.id===req.params.id);if(!item)return res.status(404).json({error:"İçerik bulunamadı."});const allowed=["👍","❤️","😂","😮","😢","🙏"],emoji=String(req.body?.emoji||"");if(!allowed.includes(emoji))return res.status(400).json({error:"Geçersiz tepki."});if(!item.reactions||typeof item.reactions!=="object"||Array.isArray(item.reactions))item.reactions={};if(item.reactions[req.user.id]===emoji)delete item.reactions[req.user.id];else item.reactions[req.user.id]=emoji;writeDB(db);res.json({ok:true,item});});
app.get("/api/admin/news",adminAuth,(req,res)=>{const db=readDB();ensureSocialData(db);res.json({news:[...db.news].sort((a,b)=>Date.parse(b.createdAt)-Date.parse(a.createdAt))});});
app.post("/api/admin/news",adminAuth,(req,res)=>{const db=readDB();ensureSocialData(db);const title=String(req.body?.title||"").trim().slice(0,120),body=String(req.body?.body||"").trim().slice(0,5000),image=String(req.body?.image||"");if(!title||!body)return res.status(400).json({error:"Haber başlığı ve içeriği gerekli."});if(image&&!validImage(image))return res.status(400).json({error:"Fotoğraf PNG, JPG, WEBP veya GIF olmalı ve 5 MB sınırını aşmamalı."});const item={id:crypto.randomUUID(),title,body,image:image||null,createdAt:new Date().toISOString()};db.news.unshift(item);db.news=db.news.slice(0,500);writeDB(db);res.json({ok:true,news:item});});
app.delete("/api/admin/news/:id",adminAuth,(req,res)=>{const db=readDB();ensureSocialData(db);db.news=db.news.filter(item=>item.id!==req.params.id);writeDB(db);res.json({ok:true});});
app.post("/api/bug-reports",auth,(req,res)=>{
  const category=["bug","display","performance","suggestion","other"].includes(req.body?.category)?req.body.category:"bug";
  const title=String(req.body?.title||"").trim().slice(0,120);
  const message=String(req.body?.message||"").trim().slice(0,4000);
  const page=String(req.body?.page||"").trim().slice(0,80);
  const urlPath=String(req.body?.urlPath||"").trim().slice(0,240);
  const device=String(req.body?.device||"").trim().slice(0,240);
  if(message.length<10)return res.status(400).json({error:"Lütfen sorunu en az 10 karakterle açıkla."});
  const db=readDB();
  db.bugReports=Array.isArray(db.bugReports)?db.bugReports:[];
  const recentCount=db.bugReports.filter(item=>item.userId===req.user.id&&Date.now()-Date.parse(item.createdAt||0)<24*60*60*1000).length;
  if(recentCount>=10)return res.status(429).json({error:"24 saat içinde en fazla 10 hata bildirimi gönderebilirsin."});
  const report={
    id:crypto.randomUUID(),
    userId:req.user.id,
    username:req.user.username,
    category,
    title:title||"Hata bildirimi",
    message,
    page,
    urlPath,
    device,
    status:"new",
    createdAt:new Date().toISOString(),
    updatedAt:null
  };
  db.bugReports.unshift(report);
  db.bugReports=db.bugReports.slice(0,1000);
  writeDB(db);
  res.json({ok:true,reportId:report.id});
});
app.get("/api/me",auth,(req,res)=>{
  const user=findUser(readDB(),req.user.id);
  if(!user)return res.status(404).json({error:"Kullanıcı bulunamadı."});
  res.json({user:safeUser(user)});
});
const adminLoginAttempts=new Map();
app.post("/api/admin/login",(req,res)=>{
  const expected=Buffer.from(String(process.env.FTB_ADMIN_PASSWORD||""));
  if(!expected.length)return res.status(503).json({error:"Yönetici şifresi sunucuda ayarlanmamış. Render ortam değişkenlerine FTB_ADMIN_PASSWORD ekle."});
  const ip=req.ip||req.socket.remoteAddress||"unknown";
  const now=Date.now(),attempt=adminLoginAttempts.get(ip)||{count:0,blockedUntil:0};
  if(attempt.blockedUntil>now)return res.status(429).json({error:"Çok fazla hatalı deneme. Bir süre sonra tekrar dene."});
  const supplied=Buffer.from(String(req.body?.password||""));
  const matches=expected.length===supplied.length&&crypto.timingSafeEqual(expected,supplied);
  if(!matches){
    attempt.count++;
    if(attempt.count>=5){attempt.count=0;attempt.blockedUntil=now+15*60*1000;}
    adminLoginAttempts.set(ip,attempt);
    return res.status(401).json({error:"Yönetici şifresi hatalı."});
  }
  adminLoginAttempts.delete(ip);
  const token=jwt.sign({id:"ftb-admin",username:"Yönetici",role:"admin"},adminJwtSecret(),{expiresIn:"8h"});
  res.json({token,expiresIn:28800});
});
app.post("/api/admin/users",adminAuth,async(req,res)=>{
  const username=String(req.body?.username||"").trim(),email=String(req.body?.email||"").trim().toLowerCase(),password=String(req.body?.password||"");
  if(!/^[a-zA-Z0-9_]{3,18}$/.test(username)||(email&&!/^\S+@\S+\.\S+$/.test(email))||password.length<8)return res.status(400).json({error:"Kullanıcı adı, e-posta veya şifre biçimi geçersiz."});
  const db=readDB();
  if(db.users.some(user=>user.username.toLowerCase()===username.toLowerCase()||(email&&user.email&&user.email.toLowerCase()===email)))return res.status(409).json({error:"Kullanıcı adı veya e-posta kullanımda."});
  const passwordHash=await bcrypt.hash(password,12),rating=Number(db.settings?.startingRating)||200;
  const user={id:crypto.randomUUID(),username,email,password:passwordHash,rating,wins:0,losses:0,draws:0,friends:[],friendRequests:[],createdAt:new Date().toISOString(),lastLoginAt:null};
  db.users.push(user);writeDB(db);recordAdminAction("user_created",{id:user.id,username});recordUserActivity("account_created",user,{source:"admin"});
  res.json({ok:true,user:{...safeUser(user),email,banned:false,banReason:""}});
});
app.patch("/api/admin/users/:id/profile",adminAuth,(req,res)=>{
  const db=readDB(),target=findUser(db,req.params.id);
  if(!target)return res.status(404).json({error:"Oyuncu bulunamadı."});
  const username=String(req.body?.username??target.username).trim(),email=String(req.body?.email??target.email).trim().toLowerCase();
  if(!/^[a-zA-Z0-9_]{3,18}$/.test(username)||(email&&!/^\S+@\S+\.\S+$/.test(email)))return res.status(400).json({error:"Kullanıcı adı veya e-posta biçimi geçersiz."});
  if(db.users.some(user=>user.id!==target.id&&(user.username.toLowerCase()===username.toLowerCase()||(email&&user.email&&user.email.toLowerCase()===email))))return res.status(409).json({error:"Kullanıcı adı veya e-posta başka bir hesapta kullanılıyor."});
  target.username=username;target.email=email;
  for(const match of db.matches||[])for(const side of ["white","black"])if(match[side]?.id===target.id)match[side].username=username;
  for(const room of activeRooms.values()){if(room.host?.id===target.id)room.host.username=username;if(room.guest?.id===target.id)room.guest.username=username;}
  writeDB(db);recordAdminAction("user_profile_updated",{id:target.id,username});
  res.json({ok:true,user:{...safeUser(target),email,banned:!!target.banned,banReason:target.banReason||""}});
});
app.post("/api/admin/users/bulk-ban",adminAuth,(req,res)=>{
  const ids=Array.isArray(req.body?.ids)?req.body.ids.filter(id=>typeof id==="string").slice(0,500):[];
  const banned=!!req.body?.banned,reason=String(req.body?.reason||"Yönetici kararı.").trim().slice(0,300),db=readDB();
  let changed=0;
  for(const target of db.users.filter(user=>ids.includes(user.id))){
    target.banned=banned;
    if(banned){target.banReason=reason;target.bannedAt=new Date().toISOString();io.in("user:"+target.id).disconnectSockets(true);}
    else{delete target.banReason;delete target.bannedAt;}
    changed++;
  }
  writeDB(db);recordAdminAction(banned?"bulk_ban":"bulk_unban",{count:changed,reason});
  res.json({ok:true,count:changed});
});
app.get("/api/admin/bug-reports",adminAuth,(req,res)=>{
  const limit=Math.min(500,Math.max(1,Number(req.query.limit)||300));
  const db=readDB();
  const reports=Array.isArray(db.bugReports)?db.bugReports:[];
  res.json({reports:reports.slice(0,limit),unreadCount:reports.filter(item=>item.status==="new").length});
});
app.patch("/api/admin/bug-reports/:id",adminAuth,(req,res)=>{
  const status=String(req.body?.status||"");
  if(!["new","read","resolved"].includes(status))return res.status(400).json({error:"Geçersiz bildirim durumu."});
  const db=readDB();
  db.bugReports=Array.isArray(db.bugReports)?db.bugReports:[];
  const report=db.bugReports.find(item=>item.id===req.params.id);
  if(!report)return res.status(404).json({error:"Hata bildirimi bulunamadı."});
  report.status=status;
  report.updatedAt=new Date().toISOString();
  writeDB(db);
  recordAdminAction("bug_report_status_changed",{reportId:report.id,status,username:report.username});
  res.json({ok:true,report});
});
app.get("/api/admin/users",adminAuth,(req,res)=>{
  const users=readDB().users.map(user=>({...safeUser(user),email:user.email||"",lastLoginAt:user.lastLoginAt||null,banned:!!user.banned,banReason:user.banReason||"",bannedAt:user.bannedAt||null}));
  res.json({users});
});
function adminOnlinePlayers(){
  const players=new Map();
  for(const socket of io.sockets.sockets.values())if(socket.user?.id)players.set(socket.user.id,{id:socket.user.id,username:socket.user.username});
  return [...players.values()];
}
app.get("/api/admin/overview",adminAuth,(req,res)=>{
  const db=readDB(),users=Array.isArray(db.users)?db.users:[],matches=Array.isArray(db.matches)?db.matches:[];
  const onlinePlayers=adminOnlinePlayers(),sevenDaysAgo=Date.now()-7*24*60*60*1000;
  const recentUsers=[...users].sort((a,b)=>(Date.parse(b.createdAt)||0)-(Date.parse(a.createdAt)||0)).slice(0,8).map(user=>({...safeUser(user),email:user.email||"",banned:!!user.banned}));
  const settings=db.settings||defaultSettings(),analytics=db.analytics||defaultAnalytics();
  res.json({
    stats:{totalUsers:users.length,activeUsers:users.filter(user=>!user.banned).length,bannedUsers:users.filter(user=>user.banned).length,
      onlineUsers:onlinePlayers.length,liveMatches:[...activeRooms.values()].filter(room=>room.status==="playing").length,
      waitingRooms:[...activeRooms.values()].filter(room=>room.status==="waiting").length,totalMatches:matches.length,
      pageViews:Number(analytics.pageViews)||0,uniqueVisitors:Number(analytics.uniqueVisitors)||0,
      newUsers7d:users.filter(user=>(Date.parse(user.createdAt)||0)>=sevenDaysAgo).length,
      totalWins:users.reduce((n,user)=>n+(Number(user.wins)||0),0),totalLosses:users.reduce((n,user)=>n+(Number(user.losses)||0),0),
      totalDraws:users.reduce((n,user)=>n+(Number(user.draws)||0),0),
      averageRating:users.length?Math.round(users.reduce((n,user)=>n+ratingOf(user),0)/users.length):0,
      highestRating:users.length?Math.max(...users.map(ratingOf)):0,
      lowestRating:users.length?Math.min(...users.map(ratingOf)):0,
      newUsers30d:users.filter(user=>(Date.parse(user.createdAt)||0)>=Date.now()-30*24*60*60*1000).length,
      tournamentCount:(db.tournaments||[]).length},
    system:{uptimeSeconds:Math.floor(process.uptime()),nodeVersion:process.version,memoryMb:Math.round(process.memoryUsage().rss/1024/1024),heapUsedMb:Math.round(process.memoryUsage().heapUsed/1024/1024),rooms:activeRooms.size,sockets:io.sockets.sockets.size},
    onlinePlayers,activeRooms:[...activeRooms.values()].map(room=>({code:room.code,status:room.status,host:room.host?.username||"?",guest:room.guest?.username||null,createdAt:room.createdAt,timeControlMinutes:room.timeControlMinutes||10})),
    recentUsers,recentMatches:matches.slice(0,12),settings:{...defaultSettings(),...settings},
    daily:Object.entries(analytics.daily||{}).sort(([a],[b])=>a.localeCompare(b)).slice(-14).map(([date,value])=>({date,views:Number(value.views)||0,uniqueVisitors:Number(value.uniqueVisitors)||0}))
  });
});
app.get("/api/daily-reward",auth,(req,res)=>{
  const db=readDB();ensureEconomyData(db);const user=findUser(db,req.user.id);
  const state=user.dailyReward||{lastClaimAt:null,streak:0};
  const elapsed=state.lastClaimAt?Date.now()-Date.parse(state.lastClaimAt):Infinity;
  const canClaim=elapsed>=86400000;
  const nextDay=elapsed>172800000?1:((Number(state.streak)||0)%7)+1;
  res.json({canClaim,streak:Number(state.streak)||0,nextDay,reward:db.economy.dailyRewards[nextDay-1],rewards:db.economy.dailyRewards,nextClaimAt:state.lastClaimAt?new Date(Date.parse(state.lastClaimAt)+86400000).toISOString():null});
});
app.post("/api/daily-reward/claim",auth,(req,res)=>{
  const db=readDB();ensureEconomyData(db);const user=findUser(db,req.user.id);
  const state=user.dailyReward||{lastClaimAt:null,streak:0};
  const now=Date.now(),elapsed=state.lastClaimAt?now-Date.parse(state.lastClaimAt):Infinity;
  if(elapsed<86400000)return res.status(429).json({error:"Günlük ödülünü zaten aldın. Süre dolunca tekrar gelebilirsin.",nextClaimAt:new Date(Date.parse(state.lastClaimAt)+86400000).toISOString()});
  const streak=elapsed>172800000?1:((Number(state.streak)||0)%7)+1;
  const reward=Number(db.economy.dailyRewards[streak-1])||0;
  const claimedAt=new Date(now).toISOString();
  user.dailyReward={lastClaimAt:claimedAt,streak};
  addCoins(db,user,reward,"daily_reward",{day:streak,referenceId:"daily:"+user.id+":"+claimedAt.slice(0,10)});
  writeDB(db);res.json({ok:true,reward,streak,coins:user.coins,nextClaimAt:new Date(now+86400000).toISOString()});
});
app.get("/api/market",auth,(req,res)=>{
  const db=readDB();ensureEconomyData(db);const user=findUser(db,req.user.id);
  const now=Date.now();if(user.membership?.expiresAt&&Date.parse(user.membership.expiresAt)<=now)user.membership=null;
  writeDB(db);
  res.json({coins:Number(user.coins)||0,products:(db.marketProducts||[]).filter(item=>item.active!==false),inventory:user.inventory||[],equipped:user.equipped||{},membership:user.membership||null,transactions:(db.coinTransactions||[]).filter(tx=>tx.userId===user.id).slice(0,50)});
});
app.post("/api/market/purchase",auth,(req,res)=>{
  const db=readDB();ensureEconomyData(db);const user=findUser(db,req.user.id),product=(db.marketProducts||[]).find(item=>item.id===req.body?.productId&&item.active!==false);
  if(!product)return res.status(404).json({error:"Ürün bulunamadı veya satışta değil."});
  if(product.category!=="membership"&&(user.inventory||[]).includes(product.id))return res.status(409).json({error:"Bu ürüne zaten sahipsin."});
  const price=Math.max(0,Math.floor(Number(product.price)||0));
  if((Number(user.coins)||0)<price)return res.status(400).json({error:"Yetersiz ftbCoin."});
  user.coins-=price;if(product.category!=="membership")user.inventory.push(product.id);
  const tx={id:crypto.randomUUID(),userId:user.id,username:user.username,amount:-price,balance:user.coins,type:"market_purchase",details:{productId:product.id,productName:product.name},createdAt:new Date().toISOString()};
  db.coinTransactions.unshift(tx);
  if(product.category==="membership"){
    const now=Date.now(),current=user.membership&&Date.parse(user.membership.expiresAt)>now?Date.parse(user.membership.expiresAt):now;
    const tier=product.tier==="premium"?"premium":"pro";
    const activeTier=user.membership?.tier==="premium"&&current>now?"premium":tier;
    user.membership={tier:activeTier,startedAt:new Date(now).toISOString(),expiresAt:new Date(current+Math.max(1,Number(product.durationDays)||1)*86400000).toISOString()};
  }
  writeDB(db);res.json({ok:true,coins:user.coins,inventory:user.inventory,membership:user.membership,product});
});
app.post("/api/profile/avatar",auth,(req,res)=>{
  const db=readDB();ensureEconomyData(db);const user=findUser(db,req.user.id),membership=user.membership;
  if(!membership||!["pro","premium"].includes(membership.tier)||Date.parse(membership.expiresAt)<=Date.now())return res.status(403).json({error:"Fotoğraf yüklemek için aktif ftb Pro veya ftb Premium üyeliği gerekli."});
  const data=String(req.body?.data||"");
  if(!/^data:image\/(png|jpeg|webp|gif);base64,[A-Za-z0-9+/=]+$/.test(data)||data.length>1400000)return res.status(400).json({error:"PNG, JPG, WEBP veya GIF biçiminde en fazla 1 MB fotoğraf yükleyebilirsin."});
  if(data.startsWith("data:image/gif")&&membership.tier!=="premium")return res.status(403).json({error:"GIF profil fotoğrafı ftb Premium ayrıcalığıdır."});
  user.avatar=data;writeDB(db);
  for(const room of activeRooms.values()){
    if(room.host?.id===user.id||room.guest?.id===user.id)io.to(room.code).emit("room:update",roomView(room));
  }
  res.json({ok:true,avatar:user.avatar});
});
app.post("/api/profile/equip",auth,(req,res)=>{
  const db=readDB();ensureEconomyData(db);const user=findUser(db,req.user.id),{slot,productId}=req.body||{};
  const allowed={avatar:"avatar",frame:"frame",board:"board",pieces:"pieces",effect:"effect"};
  const product=(db.marketProducts||[]).find(item=>item.id===productId);
  if(!allowed[slot]||!product||product.category!==allowed[slot]||!(user.inventory||[]).includes(productId))return res.status(400).json({error:"Bu ürün bu alana takılamaz veya ürün sende yok."});
  if(slot==="pieces"){
    const side=req.body?.side;
    if(!["white","black","both"].includes(side))return res.status(400).json({error:"Taş setini beyaz, siyah veya iki taraf için seçmelisin."});
    user.equipped.pieces=user.equipped.pieces&&typeof user.equipped.pieces==="object"?user.equipped.pieces:{};
    if(side==="both"){user.equipped.pieces.white=productId;user.equipped.pieces.black=productId;}
    else user.equipped.pieces[side]=productId;
  }else{
    user.equipped[slot]=productId;
  }
  writeDB(db);res.json({ok:true,equipped:user.equipped});
});
app.get("/api/admin/economy",adminAuth,(req,res)=>{
  const db=readDB();ensureEconomyData(db);
  res.json({settings:db.economy,products:db.marketProducts,transactions:(db.coinTransactions||[]).slice(0,200),users:(db.users||[]).map(user=>({id:user.id,username:user.username,coins:Number(user.coins)||0,membership:user.membership||null}))});
});
app.patch("/api/admin/economy",adminAuth,(req,res)=>{
  const db=readDB();ensureEconomyData(db);
  for(const key of ["winReward","drawReward","lossReward","firstPrize","secondPrize","thirdPrize","fourthPrize","fifthPrize","streak3Reward","streak5Reward","streak10Reward"]){
    if(req.body?.[key]!==undefined){const value=Number(req.body[key]);if(!Number.isSafeInteger(value)||value<0||value>10000000)return res.status(400).json({error:"Ödül değerleri 0 ile 10.000.000 arasında tam sayı olmalı."});db.economy[key]=value;}
  }
  if(req.body?.dailyRewards!==undefined){const rewards=req.body.dailyRewards;if(!Array.isArray(rewards)||rewards.length!==7||rewards.some(value=>!Number.isSafeInteger(Number(value))||Number(value)<0||Number(value)>10000000))return res.status(400).json({error:"Günlük ödüller 7 adet, 0 ile 10.000.000 arasında tam sayı olmalı."});db.economy.dailyRewards=rewards.map(Number);}
  writeDB(db);recordAdminAction("economy_settings_updated",db.economy);res.json({ok:true,settings:db.economy});
});
app.post("/api/admin/economy/grant",adminAuth,(req,res)=>{
  const db=readDB();ensureEconomyData(db);const user=findUser(db,String(req.body?.userId||"")),amount=Number(req.body?.amount);
  if(!user)return res.status(404).json({error:"Oyuncu bulunamadı."});
  if(!Number.isSafeInteger(amount)||amount===0||Math.abs(amount)>10000000)return res.status(400).json({error:"Miktar sıfırdan farklı ve en fazla 10.000.000 olmalı."});
  if(amount>0)addCoins(db,user,amount,"admin_grant",{admin:true});
  else {const debit=Math.min(user.coins||0,Math.abs(amount));user.coins-=debit;db.coinTransactions.unshift({id:crypto.randomUUID(),userId:user.id,username:user.username,amount:-debit,balance:user.coins,type:"admin_deduction",details:{admin:true},createdAt:new Date().toISOString()});}
  writeDB(db);recordAdminAction("economy_balance_adjusted",{userId:user.id,amount});res.json({ok:true,coins:user.coins});
});
app.put("/api/admin/market/:id",adminAuth,(req,res)=>{
  const db=readDB();ensureEconomyData(db);const item=(db.marketProducts||[]).find(product=>product.id===req.params.id);
  if(!item)return res.status(404).json({error:"Market ürünü bulunamadı."});
  if(req.body?.name!==undefined)item.name=String(req.body.name).trim().slice(0,80);
  if(req.body?.description!==undefined)item.description=String(req.body.description).trim().slice(0,240);
  if(req.body?.price!==undefined){const price=Number(req.body.price);if(!Number.isSafeInteger(price)||price<0||price>10000000)return res.status(400).json({error:"Ürün fiyatı geçersiz."});item.price=price;}
  if(typeof req.body?.active==="boolean")item.active=req.body.active;
  writeDB(db);recordAdminAction("market_product_updated",{id:item.id,name:item.name,price:item.price,active:item.active});res.json({ok:true,product:item});
});
app.post("/api/admin/market",adminAuth,(req,res)=>{
  const db=readDB();ensureEconomyData(db);const name=String(req.body?.name||"").trim().slice(0,80),category=String(req.body?.category||"");
  const price=Number(req.body?.price);
  if(name.length<2||!["avatar","frame","board","pieces","effect"].includes(category)||!Number.isSafeInteger(price)||price<0||price>10000000)return res.status(400).json({error:"Ürün adı, kategorisi veya fiyatı geçersiz."});
  const product={id:"custom-"+crypto.randomUUID(),name,category,description:String(req.body?.description||"").slice(0,240),price,icon:String(req.body?.icon||"♟").slice(0,8),active:true};
  db.marketProducts.push(product);writeDB(db);recordAdminAction("market_product_created",{id:product.id,name});res.json({ok:true,product});
});
app.post("/api/admin/tournaments/:id/award",adminAuth,(req,res)=>{
  const db=readDB();ensureEconomyData(db);const tournament=(db.tournaments||[]).find(item=>item.id===req.params.id);
  if(!tournament)return res.status(404).json({error:"Turnuva bulunamadı."});
  if(tournament.prizesDistributed)return res.status(409).json({error:"Bu turnuvanın ödülleri zaten dağıtıldı."});
  const standings=new Map((tournament.players||[]).map(player=>[player.id,{...player,points:0}]));
  let completedPairings=0;
  for(const round of tournament.rounds||[])for(const pairing of round.pairings||[]){
    if(!pairing.result)continue;
    const white=standings.get(pairing.white?.id),black=standings.get(pairing.black?.id);
    if(pairing.result==="white"&&white){white.points+=1;completedPairings++;}
    else if(pairing.result==="black"&&black){black.points+=1;completedPairings++;}
    else if(pairing.result==="draw"){if(white)white.points+=0.5;if(black)black.points+=0.5;completedPairings++;}
  }
  if(completedPairings===0)return res.status(400).json({error:"Önce turnuva maçlarının sonuçlarını kaydetmelisin."});
  const placements=[...standings.values()].sort((a,b)=>b.points-a.points||(Number(b.rating)||0)-(Number(a.rating)||0)).slice(0,5);
  if(placements.length<3)return res.status(400).json({error:"Ödül dağıtımı için en az üç turnuva oyuncusu gerekli."});
  const prizeKeys=["firstPrize","secondPrize","thirdPrize","fourthPrize","fifthPrize"];
  placements.forEach((placement,index)=>{const player=findUser(db,placement.id);addCoins(db,player,db.economy[prizeKeys[index]],"tournament_prize",{tournamentId:tournament.id,place:index+1,referenceId:"tournament:"+tournament.id+":"+player.id});});
  tournament.prizesDistributed=true;tournament.prizesDistributedAt=new Date().toISOString();tournament.status="finished";
  tournament.finalStandings=placements.map((player,index)=>({id:player.id,username:player.username,points:player.points,place:index+1}));
  writeDB(db);recordAdminAction("tournament_prizes_distributed",{id:tournament.id,winners:tournament.finalStandings});
  res.json({ok:true,prizesDistributed:true,winners:tournament.finalStandings});
});

app.get("/api/admin/security",adminAuth,(req,res)=>{
  const now=Date.now(),attempts=[...adminLoginAttempts.values()];
  res.json({blockedAddresses:attempts.filter(item=>item.blockedUntil>now).length,failedAttempts:attempts.reduce((sum,item)=>sum+item.count,0),lockedUntil:attempts.filter(item=>item.blockedUntil>now).map(item=>item.blockedUntil).sort((a,b)=>b-a)[0]||null,adminSessionHours:8});
});
app.post("/api/admin/security/clear-login-locks",adminAuth,(req,res)=>{
  const count=adminLoginAttempts.size;adminLoginAttempts.clear();recordAdminAction("admin_login_locks_cleared",{count});res.json({ok:true,count});
});
app.get("/api/admin/activity",adminAuth,(req,res)=>{
  const limit=Math.min(500,Math.max(1,Number(req.query.limit)||200));
  const db=readDB();
  const online=adminOnlinePlayers();
  const onlineIds=new Set(online.map(player=>player.id));
  const users=(db.users||[]).map(user=>({id:user.id,username:user.username,email:user.email||"",rating:ratingOf(user),createdAt:user.createdAt,lastLoginAt:user.lastLoginAt||null,online:onlineIds.has(user.id),banned:!!user.banned})).sort((a,b)=>Number(b.online)-Number(a.online)||(Date.parse(b.lastLoginAt)||0)-(Date.parse(a.lastLoginAt)||0));
  res.json({activity:(db.userActivity||[]).slice(0,limit),users,onlineCount:online.length,totalUsers:users.length});
});
app.get("/api/admin/logs",adminAuth,(req,res)=>{
  const limit=Math.min(500,Math.max(1,Number(req.query.limit)||150));
  res.json({logs:(readDB().adminLogs||[]).slice(0,limit)});
});
function recordUserActivity(type,user,details={}){
  if(!user?.id)return;
  const db=readDB();db.userActivity=Array.isArray(db.userActivity)?db.userActivity:[];
  db.userActivity.unshift({id:crypto.randomUUID(),type,userId:user.id,username:String(user.username||"").slice(0,40),details,at:new Date().toISOString()});
  db.userActivity=db.userActivity.slice(0,500);writeDB(db);
}
function recordAdminAction(action,details={}){
  const db=readDB();db.adminLogs=Array.isArray(db.adminLogs)?db.adminLogs:[];
  db.adminLogs.unshift({id:crypto.randomUUID(),action:String(action).slice(0,80),details,at:new Date().toISOString()});
  db.adminLogs=db.adminLogs.slice(0,500);writeDB(db);
}
app.get("/api/admin/backup",adminAuth,(req,res)=>{
  const db=readDB();
  res.setHeader("Content-Type","application/json");
  res.setHeader("Content-Disposition",'attachment; filename="ftbchess-backup-'+new Date().toISOString().slice(0,10)+'.json"');
  res.json({format:"ftbChess-backup-v1",createdAt:new Date().toISOString(),data:db});
});
app.post("/api/admin/restore",adminAuth,(req,res)=>{
  const backup=req.body?.data;
  if(req.body?.format!=="ftbChess-backup-v1"||!backup||!Array.isArray(backup.users)||!Array.isArray(backup.matches))return res.status(400).json({error:"Geçersiz ftbChess yedek dosyası."});
  if(backup.users.length>100000||backup.matches.length>500000)return res.status(413).json({error:"Yedek dosyası izin verilen sınırı aşıyor."});
  if(backup.users.some(user=>!user||typeof user.id!=="string"||typeof user.username!=="string"||typeof user.password!=="string"))return res.status(400).json({error:"Yedekte geçersiz kullanıcı kaydı var."});
  const restored={...emptyDB(),...backup};
  ensureAdminData(restored);
  restored.adminLogs=(readDB().adminLogs||[]).slice(0,490);
  restored.adminLogs.unshift({id:crypto.randomUUID(),action:"backup_restored",details:{userCount:restored.users.length,matchCount:restored.matches.length},at:new Date().toISOString()});
  for(const socket of io.sockets.sockets.values())socket.disconnect(true);
  for(const code of activeRooms.keys())io.to(code).emit("room:error","Veritabanı yedekten geri yüklendi.");
  activeRooms.clear();
  writeDB(restored);
  res.json({ok:true,userCount:restored.users.length,matchCount:restored.matches.length});
});
app.post("/api/admin/broadcast",adminAuth,(req,res)=>{
  const message=String(req.body?.message||"").trim().slice(0,500);
  if(!message)return res.status(400).json({error:"Duyuru metni boş olamaz."});
  io.emit("admin:announcement",{message,at:new Date().toISOString()});
  recordAdminAction("broadcast",{message});
  res.json({ok:true});
});
app.post("/api/admin/operations/bulk-rating",adminAuth,(req,res)=>{
  const mode=String(req.body?.mode||"set"),value=Number(req.body?.value);
  if(!Number.isInteger(value)||value<0||value>100000||!["set","add","subtract"].includes(mode))return res.status(400).json({error:"Toplu ELO işlemi geçersiz."});
  const db=readDB(),scope=req.body?.includeBanned===true?db.users:db.users.filter(user=>!user.banned);
  for(const user of scope)user.rating=Math.max(0,Math.min(100000,mode==="set"?value:mode==="add"?ratingOf(user)+value:ratingOf(user)-value));
  writeDB(db);recordAdminAction("bulk_rating",{mode,value,count:scope.length});
  res.json({ok:true,count:scope.length});
});
app.post("/api/admin/operations/reset-stats",adminAuth,(req,res)=>{
  const db=readDB();for(const user of db.users){user.wins=0;user.losses=0;user.draws=0;}
  writeDB(db);recordAdminAction("reset_all_stats",{count:db.users.length});res.json({ok:true,count:db.users.length});
});
app.post("/api/admin/operations/close-rooms",adminAuth,(req,res)=>{
  const codes=[...activeRooms.keys()];
  for(const code of codes){io.to(code).emit("room:error","Tüm odalar yönetici tarafından kapatıldı.");activeRooms.delete(code);}
  recordAdminAction("close_all_rooms",{count:codes.length});res.json({ok:true,count:codes.length});
});
app.delete("/api/admin/operations/matches",adminAuth,(req,res)=>{
  const db=readDB(),count=(db.matches||[]).length;db.matches=[];writeDB(db);
  recordAdminAction("clear_all_matches",{count});res.json({ok:true,count});
});
app.post("/api/admin/operations/reset-analytics",adminAuth,(req,res)=>{
  const db=readDB();db.analytics=defaultAnalytics();writeDB(db);recordAdminAction("reset_analytics");res.json({ok:true});
});
app.post("/api/admin/operations/clear-logs",adminAuth,(req,res)=>{
  const db=readDB();db.adminLogs=[];writeDB(db);res.json({ok:true});
});
app.post("/api/admin/tournaments",adminAuth,(req,res)=>{
  const name=String(req.body?.name||"").trim().slice(0,80);
  const format=["swiss","knockout","round-robin"].includes(req.body?.format)?req.body.format:"swiss";
  const maxPlayers=Math.max(2,Math.min(256,Number(req.body?.maxPlayers)||32));
  if(name.length<3)return res.status(400).json({error:"Turnuva adı en az 3 karakter olmalı."});
  const db=readDB();ensureAdminData(db);
  const tournament={id:crypto.randomUUID(),name,format,maxPlayers,status:"open",players:[],createdAt:new Date().toISOString(),startAt:req.body?.startAt||null};
  db.tournaments.unshift(tournament);writeDB(db);recordAdminAction("tournament_created",{id:tournament.id,name});
  res.json({ok:true,tournament});
});
app.get("/api/admin/tournaments",adminAuth,(req,res)=>res.json({tournaments:readDB().tournaments||[]}));
app.delete("/api/admin/tournaments/:id/players/:userId",adminAuth,(req,res)=>{
  const db=readDB(),t=(db.tournaments||[]).find(item=>item.id===req.params.id);
  if(!t)return res.status(404).json({error:"Turnuva bulunamadı."});
  t.players=(t.players||[]).filter(player=>player.id!==req.params.userId);
  writeDB(db);recordAdminAction("tournament_player_removed",{tournamentId:t.id,userId:req.params.userId});res.json({ok:true,players:t.players});
});
app.post("/api/admin/tournaments/:id/start",adminAuth,(req,res)=>{
  const db=readDB(),t=(db.tournaments||[]).find(item=>item.id===req.params.id);
  if(!t)return res.status(404).json({error:"Turnuva bulunamadı."});
  if(t.status!=="open")return res.status(409).json({error:"Bu turnuva zaten başlatılmış veya kayıtları kapatılmış."});
  const players=Array.isArray(t.players)?t.players:[];
  if(players.length<2)return res.status(400).json({error:"Turnuvayı başlatmak için en az iki oyuncu gerekli."});
  if(players.length>Number(t.maxPlayers||256))return res.status(409).json({error:"Oyuncu kotası aşılmış."});
  const ordered=[...players].sort((a,b)=>(Number(b.rating)||0)-(Number(a.rating)||0));
  const pairings=[];
  for(let i=0;i<ordered.length;i+=2)pairings.push({id:crypto.randomUUID(),white:ordered[i],black:ordered[i+1]||null,result:null});
  t.rounds=Array.isArray(t.rounds)?t.rounds:[];
  t.rounds.push({number:1,pairings,createdAt:new Date().toISOString()});
  t.status="live";t.startedAt=new Date().toISOString();
  writeDB(db);recordAdminAction("tournament_started",{id:t.id,players:players.length,pairCount:pairings.length});
  res.json({ok:true,tournament:t,round:t.rounds[0]});
});
app.post("/api/admin/tournaments/:id/pairings",adminAuth,(req,res)=>{
  const db=readDB(),t=(db.tournaments||[]).find(item=>item.id===req.params.id);
  if(!t)return res.status(404).json({error:"Turnuva bulunamadı."});
  const players=[...(t.players||[])].sort((a,b)=>(b.rating||0)-(a.rating||0));
  if(players.length<2)return res.status(400).json({error:"Eşleştirme için en az iki oyuncu gerekli."});
  t.rounds=Array.isArray(t.rounds)?t.rounds:[];
  const roundNumber=t.rounds.length+1,pairings=[];
  for(let i=0;i<players.length;i+=2)pairings.push({id:crypto.randomUUID(),white:players[i],black:players[i+1]||null,result:null});
  t.rounds.push({number:roundNumber,pairings,createdAt:new Date().toISOString()});
  t.status="live";writeDB(db);recordAdminAction("tournament_pairings_created",{id:t.id,round:roundNumber,pairCount:pairings.length});
  res.json({ok:true,round:t.rounds[t.rounds.length-1]});
});
app.patch("/api/admin/tournaments/:id/pairings/:pairingId",adminAuth,(req,res)=>{
  const db=readDB(),t=(db.tournaments||[]).find(item=>item.id===req.params.id);
  if(!t)return res.status(404).json({error:"Turnuva bulunamadı."});
  let target=null;
  for(const round of t.rounds||[])target=(round.pairings||[]).find(pair=>pair.id===req.params.pairingId)||target;
  if(!target)return res.status(404).json({error:"Eşleşme bulunamadı."});
  if(!["white","black","draw","pending"].includes(req.body?.result))return res.status(400).json({error:"Maç sonucu geçersiz."});
  target.result=req.body.result==="pending"?null:req.body.result;
  writeDB(db);recordAdminAction("tournament_pairing_result",{tournamentId:t.id,pairingId:target.id,result:target.result});
  res.json({ok:true,pairing:target});
});
app.patch("/api/admin/tournaments/:id",adminAuth,(req,res)=>{
  const db=readDB(),t=(db.tournaments||[]).find(item=>item.id===req.params.id);
  if(!t)return res.status(404).json({error:"Turnuva bulunamadı."});
  if(typeof req.body?.name==="string")t.name=req.body.name.trim().slice(0,80);
  if(["open","closed","live","finished"].includes(req.body?.status))t.status=req.body.status;
  if(["swiss","knockout","round-robin"].includes(req.body?.format))t.format=req.body.format;
  if(req.body?.maxPlayers!==undefined)t.maxPlayers=Math.max(2,Math.min(256,Number(req.body.maxPlayers)||32));
  writeDB(db);recordAdminAction("tournament_updated",{id:t.id,status:t.status});res.json({ok:true,tournament:t});
});
app.delete("/api/admin/tournaments/:id",adminAuth,(req,res)=>{
  const db=readDB(),before=(db.tournaments||[]).length;
  db.tournaments=(db.tournaments||[]).filter(t=>t.id!==req.params.id);
  if(db.tournaments.length===before)return res.status(404).json({error:"Turnuva bulunamadı."});
  writeDB(db);recordAdminAction("tournament_deleted",{id:req.params.id});res.json({ok:true});
});
app.get("/api/tournaments",(_,res)=>{
  const db=readDB(),economy=defaultEconomy();Object.assign(economy,db.economy||{});
  const tournaments=(db.tournaments||[]).map(({id,name,format,maxPlayers,status,players,createdAt,startAt,prizesDistributed})=>({id,name,format,maxPlayers,status,players:(players||[]).length,createdAt,startAt,prizesDistributed,prizes:{firstPrize:economy.firstPrize,secondPrize:economy.secondPrize,thirdPrize:economy.thirdPrize,fourthPrize:economy.fourthPrize,fifthPrize:economy.fifthPrize}}));
  res.json({tournaments});
});
app.post("/api/tournaments/:id/register",auth,(req,res)=>{
  const db=readDB(),t=(db.tournaments||[]).find(item=>item.id===req.params.id);
  if(!t||t.status!=="open")return res.status(404).json({error:"Turnuva kayıtları açık değil."});
  t.players=Array.isArray(t.players)?t.players:[];
  if(t.players.length>=t.maxPlayers)return res.status(409).json({error:"Turnuva kontenjanı doldu."});
  if(t.players.some(player=>player.id===req.user.id))return res.status(409).json({error:"Bu turnuvaya zaten kayıtlısın."});
  t.players.push({id:req.user.id,username:req.user.username,rating:ratingOf(findUser(db,req.user.id))});
  writeDB(db);res.json({ok:true,count:t.players.length});
});

app.get("/api/admin/matches",adminAuth,(req,res)=>{
  const limit=Math.min(200,Math.max(1,Number(req.query.limit)||100));
  res.json({matches:(readDB().matches||[]).slice(0,limit)});
});
app.put("/api/admin/matches/:id/analysis",adminAuth,(req,res)=>{
  const db=readDB(),match=(db.matches||[]).find(item=>item.id===req.params.id);
  if(!match)return res.status(404).json({error:"Maç kaydı bulunamadı."});
  const saved=storeMatchAnalysis(match,req.body?.analysis);
  if(saved.error)return res.status(400).json(saved);
  writeDB(db);recordAdminAction("match_analysis_saved",{matchId:match.id,moveCount:saved.analysis.moves.length});
  res.json({ok:true,analysis:saved.analysis});
});
app.delete("/api/admin/matches/:id",adminAuth,(req,res)=>{
  const db=readDB(),before=(db.matches||[]).length;
  db.matches=(db.matches||[]).filter(match=>match.id!==req.params.id);
  if(db.matches.length===before)return res.status(404).json({error:"Maç kaydı bulunamadı."});
  writeDB(db);recordAdminAction("match_deleted",{id:req.params.id});res.json({ok:true});
});
app.delete("/api/admin/rooms/:code",adminAuth,(req,res)=>{
  const code=String(req.params.code||"").toUpperCase(),room=activeRooms.get(code);
  if(!room)return res.status(404).json({error:"Oda bulunamadı veya zaten kapatılmış."});
  io.to(code).emit("room:error","Oda yönetici tarafından kapatıldı.");
  activeRooms.delete(code);recordAdminAction("room_closed",{code});
  res.json({ok:true,code});
});
app.delete("/api/admin/users/:id",adminAuth,(req,res)=>{
  const db=readDB(),target=findUser(db,req.params.id);
  if(!target)return res.status(404).json({error:"Oyuncu bulunamadı."});
  db.users=db.users.filter(user=>user.id!==target.id);
  for(const user of db.users){
    user.friends=(user.friends||[]).filter(id=>id!==target.id);
    user.friendRequests=(user.friendRequests||[]).filter(id=>id!==target.id);
    user.gameInvites=(user.gameInvites||[]).filter(invite=>invite.fromId!==target.id);
    user.sentGameInvites=(user.sentGameInvites||[]).filter(invite=>invite.toId!==target.id&&invite.fromId!==target.id);
  }
  db.matches=(db.matches||[]).filter(match=>match.white?.id!==target.id&&match.black?.id!==target.id);
  for(const [code,room] of activeRooms){
    if(room.host?.id===target.id||room.guest?.id===target.id){io.to(code).emit("room:error","Oyuncu hesabı yönetici tarafından silindi; oda kapatıldı.");activeRooms.delete(code);}
  }
  io.in("user:"+target.id).disconnectSockets(true);
  writeDB(db);recordAdminAction("user_deleted",{id:target.id,username:target.username});res.json({ok:true,deletedId:target.id,username:target.username});
});
app.patch("/api/admin/users/:id/stats",adminAuth,(req,res)=>{
  const db=readDB(),target=findUser(db,req.params.id);
  if(!target)return res.status(404).json({error:"Oyuncu bulunamadı."});
  for(const key of ["wins","losses","draws"]){
    const value=req.body?.[key]===undefined?0:Number(req.body[key]);
    if(!Number.isInteger(value)||value<0||value>1000000)return res.status(400).json({error:"İstatistik değerleri 0 ile 1000000 arasında tam sayı olmalı."});
    target[key]=value;
  }
  writeDB(db);recordAdminAction("player_stats_updated",{id:target.id,wins:target.wins,losses:target.losses,draws:target.draws});
  res.json({ok:true,user:{...safeUser(target),email:target.email||"",banned:!!target.banned,banReason:target.banReason||""}});
});
app.post("/api/admin/users/:id/kick",adminAuth,(req,res)=>{
  const target=findUser(readDB(),req.params.id);
  if(!target)return res.status(404).json({error:"Oyuncu bulunamadı."});
  const before=io.sockets.sockets.size;io.in("user:"+target.id).disconnectSockets(true);
  recordAdminAction("player_kicked",{id:target.id,username:target.username});
  res.json({ok:true,disconnected:before>io.sockets.sockets.size});
});
app.post("/api/admin/users/:id/message",adminAuth,(req,res)=>{
  const target=findUser(readDB(),req.params.id);
  if(!target)return res.status(404).json({error:"Oyuncu bulunamadı."});
  const message=String(req.body?.message||"").trim().slice(0,300);
  if(!message)return res.status(400).json({error:"Mesaj boş olamaz."});
  io.to("user:"+target.id).emit("admin:announcement",{message,at:new Date().toISOString()});
  recordAdminAction("private_player_message",{id:target.id,username:target.username});
  res.json({ok:true});
});
app.post("/api/admin/users/:id/reset-password",adminAuth,async(req,res)=>{
  const db=readDB(),target=findUser(db,req.params.id);
  if(!target)return res.status(404).json({error:"Oyuncu bulunamadı."});
  const temporaryPassword=crypto.randomBytes(12).toString("base64url");
  target.password=await bcrypt.hash(temporaryPassword,12);writeDB(db);
  io.in("user:"+target.id).disconnectSockets(true);
  recordAdminAction("player_password_reset",{id:target.id,username:target.username});
  res.json({ok:true,temporaryPassword});
});
app.patch("/api/admin/settings",adminAuth,(req,res)=>{
  const db=readDB();ensureAdminData(db);
  const body=req.body||{},settings=db.settings;
  if(typeof body.maintenanceMode==="boolean")settings.maintenanceMode=body.maintenanceMode;
  if(typeof body.registrationOpen==="boolean")settings.registrationOpen=body.registrationOpen;
  if(typeof body.announcementEnabled==="boolean")settings.announcementEnabled=body.announcementEnabled;
  if(typeof body.announcement==="string")settings.announcement=body.announcement.trim().slice(0,500);
  for(const key of ["onlineGamesEnabled","publicRoomsEnabled","friendsEnabled","invitesEnabled","chatEnabled","leaderboardEnabled","practiceEnabled","aiEnabled","profileEnabled","showOnlinePlayers"]){
    if(typeof body[key]==="boolean")settings[key]=body[key];
  }
  if(typeof body.welcomeMessage==="string")settings.welcomeMessage=body.welcomeMessage.trim().slice(0,500);
  if(body.maxPublicRooms!==undefined){
    const limit=Number(body.maxPublicRooms);
    if(!Number.isInteger(limit)||limit<1||limit>500)return res.status(400).json({error:"Açık oda sınırı 1 ile 500 arasında olmalı."});
    settings.maxPublicRooms=limit;
  }
  if(body.startingRating!==undefined){
    const rating=Number(body.startingRating);
    if(!Number.isInteger(rating)||rating<100||rating>2000)return res.status(400).json({error:"Başlangıç ELO değeri 100 ile 2000 arasında olmalı."});
    settings.startingRating=rating;
  }
  writeDB(db);recordAdminAction("site_settings_updated",{settings:{maintenanceMode:settings.maintenanceMode,registrationOpen:settings.registrationOpen}});
  if(settings.maintenanceMode)for(const socket of io.sockets.sockets.values()){socket.emit("maintenance",{message:"ftbChess bakım moduna alındı."});socket.disconnect(true);}
  res.json({ok:true,settings:{...defaultSettings(),...settings}});
});
app.patch("/api/admin/users/:id/ban",adminAuth,(req,res)=>{
  const db=readDB(),target=findUser(db,req.params.id);
  if(!target)return res.status(404).json({error:"Oyuncu bulunamadı."});
  target.banned=true;
  target.banReason=String(req.body?.reason||"Topluluk kuralları ihlali.").trim().slice(0,300);
  target.bannedAt=new Date().toISOString();
  writeDB(db);recordAdminAction("player_banned",{id:target.id,username:target.username,reason:target.banReason});
  for(const room of activeRooms.values()){
    if(room.status!=="playing"||!room.guest)continue;
    const bannedWhite=room.host.id===target.id,bannedBlack=room.guest.id===target.id;
    if(!bannedWhite&&!bannedBlack)continue;
    room.status="finished";
    if(room.clock){room.clock.running=false;room.clock.turnStartedAt=null;}
    updateResult(room,new Chess(room.fen),bannedWhite?"black":"white");
    io.to(room.code).emit("room:update",roomView(room));
  }
  io.to("user:"+target.id).emit("account:banned",{message:"Yasaklandın. "+target.banReason});
  io.in("user:"+target.id).disconnectSockets(true);
  res.json({ok:true,user:{...safeUser(target),banned:true,banReason:target.banReason}});
});
app.patch("/api/admin/users/:id/unban",adminAuth,(req,res)=>{
  const db=readDB(),target=findUser(db,req.params.id);
  if(!target)return res.status(404).json({error:"Oyuncu bulunamadı."});
  target.banned=false;
  delete target.banReason;
  delete target.bannedAt;
  writeDB(db);recordAdminAction("player_unbanned",{id:target.id,username:target.username});
  res.json({ok:true,user:{...safeUser(target),banned:false,banReason:""}});
});
app.patch("/api/admin/users/:id/rating",adminAuth,(req,res)=>{
  const db=readDB(),target=findUser(db,req.params.id);
  if(!target)return res.status(404).json({error:"Oyuncu bulunamadı."});
  const rating=Number(req.body?.rating);
  if(!Number.isInteger(rating)||rating<0||rating>100000)return res.status(400).json({error:"ELO 0 ile 100000 arasında tam sayı olmalı."});
  const previousRating=ratingOf(target);target.rating=rating;
  writeDB(db);recordAdminAction("rating_changed",{id:target.id,username:target.username,from:previousRating,to:rating});
  res.json({ok:true,user:{...safeUser(target),banned:!!target.banned,banReason:target.banReason||""}});
});
app.get("/api/leaderboard",(_,res)=>{
  if(readDB().settings?.leaderboardEnabled===false)return res.status(503).json({error:"Oyuncu sıralaması geçici olarak kapatıldı."});
  const users=readDB().users.map(safeUser).sort((a,b)=>b.rating-a.rating).slice(0,100);
  res.json({users});
});
app.post("/api/practice-matches",auth,(req,res)=>{
  const clientId=String(req.body?.clientId||"").trim().slice(0,300);
  const gameType=String(req.body?.gameType||"bot");
  const botName=String(req.body?.botName||"Bilgisayar").trim().slice(0,24)||"Bilgisayar";
  const moves=Array.isArray(req.body?.moves)?req.body.moves.slice(0,250):[];
  if(!["bot","local"].includes(gameType))return res.status(400).json({error:"Maç türü geçersiz."});
  if(!clientId||!moves.length||moves.some(move=>typeof move!=="string"||move.length>24)){
    return res.status(400).json({error:"Maç kaydı geçersiz."});
  }
  const db=readDB(),player=findUser(db,req.user.id);
  if(!player)return res.status(404).json({error:"Oyuncu bulunamadı."});
  const duplicate=(db.matches||[]).find(match=>["bot","local"].includes(match.gameType)&&match.gameType===gameType&&match.clientId===clientId&&match.white?.id===player.id);
  if(duplicate)return res.json({ok:true,match:duplicate,duplicate:true});
  const chess=new Chess();
  try{
    for(const san of moves)chess.move(san);
  }catch{
    return res.status(400).json({error:"Maç hamleleri doğrulanamadı."});
  }
  if(!chess.isGameOver())return res.status(400).json({error:"Yalnızca tamamlanmış maçlar kaydedilebilir."});
  const result=chess.isCheckmate()?(chess.turn()==="w"?"black":"white"):"draw";
  const match={
    id:crypto.randomUUID(),gameType,clientId,roomCode:null,
    white:publicPlayer(player),black:{username:botName,isBot:gameType==="bot"},
    result,moves,endedAt:new Date().toISOString(),ratingUnchanged:true
  };
  db.matches.unshift(match);db.matches=db.matches.slice(0,5000);writeDB(db);
  res.json({ok:true,match});
});
app.get("/api/matches",auth,(req,res)=>{
  const db=readDB(), matches=db.matches.filter(m=>m.white.id===req.user.id||m.black.id===req.user.id).slice(0,100);
  res.json({matches});
});
function storeMatchAnalysis(match,raw){
  if(!Array.isArray(raw?.moves)||raw.moves.length!==match.moves.length||raw.moves.length>250) {
    return {error:"Analiz hamle sayısı maç kaydıyla eşleşmiyor."};
  }
  const allowed=new Set(["Parlak","Harika","En iyi","Mükemmel","İyi","Kitabî","Küçük hata","Kazanma fırsatı kaçtı","Mat fırsatı kaçtı","Fırsat kaçırıldı","Dikkatsizlik","Hata","Büyük hata"]);
  const moves=raw.moves.map((item,index)=>{
    const numeric=value=>Number.isFinite(Number(value))?Math.max(-20000,Math.min(20000,Number(value))):0;
    return {
      ply:index+1,
      color:item?.color==="b"?"b":"w",
      san:String(item?.san||match.moves[index]||"").slice(0,24),
      label:allowed.has(item?.label)?item.label:"İyi",
      symbol:String(item?.symbol||"").slice(0,4),
      detail:String(item?.detail||"").slice(0,180),
      lossCp:Math.max(0,Math.min(20000,numeric(item?.lossCp))),
      isBest:!!item?.isBest,
      bestMoveUci:String(item?.bestMoveUci||"").slice(0,8),
      bestMoveSan:String(item?.bestMoveSan||"").slice(0,24),
      beforeCp:numeric(item?.beforeCp),
      afterCp:numeric(item?.afterCp),
      scoreWhiteBefore:numeric(item?.scoreWhiteBefore),
      scoreWhiteAfter:numeric(item?.scoreWhiteAfter),
      beforeMate:item?.beforeMate==null?null:numeric(item.beforeMate),
      afterMate:item?.afterMate==null?null:numeric(item.afterMate),
      pv:Array.isArray(item?.pv)?item.pv.slice(0,8).map(move=>String(move).slice(0,12)):[]
    };
  });
  const accuracy={white:Math.max(0,Math.min(100,Number(raw?.accuracy?.white)||0)),black:Math.max(0,Math.min(100,Number(raw?.accuracy?.black)||0))};
  const allowedSummary=["brilliant","great","excellent","best","good","book","inaccuracy","mistake","blunder","missedWin","missedMate"];
  const summary={};
  for(const key of allowedSummary)summary[key]=Math.max(0,Math.min(moves.length,Number(raw?.summary?.[key])||0));
  match.analysis={version:Math.max(3,Number(raw?.version)||3),engine:"Stockfish 19 Lite",method:"Tarayıcı içi Stockfish analizi",accuracyModel:String(raw?.accuracyModel||"Beklenen skor kaybına dayalı yaklaşık doğruluk").slice(0,100),createdAt:new Date().toISOString(),opening:String(raw?.opening||"Açılış adı belirlenemedi").slice(0,100),accuracy,summary,moves};
  return {analysis:match.analysis};
}
app.put("/api/matches/:id/analysis",auth,(req,res)=>{
  const db=readDB(),match=(db.matches||[]).find(item=>item.id===req.params.id);
  if(!match)return res.status(404).json({error:"Maç kaydı bulunamadı."});
  if(match.white?.id!==req.user.id&&match.black?.id!==req.user.id)return res.status(403).json({error:"Bu maçın analizini kaydetme yetkin yok."});
  const saved=storeMatchAnalysis(match,req.body?.analysis);
  if(saved.error)return res.status(400).json(saved);
  writeDB(db);res.json({ok:true,analysis:saved.analysis});
});
app.get("/api/users/search",auth,(req,res)=>{
  const normalizeUsername=value=>String(value||"").normalize("NFKD").replace(/[\\u0300-\\u036f]/g,"").replace(/[İı]/g,"i").toLowerCase();
  const query=normalizeUsername(req.query.q||"").trim();
  if(query.length<2)return res.json({users:[]});
  const db=readDB(),me=findUser(db,req.user.id),friends=new Set(me?.friends||[]),incoming=new Set(me?.friendRequests||[]);
  const users=(db.users||[]).filter(user=>user.id!==req.user.id&&!user.banned&&normalizeUsername(user.username).includes(query))
    .sort((a,b)=>Number(normalizeUsername(b.username).startsWith(query))-Number(normalizeUsername(a.username).startsWith(query))||a.username.localeCompare(b.username))
    .slice(0,8).map(user=>({...publicPlayer(user),friend:friends.has(user.id),requestPending:incoming.has(user.id)}));
  res.json({users});
});
app.get("/api/friends",auth,(req,res)=>{
  if(readDB().settings?.friendsEnabled===false)return res.status(403).json({error:"Arkadaşlık sistemi şu anda kapalı."});
  const db=readDB(), me=findUser(db,req.user.id);
  const friends=(me.friends||[]).map(id=>findUser(db,id)).filter(Boolean).map(safeUser);
  const requests=(me.friendRequests||[]).map(id=>findUser(db,id)).filter(Boolean).map(safeUser);
  res.json({friends,requests});
});
app.post("/api/friends/request",auth,(req,res)=>{
  if(readDB().settings?.friendsEnabled===false)return res.status(403).json({error:"Arkadaşlık sistemi şu anda kapalı."});
  const {username,userId}=req.body||{},db=readDB(),me=findUser(db,req.user.id);
  const target=userId?findUser(db,String(userId)):db.users.find(u=>u.username.toLowerCase()===String(username||"").trim().toLowerCase());
  if(!target)return res.status(404).json({error:"Oyuncu bulunamadı."});
  if(!me||target.id===me.id)return res.status(400).json({error:"Kendine arkadaşlık isteği gönderemezsin."});
  if(target.banned)return res.status(404).json({error:"Oyuncu bulunamadı."});
  if((me.friends||[]).includes(target.id))return res.status(409).json({error:"Bu oyuncu zaten arkadaşın."});
  target.friendRequests=target.friendRequests||[];
  if(target.friendRequests.includes(me.id))return res.status(409).json({error:"Bu oyuncuya zaten arkadaşlık isteği gönderdin."});
  target.friendRequests.push(me.id);
  writeDB(db);res.json({ok:true,message:target.username+" kullanıcısına arkadaşlık isteği gönderildi."});
});
app.post("/api/friends/accept",auth,(req,res)=>{
  if(readDB().settings?.friendsEnabled===false)return res.status(403).json({error:"Arkadaşlık sistemi şu anda kapalı."});
  const {userId}=req.body||{},db=readDB(),me=findUser(db,req.user.id),other=findUser(db,userId);
  if(!other||!(me.friendRequests||[]).includes(userId))return res.status(404).json({error:"İstek bulunamadı."});
  me.friendRequests=me.friendRequests.filter(id=>id!==userId);me.friends=me.friends||[];other.friends=other.friends||[];
  if(!me.friends.includes(userId))me.friends.push(userId);if(!other.friends.includes(me.id))other.friends.push(me.id);
  writeDB(db);res.json({ok:true});
});

const DAILY_PUZZLE_IDS=["mate-h8","mate-a8"];
function dailyPuzzleDateInfo(){
  const parts=new Intl.DateTimeFormat("en-CA",{timeZone:"Europe/Istanbul",year:"numeric",month:"2-digit",day:"2-digit"}).formatToParts(new Date());
  const value=Object.fromEntries(parts.map(part=>[part.type,part.value]));
  const date=value.year+"-"+value.month+"-"+value.day;
  const day=Math.floor(Date.UTC(Number(value.year),Number(value.month)-1,Number(value.day))/86400000);
  return {date,id:DAILY_PUZZLE_IDS[((day%DAILY_PUZZLE_IDS.length)+DAILY_PUZZLE_IDS.length)%DAILY_PUZZLE_IDS.length]};
}
app.get("/api/puzzles/daily",auth,(req,res)=>{
  const db=readDB(),user=findUser(db,req.user.id);
  if(!user)return res.status(404).json({error:"Kullanıcı bulunamadı."});
  const today=dailyPuzzleDateInfo();
  res.json({id:today.id,date:today.date,solved:user.dailyPuzzle?.date===today.date,reward:20});
});
app.post("/api/puzzles/daily/solve",auth,(req,res)=>{
  const db=readDB(),user=findUser(db,req.user.id);
  if(!user)return res.status(404).json({error:"Kullanıcı bulunamadı."});
  const today=dailyPuzzleDateInfo();
  if(String(req.body?.puzzleId||"")!==today.id)return res.status(409).json({error:"Günün bulmacası değişmiş. Sayfayı yenileyip tekrar dene."});
  if(user.dailyPuzzle?.date===today.date)return res.json({ok:true,alreadySolved:true,reward:0,coins:Number(user.coins)||0});
  const solutions={"mate-h8":{fen:"7k/8/5KQ1/8/8/8/8/8 w - - 0 1",from:"g6",to:"g7"},"mate-a8":{fen:"k7/8/1QK5/8/8/8/8/8 w - - 0 1",from:"b6",to:"b7"}};
  const solution=solutions[today.id];
  if(!solution||String(req.body?.from||"")!==solution.from||String(req.body?.to||"")!==solution.to)return res.status(400).json({error:"Günün mat hamlesi doğrulanamadı."});
  try{const challenge=new Chess(solution.fen),move=challenge.move({from:solution.from,to:solution.to,promotion:"q"});if(!move||!challenge.isCheckmate())return res.status(400).json({error:"Bulmaca çözümü geçerli bir mat değil."});}
  catch{return res.status(400).json({error:"Bulmaca çözümü doğrulanamadı."});}
  const reward=20;
  addCoins(db,user,reward,"daily_puzzle",{referenceId:"daily-puzzle:"+today.date,puzzleId:today.id});
  user.dailyPuzzle={date:today.date,puzzleId:today.id,solvedAt:new Date().toISOString()};
  writeDB(db);
  res.json({ok:true,alreadySolved:false,reward,coins:Number(user.coins)||0});
});
app.get("/api/achievements",auth,(req,res)=>{
  const db=readDB(),user=findUser(db,req.user.id);
  if(!user)return res.status(404).json({error:"Kullanıcı bulunamadı."});
  const played=(db.matches||[]).filter(match=>match.white?.id===user.id||match.black?.id===user.id);
  const wins=Number(user.wins)||0,draws=Number(user.draws)||0,losses=Number(user.losses)||0;
  const analyzed=played.filter(match=>Array.isArray(match.analysis?.moves)&&match.analysis.moves.length>0).length;
  const values=[
    ["first-win","İlk Zafer","İlk maç galibiyetini al.", "🏆",wins,1],
    ["ten-wins","Kazanan Oyuncu","10 maç kazan.","🥇",wins,10],
    ["fifty-wins","Satranç Ustası","50 maç kazan.","👑",wins,50],
    ["twenty-five-games","Sadık Oyuncu","25 tamamlanmış maça ulaş.","♟",played.length,25],
    ["analysis-five","Analiz Meraklısı","5 maçını Stockfish ile incele.","🔎",analyzed,5],
    ["social-three","İyi Dost","3 arkadaş edin.","🤝",(user.friends||[]).length,3],
    ["elo-five-hundred","ELO Yükselişi","500 ELO seviyesine ulaş.", "📈",ratingOf(user),500],
    ["win-streak-three","Seri Galibiyet","3 maçlık galibiyet serisi yakala.","🔥",Number(user.winStreak)||0,3]
  ];
  const achievements=values.map(([id,name,description,icon,current,target])=>({id,name,description,icon,current:Math.min(target,Math.max(0,Number(current)||0)),target,earned:Number(current)>=target}));
  res.json({achievements,stats:{games:played.length,wins,draws,losses,rating:ratingOf(user),friends:(user.friends||[]).length,analyzed}});
});
app.get("/api/friends/:friendId/messages",auth,(req,res)=>{
  if(readDB().settings?.friendsEnabled===false)return res.status(403).json({error:"Arkadaşlık sistemi şu anda kapalı."});
  const db=readDB(),me=findUser(db,req.user.id),other=findUser(db,req.params.friendId);
  if(!me||!other||!(me.friends||[]).includes(other.id)||!(other.friends||[]).includes(me.id))return res.status(403).json({error:"Mesajlaşmak için karşılıklı arkadaş olmalısınız."});
  db.friendMessages=Array.isArray(db.friendMessages)?db.friendMessages:[];
  const messages=db.friendMessages.filter(message=>(message.fromId===me.id&&message.toId===other.id)||(message.fromId===other.id&&message.toId===me.id)).slice(-100);
  res.json({messages,friend:{id:other.id,username:other.username}});
});
app.post("/api/friends/:friendId/messages",auth,(req,res)=>{
  if(readDB().settings?.friendsEnabled===false)return res.status(403).json({error:"Arkadaşlık sistemi şu anda kapalı."});
  const db=readDB(),me=findUser(db,req.user.id),other=findUser(db,req.params.friendId);
  if(!me||!other||!(me.friends||[]).includes(other.id)||!(other.friends||[]).includes(me.id))return res.status(403).json({error:"Mesaj göndermek için karşılıklı arkadaş olmalısınız."});
  const text=String(req.body?.text||"").trim().slice(0,1000);
  if(!text)return res.status(400).json({error:"Boş mesaj gönderilemez."});
  db.friendMessages=Array.isArray(db.friendMessages)?db.friendMessages:[];
  const minuteAgo=Date.now()-60000;
  const recentCount=db.friendMessages.filter(message=>message.fromId===me.id&&Date.parse(message.createdAt)>=minuteAgo).length;
  if(recentCount>=30)return res.status(429).json({error:"Çok hızlı mesaj gönderiyorsun. Bir dakika sonra tekrar dene."});
  const message={id:crypto.randomUUID(),fromId:me.id,toId:other.id,fromUsername:me.username,toUsername:other.username,text,createdAt:new Date().toISOString()};
  db.friendMessages.push(message);
  db.friendMessages=db.friendMessages.slice(-10000);
  writeDB(db);
  io.to("user:"+other.id).emit("friend-message:new",message);
  res.json({ok:true,message});
});
function createInvitedRoom(owner,timeControlMinutes){
  const selected=[1,3,5,10,15,20].includes(Number(timeControlMinutes))?Number(timeControlMinutes):10;
  const initialMs=selected*60*1000;
  const room={
    code:makeCode(),
    host:{id:owner.id,username:owner.username},
    guest:null,
    fen:new Chess().fen(),
    moves:[],
    status:"waiting",
    createdAt:Date.now(),
    resultSaved:false,
    timeControlMinutes:selected,
    hostConnected:false,
    guestConnected:false,
    clock:{whiteMs:initialMs,blackMs:initialMs,running:false,turnStartedAt:null}
  };
  activeRooms.set(room.code,room);
  return room;
}

app.get("/api/friends/invites",auth,(req,res)=>{
  if(readDB().settings?.invitesEnabled===false)return res.json({incoming:[],accepted:[]});
  const db=readDB(),me=findUser(db,req.user.id);
  if(!me)return res.status(404).json({error:"Kullanıcı bulunamadı."});
  const now=Date.now();
  me.gameInvites=(Array.isArray(me.gameInvites)?me.gameInvites:[]).filter(invite=>
    Number(invite.expiresAt)>now&&activeRooms.get(invite.roomCode)?.status==="waiting"
  );
  me.sentGameInvites=Array.isArray(me.sentGameInvites)?me.sentGameInvites:[];
  writeDB(db);
  res.json({
    incoming:me.gameInvites,
    accepted:me.sentGameInvites.filter(invite=>invite.status==="accepted"&&Number(invite.expiresAt)>now)
  });
});

app.post("/api/friends/invite",auth,(req,res)=>{
  if(readDB().settings?.invitesEnabled===false)return res.status(403).json({error:"Arkadaş maç davetleri şu anda kapalı."});
  if(readDB().settings?.friendsEnabled===false)return res.status(403).json({error:"Arkadaşlık sistemi şu anda kapalı."});
  const {friendId}=req.body||{};
  const requested=Number(req.body?.timeControlMinutes||10);
  const timeControlMinutes=[1,3,5,10,15,20].includes(requested)?requested:10;
  const db=readDB(),sender=findUser(db,req.user.id),recipient=findUser(db,friendId);
  if(!sender||!recipient)return res.status(404).json({error:"Oyuncu bulunamadı."});
  if(sender.id===recipient.id)return res.status(400).json({error:"Kendine davet gönderemezsin."});
  if(!(sender.friends||[]).includes(recipient.id)||!(recipient.friends||[]).includes(sender.id)){
    return res.status(403).json({error:"Yalnızca arkadaş listendeki oyuncuları davet edebilirsin."});
  }
  const now=Date.now(),expiresAt=now+30*60*1000;
  recipient.gameInvites=(Array.isArray(recipient.gameInvites)?recipient.gameInvites:[])
    .filter(invite=>Number(invite.expiresAt)>now&&activeRooms.get(invite.roomCode)?.status==="waiting");
  if(recipient.gameInvites.some(invite=>invite.fromId===sender.id)){
    return res.status(409).json({error:"Bu arkadaşına zaten bekleyen bir davet gönderdin."});
  }
  const room=createInvitedRoom(sender,timeControlMinutes);
  const invite={
    id:crypto.randomUUID(),
    fromId:sender.id,
    fromUsername:sender.username,
    roomCode:room.code,
    timeControlMinutes,
    createdAt:now,
    expiresAt,
    status:"pending"
  };
  recipient.gameInvites.push(invite);
  sender.sentGameInvites=(Array.isArray(sender.sentGameInvites)?sender.sentGameInvites:[])
    .filter(item=>Number(item.expiresAt)>now);
  sender.sentGameInvites.push({...invite,toId:recipient.id,toUsername:recipient.username});
  writeDB(db);
  io.to("user:"+recipient.id).emit("friend-invite:new",invite);
  res.json({ok:true,invite:{...invite,toUsername:recipient.username},message:recipient.username+" oyuncusuna "+timeControlMinutes+" dakikalık davet gönderildi."});
});

app.post("/api/friends/invites/:inviteId/accept",auth,(req,res)=>{
  if(readDB().settings?.friendsEnabled===false)return res.status(403).json({error:"Arkadaşlık sistemi şu anda kapalı."});
  if(readDB().settings?.invitesEnabled===false)return res.status(403).json({error:"Maç davetleri şu anda kapalı."});
  const db=readDB(),recipient=findUser(db,req.user.id);
  if(!recipient)return res.status(404).json({error:"Kullanıcı bulunamadı."});
  const invites=Array.isArray(recipient.gameInvites)?recipient.gameInvites:[];
  const index=invites.findIndex(invite=>invite.id===req.params.inviteId);
  if(index<0)return res.status(404).json({error:"Davet bulunamadı veya süresi doldu."});
  const invite=invites[index];
  if(Number(invite.expiresAt)<=Date.now()){
    recipient.gameInvites=invites.filter(item=>item.id!==invite.id);
    writeDB(db);
    return res.status(410).json({error:"Bu davetin süresi dolmuş."});
  }
  const room=activeRooms.get(invite.roomCode);
  if(!room||room.status!=="waiting"){
    recipient.gameInvites=invites.filter(item=>item.id!==invite.id);
    writeDB(db);
    return res.status(410).json({error:"Davet edilen oda artık mevcut değil."});
  }
  recipient.gameInvites=invites.filter(item=>item.id!==invite.id);
  const sender=findUser(db,invite.fromId);
  if(sender){
    sender.sentGameInvites=(Array.isArray(sender.sentGameInvites)?sender.sentGameInvites:[])
      .map(item=>item.id===invite.id?{...item,status:"accepted",acceptedAt:Date.now()}:item);
  }
  writeDB(db);
  io.to("user:"+invite.fromId).emit("friend-invite:accepted",{
    id:invite.id,
    roomCode:invite.roomCode,
    fromUsername:recipient.username,
    timeControlMinutes:invite.timeControlMinutes
  });
  res.json({ok:true,roomCode:invite.roomCode});
});

app.post("/api/friends/invites/:inviteId/dismiss",auth,(req,res)=>{
  const db=readDB(),me=findUser(db,req.user.id);
  if(!me)return res.status(404).json({error:"Kullanıcı bulunamadı."});
  const invite=(me.gameInvites||[]).find(item=>item.id===req.params.inviteId);
  me.gameInvites=(me.gameInvites||[]).filter(item=>item.id!==req.params.inviteId);
  if(invite){
    const room=activeRooms.get(invite.roomCode);
    if(room&&room.status==="waiting"&&room.host.id===invite.fromId) activeRooms.delete(room.code);
    const sender=findUser(db,invite.fromId);
    if(sender) sender.sentGameInvites=(sender.sentGameInvites||[]).filter(item=>item.id!==invite.id);
  }
  me.sentGameInvites=(me.sentGameInvites||[]).filter(item=>item.id!==req.params.inviteId);
  writeDB(db);
  res.json({ok:true});
});

app.post("/api/rooms",auth,(req,res)=>{
  cleanupStaleWaitingRooms();
  if(readDB().settings?.onlineGamesEnabled===false)return res.status(403).json({error:"Online maçlar yönetici tarafından kapatıldı."});
  const roomLimit=Math.max(1,Number(readDB().settings?.maxPublicRooms)||100);
  const waitingRoomCount=[...activeRooms.values()].filter(room=>room.status==="waiting").length;
  if(waitingRoomCount>=roomLimit)return res.status(429).json({error:"Açık oda sınırına ulaşıldı. Biraz sonra tekrar dene."});
  const requestedMinutes=Number(req.body?.timeControlMinutes||10);
  const timeControlMinutes=[5,10,15,20].includes(requestedMinutes)?requestedMinutes:10;
  const initialMs=timeControlMinutes*60*1000;
  const room={
    code:makeCode(),
    host:{id:req.user.id,username:req.user.username},
    guest:null,
    fen:new Chess().fen(),
    moves:[],
    status:"waiting",
    createdAt:Date.now(),
    resultSaved:false,
    timeControlMinutes,
    hostConnected:false,
    guestConnected:false,
    clock:{whiteMs:initialMs,blackMs:initialMs,running:false,turnStartedAt:null}
  };
  activeRooms.set(room.code,room);res.json({room:roomView(room)});
});
app.get("/api/rooms/public",auth,(req,res)=>{
  cleanupStaleWaitingRooms();
  if(readDB().settings?.publicRoomsEnabled===false)return res.json({rooms:[]});
  const rooms=[...activeRooms.values()]
    .filter(room=>{
      const waiting=room.status==="waiting"&&!room.guest&&room.host.id!==req.user.id;
      const live=room.status==="playing"&&room.guest&&room.host.id!==req.user.id&&room.guest.id!==req.user.id;
      return waiting||live;
    })
    .sort((a,b)=>(a.status==="playing"?0:1)-(b.status==="playing"?0:1)||a.createdAt-b.createdAt)
    .slice(0,Math.max(1,Number(readDB().settings?.maxPublicRooms)||100))
    .map(room=>({
      code:room.code,
      host:{username:room.host.username},
      guest:room.guest?{username:room.guest.username}:null,
      status:room.status,
      createdAt:room.createdAt,
      timeControlMinutes:room.timeControlMinutes||10
    }));
  res.json({rooms});
});
app.get("/api/rooms/:code",auth,(req,res)=>{
  const room=activeRooms.get(req.params.code.toUpperCase());
  if(!room)return res.status(404).json({error:"Oda bulunamadı veya sunucu yeniden başladı."});
  res.json({room:roomView(room)});
});

io.use((socket,next)=>{
  try{
    if(readDB().settings?.maintenanceMode)return next(new Error("MAINTENANCE"));
    const identity=jwt.verify(socket.handshake.auth?.token,SECRET);
    const account=findUser(readDB(),identity.id);
    if(identity.role==="admin"||!account||account.banned)return next(new Error(account?.banned?"BANNED":"AUTH_REQUIRED"));
    socket.user={...identity,username:account.username};
    next();
  }catch{next(new Error("AUTH_REQUIRED"));}
});
io.on("connection",socket=>{
  socket.join("user:"+socket.user.id);
  socket.on("room:join",({code}={},ack)=>{
    if(readDB().settings?.onlineGamesEnabled===false){ack?.({ok:false,error:"Online maçlar yönetici tarafından kapatıldı."});return;}
    const room=activeRooms.get(String(code||"").toUpperCase());
    if(!room){
      const message="Oda bulunamadı veya sunucu yeniden başladı.";
      ack?.({ok:false,error:message});
      return socket.emit("room:error",message);
    }

    const isHost=room.host.id===socket.user.id;
    const isGuest=room.guest?.id===socket.user.id;
    const isSpectator=!isHost&&!isGuest;
    let tookGuestSeat=false;
    if(isSpectator&&room.status==="waiting"&&!room.guest){
      room.guest={id:socket.user.id,username:socket.user.username};
      room.guestConnected=true;
      room.status="playing";
      tookGuestSeat=true;
    }else if(isSpectator&&room.status==="playing"&&room.guest){
      // Third and subsequent users join as read-only spectators.
    }else if(isSpectator){
      const message="Bu maç artık izlenemiyor.";
      ack?.({ok:false,error:message});
      return socket.emit("room:error",message);
    }

    if(isHost) room.hostConnected=true;
    if(isGuest) room.guestConnected=true;
    const joinedAsPlayer=isHost||isGuest||tookGuestSeat;
    if(joinedAsPlayer&&room.hostConnected&&room.guestConnected&&room.clock&&!room.clock.running){
      room.clock.running=true;
      room.clock.turnStartedAt=Date.now();
    }
    Promise.resolve(socket.join(room.code)).then(()=>{
      io.to(room.code).emit("room:update",roomView(room));
      ack?.({ok:true,room:roomView(room),spectator:isSpectator&&!tookGuestSeat});
    }).catch(err=>{
      console.error("Odaya katılma hatası:",err);
      ack?.({ok:false,error:"Odaya katılırken bağlantı hatası oluştu."});
    });
  });
  socket.on("game:move",({code,from,to,promotion}={})=>{
    if(readDB().settings?.onlineGamesEnabled===false)return socket.emit("game:error","Online maçlar yönetici tarafından kapatıldı.");
    const room=activeRooms.get(String(code||"").toUpperCase());
    if(!room||room.status!=="playing"||room.resultSaved)return;
    const isHost=room.host.id===socket.user.id,isGuest=room.guest?.id===socket.user.id;
    if(!isHost&&!isGuest)return;
    const chess=new Chess(room.fen), movingSide=chess.turn(), whiteTurn=movingSide==="w";
    if((whiteTurn&&!isHost)||(!whiteTurn&&!isGuest))return socket.emit("game:error","Sıra rakibinde.");

    const now=Date.now();
    if(room.clock?.running&&room.clock.turnStartedAt){
      const clockSide=movingSide==="w"?"white":"black";
      const remainingKey=clockSide+"Ms";
      room.clock[remainingKey]=Math.max(0,room.clock[remainingKey]-(now-room.clock.turnStartedAt));
      room.clock.turnStartedAt=null;
      if(room.clock[remainingKey]<=0){
        room.clock.running=false;
        room.status="finished";
        updateResult(room,chess,movingSide==="w"?"black":"white");
        io.to(room.code).emit("room:update",roomView(room));
        return;
      }
    }

    try{
      const move=chess.move({from,to,promotion:promotion||"q"});
      if(!move){
        if(room.clock?.running) room.clock.turnStartedAt=now;
        return;
      }
      room.drawOfferBy=null;
      room.fen=chess.fen();room.moves.push(move.san);
      if(chess.isGameOver()){
        room.status="finished";
        if(room.clock){room.clock.running=false;room.clock.turnStartedAt=null;}
        updateResult(room,chess);
      }else if(room.clock?.running){
        room.clock.turnStartedAt=now;
      }
      io.to(room.code).emit("room:update",{...roomView(room,false),lastMove:move.san,lastMoveFrom:move.from,lastMoveTo:move.to,lastMovePiece:move.piece,lastMoveColor:move.color,lastMovePromotion:move.promotion||null,result:room.result||null});
    }catch{
      if(room.clock?.running) room.clock.turnStartedAt=now;
      socket.emit("game:error","Geçersiz hamle.");
    }
  });
  socket.on("game:draw-offer",({code}={})=>{
    const room=activeRooms.get(String(code||"").toUpperCase());
    if(!room||room.status!=="playing"||room.resultSaved)return;
    const isHost=room.host.id===socket.user.id,isGuest=room.guest?.id===socket.user.id;
    if((!isHost&&!isGuest)||room.drawOfferBy)return;
    room.drawOfferBy=socket.user.id;
    socket.to(room.code).emit("room:draw-offer",{code:room.code,from:socket.user.id,fromUsername:socket.user.username});
    socket.emit("room:draw-response",{message:"Beraberlik teklifin rakibine gönderildi."});
  });
  socket.on("game:draw-response",({code,accept}={})=>{
    const room=activeRooms.get(String(code||"").toUpperCase());
    if(!room||room.status!=="playing"||room.resultSaved||!room.drawOfferBy||room.drawOfferBy===socket.user.id)return;
    const isHost=room.host.id===socket.user.id,isGuest=room.guest?.id===socket.user.id;
    if(!isHost&&!isGuest)return;
    const offerer=room.drawOfferBy;
    room.drawOfferBy=null;
    if(accept){
      room.status="finished";
      if(room.clock){room.clock.running=false;room.clock.turnStartedAt=null;}
      updateResult(room,new Chess(room.fen));
      io.to(room.code).emit("room:update",roomView(room));
    }else{
      io.to(room.code).emit("room:draw-response",{message:"Beraberlik teklifi reddedildi."});
    }
  });
  socket.on("game:resign",({code}={})=>{
    const room=activeRooms.get(String(code||"").toUpperCase());
    if(!room||room.status!=="playing"||room.resultSaved)return;
    const isHost=room.host.id===socket.user.id,isGuest=room.guest?.id===socket.user.id;
    if(!isHost&&!isGuest)return;
    // Do not record an early resignation until both players have made at least one move.
    // room.moves stores half-moves (plies), so two moves means one move by each player.
    if((room.moves?.length||0)<2){
      room.status="finished";
      room.resignedBy=socket.user.id;
      room.finishReason="early_abandonment";
      room.unrated=true;
      room.result=null;
      room.matchId=null;
      room.resultSaved=true;
      if(room.clock){room.clock.running=false;room.clock.turnStartedAt=null;}
      io.to(room.code).emit("room:update",{...roomView(room),result:null});
      return;
    }
    const chess=new Chess(room.fen);
    // Once both players have moved, resignation is a rated decisive result.
    chess.load("8/8/8/8/8/8/4k3/4K3 w - - 0 1");
    room.status="finished";room.resignedBy=socket.user.id;room.finishReason="resignation";
    if(room.clock){room.clock.running=false;room.clock.turnStartedAt=null;}
    const db=readDB(),white=findUser(db,room.host.id),black=findUser(db,room.guest.id);
    if(white&&black){
      const winner=isHost?"black":"white",ew=1/(1+Math.pow(10,(ratingOf(black)-ratingOf(white))/400)),eb=1-ew,k=24;
      white.rating=Math.max(100,Math.round(ratingOf(white)+k*((winner==="white"?1:0)-ew)));
      black.rating=Math.max(100,Math.round(ratingOf(black)+k*((winner==="black"?1:0)-eb)));
      if(winner==="white"){white.wins=(white.wins||0)+1;black.losses=(black.losses||0)+1;}else{black.wins=(black.wins||0)+1;white.losses=(white.losses||0)+1;}
      const matchId=crypto.randomUUID();
      room.matchId=matchId;
      db.matches.unshift({id:matchId,roomCode:room.code,white:publicPlayer(white),black:publicPlayer(black),result:winner,whiteRating:white.rating,blackRating:black.rating,moves:room.moves.slice(),endedAt:new Date().toISOString(),resignation:true});
      ensureEconomyData(db);const winnerUser=winner==="white"?white:black,loserUser=winner==="white"?black:white;addCoins(db,winnerUser,Number(db.economy.winReward??80),"match_win",{matchId,roomCode:room.code,resignation:true});addCoins(db,loserUser,Number(db.economy.lossReward??10),"match_loss",{matchId,roomCode:room.code,resignation:true});winnerUser.winStreak=(Number(winnerUser.winStreak)||0)+1;loserUser.winStreak=0;const streakRewards={3:Number(db.economy.streak3Reward)||0,5:Number(db.economy.streak5Reward)||0,10:Number(db.economy.streak10Reward)||0};const streakBonus=streakRewards[winnerUser.winStreak]||0;if(streakBonus)addCoins(db,winnerUser,streakBonus,"win_streak_bonus",{matchId,streak:winnerUser.winStreak,roomCode:room.code,resignation:true});
      writeDB(db);room.result=winner;room.resultSaved=true;
    }
    io.to(room.code).emit("room:update",{...roomView(room),result:room.result||null});
  });
  socket.on("room:leave",({code}={})=>{
    const room=activeRooms.get(String(code||"").toUpperCase());
    if(!room)return;
    socket.leave(room.code);
    if(room.guest?.id===socket.user.id){
      room.guest=null;room.status="waiting";room.fen=new Chess().fen();room.moves=[];room.resultSaved=false;room.result=null;room.matchId=null;room.unrated=false;
      if(room.clock){const fullMs=room.timeControlMinutes*60*1000;room.clock.whiteMs=fullMs;room.clock.blackMs=fullMs;room.clock.running=false;room.clock.turnStartedAt=null;}
      io.to(room.code).emit("room:update",roomView(room));
    }else if(room.host.id===socket.user.id){
      activeRooms.delete(room.code);
      io.to(room.code).emit("room:error","Oda sahibi odadan ayrıldı; oda kapatıldı.");
    }
  });
  socket.on("disconnecting",()=>{
    for(const code of socket.rooms){
      const room=activeRooms.get(code);
      if(!room)continue;
      if(room.host?.id===socket.user?.id){
        activeRooms.delete(code);
        io.to(code).emit("room:error","Oda sahibi ayrıldı; oda kapatıldı.");
      }else if(room.guest?.id===socket.user?.id){
        room.guest=null;room.status="waiting";room.fen=new Chess().fen();room.moves=[];room.resultSaved=false;room.result=null;room.matchId=null;room.unrated=false;
        if(room.clock){const fullMs=room.timeControlMinutes*60*1000;room.clock.whiteMs=fullMs;room.clock.blackMs=fullMs;room.clock.running=false;room.clock.turnStartedAt=null;}
        io.to(code).emit("room:update",roomView(room));
      }
    }
  });
  socket.on("room:chat",({code,message}={},ack)=>{
    if(readDB().settings?.chatEnabled===false){ack?.({ok:false,error:"Oda sohbeti yönetici tarafından kapatıldı."});return;}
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

const roomCleanupInterval=setInterval(()=>cleanupStaleWaitingRooms(),60*1000);
roomCleanupInterval.unref?.();

const clockInterval=setInterval(()=>{
  const now=Date.now();
  for(const room of activeRooms.values()){
    if(room.status!=="playing"||!room.clock?.running||!room.clock.turnStartedAt) continue;
    let side;
    try{side=new Chess(room.fen).turn();}catch{continue;}
    const key=(side==="w"?"white":"black")+"Ms";
    const remaining=room.clock[key]-(now-room.clock.turnStartedAt);
    if(remaining<=0){
      room.clock[key]=0;
      room.clock.running=false;
      room.clock.turnStartedAt=null;
      room.status="finished";
      updateResult(room,new Chess(room.fen),side==="w"?"black":"white");
      io.to(room.code).emit("room:update",roomView(room));
    }
  }
},500);
clockInterval.unref?.();

const PORT=process.env.PORT||3001;
initializeDatabase().then(() => {
  server.listen(PORT,"0.0.0.0",()=>console.log(`ftbChess API hazır: http://localhost:${PORT}`));
}).catch(err => {
  console.error("Veritabanı başlatılamadı:", err);
  process.exit(1);
});

app.post("/api/guest",async(req,res)=>{
  try{
    const passwordHash=await bcrypt.hash(crypto.randomBytes(32).toString("hex"),12);
    const user=await serializeRegistration(async()=>{
      const db=readDB();db.users=Array.isArray(db.users)?db.users:[];
      let username="",attempts=0;
      do{username="Misafir "+(100+crypto.randomInt(0,9900));attempts++;}
      while(db.users.some(u=>String(u.username||"").toLowerCase()===username.toLowerCase())&&attempts<100);
      if(db.users.some(u=>String(u.username||"").toLowerCase()===username.toLowerCase()))throw new Error("Misafir adı oluşturulamadı.");
      const startingRating=Number(db.settings?.startingRating),createdAt=new Date().toISOString();
      const created={id:crypto.randomUUID(),username,email:"",password:passwordHash,guest:true,rating:Number.isInteger(startingRating)&&startingRating>=100&&startingRating<=2000?startingRating:200,wins:0,losses:0,draws:0,friends:[],friendRequests:[],createdAt,lastLoginAt:createdAt};
      db.users.push(created);writeDB(db);recordUserActivity("account_created",created,{source:"guest"});return created;
    });
    const token=jwt.sign({id:user.id,username:user.username},SECRET,{expiresIn:"30d"});
    res.json({token,user:safeUser(user)});
  }catch(error){console.error("Misafir hesabı oluşturma hatası:",error);res.status(500).json({error:"Misafir hesabı oluşturulamadı. Tekrar dene."});}
});
