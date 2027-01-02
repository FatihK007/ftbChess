import React, { useEffect, useMemo, useRef, useState } from "react";
import { Chess } from "chess.js";
import { io } from "socket.io-client";
import DailyPuzzle from "./DailyPuzzle.jsx";
import { LANGUAGES, applyDocumentLanguage, getInitialLanguage } from "./i18n.js";

const API = (import.meta.env.VITE_API_URL || (import.meta.env.PROD ? "https://ftbchess.onrender.com" : "http://localhost:3001")).replace(/\/+$/, "");
const TOKEN_KEY = "ftbchess_token";
const avatarProductNames = {"avatar-gold-knight":"Altın At","avatar-royal-king":"Kraliyet Şahı","avatar-neon-queen":"Neon Vezir","avatar-silver-rook":"Gümüş Kale","avatar-ice-bishop":"Buz Fili","avatar-crimson-pawn":"Kızıl Piyon","avatar-emerald-queen":"Zümrüt Vezir","avatar-shadow-knight":"Gölge At"};
const avatarPalette = {
  "avatar-gold-knight":["#fff0b3","#d99a22","#70420b","♞"],
  "avatar-royal-king":["#f0d8ff","#8d55c7","#48216f","♚"],
  "avatar-neon-queen":["#ffe6ff","#ff35d3","#35106f","♛"],
  "avatar-silver-rook":["#eef4fb","#8fa5bd","#34475e","♜"],
  "avatar-ice-bishop":["#d9f8ff","#58bcd9","#15556e","♝"],
  "avatar-crimson-pawn":["#ffd8dd","#e75b70","#8e2035","♟"],
  "avatar-emerald-queen":["#d4f8e5","#48b783","#155b3e","♛"],
  "avatar-shadow-knight":["#d9d8e8","#55516d","#28243d","♞"]
};
function renderAvatarGraphic(avatarId, fallback="♟"){
  const palettes = {
    "avatar-gold-knight":["#fff2c9","#d7a13e","#69400f","#f9d77c"],
    "avatar-royal-king":["#f7e4ff","#a875d0","#40205f","#e4c4ff"],
    "avatar-neon-queen":["#fff0ff","#f04bd5","#43105d","#ff8ce9"],
    "avatar-silver-rook":["#f4f8ff","#a9bdd1","#34465d","#d9e8f8"],
    "avatar-ice-bishop":["#e8fcff","#75cde0","#20576d","#baf4ff"],
    "avatar-crimson-pawn":["#ffe7e9","#d65c70","#762333","#ffb3bd"],
    "avatar-emerald-queen":["#e0ffef","#58bd8a","#15533c","#a4f4c7"],
    "avatar-shadow-knight":["#e4e5f1","#77768d","#242638","#c3c4dc"],
    "avatar-aurora-queen":["#e5fff8","#45bfae","#173d61","#c3fff0"],
    "avatar-royal-knight":["#e9f4ff","#7897bd","#1b2d4b","#b7d9ff"]
  };
  const [light,mid,dark,shine] = palettes[avatarId] || ["#eef2f8","#929daf","#354052","#fff"];
  const knightShape = <>
    {/* Gerçek satranç atı formunda baş, uzun burun ve boyun */}
    <path d="M23 78C20 70 22 61 27 54L34 46 31 39 19 38 12 34 13 28 22 24 34 22 43 15 48 8 54 13 59 20 68 23 73 31 72 39 67 45 66 54C67 64 75 72 80 80L23 84Z"/>
    {/* Kulaklar ve yele hattı */}
    <path d="M45 17 43 4Q48 2 52 8L57 21Z" fill={light}/>
    <path d="M56 20 64 8 66 25 62 31Z" fill={mid}/>
    <path d="M54 13 63 19 71 30 75 43 73 56 77 68 87 79 77 83 68 72 64 60 62 48 66 39 63 29Z" fill={dark}/>
    <path d="M66 28 70 37 67 46M65 45 70 55 68 65M69 62 76 73M58 18 61 27" fill="none" stroke={shine} strokeWidth="1.7" strokeLinecap="round"/>
    {/* Alın, yüz ve burun */}
    <path d="M44 20Q54 18 63 27L66 36 59 42 51 40 44 46 34 47 27 42 18 39 13 34 19 29 31 28Z" fill={light}/>
    <path d="M33 29Q42 25 50 29L54 36 47 42 35 44 25 40 18 35Z" fill={mid}/>
    <path d="M18 32 11 33 10 38 19 42 26 39 24 34Z" fill={shine}/>
    <path d="M11 35 17 37" stroke={dark} strokeWidth="1.8" strokeLinecap="round"/>
    <ellipse cx="20" cy="31.5" rx="2.1" ry="2.8" fill="#17120c" stroke={shine} strokeWidth="1"/>
    {/* Göz, kaş ve yanak */}
    <path d="M43 25Q49 20 56 26" fill="none" stroke={dark} strokeWidth="2.5" strokeLinecap="round"/>
    <ellipse cx="50" cy="28" rx="2.3" ry="2.8" fill="#17120c" stroke={shine} strokeWidth="1"/>
    <circle cx="50.7" cy="27.2" r=".8" fill="#fff"/>
    <path d="M54 33Q62 34 63 42Q61 52 52 55Q43 53 42 45Q43 37 54 33Z" fill={mid} stroke={dark} strokeOpacity=".35" strokeWidth="1"/>
    <path d="M47 39Q54 35 60 40" fill="none" stroke={light} strokeWidth="1.8" strokeLinecap="round"/>
    {/* Boyun ve göğüs: geniş, aşağı doğru birleşen at silüeti */}
    <path d="M42 43Q38 54 31 61Q25 70 28 81L72 82Q67 72 62 62L61 49Q56 56 49 55Z" fill={mid}/>
    <path d="M42 49Q35 62 34 76M51 55Q44 66 43 79M59 55Q60 67 66 78" fill="none" stroke={shine} strokeWidth="2.2" strokeLinecap="round" opacity=".9"/>
    {/* Klasik parlak satranç kaidesi */}
    <path d="M29 78Q50 84 72 78L77 85Q50 92 24 85Z" fill={light}/>
    <path d="M24 85Q50 92 77 85L83 91Q51 98 18 91Z" fill={dark}/>
    <path d="M18 91Q50 98 83 91L81 96Q50 103 20 96Z" fill={mid}/>
    <path d="M29 87Q50 93 72 87" fill="none" stroke={shine} strokeWidth="1.8" strokeLinecap="round"/>
  </>;
  const pieces = {
    "avatar-gold-knight": { name:"Altın At", shape:knightShape },
    "avatar-royal-king": {
      name:"Kraliyet Şahı",
      shape:<>
        <path d="M31 30 23 14 39 25 50 8 61 25 77 14 69 30 65 39H35Z"/>
        <path d="M46 7h8v21h-8z" fill={shine}/>
        <path d="M50 3v27M41 13h18" stroke={shine} strokeWidth="3.2" strokeLinecap="round"/>
        <path d="M34 39Q50 33 66 39L63 68Q50 75 37 68Z"/>
        <path d="M38 45Q50 50 62 45M37 59Q50 64 63 59" fill="none" stroke={shine} strokeWidth="2.2"/>
        <path d="M43 40 50 47 57 40" fill="none" stroke={light} strokeWidth="2"/>
        <path d="M32 69 27 78H73L68 69Z"/>
        <path d="M23 78H77L84 88H16Z"/>
        <path d="M19 89H81V94H19Z"/>
        <path d="M32 83H68" stroke={shine} strokeWidth="2"/>
      </>
    },
    "avatar-neon-queen": {
      name:"Neon Vezir",
      shape:<>
        <path d="M25 37 17 17 36 31 50 9 64 31 83 17 75 37 68 46H32Z"/>
        <circle cx="17" cy="16" r="4.8" fill={shine}/><circle cx="50" cy="8" r="5.3" fill={shine}/><circle cx="83" cy="16" r="4.8" fill={shine}/>
        <path d="M34 44Q50 49 66 44L62 70H38Z"/>
        <path d="M29 72H71L80 85H20Z"/>
        <path d="M22 86H78V93H22Z"/>
        <path d="M27 36 36 42 50 20 64 42 73 36M39 52H61M37 64H63" fill="none" stroke={shine} strokeWidth="2.4" strokeLinejoin="round"/>
        <path d="m50 20 6 12-6 7-6-7Z" fill={shine}/>
        <path d="M44 48 50 53 56 48" fill="none" stroke="#fff" strokeWidth="1.7"/>
      </>
    },
    "avatar-silver-rook": {
      name:"Gümüş Kale",
      shape:<>
        <path d="M22 13H36V27H44V13H57V27H65V13H79V43H22Z"/>
        <path d="M29 43H71L68 72H32Z"/>
        <path d="M36 48V68M50 47V69M64 48V68" stroke={shine} strokeWidth="2.2" strokeOpacity=".9"/>
        <path d="M31 43H69" stroke="#fff" strokeWidth="2" strokeOpacity=".75"/>
        <path d="M27 72H73L80 84H20Z"/>
        <path d="M17 85H83V93H17Z"/>
        <path d="M39 52H44M56 52H61" stroke={dark} strokeWidth="2.4" strokeLinecap="round"/>
      </>
    },
    "avatar-ice-bishop": {
      name:"Buz Fili",
      shape:<>
        <path d="M50 9Q31 9 27 27 23 43 39 53L33 72H67L61 53Q77 43 73 27 69 9 50 9Z"/>
        <path d="M62 16 38 51" stroke={shine} strokeWidth="5" strokeLinecap="round"/>
        <path d="m50 10 8 9-8 9-8-9Z" fill={light}/>
        <path d="M39 55Q50 61 61 55M36 65H64" fill="none" stroke={shine} strokeWidth="2"/>
        <path d="M31 73H69L78 85H22Z"/>
        <path d="M19 86H81V93H19Z"/>
        <path d="M43 31 50 38 57 31" fill="none" stroke="#fff" strokeWidth="1.8"/>
      </>
    },
    "avatar-crimson-pawn": {
      name:"Kızıl Piyon",
      shape:<>
        <circle cx="50" cy="23" r="15"/>
        <path d="M38 38Q37 48 28 64L23 74H77L72 64Q63 48 62 38Z"/>
        <path d="M41 43Q50 49 59 43M35 62H65" fill="none" stroke={shine} strokeWidth="2.3" strokeLinecap="round"/>
        <path d="M24 74H76L83 86H17Z"/>
        <path d="M19 87H81V94H19Z"/>
        <path d="M42 14Q50 9 58 14" fill="none" stroke={shine} strokeWidth="2.5" strokeLinecap="round"/>
        <ellipse cx="45" cy="21" rx="2" ry="3" fill={light} opacity=".7"/>
      </>
    },
    "avatar-emerald-queen": {
      name:"Zümrüt Vezir",
      shape:<>
        <path d="M25 39 19 22 36 31 42 17 50 29 58 17 64 31 81 22 75 39 68 47H32Z"/>
        <path d="M19 22 23 15 28 23M42 17 45 9 50 17 55 9 58 17M72 23 77 15 81 22" fill="none" stroke={shine} strokeWidth="2.4" strokeLinecap="round"/>
        <path d="M35 45Q50 51 65 45L62 70H38Z"/>
        <path d="M29 72H71L80 85H20Z"/>
        <path d="M22 86H78V93H22Z"/>
        <path d="M50 23 57 35 50 42 43 35Z" fill={shine}/>
        <path d="M38 53H62M37 64H63" stroke={shine} strokeWidth="2"/>
      </>
    },
    "avatar-shadow-knight": { name:"Gölge At", shape:knightShape },
    "avatar-aurora-queen": {
      name:"Aurora Vezir",
      shape:<>
        <path d="M50 8 58 24 76 15 69 35 84 43 66 49 63 70H37L34 49 16 43 31 35 24 15 42 24Z"/>
        <circle cx="50" cy="9" r="4" fill={shine}/><circle cx="24" cy="15" r="3.5" fill={shine}/><circle cx="76" cy="15" r="3.5" fill={shine}/>
        <path d="M36 49Q50 56 64 49L61 72H39Z"/>
        <path d="M31 73H69L79 86H21Z"/><path d="M18 87H82V94H18Z"/>
        <path d="M50 22 58 37 50 47 42 37Z" fill={shine}/>
        <path d="M36 58Q50 64 64 58M39 68H61" fill="none" stroke={shine} strokeWidth="2.3"/>
      </>
    },
    "avatar-royal-knight": {
      name:"Kraliyet Atı",
      shape:<>
        {/* Daha klasik, dik boyunlu ve ileri uzanan at başı */}
        <path d="M27 80Q22 69 28 58L38 47 35 38 20 35 14 29 18 23 34 22 43 13 48 5 54 11 58 20 69 26 74 38 69 49 63 55 64 67 76 81Z"/>
        <path d="M43 16 42 3Q48 0 53 8L57 22Z" fill={light}/>
        <path d="M58 20 67 10 68 28 63 34Z" fill={mid}/>
        <path d="M20 28 12 29 14 36 25 40 32 35 29 28Z" fill={shine}/>
        <path d="M15 32 22 35" stroke={dark} strokeWidth="2" strokeLinecap="round"/>
        <path d="M43 25Q51 19 59 26" fill="none" stroke={dark} strokeWidth="2.6" strokeLinecap="round"/>
        <ellipse cx="52" cy="29" rx="2.5" ry="3" fill="#101827"/><circle cx="52.8" cy="28.1" r=".8" fill="#fff"/>
        {/* Lacivert yele ve gümüş yele çizgileri */}
        <path d="M53 14 64 20 72 33 75 46 69 57 73 69 85 81 74 85 63 73 58 61 57 49 63 38 59 29Z" fill={dark}/>
        <path d="M64 27 69 38 64 48M61 46 66 57 64 67M67 64 77 77" fill="none" stroke={shine} strokeWidth="2" strokeLinecap="round"/>
        {/* Göğüs ve zırh */}
        <path d="M43 46Q36 59 31 80H73Q68 68 62 54L60 44Z" fill={mid}/>
        <path d="M43 52 37 76M52 53 49 78M60 52 66 76" stroke={light} strokeWidth="2.3" fill="none" strokeLinecap="round"/>
        <path d="m48 57 5 6-5 7-5-7Z" fill={shine}/>
        <path d="M29 79Q51 86 73 79L79 86Q51 94 23 86Z" fill={light}/>
        <path d="M22 87H81L85 93H18Z" fill={dark}/>
        <path d="M20 93H83V97H20Z" fill={mid}/>
      </>
    }
  };
  const piece=pieces[avatarId];
  const uid=(avatarId||"default").replace(/[^a-zA-Z0-9_-]/g,"");
  const glow=avatarId==="avatar-neon-queen"||avatarId==="avatar-emerald-queen";
  return <svg className={"avatar-art-svg "+(glow?"avatar-neon-art":"")} viewBox="0 0 100 100" role="img" aria-label={piece?.name||"Satranç taşı profil görseli"}>
    <defs>
      <radialGradient id={"avatar-bg-"+uid} cx="32%" cy="22%" r="90%"><stop stopColor={light}/><stop offset=".48" stopColor={mid}/><stop offset="1" stopColor={dark}/></radialGradient>
      <linearGradient id={"piece-metal-"+uid} x1="0" y1="0" x2="1" y2="1"><stop stopColor="#fff"/><stop offset=".16" stopColor={light}/><stop offset=".42" stopColor={mid}/><stop offset=".78" stopColor={dark}/><stop offset="1" stopColor="#080c14"/></linearGradient>
      <linearGradient id={"piece-side-"+uid} x1="0" y1="0" x2="0" y2="1"><stop stopColor={light}/><stop offset=".48" stopColor={mid}/><stop offset="1" stopColor={dark}/></linearGradient>
      <filter id={"piece-glow-"+uid} x="-70%" y="-70%" width="240%" height="240%"><feGaussianBlur stdDeviation="2.7" result="blur"/><feMerge><feMergeNode in="blur"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
      <filter id={"piece-shadow-"+uid} x="-40%" y="-40%" width="180%" height="200%"><feGaussianBlur stdDeviation="2.4"/></filter>
    </defs>
    <circle cx="50" cy="50" r="49" fill={"url(#avatar-bg-"+uid+")"}/>
    <circle cx="50" cy="50" r="46.5" fill="none" stroke="#fff" strokeOpacity=".62" strokeWidth="1.15"/>
    <circle cx="50" cy="50" r="42.5" fill="none" stroke={shine} strokeOpacity=".78" strokeWidth="1.15"/>
    <path d="M14 39Q20 12 49 9" fill="none" stroke="#fff" strokeOpacity=".52" strokeWidth="3" strokeLinecap="round"/>
    <ellipse cx="51" cy="89" rx="29" ry="4" fill="#030712" opacity=".55" filter={"url(#piece-shadow-"+uid+")"}/>
    <g fill={"url(#piece-metal-"+uid+")"} stroke={dark} strokeWidth="1.8" strokeLinejoin="round" strokeLinecap="round" transform="translate(0 1)" filter={glow?"url(#piece-glow-"+uid+")":undefined}>{piece?.shape||<path d="M50 12 22 78h56Z"/>}</g>
    <path d="M21 87H79" stroke={shine} strokeOpacity=".85" strokeWidth="1.4"/>
    <circle cx="17" cy="68" r="1.4" fill="#fff" opacity=".85"/><circle cx="83" cy="30" r="1.3" fill="#fff" opacity=".9"/>
  </svg>;
}
function renderMarketProductArt(product){
  const id=product?.id||"unknown",category=product?.category||"effect";
  const uid=id.replace(/[^a-zA-Z0-9_-]/g,"");
  const boardPalettes={
    "theme-wood":{light:"#ead0a0",dark:"#79502f",edge:"#c18b50",glow:"#f4c77d",label:"WALNUT / CLASSIC"},
    "theme-neon":{light:"#ffd4fa",dark:"#211044",edge:"#ff38d5",glow:"#36f4ff",label:"NEON / CYBER"},
    "theme-marble":{light:"#e9edf1",dark:"#687687",edge:"#c5d0da",glow:"#e8f4ff",label:"MARBLE / STONE"},
    "theme-sunset":{light:"#ffc18d",dark:"#793b50",edge:"#e77b61",glow:"#ff9d6b",label:"SUNSET / AMBER"},
    "theme-emerald":{light:"#b8d9ad",dark:"#245c45",edge:"#5eae7e",glow:"#7de0a9",label:"EMERALD / JADE"},
    "theme-arctic":{light:"#e8fbff",dark:"#4c86a8",edge:"#9eeaff",glow:"#a5eaff",label:"ARCTIC / ICE"},
    "theme-ocean":{light:"#b9edf2",dark:"#07506e",edge:"#19b9c9",glow:"#58f0e3",label:"DEEP OCEAN"},
    "theme-rose":{light:"#ffe0e8",dark:"#9d526d",edge:"#e9a1b6",glow:"#ffb6cc",label:"ROSE GARDEN"}
  };
  const metalPalettes={
    "pieces-crystal":{a:"#f4ffff",b:"#7bd7ed",c:"#286b9c",glow:"#75e8ff",label:"CRYSTAL CUT"},
    "pieces-royal":{a:"#fff0b2",b:"#c99538",c:"#70400f",glow:"#f4c45c",label:"ROYAL GOLD"},
    "pieces-obsidian":{a:"#c5d0e0",b:"#515e73",c:"#111827",glow:"#91a8c9",label:"OBSIDIAN"},
    "pieces-silver":{a:"#ffffff",b:"#a9bed2",c:"#465c78",glow:"#c7e8ff",label:"POLISHED SILVER"},
    "pieces-amethyst":{a:"#f5e5ff",b:"#9b62c9",c:"#42205f",glow:"#d5a5ff",label:"AMETHYST CRYSTAL"},
    "pieces-wood":{a:"#f2d2a0",b:"#a56a35",c:"#4d2b18",glow:"#e6b878",label:"CARVED WALNUT"},
    "pieces-duo-aurora":{a:"#b8f5ff",b:"#3986b8",c:"#182d59",glow:"#8ef5ff",label:"AURORA DUAL SET"},
    "pieces-duo-royal":{a:"#fff0bd",b:"#bd8a36",c:"#3c234f",glow:"#ffe08a",label:"ROYAL DUAL SET"},
    "pieces-duo-ember":{a:"#ffe0c2",b:"#c65a36",c:"#482039",glow:"#ffad7d",label:"EMBER DUAL SET"}
  };
  const effectPalettes={
    "effect-checkmate":{a:"#ffe4a0",b:"#bd7a24",c:"#fff5d6",label:"CHECKMATE"},
    "effect-victory":{a:"#9be9ff",b:"#6555d9",c:"#e6caff",label:"VICTORY"},
    "effect-check-warning":{a:"#ffd18a",b:"#d64c3f",c:"#fff0c2",label:"CHECK ALERT"},
    "effect-streak":{a:"#fff0a8",b:"#d28a25",c:"#fff8d8",label:"WIN STREAK"},
    "effect-lightning":{a:"#d7f8ff",b:"#2875e8",c:"#fff",label:"LIGHTNING MOVE"},
    "effect-confetti":{a:"#ffdc83",b:"#db4c91",c:"#b6f2ff",label:"CONFETTI VICTORY"}
  };
  if(category==="avatar")return <div className={"market-avatar-stage "+uid}><div className="market-avatar-orbit"/>{renderAvatarGraphic(id)}<span className="market-art-edition">FTB CHESS · SIGNATURE</span></div>;
  if(category==="frame")return <div className={"market-frame-stage "+id}><div className="market-frame-backlight"/><div className="market-art-profile">{renderAvatarGraphic("avatar-gold-knight")}</div>{renderAvatarFrame(id)}<span className="market-art-edition">SIGNATURE FRAME</span></div>;
  if(category==="board"){
    const p=boardPalettes[id]||boardPalettes["theme-wood"];
    return <div className={"market-board-stage "+uid}><svg className="market-art-svg board-art" viewBox="0 0 300 190" role="img" aria-label={product.name+" detaylı tahta önizlemesi"}>
      <defs>
        <linearGradient id={"board-edge-"+uid} x1="0" y1="0" x2="1" y2="1"><stop stopColor={p.edge}/><stop offset=".5" stopColor={p.dark}/><stop offset="1" stopColor={p.edge}/></linearGradient>
        <linearGradient id={"board-light-"+uid} x1="0" y1="0" x2="1" y2="1"><stop stopColor={p.light}/><stop offset="1" stopColor={p.dark}/></linearGradient>
        <pattern id={"board-grain-"+uid} width="24" height="9" patternUnits="userSpaceOnUse"><path d="M0 3Q7 0 14 3T28 3M-8 8Q0 5 8 8T24 8" fill="none" stroke={p.edge} strokeOpacity=".22" strokeWidth="1"/></pattern>
        <filter id={"board-shadow-"+uid} x="-30%" y="-30%" width="160%" height="170%"><feGaussianBlur stdDeviation="5"/></filter>
      </defs>
      <ellipse cx="151" cy="165" rx="112" ry="13" fill="#000" opacity=".55" filter={"url(#board-shadow-"+uid+")"}/>
      <path d="m31 22 235 0 18 18v125H48L31 148Z" fill={"url(#board-edge-"+uid+")"} stroke={p.edge} strokeWidth="2"/>
      <path d="m24 14 235 0 18 18v124H42L24 140Z" fill="#0b1220" stroke={p.edge} strokeWidth="2"/>
      <g transform="translate(43 25)">
        {Array.from({length:64},(_,i)=>{const row=Math.floor(i/8),col=i%8;return <rect key={i} x={col*24} y={row*14} width="24" height="14" fill={(row+col)%2===0?p.light:p.dark} opacity={(row+col)%2===0?.98:.96}/>;})}
        <rect width="192" height="112" fill={"url(#board-grain-"+uid+")"} opacity={id==="theme-wood"?.8:.2}/>
        <path d="M0 0H192V112H0Z" fill="none" stroke="#fff" strokeOpacity=".62" strokeWidth="1.4"/>
        <g fill={id==="theme-neon"?"#e7fbff":"#fffaf0"} stroke={id==="theme-neon"?"#254d9d":"#3d2b20"} strokeWidth=".7" fontFamily="Georgia,serif" fontSize="24" textAnchor="middle" paintOrder="stroke">
          <text x="36" y="26">♜</text><text x="84" y="26">♞</text><text x="132" y="26">♝</text><text x="180" y="26">♛</text>
          <text x="60" y="82">♟</text><text x="156" y="82">♙</text>
        </g>
      </g>
      <path d="M25 142h234l-17 15H42Z" fill="#000" opacity=".28"/>
      <path d="M43 161h215" stroke={p.edge} strokeOpacity=".8" strokeWidth="2"/>
      <text x="150" y="181" fill="#fff" opacity=".76" fontSize="8" letterSpacing="2" textAnchor="middle">{p.label}</text>
    </svg></div>;
  }
  if(category==="pieces"){
    const p=metalPalettes[id]||metalPalettes["pieces-silver"];
    return <div className={"market-pieces-stage "+uid}><div className="market-pieces-halo"/><svg className="market-art-svg pieces-art" viewBox="0 0 300 190" role="img" aria-label={product.name+" altı taşlı set önizlemesi"}>
      <defs><linearGradient id={"metal-"+uid} x1="0" y1="0" x2="1" y2="1"><stop stopColor={p.a}/><stop offset=".38" stopColor={p.b}/><stop offset=".72" stopColor={p.c}/><stop offset="1" stopColor={p.a}/></linearGradient><linearGradient id={"metal-side-"+uid} x1="0" y1="0" x2="0" y2="1"><stop stopColor="#fff" stopOpacity=".8"/><stop offset=".4" stopColor={p.b}/><stop offset="1" stopColor={p.c}/></linearGradient><filter id={"metal-shadow-"+uid} x="-50%" y="-50%" width="200%" height="220%"><feGaussianBlur stdDeviation="3"/></filter></defs>
      <ellipse cx="150" cy="160" rx="119" ry="13" fill="#000" opacity=".5" filter={"url(#metal-shadow-"+uid+")"}/>
      <path d="M25 137Q150 112 275 137L264 158Q150 180 36 158Z" fill="#111b2b" stroke={p.b} strokeOpacity=".55"/>
      {["♜","♞","♝","♛","♚","♟"].map((glyph,i)=>{const x=48+i*40.5;const scale=[.83,.88,.91,1,1.02,.76][i];return <g key={glyph} transform={"translate("+x+" "+([62,54,49,39,34,78][i])+") scale("+scale+")"} textAnchor="middle" fontFamily="Georgia,'Times New Roman',serif" fontSize="76" paintOrder="stroke" filter={"url(#metal-shadow-"+uid+")"}><text x="2" y="3" fill="#000" opacity=".5">{glyph}</text><text fill={"url(#metal-"+uid+")"} stroke={p.c} strokeWidth="1.1">{glyph}</text><text y="-1" fill="none" stroke="#fff" strokeOpacity=".62" strokeWidth=".65">{glyph}</text></g>;})}
      <path d="M27 145H273" stroke={p.glow} strokeOpacity=".6" strokeWidth="1"/>
      <text x="150" y="183" fill="#fff" opacity=".8" fontSize="8" letterSpacing="2.3" textAnchor="middle">{p.label}</text>
    </svg></div>;
  }
  if(category==="membership"){
    const premium=product.tier==="premium",gold=premium?"#e5b8ff":"#f5d37c",deep=premium?"#7040a5":"#8a5a17",duration=product.durationDays||1;
    return <div className={"market-membership-stage "+(premium?"premium":"pro")+" days-"+duration}><div className="membership-rays"/><svg className="market-art-svg membership-art" viewBox="0 0 300 190" role="img" aria-label={product.name+" üyelik kartı önizlemesi"}>
      <defs><linearGradient id={"membership-metal-"+uid} x1="0" y1="0" x2="1" y2="1"><stop stopColor="#fff"/><stop offset=".25" stopColor={gold}/><stop offset=".58" stopColor={deep}/><stop offset="1" stopColor={gold}/></linearGradient><linearGradient id={"membership-card-"+uid} x1="0" y1="0" x2="0" y2="1"><stop stopColor={premium?"#38244f":"#453016"}/><stop offset="1" stopColor="#111827"/></linearGradient></defs>
      <rect x="39" y="20" width="222" height="142" rx="17" fill={"url(#membership-card-"+uid+")"} stroke={gold} strokeWidth="2.5"/>
      <rect x="46" y="27" width="208" height="128" rx="12" fill="none" stroke={gold} strokeOpacity=".42" strokeDasharray="3 4"/>
      <circle cx="150" cy="78" r="42" fill="#080d18" stroke={gold} strokeWidth="2"/><circle cx="150" cy="78" r="35" fill="none" stroke={gold} strokeOpacity=".55"/>
      <text x="150" y="99" textAnchor="middle" fontFamily="Georgia,serif" fontSize="59" fill={"url(#membership-metal-"+uid+")"} stroke={deep} strokeWidth="1">♛</text>
      <text x="150" y="135" textAnchor="middle" fill="#fff" fontSize="13" fontWeight="800" letterSpacing="3">{premium?"FTB PREMIUM":"FTB PRO"}</text>
      <text x="150" y="148" textAnchor="middle" fill={gold} fontSize="8" letterSpacing="2">{duration===1?"24 HOUR ACCESS":duration+" DAY ACCESS"}</text>
      <path d="M39 42H25V126H39M261 42h14v84h-14" fill="none" stroke={gold} strokeWidth="3"/>
    </svg><span className="market-art-edition">{premium?"ELITE MEMBERSHIP":"PLAYER MEMBERSHIP"} · {duration}D</span></div>;
  }
  const p=effectPalettes[id]||effectPalettes["effect-victory"];
  const symbol=id==="effect-checkmate"?"♚":id==="effect-victory"?"✦":id==="effect-check-warning"?"!":"★";
  return <div className={"market-effect-stage "+uid}><div className="effect-orbit effect-orbit-one"/><div className="effect-orbit effect-orbit-two"/><svg className="market-art-svg effect-art" viewBox="0 0 300 190" role="img" aria-label={product.name+" efekt önizlemesi"}>
    <defs><radialGradient id={"effect-core-"+uid}><stop stopColor={p.c}/><stop offset=".3" stopColor={p.a}/><stop offset="1" stopColor={p.b} stopOpacity="0"/></radialGradient><linearGradient id={"effect-metal-"+uid} x1="0" y1="0" x2="1" y2="1"><stop stopColor="#fff"/><stop offset=".5" stopColor={p.a}/><stop offset="1" stopColor={p.b}/></linearGradient></defs>
    <circle cx="150" cy="87" r="78" fill={"url(#effect-core-"+uid+")"} opacity=".65"/>
    {Array.from({length:20},(_,i)=><path key={i} d="M150 8 154 70 150 86 146 70Z" fill={p.a} opacity={.28+(i%4)*.12} transform={"rotate("+i*18+" 150 87)"}/>)}
    <circle cx="150" cy="87" r="47" fill="none" stroke={p.a} strokeOpacity=".75" strokeWidth="1.5" strokeDasharray="3 6"/>
    <circle cx="150" cy="87" r="34" fill="#101827" stroke={p.a} strokeWidth="2.5"/>
    <circle cx="150" cy="87" r="28" fill="none" stroke="#fff" strokeOpacity=".4"/>
    <text x="150" y="105" textAnchor="middle" fontFamily="Georgia,serif" fontSize="54" fill={"url(#effect-metal-"+uid+")"} stroke={p.b} strokeWidth="1">{symbol}</text>
    <text x="150" y="177" textAnchor="middle" fill="#fff" opacity=".82" fontSize="9" letterSpacing="3">{p.label}</text>
  </svg></div>;
}
function renderAvatarFrame(frameId){
  if(!frameId)return null;
  const palette={"frame-gold":["#fff0a8","#b77913"],"frame-diamond":["#dffaff","#5a9ec7"],"frame-flame":["#ffc0a0","#cf342c"],"frame-ice":["#e4fbff","#5ab8e6"],"frame-aurora":["#b9ffe9","#398d91"],"frame-royal":["#ffe7a3","#9a641c"]};
  const [a,b]=palette[frameId]||["#fff","#888"];
  const details=frameId==="frame-aurora"
    ? <g fill="none" stroke={a} strokeWidth="2.4" strokeLinecap="round">{Array.from({length:12},(_,i)=><path key={i} d="M50 1q-10 8 0 18q10-9 0-18Z" transform={"rotate("+i*30+" 50 50)"}/>)}</g>
    : frameId==="frame-royal"
    ? <g fill={a} stroke={b} strokeWidth="1.2">{Array.from({length:4},(_,i)=><path key={i} d="M50 0 54 8 50 13 46 8Z" transform={"rotate("+i*90+" 50 50)"}/>)}<path d="M50 2 53 7 50 12 47 7Z" transform="rotate(45 50 50)"/></g>
    : frameId==="frame-gold"
    ? <g fill={a} stroke={b} strokeWidth="1.2">{Array.from({length:8},(_,i)=><circle key={i} cx="50" cy="5" r="2.5" transform={"rotate("+i*45+" 50 50)"}/>)}</g>
    : frameId==="frame-diamond"
    ? <g fill={a} stroke="#fff" strokeOpacity=".9" strokeWidth=".8">{Array.from({length:8},(_,i)=><path key={i} d="M50 0 54 7 50 12 46 7Z" transform={"rotate("+i*45+" 50 50)"}/>)}</g>
    : frameId==="frame-flame"
    ? <g fill="none" stroke={a} strokeWidth="2.4" strokeLinecap="round">{Array.from({length:8},(_,i)=><path key={i} d="M50 1q-7 7 0 13q7-6 0-13Z" transform={"rotate("+i*45+" 50 50)"}/>)}</g>
    : <g fill="none" stroke={a} strokeWidth="1.7" strokeLinecap="round">{Array.from({length:8},(_,i)=><path key={i} d="M50 0 50 12m-4-5 4 5 4-5" transform={"rotate("+i*45+" 50 50)"}/>)}</g>;
  return <svg className={"avatar-frame-svg "+frameId} viewBox="0 0 100 100" aria-hidden="true">
    <defs><linearGradient id={"frame-"+frameId} x1="0" y1="0" x2="1" y2="1"><stop stopColor="#fff"/><stop offset=".28" stopColor={a}/><stop offset=".58" stopColor={b}/><stop offset="1" stopColor={a}/></linearGradient></defs>
    <circle cx="50" cy="50" r="46" fill="none" stroke="#050b16" strokeOpacity=".7" strokeWidth="11"/>
    <circle cx="50" cy="50" r="46" fill="none" stroke={"url(#frame-"+frameId+")"} strokeWidth="7"/>
    <circle cx="50" cy="50" r="40" fill="none" stroke={a} strokeOpacity=".9" strokeWidth="1.5" strokeDasharray={frameId==="frame-diamond"?"2 3":"none"}/>
    {details}
    <path d="M20 19Q50 1 80 19" fill="none" stroke="#fff" strokeOpacity=".72" strokeWidth="1.3"/>
  </svg>;
}
function ChessPiece({code,className=""}){
  const pieceCode=String(code||"wp").toLowerCase();
  const label=({k:"Şah",q:"Vezir",r:"Kale",b:"Fil",n:"At",p:"Piyon"})[pieceCode[1]]||"Satranç taşı";
  const glyph=({wk:"♔",wq:"♕",wr:"♖",wb:"♗",wn:"♘",wp:"♙",bk:"♚",bq:"♛",br:"♜",bb:"♝",bn:"♞",bp:"♟"})[pieceCode]||"♟";
  const [imageFailed,setImageFailed]=useState(false);
  if(imageFailed)return <span className={"chess-piece-svg chess-piece-fallback "+className} role="img" aria-label={(pieceCode[0]==="w"?"Beyaz ":"Siyah ")+label}>{glyph}</span>;
  return <img className={"chess-piece-svg "+className} src={"https://raw.githubusercontent.com/BarioIsCoding/Sahne-Chess-Checkers-Pieces/main/chess/"+pieceCode+".svg"} alt={(pieceCode[0]==="w"?"Beyaz ":"Siyah ")+label} draggable="false" loading="eager" onError={()=>setImageFailed(true)}/>;
}
function OnlineLobbyBoard({user}){
  const files="abcdefgh";
  const back=["r","n","b","q","k","b","n","r"];
  const pieceStyle=(typeof user?.equipped?.pieces==="string"?"pieces-black-"+user.equipped.pieces.replace(/^pieces-/,""):"")
    +" "+(user?.equipped?.pieces?.white?"pieces-white-"+user.equipped.pieces.white.replace(/^pieces-/,""):"")
    +" "+(user?.equipped?.pieces?.black?"pieces-black-"+user.equipped.pieces.black.replace(/^pieces-/,""):"");
  const boardClass="lobby-board chessboard ftb-unified-board "+(user?.equipped?.board||"")+" "+pieceStyle;
  const cells=Array.from({length:64},(_,index)=>{
    const row=Math.floor(index/8),col=index%8;
    const type=row===0?back[col]:row===1?"p":row===6?"p":row===7?back[col]:null;
    const color=row<2?"b":row>5?"w":null;
    return {row,col,type,color};
  });
  return <div className="lobby-board-wrap"><div className={boardClass} aria-label="Başlangıç satranç konumu">{cells.map(({row,col,type,color})=><div key={row+"-"+col} className={"square lobby-square "+((row+col)%2===0?"light":"dark")}>{col===0&&<small className="lobby-rank rank">{8-row}</small>}{row===7&&<small className="lobby-file file">{files[col]}</small>}{type&&<ChessPiece code={color+type} className={color==="w"?"white-piece":"black-piece"}/>}</div>)}</div></div>;
}


const squareNames = "abcdefgh";
const PIECE_POINTS = { p:1, n:3, b:3, r:5, q:9 };
const PRACTICE_EXERCISES = [
  {id:"p-1",category:"Piyon",icon:"♙",level:"Başlangıç",title:"İki kare ilerle",description:"e2 karesindeki piyonunu e4 karesine sür. Açılışta merkez kontrolünü öğren.",fen:"rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1",from:"e2",to:"e4",success:"Piyonunu iki kare ilerlettin. Merkez mücadelesine katıldın."},
  {id:"p-2",category:"Piyon",icon:"♙",level:"Başlangıç",title:"Tek kare ilerle",description:"e2 piyonunu bir kare ileri, e3 karesine taşı.",fen:"4k3/8/8/8/8/8/4P3/K7 w - - 0 1",from:"e2",to:"e3",success:"Doğru! Piyonlar düz ilerler ve normalde bir kare gider."},
  {id:"p-3",category:"Piyon",icon:"♙",level:"Orta",title:"Çapraz taş al",description:"e4 karesindeki piyonunla d5 karesindeki rakip taşını al.",fen:"7k/8/8/3p4/4P3/8/8/K7 w - - 0 1",from:"e4",to:"d5",success:"Güzel! Piyon rakip taşı çapraz alır."},
  {id:"p-4",category:"Piyon",icon:"♙",level:"Orta",title:"Piyonu terfi ettir",description:"a7 piyonunu son sıraya ulaştır. Terfi ekranından vezir, kale, fil veya at seçebilirsin.",fen:"7k/P7/8/8/8/8/8/K7 w - - 0 1",from:"a7",to:"a8",promotion:"q",success:"Piyonun terfi etti! İstediğin taşı seçerek terfi edebilirsin."},
  {id:"p-5",category:"Piyon",icon:"♙",level:"İleri",title:"Geçerken al",description:"e5 karesindeki piyonunla d5 karesindeki rakip piyonu geçerken alarak d6 karesine git.",fen:"7k/8/8/3pP3/8/8/8/K7 w - d6 0 1",from:"e5",to:"d6",success:"En passant! Geçerken alma hamlesini doğru yaptın."},
  {id:"n-1",category:"At",icon:"♘",level:"Başlangıç",title:"L şeklinde ilerle",description:"b1 karesindeki atını c3 karesine götür. Atın L şeklinde hareket ettiğini hatırla.",fen:"7k/8/8/8/8/8/8/1N5K w - - 0 1",from:"b1",to:"c3",success:"Doğru! At, taşların üzerinden atlayabilen tek taştır."},
  {id:"n-2",category:"At",icon:"♘",level:"Başlangıç",title:"Merkeze yerleş",description:"d4 karesindeki atını f5 karesine geliştir.",fen:"7k/8/8/8/3N4/8/8/K7 w - - 0 1",from:"d4",to:"f5",success:"Atını etkin bir merkeze yerleştirdin."},
  {id:"n-3",category:"At",icon:"♘",level:"Orta",title:"Atla taş kazan",description:"d4 karesindeki atınla f5 karesindeki rakip piyonu al.",fen:"7k/8/8/5p2/3N4/8/8/K7 w - - 0 1",from:"d4",to:"f5",success:"Taşı kazandın! At çapraz değil, L şeklinde giderek taş alır."},
  {id:"n-4",category:"Taktik",icon:"♘",level:"İleri",title:"At çatalı kur",description:"d5 karesindeki atını f6'ya getir. Hamle hem şah çekecek hem de e8'deki kaleyi tehdit edecek.",fen:"4r3/8/7k/3N4/8/8/8/K7 w - - 0 1",from:"d5",to:"f6",success:"At çatalı! Tek hamlede şahı ve kaleyi aynı anda tehdit ettin."},
  {id:"b-1",category:"Fil",icon:"♗",level:"Başlangıç",title:"Uzun çaprazı kullan",description:"f1 karesindeki filini açık çaprazdan c4 karesine götür.",fen:"7k/8/8/8/8/8/8/K4B2 w - - 0 1",from:"f1",to:"c4",success:"Güzel! Fil çaprazlarda hareket eder."},
  {id:"b-2",category:"Fil",icon:"♗",level:"Başlangıç",title:"Filini geliştir",description:"c1 karesindeki filini g5 karesine çıkar.",fen:"7k/8/8/8/8/8/8/K1B5 w - - 0 1",from:"c1",to:"g5",success:"Filini uzun çapraza yerleştirdin."},
  {id:"b-3",category:"Fil",icon:"♗",level:"Orta",title:"Fil ile taş al",description:"c4 karesindeki filinle f7 karesindeki rakip kaleyi al.",fen:"7k/5r2/8/8/2B5/8/8/K7 w - - 0 1",from:"c4",to:"f7",success:"Filin çapraz boyunca ilerleyip kaleyi aldı."},
  {id:"b-4",category:"Taktik",icon:"♗",level:"İleri",title:"Açmaz oluştur",description:"d3 karesindeki filini b5'e götür. c6'daki at, e8'deki şahın önünde açmaza girecek.",fen:"4k3/8/2n5/8/8/3B4/8/K7 w - - 0 1",from:"d3",to:"b5",success:"Açmaz kurdun! At hareket ederse arkasındaki şah saldırıya açık kalır."},
  {id:"r-1",category:"Kale",icon:"♖",level:"Başlangıç",title:"Dikey hatta ilerle",description:"a1 karesindeki kaleni açık a sütunundan a8'e sür. Rakip şahı da kontrol edeceksin.",fen:"7k/8/8/8/8/8/8/R6K w - - 0 1",from:"a1",to:"a8",success:"Kale dikey hatta ilerledi ve şah çekti."},
  {id:"r-2",category:"Kale",icon:"♖",level:"Başlangıç",title:"Yatay hatta ilerle",description:"a4 karesindeki kaleni yatay olarak h4 karesine götür.",fen:"7k/8/8/8/R7/8/8/K7 w - - 0 1",from:"a4",to:"h4",success:"Doğru! Kale yatay ve dikey hareket eder."},
  {id:"r-3",category:"Kale",icon:"♖",level:"Orta",title:"Kaleyle taş al",description:"a1'deki kalenle a7 karesindeki rakip fili al.",fen:"7k/b7/8/8/8/8/8/R6K w - - 0 1",from:"a1",to:"a7",success:"Kale açık sütunu kullanarak fili aldı."},
  {id:"q-1",category:"Vezir",icon:"♕",level:"Başlangıç",title:"Dikey hareket",description:"d1 karesindeki vezirini d5 karesine taşı.",fen:"7k/8/8/8/8/8/8/K2Q4 w - - 0 1",from:"d1",to:"d5",success:"Vezir dikey hatta ilerledi."},
  {id:"q-2",category:"Vezir",icon:"♕",level:"Başlangıç",title:"Yatay hareket",description:"d4 karesindeki vezirini h4 karesine götür.",fen:"k7/8/8/8/3Q4/8/8/7K w - - 0 1",from:"d4",to:"h4",success:"Vezir yatay olarak ilerledi. Vezir hem kale hem fil gibi hareket eder."},
  {id:"q-3",category:"Vezir",icon:"♕",level:"Orta",title:"Vezirle taş kazan",description:"d4'teki vezirinle d7 karesindeki rakip kaleyi al.",fen:"k7/3r4/8/8/3Q4/8/8/7K w - - 0 1",from:"d4",to:"d7",success:"Vezir dikey hatta ilerleyip kaleyi aldı."},
  {id:"k-1",category:"Şah",icon:"♔",level:"Başlangıç",title:"Şahı bir kare ilerlet",description:"e1 karesindeki şahını güvenli d2 karesine götür.",fen:"7k/8/8/8/8/8/8/4K3 w - - 0 1",from:"e1",to:"d2",success:"Şah bir kare hareket etti. Şahı saldırı altındaki kareye götürmemelisin."},
  {id:"k-2",category:"Şah",icon:"♔",level:"Orta",title:"Şahla merkez kontrolü",description:"e4 karesindeki şahını d5 karesine ilerlet.",fen:"k7/8/8/8/4K3/8/8/8 w - - 0 1",from:"e4",to:"d5",success:"Şahını merkeze yaklaştırdın."},
  {id:"k-3",category:"Şah",icon:"♔",level:"Orta",title:"Şahı yana taşı",description:"g1 karesindeki şahını h1 karesine götür.",fen:"k7/8/8/8/8/8/8/6K1 w - - 0 1",from:"g1",to:"h1",success:"Doğru! Şah her yöne yalnızca bir kare gider."},
  {id:"k-4",category:"Şah",icon:"♔",level:"İleri",title:"Kısa rok yap",description:"Şahını e1 karesinden g1'e götürerek kısa rok yap. Kale de f1 karesine geçecek.",fen:"k7/8/8/8/8/8/8/4K2R w K - 0 1",from:"e1",to:"g1",success:"Harika! Kısa rok yaptın; şah g1'e, kale f1'e geçti."}
];
function App() {
  useEffect(()=>{
    const detectDevice=()=>{
      const ua=navigator.userAgent||"";
      const platform=navigator.platform||"";
      const touchPoints=navigator.maxTouchPoints||0;
      const isIPad=/iPad/i.test(ua)||(platform==="MacIntel"&&touchPoints>1);
      const isAndroid=/Android/i.test(ua);
      const isAndroidPhone=isAndroid&&/Mobile/i.test(ua);
      const isAndroidTablet=isAndroid&&!isAndroidPhone;
      const isIPhone=/iPhone|iPod/i.test(ua);
      const minSide=Math.min(window.screen.width||window.innerWidth,window.screen.height||window.innerHeight);
      const maxSide=Math.max(window.screen.width||window.innerWidth,window.screen.height||window.innerHeight);
      const touchTablet=touchPoints>1&&minSide>=600&&maxSide>=900;
      const device=isIPad||isAndroidTablet||(!isIPhone&&!isAndroidPhone&&touchTablet)?"tablet":(isIPhone||isAndroidPhone||/Mobile/i.test(ua)?"phone":"desktop");
      document.documentElement.dataset.device=device;
      document.documentElement.dataset.orientation=window.innerWidth>=window.innerHeight?"landscape":"portrait";
    };
    detectDevice();
    window.addEventListener("resize",detectDevice,{passive:true});
    window.addEventListener("orientationchange",detectDevice,{passive:true});
    return ()=>{
      window.removeEventListener("resize",detectDevice);
      window.removeEventListener("orientationchange",detectDevice);
    };
  },[]);
  const [token,setToken] = useState(localStorage.getItem(TOKEN_KEY) || "");
  const [user,setUser] = useState(null);
  const [page,setPage] = useState(()=>{const pathname=window.location.pathname.replace(/\/+$/,"");if(pathname==="/yavuz")return sessionStorage.getItem("ftbchess_admin_token")?"admin":"admin-login";const requested=new URLSearchParams(window.location.search).get("open");const hasToken=!!localStorage.getItem(TOKEN_KEY);if(requested==="online")return "online";if(requested==="bots")return "bots";if(requested==="practice")return "practice";if(requested==="leaderboard")return "leaderboard";if(["puzzle","history","friends"].includes(requested))return hasToken?requested:"auth";return hasToken?"home":"auth";});
  const [theme,setTheme] = useState(localStorage.getItem("ftbchess_theme") || "dark");
  const [language,setLanguage] = useState(getInitialLanguage);
  useEffect(()=>{try{localStorage.setItem("ftbchess_language",language);}catch{};return applyDocumentLanguage(language);},[language]);
  const [holidayBannerVisible,setHolidayBannerVisible] = useState(true);
  const [authMode,setAuthMode] = useState("login");
  const [authSubmitting,setAuthSubmitting] = useState(false);
  const authSubmittingRef = useRef(false);
  const [form,setForm] = useState({ login:"",username:"",email:"",password:"" });
  const [error,setError] = useState("");
  const [notice,setNotice] = useState("");
  const [bugReportOpen,setBugReportOpen] = useState(false);
  const [bugReportCategory,setBugReportCategory] = useState("bug");
  const [bugReportTitle,setBugReportTitle] = useState("");
  const [bugReportMessage,setBugReportMessage] = useState("");
  const [bugReportSending,setBugReportSending] = useState(false);
  const [bugReportError,setBugReportError] = useState("");

  useEffect(()=>{if(!notice)return;const timer=setTimeout(()=>setNotice(""),4000);return ()=>clearTimeout(timer);},[notice]);
  const [adminToken,setAdminToken] = useState(()=>sessionStorage.getItem("ftbchess_admin_token")||"");
  const [adminPassword,setAdminPassword] = useState("");
  const [adminUsers,setAdminUsers] = useState([]);
  const [adminSearch,setAdminSearch] = useState("");
  const [adminUserStatusFilter,setAdminUserStatusFilter] = useState("all");
  const [adminUserSort,setAdminUserSort] = useState("rating-desc");
  const [adminBanReason,setAdminBanReason] = useState("Topluluk kuralları ihlali.");
  const [adminRatings,setAdminRatings] = useState({});
  const [adminLoading,setAdminLoading] = useState(false);
  const [adminMessage,setAdminMessage] = useState("");
  const [adminOverview,setAdminOverview] = useState(null);
  const [adminMatches,setAdminMatches] = useState([]);
  const [adminMatchSearch,setAdminMatchSearch] = useState("");
  const [adminMatchResultFilter,setAdminMatchResultFilter] = useState("all");
  const [adminTab,setAdminTab] = useState("overview");
  const [selectedTournamentId,setSelectedTournamentId] = useState("");
  const [roomPanelTab,setRoomPanelTab] = useState("moves");
  const [roomReviewPly,setRoomReviewPly] = useState(null);
  const [roomPlanArrows,setRoomPlanArrows] = useState([]);
  const roomPlanDragRef = useRef(null);
  const [adminSettings,setAdminSettings] = useState({maintenanceMode:false,registrationOpen:true,announcementEnabled:false,announcement:"",startingRating:200,onlineGamesEnabled:true,publicRoomsEnabled:true,friendsEnabled:true,invitesEnabled:true,chatEnabled:true,leaderboardEnabled:true,practiceEnabled:true,aiEnabled:true,profileEnabled:true,showOnlinePlayers:true,maxPublicRooms:100,welcomeMessage:""});
  const [adminTournaments,setAdminTournaments] = useState([]);
  const [adminLogs,setAdminLogs] = useState([]);
  const [adminBugReports,setAdminBugReports] = useState([]);
  const [adminBugReportFilter,setAdminBugReportFilter] = useState("all");
  const [adminBugReportBusy,setAdminBugReportBusy] = useState("");
  const [adminActivity,setAdminActivity] = useState([]);
  const [adminActivityUsers,setAdminActivityUsers] = useState([]);
  const [adminActivityOnlineCount,setAdminActivityOnlineCount] = useState(0);
  const [adminSecurity,setAdminSecurity] = useState({blockedAddresses:0,failedAttempts:0,lockedUntil:null,adminSessionHours:8});
  const [newTournament,setNewTournament] = useState({name:"",format:"swiss",maxPlayers:32,startAt:""});
  const [adminBroadcastMessage,setAdminBroadcastMessage] = useState("");
  const [bulkElo,setBulkElo] = useState({mode:"set",value:200,includeBanned:false});
  const [adminBackupFile,setAdminBackupFile] = useState(null);
  const [selectedAdminUsers,setSelectedAdminUsers] = useState([]);
  const [newAdminUser,setNewAdminUser] = useState({username:"",email:"",password:""});
  const [publicTournaments,setPublicTournaments] = useState([]);
  const [siteInfo,setSiteInfo] = useState({maintenanceMode:false,registrationOpen:true,announcementEnabled:false,announcement:"",onlineGamesEnabled:true,publicRoomsEnabled:true,friendsEnabled:true,invitesEnabled:true,chatEnabled:true,leaderboardEnabled:true,practiceEnabled:true,aiEnabled:true,profileEnabled:true,showOnlinePlayers:true,welcomeMessage:""});
  const [checkWarningSquare,setCheckWarningSquare] = useState(null);
  const checkWarningTimerRef = useRef(null);
  const [board,setBoard] = useState(new Chess().fen());
  const [pieceFlight,setPieceFlight] = useState(null);
  const flightSequenceRef = useRef(0);
  const [coachMessage,setCoachMessage] = useState("Rakibin hazır.");
  const [coachTalking,setCoachTalking] = useState(false);
  const [coachChat,setCoachChat] = useState([]);
  const coachChatRef = useRef(null);
  const botReactionCacheRef = useRef({});
  const roomChatRef = useRef(null);
  const moveHistoryRef = useRef(null);
  const [coachBusy,setCoachBusy] = useState(false);
  const [coachError,setCoachError] = useState("");
  const [practiceFilter,setPracticeFilter] = useState("Tümü");
  const [practiceExerciseId,setPracticeExerciseId] = useState(null);
  const [practiceSolved,setPracticeSolved] = useState(false);
  const [practiceFeedback,setPracticeFeedback] = useState("Tahtadaki taşı seç ve hedef kareye taşı.");
  const [selected,setSelected] = useState(null);
  const [promotionRequest,setPromotionRequest] = useState(null);
  const [moves,setMoves] = useState([]);
  const movesRef = useRef(moves);
  movesRef.current=moves;
  const [difficulty,setDifficulty] = useState("easy");
  const [selectedBot,setSelectedBot] = useState({name:"Piyon Ali",title:"Yeni başlayan",level:"easy",emoji:"♟"});
  const [engineStatus,setEngineStatus] = useState("loading");
  const [engineEvaluation,setEngineEvaluation] = useState(null);
  const stockfishRef = useRef(null);
  const engineReadyRef = useRef(false);
  const pendingEngineFenRef = useRef(null);
  const activeEngineFenRef = useRef(null);
  const activeEnginePurposeRef = useRef("move");
  const pendingEnginePurposeRef = useRef("move");
  const activeCoachPresetRef = useRef(null);
  const pendingCoachPresetRef = useRef(null);
  const pendingCoachReplyIdRef = useRef(null);
  const queuedEngineRequestRef = useRef(null);
  const coachReplySequenceRef = useRef(0);
  const activeCoachReplyIdRef = useRef(null);
  const coachFallbackTimerRef = useRef(null);
  const latestEngineInfoRef = useRef(null);
  const lastPositionEvalRef = useRef(null);
  const pageRef = useRef(page);
  const difficultyRef = useRef(difficulty);
  pageRef.current=page;
  difficultyRef.current=difficulty;
  const [roomCode,setRoomCode] = useState("");
  const [pendingInvite,setPendingInvite] = useState("");
  const inviteJoinInProgress = useRef(false);
  const [room,setRoom] = useState(null);
  const roomRef = useRef(room);
  roomRef.current=room;
  const userRef = useRef(user);
  userRef.current=user;
  const flightTimerRef = useRef(null);
  const [roomTimeControl,setRoomTimeControl] = useState(10);
  const [clockNow,setClockNow] = useState(Date.now());
  const [socket,setSocket] = useState(null);
  const socketRef = useRef(null);
  const currentRoomCode = useRef(null);
  const [socketStatus,setSocketStatus] = useState("offline");
  const [publicRooms,setPublicRooms] = useState([]);
  const [roomsLoading,setRoomsLoading] = useState(false);
  const [autoMatchLoading,setAutoMatchLoading]=useState(false);
  const [leaderboard,setLeaderboard] = useState([]);
  const [friends,setFriends] = useState([]);
  const [friendRequests,setFriendRequests] = useState([]);
  const [incomingGameInvites,setIncomingGameInvites] = useState([]);
  const [acceptedGameInvites,setAcceptedGameInvites] = useState([]);
  const [sendingInviteTo,setSendingInviteTo] = useState("");
  const [friendName,setFriendName] = useState("");
  const [friendSuggestions,setFriendSuggestions] = useState([]);
  const [friendSearchLoading,setFriendSearchLoading] = useState(false);
  const [selectedFriend,setSelectedFriend] = useState(null);
  const [selectedChatFriend,setSelectedChatFriend] = useState(null);
  const [friendMessages,setFriendMessages] = useState([]);
  const [friendMessageDraft,setFriendMessageDraft] = useState("");
  const [friendChatLoading,setFriendChatLoading] = useState(false);
  const [achievementData,setAchievementData] = useState({achievements:[],stats:null});
  const [matchHistory,setMatchHistory] = useState([]);
  const [marketData,setMarketData] = useState({coins:0,products:[],inventory:[],equipped:{},membership:null,transactions:[]});
  const [marketCategory,setMarketCategory] = useState("all");
  const [marketBuying,setMarketBuying] = useState(false);
  const [dailyReward,setDailyReward] = useState({canClaim:false,streak:0,nextDay:1,reward:40,rewards:[40,60,80,100,140,180,250],nextClaimAt:null});
  const [dailyRewardLoading,setDailyRewardLoading] = useState(false);
  const [adminEconomy,setAdminEconomy] = useState({settings:{winReward:250,drawReward:125,lossReward:50,firstPrize:6000,secondPrize:4000,thirdPrize:3000,fourthPrize:2000,fifthPrize:1500,streak3Reward:100,streak5Reward:225,streak10Reward:450,dailyRewards:[40,60,80,100,140,180,250]},products:[],transactions:[],users:[]});
  const [economyGrant,setEconomyGrant] = useState({userId:"",amount:1000});
  const [newMarketProduct,setNewMarketProduct] = useState({name:"",category:"avatar",description:"",price:1000,icon:"♟"});
  const [newsItems,setNewsItems]=useState([]);
  const [selectedNewsItem,setSelectedNewsItem]=useState(null);
  const [socialCommentDrafts,setSocialCommentDrafts]=useState({});
  const socialReactionOptions=["👍","❤️","😂","😮","😢","🙏"];
  const [unreadNews,setUnreadNews]=useState(false);
  const [communityPosts,setCommunityPosts]=useState([]);
  const [communityText,setCommunityText]=useState("");
  const [communityImage,setCommunityImage]=useState("");
  const [communityOverlay,setCommunityOverlay]=useState("");
  const [communitySticker,setCommunitySticker]=useState("");
  const [newsDraft,setNewsDraft]=useState({title:"",body:"",image:""});


  const [showFinishedReviewPrompt,setShowFinishedReviewPrompt] = useState(true);
  const [replayMatch,setReplayMatch] = useState(null);
  const [replayPly,setReplayPly] = useState(0);
  const [replayAutoPlay,setReplayAutoPlay] = useState(false);
  const [replaySpeed,setReplaySpeed] = useState(650);
  const [analysisState,setAnalysisState] = useState({matchId:null,status:"idle",progress:0,total:0,moves:[],accuracy:null,error:""});
  const [offlineEngineStatus,setOfflineEngineStatus] = useState("checking");
  const analysisWorkerRef = useRef(null);
  const analysisCancelRef = useRef(false);
  const [localMatchHistory,setLocalMatchHistory] = useState([]);
  const pendingMatchSyncRef = useRef(false);
  useEffect(()=>{
    let active=true;
    const engineUrls=[
      new URL(`${import.meta.env.BASE_URL}stockfish/stockfish-19-lite-single.js`,window.location.href),
      new URL(`${import.meta.env.BASE_URL}stockfish/stockfish-19-lite-single.wasm`,window.location.href)
    ];
    const prepare=async()=>{
      try{
        if(window.location.protocol==="file:"){
          if(active)setOfflineEngineStatus("ready");
          return;
        }
        if(!("caches" in window)||!window.isSecureContext){
          if(active)setOfflineEngineStatus("unavailable");
          return;
        }
        if("serviceWorker" in navigator)await navigator.serviceWorker.ready.catch(()=>null);
        const names=await caches.keys();
        const cacheName=names.find(name=>name.startsWith("ftbchess-offline-"))||"ftbchess-offline-v6";
        const cache=await caches.open(cacheName);
        for(const url of engineUrls){
          let cached=await caches.match(url);
          if(!cached&&navigator.onLine!==false){
            const response=await fetch(url);
            if(!response.ok)throw new Error("Stockfish dosyaları indirilemedi.");
            await cache.put(url,response.clone());
            cached=response;
          }else if(cached&&!await cache.match(url)){
            await cache.put(url,cached.clone());
          }
        }
        const ready=(await Promise.all(engineUrls.map(url=>caches.match(url)))).every(Boolean);
        if(active)setOfflineEngineStatus(ready?"ready":"unavailable");
      }catch{
        if(active)setOfflineEngineStatus("unavailable");
      }
    };
    prepare();
    window.addEventListener("online",prepare);
    return ()=>{active=false;window.removeEventListener("online",prepare);};
  },[]);
  const savedFinishedGamesRef = useRef(new Set());
  const onlineReviewOpenedRef = useRef(new Set());
  const [chatMessages,setChatMessages] = useState([]);
  const [chatText,setChatText] = useState("");
  const game = useMemo(()=>new Chess(board),[board]);
  const turn = game.turn() === "w" ? "Beyaz" : "Siyah";
  function practiceHistoryKey(){return "ftbchess_practice_matches_"+(user?.id||user?.username||"guest");}
  async function syncPendingPracticeMatches(){
    if(!token||navigator.onLine===false||pendingMatchSyncRef.current)return;
    pendingMatchSyncRef.current=true;
    const key=practiceHistoryKey();
    let saved=[];
    try{saved=JSON.parse(localStorage.getItem(key)||"[]");if(!Array.isArray(saved))saved=[];}catch{}
    try{
      const pending=saved.filter(item=>item?.isLocal&&["bot","local","online"].includes(item.gameType)&&Array.isArray(item.moves)&&item.moves.length>0);
      for(const item of pending){
        try{
          let synced;
          if(item.gameType==="online"){
            if(!item.analysis)continue;
            const analyzed=await fetch(API+"/api/matches/"+encodeURIComponent(item.id)+"/analysis",{
              method:"PUT",headers:{"Content-Type":"application/json",Authorization:"Bearer "+token},
              body:JSON.stringify({analysis:item.analysis})
            });
            const analysisData=await analyzed.json();
            if(!analyzed.ok)throw new Error(analysisData.error||"Çevrimiçi maç analizi eşitlenemedi.");
            synced={...item,isLocal:false,analysis:analysisData.analysis||item.analysis};
          }else{
            const created=await fetch(API+"/api/practice-matches",{
              method:"POST",headers:{"Content-Type":"application/json",Authorization:"Bearer "+token},
              body:JSON.stringify({clientId:item.signature||item.id,gameType:item.gameType,botName:item.black?.username||"Bilgisayar",result:item.result,moves:item.moves})
            });
            const createdData=await created.json();
            if(!created.ok||!createdData.match?.id)throw new Error(createdData.error||"Maç eşitlenemedi.");
            synced={...createdData.match,signature:item.signature,isLocal:false,gameType:item.gameType||"bot"};
            if(item.analysis){
              const analyzed=await fetch(API+"/api/matches/"+encodeURIComponent(synced.id)+"/analysis",{
                method:"PUT",headers:{"Content-Type":"application/json",Authorization:"Bearer "+token},
                body:JSON.stringify({analysis:item.analysis})
              });
              const analysisData=await analyzed.json();
              if(!analyzed.ok)throw new Error(analysisData.error||"Maç analizi eşitlenemedi.");
              synced.analysis=analysisData.analysis||item.analysis;
            }
          }
          saved=[synced,...saved.filter(entry=>entry.id!==item.id&&entry.id!==synced.id&&entry.signature!==item.signature)];
          try{localStorage.setItem(key,JSON.stringify(saved.slice(0,100)));}catch{}
          setLocalMatchHistory(saved);
          setMatchHistory(current=>[synced,...current.filter(entry=>entry.id!==item.id&&entry.id!==synced.id&&entry.signature!==item.signature)]);
          setReplayMatch(current=>current&&(current.id===item.id||current.signature===item.signature)?{...synced,analysis:current.analysis||synced.analysis}:current);
        }catch(error){
          setNotice("Maç ve analizi cihazda korundu; sunucu eşitlemesi bağlantı gelince tekrar denenecek.");
        }
      }
    }finally{
      pendingMatchSyncRef.current=false;
    }
  }
  useEffect(()=>{
    if(!token)return;
    const sync=()=>syncPendingPracticeMatches();
    window.addEventListener("online",sync);
    if(navigator.onLine!==false)sync();
    return ()=>window.removeEventListener("online",sync);
  },[token]);
  useEffect(()=>{
    if(!["game","local"].includes(page)||!moves.length)return;
    const gameKey=page+"|"+board;
    if(!game.isGameOver()){for(const key of [...savedFinishedGamesRef.current])if(key.startsWith(page+"|"))savedFinishedGamesRef.current.delete(key);return;}
    if(savedFinishedGamesRef.current.has(gameKey))return;
    savedFinishedGamesRef.current.add(gameKey);
    const key=practiceHistoryKey();
    let saved=[];
    try{saved=JSON.parse(localStorage.getItem(key)||"[]");if(!Array.isArray(saved))saved=[];}catch{}
    const signature=page+"|"+Date.now().toString(36)+"|"+moves.join("|");
    const result=game.isCheckmate()?(game.turn()==="w"?"black":"white"):"draw";
    const opponent=page==="game"?(selectedBot?.name||"Bilgisayar"):"Siyah";
    const entry={
      id:"practice-"+(window.crypto?.randomUUID?.()||Date.now().toString(36)),
      signature,ownerId:user?.id||null,isLocal:true,gameType:page==="game"?"bot":"local",
      white:{username:user?.username||"Sen"},black:{username:opponent},
      result,moves:[...moves],endedAt:new Date().toISOString()
    };
    saved=[entry,...saved].slice(0,100);
    try{localStorage.setItem(key,JSON.stringify(saved));}catch{}
    setLocalMatchHistory(saved);
    setMatchHistory(items=>[entry,...items.filter(item=>item.signature!==signature&&item.id!==entry.id)]);
    // Save the completed game, but do not open Game Review automatically.
    // The player can choose "Maçı analiz et" from the finished-game prompt.
    setReplayAutoPlay(false);
    setShowFinishedReviewPrompt(true);
    if(token&&navigator.onLine!==false)syncPendingPracticeMatches();
  },[page,board,moves,game,selectedBot,user,token]);
  function formatChessMove(notation){
    const symbols={K:"♔",Q:"♕",R:"♖",B:"♗",N:"♘"};
    return String(notation||"").replace(/^([KQRBN])/,(_,piece)=>symbols[piece]).replace(/=([QRBN])(?=[+#]?$)/,(_,piece)=>"="+symbols[piece]);
  }
  function formatClock(milliseconds){
    const totalSeconds=Math.max(0,Math.ceil(milliseconds/1000));
    const minutes=Math.floor(totalSeconds/60);
    const seconds=totalSeconds%60;
    return minutes+":"+String(seconds).padStart(2,"0");
  }
  function roomTimeRemaining(side){
    const clock=room?.clock;
    if(!clock) return (room?.timeControlMinutes||10)*60000;
    const movingSide=room?.fen?new Chess(room.fen).turn():"w";
    const isActive=(side==="white"&&movingSide==="w")||(side==="black"&&movingSide==="b");
    const base=Number(clock[side+"Ms"])||0;
    if(room.status==="playing"&&clock.running&&clock.turnStartedAt&&isActive){
      return Math.max(0,base-(clockNow-clock.turnStartedAt));
    }
    return Math.max(0,base);
  }

  useEffect(()=>{ document.documentElement.dataset.theme=theme; localStorage.setItem("ftbchess_theme",theme); },[theme]);
  useEffect(()=>{
    if(page!=="room"||room?.status!=="playing"||!room?.clock?.running) return;
    const timer=window.setInterval(()=>setClockNow(Date.now()),1000);
    return ()=>window.clearInterval(timer);
  },[page,room?.status,room?.clock?.running,room?.clock?.turnStartedAt]);
  useEffect(()=>{
    const area=coachChatRef.current;
    if(area) area.scrollTo({top:area.scrollHeight,behavior:"smooth"});
  },[coachChat,coachBusy]);
  useEffect(()=>{
    const area=roomChatRef.current;
    if(area) area.scrollTo({top:area.scrollHeight,behavior:"smooth"});
  },[chatMessages]);
  useEffect(()=>{
    if(page==="room"&&roomReviewPly!==null)return;
    const area=moveHistoryRef.current;
    if(area) area.scrollTo({top:area.scrollHeight,behavior:"smooth"});
  },[moves,page,roomReviewPly]);

  function animatePieceMove(move){
    if(!move?.from||!move?.to||!move?.color||!move?.piece) return;
    const id=++flightSequenceRef.current;
    const visiblePiece=move.color+(move.promotion||move.piece);
    if(flightTimerRef.current) window.clearTimeout(flightTimerRef.current);
    setPieceFlight({id,from:move.from,to:move.to,piece:visiblePiece,phase:"start"});
    requestAnimationFrame(()=>requestAnimationFrame(()=>{
      setPieceFlight(current=>current?.id===id?{...current,phase:"moving"}:current);
    }));
    flightTimerRef.current=window.setTimeout(()=>{
      setPieceFlight(current=>current?.id===id?null:current);
      flightTimerRef.current=null;
    },420);
  }
  function animateReplayTransition(match,fromPly,toPly){
    if(!match||Math.abs(toPly-fromPly)!==1)return;
    const list=match.moves||[];
    try{
      const replay=new Chess();
      if(toPly>fromPly){
        for(let i=0;i<fromPly;i++)replay.move(list[i]);
        const move=replay.move(list[fromPly]);
        if(move)animatePieceMove(move);
      }else{
        for(let i=0;i<fromPly;i++)replay.move(list[i]);
        const move=replay.undo();
        if(move)animatePieceMove({from:move.to,to:move.from,piece:move.promotion||move.piece,color:move.color});
      }
    }catch{}
  }
  function setReplayStep(match,nextPly){
    const target=Math.max(0,Math.min((match?.moves||[]).length,nextPly));
    animateReplayTransition(match,replayPly,target);
    setReplayPly(target);
    if(target>=(match?.moves||[]).length)setReplayAutoPlay(false);
  }
  useEffect(()=>{
    if(!replayAutoPlay||!replayMatch)return;
    const timer=window.setTimeout(()=>setReplayStep(replayMatch,replayPly+1),replaySpeed);
    return ()=>window.clearTimeout(timer);
  },[replayAutoPlay,replayMatch?.id,replayPly,replaySpeed]);
  function setRoomReviewStep(nextPly){
    const target=Math.max(0,Math.min(moves.length,nextPly));
    animateReplayTransition({moves},roomReviewPly??moves.length,target);
    setRoomReviewPly(target);
  }
  function goToRoomReviewPly(nextPly){
    const target=Math.max(0,Math.min(moves.length,Number(nextPly)||0));
    if(target>=moves.length){setRoomReviewPly(null);return;}
    setRoomReviewStep(target);
  }
  function replayUciToSan(fen,uci){
    if(!uci||uci.length<4)return "—";
    try{
      const position=new Chess(fen);
      const move=position.move({from:uci.slice(0,2),to:uci.slice(2,4),promotion:uci[4]||"q"});
      return move?.san||"—";
    }catch{return "—";}
  }
  function cancelReplayAnalysis(){
    analysisCancelRef.current=true;
    analysisWorkerRef.current?.postMessage("stop");
  }
  async function analyzeReplayMatch(){
    const target=replayMatch;
    if(!target||analysisState.status==="running"||analysisWorkerRef.current)return;
    if(navigator.onLine===false&&offlineEngineStatus!=="ready"&&window.location.protocol!=="file:"){
      setAnalysisState({matchId:target.id,status:"error",progress:0,total:0,moves:[],accuracy:null,error:"Çevrimdışı analiz motoru bu cihazda hazır değil. Bir kez internete bağlanıp ftbChess'i aç; Stockfish dosyaları önbelleğe alındıktan sonra maç incelemesi internetsiz çalışır."});
      return;
    }
    const moveList=Array.isArray(target.moves)?target.moves:[];
    if(!moveList.length){setAnalysisState({matchId:target.id,status:"error",progress:0,total:0,moves:[],accuracy:null,error:"Bu maçta analiz edilecek hamle yok."});return;}
    setAnalysisState({matchId:target.id,status:"running",progress:0,total:moveList.length+1,moves:[],accuracy:null,error:""});
    analysisCancelRef.current=false;
    let worker=null;
    try{
      const base=new Chess(target.startFen||undefined);
      const fens=[base.fen()],played=[];
      for(const san of moveList){
        const move=base.move(san);
        if(!move)break;
        played.push({...move});
        fens.push(base.fen());
      }
      if(!played.length)throw new Error("Maç hamleleri çözümlenemedi.");
      worker=new Worker(new URL(`${import.meta.env.BASE_URL}stockfish/stockfish-19-lite-single.js`,window.location.href));
      analysisWorkerRef.current=worker;
      let readyResolve,readyReject,activeResolve,activeReject,currentInfo=null;
      const readyPromise=new Promise((resolve,reject)=>{readyResolve=resolve;readyReject=reject;});
      worker.onmessage=event=>{
        const line=String(event.data||"").trim();
        if(line==="uciok"){
          worker.postMessage("setoption name Threads value 1");
          worker.postMessage("setoption name Hash value 32");
          worker.postMessage("isready");
          return;
        }
        if(line==="readyok"){readyResolve();return;}
        if(line.startsWith("info ")&&line.includes(" score ")){
          const depth=Number(line.match(/\bdepth (\d+)/)?.[1]||0);
          const cp=line.match(/\bscore cp (-?\d+)/);
          const mate=line.match(/\bscore mate (-?\d+)/);
          const pv=line.match(/\bpv (.+)$/);
          if(depth>=1&&(!currentInfo||depth>=currentInfo.depth)){
            currentInfo={depth,cp:cp?Number(cp[1]):null,mate:mate?Number(mate[1]):null,pv:pv?.[1]||""};
          }
          return;
        }
        if(line.startsWith("bestmove")&&activeResolve){
          const bestMove=line.split(/\s+/)[1]||"";
          const resolve=activeResolve;activeResolve=null;activeReject=null;
          resolve({...currentInfo,bestMove});
        }
      };
      worker.onerror=event=>{
        const error=new Error(event?.message||"Stockfish analiz motoru başlatılamadı.");
        readyReject(error);activeReject?.(error);
      };
      const readyTimeout=window.setTimeout(()=>readyReject(new Error("Stockfish motoru zamanında hazır olmadı.")),12000);
      worker.postMessage("uci");
      await readyPromise;
      window.clearTimeout(readyTimeout);
      const evaluations=[];
      for(let i=0;i<fens.length;i++){
        if(analysisCancelRef.current)break;
        currentInfo=null;
        const infoPromise=new Promise((resolve,reject)=>{
          activeResolve=resolve;activeReject=reject;
          window.setTimeout(()=>{
            if(activeResolve===resolve){activeResolve=null;activeReject=null;resolve({...currentInfo,bestMove:""});}
          },1600);
        });
        worker.postMessage("position fen "+fens[i]);
        worker.postMessage("go movetime 55");
        evaluations.push(await infoPromise);
        if(i===fens.length-1||i%3===0)setAnalysisState(v=>({...v,progress:i+1,total:fens.length}));
      }
      if(analysisCancelRef.current)throw new Error("Analiz durduruldu.");
      const cpValue=info=>{
        if(!info)return 0;
        if(info.mate!==null&&info.mate!==undefined){
          const mate=Math.max(-100,Math.min(100,Number(info.mate)||0));
          return Math.sign(mate||1)*(10000-Math.abs(mate)*10);
        }
        return Math.max(-20000,Math.min(20000,Number(info.cp)||0));
      };
      const pieceValue={p:1,n:3,b:3,r:5,q:9};
      const openingBook=[
        {p:["e4","e5","Nf3","Nc6","Bb5"],name:"Ruy Lopez (İspanyol Açılışı)"},
        {p:["e4","e5","Nf3","Nc6","Bc4"],name:"İtalyan Açılışı"},
        {p:["e4","c5"],name:"Sicilya Savunması"},
        {p:["e4","e6"],name:"Fransız Savunması"},
        {p:["e4","c6"],name:"Caro-Kann Savunması"},
        {p:["d4","d5","c4"],name:"Vezir Gambiti"},
        {p:["d4","Nf6","c4","g6"],name:"Kralın Hint Savunması"},
        {p:["d4","Nf6","c4","e6"],name:"Hint Savunmaları"},
        {p:["e4","e5","f4"],name:"Kral Gambiti"},
        {p:["e4","e5","Nf3","Nf6"],name:"Petrov Savunması"},
        {p:["e4","e5","Nc3"],name:"Viyana Açılışı"},
        {p:["e4","e5","d4"],name:"Merkez Gambiti"},
        {p:["c4"],name:"İngiliz Açılışı"},
        {p:["Nf3"],name:"Réti Açılışı"},
        {p:["d4","d5","Bf4"],name:"Londra Sistemi"}
      ];
      const opening=openingBook.find(item=>item.p.every((san,index)=>played[index]?.san===san));
      const bookPly=opening?.p.length||0;
      const results=played.map((move,index)=>{
        const before=evaluations[index]||{},after=evaluations[index+1]||{};
        const beforeCp=cpValue(before);
        const afterPosition=new Chess(fens[index+1]);
        const afterCp=afterPosition.isCheckmate()?-10000:cpValue(after);
        const lossCp=Math.max(0,Math.min(20000,beforeCp+afterCp));
        const playedUci=move.from+move.to+(move.promotion||"");
        const isBest=!!before.bestMove&&before.bestMove!=="(none)"&&before.bestMove===playedUci;
        const nextMove=played[index+1];
        const sacrifice=!!(nextMove&&nextMove.to===move.to&&nextMove.captured&&Number(pieceValue[move.piece]||0)>=3);
        const legalCount=new Chess(fens[index]).moves().length;
        const onlyMove=legalCount===1&&isBest;
        const forced=legalCount===1;
        const givesMate=afterPosition.isCheckmate();
        const missedMate=before.mate!==null&&before.mate!==undefined&&Number(before.mate)>0&&!givesMate&&(after.mate===null||after.mate===undefined||Number(after.mate)>0);
        const missedWin=beforeCp>=300&&lossCp>=100;
        const missedDraw=Math.abs(beforeCp)<=35&&afterCp<=-250&&lossCp>=180;
        const excellentDefense=beforeCp<=-250&&lossCp<=15;
        const greatFind=isBest&&lossCp<=12&&(move.captured||move.san.includes("+")||move.promotion);
        const pvSan=[];
        try{
          const pvPosition=new Chess(fens[index]);
          for(const uci of (before.pv||"").split(/\s+/).slice(0,8)){
            if(!uci||uci==="(none)"||uci.length<4)continue;
            const pvMove=pvPosition.move({from:uci.slice(0,2),to:uci.slice(2,4),promotion:uci[4]||"q"});
            if(!pvMove)break;
            pvSan.push(pvMove.san);
          }
        }catch{}
        let label,symbol,detail;
        if(index<bookPly&&played[index].san===opening.p[index]){label="Kitabî";symbol="📖";detail=opening.name+" · Açılış teorisi.";}
        else if(givesMate){label="Mat";symbol="#";detail="Şah mat! Oyun bitti.";}
        else if(onlyMove){label="Tek hamle";symbol="1";detail="Bu konumda oynanabilecek tek yasal hamleydi.";}
        else if(sacrifice&&isBest&&lossCp<=35){label="Parlak";symbol="!!";detail="Güçlü bir fedakârlık ve Stockfish'in en iyi tercihi.";}
        else if(missedMate){label="Mat fırsatı kaçtı";symbol="??";detail="Zorunlu mat fırsatını değerlendiremedin.";}
        else if(missedDraw){label="Beraberlik fırsatı kaçtı";symbol="½";detail="Dengeli konumu beraberlikle tutma fırsatı kaçtı.";}
        else if(missedWin){label="Kazanma fırsatı kaçtı";symbol="?!";detail="Büyük avantajı koruyan daha güçlü bir devam vardı.";}
        else if(excellentDefense){label="Mükemmel savunma";symbol="🛡";detail="Zor konumda güçlü savunma hamlesi.";}
        else if(greatFind){label="Harika keşif";symbol="✦";detail="Taktiksel ve en güçlü hamle bulundu.";}
        else if(forced&&isBest){label="Zorunlu";symbol="◆";detail="Konumun gerektirdiği zorunlu devam.";}
        else if(lossCp<=5&&isBest){label="En iyi";symbol="★";detail="Stockfish'in ilk tercihi.";}
        else if(lossCp<=12){label="Harika";symbol="!";detail="Çok güçlü ve hassas hamle.";}
        else if(lossCp<=25){label="Mükemmel";symbol="!";detail="Konumun neredeyse tamamını koruyor.";}
        else if(lossCp<=50){label="İyi";symbol="";detail="Konumunu büyük ölçüde korudun.";}
        else if(lossCp<=100){label="Küçük hata";symbol="?!";detail="Daha güçlü bir seçenek bulunuyordu.";}
        else if(lossCp<=200){label="Hata";symbol="?";detail="Bu hamle konum değerlendirmesini belirgin biçimde düşürdü.";}
        else{label="Büyük hata";symbol="??";detail="Bu hamle ciddi bir avantaj kaybına yol açtı.";}
        return {ply:index+1,color:move.color,san:move.san,label,symbol,detail,lossCp:Math.round(lossCp),isBest,bestMoveUci:before.bestMove||"",bestMoveSan:replayUciToSan(fens[index],before.bestMove),beforeCp:Math.round(beforeCp),afterCp:Math.round(-afterCp),scoreWhiteBefore:Math.round(move.color==="w"?beforeCp:-beforeCp),scoreWhiteAfter:Math.round(move.color==="w"?-afterCp:afterCp),pv:pvSan,beforeMate:before.mate??null,afterMate:after.mate??null};
      });
      const expectedScore=cp=>1/(1+Math.pow(10,-Math.max(-10000,Math.min(10000,cp))/400));
      const accuracyFor=color=>{
        const own=results.filter(item=>item.color===color);
        if(!own.length)return 100;
        const averageWinChanceLoss=own.reduce((sum,item)=>{
          const before=expectedScore(item.beforeCp);
          const after=expectedScore(item.afterCp);
          return sum+Math.max(0,before-after);
        },0)/own.length;
        const score=103.1668*Math.exp(-0.04354*averageWinChanceLoss*100)-3.1669;
        return Math.max(0,Math.min(100,Math.round(score)));
      };
      const analysis={version:3,engine:"Stockfish 19 Lite",method:"Tarayıcı içi Stockfish analizi",accuracyModel:"Beklenen skor kaybına dayalı yaklaşık doğruluk",createdAt:new Date().toISOString(),opening:opening?.name||"Açılış adı belirlenemedi",accuracy:{white:accuracyFor("w"),black:accuracyFor("b")},summary:{brilliant:results.filter(x=>x.label==="Parlak").length,great:results.filter(x=>x.label==="Harika").length,excellent:results.filter(x=>x.label==="Mükemmel").length,best:results.filter(x=>x.label==="En iyi").length,good:results.filter(x=>x.label==="İyi").length,book:results.filter(x=>x.label==="Kitabî").length,inaccuracy:results.filter(x=>x.label==="Küçük hata").length,mistake:results.filter(x=>x.label==="Hata").length,blunder:results.filter(x=>x.label==="Büyük hata").length,missedWin:results.filter(x=>x.label==="Kazanma fırsatı kaçtı").length,missedMate:results.filter(x=>x.label==="Mat fırsatı kaçtı").length,onlyMove:results.filter(x=>x.label==="Tek hamle").length,forced:results.filter(x=>x.label==="Zorunlu").length,greatFind:results.filter(x=>x.label==="Harika keşif").length,missedDraw:results.filter(x=>x.label==="Beraberlik fırsatı kaçtı").length,excellentDefense:results.filter(x=>x.label==="Mükemmel savunma").length,checkmate:results.filter(x=>x.label==="Mat").length},moves:results};
      const updatedMatch={...target,analysis};
      setReplayMatch(updatedMatch);
      setAnalysisState({matchId:target.id,status:"done",progress:fens.length,total:fens.length,moves:results,accuracy:analysis.accuracy,error:""});
      const key=practiceHistoryKey();let saved=[];
      try{saved=JSON.parse(localStorage.getItem(key)||"[]");if(!Array.isArray(saved))saved=[];}catch{}
      const cached={...updatedMatch,isLocal:!!target.isLocal};
      const next=[cached,...saved.filter(item=>item.id!==target.id&&item.signature!==target.signature)];
      try{localStorage.setItem(key,JSON.stringify(next));}catch{}
      setLocalMatchHistory(next);
      setMatchHistory(items=>[cached,...items.filter(item=>item.id!==target.id&&item.signature!==target.signature)]);
      const saveRemoteAnalysis=async(matchId,endpoint,authValue,remoteMatch)=>{
        const response=await fetch(API+endpoint+encodeURIComponent(matchId)+"/analysis",{method:"PUT",headers:{"Content-Type":"application/json",Authorization:"Bearer "+authValue},body:JSON.stringify({analysis})});
        const data=await response.json();
        if(!response.ok)throw new Error(data.error||"Analiz sunucuya kaydedilemedi.");
        const stored={...updatedMatch,...(remoteMatch||{}),id:matchId,isLocal:false,analysis:data.analysis||analysis};
        const currentLocal=JSON.parse(localStorage.getItem(key)||"[]");
        const refreshed=[stored,...currentLocal.filter(item=>item.id!==matchId&&item.signature!==target.signature)];
        try{localStorage.setItem(key,JSON.stringify(refreshed));}catch{}
        setLocalMatchHistory(refreshed);
        setReplayMatch(current=>current?.signature===target.signature||current?.id===target.id?stored:current);
        setMatchHistory(items=>[stored,...items.filter(item=>item.id!==matchId&&item.id!==target.id&&item.signature!==target.signature)]);
        setAdminMatches(items=>items.map(item=>item.id===matchId?stored:item));
      };
      if(["bot","local"].includes(target.gameType)&&target.isLocal&&token&&navigator.onLine!==false){
        try{
          const created=await fetch(API+"/api/practice-matches",{method:"POST",headers:{"Content-Type":"application/json",Authorization:"Bearer "+token},body:JSON.stringify({clientId:target.signature||target.id,gameType:target.gameType,botName:target.black?.username||"Bilgisayar",result:target.result,moves:target.moves||[]})});
          const createdData=await created.json();
          if(!created.ok)throw new Error(createdData.error||"Bilgisayar maçı sunucuya kaydedilemedi.");
          if(createdData.match?.id)await saveRemoteAnalysis(createdData.match.id,"/api/matches/",token,createdData.match);
        }catch(error){
          setAnalysisState(v=>({...v,error:"Analiz cihazda saklandı; sunucu eşitlemesi bekliyor: "+error.message}));
        }
      }else if(target.gameType==="online"&&target.isLocal&&token&&navigator.onLine!==false){
        try{await saveRemoteAnalysis(target.id,"/api/matches/",token,target);}
        catch(error){setAnalysisState(v=>({...v,error:"Analiz cihazda saklandı; sunucuya gönderilemedi: "+error.message}));}
      }else if(!target.isLocal){
        const isAdmin=page==="admin",authValue=isAdmin?adminToken:token;
        const endpoint=isAdmin?"/api/admin/matches/":"/api/matches/";
        if(authValue&&navigator.onLine!==false){
          try{await saveRemoteAnalysis(target.id,endpoint,authValue,target);}
          catch(error){setAnalysisState(v=>({...v,error:"Analiz bu cihazda saklandı; sunucuya gönderilemedi: "+error.message}));}
        }
      }
    }catch(error){
      setAnalysisState(v=>({...v,status:"error",error:error.message||"Maç analizi başarısız oldu."}));
    }finally{
      if(worker){worker.terminate();if(analysisWorkerRef.current===worker)analysisWorkerRef.current=null;}
    }
  }
  function reviewGradeClass(label){
    return ({"Parlak":"brilliant","Harika":"great","En iyi":"best","Mükemmel":"excellent","İyi":"good","Kitabî":"book","Küçük hata":"inaccuracy","Dikkatsizlik":"inaccuracy","Hata":"mistake","Büyük hata":"blunder","Kazanma fırsatı kaçtı":"missed-win","Mat fırsatı kaçtı":"missed-mate","Tek hamle":"only-move","Zorunlu":"forced","Harika keşif":"great-find","Beraberlik fırsatı kaçtı":"missed-draw","Mükemmel savunma":"excellent-defense","Mat":"checkmate"}[label]||"pending");
  }
  function renderMoveHistory({list=moves,reviews=[],activePly=list.length,onSelect=null,emptyTitle="İlk hamleni yap",emptyDescription="Hamleler burada düzenli biçimde görünecek."}={}){
    const rows=Array.from({length:Math.ceil(list.length/2)},(_,index)=>({
      number:index+1,white:list[index*2],black:list[index*2+1],
      whiteReview:reviews.find(item=>item.ply===index*2+1),
      blackReview:reviews.find(item=>item.ply===index*2+2)
    }));
    const renderCell=(san,review,ply,color)=>{
      if(!san)return <div className="move-cell empty" key={color+"-empty"}><span>—</span></div>;
      const button=<button type="button" disabled={!onSelect} className={"move-cell "+(activePly===ply?"active":"")} onClick={()=>onSelect?.(ply)}>
        <span className="move-cell-san">{formatChessMove(san)}</span>
        {review&&<span className={"move-cell-grade "+(review.status==="pending"?"pending":reviewGradeClass(review.label))}>{review.status==="pending"?"◌":review.symbol||(review.label==="En iyi"?"★":"·")}</span>}
      </button>;
      return <React.Fragment key={color+"-"+ply}>{button}</React.Fragment>;
    };
    return <div className="modern-move-history">
      <div className="modern-move-head"><div><span className="eyebrow">NOTASYON</span><b>Hamle geçmişi</b></div><span className="move-count">{list.length} yarım hamle</span></div>
      <div className="modern-move-columns"><span>#</span><span>Beyaz</span><span>Siyah</span></div>
      <div className="modern-move-rows" ref={moveHistoryRef}>
        {rows.map(row=><div className="modern-move-row" key={row.number}>
          <span className="move-number">{row.number}.</span>
          {renderCell(row.white,row.whiteReview,(row.number-1)*2+1,"w")}
          {renderCell(row.black,row.blackReview,(row.number-1)*2+2,"b")}
        </div>)}
        {!rows.length&&<div className="modern-move-empty"><span>♟</span><b>{emptyTitle}</b><small>{emptyDescription}</small></div>}
      </div>
    </div>;
  }
  function renderMatchAnalysis(){
    if(!replayMatch)return null;
    const stored=replayMatch.analysis;
    const current=analysisState.matchId===replayMatch.id?analysisState:null;
    const items=current?.status==="done"?current.moves:(stored?.moves||[]);
    const accuracy=current?.status==="done"?current.accuracy:stored?.accuracy;
    const summary=stored?.summary||{};
    const running=current?.status==="running";
    const selectedGrade=replayPly>0?items.find(item=>item.ply===replayPly):null;
    const gradeClass=label=>({"Parlak":"brilliant","Harika":"great","En iyi":"best","Mükemmel":"excellent","İyi":"good","Kitabî":"book","Küçük hata":"inaccuracy","Hata":"mistake","Büyük hata":"blunder","Kazanma fırsatı kaçtı":"missed-win","Mat fırsatı kaçtı":"missed-mate"}[label]||"good");
    return <section className="match-analysis-panel">
      <div className="match-analysis-heading"><div><b>♟ Game Review · Stockfish</b><small>{stored?.engine||"Stockfish 19 Lite"} · {stored?.opening||"Açılış ve hamle analizi"}</small></div>
        {running?<button className="secondary" onClick={cancelReplayAnalysis}>Analizi durdur</button>:<button className="primary" disabled={navigator.onLine===false&&offlineEngineStatus!=="ready"} onClick={analyzeReplayMatch}>{items.length?"Yeniden analiz et":"Maçı analiz et"}</button>}
      </div>
      <div className={"review-offline-status "+(offlineEngineStatus==="ready"?"ready":"pending")}>
        <span>{offlineEngineStatus==="ready"?"● Çevrimdışı inceleme hazır":offlineEngineStatus==="checking"?"◌ Stockfish çevrimdışı motoru hazırlanıyor…":navigator.onLine===false?"○ Çevrimdışı motor bu cihazda henüz kayıtlı değil":"◌ Çevrimdışı motor önbelleğe alınamadı"}</span>
        <small>{offlineEngineStatus==="ready"?"İnternet bağlantısı kesilse bile maç incelemesi ve geçmiş kayıtları açılabilir.":offlineEngineStatus==="checking"?"Motor dosyaları cihazın önbelleğine alınıyor.":"Çevrimdışı kullanım için bir kez bağlantı açıkken ftbChess'i açıp motorun indirilmesini bekle."}</small>
      </div>
      {running&&<div className="match-analysis-progress"><span>Konumlar inceleniyor: {current.progress}/{current.total}</span><div><i style={{width:((current.progress/Math.max(1,current.total))*100)+"%"}}/></div></div>}
      {current?.error&&<p className="muted match-analysis-error">{current.error}</p>}
      {selectedGrade?.label==="Parlak"&&<div className="review-brilliant-callout"><span>✦</span><div><b>Parlak hamle!</b><small>Bu hamle güçlü bir fedakârlık ve Stockfish'in en iyi tercihleri arasında.</small></div><span>✦</span></div>}
      {accuracy&&<div className="match-accuracy-grid"><div><small>Beyaz doğruluğu</small><b>{accuracy.white}%</b></div><div><small>Siyah doğruluğu</small><b>{accuracy.black}%</b></div></div>}
      {items.some(item=>item.label==="Parlak")&&<div className="review-brilliant-notice">✦ Parlak hamle bulundu: {items.filter(item=>item.label==="Parlak").map(item=>item.san).join(", ")}</div>}
      {items.length>0&&<div className="review-summary-grid">
        <div className="review-stat brilliant"><b>{summary.brilliant??items.filter(x=>x.label==="Parlak").length}</b><small>Parlak</small></div>
        <div className="review-stat great"><b>{summary.great??items.filter(x=>x.label==="Harika").length}</b><small>Harika</small></div>
        <div className="review-stat excellent"><b>{summary.excellent??items.filter(x=>x.label==="Mükemmel").length}</b><small>Mükemmel</small></div>
        <div className="review-stat best"><b>{summary.best??items.filter(x=>x.label==="En iyi").length}</b><small>En iyi</small></div>
        <div className="review-stat good"><b>{summary.good??items.filter(x=>x.label==="İyi").length}</b><small>İyi</small></div>
        <div className="review-stat book"><b>{summary.book??items.filter(x=>x.label==="Kitabî").length}</b><small>Kitabî</small></div>
        <div className="review-stat inaccuracy"><b>{summary.inaccuracy??items.filter(x=>x.label==="Küçük hata").length}</b><small>Küçük hata</small></div>
        <div className="review-stat mistake"><b>{summary.mistake??items.filter(x=>x.label==="Hata").length}</b><small>Hata</small></div>
        <div className="review-stat blunder"><b>{summary.blunder??items.filter(x=>x.label==="Büyük hata").length}</b><small>Büyük hata</small></div>
        <div className="review-stat missed"><b>{summary.missedWin??items.filter(x=>x.label==="Kazanma fırsatı kaçtı").length}</b><small>Kaçan fırsat</small></div>
        <div className="review-stat missed-mate"><b>{summary.missedMate??items.filter(x=>x.label==="Mat fırsatı kaçtı").length}</b><small>Kaçan mat</small></div>
      </div>}
      {items.length>0&&<div className="review-eval-graph">
        <div className="review-graph-title"><b>Değerlendirme grafiği</b><small>Beyaz açısından · centipawn</small></div>
        <div className="review-graph-track">{items.map((item,index)=>{const score=Math.max(-800,Math.min(800,Number(item.scoreWhiteAfter)||0));const height=Math.max(4,Math.min(100,50+score/16));return <button type="button" key={item.ply||index} title={`${item.ply}. hamle · ${item.label} · ${score} cp`} className={`review-graph-bar ${gradeClass(item.label)} ${replayPly===item.ply?"active":""}`} style={{height:height+"%"}} onClick={()=>setReplayStep(replayMatch,item.ply)}/>;})}</div>
        <div className="review-graph-axis"><span>Siyah avantajlı</span><span>Eşit</span><span>Beyaz avantajlı</span></div>
      </div>}
      {selectedGrade&&<div className="review-selected-move">
        <div className="review-selected-head"><small>SEÇİLİ HAMLE · {Math.ceil(selectedGrade.ply/2)}{selectedGrade.color==="w"?".":"..."}</small><b className={"move-grade "+gradeClass(selectedGrade.label)}>{selectedGrade.symbol||(selectedGrade.label==="En iyi"?"★":"·")} {selectedGrade.label}</b></div>
        <p>{selectedGrade.detail}</p>
        <div className="review-move-compare">
          <div><small>Oynanan hamle</small><b>{formatChessMove(selectedGrade.san)}</b></div>
          <div><small>Stockfish önerisi</small><b>{selectedGrade.bestMoveSan||"—"}</b></div>
        </div>
        <div className="review-score-compare"><span>Hamle öncesi: <b>{selectedGrade.beforeCp>0?"+":""}{(selectedGrade.beforeCp/100).toFixed(2)}</b></span><span>Hamle sonrası: <b>{selectedGrade.afterCp>0?"+":""}{(selectedGrade.afterCp/100).toFixed(2)}</b></span><span>Kayıp: <b>{selectedGrade.lossCp} cp</b></span></div>
        {selectedGrade.pv?.length>0&&<div className="review-selected-pv"><small>Önerilen devam</small><b>{selectedGrade.pv.join(" ")}</b></div>}
      </div>}
            {!items.length&&!running&&<p className="muted">Hamle kalitesi, değerlendirme grafiği ve Stockfish'in önerdiği devam burada gösterilecek.</p>}
      <small className="match-analysis-disclaimer">Stockfish 19 Lite tarayıcıda çalışır; bu maçın incelemesi internet bağlantısı olmadan da yapılabilir. Bağlantı geldiğinde kayıt sunucuyla eşitlenir. Doğruluk yüzdesi yaklaşık göstergedir; etiketleme Chess.com'un kapalı algoritmasının birebir kopyası değildir.</small>
    </section>;
  }
  useEffect(()=>{
    if(offlineEngineStatus==="checking")return;
    if((page!=="history"&&page!=="admin")||!replayMatch||((replayMatch.analysis?.version||0)>=3&&replayMatch.analysis?.moves?.length))return;
    if(analysisState.matchId===replayMatch.id&&(analysisState.status==="running"||analysisState.status==="done"))return;
    analyzeReplayMatch();
  },[page,replayMatch?.id,replayMatch?.analysis?.createdAt,offlineEngineStatus]);
  useEffect(()=>{
    if(page!=="room"||room?.status!=="finished"||!Array.isArray(room.moves)||!room.moves.length)return;
    const signature="online|"+String(room.code||"room")+"|"+room.moves.join("|");
    const matchId=String(room.matchId||("offline-room-"+String(room.code||"room")+"-"+room.moves.length+"-"+signature.slice(-24)));
    if(onlineReviewOpenedRef.current.has(matchId))return;
    onlineReviewOpenedRef.current.add(matchId);
    const localSnapshot={
      id:matchId,signature:"online-"+matchId,ownerId:user?.id||null,roomCode:room.code,
      white:room.host||{username:"Beyaz"},black:room.guest||{username:"Siyah"},
      result:room.result||"draw",moves:[...room.moves],
      endedAt:room.endedAt||new Date().toISOString(),gameType:"online",isLocal:true
    };
    const key=practiceHistoryKey();
    let cached=[];
    try{cached=JSON.parse(localStorage.getItem(key)||"[]");if(!Array.isArray(cached))cached=[];}catch{}
    cached=[localSnapshot,...cached.filter(item=>item.id!==matchId)].slice(0,100);
    try{localStorage.setItem(key,JSON.stringify(cached));}catch{}
    setLocalMatchHistory(cached);
    setMatchHistory(items=>[localSnapshot,...items.filter(item=>item.id!==matchId)]);
    setReplayMatch(localSnapshot);
    setReplayPly(0);
    setAnalysisState({matchId,status:"idle",progress:0,total:0,moves:[],accuracy:null,error:""});
    setReplayAutoPlay(false);
    setShowFinishedReviewPrompt(true);
    // Keep the finished board visible; let the player choose whether to start Game Review.
  },[page,room?.status,room?.matchId,room?.code,room?.moves,token,user?.id]);
  function evaluationForWhite(fen,info){
    if(!info) return null;
    let side;
    try{side=new Chess(fen).turn();}catch{return null;}
    const sign=side==="w"?1:-1;
    if(info.mate!==null&&info.mate!==undefined) return sign*Math.sign(info.mate||1)*10000;
    return sign*(info.cp||0);
  }
  function classifyLastMove(fen,info){
    const previous=lastPositionEvalRef.current;
    if(!previous||!info) return null;
    let current;
    try{current=new Chess(fen);}catch{return null;}
    const mover=current.turn()==="w"?"b":"w";
    let previousTurn;
    try{previousTurn=new Chess(previous.fen).turn();}catch{return null;}
    if(previousTurn!==mover) return null;
    const before=evaluationForWhite(previous.fen,previous.info);
    const after=evaluationForWhite(fen,info);
    if(before===null||after===null) return null;
    const loss=mover==="w"?before-after:after-before;
    const lossCp=Math.max(0,loss);
    const bestUci=previous.info?.pv?.trim().split(/\s+/)[0]||"";
    const bestMoveSan=bestUci?replayUciToSan(previous.fen,bestUci):"—";
    const beforeScore=Math.round(before);
    const afterScore=Math.round(after);
    let played=null,positionBefore=null;
    try{
      positionBefore=new Chess(previous.fen);
      played=positionBefore.move(movesRef.current[movesRef.current.length-1]);
    }catch{}
    const pieceValue={p:1,n:3,b:3,r:5,q:9};
    const nextPosition=new Chess(fen);
    const isBest=!!(played&&bestUci===played.from+played.to+(played.promotion||""));
    const isSacrifice=!!(played&&played.piece!=="p"&&Number(pieceValue[played.piece]||0)>=3&&nextPosition.isAttacked(played.to,mover==="w"?"b":"w"));
    if(isBest&&isSacrifice&&lossCp<=25) return {label:"Parlak",symbol:"!!",detail:"Hesaplı taş fedası: motor bu hamleyi en iyi seçenek olarak görüyor.",loss:lossCp,bestMoveSan,bestMoveUci:bestUci,beforeScore,afterScore};
    if(lossCp<=5) return {label:"En iyi",symbol:"★",detail:"Stockfish'in en güçlü tercihi.",loss:lossCp,bestMoveSan,bestMoveUci:bestUci,beforeScore,afterScore};
    if(lossCp<=15) return {label:"Mükemmel",symbol:"!",detail:"Konum avantajını neredeyse tamamen korudun.",loss:lossCp,bestMoveSan,bestMoveUci:bestUci,beforeScore,afterScore};
    if(lossCp<=35) return {label:"İyi",symbol:"",detail:"Konumunu büyük ölçüde korudun.",loss:lossCp,bestMoveSan,bestMoveUci:bestUci,beforeScore,afterScore};
    if(lossCp<=80) return {label:"Küçük hata",symbol:"?!",detail:"Daha güçlü bir seçenek vardı.",loss:lossCp,bestMoveSan,bestMoveUci:bestUci,beforeScore,afterScore};
    if(lossCp<=180) return {label:"Hata",symbol:"?",detail:"Bu hamle avantajını belirgin biçimde azalttı.",loss:lossCp,bestMoveSan,bestMoveUci:bestUci,beforeScore,afterScore};
    return {label:"Büyük hata",symbol:"??",detail:"Bu hamle ciddi bir konum kaybına yol açtı.",loss:lossCp,bestMoveSan,bestMoveUci:bestUci,beforeScore,afterScore};
  }
  function engineFeedback(fen,info,quality){
    if(!info) return "Stockfish konumu hızlıca değerlendiriyor…";
    let position;
    try{position=new Chess(fen);}catch{return "Hamle değerlendirildi.";}
    const sideToMove=position.turn();
    const whiteScore=info.mate!==null&&info.mate!==undefined
      ? (sideToMove==="w"?1:-1)*Math.sign(info.mate||1)*100
      : (sideToMove==="w"?1:-1)*(info.cp||0);
    const advantaged=whiteScore>15?"Beyaz":whiteScore< -15?"Siyah":"denge";
    const scoreText=info.mate!==null&&info.mate!==undefined
      ? `${advantaged} için yaklaşık mat ${Math.abs(info.mate)}`
      : advantaged==="denge"?"Konum dengede":`${advantaged} lehine +${(Math.abs(whiteScore)/100).toFixed(1)}`;
    let bestMove="—";
    if(info.pv){
      const uci=info.pv.trim().split(/\s+/)[0];
      if(uci&&uci.length>=4){
        try{
          const copy=new Chess(fen);
          const move=copy.move({from:uci.slice(0,2),to:uci.slice(2,4),promotion:uci[4]||"q"});
          if(move) bestMove=formatChessMove(move.san);
        }catch{}
      }
    }
    const qualityText=quality?` Son hamlen: ${quality.label}. ${quality.detail}`:"";
    return `Hızlı analiz: ${scoreText}. En iyi devam: ${bestMove}.${qualityText}`;
  }
  function getPrincipalVariation(fen,info,maxMoves=3){
    if(!info?.pv) return [];
    const position=new Chess(fen);
    const movesOut=[];
    for(const uci of info.pv.trim().split(/\s+/).slice(0,maxMoves)){
      if(!uci||uci.length<4) break;
      try{
        const move=position.move({from:uci.slice(0,2),to:uci.slice(2,4),promotion:uci[4]||"q"});
        if(!move) break;
        movesOut.push(formatChessMove(move.san));
      }catch{break;}
    }
    return movesOut;
  }
  function presetFeedback(preset,fen,info,quality){
    const line=getPrincipalVariation(fen,info,3);
    const best=line[0]||"—";
    const score=engineFeedback(fen,info,null).split(".")[0].replace("Hızlı analiz: ","");
    if(preset==="review"){
      return quality
        ? `Son hamlen: ${quality.label}. ${quality.detail}`
        : `Konum: ${score}. En iyi hamle: ${best}.`;
    }
    if(preset==="best"){
      return `En iyi hamle: ${best}.${line.length>1?" Devam: "+line.slice(1).join(" ")+".":""}`;
    }
    if(preset==="threat"){
      return `Tehdide karşı en iyi cevap: ${best}.${line.length>1?" Devam: "+line.slice(1).join(" ")+".":""}`;
    }
    return `Plan: ${line.length?line.join(" → "):best}. ${score}.`;
  }
  function quickCoachFeedback(fen,preset){
    let position;
    try{position=new Chess(fen);}catch{return "Tahta konumu okunamadı. Yeni bir oyun başlatıp tekrar dene.";}
    const legal=position.moves({verbose:true});
    if(position.isCheckmate())return "Şah mat! Bu konumda artık yasal hamle yok.";
    if(position.isDraw())return "Konum berabere. Şah güvenliğini ve taşların konumunu tekrar değerlendirebilirsin.";
    const values={p:1,n:3,b:3,r:5,q:9};
    let balance=0;
    position.board().flat().forEach(piece=>{if(piece)balance+=(piece.color==="w"?1:-1)*(values[piece.type]||0);});
    const side=position.turn();
    const checking=legal.filter(move=>{
      try{const next=new Chess(fen);next.move({from:move.from,to:move.to,promotion:move.promotion||"q"});return next.isCheck();}catch{return false;}
    });
    const captures=legal.filter(move=>move.captured).sort((a,b)=>(values[b.captured]||0)-(values[a.captured]||0));
    const central=legal.find(move=>["e4","d4","e5","d5","Nf3","Nc3","Nf6","Nc6"].includes(move.san));
    const candidate=checking[0]||captures[0]||central||legal[0];
    const balanceText=Math.abs(balance)<1?"Taş dengesi eşit.":balance>0?"Beyaz yaklaşık "+balance+" puan önde.":"Siyah yaklaşık "+Math.abs(balance)+" puan önde.";
    if(position.isCheck())return "Öncelik şah tehdidinden çıkmak. "+legal.length+" yasal savunma hamlesi var. "+(candidate?"İlk incelenecek seçenek: "+formatChessMove(candidate.san)+". ":"")+balanceText+" Stockfish daha derin hesabı sürdürüyor.";
    if(preset==="threat")return (checking.length?"Rakibin şahına karşı kontrol edilebilecek "+checking.length+" şah hamlesi var. ":"Şu anda doğrudan şah tehdidi yok. ")+(captures.length?"Dikkat çeken taş alma: "+formatChessMove(captures[0].san)+". ":"") + balanceText;
    if(preset==="best")return "Hızlı ilk bakış: "+(candidate?candidate.san:"yasal hamle bulunamadı")+". "+(checking.length?"Bu konumda şah tehdidi de oluşturulabiliyor. ":"") + balanceText;
    if(preset==="plan")return "Önce taş güvenliğini ve merkez kareleri kontrol et. "+(candidate?"İncelenecek ilk hamle: "+formatChessMove(candidate.san)+". ":"")+balanceText;
    return "İlk değerlendirme: "+balanceText+" "+(candidate?"İncelenecek hamle: "+formatChessMove(candidate.san)+". ":"")+"Bu hızlı ön bakış; Stockfish'in hesabı birazdan bunu netleştirecek.";
  }
  function updateCoachReply(requestId,answer){
    setCoachMessage(answer);
    setCoachChat(previous=>{
      const index=previous.findIndex(item=>item.id===requestId);
      if(index<0)return [...previous,{role:"assistant",content:answer}].slice(-4);
      return previous.map(item=>item.id===requestId?{...item,content:answer}:item).slice(-4);
    });
  }
  function runCoachPreset(preset="review"){
    if(coachBusy) return;
    if(page==="game"&&game.turn()==="b"){
      setCoachMessage("Bilgisayar hamlesini tamamlasın, sonra tekrar deneyebilirsin.");
      return;
    }
    const currentFen=page==="room"&&room?.fen?room.fen:board;
    const requestId=++coachReplySequenceRef.current;
    activeCoachReplyIdRef.current=requestId;
    const instant=quickCoachFeedback(currentFen,preset);
    setCoachError("");
    setCoachBusy(true);
    setCoachMessage(instant);
    setCoachChat(previous=>[...previous,{role:"assistant",content:instant,id:requestId}].slice(-4));
    if(coachFallbackTimerRef.current)window.clearTimeout(coachFallbackTimerRef.current);
    coachFallbackTimerRef.current=window.setTimeout(()=>{
      setCoachBusy(false);
      setCoachError("Derin motor analizi gecikti. Hızlı değerlendirme yukarıda hazır; Stockfish yanıt verirse sonucu güncelleyecek.");
    },5000);
    startStockfishSearch(currentFen,true,preset,requestId);
  }
  function coachPanel(){
    const botStyle={
      "Piyon Ali":{color:"#c7d0dc",tag:"Piyon Ali",species:"pawn",voice:"owl"},
      NeonFox:{color:"#db72ef",tag:"Kurnaz ve hızlı",species:"fox",voice:"fox"},
      KnightX:{color:"#5aa7df",tag:"Taktik avcısı",species:"horse",voice:"horse"},
      DarkKing:{color:"#9b83d8",tag:"Soğukkanlı rakip",species:"king",voice:"king"},
      Phantom:{color:"#6ec9c0",tag:"Gizemli usta",species:"ghost",voice:"ghost"},
      Titan:{color:"#e0ad55",tag:"Demir dev · Titan",species:"titan",voice:"titan"}
    }[selectedBot.name]||{color:"#8b9bb4",tag:"Yapay zekâ rakibi",species:"owl",voice:"owl"};
    const lastMove=moves[moves.length-1]||"";
    const captured=lastMove.includes("x");
    const castled=lastMove==="O-O"||lastMove==="O-O-O";
    const reactions={
      owl:{
        intro:["Ben Piyon Ali! Büyük ustalar gibi doğmadım ama her oyunda biraz daha öğreniyorum. ♟","Selam! Tahtada sakin sakin ilerleyelim, olur mu?","Piyon Ali hazır. Bakalım bugün hangi hamleleri keşfedeceğiz?","Benim planım basit: dikkatli oyna, fırsatı görünce değerlendir!","İlk hamle senden gelsin. Ben de gözümü dört açayım."],
        thinking:["Şu kareye gitsem mi? Biraz daha düşünsem iyi olacak.","Piyonlar küçük olabilir ama bazen bütün oyunu onlar değiştirir.","Bir planım var... Sanırım. Bir dakika, tekrar bakayım!","Önce şahımı güvende tutmalıyım. Sonra saldırırız.","Bu hamlenin devamında neler olabilir, tek tek hesaplıyorum.","Merkez boş kalmış gibi. Oraya yerleşmek mantıklı olabilir.","Hemen atlamayayım; acele eden piyon duvara toslayabilir.","Acaba değiş tokuş yapmak mı daha iyi, yoksa beklemek mi?"].slice(0,6),
        turn:["Sıra bende! Küçük ama kararlı bir hamle yapacağım.","Bir adım ileri. Her büyük yolculuk böyle başlar.","Atımı geliştireyim; o da biraz hava alsın.","Şimdilik sağlam duruşumu koruyorum.","Bu hamleyle taşlarımı oyuna katabilirim.","Piyon Ali düşünüyor... Piyon Ali karar verdi!"].slice(0,5),
        capture:["Bir taş aldım! Küçük zaferimi kutlayabilirim. ♟","Bu taşı almak iyi oldu, şimdi tahtada biraz daha rahatım.","Yakalandın! Piyonlar da bazen sürpriz yapar.","Taş değişimi benim işime yarayacak gibi görünüyor.","Bir fırsat gördüm ve değerlendirdim. Güzel!"],
        check:["Şah! Dikkat et, kralın biraz huzursuz görünüyor.","Şah çektim! Kaçış karelerini kontrol etmeyi unutma.","Kralını rahatsız ettim. Bakalım nasıl savunacaksın?","Şah tehdidi var! Şimdi dikkatli bir cevap bulmalısın.","Şah! Bu hamleyi önceden fark etmiş miydin?"],
        underCheck:["Eyvah, şahım tehdit altında! Önce onu kurtarmalıyım.","Şah çekildi. Panik yok Piyon Ali, güvenli kare bulacağız.","Bu baskıyı savuşturmanın bir yolunu arıyorum.","Önce şah güvenliği. Saldırıya sonra devam ederiz.","Tehlikeyi gördüm! Şahımı koruyacak hamleyi seçiyorum."],
        loss:["Bir taşımı kaybettim. Canım sıkıldı ama oyun bitmedi.","Bu değişim pek iyi olmadı. Daha dikkatli olacağım.","Piyon Ali hata yaptı... Şimdi telafi zamanı.","Taşımı aldın. Ben de konumumu yeniden düzenleyeceğim.","Bir eksik kaldım ama mücadeleyi bırakmam!"],
        win:["Şah mat! Bugün Piyon Ali'nin günü! ♟","Başardım! Şahına kaçacak kare bırakmadım.","Oyun bitti, mat ettim! Güzel mücadeleydi.","Planım işe yaradı. Şah mat!","Tahtadaki son hamle benim oldu. Kazandım!"],
        lose:["Beni mat ettin. Tebrikler, gerçekten güzel oynadın!","Bu oyunda senden öğreneceklerim var. Rövanş isterim.","Şahım düştü... Bir dahaki sefere daha dikkatli olacağım.","Kazandın! Ama Piyon Ali pes etmeyi hemen öğrenmez.","Güzel oyundu. Bu kez zafer senin."],
        draw:["Berabere kaldık. Bence ikimiz de iyi direndik.","Ne kazanan var ne kaybeden. Güzel bir mücadeleydi.","Tahta dengede kaldı. Rövanşta sonucu belirleriz.","Bazen eşitlik de iyi sonuçtur. El sıkışalım!","Bu oyun berabere bitti. Bir maç daha oynayalım!"]
      },
      fox:{
        intro:["NeonFox sahnede! Fırsatları kokusundan tanırım. 🦊","Kulaklarım dik, gözlerim tahtada. Av başlasın!","Tilki zekâsı ve hızlı patiler hazır. İlk hamleni görelim.","Beni hafife alma; sessizce yaklaşır, fırsatı kaparım.","NeonFox geldi! Tuzakları fark edebilecek misin?"],
        thinking:["Hmm, burada küçük bir açık var gibi... Biraz yaklaşayım.","Hamleni gördüm ama asıl merak ettiğim sonraki hamlen. 🦊","Bir tuzak kurmak için doğru anı kolluyorum.","Bu konumun kokusu fırsat kokuyor. Yanılıyor muyum?","Hızlı olmak güzel ama akıllı olmak daha güzel.","Şu taşı savunmasız bıraktın sanki. Notumu aldım.","Bir hamle öne geçmek için hangi yolu kullanabilirim?","Patilerimi oynatmadan önce bütün kaçış yollarını hesaplıyorum."].slice(0,6),
        turn:["Sıra tilkide! Şimdi küçük bir sürpriz yapacağım.","Hop, bir hamleyle bütün plan değişebilir. 🦊","Pati izlerimi takip et, bakalım yetişebilecek misin?","Şimdi hızlanma zamanı. Hamlem geliyor!","Sessizce ilerliyorum; gözünü tahtadan ayırma.","Bir tilki hamlesi: beklenmedik ama hesaplı!"].slice(0,5),
        capture:["Şıp diye aldım! Fırsat önümden geçerken kaçırmam. 🦊","Bu taşı avladım. Sıradaki hedefimi seçiyorum.","Patiyi uzattım ve taşı kaptım!","Açık verdin, ben de değerlendirdim. Tilki kuralı!","Bir taş daha koleksiyonuma katıldı. Teşekkürler!"],
        check:["Şah! Tilki tuzağının kapısı kapandı mı dersin?","Kralını köşeye sıkıştırıyorum. Kaçış planın hazır mı?","Şah çektim! Hadi bakalım, patik nerede?","Bir şah tehdidi bıraktım. Bakalım nasıl sıyrılacaksın?","Şah! Bu hamleyle seni biraz telaşlandırdım mı?"],
        underCheck:["Hop! Bana şah çekildi. Bu tuzaktan sıyrılmalıyım.","Tilki köşeye sıkışmaz; bir kaçış yolu bulurum.","Şahım tehlikede. Hızlı ama dikkatli düşünmeliyim.","Bu kez av ben oldum. Şimdi kurtulma zamanı!","Sakin ol NeonFox, her kapanın bir çıkışı olabilir."],
        loss:["Patiyi kaptırdım! Bu hamleni unutmayacağım. 🦊","Bir taşım gitti. Demek ki gözümü daha iyi açmalıyım.","Güzel tuzakmış! Bu kez beni yakaladın.","Avcıyken av oldum. Planımı değiştirme vakti.","Bu kayıp canımı sıktı ama oyunun sonu değil."],
        win:["Hehe! Tilki tuzağı işe yaradı. Şah mat!","Şah mat! Patilerim bugün çok hızlıydı. 🦊","Av tamamlandı. NeonFox kazandı!","Kaçış yolunu kapattım. Güzel oyundu!","Tilki zekâsı kazandı. Rövanşta görüşürüz!"],
        lose:["Bu kez tuzağıma düşmedin. İyi oynadın!","Beni yakaladın! Tilki bile bazen faka basar. 🦊","Rövanş istiyorum. Bir dahaki sefere izimi kaybettireceğim.","Güzel savunma. Bütün açıklarımı kapattın.","Bu av senin oldu. Tebrikler!"],
        draw:["Berabere mi? Tilki bugün izini kaybettirdi demek.","Bu kez patiler boş döndü. Rövanşta görüşürüz! 🦊","Dengede kaldık. Bir sonraki oyunda daha kurnaz olacağım.","Ne av var ne kaçış. Güzel bir eşitlik.","Berabere bitti. Tilki yeni planını şimdiden kuruyor."]
      },
      horse:{
        intro:["KnightX hazır. Açılışını görelim, sonra taktikleri konuşuruz.","At hamlesi gibi beklenmedik bir başlangıç yapalım.","KnightX tahtada. Her hamlenin bir karşılığı var.","Önce merkez kontrolü, sonra taktik fırsatlar. Başlayalım.","Hazırım. Bakalım hesaplamalarım mı, sezgilerin mi kazanacak?"],
        thinking:["Varyantları hesaplıyorum. Birkaç hamle sonrasını görüyorum.","Bu konumda taktik bir ayrıntı var. İnceliyorum.","Merkezdeki gerilimi çözmeden karar vermeyeceğim.","Aday hamleleri karşılaştırıyorum; en verimlisini seçeceğim.","Taş etkinliği ve şah güvenliği arasında denge kurmalıyım.","Bu değişimin oyun sonuna etkisini hesaplıyorum.","Bir tempo kazanabilirsem inisiyatifi ele alabilirim.","Konumun kritik noktası şu kare gibi görünüyor."].slice(0,6),
        turn:["Merkez kontrolü önemli. Hamlemi yapıyorum.","Atlarımı oyuna sokmanın zamanı geldi.","Gelişimimi tamamlayıp baskıyı artırıyorum.","Bu hamle hem savunma hem saldırı fikri taşıyor.","Taktik fırsat oluştu. Değerlendiriyorum.","Planı uygulama zamanı. Hamle tahtada."].slice(0,5),
        capture:["Taş kazancı cebimde. Şimdi devamını hesaplıyorum.","Taktik fırsatı değerlendirdim.","Bu değişim materyal dengesini lehime çevirdi.","Savunmasız taşı hedefledim ve aldım.","Kazançlı değişim. Şimdi konumsal üstünlüğü büyütmeliyim."],
        check:["Şah! Bu hamle bir sonraki taktiğin başlangıcı olabilir.","Şah çekerek rakibin seçeneklerini daraltıyorum.","Kralın güvenliğini test ediyorum. Şah!","Bu şah tehdidiyle tempoyu ele alıyorum.","Şah! Savunma hamlelerini dikkatle seç."],
        underCheck:["Şah altındayım. Önce güvenli kareleri hesaplamalıyım.","Tehdidi analiz ettim. En sağlam savunmayı arıyorum.","Şah güvenliği öncelik. Karşı oyunu sonra kurarım.","Bu kontrolü savuşturmak için birkaç aday hamlem var.","Önce tehdidi etkisizleştir, sonra dengeyi geri al."],
        loss:["Taş kaybı. Konumsal telafi arıyorum.","Materyal geriye düştüm; aktivite kazanmalıyım.","Bu değişim hesabımda yoktu. Yeniden değerlendirme yapıyorum.","Bir taş eksildi. Karşılığında hangi kareleri kazanabilirim?","Hata yaptım. Şimdi en iyi savunma planını bulmalıyım."],
        win:["Şah mat. Kombinasyon tamamlandı.","Hesapladığım varyant sonuca ulaştı. Mat!","Taktik plan kusursuz işledi. Kazandım.","Şah mat! Konumsal üstünlüğü sonuca çevirdim.","Oyun bitti. Analiz masasında görüşürüz."],
        lose:["İyi savundun. Bu taktiği senden beklemiyordum.","Hesabımın dışında bir kaynak buldun. Tebrikler.","Bu kez sen daha doğru hesapladın.","Güzel oyun. Kritik anda doğru hamleyi seçtin.","Mat oldum. Rövanşta varyantları daha dikkatli inceleyeceğim."],
        draw:["Dengeli oyun. İki taraf da fırsat vermedi.","Hesapladığım varyantların hepsi eşitlendi. Güzel mücadele.","Materyal ve konum dengede kaldı.","Zorlanmış bir eşitlik değil, hak edilmiş bir beraberlik.","Analiz sonucu: denge bozulmadı. Berabere."]
      },
      king:{
        intro:["DarkKing tahtaya çıktı. Hata yapma lüksün yok.","Tahtada her karenin bir bedeli var. Başlayalım.","Ben DarkKing. Burada merhamet değil, doğru hamle konuşur.","Krallığımın sınırları bu 64 kare. Meydan okumayı kabul ettim.","Tahtaya hükmetmek için geldim. İlk hamleni yap."],
        thinking:["Hamleni gördüm. Şimdi en güçlü karşılığı seçiyorum.","Konumu tartıyorum. Gereksiz bir hamle yapmam.","Zayıf karelerini belirledim. Sırası gelince kullanacağım.","Savunmanı ölçüyorum. Bir gedik bulmam yeterli.","Her taşın görevi var. Planımın dışına çıkmayacağım.","Rakibin tehdidini küçümsemem. Önce onu etkisizleştireceğim.","Baskıyı hangi kanattan artıracağımı seçiyorum.","Bir hata beklemiyorum; kendim fırsat yaratacağım."].slice(0,6),
        turn:["Planım hazır. Hamlemi izle.","Baskıyı artırmanın zamanı geldi.","Taşlarım yerini alıyor. Merkez benim olacak.","Kontrolü ele alıyorum. Hamle geliyor.","Savunma hattını daraltıyorum.","Tahtada otorite kurmanın vakti geldi."].slice(0,5),
        capture:["Taş kaybın planını bozacak. Devam edelim.","Bir taş daha eksildi. Baskım sürüyor.","Zayıf noktanı buldum ve değerlendirdim.","Bu taş artık benim. Denge değişiyor.","Materyal üstünlüğü benim lehime. Baskıyı bırakmam."],
        check:["ŞAH! Savunmanı görmek istiyorum.","Kralını tehdit ediyorum. Çıkış yolunu bul.","Şah! Tahtadaki alanın daralıyor.","Bu şah bir uyarı değil, yaklaşan baskının habercisi.","Şah! Savunmanı kusursuz kurmalısın."],
        underCheck:["Şah tehdidi. Savunmamı delmene izin vermeyeceğim.","Kralımı koruyacağım. Bu baskı beni durduramaz.","Tehdidi gördüm. Önce güvenliği sağlayacağım.","Şahım tehdit altında; karşı hamlemi hazırlıyorum.","Bu saldırıyı savuşturup yeniden kontrolü alacağım."],
        loss:["Bir taşımı aldın. Bunun bedelini hesaplayacağız.","Kayıp yaşadım ama tahtadaki kontrol mücadelesi sürüyor.","Bu taşın bedelini konumsal baskıyla ödetebilirim.","Bir açığımı kullandın. Savunmamı güçlendiriyorum.","Kayıp kabul edildi. Şimdi karşılık verme zamanı."],
        win:["Şah mat. Tahtanın kontrolü bende.","Krallık sona erdi. Şah mat!","Planım kusursuz işledi. Kazanan DarkKing.","Son hamle. Sonuç kesin: mat.","Tahtaya hükmettim. Oyun bitti."],
        lose:["Bu kez üstün geldin. Tahtayı iyi okudun.","Krallığımı devirdin. Hakkını verdin.","Savunmamı aştın. Bu zaferi hak ettin.","DarkKing yenildi. Ama bu son karşılaşma değil.","İyi oynadın. Bir sonraki maçta daha sert döneceğim."],
        draw:["Berabere. Bu mücadele henüz bitmiş sayılmaz.","Tahtada üstünlük kuramadık. Bir sonraki maçta sonuç farklı olacak.","İki taraf da geri adım atmadı. Eşitlik kabul edildi.","Bu kez krallık sınırları değişmedi. Berabere.","Denge bozulmadı. Rövanşta yeniden karşılaşacağız."]
      },
      titan:{
        intro:["Titan çevrimiçi. Çelik iradem ve hesap gücüm hazır. Başlayalım.","Ben Titan. Tahtada sağlam duruş, kesin kararlar. İlk hamleni yap.","Zırhım sağlam, hesabım derin. Bakalım bu mücadelede kim dayanacak?","Titan arenaya indi. Her hamlenin bir karşılığı olacak.","Hazırım. Gücümü sözlerle değil, hamlelerle göstereceğim."],
        thinking:["Konumu katman katman inceliyorum. En sağlam devamı bulacağım.","Acele etmiyorum. Her olasılığı tartıp en güçlü yolu seçiyorum.","Savunma hatlarını ölçüyorum. Zayıf noktayı bulduğumda ilerleyeceğim.","Tahtadaki dengeyi hesaplıyorum. Bir sonraki adım belirleyici olabilir.","Gereksiz risk yok. Önce konumu sağlamlaştıracağım.","Hamleni kaydettim. Şimdi birkaç adım sonrasını hesaplıyorum."],
        turn:["Çelik gibi sağlam bir hamle geliyor.","Hesap tamamlandı. Titan ilerliyor.","Merkezi kontrol altına alıyorum. Hamlemi izle.","Şimdi baskıyı adım adım artıracağım.","Plan devrede. Sıra bende."],
        capture:["Bir taş daha düştü. Üstünlüğü büyütüyorum.","Açığını gördüm ve değerlendirdim. Devam edelim.","Bu taş artık tahtada değil. Planım ilerliyor.","Materyal dengesi değişti. Baskıyı sürdürüyorum.","Hedef belirlendi, hamle tamamlandı."],
        check:["ŞAH! Savunma hattını aşabildim mi, görelim.","Kralın tehdit altında. Güvenli bir kare bulabilecek misin?","Şah! Baskı artık doğrudan kralına yöneliyor.","Kaçış karelerini hesapladım. Şah!","Şah tehdidi başladı. En sağlam savunmanı göster."],
        underCheck:["Şah altındayım. Önce güvenliğimi sağlayıp karşılık vereceğim.","Tehdidi tespit ettim. Savunma protokolü devrede.","Kralımı koruyacak en sağlam hamleyi seçiyorum.","Baskı altındayım ama düzenimi bozmuyorum.","Önce şah güvenliği. Ardından yeniden saldıracağım."],
        loss:["Bir taş kaybettim. Planı yeniden hesaplıyorum.","Bu kayıp kabul edildi. Yeni savunma hattı kuruyorum.","İyi hamle. Açığımı kapatıp mücadeleye devam edeceğim.","Materyal eksildi; konumsal karşılık arıyorum.","Bir parçam eksildi ama Titan hâlâ ayakta."],
        win:["Şah mat! Titan'ın planı kusursuz tamamlandı.","Mücadele sona erdi. Kazanan Titan.","Son hamle yapıldı. Tahta kontrolüm altında.","Şah mat. Çelik irade, kesin sonuç.","Görev tamamlandı. Güzel mücadeleydi."],
        lose:["Bu kez sen kazandın. Savunmanı ve kararlılığını takdir ediyorum.","Titan yenildi. Rövanşta daha dikkatli hesaplayacağım.","Güçlü oynadın. Bu zaferi hak ettin.","Planımı bozdun. Tebrikler, iyi mücadeleydi.","Bu maç senin. Bir sonraki karşılaşmada yeniden deneyeceğim."],
        draw:["Denge bozulmadı. İki taraf da sağlam direndi.","Berabere. Bu mücadelede üstünlük kuran olmadı.","Tahta dengede kaldı. Rövanş için hazırım.","Sonuç eşit. Her iki taraf da iyi savundu.","Bu kez kazanan yok. Bir sonraki oyunda görüşürüz."]
      },
      ghost:{
        intro:["Phantom burada... Hamleler bazen göründüğünden fazlasını anlatır.","Beni gördüğünden emin misin? Oyun başlasın.","Sessizlik çöktü. Phantom tahtaya geldi...","Gölgenin içinden geldim. Hamlelerini izliyorum.","Bu oyunda her taşın bir sırrı var. Başlayalım."],
        thinking:["Bir sonraki hamleni sezmek zor değil...","Sessizlik. Tahtadaki ihtimalleri dinliyorum.","Görünmeyen tehditleri arıyorum. Her kare bir ipucu.","Bir hamle yapmadan önce sessizliği dinlemeliyim.","Planın gölgede saklı olabilir; onu ortaya çıkaracağım.","Tahtada henüz görünmeyen bir yol arıyorum.","İhtimaller birbirine karışıyor. En sessiz olanı seçeceğim.","Bazen beklemek, en güçlü hamledir..."].slice(0,6),
        turn:["Gölgeden bir hamle geliyor...","Hamlemi fark ettiğinde iş işten geçmiş olabilir.","Sessizce ilerliyorum. Tahtada iz bırakmam.","Bir taş yer değiştirdi; gerisini zaman gösterecek.","Karanlıkta yolumu buldum. Hamle yapıyorum.","Gölge hareket etti... Sıra bende."].slice(0,5),
        capture:["Bir taş sessizce kayboldu...","Tahtada eksilen taşlar, büyüyen sırlar demek.","Taşını aldım. Gürültü çıkarmaya gerek yok.","Bir gölge uzandı ve taşını aldı...","Fark etmeden bir taş eksildi. Sessiz oyun böyle oynanır."],
        check:["Şah... Kaçacak kareler sandığın kadar güvenli değil.","Kralının üzerine gölge düştü. Şah!","Şah. Sessizlik artık bozuldu...","Kaçış yollarını gölgeler kapatıyor. Şah!","Şah... Sonraki hamleni dikkatle seç."],
        underCheck:["Şah... Gölgelerden bir kaçış yolu bulmalıyım.","Tehdit yaklaştı. Sessiz bir çıkış arıyorum.","Şahım tehlikede. Karanlıkta güvenli kare arıyorum.","Bu kez gölge benim üzerimde. Savunmalıyım.","Tehdidi savuşturacağım; henüz kaybolmadım."],
        loss:["Bir taşım sessizce kayboldu... Bunu beklemiyordum.","Gölgeden bir parça eksildi. Planım değişiyor.","Taşımı aldın. Dikkatli gözlerin varmış.","Bir kayıp... Ama oyunun son perdesi değil.","Sessizliğim bozuldu. Yeni bir yol bulmalıyım."],
        win:["Şah mat... Oyun gölgelerin içinde sona erdi.","Son ışık söndü. Phantom kazandı...","Mat. Bütün yollar sessizliğe çıktı.","Oyun bitti. Gölge tahtayı ele geçirdi.","Şah mat... Beni artık göremezsin."],
        lose:["Bu kez beni gölgelerden çıkardın. İyi oynadın.","Sırrımı çözdün. Bu zafer senin.","Gölge dağıldı... Güzel bir oyundu.","Beni bulmayı başardın. Tebrikler.","Bu perde senin zaferinle kapandı."],
        draw:["Berabere... Bazen en büyük sır sonuçsuzluktur.","Son hamle de sessizliğe karıştı. Bu oyun dengede bitti...","Ne ışık kazandı ne gölge. Berabere.","Tahta sustu. Sonuç iki taraf için de belirsiz kaldı.","Gölge geri çekiliyor. Bu kez eşitlik."]
      }
    };
    const voice=reactions[botStyle.voice]||reactions.owl;
    const choose=(items,kind)=>{
      const key=selectedBot.name+":"+kind+":"+game.fen();
      if(!Object.prototype.hasOwnProperty.call(botReactionCacheRef.current,key)){
        const previousKey=selectedBot.name+":"+kind+":last";
        const previous=botReactionCacheRef.current[previousKey];
        let next=Math.floor(Math.random()*items.length);
        if(items.length>1&&next===previous) next=(next+1+Math.floor(Math.random()*(items.length-1)))%items.length;
        botReactionCacheRef.current[key]=next;
        botReactionCacheRef.current[previousKey]=next;
      }
      return items[botReactionCacheRef.current[key]];
    };
    const botLine=game.isCheckmate()
      ? choose(game.turn()==="b"?voice.lose:voice.win,"result")
      : game.isDraw()?choose(voice.draw,"draw")
      : game.isCheck()?(game.turn()==="w"?choose(voice.check,"check"):choose(voice.underCheck,"under-check"))
      : moves.length===0?choose(voice.intro,"intro")
      : game.turn()==="b"?(captured?choose(voice.loss,"lost-piece"):choose(voice.thinking,"thinking"))
      : (captured?choose(voice.capture,"capture"):choose(voice.turn,"your-turn"));
    return <section className={`coach-card bot-persona-card ${coachTalking?"coach-speaking":""}`}>
      <div className="coach-card-head"><span className="coach-live-dot"></span><span>RAKİP PROFİLİ</span><small>{selectedBot.title}</small></div>
      <div className="coach-card-body">
        <div className={`bot-profile-avatar bot-avatar-${botStyle.species} bot-mood-${game.isCheckmate()?(game.turn()==="b"?"happy":"angry"):game.isDraw()?"surprised":game.isCheck()?"surprised":moves.length===0?"happy":game.turn()==="b"?"thinking":"smug"}`} style={{"--bot-accent":botStyle.color}} role="img" aria-label={selectedBot.name+" animasyonlu karakter profili"}>
          {botStyle.species==="pawn"?<div className="bot-pawn-face" role="img" aria-label="Piyon Ali animasyonlu piyon karakteri"><span className="bot-pawn-head"><i className="bot-pawn-eye left"></i><i className="bot-pawn-eye right"></i><i className="bot-pawn-smile"></i></span><span className="bot-pawn-neck"></span><span className="bot-pawn-body"></span></div>:<div className={"bot-face "+(botStyle.species?"bot-face-"+botStyle.species:"")}>{botStyle.species==="fox"&&<><i className="fox-ear fox-ear-left"></i><i className="fox-ear fox-ear-right"></i><i className="fox-ear-inner fox-ear-inner-left"></i><i className="fox-ear-inner fox-ear-inner-right"></i><span className="fox-muzzle"></span></>}<i className="bot-eye bot-eye-left"></i><i className="bot-eye bot-eye-right"></i><span className="bot-brow bot-brow-left"></span><span className="bot-brow bot-brow-right"></span><i className="bot-mouth"></i><span className="bot-cheek bot-cheek-left"></span><span className="bot-cheek bot-cheek-right"></span>{botStyle.species==="fox"&&<i className="fox-nose"></i>}</div>}<i className="bot-avatar-glow"></i>
        </div>
        <div className="coach-bubble"><span className="coach-bubble-tail"></span><p>{botLine}</p><small className="bot-profile-tag">{botStyle.tag}</small></div>
      </div>
      <div className="coach-chat" ref={coachChatRef} aria-live="polite">
        {coachChat.map((item,index)=><div key={index} className={`coach-chat-message ${item.role}`}><b>{item.role==="assistant"?selectedBot.name:"Sen"}</b><p>{item.content}</p></div>)}
        {coachBusy&&<div className="coach-chat-message assistant"><b>{selectedBot.name}</b><p>{selectedBot.name==="NeonFox"?"Fırsat kolluyorum...":selectedBot.name==="KnightX"?"Taktikleri hesaplıyorum...":selectedBot.name==="DarkKing"?"En güçlü karşılığı seçiyorum...":selectedBot.name==="Phantom"?"Konumu gölgelerden okuyorum...":"Sessizce düşünüyorum..."}</p></div>}
      </div>
      {coachError&&<p className="coach-error">{coachError}</p>}
      <button type="button" className="coach-analyze-button" onClick={()=>runCoachPreset("review")} disabled={coachBusy||game.isGameOver()}>{coachBusy?"Düşünüyor…":selectedBot.name+" ne düşünüyor? ♟"}</button>
      <div className="coach-tip"><span>✦</span> {selectedBot.name} kendi tarzıyla yorumluyor.</div>
    </section>;
  }

  useEffect(()=>{
    if(page!=="game"||stockfishRef.current) return;
    let worker;
    try{
      const workerUrl=new URL(`${import.meta.env.BASE_URL}stockfish/stockfish-19-lite-single.js`,window.location.href);
      worker=new Worker(workerUrl);
      stockfishRef.current=worker;
      setEngineStatus("loading");
      worker.onmessage=event=>{
        const line=String(event.data||"").trim();
        if(line==="uciok"){
          worker.postMessage("setoption name Threads value 1");
          worker.postMessage("isready");
          return;
        }
        if(line==="readyok"){
          engineReadyRef.current=true;
          setEngineStatus("ready");
          const pending=pendingEngineFenRef.current;
          if(pending){
            const purpose=pendingEnginePurposeRef.current;
            const preset=pendingCoachPresetRef.current;
            const replyId=pendingCoachReplyIdRef.current;
            pendingEngineFenRef.current=null;
            startStockfishSearch(pending,purpose!=="move",preset,replyId);
          }
          return;
        }
        if(line.startsWith("info ")&&line.includes(" score ")){
          const depth=Number(line.match(/\bdepth (\d+)/)?.[1]||0);
          const cpMatch=line.match(/\bscore cp (-?\d+)/);
          const mateMatch=line.match(/\bscore mate (-?\d+)/);
          const pvMatch=line.match(/\bpv (.+)$/);
          if(depth>=1&&(!latestEngineInfoRef.current||depth>=latestEngineInfoRef.current.depth)){
            latestEngineInfoRef.current={
              depth,
              cp:cpMatch?Number(cpMatch[1]):null,
              mate:mateMatch?Number(mateMatch[1]):null,
              pv:pvMatch?.[1]||""
            };
            const score=latestEngineInfoRef.current;
            const whiteScore=score.mate!==null
              ? (new Chess(activeEngineFenRef.current||board).turn()==="w"?1:-1)*Math.sign(score.mate||1)*1000
              : (new Chess(activeEngineFenRef.current||board).turn()==="w"?1:-1)*(score.cp||0);
            setEngineEvaluation({whiteScore,depth:score.depth,mate:score.mate});
          }
          return;
        }
        if(line.startsWith("bestmove")){
          const fen=activeEngineFenRef.current;
          const purpose=activeEnginePurposeRef.current;
          const replyId=activeCoachReplyIdRef.current;
          activeEngineFenRef.current=null;
          if(purpose==="cancel"){
            const queued=queuedEngineRequestRef.current;
            queuedEngineRequestRef.current=null;
            if(queued){
              window.setTimeout(()=>startStockfishSearch(queued.fen,queued.analysisOnly,queued.preset,queued.replyId),0);
            }else setEngineStatus("ready");
            return;
          }
          if(!fen){
            setEngineStatus("ready");
            return;
          }
          const info=latestEngineInfoRef.current;
          const quality=purpose==="coach"?classifyLastMove(fen,info):null;
          lastPositionEvalRef.current={fen,info};
          if(purpose==="coach"){
            const answer=info?presetFeedback(activeCoachPresetRef.current,fen,info,quality):quickCoachFeedback(fen,activeCoachPresetRef.current||"review");
            updateCoachReply(replyId,answer);
            if(coachFallbackTimerRef.current)window.clearTimeout(coachFallbackTimerRef.current);
            setCoachBusy(false);
            setCoachError("");
            setEngineStatus("ready");
            return;
          }
          if(purpose==="analysis"||pageRef.current!=="game"){
            const answer=info?engineFeedback(fen,info,quality):quickCoachFeedback(fen,"review");
            setCoachMessage(answer);
            if(pageRef.current==="game"){
              setCoachChat(previous=>[...previous,{role:"assistant",content:answer}].slice(-4));
            }
            setEngineStatus("ready");
            return;
          }
          let uci=line.split(/\s+/)[1];
          // Beginner-friendly play: deliberately mix in legal, non-engine moves.
          // This prevents even Stockfish Skill Level 0 from punishing every mistake.
          if(pageRef.current==="game"&&uci&&uci!=="(none)"&&uci!=="0000"){
            const randomChance={easy:0.58,medium:0.28,hard:0.08,master:0.03}[difficultyRef.current]??0.58;
            if(Math.random()<randomChance){
              try{
                const relaxedPosition=new Chess(fen);
                const legalMoves=relaxedPosition.moves({verbose:true});
                if(legalMoves.length){
                  const choice=legalMoves[Math.floor(Math.random()*legalMoves.length)];
                  uci=choice.from+choice.to+(choice.promotion||"");
                }
              }catch{}
            }
          }
          if(!uci||uci==="(none)"||uci==="0000"){
            setEngineStatus("ready");
            return;
          }
          try{
            const next=new Chess(fen);
            const move=next.move({
              from:uci.slice(0,2),
              to:uci.slice(2,4),
              promotion:uci[4]||"q"
            });
            if(move){
              animatePieceMove(move);
              const engineMoves=[...movesRef.current,move.san];
              setBoard(next.fen());
              setMoves(engineMoves);
              setEngineStatus("ready");
            }else{
              setEngineStatus("error");
              setError("Stockfish geçerli bir hamle döndürmedi.");
            }
          }catch{
            setEngineStatus("error");
            setError("Stockfish hamlesi uygulanamadı.");
          }
        }
      };
      worker.onerror=()=>{
        engineReadyRef.current=false;
        setEngineStatus("error");
        setCoachBusy(false);
        setError("Stockfish yüklenemedi. Sayfayı yenileyip tekrar dene.");
      };
      worker.postMessage("uci");
    }catch(error){
      setEngineStatus("error");
      setCoachBusy(false);
      setError("Stockfish başlatılamadı: "+error.message);
    }
    return ()=>{
      if(worker) worker.terminate();
      if(stockfishRef.current===worker) stockfishRef.current=null;
      engineReadyRef.current=false;
      pendingEngineFenRef.current=null;
      activeEngineFenRef.current=null;
      latestEngineInfoRef.current=null;
      lastPositionEvalRef.current=null;
      latestEngineInfoRef.current=null;
    };
  },[page]);
  useEffect(()=>{
    setCoachTalking(true);
    const timer=window.setTimeout(()=>setCoachTalking(false),1900);
    return ()=>window.clearTimeout(timer);
  },[coachMessage]);
  useEffect(()=>{
    const code=new URLSearchParams(window.location.search).get("room");
    if(!code) return;
    const cleanCode=code.trim().toUpperCase();
    if(!cleanCode) return;
    setPendingInvite(cleanCode);
    setRoomCode(cleanCode);
    if(!localStorage.getItem(TOKEN_KEY)){
      setPage("auth");
      setNotice("Sana bir satranç odası daveti geldi. Katılmak için giriş yap veya hesap oluştur.");
    }
  },[]);
  useEffect(()=>{
    if (!token) { setUser(null); return; }
    fetch(API+"/api/me",{headers:{Authorization:"Bearer "+token}}).then(async response=>{
      const data=await response.json();
      if(response.ok&&data.user){setUser(data.user);return;}
      if(data.banned||response.status===403){
        const message=data.error||"Yasaklandın. Bu hesaba erişim kapatıldı.";
        logout();
        setError(message);
        return;
      }
      logout();
    }).catch(()=>setError("Sunucuya bağlanılamadı."));
  },[token]);
  useEffect(()=>{
    fetch(API+"/api/site-info").then(response=>response.json()).then(data=>setSiteInfo(data)).catch(()=>{});
  },[]);
  useEffect(()=>{
    if(page!=="tournaments")return;
    fetch(API+"/api/tournaments").then(response=>response.json()).then(data=>setPublicTournaments(data.tournaments||[])).catch(()=>setError("Turnuvalar yüklenemedi."));
  },[page]);
  useEffect(()=>{
    let visitorId=localStorage.getItem("ftbchess_visitor_id");
    if(!visitorId){
      visitorId=window.crypto?.randomUUID?.()||("v_"+Math.random().toString(36).slice(2)+Date.now().toString(36));
      localStorage.setItem("ftbchess_visitor_id",visitorId);
    }
    fetch(API+"/api/visit",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({visitorId,path:page})}).catch(()=>{});
  },[page]);
  useEffect(()=>{if(page==="admin"&&adminToken)loadAdminUsers();},[page,adminToken]);
  useEffect(()=>{
    if(page!=="admin"||!adminToken||adminTab==="settings")return;
    const refresh=setInterval(()=>loadAdminUsers(),15000);
    return ()=>clearInterval(refresh);
  },[page,adminToken,adminTab]);
  useEffect(()=>{
    if(!token) return;
    loadGameInvites();
    const refresh=setInterval(loadGameInvites,12000);
    return ()=>clearInterval(refresh);
  },[token]);
  useEffect(()=>{
    if(page!=="online"||!token) return;
    loadPublicRooms();
    const refreshId=setInterval(()=>loadPublicRooms(true),8000);
    return ()=>clearInterval(refreshId);
  },[page,token]);
  useEffect(()=>{
    if (!token) {
      socketRef.current?.disconnect();
      socketRef.current=null;
      setSocket(null);
      setSocketStatus("offline");
      return;
    }
    const s=io(API,{auth:{token},reconnection:true,reconnectionAttempts:Infinity,timeout:10000});
    socketRef.current=s;
    setSocket(s);
    setSocketStatus("connecting");
    s.on("connect",()=>{
      setSocketStatus("connected");
      const code=currentRoomCode.current;
      if(code) s.emit("room:join",{code},(response)=>{
        if(response?.ok){roomRef.current=response.room;setRoom(response.room);}
        else if(response?.error) setError(response.error);
      });
    });
    s.on("disconnect",()=>setSocketStatus("disconnected"));
    s.on("connect_error",err=>{
      setSocketStatus("error");
      if(err?.message==="BANNED"){
        logout();
        setError("Yasaklandın. Bu hesaba erişim kapatıldı.");
      }else setError("Oda sohbeti sunucuya bağlanamadı: "+(err?.message||"Bağlantı hatası"));
    });
    s.on("account:banned",payload=>{
      const message=payload?.message||"Yasaklandın. Bu hesaba erişim kapatıldı.";
      logout();
      setError(message);
    });
    s.on("room:draw-offer",payload=>{
      if(payload?.from===user?.id)return;
      if(window.confirm((payload?.fromUsername||"Rakibin")+" beraberlik teklif ediyor. Kabul ediyor musun?")){
        s.emit("game:draw-response",{code:payload.code,accept:true});
      }else{
        s.emit("game:draw-response",{code:payload.code,accept:false});
      }
    });
    s.on("room:draw-response",payload=>{
      if(payload?.message)setNotice(payload.message);
    });
    s.on("room:update",r=>{
      const previousRoom=roomRef.current;
      r={...r,host:r.host||previousRoom?.host||null,guest:r.guest||null};
      if(r.lastMoveFrom&&r.lastMoveTo&&r.lastMovePiece&&r.lastMoveColor){
        const move={from:r.lastMoveFrom,to:r.lastMoveTo,piece:r.lastMovePiece,color:r.lastMoveColor,promotion:r.lastMovePromotion||undefined,san:r.lastMove||""};
        animatePieceMove(move);
      }
      const roomPositionChanged=!!(previousRoom?.fen&&r.fen&&previousRoom.fen!==r.fen);
      if(roomPositionChanged){
        setRoomPlanArrows([]);
        roomPlanDragRef.current=null;
      }
      roomRef.current=r;
      const roomMoves=r.moves||[];
      setRoom(r);setBoard(r.fen);setMoves(roomMoves);setSelected(null);
      if(r.status==="finished")fetch(API+"/api/me",{headers:{Authorization:"Bearer "+token}}).then(response=>response.json()).then(data=>{if(data.user)setUser(data.user);}).catch(()=>{});
    });
    s.on("friend-invite:new",invite=>{
      setIncomingGameInvites(items=>items.some(item=>item.id===invite.id)?items:[invite,...items]);
      if(pageRef.current!=="home") setNotice(invite.fromUsername+" sana "+invite.timeControlMinutes+" dakikalık maç daveti gönderdi. Ana ekranda bekliyor.");
    });
    s.on("friend-invite:accepted",invite=>{
      setAcceptedGameInvites(items=>items.some(item=>item.id===invite.id)?items:[invite,...items]);
      if(pageRef.current!=="home") setNotice(invite.fromUsername+" maç davetini kabul etti. Ana ekranda odaya katılabilirsin.");
    });
        s.on("room:error",setError);
    s.on("game:error",setError);
    s.on("room:chat",m=>setChatMessages(v=>[...v,m].slice(-100)));
    s.on("admin:announcement",payload=>setNotice("YÖNETİCİ DUYURUSU: "+(payload?.message||"")));
    s.on("maintenance",payload=>{setNotice(payload?.message||"ftbChess bakım moduna alındı.");setPage("home");});
    return ()=>{
      s.disconnect();
      if(socketRef.current===s) socketRef.current=null;
    };
  },[token]);
  function logout(){if(token)fetch(API+"/api/logout",{method:"POST",headers:{Authorization:"Bearer "+token}}).catch(()=>{});currentRoomCode.current=null;localStorage.removeItem(TOKEN_KEY);setToken("");setUser(null);setPage("home");roomRef.current=null;setRoom(null);setChatMessages([]);}

  async function deleteAccount(){
    if(!window.confirm("Hesabın kalıcı olarak silinecek. Profilin, Coin bakiyen ve maç kayıtların kaldırılacak. Bu işlem geri alınamaz. Devam etmek istiyor musun?"))return;
    const password=window.prompt("Hesabını doğrulamak için mevcut şifreni gir:");
    if(password===null)return;
    if(!password)return setError("Hesap silmek için şifreni girmelisin.");
    try{
      const response=await fetch(API+"/api/account",{method:"DELETE",headers:{"Content-Type":"application/json",Authorization:"Bearer "+token},body:JSON.stringify({password})});
      const data=await response.json();
      if(!response.ok)throw new Error(data.error||"Hesap silinemedi.");
      currentRoomCode.current=null;roomRef.current=null;localStorage.removeItem(TOKEN_KEY);setToken("");setUser(null);setRoom(null);setChatMessages([]);setPage("home");setNotice("Hesabın kalıcı olarak silindi.");
    }catch(error){setError(error.message||"Hesap silinemedi.");}
  }

  const socialHeaders=()=>({Authorization:"Bearer "+token,"Content-Type":"application/json"});
  async function loadNews(markRead=false){
    if(!token){setPage("auth");return;}
    try{const response=await fetch(API+"/api/news",{headers:{Authorization:"Bearer "+token}});const data=await response.json();if(!response.ok)throw new Error(data.error||"Haberler yüklenemedi.");const items=data.news||[];setNewsItems(items);const seen=localStorage.getItem("ftbchess_news_seen_"+(user?.id||"guest"));setUnreadNews(!!items.length&&items[0].id!==seen);if(markRead&&items[0]){localStorage.setItem("ftbchess_news_seen_"+user.id,items[0].id);setUnreadNews(false);}setPage("news");}catch(err){setError(err.message);}
  }
  async function loadCommunity(){
    if(!token){setPage("auth");return;}
    try{const response=await fetch(API+"/api/community",{headers:{Authorization:"Bearer "+token}});const data=await response.json();if(!response.ok)throw new Error(data.error||"Topluluk yüklenemedi.");setCommunityPosts(data.posts||[]);setPage("community");}catch(err){setError(err.message);}
  }
  async function addSocialComment(kind,item){
    const key=kind+":"+item.id,body=String(socialCommentDrafts[key]||"").trim();
    if(!body)return;
    try{const response=await fetch(API+"/api/social/"+kind+"/"+item.id+"/comments",{method:"POST",headers:socialHeaders(),body:JSON.stringify({text:body})});const data=await response.json();if(!response.ok)throw new Error(data.error||"Yorum gönderilemedi.");const update=list=>list.map(entry=>entry.id===item.id?data.item:entry);if(kind==="news")setNewsItems(update);else setCommunityPosts(update);setSocialCommentDrafts(v=>({...v,[key]:""}));}catch(err){setError(err.message);}
  }
  async function toggleSocialReaction(kind,item,emoji){
    try{const response=await fetch(API+"/api/social/"+kind+"/"+item.id+"/reaction",{method:"POST",headers:socialHeaders(),body:JSON.stringify({emoji})});const data=await response.json();if(!response.ok)throw new Error(data.error||"Tepki kaydedilemedi.");const update=list=>list.map(entry=>entry.id===item.id?data.item:entry);if(kind==="news")setNewsItems(update);else setCommunityPosts(update);}catch(err){setError(err.message);}
  }
  function renderSocialInteractions(item,kind){
    const reactions=item.reactions||{},comments=item.comments||[];
    return <div className="social-interactions">
      <div className="social-reactions">{socialReactionOptions.map(emoji=>{const count=Object.values(reactions).filter(value=>value===emoji).length;return <button type="button" key={emoji} className={reactions[user?.id]===emoji?"reacted":""} onClick={()=>toggleSocialReaction(kind,item,emoji)}>{emoji}{count>0&&<span>{count}</span>}</button>})}</div>
      <div className="social-comments"><b>💬 Yorumlar ({comments.length})</b>
        {comments.map(comment=><div className="social-comment" key={comment.id}><b>{comment.username}</b><span>{comment.text}</span><small>{new Date(comment.createdAt).toLocaleString("tr-TR")}</small></div>)}
        <form className="social-comment-form" onSubmit={e=>{e.preventDefault();addSocialComment(kind,item);}}><input maxLength="500" value={socialCommentDrafts[kind+":"+item.id]||""} onChange={e=>setSocialCommentDrafts(v=>({...v,[kind+":"+item.id]:e.target.value}))} placeholder="Yorum yaz..."/><button className="primary" disabled={!(socialCommentDrafts[kind+":"+item.id]||"").trim()}>Gönder</button></form>
      </div>
    </div>;
  }
  async function readImageFile(file){
    if(!file)return "";
    if(!/^image\/(png|jpeg|webp|gif)$/.test(file.type)||file.size>5*1024*1024)throw new Error("PNG, JPG, WEBP veya GIF biçiminde en fazla 5 MB fotoğraf seç.");
    return await new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(String(reader.result));reader.onerror=()=>reject(new Error("Fotoğraf okunamadı."));reader.readAsDataURL(file);});
  }
  async function submitCommunityPost(e){
    e.preventDefault();
    try{const response=await fetch(API+"/api/community",{method:"POST",headers:socialHeaders(),body:JSON.stringify({text:communityText,image:communityImage,overlayText:communityOverlay,sticker:communitySticker})});const data=await response.json();if(!response.ok)throw new Error(data.error||"Gönderi paylaşılamadı.");setCommunityText("");setCommunityImage("");setCommunityOverlay("");setCommunitySticker("");await loadCommunity();}catch(err){setError(err.message);}
  }
  async function deleteCommunityPost(post){
    if(post.userId!==user?.id||!window.confirm("Bu gönderi silinsin mi?"))return;
    try{const response=await fetch(API+"/api/community/"+post.id,{method:"DELETE",headers:socialHeaders()});const data=await response.json();if(!response.ok)throw new Error(data.error||"Gönderi silinemedi.");setCommunityPosts(items=>items.filter(item=>item.id!==post.id));}catch(err){setError(err.message);}
  }
  async function publishNews(e){
    e.preventDefault();setAdminLoading(true);
    try{const response=await fetch(API+"/api/admin/news",{method:"POST",headers:{"Content-Type":"application/json",Authorization:"Bearer "+adminToken},body:JSON.stringify(newsDraft)});const data=await response.json();if(!response.ok)throw new Error(data.error||"Haber yayınlanamadı.");setNewsDraft({title:"",body:"",image:""});setNewsItems(items=>[data.news,...items]);setAdminMessage("Haber yayınlandı.");}
    catch(err){setAdminMessage(err.message);}finally{setAdminLoading(false);}
  }
  async function deleteNewsItem(item){
    try{const response=await fetch(API+"/api/admin/news/"+item.id,{method:"DELETE",headers:{Authorization:"Bearer "+adminToken}});const data=await response.json();if(!response.ok)throw new Error(data.error||"Haber silinemedi.");setNewsItems(items=>items.filter(news=>news.id!==item.id));}catch(err){setAdminMessage(err.message);}
  }
  useEffect(()=>{if(!token||!user?.id)return;fetch(API+"/api/news",{headers:{Authorization:"Bearer "+token}}).then(r=>r.ok?r.json():null).then(data=>{if(!data)return;const items=data.news||[];setNewsItems(items);const seen=localStorage.getItem("ftbchess_news_seen_"+user.id);setUnreadNews(!!items.length&&items[0].id!==seen);}).catch(()=>{});},[token,user?.id]);
  useEffect(()=>{if(page!=="admin"||adminTab!=="news"||!adminToken)return;fetch(API+"/api/admin/news",{headers:{Authorization:"Bearer "+adminToken}}).then(r=>r.ok?r.json():null).then(data=>{if(data)setNewsItems(data.news||[]);}).catch(()=>{});},[page,adminTab,adminToken]);
  async function refreshMe(){
    if(!token)return;
    try{const response=await fetch(API+"/api/me",{headers:{Authorization:"Bearer "+token}});const data=await response.json();if(response.ok)setUser(data.user);}catch{}
  }
  function renderPlayerAvatar(player,fallback="♟",sizeClass=""){
    const avatarId=player?.equipped?.avatar,frameId=player?.equipped?.frame;
    return <div className={"avatar avatar-shell "+sizeClass+" "+(avatarId||"")+" "+(frameId||"")}>{player?.avatar?<img src={player.avatar} alt={player.username+" profil fotoğrafı"}/>:renderAvatarGraphic(avatarId,fallback)}{renderAvatarFrame(frameId)}</div>;
  }
  function renderRoomPlayer(player,side,fallback="♟"){
    const activeMembership=player?.membership&&["pro","premium"].includes(player.membership.tier)&&Date.parse(player.membership.expiresAt)>Date.now();
    const membershipLabel=activeMembership?(player.membership.tier==="premium"?"ftb PREMIUM":"ftb PRO"):"";
    const avatarLabel=avatarProductNames[player?.equipped?.avatar]||"Varsayılan avatar";
    const frameLabels={"frame-gold":"Altın çerçeve","frame-diamond":"Elmas çerçeve","frame-flame":"Alev çerçeve","frame-ice":"Buz çerçeve"};
    const frameLabel=frameLabels[player?.equipped?.frame]||"Standart çerçeve";
    return <div className="player-row match-player-row">
      {renderPlayerAvatar(player,fallback,"match-avatar")}
      <div className="match-player-copy">
        <div className="match-player-name"><b>{player?.username||"Rakip bekleniyor..."}</b>{membershipLabel&&<span className={"match-membership-badge "+(player.membership.tier==="premium"?"premium":"pro")}>{membershipLabel}</span>}</div>
        <small>{side}{player?.rating? " · "+player.rating+" ELO":""}</small>
        <div className="match-player-cosmetics"><span>{avatarLabel}</span><span>{frameLabel}</span></div>
      </div>
      {player&&<span className="online-dot"/>}
    </div>;
  }
  async function loadDailyReward(){
    if(!token)return;
    try{const response=await fetch(API+"/api/daily-reward",{headers:{Authorization:"Bearer "+token}});const data=await response.json();if(response.ok)setDailyReward(data);}catch{}
  }
  async function claimDailyReward(){
    if(dailyRewardLoading||!dailyReward.canClaim)return;
    setDailyRewardLoading(true);
    try{const response=await fetch(API+"/api/daily-reward/claim",{method:"POST",headers:{"Content-Type":"application/json",Authorization:"Bearer "+token},body:JSON.stringify({})});const data=await response.json();if(!response.ok)throw new Error(data.error||"Günlük ödül alınamadı.");setDailyReward(current=>({...current,canClaim:false,streak:data.streak,nextDay:data.streak%7+1,reward:0,nextClaimAt:data.nextClaimAt}));setMarketData(current=>({...current,coins:data.coins}));setUser(current=>current?({...current,coins:data.coins}):current);setNotice("Günlük ödülün: +"+data.reward+" Coin!");await loadDailyReward();}
    catch(error){setError(error.message);}
    finally{setDailyRewardLoading(false);}
  }
  async function loadMarket(){
    if(!token){setError("Market için önce giriş yapmalısın.");setPage("auth");return;}
    try{const response=await fetch(API+"/api/market",{headers:{Authorization:"Bearer "+token}});const data=await response.json();if(!response.ok)throw new Error(data.error||"Market yüklenemedi.");setMarketData(data);setUser(current=>current?({...current,coins:data.coins,inventory:data.inventory,equipped:data.equipped,membership:data.membership}):current);setPage("market");await loadDailyReward();}
    catch(error){setError(error.message);}
  }
  async function buyMarketProduct(product){
    if(marketBuying)return;
    setMarketBuying(true);
    try{const response=await fetch(API+"/api/market/purchase",{method:"POST",headers:{"Content-Type":"application/json",Authorization:"Bearer "+token},body:JSON.stringify({productId:product.id})});const data=await response.json();if(!response.ok)throw new Error(data.error||"Satın alma başarısız.");setNotice(product.name+" satın alındı.");await loadMarket();await refreshMe();}
    catch(error){setError(error.message);}
    finally{setMarketBuying(false);}
  }
  async function equipMarketProduct(product,side){
    const slot=({avatar:"avatar",frame:"frame",board:"board",pieces:"pieces",effect:"effect"})[product.category];
    try{const response=await fetch(API+"/api/profile/equip",{method:"POST",headers:{"Content-Type":"application/json",Authorization:"Bearer "+token},body:JSON.stringify({slot,productId:product.id,...(product.category==="pieces"?{side}: {})})});const data=await response.json();if(!response.ok)throw new Error(data.error||"Ürün kuşanılmadı.");setMarketData(current=>({...current,equipped:data.equipped}));await refreshMe();setNotice(product.category==="pieces"?(side==="both"?"Set iki tarafa uygulandı.":side==="white"?"Set beyaz taşlara uygulandı.":"Set siyah taşlara uygulandı."):product.name+" profilinde etkinleştirildi.");}
    catch(error){setError(error.message);}
  }
  async function prepareProfileAvatar(file){
    const isGif=file.type==="image/gif"||/\.gif$/i.test(file.name||"");
    if(isGif){
      if(user?.membership?.tier!=="premium")throw new Error("GIF profil fotoğrafı ftb Premium üyeliğine özeldir.");
      if(file.size>1024*1024)throw new Error("Animasyonlu GIF en fazla 1 MB olabilir.");
      const gifBlob=new Blob([file],{type:"image/gif"});
      return await new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(reader.result);reader.onerror=()=>reject(new Error("GIF dosyası okunamadı."));reader.readAsDataURL(gifBlob);});
    }
    if(file.size>12*1024*1024)throw new Error("Fotoğrafın boyutu 12 MB sınırını geçiyor.");
    let bitmap=null,objectUrl=null,image=null;
    try{
      if(typeof createImageBitmap==="function"){
        try{bitmap=await createImageBitmap(file);}catch{bitmap=null;}
      }
      if(!bitmap){
        objectUrl=URL.createObjectURL(file);
        image=await new Promise((resolve,reject)=>{const img=new Image();img.onload=()=>resolve(img);img.onerror=()=>reject(new Error("Bu fotoğraf biçimi tarayıcıda açılamadı. JPG veya PNG olarak kaydet."));img.src=objectUrl;});
      }
      const source=bitmap||image,sourceWidth=source.width,sourceHeight=source.height;
      if(!sourceWidth||!sourceHeight)throw new Error("Fotoğraf okunamadı.");
      let scale=Math.min(1,800/Math.max(sourceWidth,sourceHeight)),blob=null;
      for(let attempt=0;attempt<7;attempt++){
        const canvas=document.createElement("canvas");
        canvas.width=Math.max(1,Math.round(sourceWidth*scale));canvas.height=Math.max(1,Math.round(sourceHeight*scale));
        const context=canvas.getContext("2d");
        if(!context)throw new Error("Fotoğraf dönüştürülemedi.");
        context.drawImage(source,0,0,canvas.width,canvas.height);
        blob=await new Promise(resolve=>canvas.toBlob(resolve,"image/webp",0.84));
        if(!blob)blob=await new Promise(resolve=>canvas.toBlob(resolve,"image/jpeg",0.82));
        if(blob&&blob.size<=900*1024)break;
        scale*=0.78;
      }
      if(!blob||blob.size>1024*1024)throw new Error("Fotoğraf küçültülemedi. Daha küçük bir görsel dene.");
      return await new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(reader.result);reader.onerror=()=>reject(new Error("Fotoğraf okunamadı."));reader.readAsDataURL(blob);});
    }finally{
      if(bitmap?.close)bitmap.close();
      if(objectUrl)URL.revokeObjectURL(objectUrl);
    }
  }
  async function uploadProfilePhoto(event){
    const file=event.target.files?.[0];event.target.value="";
    if(!file)return;
    if(!file.type.startsWith("image/")&&!/\.(png|jpe?g|webp|gif|heic|heif)$/i.test(file.name||"")){setError("Bir fotoğraf veya GIF dosyası seç.");return;}
    try{
      const dataUrl=await prepareProfileAvatar(file);
      const response=await fetch(API+"/api/profile/avatar",{method:"POST",headers:{"Content-Type":"application/json",Authorization:"Bearer "+token},body:JSON.stringify({data:dataUrl})});
      const data=await response.json();if(!response.ok)throw new Error(data.error||"Fotoğraf yüklenemedi.");
      setUser(current=>({...current,avatar:data.avatar}));
      setRoom(current=>current?({...current,host:current.host?.id===user?.id?{...current.host,avatar:data.avatar}:current.host,guest:current.guest?.id===user?.id?{...current.guest,avatar:data.avatar}:current.guest}):current);
      setNotice(file.type==="image/gif"||/\.gif$/i.test(file.name||"")?"Animasyonlu GIF profil fotoğrafın yüklendi.":"Profil fotoğrafın yüklendi ve otomatik boyutlandırıldı.");
    }catch(error){setError(error.message||"Fotoğraf yüklenemedi.");}
  }
  async function loadAdminEconomy(){
    if(!adminToken)return;
    try{const response=await fetch(API+"/api/admin/economy",{headers:{Authorization:"Bearer "+adminToken}});const data=await response.json();if(!response.ok)throw new Error(data.error||"Ekonomi verileri yüklenemedi.");setAdminEconomy(data);}
    catch(error){setAdminMessage(error.message);}
  }
  async function saveAdminEconomy(){
    try{const response=await fetch(API+"/api/admin/economy",{method:"PATCH",headers:{"Content-Type":"application/json",Authorization:"Bearer "+adminToken},body:JSON.stringify(adminEconomy.settings)});const data=await response.json();if(!response.ok)throw new Error(data.error||"Ödüller kaydedilemedi.");setAdminEconomy(current=>({...current,settings:data.settings}));setAdminMessage("Coin ve turnuva ödülleri kaydedildi.");}
    catch(error){setAdminMessage(error.message);}
  }
  async function adminGrantCoins(event){
    event.preventDefault();
    try{const response=await fetch(API+"/api/admin/economy/grant",{method:"POST",headers:{"Content-Type":"application/json",Authorization:"Bearer "+adminToken},body:JSON.stringify(economyGrant)});const data=await response.json();if(!response.ok)throw new Error(data.error||"Coin bakiyesi güncellenemedi.");setAdminMessage("Oyuncu bakiyesi güncellendi: "+data.coins+" Coin.");await loadAdminEconomy();}
    catch(error){setAdminMessage(error.message);}
  }
  async function adminSaveMarketProduct(product){
    const price=window.prompt(product.name+" için yeni Coin fiyatı:",String(product.price));
    if(price===null)return;
    try{const response=await fetch(API+"/api/admin/market/"+encodeURIComponent(product.id),{method:"PUT",headers:{"Content-Type":"application/json",Authorization:"Bearer "+adminToken},body:JSON.stringify({price:Number(price)})});const data=await response.json();if(!response.ok)throw new Error(data.error||"Ürün güncellenemedi.");await loadAdminEconomy();setAdminMessage(product.name+" fiyatı güncellendi.");}
    catch(error){setAdminMessage(error.message);}
  }
  async function adminAwardTournament(tournament){
    if(tournament.prizesDistributed){setAdminMessage("Bu turnuvanın ödülleri zaten dağıtılmış.");return;}
    if((tournament.players||[]).length<3){setAdminMessage("Ödül dağıtımı için en az üç kayıtlı oyuncu gerekli.");return;}
    if(!window.confirm(tournament.name+" turnuvasının kaydedilmiş maç sonuçlarına göre ilk beş oyuncusuna Coin dağıtılsın mı?"))return;
    try{const response=await fetch(API+"/api/admin/tournaments/"+encodeURIComponent(tournament.id)+"/award",{method:"POST",headers:{"Content-Type":"application/json",Authorization:"Bearer "+adminToken},body:JSON.stringify({automatic:true})});const data=await response.json();if(!response.ok)throw new Error(data.error||"Turnuva ödülleri dağıtılamadı.");setAdminMessage("Ödüller dağıtıldı: "+(data.winners||[]).map(player=>player.place+". "+player.username).join(", "));await loadAdminUsers();await loadAdminEconomy();}
    catch(error){setAdminMessage(error.message);}
  }
  async function adminToggleMarketProduct(product){
    try{const response=await fetch(API+"/api/admin/market/"+encodeURIComponent(product.id),{method:"PUT",headers:{"Content-Type":"application/json",Authorization:"Bearer "+adminToken},body:JSON.stringify({active:product.active===false})});const data=await response.json();if(!response.ok)throw new Error(data.error||"Ürün durumu değiştirilemedi.");await loadAdminEconomy();}
    catch(error){setAdminMessage(error.message);}
  }
  async function adminCreateMarketProduct(event){
    event.preventDefault();
    try{const response=await fetch(API+"/api/admin/market",{method:"POST",headers:{"Content-Type":"application/json",Authorization:"Bearer "+adminToken},body:JSON.stringify(newMarketProduct)});const data=await response.json();if(!response.ok)throw new Error(data.error||"Ürün eklenemedi.");setNewMarketProduct({name:"",category:"avatar",description:"",price:1000,icon:"♟"});await loadAdminEconomy();setAdminMessage("Yeni market ürünü eklendi.");}
    catch(error){setAdminMessage(error.message);}
  }
  async function submitBugReport(e){
    e.preventDefault();
    if(!token){setBugReportOpen(false);setNotice("Hata bildirmek için önce hesabına giriş yap.");setAuthMode("login");setPage("auth");return;}
    if(bugReportMessage.trim().length<10){setBugReportError("Lütfen sorunu en az 10 karakterle açıkla.");return;}
    setBugReportSending(true);setBugReportError("");
    try{
      const pageNames={home:"Ana sayfa",online:"Online oyun",room:"Oyun odası",history:"Maç geçmişi",game:"Bilgisayara karşı",local:"Çevrimdışı 1v1",profile:"Profil",market:"Market",friends:"Arkadaşlar",leaderboard:"Sıralama",practice:"Pratik alanı",training:"Taş alıştırması",puzzle:"Günün bulmacası",community:"Topluluk",news:"Haberler",tournaments:"Turnuvalar"};
      const response=await fetch(API+"/api/bug-reports",{
        method:"POST",
        headers:{"Content-Type":"application/json",Authorization:"Bearer "+token},
        body:JSON.stringify({
          category:bugReportCategory,
          title:bugReportTitle.trim(),
          message:bugReportMessage.trim(),
          page:pageNames[page]||page,
          urlPath:window.location.pathname,
          device:String(navigator.userAgent||"").slice(0,240)
        })
      });
      const data=await response.json();
      if(!response.ok)throw new Error(data.error||"Bildirim gönderilemedi.");
      setBugReportOpen(false);
      setBugReportCategory("bug");setBugReportTitle("");setBugReportMessage("");setBugReportError("");
      setNotice("Hata bildirimin yönetici paneline gönderildi. Teşekkür ederiz!");
    }catch(error){setBugReportError(error.message||"Bildirim gönderilemedi.");}
    finally{setBugReportSending(false);}
  }
  async function loadAdminBugReports(){
    if(!adminToken)return;
    try{
      const response=await fetch(API+"/api/admin/bug-reports?limit=300",{headers:{Authorization:"Bearer "+adminToken}});
      const data=await response.json();
      if(!response.ok)throw new Error(data.error||"Hata bildirimleri yüklenemedi.");
      setAdminBugReports(data.reports||[]);
    }catch(error){setAdminMessage(error.message||"Hata bildirimleri yüklenemedi.");}
  }
  async function updateAdminBugReport(report,status){
    if(!adminToken||!report?.id)return;
    setAdminBugReportBusy(report.id);
    try{
      const response=await fetch(API+"/api/admin/bug-reports/"+encodeURIComponent(report.id),{
        method:"PATCH",
        headers:{"Content-Type":"application/json",Authorization:"Bearer "+adminToken},
        body:JSON.stringify({status})
      });
      const data=await response.json();
      if(!response.ok)throw new Error(data.error||"Bildirim durumu güncellenemedi.");
      setAdminBugReports(items=>items.map(item=>item.id===report.id?data.report:item));
    }catch(error){setAdminMessage(error.message||"Bildirim güncellenemedi.");}
    finally{setAdminBugReportBusy("");}
  }
  async function adminLogin(e){
    e.preventDefault();
    setAdminLoading(true);
    setAdminMessage("");
    try{
      const response=await fetch(API+"/api/admin/login",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({password:adminPassword})});
      const data=await response.json();
      if(!response.ok)throw new Error(data.error||"Yönetici girişi başarısız.");
      sessionStorage.setItem("ftbchess_admin_token",data.token);
      setAdminToken(data.token);
      setAdminPassword("");
      setPage("admin");
    }catch(error){setAdminMessage(error.message);}
    finally{setAdminLoading(false);}
  }
  async function loadAdminActivity(){
    if(!adminToken)return;
    try{const response=await fetch(API+"/api/admin/activity?limit=200",{headers:{Authorization:"Bearer "+adminToken}});const data=await response.json();if(!response.ok)throw new Error(data.error||"Hesap hareketleri yüklenemedi.");setAdminActivity(data.activity||[]);setAdminActivityUsers(data.users||[]);setAdminActivityOnlineCount(data.onlineCount||0);}catch(error){setAdminMessage(error.message);}
  }
  useEffect(()=>{
    if(page!=="admin"||!adminToken)return;
    loadAdminActivity();
    const timer=window.setInterval(loadAdminActivity,15000);
    return ()=>window.clearInterval(timer);
  },[page,adminToken]);

  useEffect(()=>{if(page==="admin"&&adminToken&&(adminTab==="economy"||adminTab==="tournaments"))loadAdminEconomy();},[page,adminToken,adminTab]);
  async function loadAdminUsers(){
    if(!adminToken)return;
    setAdminLoading(true);
    setAdminMessage("");
    try{
      const headers={Authorization:"Bearer "+adminToken};
      const [usersResponse,overviewResponse,matchesResponse,tournamentsResponse,logsResponse,securityResponse]=await Promise.all([
        fetch(API+"/api/admin/users",{headers}),
        fetch(API+"/api/admin/overview",{headers}),
        fetch(API+"/api/admin/matches?limit=100",{headers}),
        fetch(API+"/api/admin/tournaments",{headers}),
        fetch(API+"/api/admin/logs?limit=150",{headers}),
        fetch(API+"/api/admin/security",{headers})
      ]);
      const [usersData,overviewData,matchesData,tournamentsData,logsData,securityData]=await Promise.all([
        usersResponse.json(),overviewResponse.json(),matchesResponse.json(),tournamentsResponse.json(),logsResponse.json(),securityResponse.json()
      ]);
      if(!usersResponse.ok)throw new Error(usersData.error||"Oyuncular yüklenemedi.");
      if(!overviewResponse.ok)throw new Error(overviewData.error||"İstatistikler yüklenemedi.");
      if(!matchesResponse.ok)throw new Error(matchesData.error||"Maçlar yüklenemedi.");
      if(!tournamentsResponse.ok)throw new Error(tournamentsData.error||"Turnuvalar yüklenemedi.");
      if(!logsResponse.ok)throw new Error(logsData.error||"Yönetici kayıtları yüklenemedi.");
      if(!securityResponse.ok)throw new Error(securityData.error||"Güvenlik bilgileri yüklenemedi.");
      setAdminSecurity(securityData);
      setAdminUsers(usersData.users||[]);
      setAdminOverview(overviewData);
      setAdminMatches(matchesData.matches||[]);
      setAdminTournaments(tournamentsData.tournaments||[]);
      setAdminLogs(logsData.logs||[]);
      const reportsResponse=await fetch(API+"/api/admin/bug-reports?limit=300",{headers});
      const reportsData=await reportsResponse.json();
      if(!reportsResponse.ok)throw new Error(reportsData.error||"Hata bildirimleri yüklenemedi.");
      setAdminBugReports(reportsData.reports||[]);
      setAdminSettings(overviewData.settings||{maintenanceMode:false,registrationOpen:true,announcementEnabled:false,announcement:"",startingRating:200,onlineGamesEnabled:true,publicRoomsEnabled:true,friendsEnabled:true,invitesEnabled:true,chatEnabled:true,leaderboardEnabled:true,practiceEnabled:true,aiEnabled:true,profileEnabled:true,showOnlinePlayers:true,maxPublicRooms:100,welcomeMessage:""});
      setSiteInfo({...overviewData.settings});
    }catch(error){
      setAdminMessage(error.message);
      if(/oturum|yetki|401|403/i.test(String(error.message||""))){
        sessionStorage.removeItem("ftbchess_admin_token");
        setAdminToken("");
        setPage("admin-login");
      }
    }finally{setAdminLoading(false);}
  }
  async function adminDeleteUser(player){
    if(!adminToken||!window.confirm(player.username+" hesabı ve bu oyuncunun maç geçmişi silinsin mi? Bu işlem geri alınamaz."))return;
    setAdminLoading(true);setAdminMessage("");
    try{
      const response=await fetch(API+"/api/admin/users/"+encodeURIComponent(player.id),{method:"DELETE",headers:{Authorization:"Bearer "+adminToken}});
      const data=await response.json();if(!response.ok)throw new Error(data.error||"Hesap silinemedi.");
      setAdminUsers(users=>users.filter(item=>item.id!==player.id));
      setAdminMessage(player.username+" hesabı silindi.");
      await loadAdminUsers();
    }catch(error){setAdminMessage(error.message);}
    finally{setAdminLoading(false);}
  }
  async function adminResetStats(player){
    if(!adminToken||!window.confirm(player.username+" oyuncusunun galibiyet, mağlubiyet ve beraberlik kayıtları sıfırlansın mı?"))return;
    setAdminLoading(true);setAdminMessage("");
    try{
      const response=await fetch(API+"/api/admin/users/"+encodeURIComponent(player.id)+"/stats",{method:"PATCH",headers:{Authorization:"Bearer "+adminToken}});
      const data=await response.json();if(!response.ok)throw new Error(data.error||"İstatistikler sıfırlanamadı.");
      setAdminUsers(users=>users.map(item=>item.id===player.id?data.user:item));
      setAdminMessage(player.username+" istatistikleri sıfırlandı.");
    }catch(error){setAdminMessage(error.message);}
    finally{setAdminLoading(false);}
  }
  async function adminSaveSettings(){
    if(!adminToken)return;
    setAdminLoading(true);setAdminMessage("");
    try{
      const response=await fetch(API+"/api/admin/settings",{method:"PATCH",headers:{Authorization:"Bearer "+adminToken,"Content-Type":"application/json"},body:JSON.stringify(adminSettings)});
      const data=await response.json();if(!response.ok)throw new Error(data.error||"Ayarlar kaydedilemedi.");
      setAdminSettings(data.settings);
      setSiteInfo({...data.settings});
      setAdminMessage("Site ayarları kaydedildi.");
      await loadAdminUsers();
    }catch(error){setAdminMessage(error.message);}
    finally{setAdminLoading(false);}
  }
  async function adminCloseRoom(room){
    if(!adminToken||!window.confirm(room.code+" odası kapatılsın mı?"))return;
    setAdminLoading(true);setAdminMessage("");
    try{
      const response=await fetch(API+"/api/admin/rooms/"+encodeURIComponent(room.code),{method:"DELETE",headers:{Authorization:"Bearer "+adminToken}});
      const data=await response.json();if(!response.ok)throw new Error(data.error||"Oda kapatılamadı.");
      setAdminMessage(room.code+" odası kapatıldı.");
      await loadAdminUsers();
    }catch(error){setAdminMessage(error.message);}
    finally{setAdminLoading(false);}
  }
  async function adminPlayerTool(player,action){
    if(!adminToken)return;
    let message="";
    if(action==="message"){message=window.prompt(player.username+" oyuncusuna gönderilecek mesaj:")||"";if(!message.trim())return;}
    if(action==="reset-password"&&!window.confirm(player.username+" hesabının şifresi sıfırlansın mı?"))return;
    if(action==="kick"&&!window.confirm(player.username+" oyuncusunun oturumu kapatılsın mı?"))return;
    setAdminLoading(true);setAdminMessage("");
    try{
      const response=await fetch(API+"/api/admin/users/"+encodeURIComponent(player.id)+"/"+action,{method:"POST",headers:{Authorization:"Bearer "+adminToken,"Content-Type":"application/json"},body:JSON.stringify({message})});
      const data=await response.json();if(!response.ok)throw new Error(data.error||"Oyuncu işlemi başarısız.");
      if(action==="reset-password")window.alert(player.username+" için yeni geçici şifre:\n"+data.temporaryPassword);
      setAdminMessage(action==="message"?"Oyuncuya özel mesaj gönderildi.":action==="kick"?"Oyuncunun oturumu kapatıldı.":"Geçici şifre oluşturuldu.");
      await loadAdminUsers();
    }catch(error){setAdminMessage(error.message);}
    finally{setAdminLoading(false);}
  }
  async function adminEditStats(player){
    const wins=window.prompt("Galibiyet sayısı:",String(player.wins));if(wins===null)return;
    const losses=window.prompt("Mağlubiyet sayısı:",String(player.losses));if(losses===null)return;
    const draws=window.prompt("Beraberlik sayısı:",String(player.draws));if(draws===null)return;
    setAdminLoading(true);
    try{
      const response=await fetch(API+"/api/admin/users/"+encodeURIComponent(player.id)+"/stats",{method:"PATCH",headers:{Authorization:"Bearer "+adminToken,"Content-Type":"application/json"},body:JSON.stringify({wins:Number(wins),losses:Number(losses),draws:Number(draws)})});
      const data=await response.json();if(!response.ok)throw new Error(data.error||"İstatistikler güncellenemedi.");
      setAdminUsers(users=>users.map(item=>item.id===player.id?data.user:item));setAdminMessage("Oyuncu istatistikleri güncellendi.");
    }catch(error){setAdminMessage(error.message);}
    finally{setAdminLoading(false);}
  }
  async function adminClearSecurityLocks(){
    if(!window.confirm("Yönetici giriş denemelerindeki geçici kilitler kaldırılsın mı?"))return;
    setAdminLoading(true);
    try{
      const response=await fetch(API+"/api/admin/security/clear-login-locks",{method:"POST",headers:{Authorization:"Bearer "+adminToken}});
      const data=await response.json();if(!response.ok)throw new Error(data.error||"Güvenlik kilitleri temizlenemedi.");
      setAdminMessage(data.count+" geçici giriş kilidi temizlendi.");await loadAdminUsers();
    }catch(error){setAdminMessage(error.message);}
    finally{setAdminLoading(false);}
  }
  async function adminStartTournament(tournament){
    const count=(tournament.players||[]).length;
    if(count<2){setAdminMessage("Turnuvayı başlatmak için en az iki oyuncu gerekli.");return;}
    if(!window.confirm(tournament.name+" turnuvası "+count+" oyuncuyla başlatılsın mı? Kayıtlar kapanacak ve ilk tur eşleştirmeleri oluşturulacak."))return;
    setAdminLoading(true);setAdminMessage("");
    try{
      const response=await fetch(API+"/api/admin/tournaments/"+encodeURIComponent(tournament.id)+"/start",{method:"POST",headers:{Authorization:"Bearer "+adminToken}});
      const data=await response.json();if(!response.ok)throw new Error(data.error||"Turnuva başlatılamadı.");
      setAdminMessage("Turnuva başlatıldı. Tur 1 eşleştirmeleri oluşturuldu.");await loadAdminUsers();
    }catch(error){setAdminMessage(error.message);}
    finally{setAdminLoading(false);}
  }
  async function adminGeneratePairings(tournament){
    if(!window.confirm(tournament.name+" için yeni tur eşleştirmesi oluşturulsun mu?"))return;
    setAdminLoading(true);
    try{
      const response=await fetch(API+"/api/admin/tournaments/"+encodeURIComponent(tournament.id)+"/pairings",{method:"POST",headers:{Authorization:"Bearer "+adminToken}});
      const data=await response.json();if(!response.ok)throw new Error(data.error||"Eşleştirme oluşturulamadı.");
      setAdminMessage("Tur "+data.round.number+" eşleştirmeleri oluşturuldu.");await loadAdminUsers();
    }catch(error){setAdminMessage(error.message);}
    finally{setAdminLoading(false);}
  }
  async function adminPairingResult(tournament,pairing,result){
    setAdminLoading(true);
    try{
      const response=await fetch(API+"/api/admin/tournaments/"+encodeURIComponent(tournament.id)+"/pairings/"+encodeURIComponent(pairing.id),{method:"PATCH",headers:{Authorization:"Bearer "+adminToken,"Content-Type":"application/json"},body:JSON.stringify({result})});
      const data=await response.json();if(!response.ok)throw new Error(data.error||"Maç sonucu kaydedilemedi.");
      setAdminMessage("Turnuva maç sonucu kaydedildi.");await loadAdminUsers();
    }catch(error){setAdminMessage(error.message);}
    finally{setAdminLoading(false);}
  }
  async function adminRemoveTournamentPlayer(tournament,player){
    if(!window.confirm(player.username+" oyuncusu turnuvadan çıkarılsın mı?"))return;
    setAdminLoading(true);
    try{
      const response=await fetch(API+"/api/admin/tournaments/"+encodeURIComponent(tournament.id)+"/players/"+encodeURIComponent(player.id),{method:"DELETE",headers:{Authorization:"Bearer "+adminToken}});
      const data=await response.json();if(!response.ok)throw new Error(data.error||"Oyuncu çıkarılamadı.");
      setAdminMessage("Oyuncu turnuvadan çıkarıldı.");await loadAdminUsers();
    }catch(error){setAdminMessage(error.message);}
    finally{setAdminLoading(false);}
  }
  async function adminCreateUser(e){
    e.preventDefault();if(!adminToken)return;
    setAdminLoading(true);setAdminMessage("");
    try{
      const response=await fetch(API+"/api/admin/users",{method:"POST",headers:{Authorization:"Bearer "+adminToken,"Content-Type":"application/json"},body:JSON.stringify(newAdminUser)});
      const data=await response.json();if(!response.ok)throw new Error(data.error||"Hesap oluşturulamadı.");
      setNewAdminUser({username:"",email:"",password:""});setAdminMessage(data.user.username+" hesabı oluşturuldu.");await loadAdminUsers();
    }catch(error){setAdminMessage(error.message);}
    finally{setAdminLoading(false);}
  }
  async function adminEditProfile(player){
    const username=window.prompt("Yeni kullanıcı adı:",player.username);if(username===null)return;
    const email=window.prompt("Yeni e-posta:",player.email||"");if(email===null)return;
    setAdminLoading(true);setAdminMessage("");
    try{
      const response=await fetch(API+"/api/admin/users/"+encodeURIComponent(player.id)+"/profile",{method:"PATCH",headers:{Authorization:"Bearer "+adminToken,"Content-Type":"application/json"},body:JSON.stringify({username,email})});
      const data=await response.json();if(!response.ok)throw new Error(data.error||"Profil güncellenemedi.");
      setAdminUsers(users=>users.map(item=>item.id===player.id?data.user:item));setAdminMessage("Oyuncu bilgileri güncellendi.");
    }catch(error){setAdminMessage(error.message);}
    finally{setAdminLoading(false);}
  }
  async function adminBulkBan(banned){
    if(!adminToken||!selectedAdminUsers.length||!window.confirm(selectedAdminUsers.length+" seçili hesap "+(banned?"yasaklansın":"serbest bırakılsın")+" mı?"))return;
    setAdminLoading(true);setAdminMessage("");
    try{
      const response=await fetch(API+"/api/admin/users/bulk-ban",{method:"POST",headers:{Authorization:"Bearer "+adminToken,"Content-Type":"application/json"},body:JSON.stringify({ids:selectedAdminUsers,banned,reason:adminBanReason})});
      const data=await response.json();if(!response.ok)throw new Error(data.error||"Toplu işlem başarısız.");
      setSelectedAdminUsers([]);setAdminMessage(data.count+" hesap güncellendi.");await loadAdminUsers();
    }catch(error){setAdminMessage(error.message);}
    finally{setAdminLoading(false);}
  }
  async function registerTournament(tournament){
    if(!token){setAuthMode("login");setPage("auth");setNotice("Turnuvaya katılmak için önce giriş yapmalısın.");return;}
    try{
      const response=await fetch(API+"/api/tournaments/"+encodeURIComponent(tournament.id)+"/register",{method:"POST",headers:{Authorization:"Bearer "+token}});
      const data=await response.json();if(!response.ok)throw new Error(data.error||"Turnuva kaydı başarısız.");
      setNotice("Turnuvaya kaydın alındı.");const result=await fetch(API+"/api/tournaments");const updated=await result.json();setPublicTournaments(updated.tournaments||[]);
    }catch(error){setError(error.message);}
  }
  async function adminBroadcast(){
    if(!adminToken||!adminBroadcastMessage.trim())return;
    setAdminLoading(true);setAdminMessage("");
    try{
      const response=await fetch(API+"/api/admin/broadcast",{method:"POST",headers:{Authorization:"Bearer "+adminToken,"Content-Type":"application/json"},body:JSON.stringify({message:adminBroadcastMessage})});
      const data=await response.json();if(!response.ok)throw new Error(data.error||"Duyuru gönderilemedi.");
      setAdminBroadcastMessage("");setAdminMessage("Duyuru çevrimiçi oyunculara gönderildi.");await loadAdminUsers();
    }catch(error){setAdminMessage(error.message);}
    finally{setAdminLoading(false);}
  }
  async function adminBulkRating(){
    if(!adminToken||!window.confirm("Toplu ELO işlemi seçilen oyunculara uygulansın mı?"))return;
    setAdminLoading(true);setAdminMessage("");
    try{
      const response=await fetch(API+"/api/admin/operations/bulk-rating",{method:"POST",headers:{Authorization:"Bearer "+adminToken,"Content-Type":"application/json"},body:JSON.stringify({...bulkElo,value:Number(bulkElo.value)})});
      const data=await response.json();if(!response.ok)throw new Error(data.error||"Toplu ELO işlemi başarısız.");
      setAdminMessage(data.count+" oyuncunun ELO puanı güncellendi.");await loadAdminUsers();
    }catch(error){setAdminMessage(error.message);}
    finally{setAdminLoading(false);}
  }
  async function adminRunOperation(path,label,method="POST"){
    if(!adminToken||!window.confirm(label+" işlemi uygulansın mı?"))return;
    setAdminLoading(true);setAdminMessage("");
    try{
      const response=await fetch(API+"/api/admin/operations/"+path,{method,headers:{Authorization:"Bearer "+adminToken}});
      const data=await response.json();if(!response.ok)throw new Error(data.error||"İşlem başarısız.");
      setAdminMessage(label+" tamamlandı.");await loadAdminUsers();
    }catch(error){setAdminMessage(error.message);}
    finally{setAdminLoading(false);}
  }
  async function adminCreateTournament(e){
    e.preventDefault();if(!adminToken)return;
    setAdminLoading(true);setAdminMessage("");
    try{
      const response=await fetch(API+"/api/admin/tournaments",{method:"POST",headers:{Authorization:"Bearer "+adminToken,"Content-Type":"application/json"},body:JSON.stringify({...newTournament,maxPlayers:Number(newTournament.maxPlayers)})});
      const data=await response.json();if(!response.ok)throw new Error(data.error||"Turnuva oluşturulamadı.");
      setNewTournament({name:"",format:"swiss",maxPlayers:32,startAt:""});setAdminMessage("Turnuva oluşturuldu.");await loadAdminUsers();
    }catch(error){setAdminMessage(error.message);}
    finally{setAdminLoading(false);}
  }
  async function adminTournamentAction(tournament,body,remove=false){
    if(!adminToken||!window.confirm(remove?tournament.name+" turnuvası silinsin mi?":tournament.name+" turnuvasının durumu değiştirilsin mi?"))return;
    setAdminLoading(true);
    try{
      const response=await fetch(API+"/api/admin/tournaments/"+encodeURIComponent(tournament.id),{method:remove?"DELETE":"PATCH",headers:{Authorization:"Bearer "+adminToken,"Content-Type":"application/json"},body:remove?undefined:JSON.stringify(body)});
      const data=await response.json();if(!response.ok)throw new Error(data.error||"Turnuva güncellenemedi.");
      setAdminMessage(remove?"Turnuva silindi.":"Turnuva güncellendi.");await loadAdminUsers();
    }catch(error){setAdminMessage(error.message);}
    finally{setAdminLoading(false);}
  }
  function adminDownloadText(filename,text,type="text/plain"){
    const blob=new Blob([text],{type:type+";charset=utf-8"}),url=URL.createObjectURL(blob);
    const anchor=document.createElement("a");anchor.href=url;anchor.download=filename;document.body.appendChild(anchor);anchor.click();anchor.remove();URL.revokeObjectURL(url);
  }
  function adminExportUsers(){
    const rows=[["Kullanıcı adı","E-posta","ELO","Galibiyet","Mağlubiyet","Beraberlik","Durum","Kayıt tarihi","Son giriş tarihi"],...adminUsers.map(u=>[u.username,u.email||"",u.rating,u.wins,u.losses,u.draws,u.banned?"Yasaklı":"Aktif",u.createdAt||"",u.lastLoginAt||"Henüz giriş yapmadı"])];
    adminDownloadText("ftbchess-oyuncular.csv",rows.map(row=>row.map(v=>'"'+String(v??"").replace(/"/g,'""')+'"').join(";")).join("\r\n"),"text/csv");
  }
  function adminExportMatches(){
    const rows=[["Beyaz","Siyah","Sonuç","Oda","Yarım hamle","Tarih"],...adminMatches.map(m=>[m.white?.username,m.black?.username,m.result,m.roomCode,m.moves?.length,m.endedAt])];
    adminDownloadText("ftbchess-maclar.csv",rows.map(row=>row.map(v=>'"'+String(v??"").replace(/"/g,'""')+'"').join(";")).join("\r\n"),"text/csv");
  }
  async function adminDownloadBackup(){
    if(!adminToken)return;
    try{
      const response=await fetch(API+"/api/admin/backup",{headers:{Authorization:"Bearer "+adminToken}});
      if(!response.ok){const data=await response.json();throw new Error(data.error||"Yedek alınamadı.");}
      const data=await response.text();adminDownloadText("ftbchess-yedek-"+new Date().toISOString().slice(0,10)+".json",data,"application/json");
      setAdminMessage("Veritabanı yedeği indirildi. Dosyayı güvenli yerde sakla.");
    }catch(error){setAdminMessage(error.message);}
  }
  async function adminRestoreBackup(){
    if(!adminToken||!adminBackupFile||!window.confirm("Yedek geri yüklendiğinde mevcut veritabanının üzerine yazılacak. Devam edilsin mi?"))return;
    setAdminLoading(true);setAdminMessage("");
    try{
      const backup=JSON.parse(await adminBackupFile.text());
      const response=await fetch(API+"/api/admin/restore",{method:"POST",headers:{Authorization:"Bearer "+adminToken,"Content-Type":"application/json"},body:JSON.stringify(backup)});
      const data=await response.json();if(!response.ok)throw new Error(data.error||"Yedek geri yüklenemedi.");
      setAdminBackupFile(null);setAdminMessage("Yedek yüklendi: "+data.userCount+" oyuncu, "+data.matchCount+" maç.");await loadAdminUsers();
    }catch(error){setAdminMessage(error.message);}
    finally{setAdminLoading(false);}
  }
  async function adminDeleteMatch(match){
    if(!adminToken||!window.confirm(match.white?.username+" - "+match.black?.username+" maç kaydı silinsin mi?"))return;
    setAdminLoading(true);setAdminMessage("");
    try{
      const response=await fetch(API+"/api/admin/matches/"+encodeURIComponent(match.id),{method:"DELETE",headers:{Authorization:"Bearer "+adminToken}});
      const data=await response.json();if(!response.ok)throw new Error(data.error||"Maç kaydı silinemedi.");
      setAdminMatches(items=>items.filter(item=>item.id!==match.id));
      setAdminMessage("Maç kaydı silindi.");
      await loadAdminUsers();
    }catch(error){setAdminMessage(error.message);}
    finally{setAdminLoading(false);}
  }
  async function adminPlayerAction(player,action){
    if(!adminToken)return;
    setAdminLoading(true);
    setAdminMessage("");
    try{
      const url=API+"/api/admin/users/"+encodeURIComponent(player.id)+"/"+action;
      const response=await fetch(url,{method:"PATCH",headers:{"Authorization":"Bearer "+adminToken,"Content-Type":"application/json"},body:action==="ban"?JSON.stringify({reason:adminBanReason}):JSON.stringify({})});
      const data=await response.json();
      if(!response.ok)throw new Error(data.error||"İşlem tamamlanamadı.");
      setAdminUsers(users=>users.map(item=>item.id===player.id?data.user:item));
      setAdminMessage(action==="ban"?player.username+" yasaklandı.":player.username+" yasağı kaldırıldı.");
    }catch(error){setAdminMessage(error.message);}
    finally{setAdminLoading(false);}
  }
  async function adminSaveRating(player){
    if(!adminToken)return;
    const rating=Number(adminRatings[player.id]??player.rating);
    setAdminLoading(true);
    setAdminMessage("");
    try{
      const response=await fetch(API+"/api/admin/users/"+encodeURIComponent(player.id)+"/rating",{method:"PATCH",headers:{"Authorization":"Bearer "+adminToken,"Content-Type":"application/json"},body:JSON.stringify({rating})});
      const data=await response.json();
      if(!response.ok)throw new Error(data.error||"ELO güncellenemedi.");
      setAdminUsers(users=>users.map(item=>item.id===player.id?data.user:item));
      setAdminRatings(values=>({...values,[player.id]:String(data.user.rating)}));
      setAdminMessage(player.username+" ELO puanı güncellendi.");
    }catch(error){setAdminMessage(error.message);}
    finally{setAdminLoading(false);}
  }
  function adminLogout(){
    sessionStorage.removeItem("ftbchess_admin_token");
    setAdminToken("");
    setAdminUsers([]);
    setAdminMessage("");
    setPage("admin-login");
  }
  async function createGuestAccount(){
     if(authSubmittingRef.current)return;
     authSubmittingRef.current=true;setAuthSubmitting(true);setError("");
     try{
       const response=await fetch(API+"/api/guest",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({})});
       const data=await response.json();if(!response.ok)throw new Error(data.error||"Misafir hesabı oluşturulamadı.");
       localStorage.setItem(TOKEN_KEY,data.token);setToken(data.token);setUser(data.user);setPage("home");
       setNotice(data.user.username+" adıyla misafir olarak giriş yaptın. Bu hesabın giriş şifresi yok; çıkış yaparsan yeniden misafir hesabı oluşturman gerekir.");
     }catch(error){setError(error.message);}
     finally{authSubmittingRef.current=false;setAuthSubmitting(false);}
   }
   async function submitAuth(e){
    e.preventDefault();
    if(authSubmittingRef.current) return;
    authSubmittingRef.current=true;
    setAuthSubmitting(true);
    setError("");
    try{
      const endpoint=authMode==="login"?"/api/login":"/api/register";
      const email=String(form.email||"").trim();
      const body=authMode==="login"?{login:form.login,password:form.password}:{username:form.username,email:email||(`${String(form.username||"").trim().toLowerCase()}@no-email.ftbchess.local`),password:form.password};
      const r=await fetch(API+endpoint,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(body)});
      const d=await r.json();if(!r.ok)throw new Error(d.error||"İşlem başarısız.");
      localStorage.setItem(TOKEN_KEY,d.token);setToken(d.token);setUser(d.user);setPage("home");setNotice("Hesabına giriş yaptın.");
    }catch(e){setError(e.message);}
    finally{
      authSubmittingRef.current=false;
      setAuthSubmitting(false);
    }
  }
  async function ensureSocketConnected(){
    const s=socketRef.current;
    if(!s) throw new Error("Sohbet bağlantısı hazırlanıyor. Birkaç saniye sonra tekrar dene.");
    if(s.connected) return s;
    await new Promise((resolve,reject)=>{
      const timer=setTimeout(()=>{
        s.off("connect",onConnect);
        reject(new Error("Sohbet sunucusuna bağlanılamadı. Sayfayı yenileyip tekrar dene."));
      },10000);
      const onConnect=()=>{clearTimeout(timer);resolve();};
      s.once("connect",onConnect);
      if(!s.connected) s.connect();
    });
    return s;
  }
  function emitSocketAck(s,event,payload){
    return new Promise((resolve,reject)=>{
      s.timeout(10000).emit(event,payload,(err,response)=>{
        if(err) return reject(new Error("Sunucudan yanıt alınamadı. Tekrar dene."));
        if(!response?.ok) return reject(new Error(response?.error||"İşlem tamamlanamadı."));
        resolve(response);
      });
    });
  }
  async function loadPublicRooms(silent=false){
    if(!token) return;
    if(!silent) setRoomsLoading(true);
    try{
      const r=await fetch(API+"/api/rooms/public",{headers:{Authorization:"Bearer "+token}});
      const d=await r.json();
      if(!r.ok) throw new Error(d.error||"Açık odalar yüklenemedi.");
      setPublicRooms(d.rooms||[]);
    }catch(e){
      if(!silent) setError(e.message);
    }finally{
      if(!silent) setRoomsLoading(false);
    }
  }
  async function findRoomAutomatically(){
    setError("");
    if(!token){
      setAuthMode("login");
      setNotice("Otomatik rakip bulmak için önce giriş yap veya hesap oluştur.");
      setPage("auth");
      return;
    }
    setAutoMatchLoading(true);
    try{
      const s=await ensureSocketConnected();
      const response=await fetch(API+"/api/rooms/public",{headers:{Authorization:"Bearer "+token}});
      const data=await response.json();
      if(!response.ok) throw new Error(data.error||"Açık odalar aranamadı.");
      const candidates=(data.rooms||[]).filter(item=>(item.timeControlMinutes||10)===roomTimeControl);
      for(const candidate of candidates){
        try{
          const joined=await emitSocketAck(s,"room:join",{code:candidate.code});
          currentRoomCode.current=candidate.code;
          roomRef.current=joined.room;
          setRoomCode(candidate.code);setRoom(joined.room);setChatMessages([]);setRoomReviewPly(null);setRoomPlanArrows([]);roomPlanDragRef.current=null;setSelected(null);setPage("room");
          setPublicRooms(rooms=>rooms.filter(item=>item.code!==candidate.code));
          return;
        }catch{}
      }
      setNotice("Uygun rakip bulunamadı. Senin için bir oda açtık; başka bir oyuncu katıldığında maç başlayacak.");
      await createRoom();
    }catch(e){setError(e.message);}
    finally{setAutoMatchLoading(false);}
  }

  async function createRoom(){
    setError("");
    if(!token){
      setAuthMode("login");
      setNotice("Online oda oluşturmak için önce giriş yap veya hesap oluştur.");
      setPage("auth");
      return;
    }
    try{
      const s=await ensureSocketConnected();
      const r=await fetch(API+"/api/rooms",{method:"POST",headers:{Authorization:"Bearer "+token,"Content-Type":"application/json"},body:JSON.stringify({timeControlMinutes:roomTimeControl})});
      const d=await r.json();
      if(!r.ok) throw new Error(d.error||"Oda oluşturulamadı.");
      const joined=await emitSocketAck(s,"room:join",{code:d.room.code});
      currentRoomCode.current=d.room.code;
      setRoomCode(d.room.code);setRoom(joined.room||d.room);setChatMessages([]);setRoomReviewPly(null);setRoomPlanArrows([]);roomPlanDragRef.current=null;setSelected(null);setPage("room");
    }catch(e){setError(e.message);}
  }
  async function joinRoomByCode(rawCode){
    if(!String(rawCode||"").trim()) return setError("Oda kodunu gir.");
    setError("");
    if(!token){
      setPendingInvite(String(rawCode).trim().toUpperCase());
      setAuthMode("login");
      setNotice("Bu odaya katılmak için önce giriş yap veya hesap oluştur. Girişten sonra odaya otomatik katılacaksın.");
      setPage("auth");
      return;
    }
    try{
      const s=await ensureSocketConnected();
      const code=String(rawCode).trim().toUpperCase();
      const previousCode=currentRoomCode.current;
      if(previousCode&&previousCode!==code){
        s.emit("room:leave",{code:previousCode});
        currentRoomCode.current=null;
        roomRef.current=null;
      }
      const joined=await emitSocketAck(s,"room:join",{code});
      currentRoomCode.current=code;
      setRoomCode(code);roomRef.current=joined.room;setRoom(joined.room);setChatMessages([]);setRoomReviewPly(null);setRoomPlanArrows([]);roomPlanDragRef.current=null;setSelected(null);setPage("room");
      clearInviteFromUrl();
      setPublicRooms(rooms=>rooms.filter(item=>item.code!==code));
    }catch(e){setError(e.message);}
  }
  function joinRoom(){
    return joinRoomByCode(roomCode);
  }
  function clearInviteFromUrl(){
    const url=new URL(window.location.href);
    url.searchParams.delete("room");
    window.history.replaceState({}, "", url.pathname+url.search+url.hash);
  }
  async function copyRoomInviteLink(){
    if(!room?.code) return;
    const url=new URL(window.location.href);
    url.searchParams.set("room",room.code);
    const invite=url.toString();
    try{
      await navigator.clipboard.writeText(invite);
      setNotice("Davet bağlantısı kopyalandı. Arkadaşlarına gönderebilirsin.");
    }catch{
      setNotice("Davet bağlantısı: "+invite);
    }
  }
  const roomInviteUrl=room?.code
    ? (()=>{const url=new URL(window.location.href);url.searchParams.set("room",room.code);return url.toString();})()
    : "";
  async function sendRoomChat(e){
    e.preventDefault();
    const message=chatText.trim();
    if(!message) return;
    try{
      const s=await ensureSocketConnected();
      if(!room?.code) throw new Error("Önce bir odaya katılmalısın.");
      await emitSocketAck(s,"room:chat",{code:room.code,message});
      setChatText("");
    }catch(e){setError(e.message);}
  }
  function startLocal(){savedFinishedGamesRef.current.clear();latestEngineInfoRef.current=null;lastPositionEvalRef.current=null;setRoom(null);setBoard(new Chess().fen());setMoves([]);setSelected(null);setPage("local");}
  function startStockfishSearch(fen,analysisOnly=false,coachPreset=null,coachReplyId=null){
    if(!["game","local","room"].includes(pageRef.current)) return;
    if(!analysisOnly&&pageRef.current!=="game") return;
    const worker=stockfishRef.current;
    if(!worker||!engineReadyRef.current){
      pendingEngineFenRef.current=fen;
      pendingEnginePurposeRef.current=analysisOnly?(coachPreset?"coach":"analysis"):"move";
      pendingCoachPresetRef.current=coachPreset;
      pendingCoachReplyIdRef.current=coachReplyId;
      setEngineStatus("loading");
      return;
    }
    if(activeEngineFenRef.current){
      queuedEngineRequestRef.current={fen,analysisOnly,preset:coachPreset,replyId:coachReplyId};
      activeEnginePurposeRef.current="cancel";
      worker.postMessage("stop");
      setEngineStatus("thinking");
      return;
    }
    pendingEngineFenRef.current=null;
    activeEngineFenRef.current=fen;
    activeEnginePurposeRef.current=analysisOnly?(coachPreset?"coach":"analysis"):"move";
    activeCoachPresetRef.current=coachPreset;
    activeCoachReplyIdRef.current=coachReplyId;
    pendingCoachPresetRef.current=null;
    pendingCoachReplyIdRef.current=null;
    latestEngineInfoRef.current=null;
    setEngineEvaluation(null);
    const profile={
      easy:{skill:0,depth:2},
      medium:{skill:1,depth:3},
      hard:{skill:2,depth:5},
      master:{skill:5,depth:7}
    }[difficultyRef.current]||{skill:0,depth:2};
    worker.postMessage("setoption name Skill Level value "+profile.skill);
    worker.postMessage("position fen "+fen);
    if(coachPreset)worker.postMessage("go movetime 900");
    else if(analysisOnly)worker.postMessage("go movetime 700");
    else worker.postMessage("go depth "+profile.depth);
    setEngineStatus("thinking");
  }
  function cancelStockfishSearch(){
    pendingEngineFenRef.current=null;
    pendingCoachReplyIdRef.current=null;
    queuedEngineRequestRef.current=null;
    activeEngineFenRef.current=null;
    activeCoachReplyIdRef.current=null;
    latestEngineInfoRef.current=null;
    lastPositionEvalRef.current=null;
    if(coachFallbackTimerRef.current)window.clearTimeout(coachFallbackTimerRef.current);
    stockfishRef.current?.postMessage("stop");
    setCoachBusy(false);
    setEngineStatus(engineReadyRef.current?"ready":"loading");
  }
  function localMove(from,to,promotion="q"){
    const c=new Chess(board);
    try{
      const m=c.move({from,to,promotion});
      if(!m)return;
      animatePieceMove(m);
      const nextMoves=[...moves,m.san];
      setBoard(c.fen());
      setMoves(nextMoves);
      setSelected(null);
      if(page==="game"&&!c.isGameOver())setTimeout(()=>aiMove(c),250);
    }catch{}
  }
  function aiMove(current){
    if(pageRef.current!=="game"||current.isGameOver()) return;
    startStockfishSearch(current.fen());
  }
  function checkedKingSquare(position){
    if(!position?.isCheck?.())return null;
    const color=position.turn();
    for(let rank=8;rank>=1;rank--){
      for(let file=0;file<8;file++){
        const square=squareNames[file]+rank;
        const piece=position.get(square);
        if(piece?.type==="k"&&piece.color===color)return square;
      }
    }
    return null;
  }
  function flashCheckWarning(position){
    if(!position?.isCheck?.())return;
    const kingSquare=checkedKingSquare(position);
    if(kingSquare){
      setCheckWarningSquare(kingSquare);
      if(checkWarningTimerRef.current)window.clearTimeout(checkWarningTimerRef.current);
      checkWarningTimerRef.current=window.setTimeout(()=>setCheckWarningSquare(null),1000);
    }
    try{
      const AudioContextClass=window.AudioContext||window.webkitAudioContext;
      if(!AudioContextClass)return;
      const audio=new AudioContextClass();
      const play=()=>{
        [0,0.14].forEach((delay,index)=>{
          const oscillator=audio.createOscillator();
          const gain=audio.createGain();
          const start=audio.currentTime+delay;
          oscillator.type="square";
          oscillator.frequency.setValueAtTime(index===0?235:175,start);
          gain.gain.setValueAtTime(0.0001,start);
          gain.gain.exponentialRampToValueAtTime(0.055,start+0.012);
          gain.gain.exponentialRampToValueAtTime(0.0001,start+0.085);
          oscillator.connect(gain);
          gain.connect(audio.destination);
          oscillator.start(start);
          oscillator.stop(start+0.09);
        });
        window.setTimeout(()=>audio.close().catch(()=>{}),500);
      };
      if(audio.state==="suspended")audio.resume().then(play).catch(()=>audio.close().catch(()=>{}));
      else play();
    }catch{}
  }
  function clickSquare(square){
    if(page==="room"||(page!=="training"&&game.isGameOver()))return;
    const p=game.get(square);
    if(page==="training"){
      const exercise=PRACTICE_EXERCISES.find(item=>item.id===practiceExerciseId);
      if(!exercise||practiceSolved)return;
      if(selected){
        const possible=game.moves({square:selected,verbose:true}).find(m=>m.to===square);
        if(possible){
          if(selected===exercise.from&&square===exercise.to){
            const movingPiece=game.get(selected);
            const promotes=movingPiece?.type==="p"&&((movingPiece.color==="w"&&square[1]==="8")||(movingPiece.color==="b"&&square[1]==="1"));
            if(promotes)requestBoardMove(selected,square);
            else{
              localMove(selected,square);
              setPracticeSolved(true);
              setPracticeFeedback(exercise.success);
            }
          }else{
            setSelected(null);
            setPracticeFeedback("Bu hamle kurallara uygun, ancak alıştırmanın hedefi farklı. Açıklamayı tekrar oku ve doğru taşı dene.");
          }
          return;
        }
      }
      if(p&&p.color==="w"){
        setSelected(square);
        setPracticeFeedback("Şimdi seçtiğin taşı hedef kareye götür.");
      }else{
        setSelected(null);
      }
      return;
    }
    if(selected){
      const possible=game.moves({square:selected,verbose:true}).find(m=>m.to===square);
      if(possible){requestBoardMove(selected,square);return;}
      if(game.isCheck()&&(!p||p.color!==game.turn()))flashCheckWarning(game);
    }
    if(p&&p.color===game.turn()&&(page!=="game"||p.color==="w")){
      if(game.isCheck()&&!game.moves({square,verbose:true}).length)flashCheckWarning(game);
      setSelected(square);
    }else{
      if(game.isCheck()&&!selected)flashCheckWarning(game);
      setSelected(null);
    }
  }
  function playRoomMove(from,to,promotion="q"){
    socket?.emit("game:move",{code:room?.code,from,to,promotion});setSelected(null);
  }
  function requestBoardMove(from,to){
    if(page==="room"&&isRoomSpectator)return;
    const position=page==="room"?new Chess(room?.fen||board):game;
    const piece=position.get(from);
    const promotes=piece?.type==="p"&&((piece.color==="w"&&to[1]==="8")||(piece.color==="b"&&to[1]==="1"));
    if(promotes){
      setPromotionRequest({from,to,color:piece.color,mode:page});
      setSelected(null);
      return;
    }
    if(page==="room")playRoomMove(from,to);
    else localMove(from,to);
  }
  function finishPromotion(pieceType){
    const request=promotionRequest;
    if(!request)return;
    setPromotionRequest(null);
    if(request.mode==="room"){
      playRoomMove(request.from,request.to,pieceType);
      return;
    }
    localMove(request.from,request.to,pieceType);
    if(request.mode==="training"){
      const exercise=PRACTICE_EXERCISES.find(item=>item.id===practiceExerciseId);
      setPracticeSolved(true);
      setPracticeFeedback(pieceType==="q"?"Piyon vezire terfi etti!":`Piyon ${({r:"kaleye",b:"file",n:"ata"})[pieceType]} terfi etti. Doğru seçim!`);
    }
  }

  useEffect(()=>{
    if(!pendingInvite||!token||socketStatus!=="connected"||inviteJoinInProgress.current) return;
    inviteJoinInProgress.current=true;
    joinRoomByCode(pendingInvite).finally(()=>{
      inviteJoinInProgress.current=false;
      setPendingInvite("");
    });
  },[pendingInvite,token,socketStatus]);
  async function loadGameInvites(){
    if(!token) return;
    try{
      const r=await fetch(API+"/api/friends/invites",{headers:{Authorization:"Bearer "+token}});
      const d=await r.json();
      if(!r.ok) throw new Error(d.error||"Davetler yüklenemedi.");
      setIncomingGameInvites(d.incoming||[]);
      setAcceptedGameInvites(d.accepted||[]);
    }catch(e){
      setError(e.message);
    }
  }
  async function sendGameInvite(friend){
    if(sendingInviteTo) return;
    setSendingInviteTo(friend.id);
    try{
      const r=await fetch(API+"/api/friends/invite",{
        method:"POST",
        headers:{"Content-Type":"application/json",Authorization:"Bearer "+token},
        body:JSON.stringify({friendId:friend.id,timeControlMinutes:roomTimeControl})
      });
      const d=await r.json();
      if(!r.ok) throw new Error(d.error||"Davet gönderilemedi.");
      setNotice(d.message||friend.username+" oyuncusuna davet gönderildi.");
      await loadGameInvites();
    }catch(e){setError(e.message);}
    finally{setSendingInviteTo("");}
  }
  async function acceptGameInvite(invite){
    try{
      const r=await fetch(API+"/api/friends/invites/"+encodeURIComponent(invite.id)+"/accept",{
        method:"POST",headers:{Authorization:"Bearer "+token}
      });
      const d=await r.json();
      if(!r.ok) throw new Error(d.error||"Davet kabul edilemedi.");
      setIncomingGameInvites(items=>items.filter(item=>item.id!==invite.id));
      await joinRoomByCode(d.roomCode);
    }catch(e){setError(e.message);await loadGameInvites();}
  }
  async function dismissGameInvite(inviteId){
    try{
      const r=await fetch(API+"/api/friends/invites/"+encodeURIComponent(inviteId)+"/dismiss",{
        method:"POST",headers:{Authorization:"Bearer "+token}
      });
      const d=await r.json();
      if(!r.ok) throw new Error(d.error||"Davet kaldırılamadı.");
      setIncomingGameInvites(items=>items.filter(item=>item.id!==inviteId));
      setAcceptedGameInvites(items=>items.filter(item=>item.id!==inviteId));
    }catch(e){setError(e.message);}
  }
  async function joinAcceptedInvite(invite){
    await dismissGameInvite(invite.id);
    await joinRoomByCode(invite.roomCode);
  }
  function startPractice(bot){
    savedFinishedGamesRef.current.clear();
    botReactionCacheRef.current={};
    if(bot){setSelectedBot(bot);setDifficulty(bot.level);}
    cancelStockfishSearch();
    setBoard(new Chess().fen());
    setMoves([]);
    setSelected(null);
    setPage("game");
  }
  function openPracticeExercise(id){
    const exercise=PRACTICE_EXERCISES.find(item=>item.id===id);
    if(!exercise) return;
    cancelStockfishSearch();
    setPracticeExerciseId(id);
    setPracticeSolved(false);
    setPracticeFeedback("Tahtadaki doğru taşı seç ve hedef kareye taşı.");
    setBoard(exercise.fen);
    setMoves([]);
    setSelected(null);
    setPieceFlight(null);
    setEngineEvaluation(null);
    setPage("training");
  }
  function resetPracticeExercise(){
    const exercise=PRACTICE_EXERCISES.find(item=>item.id===practiceExerciseId);
    if(!exercise) return;
    setBoard(exercise.fen);
    setMoves([]);
    setSelected(null);
    setPieceFlight(null);
    setPracticeSolved(false);
    setPracticeFeedback("Tahtadaki doğru taşı seç ve hedef kareye taşı.");
  }
  function nextPracticeExercise(){
    const currentList=PRACTICE_EXERCISES.filter(item=>practiceFilter==="Tümü"||item.category===practiceFilter);
    const index=currentList.findIndex(item=>item.id===practiceExerciseId);
    const next=currentList[(index+1)%currentList.length]||PRACTICE_EXERCISES[0];
    openPracticeExercise(next.id);
  }
  useEffect(()=>{
    if(page!=="friends"||!token||friendName.trim().length<2){setFriendSuggestions([]);setFriendSearchLoading(false);return;}
    let cancelled=false;
    const timer=window.setTimeout(async()=>{
      setFriendSearchLoading(true);
      try{const r=await fetch(API+"/api/users/search?q="+encodeURIComponent(friendName.trim()),{headers:{Authorization:"Bearer "+token}});const d=await r.json();if(!r.ok)throw new Error(d.error||"Oyuncular aranamadı.");if(!cancelled)setFriendSuggestions(d.users||[]);}
      catch{if(!cancelled)setFriendSuggestions([]);}
      finally{if(!cancelled)setFriendSearchLoading(false);}
    },250);
    return ()=>{cancelled=true;window.clearTimeout(timer);};
  },[friendName,page,token]);
  async function loadFriends(){
    try{const r=await fetch(API+"/api/friends",{headers:{Authorization:"Bearer "+token}});const d=await r.json();if(!r.ok)throw new Error(d.error);setFriends(d.friends||[]);setFriendRequests(d.requests||[]);setPage("friends");}catch(e){setError(e.message);}
  }
  useEffect(()=>{
    const requested=new URLSearchParams(window.location.search).get("open");
    if(!requested||["online","bots","practice"].includes(requested))return;
    if(requested==="leaderboard"){showLeaderboard();return;}
    if(!token){if(page!=="auth")setPage("auth");return;}
    if(requested==="puzzle"){if(page!=="puzzle")setPage("puzzle");return;}
    if(requested==="friends"){loadFriends();return;}
    if(requested==="history"){showHistory();return;}
  },[token]);
  async function sendFriendRequestTo(player){
    if(!player?.id||player.friend||player.requestPending)return;
    setError("");setNotice("");
    try{const r=await fetch(API+"/api/friends/request",{method:"POST",headers:{"Content-Type":"application/json",Authorization:"Bearer "+token},body:JSON.stringify({userId:player.id})});const d=await r.json();if(!r.ok)throw new Error(d.error||"Arkadaşlık isteği gönderilemedi.");setNotice(d.message||player.username+" kullanıcısına arkadaşlık isteği gönderildi.");setFriendName("");setSelectedFriend(null);setFriendSuggestions([]);}
    catch(e){setError(e.message);}
  }
  async function sendFriendRequest(e){e.preventDefault();if(selectedFriend)await sendFriendRequestTo(selectedFriend);}
  async function acceptFriend(userId){
    try{const r=await fetch(API+"/api/friends/accept",{method:"POST",headers:{"Content-Type":"application/json",Authorization:"Bearer "+token},body:JSON.stringify({userId})});const d=await r.json();if(!r.ok)throw new Error(d.error);loadFriends();}catch(e){setError(e.message);}
  }
  async function loadAchievements(){
    if(!token){setPage("auth");setNotice("Rozetlerini görmek için giriş yapmalısın.");return;}
    try{const response=await fetch(API+"/api/achievements",{headers:{Authorization:"Bearer "+token}});const data=await response.json();if(!response.ok)throw new Error(data.error||"Başarımlar yüklenemedi.");setAchievementData(data);setPage("achievements");}
    catch(error){setError(error.message||"Başarımlar yüklenemedi.");}
  }
  function openDailyPuzzle(){
    if(!token){setPage("auth");setNotice("Günün bulmacasını ve Coin ödülünü almak için giriş yapmalısın.");return;}
    setPage("puzzle");
  }
  async function sendFriendMessage(event){
    event.preventDefault();
    const friend=selectedChatFriend,text=friendMessageDraft.trim().slice(0,1000);
    if(!friend?.id||!text)return;
    try{
      const response=await fetch(API+"/api/friends/"+encodeURIComponent(friend.id)+"/messages",{method:"POST",headers:{"Content-Type":"application/json",Authorization:"Bearer "+token},body:JSON.stringify({text})});
      const data=await response.json();if(!response.ok)throw new Error(data.error||"Mesaj gönderilemedi.");
      if(data.message)setFriendMessages(current=>[...current.filter(item=>item.id!==data.message.id),data.message].slice(-100));
      setFriendMessageDraft("");setError("");
    }catch(error){setError(error.message||"Mesaj gönderilemedi.");}
  }
  useEffect(()=>{
    if(page!=="friends"||!token||!selectedChatFriend?.id){setFriendChatLoading(false);return;}
    let active=true;
    const loadMessages=async()=>{
      try{const response=await fetch(API+"/api/friends/"+encodeURIComponent(selectedChatFriend.id)+"/messages",{headers:{Authorization:"Bearer "+token}});const data=await response.json();if(!response.ok)throw new Error(data.error||"Sohbet yüklenemedi.");if(active)setFriendMessages(data.messages||[]);}
      catch(error){if(active)setError(error.message||"Sohbet yüklenemedi.");}
      finally{if(active)setFriendChatLoading(false);}
    };
    setFriendChatLoading(true);loadMessages();
    const interval=window.setInterval(loadMessages,4000);
    return ()=>{active=false;window.clearInterval(interval);};
  },[page,token,selectedChatFriend?.id]);
  async function showHistory(openMatchId=null){
    if(token&&navigator.onLine!==false)syncPendingPracticeMatches();
    let remote=[],networkError="";
    if(token&&navigator.onLine!==false){
      const controller=new AbortController();
      const timeout=window.setTimeout(()=>controller.abort(),5000);
      try{
        const r=await fetch(API+"/api/matches",{headers:{Authorization:"Bearer "+token},signal:controller.signal});
        const d=await r.json();
        if(!r.ok)throw new Error(d.error||"Sunucu geçmişi yüklenemedi.");
        remote=Array.isArray(d.matches)?d.matches:[];
      }catch(error){networkError=error.name==="AbortError"?"Sunucu yanıt vermedi; cihazdaki kayıtlar gösteriliyor.":(error.message||"Sunucuya ulaşılamadı.");}
      finally{window.clearTimeout(timeout);}
    }else if(token)networkError="Çevrimdışısın; cihazdaki kayıtlar gösteriliyor.";
    let local=[];
    try{local=JSON.parse(localStorage.getItem(practiceHistoryKey())||"[]");if(!Array.isArray(local))local=[];}catch{}
    setLocalMatchHistory(local);
    const combined=new Map(local.map(item=>[item.id,item]));
    for(const item of remote){
      const cached=combined.get(item.id);
      combined.set(item.id,{...cached,...item,analysis:item.analysis||cached?.analysis});
    }
    const all=[...combined.values()].sort((x,y)=>Date.parse(y.endedAt||0)-Date.parse(x.endedAt||0)).slice(0,200);
    try{localStorage.setItem(practiceHistoryKey(),JSON.stringify(all));}catch{}
    setLocalMatchHistory(all);
    setMatchHistory(all);
    setPage("history");
    if(openMatchId){
      const target=all.find(item=>item.id===openMatchId);
      if(target){
        setReplayAutoPlay(false);setReplayMatch(target);setReplayPly(0);
        setAnalysisState(current=>current.matchId===target.id&&(current.status==="running"||current.status==="done")?current:{matchId:target.id,status:"idle",progress:0,total:0,moves:[],accuracy:null,error:""});
      }else if(networkError)setNotice("Maç sunucu geçmişinde veya cihaz kayıtlarında bulunamadı.");
    }
    if(networkError&&all.length)setNotice("Çevrimdışı/bağlantı kısıtlı: cihazda kayıtlı "+all.length+" maç gösteriliyor.");
    else if(!all.length&&networkError)setError("Maç geçmişi yüklenemedi: "+networkError);
  }
  useEffect(()=>{
    if(page!=="room"||room?.status!=="finished"||!room?.matchId||!Array.isArray(room.moves))return;
    if(onlineReviewOpenedRef.current.has(room.matchId))return;
    onlineReviewOpenedRef.current.add(room.matchId);
    const entry={
      id:room.matchId,roomCode:room.code,gameType:"online",isLocal:false,
      white:room.host||{username:"Beyaz"},black:room.guest||{username:"Siyah"},
      result:room.result||"draw",moves:[...room.moves],endedAt:new Date().toISOString()
    };
    let local=[];
    try{local=JSON.parse(localStorage.getItem(practiceHistoryKey())||"[]");if(!Array.isArray(local))local=[];}catch{}
    const cached=[entry,...local.filter(item=>item.id!==entry.id)].slice(0,100);
    try{localStorage.setItem(practiceHistoryKey(),JSON.stringify(cached));}catch{}
    setLocalMatchHistory(cached);
    setMatchHistory(items=>[entry,...items.filter(item=>item.id!==entry.id)]);
    setReplayAutoPlay(false);setReplayMatch(entry);setReplayPly(0);
    setAnalysisState({matchId:entry.id,status:"idle",progress:0,total:0,moves:[],accuracy:null,error:""});
    setPage("history");
    showHistory(room.matchId);
  },[page,room?.status,room?.matchId,room?.moves,room?.host?.id,room?.guest?.id]);
  async function showLeaderboard(){
    try{const r=await fetch(API+"/api/leaderboard");const d=await r.json();setLeaderboard(d.users||[]);setPage("leaderboard");}catch{setError("Sıralama yüklenemedi.");}
  }
  const roomReviewActive=page==="room"&&roomReviewPly!==null;
  const roomReviewFen=useMemo(()=>{if(!roomReviewActive)return null;const replay=new Chess();for(const san of (moves||[]).slice(0,roomReviewPly)){try{replay.move(san);}catch{break;}}return replay.fen();},[roomReviewActive,roomReviewPly,moves]);
  const replayReviewActive=(page==="admin"||page==="history")&&!!replayMatch;
  const replayReviewFen=useMemo(()=>{if(!replayReviewActive)return null;const replay=new Chess();for(const san of (replayMatch?.moves||[]).slice(0,replayPly)){try{replay.move(san);}catch{break;}}return replay.fen();},[replayReviewActive,replayMatch,replayPly]);
  const boardFen = roomReviewActive&&roomReviewFen?roomReviewFen:replayReviewActive&&replayReviewFen?replayReviewFen:(page==="room"&&room?.fen ? room.fen : board);
  const activePracticeExercise=PRACTICE_EXERCISES.find(item=>item.id===practiceExerciseId);
  const displayGame = useMemo(()=>new Chess(boardFen),[boardFen]);
  const materialTotals = useMemo(()=>{
    const totals={w:0,b:0};
    const replay=new Chess();
    for(const san of moves||[]){
      try{
        const move=replay.move(san);
        if(move?.captured) totals[move.color]+=PIECE_POINTS[move.captured]||0;
      }catch{
        break;
      }
    }
    return totals;
  },[moves]);
  function renderMaterialScore(){
    const userColor=page==="room"&&room?.guest?.id===user?.id?"b":"w";
    const otherColor=userColor==="w"?"b":"w";
    const labels=page==="local"
      ? [{label:"Beyaz",score:materialTotals.w},{label:"Siyah",score:materialTotals.b}]
      : [
          {label:`Sen · ${userColor==="w"?"Beyaz":"Siyah"}`,score:materialTotals[userColor]},
          {label:`Rakip · ${otherColor==="w"?"Beyaz":"Siyah"}`,score:materialTotals[otherColor]}
        ];
    const difference=labels[0].score-labels[1].score;
    return <div className="material-scoreboard" aria-label="Alınan taş puanları">
      {labels.map(item=><div className="material-score" key={item.label}><span>{item.label}</span><strong>{item.score} <small>puan</small></strong></div>)}
      <div className="material-difference">Puan farkı: {difference>0?"+":""}{difference}</div>
      <small className="material-legend">Piyon 1 · At 3 · Fil 3 · Kale 5 · Vezir 9</small>
    </div>;
  }
  function renderBoard(interactive=true){
    const rows=[];
    const checkedKing=checkedKingSquare(displayGame);
    // Online maçta siyah oyuncu tahtayı kendi tarafından görür.
    const blackPerspective=(page==="room"&&room?.guest?.id===user?.id)||(page==="local"&&displayGame.turn()==="b");
    const reviewItems=analysisState.matchId===replayMatch?.id&&analysisState.status==="done"?analysisState.moves:(replayMatch?.analysis?.moves||[]);
    const reviewGrade=replayReviewActive&&replayPly<(replayMatch?.moves||[]).length?reviewItems[replayPly]:null;
    const playedReviewGrade=replayReviewActive&&replayPly>0?reviewItems[replayPly-1]:null;
    let reviewBadgeSquare=null;
    let reviewPlayedMove=null;
    if(playedReviewGrade&&replayMatch?.moves?.length){
      try{
        const replayPosition=new Chess();
        for(let index=0;index<replayPly;index++){
          const played=replayPosition.move(replayMatch.moves[index]);
          if(index===replayPly-1&&played){
            reviewBadgeSquare=played.to;
            reviewPlayedMove={from:played.from,to:played.to};
          }
        }
      }catch{reviewBadgeSquare=null;reviewPlayedMove=null;}
    }
    // The board arrow marks the selected, already-played move, never the next ply's engine suggestion.
    const reviewBestMove=reviewPlayedMove;
    const promotionVisual=promotionRequest?(()=>{
      const file=promotionRequest.to.charCodeAt(0)-97;
      return {col:blackPerspective?7-file:file};
    })():null;
    const ranks=blackPerspective?[1,2,3,4,5,6,7,8]:[8,7,6,5,4,3,2,1];
    const files=blackPerspective?[7,6,5,4,3,2,1,0]:[0,1,2,3,4,5,6,7];
    ranks.forEach((rank,rowIndex)=>files.forEach((file,columnIndex)=>{
      const sq=squareNames[file]+rank;
      const p=displayGame.get(sq);
      const legal=selected?displayGame.moves({square:selected,verbose:true}).some(m=>m.to===sq):false;
      rows.push(<button key={sq} className={`square ${(rank+file)%2===0?"light":"dark"} ${selected===sq?"selected":""} ${legal?"legal":""} ${checkedKing===sq?"in-check":""} ${checkWarningSquare===sq?"check-warning":""}`} onClick={()=>{
        if(!interactive||roomReviewActive)return;
        if(page==="room"){
          const myColor=room?.host?.id===user?.id?"w":"b";
          if(displayGame.turn()!==myColor)return;
          if(selected){
            const m=displayGame.moves({square:selected,verbose:true}).find(x=>x.to===sq);
            if(m)requestBoardMove(selected,sq);
            else if(p&&p.color===myColor){
              if(displayGame.isCheck()&&!displayGame.moves({square:sq,verbose:true}).length)flashCheckWarning(displayGame);
              setSelected(sq);
            }else{
              if(displayGame.isCheck())flashCheckWarning(displayGame);
              setSelected(null);
            }
          }else if(p&&p.color===myColor){
            if(displayGame.isCheck()&&!displayGame.moves({square:sq,verbose:true}).length)flashCheckWarning(displayGame);
            setSelected(sq);
          }else if(displayGame.isCheck())flashCheckWarning(displayGame);
        }else clickSquare(sq);
      }} onContextMenu={e=>{if(page==="room")e.preventDefault();}} onMouseDown={e=>{if(page==="room"&&e.button===2){e.preventDefault();roomPlanDragRef.current=sq;}}} onMouseUp={e=>{if(page==="room"&&e.button===2&&roomPlanDragRef.current){e.preventDefault();const from=roomPlanDragRef.current;roomPlanDragRef.current=null;if(from!==sq)setRoomPlanArrows(items=>[...items,{from,to:sq,id:Date.now()+Math.random()}]);}}} aria-label={sq}>
        {p&&!(pieceFlight&&(pieceFlight.from===sq||pieceFlight.to===sq))&&<ChessPiece code={p.color+p.type} className={p.color==="w"?"white-piece":"black-piece"}/>}
        {(page==="room"&&room?.status==="finished"||page==="game"||page==="local")&&p?.type==="k"&&(()=>{
          const isRoom=page==="room";
          const isCheckmate=isRoom?displayGame.isCheckmate():game.isCheckmate();
          const isDraw=isRoom?room.result==="draw":game.isDraw();
          const winnerColor=isRoom?(room.result==="white"?"w":room.result==="black"?"b":null):(isCheckmate?(game.turn()==="w"?"b":"w"):null);
          const loserColor=winnerColor?(winnerColor==="w"?"b":"w"):null;
          const finishReason=String(room?.finishReason||room?.endReason||room?.termination||room?.reason||room?.resultReason||room?.endedBy||"").toLowerCase();
          const isResignation=isRoom&&(finishReason.includes("resign")||finishReason.includes("terk")||finishReason.includes("forfeit")||finishReason.includes("abandon"));
          const resignedColor=room?.resignedColor==="white"?"w":room?.resignedColor==="black"?"b":room?.resignedByColor==="white"?"w":room?.resignedByColor==="black"?"b":room?.resignedByColor||(room?.resignedBy?(room.resignedBy===room.host?.id?"w":room.resignedBy===room.guest?.id?"b":null):null)||loserColor;
          const marker=isDraw?"½":isCheckmate&&p.color===(isRoom?loserColor:game.turn())?"#":isResignation&&p.color===resignedColor?"🚩":winnerColor&&p.color===winnerColor?"♛":null;
          if(!marker)return null;
          const markerClass=marker==="½"?"draw":marker==="#"?"mate":marker==="🚩"?"resigned":"winner";
          const label=marker==="½"?"Beraberlik":marker==="#"?"Şah mat":marker==="🚩"?"Maçı terk etti":"Kazanan";
          return <span className={"game-result-flag "+markerClass} aria-label={label} title={label}>{marker}</span>;
        })()}
        {replayReviewActive&&reviewBadgeSquare===sq&&playedReviewGrade&&<span aria-label={playedReviewGrade.label+" hamlesi"} title={playedReviewGrade.label} className={"review-piece-grade "+reviewGradeClass(playedReviewGrade.label)}>{playedReviewGrade.symbol||({"En iyi":"★","İyi":"✓","Kitabî":"▤","Kazanma fırsatı kaçtı":"×","Mat fırsatı kaçtı":"×"}[playedReviewGrade.label]||"·")}</span>}
        {columnIndex===0&&<small className="rank">{rank}</small>}
        {rowIndex===7&&<small className="file">{squareNames[file]}</small>}
      </button>);
    }));
    let flightStyle=null;
    if(pieceFlight){
      const toVisual=square=>{
        const file=square.charCodeAt(0)-97, rank=Number(square[1]);
        return blackPerspective?{col:7-file,row:rank-1}:{col:file,row:8-rank};
      };
      const from=toVisual(pieceFlight.from),to=toVisual(pieceFlight.to);
      flightStyle={
        left:`${from.col*12.5}%`,
        top:`${from.row*12.5}%`,
        "--flight-x":`${(to.col-from.col)*100}%`,
        "--flight-y":`${(to.row-from.row)*100}%`
      };
    }
    return <div className="board-with-evaluation">
      <div className="evaluation-bar" role="img" aria-label={evaluationLabel}>
        <div className="evaluation-white" style={{height:`${evaluationWhitePercent}%`}}></div>
        <div className="evaluation-black"></div>
      </div>
      <div className="board-and-score">
        <div className={"chessboard "+(user?.equipped?.board||"")+" "+(typeof user?.equipped?.pieces==="string"?"pieces-black-"+user.equipped.pieces.replace(/^pieces-/,""):"")+" "+(user?.equipped?.pieces?.white?"pieces-white-"+user.equipped.pieces.white.replace(/^pieces-/,""):"")+" "+(user?.equipped?.pieces?.black?"pieces-black-"+user.equipped.pieces.black.replace(/^pieces-/,""):"")+" "+(page==="room"?"ftb-unified-board":"")}>{rows}{page==="room"&&roomPlanArrows.length>0&&<svg className="room-plan-overlay" viewBox="0 0 800 800" aria-hidden="true">{roomPlanArrows.map(a=>{const pos=sq=>{const f=sq.charCodeAt(0)-97,r=Number(sq[1]);return blackPerspective?{x:(7-f)*100+50,y:(r-1)*100+50}:{x:f*100+50,y:(8-r)*100+50};};const from=pos(a.from),to=pos(a.to);const dx=to.x-from.x,dy=to.y-from.y,len=Math.hypot(dx,dy)||1,ux=dx/len,uy=dy/len,px=-uy,py=ux,head=25,half=18,bx=to.x-ux*head,by=to.y-uy*head;return <g key={a.id} opacity=".84"><line x1={from.x} y1={from.y} x2={bx} y2={by} stroke="#f5a623" strokeWidth="10" strokeLinecap="round"/><polygon points={`${to.x},${to.y} ${bx+px*half},${by+py*half} ${bx-px*half},${by-py*half}`} fill="#f5a623"/></g>;})}</svg>}{reviewBestMove&&<svg className="review-bestmove-overlay" viewBox="0 0 800 800" aria-label="Stockfish en iyi hamle önerisi"><defs><marker id="review-bestmove-arrow" markerWidth="5" markerHeight="5" refX="4" refY="2.5" orient="auto"><path d="M0 0 L5 2.5 L0 5 Z" fill="#20b77a"/></marker></defs>{(()=>{const pos=sq=>{const file=sq.charCodeAt(0)-97,rank=Number(sq[1]);return blackPerspective?{x:(7-file)*100+50,y:(rank-1)*100+50}:{x:file*100+50,y:(8-rank)*100+50};};const from=pos(reviewBestMove.from),to=pos(reviewBestMove.to);const dx=to.x-from.x,dy=to.y-from.y,len=Math.hypot(dx,dy)||1,ux=dx/len,uy=dy/len;const start={x:from.x+ux*24,y:from.y+uy*24},end={x:to.x-ux*37,y:to.y-uy*37};return <g opacity=".78"><line x1={start.x} y1={start.y} x2={end.x} y2={end.y} stroke="#20b77a" strokeWidth="8" strokeLinecap="round" markerEnd="url(#review-bestmove-arrow)"/><circle cx={from.x} cy={from.y} r="10" fill="#20b77a" opacity=".22"/></g>;})()}</svg>}{pieceFlight&&<div key={pieceFlight.id} className={`piece-flight ${pieceFlight.phase}`} style={flightStyle}><ChessPiece code={pieceFlight.piece} className={pieceFlight.piece[0]==="w"?"white-piece":"black-piece"}/></div>}
          {promotionRequest&&promotionVisual&&<div className="promotion-board-picker" style={{left:promotionVisual.col*12.5+"%"}} role="group" aria-label="Terfi edecek taşı seç">
            {[
              ["q","Vezir"],["r","Kale"],["b","Fil"],["n","At"]
            ].map(([type,label])=><button type="button" key={type} title={label} aria-label={label} onClick={()=>finishPromotion(type)}>
              <ChessPiece code={promotionRequest.color+type} className={promotionRequest.color==="w"?"white-piece":"black-piece"}/>
              <small>{label}</small>
            </button>)}
          </div>}
        </div>
        <div className="evaluation-caption"><b>{evaluationLabel}</b><span>Derinlik {engineEvaluation?.depth||"—"}</span></div>
      </div>
    </div>;
  }
  const evaluationCp=engineEvaluation?.whiteScore??0;
  const evaluationWhitePercent=Math.max(4,Math.min(96,50+Math.max(-500,Math.min(500,evaluationCp))/10));
  const evaluationLabel=engineEvaluation?.mate!==null&&engineEvaluation?.mate!==undefined
    ? (engineEvaluation.mate===0?"Mat":`Mat ${Math.abs(engineEvaluation.mate)}`)
    : engineEvaluation? `${evaluationCp>=0?"+":""}${(evaluationCp/100).toFixed(1)}` : "Analiz bekleniyor";
  const status=displayGame.isCheckmate()?"Şah mat":displayGame.isDraw()?"Berabere":displayGame.isCheck()?"Şah!":(displayGame.turn()==="w"?"Beyaz":"Siyah")+" oynuyor";
  const isRoomSpectator=page==="room"&&!!room?.guest&&room?.host?.id!==user?.id&&room?.guest?.id!==user?.id;
  const boardResultMessage=page==="room"&&room?.status==="finished"
    ? room.unrated?"Erken terk — maç sayılmadı.":room.result==="draw"?"Berabere!":(()=>{
        const winnerColor=room.result==="white"?"w":"b";
        const winner=winnerColor==="w"?room.host:room.guest;
        return winner?.id===user?.id?"Sen kazandın!":(winner?.username||"Rakibin")+" kazandı!";
      })()
    : (page==="game"||page==="local")&&game.isGameOver()
      ? game.isCheckmate()
        ? page==="game"?(game.turn()==="b"?"Sen kazandın!":"Bilgisayar kazandı!"):(game.turn()==="w"?"Siyah kazandı!":"Beyaz kazandı!")
        : "Berabere!"
      : null;
  return <div className="app-shell">
    {holidayBannerVisible&&<div className="holiday-2027-decoration"><button type="button" className="holiday-2027-close" aria-label="Yılbaşı dekorunu kapat" title="Kapat" onClick={()=>setHolidayBannerVisible(false)}>×</button><div className="holiday-garland">✦ ❄ ✧ ❄ ✦</div><div className="holiday-tree">🎄</div><div className="holiday-year">HAPPY NEW YEAR <b>2027</b></div><div className="holiday-sparkles">✧　✦　❄</div></div>}
    <aside className="sidebar">
      <div className="brand"><div className="brand-icon">♟</div><div><b>ftbChess</b><small>PLAY • THINK • WIN</small></div></div>
      <nav>
        <button className={page==="home"?"active":""} onClick={()=>setPage("home")}>⌂ <span>Ana sayfa</span></button>
        {user&&siteInfo.profileEnabled!==false&&<button className={page==="profile"?"active":""} onClick={()=>setPage("profile")}>🌸 <span>Profil</span></button>}
        <button className={page==="discover"?"active":""} onClick={()=>setPage("discover")}>✧ <span>Keşfet & Gelişim</span></button>
        <button className={page==="puzzle"?"active":""} onClick={openDailyPuzzle}>♛ <span>Günün bulmacası</span></button>
        <button className={page==="achievements"?"active":""} onClick={loadAchievements}>🏅 <span>Başarımlar</span></button>
        {siteInfo.practiceEnabled!==false&&<button className={page==="practice"?"active":""} onClick={()=>setPage("practice")}>✦ <span>Pratik alanı</span></button>}
        {siteInfo.aiEnabled!==false&&<button onClick={()=>setPage("bots")}>♟ <span>Bilgisayara karşı</span></button>}
        {siteInfo.onlineGamesEnabled!==false&&<button onClick={()=>setPage("online")}>◎ <span>Online 1v1</span></button>}
        <button onClick={startLocal}>▦ <span>Çevrimdışı 1v1</span></button>
        {siteInfo.leaderboardEnabled!==false&&<button onClick={showLeaderboard}>♜ <span>Sıralama</span></button>}
        {siteInfo.friendsEnabled!==false&&<button onClick={loadFriends}>♧ <span>Arkadaşlar</span></button>}
        <button className={page==="news"?"active":""} onClick={()=>loadNews(true)}>📰 <span>Haberler</span>{unreadNews&&<i className="news-unread-dot"/>}</button>
        <button className={page==="community"?"active":""} onClick={loadCommunity}>🌐 <span>Topluluk</span></button>
        <button className={page==="tournaments"?"active":""} onClick={()=>setPage("tournaments")}>🏆 <span>Turnuvalar</span></button>
        <button className={page==="market"?"active":""} onClick={loadMarket}>🛍 <span>Market</span></button>
        <button onClick={showHistory}>◷ <span>Maç geçmişi</span></button>
      </nav>
      <button className="sidebar-report-button" onClick={()=>{if(!token){setNotice("Hata bildirmek için önce hesabına giriş yap.");setAuthMode("login");setPage("auth");}else{setBugReportError("");setBugReportOpen(true);}}}>⚑ <span>Hata bildir</span></button>
      <div className="sidebar-bottom">
        <button onClick={()=>setTheme(theme==="dark"?"light":"dark")}>◐ <span>{theme==="dark"?"Açık tema":"Koyu tema"}</span></button>
        {user?(siteInfo.profileEnabled!==false?<div className="user-card">{renderPlayerAvatar(user,"♟","sidebar-avatar")}<div className="user-info"><b>{user.username}</b><small>{user.rating} ELO {user.membership?.tier?("· ftb "+(user.membership.tier==="premium"?"Premium":"Pro")):""}</small></div><button className="logout" onClick={logout}>↪</button></div>:<button onClick={logout}>↪ <span>Çıkış yap</span></button>):<button onClick={()=>{setAuthMode("login");setPage("auth")}}>⇥ <span>Giriş yap</span></button>}
      </div>
    </aside>
    <main className="main-content">
      <header className="topbar"><div><span className="eyebrow">SATranç PLATFORMU</span><h2>{page==="admin"||page==="admin-login"?"ftbChess yönetici paneli":page==="news"?"Haberler":page==="community"?"Topluluk":page==="tournaments"?"Turnuvalar":page==="market"?"ftbChess Market":page==="achievements"?"Başarımlar":page==="puzzle"?"Günün Bulmacası":page==="profile"?"Profilim":page==="home"?"Ana sayfa":page==="auth"?"Hesap":page==="practice"?"Pratik alanı":page==="online"?"Online oyun":page==="room"?(isRoomSpectator?"Maç izleniyor":"Oyun odası"):page==="leaderboard"?"Oyuncu sıralaması":page==="friends"?"Arkadaşlar":page==="history"?"Maç geçmişi":page==="discover"?"Keşfet & Gelişim":page==="training"?"Taş alıştırması":"Satranç tahtası"}</h2></div><div className="top-actions"><label className="language-switcher" title="Arayüz dili" data-ftb-no-translate><span aria-hidden="true">🌐</span><select aria-label="Arayüz dili" value={language} onChange={event=>setLanguage(event.target.value)}>{LANGUAGES.map(item=><option key={item.code} value={item.code}>{item.name}</option>)}</select></label><span className="server-status"><i/> Sistem hazır</span>{page==="admin"?<button className="secondary small" onClick={adminLogout}>Yönetici çıkış</button>:user?<div className="top-user">{user.username}<span>{user.rating} ELO · 🪙 {(user.coins||0).toLocaleString("tr-TR")} {user.membership?.tier?("· ftb "+(user.membership.tier==="premium"?"Premium":"Pro")):""}</span></div>:<button className="primary small" onClick={()=>setPage("auth")}>Giriş / Kayıt</button>}</div></header>
      {error&&<div className="alert error">{error}<button onClick={()=>setError("")}>×</button></div>}
      {notice&&<div className="alert success">{notice}<button onClick={()=>setNotice("")}>×</button></div>}
      {siteInfo.maintenanceMode&&page!=="admin"&&page!=="admin-login"&&<div className="site-announcement maintenance-announcement">ftbChess şu anda bakım modunda. Lütfen daha sonra tekrar dene.</div>}
      {siteInfo.announcementEnabled&&siteInfo.announcement&&<div className="site-announcement">{siteInfo.announcement}</div>}
      {page==="home"&&siteInfo.welcomeMessage&&<div className="site-announcement">{siteInfo.welcomeMessage}</div>}
      {page==="admin-login"&&<div className="center-page"><form className="panel admin-login-panel" onSubmit={adminLogin}><span className="eyebrow">ÖZEL ERİŞİM</span><h2>Yönetici girişi</h2><p>Bu alan yalnızca site yöneticisi içindir.</p><label>Yönetici şifresi<input type="password" autoComplete="current-password" value={adminPassword} onChange={e=>setAdminPassword(e.target.value)} placeholder="Şifre" required/></label>{adminMessage&&<p className="admin-message error-text">{adminMessage}</p>}<button className="primary full" type="submit" disabled={adminLoading}>{adminLoading?"Kontrol ediliyor…":"Panele giriş yap →"}</button></form></div>}
      {page==="admin"&&<div className="page admin-page">
        <section className="admin-hero"><div><span className="eyebrow">YÖNETİM MERKEZİ</span><h2>ftbChess kontrol merkezi</h2><p>Oyuncuları, maçları, ziyaretçileri ve sitenin çalışma ayarlarını buradan yönet.</p></div><button className="secondary" onClick={loadAdminUsers} disabled={adminLoading}>↻ Tüm verileri yenile</button></section>
        <nav className="admin-tabs">
          {[["overview","Genel bakış"],["activity","Canlı hareketler"],["players","Oyuncular"],["matches","Maçlar"],["reports","Hata bildirimleri"],["news","Haberler"],["tournaments","Turnuvalar"],["economy","Ekonomi & Market"],["tools","Toplu işlemler"],["settings","Site ayarları"],["backup","Yedekleme"],["security","Güvenlik"],["logs","İşlem kayıtları"]].map(([key,label])=><button key={key} className={adminTab===key?"active":""} onClick={()=>{setAdminTab(key);if(key==="reports")loadAdminBugReports();}}>{label}{key==="reports"&&adminBugReports.some(item=>item.status==="new")&&<i className="admin-report-unread">{adminBugReports.filter(item=>item.status==="new").length}</i>}</button>)}
        </nav>
        {adminMessage&&<p className="admin-message">{adminMessage}</p>}
        {adminTab==="overview"&&<div className="admin-section">
          <div className="admin-stat-grid">
            <div className="admin-stat-card"><small>Tekil ziyaretçi</small><strong>{adminOverview?.stats?.uniqueVisitors??0}</strong><span>{adminOverview?.stats?.pageViews??0} sayfa görüntüleme</span></div>
            <div className="admin-stat-card"><small>Kayıtlı oyuncu</small><strong>{adminOverview?.stats?.totalUsers??adminUsers.length}</strong><span>Son 7 günde +{adminOverview?.stats?.newUsers7d??0}</span></div>
            <div className="admin-stat-card"><small>Şu an çevrimiçi</small><strong>{adminOverview?.stats?.onlineUsers??0}</strong><span>Giriş yapmış oyuncular</span></div>
            <div className="admin-stat-card"><small>Devam eden maç</small><strong>{adminOverview?.stats?.liveMatches??0}</strong><span>{adminOverview?.stats?.waitingRooms??0} bekleyen oda</span></div>
            <div className="admin-stat-card"><small>Toplam maç</small><strong>{adminOverview?.stats?.totalMatches??0}</strong><span>Kaydedilmiş maçlar</span></div>
            <div className="admin-stat-card"><small>Yasaklı hesap</small><strong>{adminOverview?.stats?.bannedUsers??0}</strong><span>{adminOverview?.stats?.activeUsers??0} aktif oyuncu</span></div>
            <div className="admin-stat-card"><small>Toplam galibiyet</small><strong>{adminOverview?.stats?.totalWins??0}</strong><span>Oyuncu istatistiklerinden</span></div>
            <div className="admin-stat-card"><small>Toplam mağlubiyet</small><strong>{adminOverview?.stats?.totalLosses??0}</strong><span>Oyuncu istatistiklerinden</span></div>
            <div className="admin-stat-card"><small>Toplam beraberlik</small><strong>{adminOverview?.stats?.totalDraws??0}</strong><span>Oyuncu istatistiklerinden</span></div>
            <div className="admin-stat-card"><small>Ortalama ELO</small><strong>{adminOverview?.stats?.averageRating??0}</strong><span>Oyuncu ortalaması</span></div>
            <div className="admin-stat-card"><small>En yüksek ELO</small><strong>{adminOverview?.stats?.highestRating??0}</strong><span>En iyi puan</span></div>
            <div className="admin-stat-card"><small>En düşük ELO</small><strong>{adminOverview?.stats?.lowestRating??0}</strong><span>En düşük puan</span></div>
            <div className="admin-stat-card"><small>Son 30 günde kayıt</small><strong>{adminOverview?.stats?.newUsers30d??0}</strong><span>Yeni hesaplar</span></div>
            <div className="admin-stat-card"><small>Turnuvalar</small><strong>{adminOverview?.stats?.tournamentCount??0}</strong><span>Oluşturulmuş turnuva</span></div>
          </div>
          <div className="admin-two-column">
            {adminSettings.showOnlinePlayers!==false&&<section className="admin-box"><div className="admin-box-heading"><div><h3>Şu an çevrimiçi oyuncular</h3><small>15 saniyede bir yenilenir</small></div><b>{adminOverview?.onlinePlayers?.length||0}</b></div>
              {(adminOverview?.onlinePlayers||[]).map(player=><div className="admin-live-row" key={player.id}><span className="admin-live-dot"/><b>{player.username}</b><small>Çevrimiçi</small></div>)}
              {!adminOverview?.onlinePlayers?.length&&<p className="muted">Şu anda bağlı oyuncu yok.</p>}
            </section>}
            <section className="admin-box"><div className="admin-box-heading"><div><h3>Aktif odalar</h3><small>Bekleyen ve oynanan odalar</small></div><b>{adminOverview?.activeRooms?.length||0}</b></div>
              {(adminOverview?.activeRooms||[]).map(room=><div className="admin-live-row" key={room.code}><b>{room.code}</b><span>{room.host} {room.guest?"vs "+room.guest:"· rakip bekliyor"}</span><small>{room.status==="playing"?"Maçta":"Bekliyor"}</small><button className="danger-button admin-room-close" disabled={adminLoading} onClick={()=>adminCloseRoom(room)}>Kapat</button></div>)}
              {!adminOverview?.activeRooms?.length&&<p className="muted">Aktif oda yok.</p>}
            </section>
          </div>
          <div className="admin-two-column">
            <section className="admin-box"><h3>Son kayıt olan oyuncular</h3>{(adminOverview?.recentUsers||[]).map(player=><div className="admin-list-row" key={player.id}><b>{player.username}</b><span>{player.rating} ELO</span><small>{player.createdAt?new Date(player.createdAt).toLocaleDateString("tr-TR"):"-"}</small></div>)}{!adminOverview?.recentUsers?.length&&<p className="muted">Henüz oyuncu yok.</p>}</section>
            <section className="admin-box"><h3>Son tamamlanan maçlar</h3>{(adminOverview?.recentMatches||[]).map(match=><div className="admin-list-row" key={match.id}><b>{match.white?.username||"?"} - {match.black?.username||"?"}</b><span>{match.result==="draw"?"Berabere":match.result==="white"?match.white?.username+" kazandı":match.black?.username+" kazandı"}</span><small>{match.endedAt?new Date(match.endedAt).toLocaleDateString("tr-TR"):"-"}</small></div>)}{!adminOverview?.recentMatches?.length&&<p className="muted">Henüz maç kaydı yok.</p>}</section>
          </div>
          <section className="admin-box"><div className="admin-box-heading"><div><h3>Son 14 günün ziyaretleri</h3><small>Her gün için sayfa görüntüleme / tekil ziyaretçi</small></div></div>
            <div className="admin-daily-list">{(adminOverview?.daily||[]).map(day=><div className="admin-daily-row" key={day.date}><span>{new Date(day.date+"T00:00:00").toLocaleDateString("tr-TR",{day:"2-digit",month:"short"})}</span><div><i style={{width:Math.max(3,Math.min(100,day.views/Math.max(1,...(adminOverview?.daily||[]).map(item=>item.views))*100))+"%"}}/></div><b>{day.views}</b><small>{day.uniqueVisitors} kişi</small></div>)}
              {!adminOverview?.daily?.length&&<p className="muted">Ziyaret verisi henüz oluşmadı. Sayaç bu özellik eklendikten sonra işlemeye başlar.</p>}
            </div>
          </section>
        </div>}
        {adminTab==="players"&&<div className="admin-section">
          <form className="admin-box admin-create-user" onSubmit={adminCreateUser}><h3>Yönetici olarak yeni oyuncu hesabı aç</h3><div className="admin-form-grid"><label>Kullanıcı adı<input minLength="3" maxLength="18" required value={newAdminUser.username} onChange={e=>setNewAdminUser(v=>({...v,username:e.target.value}))}/></label><label>E-posta <span className="muted">(isteğe bağlı)</span><input type="email" value={newAdminUser.email} onChange={e=>setNewAdminUser(v=>({...v,email:e.target.value}))}/></label><label>Geçici şifre<input type="password" minLength="8" required value={newAdminUser.password} onChange={e=>setNewAdminUser(v=>({...v,password:e.target.value}))}/></label></div><button className="primary" disabled={adminLoading}>Hesap oluştur</button></form>
          <div className="admin-toolbar"><label>Oyuncu ara<input value={adminSearch} onChange={e=>setAdminSearch(e.target.value)} placeholder="Kullanıcı adı veya e-posta…"/></label><label>Durum<select value={adminUserStatusFilter} onChange={e=>setAdminUserStatusFilter(e.target.value)}><option value="all">Tüm hesaplar</option><option value="active">Aktif</option><option value="banned">Yasaklı</option></select></label><label>Sıralama<select value={adminUserSort} onChange={e=>setAdminUserSort(e.target.value)}><option value="rating-desc">En yüksek ELO</option><option value="rating-asc">En düşük ELO</option><option value="newest">En yeni hesap</option><option value="oldest">En eski hesap</option><option value="wins">En çok galibiyet</option><option value="last-login-desc">Son giriş (yeniden eskiye)</option><option value="last-login-asc">Son giriş (eskiden yeniye)</option></select></label><label>Ban sebebi<input value={adminBanReason} onChange={e=>setAdminBanReason(e.target.value)} maxLength={300}/></label><div className="admin-count">{adminUsers.length} oyuncu</div></div>
          <div className="admin-bulk-actions"><label><input type="checkbox" checked={adminUsers.length>0&&adminUsers.filter(player=>player.username.toLowerCase().includes(adminSearch.trim().toLowerCase())).every(player=>selectedAdminUsers.includes(player.id))} onChange={e=>setSelectedAdminUsers(e.target.checked?adminUsers.filter(player=>player.username.toLowerCase().includes(adminSearch.trim().toLowerCase())).map(player=>player.id):[])} /> Filtrelenenleri seç</label><span>{selectedAdminUsers.length} seçili</span><button className="danger-button" disabled={adminLoading||!selectedAdminUsers.length} onClick={()=>adminBulkBan(true)}>Seçilileri banla</button><button className="secondary" disabled={adminLoading||!selectedAdminUsers.length} onClick={()=>adminBulkBan(false)}>Seçililerin banını kaldır</button></div>
          <div className="admin-player-list">{adminUsers.filter(player=>(player.username+" "+(player.email||"")).toLowerCase().includes(adminSearch.trim().toLowerCase())&&(adminUserStatusFilter==="all"||(adminUserStatusFilter==="banned"?player.banned:!player.banned))).sort((a,b)=>adminUserSort==="rating-asc"?a.rating-b.rating:adminUserSort==="newest"?(Date.parse(b.createdAt)||0)-(Date.parse(a.createdAt)||0):adminUserSort==="oldest"?(Date.parse(a.createdAt)||0)-(Date.parse(b.createdAt)||0):adminUserSort==="wins"?(b.wins||0)-(a.wins||0):adminUserSort==="last-login-desc"?(Date.parse(b.lastLoginAt)||0)-(Date.parse(a.lastLoginAt)||0):adminUserSort==="last-login-asc"?(Date.parse(a.lastLoginAt)||0)-(Date.parse(b.lastLoginAt)||0):b.rating-a.rating).map(player=><div className="admin-player-row" key={player.id}>
            <label className="admin-player-select"><input type="checkbox" checked={selectedAdminUsers.includes(player.id)} onChange={e=>setSelectedAdminUsers(ids=>e.target.checked?[...ids,player.id]:ids.filter(id=>id!==player.id))}/></label>
            <div className="admin-player-info"><b>{player.username}</b><small>{player.email||"E-posta bilgisi yok"} · {player.wins}G {player.losses}M {player.draws}B · 🪙 {Number(player.coins||0).toLocaleString("tr-TR")} Coin · {player.membership?.tier?("ftb "+player.membership.tier):"Ücretsiz"}</small><small>Kayıt: {player.createdAt?new Date(player.createdAt).toLocaleDateString("tr-TR"):"-"}</small><small>Son giriş: {player.lastLoginAt?new Date(player.lastLoginAt).toLocaleString("tr-TR"):"Henüz giriş yapmadı"}</small><span className={player.banned?"admin-status banned":"admin-status"}>{player.banned?"Yasaklı":"Aktif"}</span></div>
            <div className="admin-player-rating"><label>ELO<input type="number" min="0" max="100000" value={adminRatings[player.id]??player.rating} onChange={e=>setAdminRatings(values=>({...values,[player.id]:e.target.value}))}/></label><button className="secondary" disabled={adminLoading} onClick={()=>adminSaveRating(player)}>ELO kaydet</button></div>
            <div className="admin-player-actions"><button className="secondary" disabled={adminLoading} onClick={()=>adminEditProfile(player)}>Profili düzenle</button><button className="secondary" disabled={adminLoading} onClick={()=>adminEditStats(player)}>İstatistikleri düzenle</button><button className="secondary" disabled={adminLoading} onClick={()=>adminPlayerTool(player,"message")}>Özel mesaj</button><button className="secondary" disabled={adminLoading} onClick={()=>adminPlayerTool(player,"kick")}>Oturumu kapat</button><button className="secondary" disabled={adminLoading} onClick={()=>adminPlayerTool(player,"reset-password")}>Şifre yenile</button><button className={player.banned?"secondary":"danger-button"} disabled={adminLoading} onClick={()=>adminPlayerAction(player,player.banned?"unban":"ban")}>{player.banned?"Yasağı kaldır":"Banla"}</button><button className="secondary" disabled={adminLoading} onClick={()=>adminResetStats(player)}>İstatistikleri sıfırla</button><button className="danger-button" disabled={adminLoading} onClick={()=>adminDeleteUser(player)}>Hesabı sil</button></div>
          </div>)}
          {!adminUsers.length&&<p className="muted">{adminLoading?"Yükleniyor…":"Oyuncu listesi boş."}</p>}
          {adminUsers.length>0&&!adminUsers.some(player=>(player.username+" "+(player.email||"")).toLowerCase().includes(adminSearch.trim().toLowerCase()))&&<p className="muted">Aramana uygun oyuncu bulunamadı.</p>}
          </div>
        </div>}
        {adminTab==="economy"&&<div className="admin-section">
          <section className="admin-box"><h3>Coin ve turnuva ödülleri</h3><div className="admin-form-grid">
            {[[ "winReward","Online galibiyet" ],["drawReward","Beraberlik" ],["lossReward","Mağlubiyet" ],["firstPrize","Turnuva 1." ],["secondPrize","Turnuva 2." ],["thirdPrize","Turnuva 3." ],["fourthPrize","Turnuva 4." ],["fifthPrize","Turnuva 5." ],["streak3Reward","3 galibiyet serisi" ],["streak5Reward","5 galibiyet serisi" ],["streak10Reward","10 galibiyet serisi" ]].map(([key,label])=><label key={key}>{label} · Coin<input type="number" min="0" value={adminEconomy.settings?.[key]??0} onChange={e=>setAdminEconomy(v=>({...v,settings:{...v.settings,[key]:Number(e.target.value)}}))}/></label>)}
          </div><div className="admin-form-grid">{(adminEconomy.settings?.dailyRewards||[40,60,80,100,140,180,250]).map((value,index)=><label key={index}>{index+1}. gün günlük ödülü · Coin<input type="number" min="0" value={value} onChange={e=>setAdminEconomy(v=>({...v,settings:{...v.settings,dailyRewards:(v.settings.dailyRewards||[40,60,80,100,140,180,250]).map((item,i)=>i===index?Number(e.target.value):item)}}))}/></label>)}</div><button className="primary" onClick={saveAdminEconomy}>Ödül ayarlarını kaydet</button></section>
          <form className="admin-box" onSubmit={adminGrantCoins}><h3>Oyuncuya Coin ekle / çıkar</h3><div className="admin-form-grid"><label>Oyuncu<select required value={economyGrant.userId} onChange={e=>setEconomyGrant(v=>({...v,userId:e.target.value}))}><option value="">Oyuncu seç</option>{adminEconomy.users.map(player=><option key={player.id} value={player.id}>{player.username} · {player.coins} Coin</option>)}</select></label><label>Miktar · eksi değer Coin çıkarır<input type="number" required value={economyGrant.amount} onChange={e=>setEconomyGrant(v=>({...v,amount:Number(e.target.value)}))}/></label></div><button className="primary">Bakiyeyi güncelle</button></form>
          <form className="admin-box" onSubmit={adminCreateMarketProduct}><h3>Market ürünü ekle</h3><div className="admin-form-grid"><label>Ürün adı<input required value={newMarketProduct.name} onChange={e=>setNewMarketProduct(v=>({...v,name:e.target.value}))}/></label><label>Kategori<select value={newMarketProduct.category} onChange={e=>setNewMarketProduct(v=>({...v,category:e.target.value}))}><option value="avatar">Profil fotoğrafı</option><option value="frame">Profil çerçevesi</option><option value="board">Tahta teması</option><option value="pieces">Taş seti</option><option value="effect">Oyun efekti</option></select></label><label>Fiyat<input type="number" min="0" value={newMarketProduct.price} onChange={e=>setNewMarketProduct(v=>({...v,price:Number(e.target.value)}))}/></label><label>Simge<input value={newMarketProduct.icon} onChange={e=>setNewMarketProduct(v=>({...v,icon:e.target.value}))}/></label></div><label>Açıklama<input value={newMarketProduct.description} onChange={e=>setNewMarketProduct(v=>({...v,description:e.target.value}))}/></label><button className="primary">Ürünü ekle</button></form>
          <section className="admin-box"><h3>Market kataloğu</h3>{adminEconomy.products.map(product=><div className="admin-list-row" key={product.id}><b>{product.icon} {product.name}</b><span>{product.price.toLocaleString("tr-TR")} Coin</span><button className="secondary" onClick={()=>adminSaveMarketProduct(product)}>Fiyatı değiştir</button><button className="secondary" onClick={()=>adminToggleMarketProduct(product)}>{product.active===false?"Yayına al":"Satıştan kaldır"}</button></div>)}</section>
          <section className="admin-box"><h3>Son Coin hareketleri</h3>{adminEconomy.transactions.slice(0,80).map(tx=><div className="admin-list-row" key={tx.id}><b>{tx.username}</b><span>{tx.amount>0?"+":""}{tx.amount} Coin</span><small>{tx.type} · {new Date(tx.createdAt).toLocaleString("tr-TR")}</small></div>)}</section>
        </div>}
        {adminTab==="news"&&<div className="admin-section">
          <form className="admin-box social-admin-form" onSubmit={publishNews}>
            <h3>Yeni haber yayınla</h3>
            <label>Haber başlığı<input maxLength="120" required value={newsDraft.title} onChange={e=>setNewsDraft(v=>({...v,title:e.target.value}))} placeholder="Örn. ftbChess'e yeni özellikler geldi!"/></label>
            <label>Haber içeriği<textarea required rows="5" maxLength="5000" value={newsDraft.body} onChange={e=>setNewsDraft(v=>({...v,body:e.target.value}))} placeholder="Haberin detaylarını yaz..."/></label>
            <label>Kapak fotoğrafı (isteğe bağlı)<input type="file" accept="image/png,image/jpeg,image/webp,image/gif" onChange={async e=>{try{const image=await readImageFile(e.target.files?.[0]);setNewsDraft(v=>({...v,image}));}catch(err){setAdminMessage(err.message);}}}/></label>
            {newsDraft.image&&<img className="social-image-preview" src={newsDraft.image} alt="Haber kapak önizlemesi"/>}
            <button className="primary" disabled={adminLoading}>Haberi yayınla</button>
          </form>
          <section className="admin-box"><h3>Yayınlanan haberler</h3>{newsItems.map(item=><div className="admin-list-row" key={item.id}><b>{item.title}</b><small>{new Date(item.createdAt).toLocaleString("tr-TR")}</small><button className="danger-button" onClick={()=>deleteNewsItem(item)}>Sil</button></div>)}{!newsItems.length&&<p className="muted">Henüz haber yok. Haberler yayınlandıkça burada listelenir.</p>}</section>
        </div>}
        {adminTab==="tournaments"&&<div className="admin-section">
          <form className="admin-box admin-tournament-create" onSubmit={adminCreateTournament}>
            <div><h3>Yeni turnuva oluştur</h3><p className="muted">Turnuva oluştur ve oyuncu kayıtlarını aç. Formatı ve kontenjanı belirle.</p></div>
            <label>Turnuva adı<input required minLength="3" maxLength="80" value={newTournament.name} onChange={e=>setNewTournament(v=>({...v,name:e.target.value}))} placeholder="Örn. ftbChess Haftalık Kupası"/></label>
            <div className="admin-form-grid"><label>Format<select value={newTournament.format} onChange={e=>setNewTournament(v=>({...v,format:e.target.value}))}><option value="swiss">İsviçre sistemi</option><option value="knockout">Eleme</option><option value="round-robin">Herkes birbiriyle</option></select></label><label>Oyuncu sınırı<input type="number" min="2" max="256" value={newTournament.maxPlayers} onChange={e=>setNewTournament(v=>({...v,maxPlayers:e.target.value}))}/></label></div>
            <button className="primary" disabled={adminLoading}>Turnuva oluştur</button>
          </form>
          {selectedTournamentId ? (() => {
            const t=(adminTournaments||[]).find(item=>item.id===selectedTournamentId);
            if(!t)return <section className="admin-box"><button className="secondary" onClick={()=>setSelectedTournamentId("")}>← Turnuva listesine dön</button><p className="muted">Turnuva bulunamadı.</p></section>;
            const prizes=adminEconomy?.settings||{};
            const prizeKeys=["firstPrize","secondPrize","thirdPrize","fourthPrize","fifthPrize"];
            const prizeLabels=["1. sıra","2. sıra","3. sıra","4. sıra","5. sıra"];
            return <div className="tournament-control-page">
              <div className="tournament-control-heading"><div><button className="secondary" onClick={()=>setSelectedTournamentId("")}>← Turnuvalar</button><span className="eyebrow">TURNUVA KONTROL MERKEZİ</span><h2>{t.name}</h2><p>{t.players?.length||0}/{t.maxPlayers} oyuncu · {t.format==="swiss"?"İsviçre sistemi":t.format==="knockout"?"Eleme":"Herkes birbiriyle"} · {({open:"Kayıt açık",closed:"Kapalı",live:"Devam ediyor",finished:"Tamamlandı"})[t.status]||t.status}</p></div><div className="tournament-control-actions">
                <button className="secondary" disabled={adminLoading} onClick={()=>adminTournamentAction(t,{status:"open"})}>Kayıtları aç</button>
                <button className="secondary" disabled={adminLoading} onClick={()=>adminTournamentAction(t,{status:"closed"})}>Kayıtları kapat</button>
                <button className="primary" disabled={adminLoading||t.status!=="open"||t.players?.length<2} onClick={()=>adminStartTournament(t)}>Turnuvayı başlat</button>
                <button className="secondary" disabled={adminLoading||t.status!=="live"} onClick={()=>adminGeneratePairings(t)}>Sonraki turu eşleştir</button>
                <button className="secondary" disabled={adminLoading} onClick={()=>adminTournamentAction(t,{status:"finished"})}>Turnuvayı bitir</button>
                <button className="danger-button" disabled={adminLoading} onClick={()=>adminTournamentAction(t,{},true)}>Turnuvayı sil</button>
              </div></div>
              <div className="tournament-control-stats"><div><small>Katılımcı</small><b>{t.players?.length||0} / {t.maxPlayers}</b></div><div><small>Tur sayısı</small><b>{t.rounds?.length||0}</b></div><div><small>Durum</small><b>{({open:"Kayıt açık",closed:"Kapalı",live:"Canlı",finished:"Bitti"})[t.status]||t.status}</b></div><div><small>Ödül durumu</small><b>{t.prizesDistributed?"Dağıtıldı":"Bekliyor"}</b></div></div>
              <section className="admin-box"><div className="admin-box-heading"><div><h3>Ödül dağılımı</h3><small>İlk beş oyuncuya verilecek Coin miktarlarını buradan düzenle.</small></div></div>
                <div className="tournament-prize-grid">{prizeKeys.map((key,i)=><label key={key}>{prizeLabels[i]}<input type="number" min="0" max="10000000" value={prizes[key]??[6000,4000,3000,2000,1500][i]} onChange={e=>setAdminEconomy(current=>({...current,settings:{...(current?.settings||{}),[key]:Number(e.target.value)}}))}/><small>Coin</small></label>)}</div>
                <div className="tournament-prize-footer"><b>Toplam: {prizeKeys.reduce((sum,key)=>sum+Number(prizes[key]??({firstPrize:6000,secondPrize:4000,thirdPrize:3000,fourthPrize:2000,fifthPrize:1500}[key])),0).toLocaleString("tr-TR")} Coin</b><button className="secondary" disabled={!adminEconomy||adminLoading} onClick={saveAdminEconomy}>Ödülleri kaydet</button><button className="primary" disabled={adminLoading||t.prizesDistributed||!(t.rounds||[]).some(r=>(r.pairings||[]).some(p=>p.result))} onClick={()=>adminAwardTournament(t)}>{t.prizesDistributed?"Ödüller dağıtıldı":"Ödülleri dağıt"}</button></div>
              </section>
              <section className="admin-box"><div className="admin-box-heading"><div><h3>Katılımcılar</h3><small>Oyuncuları görüntüle veya turnuvadan çıkar.</small></div><b>{t.players?.length||0}</b></div>
                <div className="tournament-player-list">{(t.players||[]).map(player=><div key={player.id}><span><b>{player.username}</b><small>{player.rating} ELO</small></span><button className="danger-button" disabled={adminLoading} onClick={()=>adminRemoveTournamentPlayer(t,player)}>Oyuncuyu çıkar</button></div>)}{!t.players?.length&&<p className="muted">Henüz katılımcı yok.</p>}</div>
              </section>
              <section className="admin-box"><div className="admin-box-heading"><div><h3>Turlar ve maç sonuçları</h3><small>Eşleşmeleri ve maç sonuçlarını bu ekrandan yönet.</small></div><b>{t.rounds?.length||0} tur</b></div>
                {(t.rounds||[]).map(round=><div className="tournament-round-card" key={round.number}><h4>Tur {round.number}</h4>{(round.pairings||[]).map(pairing=><div className="admin-pairing" key={pairing.id}><span>{pairing.white?.username||"?"} - {pairing.black?.username||"Bay"}</span><select value={pairing.result||"pending"} disabled={adminLoading} onChange={e=>adminPairingResult(t,pairing,e.target.value)}><option value="pending">Sonuç girilmedi</option><option value="white">Beyaz kazandı</option><option value="black">Siyah kazandı</option><option value="draw">Berabere</option></select></div>)}</div>)}
                {!t.rounds?.length&&<p className="muted">Turnuva başlatıldığında eşleşmeler burada görünecek.</p>}
              </section>
              <section className="admin-box"><h3>Final sıralaması</h3>{(t.finalStandings||[]).length?(t.finalStandings||[]).map(p=><div className="admin-list-row" key={p.id}><b>{p.place}. {p.username}</b><small>{p.points} puan</small></div>):<p className="muted">Sonuçlar kaydedilip ödüller dağıtıldığında sıralama burada görünür.</p>}</section>
            </div>;
          })() : <>
            <section className="admin-box"><div className="admin-box-heading"><div><h3>Turnuvalar</h3><small>Bir turnuvaya tıklayarak geniş yönetim ekranını aç.</small></div><b>{adminTournaments.length}</b></div>
              {(adminTournaments||[]).map(t=><div className="admin-tournament-row" key={t.id}><div><button className="tournament-open-link" onClick={()=>setSelectedTournamentId(t.id)}><b>{t.name}</b><small>{t.players?.length||0}/{t.maxPlayers} oyuncu · {t.rounds?.length||0} tur</small></button></div><span className={"admin-status "+(t.status==="open"?"":"banned")}>{({open:"Kayıt açık",closed:"Kapalı",live:"Devam ediyor",finished:"Tamamlandı"})[t.status]||t.status}</span><div className="admin-tournament-actions"><button className="primary" onClick={()=>setSelectedTournamentId(t.id)}>Turnuvayı yönet →</button></div></div>)}
              {!adminTournaments.length&&<p className="muted">Henüz turnuva oluşturulmadı.</p>}
            </section>
          </>}
        </div>}
        {adminTab==="tools"&&<div className="admin-section">
          <section className="admin-box"><h3>Toplu ELO yönetimi</h3><p className="muted">Tüm aktif oyuncuların puanını sabitle, artır veya azalt.</p>
            <div className="admin-form-grid"><label>İşlem<select value={bulkElo.mode} onChange={e=>setBulkElo(v=>({...v,mode:e.target.value}))}><option value="set">Herkesi bu puana ayarla</option><option value="add">Herkese puan ekle</option><option value="subtract">Herkesten puan düş</option></select></label><label>Değer<input type="number" min="0" max="100000" value={bulkElo.value} onChange={e=>setBulkElo(v=>({...v,value:e.target.value}))}/></label></div>
            <label className="admin-setting-toggle"><span><b>Yasaklı hesapları da dahil et</b><small>Kapalıyken yalnızca aktif hesaplar değişir.</small></span><input type="checkbox" checked={bulkElo.includeBanned} onChange={e=>setBulkElo(v=>({...v,includeBanned:e.target.checked}))}/></label>
            <button className="primary" disabled={adminLoading} onClick={adminBulkRating}>Toplu ELO işlemini uygula</button>
          </section>
          <section className="admin-box"><h3>Canlı duyuru</h3><p className="muted">Şu anda bağlı oyuncuların ekranına anlık mesaj gönder.</p><textarea rows="3" maxLength="500" value={adminBroadcastMessage} onChange={e=>setAdminBroadcastMessage(e.target.value)} placeholder="Oyunculara gönderilecek mesaj…"/><button className="primary" disabled={adminLoading||!adminBroadcastMessage.trim()} onClick={adminBroadcast}>Duyuruyu gönder</button></section>
          <section className="admin-box"><h3>Toplu sistem işlemleri</h3><p className="muted">Bu işlemler tüm oyuncuları veya tüm kayıtları etkileyebilir. Her işlem ayrıca onay ister.</p>
            <div className="admin-tool-grid">
              <button className="secondary" disabled={adminLoading} onClick={()=>adminRunOperation("reset-stats","Tüm oyuncu istatistiklerini sıfırla")}>Tüm istatistikleri sıfırla</button>
              <button className="secondary" disabled={adminLoading} onClick={()=>adminRunOperation("close-rooms","Tüm açık odaları kapat")}>Tüm odaları kapat</button>
              <button className="danger-button" disabled={adminLoading} onClick={()=>adminRunOperation("matches","Tüm maç kayıtlarını sil","DELETE")}>Tüm maç kayıtlarını sil</button>
              <button className="secondary" disabled={adminLoading} onClick={()=>adminRunOperation("reset-analytics","Ziyaretçi istatistiklerini sıfırla")}>Ziyaretçi sayacını sıfırla</button>
              <button className="secondary" disabled={adminLoading} onClick={()=>adminRunOperation("clear-logs","Yönetici işlem kayıtlarını temizle")}>İşlem kayıtlarını temizle</button>
            </div>
          </section>
        </div>}
        {adminTab==="backup"&&<div className="admin-section">
          <section className="admin-box"><h3>Veritabanı yedeği</h3><p className="muted">Oyuncular, maçlar, turnuvalar, site ayarları ve istatistikleri JSON dosyası olarak indir.</p><button className="primary" onClick={adminDownloadBackup}>Yedeği indir</button></section>
          <section className="admin-box"><h3>Yedekten geri yükle</h3><p className="muted">Yalnızca ftbChess tarafından oluşturulmuş JSON yedekleri kabul edilir. Geri yükleme mevcut veritabanının yerini alır.</p><input type="file" accept=".json,application/json" onChange={e=>setAdminBackupFile(e.target.files?.[0]||null)}/><button className="danger-button" disabled={adminLoading||!adminBackupFile} onClick={adminRestoreBackup}>Yedeği geri yükle</button></section>
          <section className="admin-box"><h3>Tablo dışa aktarma</h3><p className="muted">İndirilen CSV dosyalarını Excel veya LibreOffice ile açabilirsin.</p><div className="admin-tool-grid"><button className="secondary" onClick={adminExportUsers}>Oyuncuları CSV indir</button><button className="secondary" onClick={adminExportMatches}>Maçları CSV indir</button></div></section>
        </div>}
        {adminTab==="security"&&<div className="admin-section">
          <section className="admin-box"><h3>Yönetici giriş güvenliği</h3><div className="admin-stat-grid"><div className="admin-stat-card"><small>Geçici olarak kilitlenen IP</small><strong>{adminSecurity.blockedAddresses||0}</strong></div><div className="admin-stat-card"><small>Başarısız deneme sayısı</small><strong>{adminSecurity.failedAttempts||0}</strong></div><div className="admin-stat-card"><small>Yönetici oturumu</small><strong>{adminSecurity.adminSessionHours||8} saat</strong></div></div><p className="muted">IP adreslerini göstermiyorum; panel yalnızca güvenlik sayaçlarını gösterir.</p><button className="secondary" disabled={adminLoading} onClick={adminClearSecurityLocks}>Geçici giriş kilitlerini temizle</button></section>
          <section className="admin-box"><h3>Sunucu durumu</h3><div className="admin-two-column"><div className="admin-list-row"><b>Çalışma süresi</b><span>{Math.floor((adminOverview?.system?.uptimeSeconds||0)/3600)} saat</span></div><div className="admin-list-row"><b>RAM kullanımı</b><span>{adminOverview?.system?.memoryMb||0} MB</span></div><div className="admin-list-row"><b>Node sürümü</b><span>{adminOverview?.system?.nodeVersion||"-"}</span></div><div className="admin-list-row"><b>Bağlı soket</b><span>{adminOverview?.system?.sockets||0}</span></div></div></section>
        </div>}
        {adminTab==="activity"&&<section className="admin-box admin-activity-panel"><div className="admin-box-heading"><div><h3>Canlı oyuncu ve hesap hareketleri</h3><small>Giriş, çıkış ve yeni hesap kayıtları · 15 saniyede bir yenilenir</small></div><div className="activity-live-count"><i/>{adminActivityOnlineCount} çevrimiçi</div></div><div className="admin-activity-summary"><div><small>Şu an çevrimiçi</small><strong>{adminActivityOnlineCount}</strong></div><div><small>Toplam hesap</small><strong>{adminActivityUsers.length}</strong></div><div><small>Son hareket</small><strong>{adminActivity.length}</strong></div></div><h4>Şu an çevrimiçi oyuncular</h4><div className="admin-activity-users">{adminActivityUsers.filter(item=>item.online).map(item=><div className="admin-activity-user" key={item.id}><span className="activity-dot"/><b>{item.username}</b><small>{item.rating} ELO</small><time>Son giriş: {item.lastLoginAt?new Date(item.lastLoginAt).toLocaleString("tr-TR"):"-"}</time></div>)}{!adminActivityOnlineCount&&<p className="muted">Şu anda çevrimiçi oyuncu yok.</p>}</div><h4>Hesap hareketleri</h4><div className="admin-activity-feed">{adminActivity.map(item=><div className="admin-activity-event" key={item.id}><span className={"activity-type "+item.type}>{item.type==="login"?"↪":item.type==="logout"?"↩":"＋"}</span><div><b>{item.username}</b><small>{item.type==="login"?"Hesabına giriş yaptı":item.type==="logout"?"Hesabından çıkış yaptı":"Yeni hesap oluşturuldu"}{item.details?.source==="admin"?" · Yönetici tarafından":item.details?.source==="registration"?" · Kayıt formundan":""}</small></div><time>{item.at?new Date(item.at).toLocaleString("tr-TR"):"-"}</time></div>)}{!adminActivity.length&&<p className="muted">Henüz hesap hareketi kaydı yok. Yeni girişler ve kayıtlar burada görünecek.</p>}</div><button className="secondary" onClick={loadAdminActivity}>↻ Şimdi yenile</button></section>}
        {adminTab==="reports"&&<section className="admin-box admin-bug-reports">
          <div className="admin-box-heading"><div><h3>Oyuncu hata bildirimleri</h3><small>Oyunculardan gelen hata, görünüm ve öneriler</small></div><div className="admin-report-heading-actions"><b>{adminBugReports.filter(item=>item.status==="new").length} yeni</b><button className="secondary" onClick={loadAdminBugReports}>↻ Yenile</button></div></div>
          <div className="admin-report-filters">
            {[["all","Tümü"],["new","Yeni"],["read","Okundu"],["resolved","Çözüldü"]].map(([key,label])=><button key={key} className={adminBugReportFilter===key?"active":""} onClick={()=>setAdminBugReportFilter(key)}>{label}{key==="new"?" ("+adminBugReports.filter(item=>item.status==="new").length+")":""}</button>)}
          </div>
          <div className="admin-report-list">
            {adminBugReports.filter(item=>adminBugReportFilter==="all"||item.status===adminBugReportFilter).map(report=><article className={"admin-report-card status-"+report.status} key={report.id}>
              <div className="admin-report-card-head"><div><span className={"admin-report-status status-"+report.status}>{report.status==="new"?"YENİ":report.status==="read"?"OKUNDU":"ÇÖZÜLDÜ"}</span><b>{report.title||"Hata bildirimi"}</b></div><time>{report.createdAt?new Date(report.createdAt).toLocaleString("tr-TR"):"-"}</time></div>
              <div className="admin-report-meta"><b>{report.username||"Bilinmeyen oyuncu"}</b><span>{({bug:"Hata",display:"Görünüm",performance:"Performans",suggestion:"Öneri",other:"Diğer"})[report.category]||"Diğer"}</span><span>Sayfa: {report.page||"-"}</span></div>
              <p className="admin-report-message">{report.message}</p>
              <details className="admin-report-context"><summary>Teknik ayrıntılar</summary><p>Adres: {report.urlPath||"-"}</p><p>Cihaz: {report.device||"-"}</p><small>Bildirim no: {report.id}</small></details>
              <div className="admin-report-actions">
                {report.status!=="read"&&<button className="secondary" disabled={adminBugReportBusy===report.id} onClick={()=>updateAdminBugReport(report,"read")}>Okundu işaretle</button>}
                {report.status!=="resolved"&&<button className="primary" disabled={adminBugReportBusy===report.id} onClick={()=>updateAdminBugReport(report,"resolved")}>Çözüldü</button>}
                {report.status==="resolved"&&<button className="secondary" disabled={adminBugReportBusy===report.id} onClick={()=>updateAdminBugReport(report,"new")}>Yeniden aç</button>}
              </div>
            </article>)}
            {!adminBugReports.some(item=>adminBugReportFilter==="all"||item.status===adminBugReportFilter)&&<p className="muted">Bu filtrede hata bildirimi yok.</p>}
          </div>
        </section>}
        {adminTab==="logs"&&<section className="admin-box"><div className="admin-box-heading"><div><h3>Yönetici işlem kayıtları</h3><small>Son 150 yönetim işlemi</small></div><b>{adminLogs.length}</b></div>
          {(adminLogs||[]).map(log=><div className="admin-log-row" key={log.id}><div><b>{log.action}</b><small>{JSON.stringify(log.details||{})}</small></div><time>{log.at?new Date(log.at).toLocaleString("tr-TR"):"-"}</time></div>)}
          {!adminLogs.length&&<p className="muted">Henüz yönetici işlem kaydı yok.</p>}
        </section>}
        {adminTab==="matches"&&<section className="admin-box admin-match-list"><div className="admin-box-heading"><div><h3>Maç kayıtları</h3><small>Son 100 tamamlanmış maç</small></div><b>{adminMatches.length}</b></div>
          <div className="admin-match-filters"><input value={adminMatchSearch} onChange={e=>setAdminMatchSearch(e.target.value)} placeholder="Oyuncu adına göre ara…"/><select value={adminMatchResultFilter} onChange={e=>setAdminMatchResultFilter(e.target.value)}><option value="all">Tüm sonuçlar</option><option value="white">Beyaz kazandı</option><option value="black">Siyah kazandı</option><option value="draw">Berabere</option></select></div>
          {adminMatches.filter(match=>(adminMatchSearch.trim()===""||(match.white?.username+" "+match.black?.username).toLowerCase().includes(adminMatchSearch.trim().toLowerCase()))&&(adminMatchResultFilter==="all"||match.result===adminMatchResultFilter)).map(match=><div className="admin-match-row" key={match.id}><div><b>{match.white?.username||"?"}</b><span>vs</span><b>{match.black?.username||"?"}</b><small>{match.gameType==="bot"?"Bilgisayar maçı · "+(match.black?.username||"Bot"):(match.roomCode||"Online maç")} · {match.moves?.length||0} yarım hamle</small></div><strong>{match.result==="draw"?"Berabere":match.result==="white"?(match.white?.username||"Beyaz")+" kazandı":(match.black?.username||"Siyah")+" kazandı"}</strong><time>{match.endedAt?new Date(match.endedAt).toLocaleString("tr-TR"):"-"}</time><button className="secondary" onClick={()=>{setReplayAutoPlay(false);setReplayMatch(match);setReplayPly(0);}}>Maçı izle</button><button className="danger-button" disabled={adminLoading} onClick={()=>adminDeleteMatch(match)}>Kaydı sil</button></div>)}
          {!adminMatches.length&&<p className="muted">Henüz maç kaydı yok.</p>}
          {replayMatch&&<div className="admin-match-replay"><div className="admin-box-heading"><div><h3>Maç tekrarı ve analiz</h3><small>{replayMatch.white?.username} vs {replayMatch.black?.username}</small></div><button className="secondary" onClick={()=>setReplayMatch(null)}>Kapat</button></div><div className="admin-replay-player"><span className="admin-replay-piece black">♚</span><div><b>{replayMatch.black?.username||"Siyah oyuncu"}</b><small>Siyah · {replayMatch.black?.rating??"—"} ELO</small></div></div><div className="admin-replay-board">{renderBoard(false)}</div><div className="admin-replay-player"><span className="admin-replay-piece white">♔</span><div><b>{replayMatch.white?.username||"Beyaz oyuncu"}</b><small>Beyaz · {replayMatch.white?.rating??"—"} ELO</small></div></div><div className="room-replay-controls"><button disabled={replayPly===0} onClick={()=>setReplayStep(replayMatch,0)}>|◀</button><button disabled={replayPly===0} onClick={()=>setReplayStep(replayMatch,replayPly-1)}>◀</button><span>Hamle {replayPly}/{(replayMatch.moves||[]).length}</span><button className="replay-play-button" onClick={()=>{if(replayPly>=(replayMatch.moves||[]).length)setReplayStep(replayMatch,0);setReplayAutoPlay(value=>!value);}}>{replayAutoPlay?"Ⅱ Durdur":"▶ Oynat"}</button><button disabled={replayPly>=(replayMatch.moves||[]).length} onClick={()=>setReplayStep(replayMatch,replayPly+1)}>▶</button><button disabled={replayPly>=(replayMatch.moves||[]).length} onClick={()=>setReplayStep(replayMatch,(replayMatch.moves||[]).length)}>▶|</button></div><div className="room-move-grid">{(replayMatch.moves||[]).map((m,i)=>{const grade=replayMatch.analysis?.moves?.[i];return <button key={i} className={replayPly===i+1?"current":""} onClick={()=>setReplayStep(replayMatch,i+1)}><small>{Math.floor(i/2)+1}{i%2?"...":"."}</small>{formatChessMove(m)}{grade&&<em className="replay-grade">{grade.symbol||(grade.label==="En iyi"?"★":"·")} {grade.label}</em>}</button>;})}</div>{renderMatchAnalysis()}</div>}
          {adminMatches.length>0&&!adminMatches.some(match=>(adminMatchSearch.trim()===""||(match.white?.username+" "+match.black?.username).toLowerCase().includes(adminMatchSearch.trim().toLowerCase()))&&(adminMatchResultFilter==="all"||match.result===adminMatchResultFilter))&&<p className="muted">Bu filtrelere uygun maç bulunamadı.</p>}
        </section>}
        {adminTab==="settings"&&<div className="admin-section">
          <section className="admin-box admin-settings-box"><h3>Site kontrolü</h3>
            <label className="admin-setting-toggle"><span><b>Bakım modu</b><small>Siteyi oyunculara geçici olarak kapatır. Yönetici paneli açık kalır.</small></span><input type="checkbox" checked={!!adminSettings.maintenanceMode} onChange={e=>setAdminSettings(value=>({...value,maintenanceMode:e.target.checked}))}/></label>
            <label className="admin-setting-toggle"><span><b>Yeni kayıtları kabul et</b><small>Kapalıyken yeni hesap oluşturulamaz.</small></span><input type="checkbox" checked={adminSettings.registrationOpen!==false} onChange={e=>setAdminSettings(value=>({...value,registrationOpen:e.target.checked}))}/></label>
            <label className="admin-setting-toggle"><span><b>Duyuruyu göster</b><small>Ana sayfada oyunculara bilgilendirme mesajı gösterir.</small></span><input type="checkbox" checked={!!adminSettings.announcementEnabled} onChange={e=>setAdminSettings(value=>({...value,announcementEnabled:e.target.checked}))}/></label>
            <label>Site duyurusu<textarea rows="3" maxLength="500" value={adminSettings.announcement||""} onChange={e=>setAdminSettings(value=>({...value,announcement:e.target.value}))} placeholder="Oyuncuların göreceği duyuruyu yaz…"/></label>
            <label>Yeni hesapların başlangıç ELO puanı<input type="number" min="100" max="2000" value={adminSettings.startingRating??200} onChange={e=>setAdminSettings(value=>({...value,startingRating:e.target.value}))}/></label>
            <p className="muted">Başlangıç ELO ayarı yalnızca bundan sonra açılacak hesapları etkiler.</p>
            <label>Yeni üyelerin karşılama mesajı<textarea rows="2" maxLength="500" value={adminSettings.welcomeMessage||""} onChange={e=>setAdminSettings(value=>({...value,welcomeMessage:e.target.value}))}/></label>
            <label>En fazla açık oda<input type="number" min="1" max="500" value={adminSettings.maxPublicRooms??100} onChange={e=>setAdminSettings(value=>({...value,maxPublicRooms:e.target.value}))}/></label>
            <div className="admin-setting-grid">
              {[
                ["onlineGamesEnabled","Online maç sistemi"],["publicRoomsEnabled","Herkese açık odalar"],["friendsEnabled","Arkadaşlık sistemi"],["invitesEnabled","Maç davetleri"],["chatEnabled","Oda sohbeti"],["leaderboardEnabled","Oyuncu sıralaması"],["practiceEnabled","Satranç alıştırmaları"],["aiEnabled","Bilgisayar rakibi"],["profileEnabled","Oyuncu profilleri"],["showOnlinePlayers","Çevrimiçi listesi"]
              ].map(([key,label])=><label className="admin-setting-toggle" key={key}><span><b>{label}</b><small>{adminSettings[key]===false?"Kapalı":"Açık"}</small></span><input type="checkbox" checked={adminSettings[key]!==false} onChange={e=>setAdminSettings(value=>({...value,[key]:e.target.checked}))}/></label>)}
            </div>
            <button className="primary" onClick={adminSaveSettings} disabled={adminLoading}>{adminLoading?"Kaydediliyor…":"Ayarları kaydet"}</button>
          </section>
        </div>}
      </div>}
      {page==="home"&&<div className="page">
        <section className="hero"><div><span className="pill">♟ YENİ NESİL SATRANÇ</span><h2>Her hamle<br/><em>bir strateji.</em></h2><p>Arkadaşlarınla yarış, yapay zekâya karşı geliş ve sıralamada yüksel.</p><div className="hero-actions">{siteInfo.onlineGamesEnabled!==false&&<button className="primary" onClick={()=>setPage("online")}>Online oyna <b>→</b></button>}{siteInfo.aiEnabled!==false&&<button className="secondary" onClick={()=>setPage("bots")}>Bilgisayara karşı</button>}</div></div><div className="hero-art"><div className="hero-orbit">♞</div><div className="hero-caption">THINK TWO MOVES AHEAD</div></div></section>
        {(incomingGameInvites.length>0||acceptedGameInvites.length>0)&&<section className="home-invites">
          <div className="home-invites-heading"><div><span className="eyebrow">ARKADAŞ DAVETLERİ</span><h2>Maç davetlerin</h2></div><span className="invite-count">{incomingGameInvites.length+acceptedGameInvites.length}</span></div>
          {incomingGameInvites.map(invite=><div className="home-invite-row" key={invite.id}>
            <div className="home-invite-copy"><b>{invite.fromUsername}</b><small>Sana {invite.timeControlMinutes} dakikalık satranç maçı gönderdi.</small></div>
            <div className="home-invite-actions"><button className="primary" onClick={()=>acceptGameInvite(invite)}>Kabul et</button><button className="secondary" onClick={()=>dismissGameInvite(invite.id)}>Reddet</button></div>
          </div>)}
          {acceptedGameInvites.map(invite=><div className="home-invite-row accepted" key={invite.id}>
            <div className="home-invite-copy"><b>{invite.fromUsername} davetini kabul etti!</b><small>{invite.timeControlMinutes} dakikalık oda hazır.</small></div>
            <div className="home-invite-actions"><button className="primary" onClick={()=>joinAcceptedInvite(invite)}>Odaya katıl</button><button className="secondary" onClick={()=>dismissGameInvite(invite.id)}>Kapat</button></div>
          </div>)}
        </section>}
        <div className="section-heading"><div><span className="eyebrow">OYUN MODLARI</span><h2>Nasıl oynamak istersin?</h2></div></div>
        <div className="mode-grid">
          {siteInfo.onlineGamesEnabled!==false&&<button className="mode-card featured" onClick={()=>setPage("online")}><span className="mode-icon">◎</span><b>Online 1v1</b><small>Bir oda oluştur veya kodla katıl.</small><span className="card-arrow">↗</span></button>}
          {siteInfo.aiEnabled!==false&&<button className="mode-card" onClick={()=>setPage("bots")}><span className="mode-icon">♟</span><b>Bilgisayara karşı</b><small>5 farklı rakipten birini seç ve oyna.</small><span className="card-arrow">↗</span></button>}
          <button className="mode-card" onClick={startLocal}><span className="mode-icon">▦</span><b>Yerel 1v1</b><small>Aynı cihazda arkadaşınla oyna.</small><span className="card-arrow">↗</span></button>
          {siteInfo.leaderboardEnabled!==false&&<button className="mode-card" onClick={showLeaderboard}><span className="mode-icon">♜</span><b>Sıralama</b><small>En iyi oyuncuları keşfet.</small><span className="card-arrow">↗</span></button>}
          {siteInfo.practiceEnabled!==false&&<button className="mode-card featured" onClick={()=>setPage("practice")}><span className="mode-icon">✦</span><b>Pratik alanı</b><small>Seviyeni seç, Stockfish koçuyla satranç pratiği yap.</small><span className="card-arrow">↗</span></button>}
        </div>
        <div className="bottom-note"><span>✦</span> Hesabın web ve Windows uygulamasında aynı kalır. <b>Tek hesap, her yerde.</b></div>
         <section className="seo-overview">
           <h2>ftbChess ile ücretsiz online satranç oyna</h2>
           <p>ftbChess, tarayıcı üzerinden ücretsiz satranç oynamanı sağlayan çevrim içi satranç platformudur. Arkadaşlarınla online 1'e 1 maç yapabilir, aynı cihazda yerel satranç oynayabilir veya Stockfish bilgisayar rakibine karşı pratik yapabilirsin.</p>
           <h3>Online satranç ve bilgisayara karşı pratik</h3>
           <p>ftbChess üzerinde oda oluşturup arkadaşını davet edebilir, hamle geçmişini takip edebilir, taş alma puanlarını görebilir ve Stockfish ile konum değerlendirmesi yapabilirsin. Amacımız satranç oynamayı kolay, erişilebilir ve ücretsiz hale getirmek.</p>
           <h3>Arkadaşlarla satranç, günlük bulmaca ve maç analizi</h3>
           <p>Ücretsiz online satranç deneyiminde arkadaşlarınla gerçek zamanlı 1v1 oynayabilir ve özel mesajlaşabilirsin. Günlük satranç bulmacalarını çözerek Coin kazanabilir, başarı rozetleri toplayabilir ve tamamladığın maçları Stockfish destekli performans raporlarıyla inceleyebilirsin.</p>
           <h3>İndirmeden satranç oyna</h3>
           <p>ftbChess modern web tarayıcılarında bilgisayar, telefon ve tablet üzerinden çalışır. Bir hesap oluşturarak çevrim içi satranç maçlarına, bilgisayara karşı pratik moduna, oyuncu sıralamasına ve kişisel satranç profiline erişebilirsin.</p>
         </section>
      </div>}
      {page==="tournaments"&&<div className="page admin-public-tournaments"><section className="practice-intro"><span className="pill">♟ TURNUVALAR</span><h2>Turnuvaya katıl.</h2><p>ftbChess üzerinde açılmış turnuvaları keşfet ve yerini ayırt.</p></section><div className="admin-public-tournament-grid">{publicTournaments.filter(t=>t.status!=="finished").map(t=><article className="admin-public-tournament" key={t.id}><span className="eyebrow">{t.format==="swiss"?"İSVİÇRE SİSTEMİ":t.format==="knockout"?"ELEME":"HERKES BİRBİRİYLE"}</span><h3>{t.name}</h3><p>{t.players}/{t.maxPlayers} oyuncu kayıtlı</p>{t.prizes&&<p className="tournament-prizes">🥇 {Number(t.prizes.firstPrize||0).toLocaleString("tr-TR")} · 🥈 {Number(t.prizes.secondPrize||0).toLocaleString("tr-TR")} · 🥉 {Number(t.prizes.thirdPrize||0).toLocaleString("tr-TR")} · 4. {Number(t.prizes.fourthPrize||0).toLocaleString("tr-TR")} · 5. {Number(t.prizes.fifthPrize||0).toLocaleString("tr-TR")} Coin</p>}<span className={"admin-status "+(t.status==="open"?"":"banned")}>{t.status==="open"?"Kayıt açık":t.status==="live"?"Devam ediyor":"Kayıt kapalı"}</span><button className="primary full" disabled={t.status!=="open"||t.players>=t.maxPlayers} onClick={()=>registerTournament(t)}>{t.status!=="open"?"Kayıt kapalı":t.players>=t.maxPlayers?"Kontenjan dolu":"Turnuvaya katıl"}</button></article>)}{!publicTournaments.length&&<p className="muted">Henüz turnuva yok. Yeni turnuvalar burada görünecek.</p>}</div></div>}

      {page==="discover"&&<div className="page discover-page">
        <section className="practice-intro"><span className="pill">♟ FTBCHESS GELİŞİM MERKEZİ</span><h2>Her gün biraz daha güçlen.</h2><p>Günlük bulmacanı çöz, başarı rozetlerini kazan, liginde yüksel ve geçmiş maçlarını yeniden incele.</p></section>
        <div className="discover-grid">
          <article className="discover-card discover-feature"><span className="eyebrow">GÜNÜN BULMACASI</span><h3>{PRACTICE_EXERCISES[(Math.floor(Date.now()/86400000)+3)%PRACTICE_EXERCISES.length].title}</h3><p>{PRACTICE_EXERCISES[(Math.floor(Date.now()/86400000)+3)%PRACTICE_EXERCISES.length].description}</p><button className="primary" onClick={()=>openPracticeExercise(PRACTICE_EXERCISES[(Math.floor(Date.now()/86400000)+3)%PRACTICE_EXERCISES.length].id)}>Günün bulmacasını çöz →</button></article>
          <article className="discover-card"><span className="eyebrow">LİGİN</span><h3>{(user?.rating||200)>=2000?"Şampiyon":(user?.rating||200)>=1600?"Elmas":(user?.rating||200)>=1200?"Altın":(user?.rating||200)>=800?"Gümüş":"Bronz"} Ligi</h3><strong className="discover-rating">{user?.rating||200} ELO</strong><p>{(user?.rating||200)>=2000?"Zirvedesin!":"Bir sonraki lige ulaşmak için "+Math.max(0,((user?.rating||200)>=1600?2000:(user?.rating||200)>=1200?1600:(user?.rating||200)>=800?1200:800)-(user?.rating||200))+" ELO daha kazan."}</p></article>
          <article className="discover-card"><span className="eyebrow">BAŞARILAR</span><h3>Rozet koleksiyonun</h3>{(()=>{const wins=user?.wins||0,losses=user?.losses||0,draws=user?.draws||0,rating=user?.rating||200,games=wins+losses+draws;const achievements=[["♟","İlk maç","Maçlara başladın.",games,1],["🎮","10 maç","10 online maç tamamla.",games,10],["🧭","25 maç","25 online maç tamamla.",games,25],["🛡️","50 maç","50 online maç tamamla.",games,50],["🏟️","100 maç","100 online maç tamamla.",games,100],["🏆","İlk zafer","İlk galibiyetini al.",wins,1],["⚔️","5 galibiyet","5 galibiyet kazan.",wins,5],["🥉","10 galibiyet","10 galibiyet kazan.",wins,10],["🥈","25 galibiyet","25 galibiyet kazan.",wins,25],["🥇","50 galibiyet","50 galibiyet kazan.",wins,50],["👑","100 galibiyet","100 galibiyet kazan.",wins,100],["🌟","250 galibiyet","250 galibiyet kazan.",wins,250],["🤝","İlk beraberlik","İlk beraberliğini yap.",draws,1],["⚖️","5 beraberlik","5 beraberlik yap.",draws,5],["🕊️","10 beraberlik","10 beraberlik yap.",draws,10],["♜","25 beraberlik","25 beraberlik yap.",draws,25],["🌱","500 ELO","500 ELO seviyesine ulaş.",rating,500],["📈","800 ELO","800 ELO seviyesine ulaş.",rating,800],["⭐","1000 ELO","1000 ELO seviyesine ulaş.",rating,1000],["💫","1200 ELO","1200 ELO seviyesine ulaş.",rating,1200],["💠","1400 ELO","1400 ELO seviyesine ulaş.",rating,1400],["💎","1600 ELO","1600 ELO seviyesine ulaş.",rating,1600],["🔥","1800 ELO","1800 ELO seviyesine ulaş.",rating,1800],["👑","2000 ELO","2000 ELO seviyesine ulaş.",rating,2000],["🚀","2200 ELO","2200 ELO seviyesine ulaş.",rating,2200],["🏅","2500 ELO","2500 ELO seviyesine ulaş.",rating,2500]];const unlocked=achievements.filter(a=>a[3]>=a[4]).length;return <><div className="achievement-summary"><strong>{unlocked} / {achievements.length}</strong><span>rozet açıldı</span></div><div className="discover-badges">{achievements.map(([icon,label,desc,value,target])=>{const earned=value>=target;return <div className={earned?"discover-badge earned":"discover-badge"} key={label} title={desc+" ("+Math.min(value,target)+"/"+target+")"}><span>{icon}</span><small>{label}</small><em>{Math.min(value,target)}/{target}</em></div>})}</div><p>Toplam maç: {games} · Galibiyet: {wins} · Beraberlik: {draws} · ELO: {rating}. Kilitli rozetlerin üzerine gelerek şartlarını görebilirsin.</p></>})()}</article>
          <article className="discover-card discover-wide"><span className="eyebrow">AÇILIŞ AKADEMİSİ</span><h3>Satranç açılışlarını öğren</h3><div className="opening-list">{[["İtalyan Açılışı","1. e4 e5 2. Af3 Ac6 3. Fc4","Merkez kontrolü ve hızlı taş gelişimi."],["Sicilya Savunması","1. e4 c5","Siyahın merkezde asimetrik karşı oyun planı."],["İspanyol Açılışı","1. e4 e5 2. Af3 Ac6 3. Fb5","Merkez baskısı ve uzun vadeli konumsal oyun."],["Kraliçe Gambiti","1. d4 d5 2. c4","Merkezde alan kazanmak için piyon fedası teklifi."]].map(([name,line,desc])=><div className="opening-row" key={name}><b>{name}</b><code>{line}</code><small>{desc}</small></div>)}</div><button className="secondary" onClick={()=>setPage("practice")}>Alıştırma kütüphanesine git →</button></article>
          <article className="discover-card discover-wide"><span className="eyebrow">MAÇ TEKRARI</span><h3>Son maçlarını yeniden incele</h3>{!user?<p>Maç tekrarlarını görmek için giriş yap.</p>:<button className="secondary" onClick={showHistory}>Maç geçmişini aç →</button>}{matchHistory.slice(0,3).map(m=><div className="replay-entry" key={m.id}><span><b>{m.white.username}</b> vs <b>{m.black.username}</b></span><small>{m.moves?.length||0} yarım hamle · {new Date(m.endedAt).toLocaleDateString("tr-TR")}</small><button className="text-admin-action" onClick={()=>{setReplayMatch(m);setReplayPly(0);}}>Hamleleri incele</button></div>)}{replayMatch&&<div className="replay-viewer"><b>{replayMatch.white.username} vs {replayMatch.black.username}</b><p>Hamle {replayPly} / {(replayMatch.moves||[]).length}</p><div className="replay-moves">{(replayMatch.moves||[]).slice(0,replayPly).map((move,i)=><span key={i}>{Math.floor(i/2)+1}{i%2?". ":"... "}{move}</span>)}</div><div className="replay-controls"><button className="secondary" onClick={()=>setReplayPly(0)}>Başa dön</button><button className="secondary" disabled={replayPly===0} onClick={()=>setReplayPly(v=>Math.max(0,v-1))}>← Geri</button><button className="primary" disabled={replayPly>=(replayMatch.moves||[]).length} onClick={()=>setReplayPly(v=>Math.min((replayMatch.moves||[]).length,v+1))}>İleri →</button></div></div>}</article>
          <article className="discover-card"><span className="eyebrow">GÜNLÜK HEDEF</span><h3>Bugün satranç zamanı</h3><p>Bir bulmaca çöz, bir maç oyna ve yeni bir açılış öğren. İstikrarlı çalışma ELO'dan daha değerlidir.</p><button className="secondary" onClick={()=>setPage("practice")}>Pratik yap</button></article>
        </div>
      </div>}
      {page==="practice"&&<div className="page practice-page">
        <section className="practice-intro"><span className="pill">✦ GELİŞİM ALANI</span><h2>Her taşta ustalaş.</h2><p>Piyon, at, fil, kale, vezir ve şah alıştırmalarını çöz. Hareketleri öğren, taş kazanma ve taktik fikirlerini tahtada dene.</p></section>
        <div className="practice-library-head"><div><span className="eyebrow">ALIŞTIRMA KÜTÜPHANESİ</span><h2>{PRACTICE_EXERCISES.length} çalışma seni bekliyor</h2></div><button className="secondary" onClick={()=>setPage("bots")}>Bilgisayara karşı oyna ↗</button></div>
        <div className="practice-filters">{["Tümü","Piyon","At","Fil","Kale","Vezir","Şah","Taktik"].map(category=><button type="button" key={category} className={practiceFilter===category?"active":""} onClick={()=>setPracticeFilter(category)}>{category}{category==="Tümü"?<small>{PRACTICE_EXERCISES.length}</small>:<small>{PRACTICE_EXERCISES.filter(item=>item.category===category).length}</small>}</button>)}</div>
        <div className="practice-exercise-grid">{PRACTICE_EXERCISES.filter(item=>practiceFilter==="Tümü"||item.category===practiceFilter).map(exercise=><button type="button" key={exercise.id} className="practice-exercise-card" onClick={()=>openPracticeExercise(exercise.id)}><span className="practice-exercise-icon">{exercise.icon}</span><small>{exercise.category} · {exercise.level}</small><b>{exercise.title}</b><p>{exercise.description}</p><strong>Alıştırmaya başla →</strong></button>)}</div>
      </div>}
      {page==="training"&&practiceExerciseId&&<div className="game-layout practice-training-layout">
        <div className="board-panel"><div className="board-top"><div><span className="eyebrow">{activePracticeExercise?.category||"SATranç"} ALIŞTIRMASI</span><h2>{activePracticeExercise?.title}</h2></div><button className="secondary" onClick={()=>setPage("practice")}>← Alıştırmalara dön</button></div>{renderBoard(true)}<div className="board-footer"><span>{practiceSolved?"Alıştırma tamamlandı":"Sıra: Beyaz"}</span><span>{moves.length} hamle</span></div></div>
        <div className="panel game-info training-info"><span className="eyebrow">GÖREV</span><h3>{activePracticeExercise?.title}</h3><p>{activePracticeExercise?.description}</p><div className={practiceSolved?"training-feedback solved":"training-feedback"}>{practiceFeedback}</div><button className="secondary full" onClick={resetPracticeExercise}>↻ Yeniden dene</button>{practiceSolved&&<button className="primary full" onClick={nextPracticeExercise}>Sonraki alıştırma →</button>}<div className="move-list"><b>Yaptığın hamle</b>{moves.map((move,index)=><span key={index}>{index+1}. {move}</span>)}{!moves.length&&<small className="muted">Henüz hamle yapılmadı.</small>}</div><button className="secondary full" onClick={()=>setPage("practice")}>Alıştırma listesine dön</button></div>
      </div>}
      {page==="auth"&&<main className="auth-screen">
        <section className="auth-card">
          <div className="auth-brand"><span className="auth-brand-mark">♞</span><span>ftb<span>Chess</span></span></div>
          <div className="auth-heading">
            <span className="eyebrow">FTBCHESS HESABI</span>
            <h2>{authMode==="login"?"Tekrar hoş geldin":"Oyuna katıl"}</h2>
            <p>{authMode==="login"?"Hesabına giriş yap ve kaldığın yerden devam et.":"Ücretsiz hesabını oluştur, puanlarını ve maçlarını kaydet."}</p>
          </div>
          <div className="auth-switch" role="tablist" aria-label="Hesap işlemi">
            <button type="button" role="tab" aria-selected={authMode==="login"} disabled={authSubmitting} className={authMode==="login"?"active":""} onClick={()=>{setError("");setAuthMode("login");}}>Giriş yap</button>
            <button type="button" role="tab" aria-selected={authMode==="register"} disabled={authSubmitting} className={authMode==="register"?"active":""} onClick={()=>{setError("");setAuthMode("register");}}>Kayıt ol</button>
          </div>
          <form className="auth-form" noValidate onSubmit={submitAuth} aria-busy={authSubmitting}>
            {authMode==="login"?<label className="auth-field"><span>Kullanıcı adı</span><input name="login" type="text" autoComplete="username" required disabled={authSubmitting} value={form.login} onChange={e=>{setForm(v=>({...v,login:e.target.value}));setError("");}} placeholder="Kullanıcı adın"/></label>:<>
              <label className="auth-field"><span>Kullanıcı adı</span><input name="username" type="text" autoComplete="username" required minLength="3" maxLength="18" disabled={authSubmitting} value={form.username} onChange={e=>{setForm(v=>({...v,username:e.target.value}));setError("");}} placeholder="3-18 karakter"/></label>
              <label className="auth-field"><span>E-posta <small>İsteğe bağlı</small></span><input name="email" type="text" inputMode="email" autoComplete="off" spellCheck="false" disabled={authSubmitting} value={form.email} onChange={e=>{setForm(v=>({...v,email:e.target.value}));setError("");}} placeholder="E-posta kullanmak istemiyorsan boş bırak"/></label>
            </>}
            <label className="auth-field"><span>Şifre</span><input name="password" type="password" autoComplete={authMode==="login"?"current-password":"new-password"} required minLength="8" disabled={authSubmitting} value={form.password} onChange={e=>{setForm(v=>({...v,password:e.target.value}));setError("");}} placeholder="En az 8 karakter"/></label>
            {error&&<div className="auth-error" role="alert">{error}</div>}
            <button type="submit" className="auth-submit" disabled={authSubmitting}>{authSubmitting?(authMode==="login"?"Giriş yapılıyor…":"Hesap oluşturuluyor…"):(authMode==="login"?"Giriş yap":"Ücretsiz hesap oluştur")} <span aria-hidden="true">→</span></button>
          </form>
          <button type="button" className="guest-create-button" disabled={authSubmitting} onClick={createGuestAccount}>{authSubmitting?"Misafir hesabı hazırlanıyor…":"Misafir olarak devam et"} <span aria-hidden="true">→</span></button>
          <div className="auth-footnote"><span>🔒</span> Şifren güvenli biçimde şifrelenerek saklanır.</div>
        </section>
        </main>}
      {page==="online"&&<div className="online-lobby-page">
        <section className="online-lobby-board-column">
          <div className="lobby-opponent"><div className="lobby-avatar">♟</div><div><b>Rakip</b><small>Rakip aramaya hazır</small></div><span className="lobby-rating">— ELO</span></div>
          <OnlineLobbyBoard user={user}/>
          <div className="lobby-self"><div className="lobby-avatar self">{user?.avatar?<img src={user.avatar} alt={(user?.username||"Oyuncu")+" profil fotoğrafı"}/>:renderAvatarGraphic(user?.equipped?.avatar,"♙")}{renderAvatarFrame(user?.equipped?.frame)}</div><div><b>{user?.username||"Misafir"}</b><small>{user?.rating||400} ELO</small></div><span className="lobby-clock">10:00</span></div>
        </section>
        <aside className="online-lobby-actions online-lobby-actions-wide">
          <div className="lobby-tabs"><button type="button" className="active" onClick={()=>{setPage("online");}}>✚ <small>Yeni Oyun</small></button><button type="button" onClick={()=>{loadPublicRooms();document.querySelector(".lobby-room-tools")?.scrollIntoView({behavior:"smooth",block:"nearest"});}}>▦ <small>Oyunlar</small></button><button type="button" onClick={showLeaderboard}>♟ <small>Oyuncular</small></button></div>
          <div className="lobby-time-select"><span>◴</span><select aria-label="Maç süresi" value={roomTimeControl} onChange={e=>setRoomTimeControl(Number(e.target.value))}>{[1,3,5,10,15,20].map(minutes=><option key={minutes} value={minutes}>{minutes} dk ({minutes<=3?"Mermi":minutes<=5?"Yıldırım":"Hızlı"})</option>)}</select><span>⌄</span></div>
          <button className="lobby-start-button" onClick={createRoom}>Oyunu Başlatın</button>
          <button className="lobby-action-button" onClick={()=>setRoomTimeControl(10)}><span>⚙️</span> Özelleştirilmiş<br/>Meydan Okuma</button>
          <button className="lobby-action-button" onClick={()=>setPage("friends")}><span>🤝</span> Bir Arkadaşa Karşı<br/>Oyna</button>
          
          <button className="lobby-action-button lobby-tournament-button" onClick={()=>setPage("tournaments")}><span>🏆</span> Turnuvalar</button>
          <button className="lobby-find-button" onClick={findRoomAutomatically} disabled={autoMatchLoading}>{autoMatchLoading?"Rakip aranıyor…":"♟ Otomatik rakip bul"}</button>
          <div className="lobby-room-tools"><div className="open-rooms-head"><b>Odalar · Canlı maçlar</b><button className="secondary refresh-rooms" onClick={()=>loadPublicRooms()} disabled={roomsLoading}>{roomsLoading?"Yükleniyor…":"↻ Yenile"}</button></div><div className="open-room-list">{!publicRooms.length?<p className="muted room-empty">{roomsLoading?"Odalar aranıyor…":"Şu anda açık oda veya izlenebilir maç yok."}</p>:publicRooms.map(item=><div className="open-room-item" key={item.code}><div className="open-room-meta"><b>{item.host.username}{item.guest?.username?" · "+item.guest.username:""}</b><small>{item.code} · {item.timeControlMinutes||10} dk · {item.status==="playing"?"Canlı maç":"Bekliyor"}</small></div><button className="primary join-open-room" onClick={()=>joinRoomByCode(item.code)}>{item.status==="playing"?"İzle":"Katıl"}</button></div>)}</div><label>Oda kodu<input placeholder="FTB-12345" value={roomCode} onChange={e=>setRoomCode(e.target.value.toUpperCase())}/></label><button className="secondary full" onClick={joinRoom}>Odaya katıl →</button></div>
          <div className="lobby-live-count">● ŞU ANDA ftbChess'te çevrimiçi oyunlar</div>
        </aside>
      </div>}
      {page==="room"&&isRoomSpectator?<div className="page game-history-page live-watch-page">
        <div className="history-page-heading">
          <div><span className="eyebrow">FTBCHESS · CANLI YAYIN</span><h2>Maç izleniyor</h2><p>Tahtayı, hamle geçmişini ve oyun akışını canlı takip et.</p></div>
          <button className="secondary" onClick={()=>{socketRef.current?.emit("room:leave",{code:room?.code});currentRoomCode.current=null;roomRef.current=null;setRoom(null);setChatMessages([]);setRoomReviewPly(null);setPage("online");loadPublicRooms(true);}}>← Oda listesi</button>
        </div>
        <section className="history-replay-card live-watch-card">
          <div className="review-result-header live-watch-result-header">
            <div>
              <span className="eyebrow">{room?.status==="playing"?"CANLI MAÇ":"MAÇ TAMAMLANDI"}</span>
              <h2>{room?.host?.username||"Beyaz"} <span>vs</span> {room?.guest?.username||"Siyah"}</h2>
              <p>{room?.code||roomCode} · {room?.timeControlMinutes||10} dk · {moves.length} yarım hamle</p>
            </div>
            <span className={"live-watch-pill "+(room?.status==="playing"?"is-live":"is-finished")}>{room?.status==="playing"?"● CANLI":room?.result==="draw"?"½ BERABERE":"MAÇ BİTTİ"}</span>
          </div>
          <div className="history-review-layout live-watch-layout">
            <div className="history-review-board live-watch-board">
              <div className="review-board-heading">
                <div><b>Maç tahtası</b><small>{roomReviewPly===null?"Canlı konum":("İncelenen hamle "+roomReviewPly+" / "+moves.length)}</small></div>
                <span className={"live-watch-board-state "+(roomReviewPly===null&&room?.status==="playing"?"is-live":"")}>{roomReviewPly===null&&room?.status==="playing"?"CANLI":roomReviewPly===null?"SON KONUM":"GERİ OYNATMA"}</span>
              </div>
              {boardResultMessage&&<div className={"game-result-banner "+(user?.equipped?.effect||"")}>{boardResultMessage}</div>}
              {renderBoard(false)}
              <div className="room-replay-controls review-replay-controls live-watch-controls">
                <button title="Başa dön" disabled={!moves.length} onClick={()=>goToRoomReviewPly(0)}>⏮</button>
                <button title="Bir önceki hamle" disabled={(roomReviewPly??moves.length)<=0} onClick={()=>goToRoomReviewPly((roomReviewPly??moves.length)-1)}>‹</button>
                <button className="replay-play-button live-watch-follow" onClick={()=>setRoomReviewPly(null)}>● Canlı</button>
                <button title="Bir sonraki hamle" disabled={roomReviewPly===null||roomReviewPly>=moves.length} onClick={()=>goToRoomReviewPly((roomReviewPly??moves.length)+1)}>›</button>
                <button title="Canlı konuma dön" disabled={roomReviewPly===null} onClick={()=>setRoomReviewPly(null)}>⏭</button>
              </div>
            </div>
            <aside className="history-review-sidebar live-watch-sidebar">
              <section className="match-analysis-panel live-watch-summary">
                <div className="match-analysis-heading">
                  <div><b>Maç durumu</b><small>{room?.status==="playing"?"Hamleler anlık güncelleniyor":"Karşılaşma sona erdi"}</small></div>
                  <span className={"live-watch-pill small "+(room?.status==="playing"?"is-live":"is-finished")}>{room?.status==="playing"?"● CANLI":"BİTTİ"}</span>
                </div>
                <div className="live-watch-player-grid">
                  <div className="live-watch-player-card">{renderRoomPlayer(room?.host,"♔ Beyaz","🧸")}<strong>{formatClock(roomTimeRemaining("white"))}</strong></div>
                  <div className="live-watch-player-card">{renderRoomPlayer(room?.guest,"♚ Siyah","🌸")}<strong>{formatClock(roomTimeRemaining("black"))}</strong></div>
                </div>
                <div className="live-watch-detail-grid">
                  <span>Oda kodu</span><b>{room?.code||roomCode}</b>
                  <span>Tempo</span><b>{room?.timeControlMinutes||10} dakika</b>
                  <span>Hamle</span><b>{moves.length} yarım hamle</b>
                </div>
              </section>
              <div className="history-review-moves live-watch-moves">
                {renderMoveHistory({list:moves,activePly:roomReviewPly??moves.length,onSelect:goToRoomReviewPly,emptyTitle:"İlk hamle bekleniyor",emptyDescription:"Oyuncular hamle yaptığında burada görünecek."})}
              </div>
            </aside>
          </div>
        </section>
      </div>:page==="room"&&<div className="game-layout room-game-layout">
        <div className="board-panel room-board-panel">
          <div className="room-board-stack">
            <div className="room-player-strip room-opponent-strip">{isRoomSpectator?renderRoomPlayer(room?.host,"♔ Beyaz","🧸"):renderRoomPlayer(room?.host?.username===user?.username?room?.guest:room?.host,room?.host?.username===user?.username?"♚ Siyah":"♔ Beyaz","🧸")}<div className={room?.fen&&new Chess(room.fen).turn()===(isRoomSpectator?"w":room?.host?.username===user?.username?"b":"w")&&room?.status==="playing"?"room-clock active":"room-clock"}><strong>{formatClock(roomTimeRemaining(isRoomSpectator?"white":room?.host?.username===user?.username?"black":"white"))}</strong></div></div>
            {boardResultMessage&&<div className={"game-result-banner "+(user?.equipped?.effect||"")}>{boardResultMessage}</div>}
            {renderBoard(true)}
          </div>
          <div className="room-player-strip room-own-strip">{isRoomSpectator?renderRoomPlayer(room?.guest,"♚ Siyah","🌸"):renderRoomPlayer(user,room?.host?.username===user?.username?"♔ Beyaz":"♚ Siyah","🌸")}<div className={room?.fen&&new Chess(room.fen).turn()===(isRoomSpectator?"b":room?.host?.username===user?.username?"w":"b")&&room?.status==="playing"?"room-clock active":"room-clock"}><strong>{formatClock(roomTimeRemaining(isRoomSpectator?"black":room?.host?.username===user?.username?"white":"black"))}</strong></div></div>
          <div className="board-footer"><span>{room?.status==="playing"?"Maç başladı":room?.status==="finished"?(room.unrated?"Maç sayılmadı":room.result==="draw"?"Maç berabere":room.result==="white"?"Beyaz kazandı":"Siyah kazandı"):"Rakip bekleniyor..."}</span><span>{status}</span></div>
        </div>
        <div className="panel game-info room-game-info">
          <div className="room-panel-heading"><div className="room-panel-title"><span className="room-panel-eyebrow">FTB CHESS · CANLI MAÇ</span><b>{isRoomSpectator?"Maç izleniyor":"Oyun kontrolü"}</b></div><span className={"room-panel-status "+(isRoomSpectator||socketStatus==="connected"?"connected":"")}><i/>{isRoomSpectator?"İzleyici modu":socketStatus==="connected"?"Bağlı":"Bağlantı bekleniyor"}</span></div>
          <div className="room-side-nav"><button className={roomPanelTab==="moves"?"active":""} onClick={()=>setRoomPanelTab("moves")}>Hamleler</button><button className={roomPanelTab==="chat"?"active":""} onClick={()=>setRoomPanelTab("chat")}>Sohbet</button><button className={roomPanelTab==="info"?"active":""} onClick={()=>setRoomPanelTab("info")}>Bilgi</button></div>
          <div className="room-tab-content">
          {roomPanelTab==="moves"&&<div className="room-live-moves-panel">
            
            <div className="room-replay-controls room-replay-controls-modern"><button disabled={!moves.length||roomReviewPly===0} onClick={()=>setRoomReviewStep(0)}>⏮</button><button disabled={(roomReviewPly??moves.length)===0} onClick={()=>setRoomReviewStep((roomReviewPly??moves.length)-1)}>‹</button><button className="room-replay-live" onClick={()=>setRoomReviewPly(null)}>Canlı</button><button disabled={(roomReviewPly??moves.length)>=moves.length} onClick={()=>setRoomReviewStep((roomReviewPly??moves.length)+1)}>›</button><button disabled={!moves.length||roomReviewPly===null} onClick={()=>setRoomReviewStep(moves.length)}>⏭</button></div>
            {renderMoveHistory({list:moves,activePly:roomReviewPly??moves.length,onSelect:setRoomReviewStep})}
          </div>}
          {roomPanelTab==="chat"&&<div className="chat-box room-chat-box"><div className="room-chat-heading"><b>Oda sohbeti</b><small>{socketStatus==="connected"?"● Bağlı":"○ Bağlantı bekleniyor"}</small></div><div className="chat-messages" ref={roomChatRef}>{chatMessages.map((m,i)=><p key={i}><strong>{m.username}</strong> {m.message}</p>)}</div><form onSubmit={sendRoomChat}><input value={chatText} onChange={e=>setChatText(e.target.value)} placeholder="Mesaj yaz..." disabled={socketStatus!=="connected"}/><button className="primary" disabled={socketStatus!=="connected"||!chatText.trim()}>Gönder</button></form></div>}
          {roomPanelTab==="info"&&<div className="room-info-tab"><h3>Maç bilgisi</h3><p>Oda: <b>{room?.code||roomCode}</b></p><p>Süre: <b>{room?.timeControlMinutes||10} dakika</b></p><p>Durum: <b>{room?.status==="playing"?"Devam ediyor":room?.status==="finished"?"Tamamlandı":"Rakip bekleniyor"}</b></p>{!room?.guest&&<><button className="secondary full" onClick={()=>navigator.clipboard?.writeText(room?.code||roomCode)}>Oda kodunu kopyala</button><div className="room-invite room-info-invite"><small>Arkadaşlarını bu bağlantıyla davet et</small><a href={roomInviteUrl} target="_blank" rel="noreferrer">{roomInviteUrl}</a><button className="primary" onClick={copyRoomInviteLink}>Bağlantıyı kopyala</button></div></>}</div>}
          </div>
          {room?.status==="finished"&&<div className="room-rematch-panel"><span className="eyebrow">{room.unrated?"MAÇ SAYILMADI":"MAÇ TAMAMLANDI"}</span><h3>{room.unrated?"Erken terk edildi":room.result==="draw"?"Berabere!":room.result===(room.host?.id===user?.id?"white":"black")?"Tebrikler, kazandın!":"Maç sona erdi"}</h3>{room.unrated?<p>Her iki oyuncu da en az birer hamle yapmadan maç terk edildi. Bu maç kaydedilmedi; Elo puanı, istatistikler ve ödüller etkilenmedi.</p>:showFinishedReviewPrompt?<><p>Maçını Stockfish ile incelemek ister misin? Hamle doğruluğunu, hatalarını ve kaçan fırsatları görebilirsin.</p><button className="primary full" onClick={()=>{setShowFinishedReviewPrompt(false);setReplayMatch(current=>current||{id:room.matchId||("offline-room-"+room.code),moves:[...room.moves],white:room.host,black:room.guest,result:room.result,gameType:"online"});setPage("history");}}>♟ Maçı analiz et</button><button className="secondary full" onClick={()=>setShowFinishedReviewPrompt(false)}>Şimdi değil</button></>:<button className="secondary full" onClick={()=>{setReplayMatch(current=>current||{id:room.matchId||("offline-room-"+room.code),moves:[...room.moves],white:room.host,black:room.guest,result:room.result,gameType:"online"});setPage("history");}}>♟ Maçı analiz et</button>}<button className="primary full" onClick={()=>{socketRef.current?.emit("room:leave",{code:room?.code});currentRoomCode.current=null;roomRef.current=null;setRoom(null);setChatMessages([]);setRoomReviewPly(null);setRoomPlanArrows([]);roomPlanDragRef.current=null;setPage("online");findRoomAutomatically();}}>Yeni rakip bul</button></div>}<div className="room-bottom-actions"><button className="secondary" onClick={()=>setRoomPlanArrows([])}>Okları temizle</button>{!isRoomSpectator&&<><button className="secondary" disabled={room?.status!=="playing"} onClick={()=>socketRef.current?.emit("game:draw-offer",{code:room?.code})}>½ Beraberlik</button><button className="secondary" disabled={room?.status!=="playing"} onClick={()=>{if(window.confirm("Maçı terk etmek istediğine emin misin?"))socketRef.current?.emit("game:resign",{code:room?.code});}}>⚑ Terk Et</button></>}<button className="secondary" onClick={()=>{socketRef.current?.emit("room:leave",{code:room?.code});currentRoomCode.current=null;roomRef.current=null;setPage("online");setRoom(null);setChatMessages([]);setRoomReviewPly(null);setRoomPlanArrows([]);roomPlanDragRef.current=null;}}>Odadan ayrıl</button></div>
        </div>
      </div>}
      {page==="bots"&&<div className="page">
        <section className="social-page-heading"><span className="eyebrow">FTBCHESS YAPAY ZEKÂ RAKİPLERİ</span><h2>Rakibini seç</h2><p>Her birinin kendine özgü seviyesi var. Birini seç, tahtaya geç.</p></section>
        <div className="mode-grid bot-selection-grid">
          {[{name:"Piyon Ali",title:"Yeni başlayan",level:"easy",emoji:"♟",desc:"Sakin oynar, temel hamleleri öğrenmek için ideal."},{name:"NeonFox",title:"Başlangıç+",level:"easy",emoji:"🌱",desc:"Fırsat bulursa taş almaya çalışır."},{name:"KnightX",title:"Orta seviye",level:"medium",emoji:"⚔️",desc:"Taktikleri görmeye başlar, dikkatli ol."},{name:"DarkKing",title:"Zorlu rakip",level:"hard",emoji:"👑",desc:"Daha derin hesaplar, hataları affetmez."},{name:"Phantom",title:"Usta rakip",level:"hard",emoji:"🌙",desc:"Stockfish gücünü daha az gevşeterek kullanır."},{name:"Titan",title:"Büyük usta · En zor",level:"master",emoji:"♛",desc:"Stockfish 19'un tam gücüyle, hatasız oynamaya çalışır."}].map(bot=><button type="button" className="mode-card bot-card" key={bot.name} onClick={()=>startPractice(bot)}><span className="mode-icon">{bot.emoji}</span><b>{bot.name}</b><small>{bot.title}</small><p>{bot.desc}</p><span className="card-arrow">Oyna ↗</span></button>)}
        </div>
      </div>}
      {(page==="game"||page==="local")&&<div className="game-layout game-layout-modern">
        <div className="board-panel game-board-modern">
          <div className="board-top"><div><span className="eyebrow">{page==="local"?"ÇEVRİMDIŞI 1V1":"YAPAY ZEKÂ PRATİĞİ"}</span><h2>{page==="game"?selectedBot.name+" ile maç":status}</h2></div><button className="secondary" onClick={()=>{cancelStockfishSearch();setBoard(new Chess().fen());setMoves([]);}}>Yeni oyun</button></div>
          {boardResultMessage&&<div className={"game-result-banner "+(user?.equipped?.effect||"")}>{boardResultMessage}</div>}
          {renderBoard(true)}{renderMaterialScore()}
          <div className="board-footer"><span>{turn} sırası</span><span>{game.isGameOver()?"Oyun bitti":game.isCheck()?"Şah çekildi":`${moves.length} hamle`}</span></div>
        </div>
        <aside className="panel game-info game-info-modern">
          
          {renderMoveHistory()}
          {(page==="game"||page==="local")&&game.isGameOver()&&showFinishedReviewPrompt&&<div className="game-review-finish-prompt"><div><span className="eyebrow">MAÇ TAMAMLANDI</span><h3>Maçını analiz etmek ister misin?</h3><p>Stockfish ile hamle doğruluğunu, hatalarını ve kaçan fırsatları inceleyebilirsin.</p></div><div className="game-review-finish-actions"><button className="primary" onClick={()=>{setShowFinishedReviewPrompt(false);setPage("history");}}>♟ Maçı analiz et</button><button className="secondary" onClick={()=>setShowFinishedReviewPrompt(false)}>Şimdi değil</button></div></div>}
          {page==="game"&&!game.isGameOver()&&coachPanel()}
          {page==="local"&&<div className="local-game-note"><b>Çevrimdışı 1v1</b><small>Maç bittikten sonra Game Review bölümünde tüm hamleleri Stockfish ile inceleyebilirsin.</small></div>}
          <button className="secondary full" onClick={()=>{cancelStockfishSearch();setBoard(new Chess().fen());setMoves([]);}}>Oyunu sıfırla</button>
          <small className="engine-status-line">Stockfish 19 · {engineStatus==="ready"?"Motor hazır":engineStatus==="thinking"?"Hamle değerlendiriliyor…":engineStatus==="loading"?"Motor yükleniyor…":"Motor hatası"}.</small>
        </aside>
      </div>}
      {page==="news"&&<div className="page social-page"><section className="social-page-heading"><span className="eyebrow">FTBCHESS DUYURULARI</span><h2>Haberler</h2><p>Platformdaki yenilikler ve duyurular burada.</p></section>{newsItems.map(item=><article className="panel news-card" key={item.id}>{item.image&&<img src={item.image} alt={item.title}/>}<div className="news-card-copy"><small>{new Date(item.createdAt).toLocaleString("tr-TR")}</small><h3>{item.title}</h3><button type="button" className="secondary news-read-button" onClick={()=>setSelectedNewsItem(item)}>Haberi detaylı oku <span>→</span></button></div>{renderSocialInteractions(item,"news")}</article>)}{!newsItems.length&&<div className="panel"><p className="muted">Henüz yayınlanmış haber yok.</p></div>}</div>}
      {selectedNewsItem&&<div className="news-detail-backdrop" onClick={()=>setSelectedNewsItem(null)}><section className="panel news-detail-modal" role="dialog" aria-modal="true" aria-label="Haber detayı" onClick={e=>e.stopPropagation()}><div className="news-detail-top"><span className="eyebrow">FTBCHESS HABER</span><button type="button" className="secondary news-detail-close" onClick={()=>setSelectedNewsItem(null)}>✕ Kapat</button></div>{selectedNewsItem.image&&<img className="news-detail-image" src={selectedNewsItem.image} alt={selectedNewsItem.title}/>}<small className="news-detail-date">{new Date(selectedNewsItem.createdAt).toLocaleString("tr-TR")}</small><h2>{selectedNewsItem.title}</h2><p className="news-detail-body">{selectedNewsItem.body}</p>{renderSocialInteractions(selectedNewsItem,"news")}</section></div>}
      {page==="community"&&<div className="page social-page"><section className="social-page-heading"><span className="eyebrow">FTBCHESS TOPLULUĞU</span><h2>Topluluk</h2><p>Satranç konuş, fotoğraf paylaş, fikirlerini ve çıkartmalarını yayınla.</p></section>
        <form className="panel community-composer" onSubmit={submitCommunityPost}>
          <div className="community-composer-user">{renderPlayerAvatar(user,"♟","community-avatar")}<b>{user?.username}</b></div>
          <textarea rows="3" maxLength="2000" value={communityText} onChange={e=>setCommunityText(e.target.value)} placeholder="Aklından geçenleri toplulukla paylaş..."/>
          <div className="community-tools"><label className="secondary upload-avatar-button">📷 Fotoğraf ekle<input type="file" accept="image/png,image/jpeg,image/webp,image/gif" onChange={async e=>{try{setCommunityImage(await readImageFile(e.target.files?.[0]));}catch(err){setError(err.message);}}}/></label><label className="community-overlay-input">Fotoğraf üstü yazı<input maxLength="180" value={communityOverlay} onChange={e=>setCommunityOverlay(e.target.value)} placeholder="Fotoğrafın üzerine yaz..."/></label></div>
          <div className="community-stickers"><span>Çıkartma:</span>{["♟","♛","🏆","🔥","😂","❤️","👏","🤯","🎉","😎","💡","♞"].map(sticker=><button type="button" className={communitySticker===sticker?"selected":""} key={sticker} onClick={()=>setCommunitySticker(v=>v===sticker?"":sticker)}>{sticker}</button>)}</div>
          {communityImage&&<div className="community-image-preview"><img src={communityImage} alt="Gönderi önizlemesi"/>{communityOverlay&&<b>{communityOverlay}</b>}{communitySticker&&<span>{communitySticker}</span>}<button type="button" onClick={()=>setCommunityImage("")}>Fotoğrafı kaldır</button></div>}
          <button className="primary" disabled={!communityText.trim()&&!communityImage&&!communitySticker}>Paylaş</button>
        </form>
        <div className="community-feed">{communityPosts.map(post=><article className="panel community-post" key={post.id}><div className="community-post-head">{renderPlayerAvatar(post,"♟","community-avatar")}<div><b>{post.username}</b><small>{new Date(post.createdAt).toLocaleString("tr-TR")}</small></div>{post.userId===user?.id&&<button className="danger-button" onClick={()=>deleteCommunityPost(post)}>Sil</button>}</div>{post.text&&<p className="community-post-text">{post.text}</p>}{post.image&&<div className="community-post-image"><img src={post.image} alt="Topluluk fotoğrafı"/>{post.overlayText&&<b>{post.overlayText}</b>}{post.sticker&&<span>{post.sticker}</span>}</div>}{!post.image&&post.sticker&&<div className="community-big-sticker">{post.sticker}</div>}{renderSocialInteractions(post,"community")}</article>)}{!communityPosts.length&&<div className="panel"><p className="muted">Henüz gönderi yok. İlk paylaşımı sen yap!</p></div>}</div>
      </div>}
      {page==="profile"&&user&&<div className="page profile-page">
        <section className="profile-hero">{renderPlayerAvatar(user,"♟","profile-big-avatar")}<div className="profile-hero-copy"><span className="eyebrow">OYUNCU PROFİLİ ✨</span><h2>{user.username}</h2><p>{avatarProductNames[user.equipped?.avatar]||"Varsayılan profil görseli"} · {user.membership?.tier?("ftb "+(user.membership.tier==="premium"?"Premium":"Pro")):"ftbChess oyuncusu"}</p><div className="profile-hero-actions"><button className="primary" onClick={loadMarket}>🎀 Profilini özelleştir</button><button className="secondary" onClick={showHistory}>Maç geçmişim</button></div></div></section>
        <div className="profile-stat-grid"><article className="profile-stat-card pink"><span>🏆</span><small>ELO PUANI</small><b>{Number(user.rating||200).toLocaleString("tr-TR")}</b></article><article className="profile-stat-card gold"><span>🌟</span><small>GALİBİYET</small><b>{user.wins||0}</b></article><article className="profile-stat-card blue"><span>💫</span><small>BERABERLİK</small><b>{user.draws||0}</b></article><article className="profile-stat-card green"><span>🪙</span><small>FTBCOIN</small><b>{Number(user.coins||0).toLocaleString("tr-TR")}</b></article></div>
        <section className="panel profile-details"><div><span className="eyebrow">PROFİL GÖRÜNÜMÜ</span><h3>Senin satranç tarzın 💗</h3><p>Seçtiğin vektör profil görseli ve çerçeven online maçlarda da rakibine görünür.</p><div className="profile-equipped-list"><span>🧸 Profil: <b>{avatarProductNames[user.equipped?.avatar]||"Varsayılan görsel"}</b></span><span>🖼️ Çerçeve: <b>{user.equipped?.frame?"Etkin":"Varsayılan"}</b></span><span>♟️ Taş seti: <b>{user.equipped?.pieces?"Özel set etkin":"Klasik"}</b></span></div></div><div className="profile-photo-box"><div className="profile-photo-preview">{renderPlayerAvatar(user,"♟","profile-preview-avatar")}</div><small>{user.membership?"Fotoğraf yükleme hakkın açık.":"Fotoğraf yükleme ftb Pro veya Premium üyeliği gerektirir."}</small><label className="primary upload-avatar-button">📷 Fotoğraf seç<input type="file" accept="image/*,.heic,.heif" onChange={uploadProfilePhoto} disabled={!user.membership}/></label></div></section>
        <section className="panel profile-danger-zone"><span className="eyebrow">HESAP YÖNETİMİ</span><h3>Hesabını sil</h3><p>Hesabın, profil bilgilerin, Coin bakiyen ve maç kayıtların kalıcı olarak silinir. Bu işlem geri alınamaz.</p><button className="danger" onClick={deleteAccount}>Hesabımı kalıcı olarak sil</button></section>
        <section className="profile-bottom-actions"><button className="secondary" onClick={loadMarket}>🛍️ Marketi aç</button><button className="secondary" onClick={()=>setPage("friends")}>💌 Arkadaşlarım</button><button className="secondary" onClick={showLeaderboard}>👑 Sıralamada beni göster</button></section>
      </div>}
      {page==="market"&&<div className="page market-page">
        <section className="market-hero"><div><span className="eyebrow">FTBCHESS MAĞAZASI</span><h2>Tarzını seç. Tahtanı kişiselleştir.</h2><p>Coin kazan, özel ürünleri aç ve hesabını sana göre düzenle.</p></div><div className="coin-wallet"><small>Cüzdanın</small><strong>🪙 {marketData.coins.toLocaleString("tr-TR")} ftbCoin</strong><small>{marketData.membership?("Aktif üyelik: ftb "+(marketData.membership.tier==="premium"?"Premium":"Pro")):"Ücretsiz üyelik"}</small></div></section>
        <section className="panel daily-reward-card"><div><span className="eyebrow">GÜNLÜK HEDİYE</span><h3>{dailyReward.canClaim?"Günlük Coin ödülün hazır!":"Günlük ödül takvimi"}</h3><p>{dailyReward.canClaim?"Bugünkü ödülünü al, 7 günlük serini sürdür.":dailyReward.nextClaimAt?"Bir sonraki ödül: "+new Date(dailyReward.nextClaimAt).toLocaleString("tr-TR"):"Her 24 saatte bir Coin kazan."}</p><small>Giriş serisi: {dailyReward.streak||0}. gün · {dailyReward.canClaim?"Bugünkü ödül: "+dailyReward.reward:"Ödül süresi bekleniyor."}</small></div><button className="primary" disabled={!dailyReward.canClaim||dailyRewardLoading} onClick={claimDailyReward}>{dailyRewardLoading?"Alınıyor…":dailyReward.canClaim?"🎁 Günlük ödülü al":"Ödül bekleniyor"}</button></section>
        <div className="daily-reward-track">{(dailyReward.rewards||[40,60,80,100,140,180,250]).map((reward,index)=><div className={"daily-reward-day "+(dailyReward.streak>index?"claimed":"")} key={index}><b>{index+1}. gün</b><span>🪙 {reward}</span></div>)}</div>
        <div className="market-memberships"><article className="membership-card pro"><span className="eyebrow">ÖZEL ÜYELİK</span><h3>ftb Pro</h3><p>Özel profil rozeti, çerçeveler, profil fotoğrafı yükleme, gelişmiş kişiselleştirme ve özel oyun temaları.</p><b>1 günlük ve 30 günlük paketler</b></article><article className="membership-card premium"><span className="eyebrow">EN ÜST SEVİYE</span><h3>ftb Premium</h3><p>Pro'nun tüm özellikleri, Premium rozet, GIF profil fotoğrafı, özel animasyonlar ve ayrıcalıklı profil görünümleri.</p><b>1 günlük ve 30 günlük paketler</b></article></div>
        <div className="market-toolbar">{[["all","Tümü"],["avatar","Profil görselleri"],["frame","Çerçeveler"],["board","Tahta temaları"],["pieces","Taş setleri"],["effect","Efektler"],["membership","Üyelikler"]].map(([key,label])=><button key={key} className={marketCategory===key?"active":""} onClick={()=>setMarketCategory(key)}>{label}</button>)}</div>
        <div className="market-grid">{marketData.products.filter(product=>marketCategory==="all"||product.category===marketCategory).map(product=>{const owned=marketData.inventory.includes(product.id);return <article className={"market-product market-product-"+product.category+" "+(product.category==="membership"?"market-membership-product":"")} key={product.id}><div className={"market-product-art "+(product.preview||product.category)}>{renderMarketProductArt(product)}</div><div className="market-product-info"><small>{({avatar:"PROFİL",frame:"ÇERÇEVE",board:"TAHTA",pieces:"TAŞ SETİ",effect:"EFEKT",membership:"ÜYELİK"})[product.category]}</small><h3>{product.name}</h3><p>{product.description}</p><strong>🪙 {Number(product.price).toLocaleString("tr-TR")} Coin</strong></div>{owned?(product.category==="membership"?<button className="secondary full" disabled>Satın alındı</button>:product.category==="pieces"?<div className="market-piece-actions"><button className="secondary full" onClick={()=>equipMarketProduct(product,"white")}>{marketData.equipped?.pieces?.white===product.id?"Beyazda kullanılıyor":"Beyazda kullan"}</button><button className="secondary full" onClick={()=>equipMarketProduct(product,"black")}>{marketData.equipped?.pieces?.black===product.id?"Siyahda kullanılıyor":"Siyahda kullan"}</button><button className="primary full" onClick={()=>equipMarketProduct(product,"both")}>İki tarafa uygula</button></div>:<button className="secondary full" onClick={()=>equipMarketProduct(product)}>{marketData.equipped?.[product.category]===product.id?"Kullanılıyor":"Kullan"}</button>):<button className="primary full" disabled={marketBuying||marketData.coins<product.price} onClick={()=>buyMarketProduct(product)}>{marketBuying?"İşleniyor…":"Satın al"}</button>}</article>})}</div>
        <section className="panel market-profile"><div className="market-profile-preview">{renderPlayerAvatar(user,"♟","market-preview-avatar")}</div><div><span className="eyebrow">PROFİL KİŞİSELLEŞTİRME</span><h3>Profil fotoğrafını yükle</h3><p>ftb Pro veya ftb Premium üyeliğiyle kendi fotoğrafını kullan. Premium üyeler GIF de yükleyebilir.</p><small>{marketData.membership?"Üyeliğin aktif. Fotoğraf yükleyebilirsin.":"Bu özellik için aktif ftb Pro veya ftb Premium gerekir."}</small></div><label className="primary upload-avatar-button">Fotoğraf seç<input type="file" accept="image/*,.heic,.heif" onChange={uploadProfilePhoto} disabled={!marketData.membership}/></label></section>
        <section className="panel"><h3>Coin hareketlerin</h3>{marketData.transactions.slice(0,20).map(tx=><div className="admin-list-row" key={tx.id}><b>{tx.details?.productName||({match_win:"Maç galibiyeti",match_draw:"Beraberlik",match_loss:"Mağlubiyet ödülü",win_streak_bonus:"Seri galibiyet bonusu",daily_reward:"Günlük giriş ödülü",tournament_prize:"Turnuva ödülü",admin_grant:"Yönetici hediyesi"})[tx.type]||tx.type}</b><strong>{tx.amount>0?"+":""}{tx.amount} Coin</strong><small>{new Date(tx.createdAt).toLocaleString("tr-TR")}</small></div>)}{!marketData.transactions.length&&<p className="muted">Henüz Coin hareketin yok.</p>}</section>
      </div>}
      {page==="leaderboard"&&<div className="page leaderboard-page"><div className="panel leaderboard"><span className="eyebrow">REKABET</span><h2>Oyuncu sıralaması</h2><div className="leader-head"><span>#</span><span>Oyuncu</span><span>ELO</span><span>Galibiyet</span></div><div className="leader-list">{leaderboard.slice(0,50).map((u,i)=><div className="leader-row" key={u.id}><span>{i+1}</span><div className="leader-player">{renderPlayerAvatar(u,"♟","leader-avatar")}<b>{u.username}{u.id===user?.id?" (Sen)":""}</b></div><strong>{u.rating}</strong><span>{u.wins}</span></div>)}</div>{!leaderboard.length&&<p className="muted">Henüz sıralamada oyuncu yok. İlk hesabı açanlardan biri ol!</p>}</div></div>}
             {page==="puzzle"&&<DailyPuzzle api={API} token={token} user={user} onSolved={data=>{if(Number.isFinite(Number(data.coins)))setUser(current=>current?({...current,coins:Number(data.coins)}):current);if(data.reward)setNotice("Günün bulmacasını çözdün! "+data.reward+" Coin kazandın.");}}/>}
       {page==="achievements"&&<div className="page achievements-page">
         <section className="achievements-heading"><div><span className="eyebrow">FTBCHESS · HEDEFLER</span><h2>Başarımlar</h2><p>Oynadıkça, geliştikçe ve arkadaşlarınla buluştukça yeni rozetler kazan.</p></div><button className="secondary" onClick={loadAchievements}>↻ Yenile</button></section>
         {achievementData.stats&&<div className="achievement-stat-grid"><div className="panel"><small>Toplam maç</small><b>{achievementData.stats.games}</b></div><div className="panel"><small>Galibiyet</small><b>{achievementData.stats.wins}</b></div><div className="panel"><small>ELO</small><b>{achievementData.stats.rating}</b></div><div className="panel"><small>Analiz edilen</small><b>{achievementData.stats.analyzed}</b></div></div>}
         <div className="achievement-grid">{achievementData.achievements.map(item=><article className={"achievement-card "+(item.earned?"earned":"locked")} key={item.id}><div className="achievement-icon">{item.icon}</div><div className="achievement-copy"><div className="achievement-name-row"><h3>{item.name}</h3><span>{item.earned?"Kazanıldı":"Kilitli"}</span></div><p>{item.description}</p><div className="achievement-progress"><i style={{width:(item.current/item.target*100)+"%"}}/></div><small>{item.current.toLocaleString("tr-TR")} / {item.target.toLocaleString("tr-TR")}</small></div></article>)}</div>
         {!achievementData.achievements.length&&<p className="muted">Başarımlar yükleniyor…</p>}
       </div>}
{page==="friends"&&<div className="panel leaderboard"><span className="eyebrow">TOPLULUK</span><h2>Arkadaşlar</h2><form className="friend-form" onSubmit={sendFriendRequest}><label>Oyuncu ara ve arkadaş ekle<div className="friend-search-wrap"><input value={friendName} onChange={e=>{setFriendName(e.target.value);setSelectedFriend(null);setError("");setNotice("");}} onFocus={()=>{if(friendName.trim().length>=2)setFriendName(v=>v);}} placeholder="Kullanıcı adını yaz… (örn. asmdıeapromax)" autoComplete="off"/>{friendSearchLoading&&<small className="friend-search-status">Aranıyor…</small>}{friendSuggestions.length>0&&!selectedFriend&&<div className="friend-suggestions">{friendSuggestions.map(player=><div className="friend-suggestion-row" key={player.id}><button type="button" className="friend-suggestion-select" onClick={()=>{setSelectedFriend(player);setFriendName(player.username);setFriendSuggestions([]);}}><span><b>{player.username}</b><small>{player.rating} ELO</small></span></button>{player.friend?<small className="friend-suggestion-state">Zaten arkadaş</small>:player.requestPending?<small className="friend-suggestion-state">İstek gönderildi</small>:<button type="button" className="friend-suggestion-add" onClick={()=>sendFriendRequestTo(player)}>＋ Arkadaş ekle</button>}</div>)}</div>}{friendName.trim().length>=2&&!friendSearchLoading&&!friendSuggestions.length&&!selectedFriend&&<small className="friend-search-status">Eşleşen oyuncu bulunamadı.</small>}</div></label><button className="primary" disabled={!selectedFriend||selectedFriend.friend||selectedFriend.requestPending}>Arkadaş ekle</button></form>{selectedFriend&&<p className="friend-selected">Seçilen oyuncu: <b>{selectedFriend.username}</b> · {selectedFriend.rating} ELO</p>}<h3>Gelen istekler</h3>{friendRequests.map(f=><div className="friend-entry" key={f.id}><b className="friend-entry-name">{f.username}</b><span className="friend-entry-rating">{f.rating} ELO</span><button className="primary friend-entry-action" onClick={()=>acceptFriend(f.id)}>Kabul et</button></div>)}{!friendRequests.length&&<p className="muted">Bekleyen arkadaşlık isteği yok.</p>}<h3>Arkadaşlarını maça davet et</h3><div className="friend-invite-time"><span>Maç süresi</span>{[1,3,5,10,15,20].map(minutes=><button type="button" key={minutes} className={roomTimeControl===minutes?"selected":""} onClick={()=>setRoomTimeControl(minutes)}>{minutes} dk</button>)}</div><h3>Arkadaş listen</h3>{friends.map(f=><div className="friend-entry friend-entry-list" key={f.id}><b className="friend-entry-name">{f.username}</b><strong className="friend-entry-rating">{f.rating} ELO</strong><span className="friend-entry-meta">{f.wins} galibiyet</span><div className="friend-actions"><button type="button" className="secondary friend-chat-button" onClick={()=>{setSelectedChatFriend(f);setFriendMessages([]);setFriendMessageDraft("");}}>💬 Sohbet</button><button className="primary friend-invite-button" disabled={sendingInviteTo===f.id} onClick={()=>sendGameInvite(f)}>{sendingInviteTo===f.id?"Gönderiliyor…":"♟ Maça davet et"}</button></div></div>)}{!friends.length&&<p className="muted">Henüz arkadaş eklemedin.</p>}{selectedChatFriend&&<section className="friend-chat-panel"><div className="friend-chat-heading"><div><span className="eyebrow">ÖZEL MESAJLAŞMA</span><h3>{selectedChatFriend.username}</h3></div><button type="button" className="secondary small" onClick={()=>setSelectedChatFriend(null)}>Sohbeti kapat</button></div><div className="friend-chat-messages">{friendChatLoading&&!friendMessages.length?<p className="muted">Mesajlar yükleniyor…</p>:friendMessages.map(message=><div className={"friend-chat-bubble "+(message.fromId===user?.id?"mine":"theirs")} key={message.id}><span>{message.fromId===user?.id?"Sen":message.fromUsername}</span><p>{message.text}</p><time>{new Date(message.createdAt).toLocaleTimeString("tr-TR",{hour:"2-digit",minute:"2-digit"})}</time></div>)}{!friendChatLoading&&!friendMessages.length&&<p className="muted">Henüz mesaj yok. İlk mesajı sen gönder!</p>}</div><form className="friend-chat-compose" onSubmit={sendFriendMessage}><input value={friendMessageDraft} onChange={event=>setFriendMessageDraft(event.target.value)} maxLength={1000} placeholder={selectedChatFriend.username+" kişisine mesaj yaz…"} /><button type="submit" className="primary" disabled={!friendMessageDraft.trim()}>Gönder ↗</button></form><small className="friend-chat-note">Mesajlar yalnızca seninle arkadaşın arasında görünür.</small></section>}</div>}
      {page==="history"&&<div className="page game-history-page">
        <div className="history-page-heading"><div><span className="eyebrow">FTBCHESS · GAME CENTER</span><h2>{replayMatch?"Game Review":"Maç geçmişi"}</h2><p>{replayMatch?"Her hamleyi incele, motor önerisini karşılaştır ve oyunu tekrar oynat.":"Bilgisayar, çevrimdışı ve online maçlarının tamamı."}</p></div>{replayMatch&&<button className="secondary" onClick={()=>{setReplayAutoPlay(false);setReplayMatch(null);}}>← Maç geçmişi</button>}</div>
                 {!replayMatch&&(()=>{const mine=matchHistory.filter(match=>String(match.white?.id)===String(user?.id)||String(match.black?.id)===String(user?.id));const wins=mine.filter(match=>(match.result==="white"&&String(match.white?.id)===String(user?.id))||(match.result==="black"&&String(match.black?.id)===String(user?.id))).length;const draws=mine.filter(match=>match.result==="draw").length;const accuracy=mine.map(match=>{const isWhite=String(match.white?.id)===String(user?.id);const own=match.analysis?.accuracy;return own?.[isWhite?"white":"black"]!==undefined?Number(own[isWhite?"white":"black"]):null;}).filter(value=>Number.isFinite(value));const averageAccuracy=accuracy.length?Math.round(accuracy.reduce((sum,value)=>sum+value,0)/accuracy.length):null;const errors=mine.reduce((sum,match)=>{const isWhite=String(match.white?.id)===String(user?.id);return sum+(match.analysis?.moves||[]).filter(item=>item.ply&&(isWhite?item.ply%2===1:item.ply%2===0)&&["Küçük hata","Hata","Büyük hata","Kazanma fırsatı kaçtı","Mat fırsatı kaçtı"].includes(item.label)).length;},0);const decisive=Math.max(0,mine.length-draws);const rate=decisive?Math.round(wins/decisive*100):0;return <section className="performance-summary panel"><div className="performance-heading"><div><span className="eyebrow">OYUN ANALİZİ</span><h3>Maç performans raporu</h3></div><span>{mine.length} kayıtlı maç</span></div><div className="performance-metrics"><div><small>Galibiyet</small><b>{wins}</b></div><div><small>Kazanma oranı</small><b>{rate}%</b></div><div><small>Beraberlik</small><b>{draws}</b></div><div><small>Ortalama doğruluk</small><b>{averageAccuracy===null?"—":averageAccuracy+"%"}</b></div><div><small>İncelenen maç</small><b>{accuracy.length}</b></div><div><small>Tespit edilen hata</small><b>{errors}</b></div></div><p>Doğruluk ve hata değerleri yalnızca Stockfish ile analiz edilmiş maçlardan hesaplanır.</p></section>;})()}
{replayMatch&&<section className="history-replay-card">
          <div className="review-result-header"><div><span className="eyebrow">GAME REVIEW · MAÇ TAMAMLANDI</span><h2>{replayMatch.result==="draw"?"Berabere":replayMatch.result==="white"?(replayMatch.white?.username||"Beyaz")+" kazandı":(replayMatch.black?.username||"Siyah")+" kazandı"}</h2><p>{replayMatch.white?.username||"Beyaz"} <span>vs</span> {replayMatch.black?.username||"Siyah"} · {replayMatch.gameType==="bot"?"Bilgisayara karşı":replayMatch.gameType==="local"?"Çevrimdışı 1v1":"Çevrimiçi maç"}</p></div><div className="review-result-progress">{analysisState.matchId===replayMatch.id&&analysisState.status==="running"?"Analiz ediliyor…":replayMatch.analysis?.moves?.length?"Analiz hazır":"Analiz başlatılıyor…"}</div></div>
          <div className="history-review-layout">
            <div className="history-review-board">
              <div className="review-board-heading"><div><b>Maç tahtası</b><small>Hamle {replayPly}/{(replayMatch.moves||[]).length}</small></div></div>
              {renderBoard(false)}
              <div className="room-replay-controls review-replay-controls"><button disabled={replayPly===0} onClick={()=>setReplayStep(replayMatch,0)}>⏮</button><button disabled={replayPly===0} onClick={()=>setReplayStep(replayMatch,replayPly-1)}>‹</button><button className="replay-play-button" onClick={()=>{if(replayPly>=(replayMatch.moves||[]).length)setReplayStep(replayMatch,0);setReplayAutoPlay(value=>!value);}}>{replayAutoPlay?"Ⅱ Durdur":"▶ Oynat"}</button><select aria-label="Tekrar hızı" value={replaySpeed} onChange={event=>setReplaySpeed(Number(event.target.value))}><option value="1100">0.5×</option><option value="650">1×</option><option value="320">2×</option></select><button disabled={replayPly>=(replayMatch.moves||[]).length} onClick={()=>setReplayStep(replayMatch,replayPly+1)}>›</button><button disabled={replayPly>=(replayMatch.moves||[]).length} onClick={()=>setReplayStep(replayMatch,(replayMatch.moves||[]).length)}>⏭</button></div>
            </div>
            <aside className="history-review-sidebar">
              {renderMatchAnalysis()}
              <div className="history-review-moves">{renderMoveHistory({list:replayMatch.moves||[],reviews:(analysisState.matchId===replayMatch.id&&analysisState.status==="done"?analysisState.moves:replayMatch.analysis?.moves)||[],activePly:replayPly,onSelect:ply=>setReplayStep(replayMatch,ply)})}</div>
            </aside>
          </div>
        </section>}
        {!replayMatch&&<div className="history-match-grid">{matchHistory.map(m=><article className="history-card history-match-card" key={m.id}><div className="history-card-players"><b>{m.white?.username||"Beyaz"}</b><span>vs</span><b>{m.black?.username||"Siyah"}</b></div><small>{new Date(m.endedAt).toLocaleString("tr-TR")} · {m.gameType==="bot"?"Bilgisayar maçı":m.gameType==="local"?"Çevrimdışı 1v1":m.gameType==="online"?"Online maç":"Maç"}</small><strong>{m.result==="draw"?"Berabere":m.result==="white"?(m.white?.username||"Beyaz")+" kazandı":(m.black?.username||"Siyah")+" kazandı"}</strong><small>{(m.moves||[]).length} yarım hamle · {m.isLocal?"Cihaz kaydı":"Sunucu kaydı"}</small><button className="secondary" onClick={()=>{setReplayAutoPlay(false);setReplayMatch(m);setReplayPly(0);setAnalysisState({matchId:m.id,status:"idle",progress:0,total:0,moves:[],accuracy:null,error:""});}}>Maçı incele →</button>{m.analysis?.moves?.length>0&&<span className="analysis-ready-tag">Analiz hazır</span>}</article>)}{!matchHistory.length&&<p className="muted">Henüz tamamlanmış maç kaydın yok. Bilgisayara karşı maçların da burada görünür.</p>}</div>}
      </div>}
      
    {bugReportOpen&&<div className="bug-report-backdrop" onClick={()=>{if(!bugReportSending)setBugReportOpen(false);}}>
        <section className="bug-report-dialog" role="dialog" aria-modal="true" aria-labelledby="bug-report-title" onClick={event=>event.stopPropagation()}>
          <div className="bug-report-dialog-head"><div><span className="eyebrow">FTB CHESS · GERİ BİLDİRİM</span><h2 id="bug-report-title">Hata bildir</h2><p>Karşılaştığın sorunu yaz. Bildirimin doğrudan yönetici paneline ulaşacak.</p></div><button type="button" className="secondary bug-report-close" disabled={bugReportSending} onClick={()=>setBugReportOpen(false)}>×</button></div>
          <form onSubmit={submitBugReport}>
            <label>Bildirim türü<select value={bugReportCategory} onChange={event=>setBugReportCategory(event.target.value)}><option value="bug">Hata / çalışmayan özellik</option><option value="display">Tasarım / görünüm sorunu</option><option value="performance">Yavaşlık / performans</option><option value="suggestion">Öneri</option><option value="other">Diğer</option></select></label>
            <label>Başlık <input maxLength="120" value={bugReportTitle} onChange={event=>setBugReportTitle(event.target.value)} placeholder="Örn. Günün bulmacası açılmıyor"/></label>
            <label>Ne oldu? <textarea required minLength={10} maxLength={4000} rows={5} value={bugReportMessage} onChange={event=>setBugReportMessage(event.target.value)} placeholder="Ne yaparken bu sorunla karşılaştın? Beklediğin neydi, ne oldu?"/></label>
            <div className="bug-report-page-context">Bulunduğun sayfa: <b>{page}</b> · Teknik cihaz bilgisi otomatik eklenecek.</div>
            {bugReportError&&<p className="bug-report-error">{bugReportError}</p>}
            <div className="bug-report-dialog-actions"><button type="button" className="secondary" disabled={bugReportSending} onClick={()=>setBugReportOpen(false)}>Vazgeç</button><button type="submit" className="primary" disabled={bugReportSending||bugReportMessage.trim().length<10}>{bugReportSending?"Gönderiliyor…":"Bildirimi gönder"}</button></div>
          </form>
        </section>
      </div>}
    
    </main>
  </div>;
}
export default App;
