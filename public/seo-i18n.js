const LANGUAGES = [["af","Afrikaans"],["sq","Shqip"],["am","አማርኛ"],["ar","العربية"],["hy","Հայերեն"],["as","অসমীয়া"],["ay","Aymar aru"],["bm","Bamanankan"],["bho","भोजपुरी"],["dv","ދިވެހި"],["doi","डोगरी"],["ee","Eʋegbe"],["gn","Avañe’ẽ"],["gom","कोंकणी"],["ilo","Ilokano"],["kri","Krio"],["lg","Luganda"],["ln","Lingála"],["mai","मैथिली"],["mni-Mtei","মেইতেই লোন্"],["lus","Mizo ṭawng"],["om","Afaan Oromoo"],["qu","Runasimi"],["sa","संस्कृतम्"],["nso","Sesotho sa Leboa"],["ti","ትግርኛ"],["ts","itsonga"],["tw","Twi"],["zh-HK","繁體中文（香港）"],["az","Azərbaycanca"],["eu","Euskara"],["be","Беларуская"],["bn","বাংলা"],["bs","Bosanski"],["bg","Български"],["ca","Català"],["ceb","Cebuano"],["zh-CN","简体中文"],["zh-TW","繁體中文"],["co","Corsu"],["hr","Hrvatski"],["cs","Čeština"],["da","Dansk"],["nl","Nederlands"],["en","English"],["eo","Esperanto"],["et","Eesti"],["fi","Suomi"],["fr","Français"],["fy","Frysk"],["gl","Galego"],["ka","ქართული"],["de","Deutsch"],["el","Ελληνικά"],["gu","ગુજરાતી"],["ht","Kreyòl ayisyen"],["ha","Hausa"],["haw","ʻŌlelo Hawaiʻi"],["he","עברית"],["hi","हिन्दी"],["hmn","Hmong"],["hu","Magyar"],["is","Íslenska"],["ig","Igbo"],["id","Bahasa Indonesia"],["ga","Gaeilge"],["it","Italiano"],["ja","日本語"],["jv","Basa Jawa"],["kn","ಕನ್ನಡ"],["kk","Қазақша"],["km","ខ្មែរ"],["rw","Kinyarwanda"],["ko","한국어"],["ku","Kurdî"],["ky","Кыргызча"],["lo","ລາວ"],["la","Latina"],["lv","Latviešu"],["lt","Lietuvių"],["lb","Lëtzebuergesch"],["mk","Македонски"],["mg","Malagasy"],["ms","Bahasa Melayu"],["ml","മലയാളം"],["mt","Malti"],["mi","Māori"],["mr","मराठी"],["mn","Монгол"],["my","မြန်မာ"],["ne","नेपाली"],["no","Norsk"],["ny","Chichewa"],["or","ଓଡ଼ିଆ"],["ps","پښتو"],["fa","فارسی"],["pl","Polski"],["pt","Português"],["pa","ਪੰਜਾਬੀ"],["ro","Română"],["ru","Русский"],["sm","Gagana Samoa"],["gd","Gàidhlig"],["sr","Српски"],["st","Sesotho"],["sn","chiShona"],["sd","سنڌي"],["si","සිංහල"],["sk","Slovenčina"],["sl","Slovenščina"],["so","Soomaali"],["es","Español"],["su","Basa Sunda"],["sw","Kiswahili"],["sv","Svenska"],["tl","Filipino"],["tg","Тоҷикӣ"],["ta","தமிழ்"],["tt","Татарча"],["te","తెలుగు"],["th","ไทย"],["tr","Türkçe"],["tk","Türkmençe"],["uk","Українська"],["ur","اردو"],["ug","ئۇيغۇرچە"],["uz","Oʻzbekcha"],["vi","Tiếng Việt"],["cy","Cymraeg"],["xh","isiXhosa"],["yi","ייִדיש"],["yo","Yorùbá"],["zu","isiZulu"]];
const AVAILABLE = new Set(LANGUAGES.map(([code])=>code));
const CACHE = new Map();
const RECORDS = new Map();
let generation = 0;
let observer = null;
let debounceTimer = null;
const SELECTOR = document.getElementById("ftb-language");

function detectLanguage(){
  const options=[...(navigator.languages||[]),navigator.language||"tr"];
  for(const item of options){
    const value=String(item).toLowerCase();
    if(value.startsWith("zh-hk"))return "zh-HK";
    if(value.startsWith("zh-tw"))return "zh-TW";
    if(value.startsWith("zh"))return "zh-CN";
    if(value.startsWith("mni"))return "mni-Mtei";
    const base=value.split("-")[0];
    if(AVAILABLE.has(base))return base;
  }
  return "tr";
}
function currentChoice(){
  try{
    const saved=localStorage.getItem("ftbchess_language")||"auto";
    return saved==="auto"||AVAILABLE.has(saved)?saved:"auto";
  }catch{return "auto";}
}
function targetLanguage(choice){return choice==="auto"?detectLanguage():choice;}
function skipped(el){
  return !el||!!el.closest('script,style,noscript,svg,canvas,code,pre,select,option,textarea,[contenteditable="true"],[data-ftb-no-translate],.brand,.language-switcher');
}
function translatable(value){
  const s=value.trim();
  return s.length>=2&&s.length<=900&&!/^https?:\/\//i.test(s)&&! /^[\d\s.,:;!?…+\-×÷=(){}\[\]\\|♟♜♞♝♛♚♔♕♖♗♘♙]+$/u.test(s);
}
async function translate(source,target){
  const key=target+"\u0000"+source;
  if(CACHE.has(key))return CACHE.get(key);
  const params=new URLSearchParams({client:"gtx",sl:"auto",tl:target,dt:"t",q:source});
  const response=await fetch("https://translate.googleapis.com/translate_a/single?"+params.toString(),{mode:"cors",credentials:"omit",headers:{Accept:"application/json"}});
  if(!response.ok)throw new Error("Translation unavailable");
  const data=await response.json();
  const result=Array.isArray(data?.[0])?data[0].map(part=>part?.[0]||"").join("").trim():"";
  if(!result)throw new Error("Empty translation");
  CACHE.set(key,result);
  return result;
}
function restore(){
  for(const [node,record] of RECORDS){
    if(node.isConnected&&record.translated!==null&&node.nodeValue===record.translated)node.nodeValue=record.source;
    record.translated=null;
  }
}
async function translateNode(node,target,token){
  if(token!==generation||!node.isConnected||!node.parentElement||skipped(node.parentElement))return;
  const raw=node.nodeValue||"";
  if(!translatable(raw))return;
  let record=RECORDS.get(node);
  if(!record){record={source:raw,translated:null};RECORDS.set(node,record);}
  else if(record.translated===raw)return;
  else if(record.translated!==null&&record.translated!==raw){record.source=raw;record.translated=null;}
  const source=raw.trim();
  try{
    const translated=await translate(source,target);
    if(token!==generation||!node.isConnected||node.nodeValue!==raw)return;
    const value=(raw.match(/^\s*/)?.[0]||"")+translated+(raw.match(/\s*$/)?.[0]||"");
    record.source=raw;record.translated=value;node.nodeValue=value;
  }catch{/* Preserve the original language if translation is unavailable. */}
}
async function scan(root,target,token){
  if(token!==generation||!root)return;
  const scope=root.nodeType===Node.DOCUMENT_NODE?root.body:root;
  const walker=document.createTreeWalker(scope,NodeFilter.SHOW_TEXT);
  const nodes=[];let node;
  while((node=walker.nextNode()))if(node.parentElement&&!skipped(node.parentElement)&&translatable(node.nodeValue||""))nodes.push(node);
  let index=0;
  const worker=async()=>{while(index<nodes.length&&token===generation){const current=nodes[index++];await translateNode(current,target,token);}};
  await Promise.all([worker(),worker(),worker(),worker()]);
}
function setLanguage(choice){
  generation++;
  const token=generation;
  observer?.disconnect();observer=null;
  if(debounceTimer)clearTimeout(debounceTimer);
  restore();
  const target=targetLanguage(choice);
  document.documentElement.lang=target;
  if(SELECTOR)SELECTOR.value=choice;
  try{localStorage.setItem("ftbchess_language",choice);}catch{}
  if(target==="tr")return;
  scan(document.body,target,token);
  observer=new MutationObserver(records=>{
    if(token!==generation)return;
    const roots=[];
    for(const record of records){
      if(record.type==="characterData")roots.push(record.target.parentElement||record.target);
      else for(const added of record.addedNodes)if(added.nodeType===Node.ELEMENT_NODE)roots.push(added);
    }
    if(!roots.length)return;
    if(debounceTimer)clearTimeout(debounceTimer);
    debounceTimer=setTimeout(()=>roots.forEach(root=>scan(root,target,token)),100);
  });
  observer.observe(document.body,{subtree:true,childList:true,characterData:true});
}
if(SELECTOR){
  SELECTOR.addEventListener("change",()=>setLanguage(SELECTOR.value));
  SELECTOR.replaceChildren(new Option("🌐 Otomatik","auto"),...LANGUAGES.map(([code,name])=>new Option(name,code)));
  SELECTOR.value=currentChoice();
  setLanguage(SELECTOR.value);
}
