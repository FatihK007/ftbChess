const LANGUAGE_OPTIONS = [
  ["auto", "🌐 Otomatik"],
  ["af", "Afrikaans"], ["sq", "Shqip"], ["am", "አማርኛ"], ["ar", "العربية"], ["hy", "Հայերեն"],
  ["as", "অসমীয়া"], ["ay", "Aymar aru"], ["bm", "Bamanankan"], ["bho", "भोजपुरी"], ["dv", "ދިވެހި"], ["doi", "डोगरी"], ["ee", "Eʋegbe"],
  ["gn", "Avañe’ẽ"], ["gom", "कोंकणी"], ["ilo", "Ilokano"], ["kri", "Krio"], ["lg", "Luganda"], ["ln", "Lingála"],
  ["mai", "मैथिली"], ["mni-Mtei", "মেইতেই লোন্"], ["lus", "Mizo ṭawng"], ["om", "Afaan Oromoo"], ["qu", "Runasimi"],
  ["sa", "संस्कृतम्"], ["nso", "Sesotho sa Leboa"], ["ti", "ትግርኛ"], ["ts", "itsonga"], ["tw", "Twi"], ["zh-HK", "繁體中文（香港）"],
  ["az", "Azərbaycanca"], ["eu", "Euskara"], ["be", "Беларуская"], ["bn", "বাংলা"], ["bs", "Bosanski"],
  ["bg", "Български"], ["ca", "Català"], ["ceb", "Cebuano"], ["zh-CN", "简体中文"], ["zh-TW", "繁體中文"],
  ["co", "Corsu"], ["hr", "Hrvatski"], ["cs", "Čeština"], ["da", "Dansk"], ["nl", "Nederlands"],
  ["en", "English"], ["eo", "Esperanto"], ["et", "Eesti"], ["fi", "Suomi"], ["fr", "Français"],
  ["fy", "Frysk"], ["gl", "Galego"], ["ka", "ქართული"], ["de", "Deutsch"], ["el", "Ελληνικά"],
  ["gu", "ગુજરાતી"], ["ht", "Kreyòl ayisyen"], ["ha", "Hausa"], ["haw", "ʻŌlelo Hawaiʻi"], ["he", "עברית"],
  ["hi", "हिन्दी"], ["hmn", "Hmong"], ["hu", "Magyar"], ["is", "Íslenska"], ["ig", "Igbo"],
  ["id", "Bahasa Indonesia"], ["ga", "Gaeilge"], ["it", "Italiano"], ["ja", "日本語"], ["jv", "Basa Jawa"],
  ["kn", "ಕನ್ನಡ"], ["kk", "Қазақша"], ["km", "ខ្មែរ"], ["rw", "Kinyarwanda"], ["ko", "한국어"],
  ["ku", "Kurdî"], ["ky", "Кыргызча"], ["lo", "ລາວ"], ["la", "Latina"], ["lv", "Latviešu"],
  ["lt", "Lietuvių"], ["lb", "Lëtzebuergesch"], ["mk", "Македонски"], ["mg", "Malagasy"], ["ms", "Bahasa Melayu"],
  ["ml", "മലയാളം"], ["mt", "Malti"], ["mi", "Māori"], ["mr", "मराठी"], ["mn", "Монгол"],
  ["my", "မြန်မာ"], ["ne", "नेपाली"], ["no", "Norsk"], ["ny", "Chichewa"], ["or", "ଓଡ଼ିଆ"],
  ["ps", "پښتو"], ["fa", "فارسی"], ["pl", "Polski"], ["pt", "Português"], ["pa", "ਪੰਜਾਬੀ"],
  ["ro", "Română"], ["ru", "Русский"], ["sm", "Gagana Samoa"], ["gd", "Gàidhlig"], ["sr", "Српски"],
  ["st", "Sesotho"], ["sn", "chiShona"], ["sd", "سنڌي"], ["si", "සිංහල"], ["sk", "Slovenčina"],
  ["sl", "Slovenščina"], ["so", "Soomaali"], ["es", "Español"], ["su", "Basa Sunda"], ["sw", "Kiswahili"],
  ["sv", "Svenska"], ["tl", "Filipino"], ["tg", "Тоҷикӣ"], ["ta", "தமிழ்"], ["tt", "Татарча"],
  ["te", "తెలుగు"], ["th", "ไทย"], ["tr", "Türkçe"], ["tk", "Türkmençe"], ["uk", "Українська"],
  ["ur", "اردو"], ["ug", "ئۇيغۇرچە"], ["uz", "Oʻzbekcha"], ["vi", "Tiếng Việt"], ["cy", "Cymraeg"],
  ["xh", "isiXhosa"], ["yi", "ייִדיש"], ["yo", "Yorùbá"], ["zu", "isiZulu"]
];

export const LANGUAGES = LANGUAGE_OPTIONS.map(([code, name]) => ({ code, name }));
const AVAILABLE_CODES = new Set(LANGUAGE_OPTIONS.map(([code]) => code));
const textRecords = new Map();
const attributeRecords = new Map();
const translationCache = new Map();
let activeObserver = null;
let activeGeneration = 0;
let activeTimer = null;

function detectLanguage() {
  const candidates = [...(navigator.languages || []), navigator.language || "tr"];
  for (const candidate of candidates) {
    const normalized = String(candidate).toLowerCase();
    if (normalized.startsWith("zh-hk")) return "zh-HK";
    if (normalized.startsWith("zh-tw")) return "zh-TW";
    if (normalized.startsWith("zh")) return "zh-CN";
    if (normalized.startsWith("mni")) return "mni-Mtei";
    const base = normalized.split("-")[0];
    if (AVAILABLE_CODES.has(base)) return base;
  }
  return "tr";
}

export function getInitialLanguage() {
  try {
    const saved = localStorage.getItem("ftbchess_language");
    return saved && (saved === "auto" || AVAILABLE_CODES.has(saved)) ? saved : "auto";
  } catch {
    return "auto";
  }
}

export function resolveLanguage(choice) {
  if (choice === "auto") return detectLanguage();
  return AVAILABLE_CODES.has(choice) ? choice : "tr";
}

const SKIP_SELECTOR = [
  "[data-ftb-no-translate]", "[contenteditable='true']", "script", "style", "noscript",
  "code", "pre", "svg", "canvas", "select", "option", "textarea",
  ".user-info", ".top-user", ".user-card", ".chat-messages", ".room-chat-box",
  ".community-post", ".community-composer-user", ".community-feed", ".site-announcement",
  ".admin-message", ".alert", ".news-card", ".news-detail-modal", ".profile-hero", ".profile-stat-grid",
  ".lobby-avatar", ".lobby-opponent", ".lobby-self", ".open-room-item", ".open-room-list",
  ".room-player-strip", ".friend-card", ".friend-row", ".friends-list", ".leaderboard-row",
  ".admin-live-row", ".avatar", ".profile-big-avatar", ".board", ".board-panel", ".market-art-svg", ".player-name"
].join(",");

function shouldSkip(element) {
  if (!element || element.nodeType !== Node.ELEMENT_NODE) return true;
  return Boolean(element.closest(SKIP_SELECTOR));
}

function isTranslatableText(value) {
  const trimmed = value.trim();
  if (!trimmed || trimmed.length < 2 || trimmed.length > 900) return false;
  if (/^https?:\/\//i.test(trimmed) || /^[\w.+-]+@[\w.-]+\.[a-z]{2,}$/i.test(trimmed)) return false;
  if (/^[\d\s.,:;!?…+\-×÷=(){}\[\]\\|♟♜♞♝♛♚♔♕♖♗♘♙]+$/u.test(trimmed)) return false;
  if (/^[a-h][1-8](?:[+#?!])?$/i.test(trimmed)) return false;
  return true;
}

async function requestTranslation(source, target) {
  const key = target + "\u0000" + source;
  if (translationCache.has(key)) return translationCache.get(key);
  const query = new URLSearchParams({ client: "gtx", sl: "auto", tl: target, dt: "t", q: source });
  const response = await fetch("https://translate.googleapis.com/translate_a/single?" + query.toString(), {
    method: "GET",
    mode: "cors",
    credentials: "omit",
    headers: { Accept: "application/json" }
  });
  if (!response.ok) throw new Error("Translation service unavailable");
  const payload = await response.json();
  const translated = Array.isArray(payload?.[0])
    ? payload[0].map(part => part?.[0] || "").join("").trim()
    : "";
  if (!translated) throw new Error("Empty translation");
  if (translationCache.size > 4000) translationCache.clear();
  translationCache.set(key, translated);
  return translated;
}

function rememberText(node) {
  let record = textRecords.get(node);
  if (!record) {
    record = { source: node.nodeValue, rendered: null };
    textRecords.set(node, record);
  } else if (record.rendered !== null && node.nodeValue !== record.rendered) {
    record.source = node.nodeValue;
    record.rendered = null;
  }
  return record;
}

function restoreOriginals() {
  for (const [node, record] of textRecords) {
    if (node.isConnected && record.rendered !== null && node.nodeValue === record.rendered) {
      node.nodeValue = record.source;
    }
    record.rendered = null;
  }
  for (const [element, attrs] of attributeRecords) {
    if (!element.isConnected) continue;
    for (const [name, record] of attrs) {
      if (record.rendered !== null && element.getAttribute(name) === record.rendered) {
        element.setAttribute(name, record.source);
      }
      record.rendered = null;
    }
  }
}

async function translateTextNode(node, target, generation) {
  if (!node?.isConnected || !node.parentElement || shouldSkip(node.parentElement)) return;
  const raw = node.nodeValue || "";
  if (!isTranslatableText(raw)) return;
  const record = rememberText(node);
  if (record.rendered !== null && raw === record.rendered) return;
  const source = raw.trim();
  try {
    const result = await requestTranslation(source, target);
    if (generation !== activeGeneration || !node.isConnected || node.nodeValue !== raw) return;
    const leading = raw.match(/^\s*/)?.[0] || "";
    const trailing = raw.match(/\s*$/)?.[0] || "";
    const rendered = leading + result + trailing;
    record.source = raw;
    record.rendered = rendered;
    node.nodeValue = rendered;
  } catch {
    // Keep the original text when the translation endpoint is unavailable or rate-limited.
  }
}

async function translateAttributes(root, target, generation) {
  const elements = [];
  if (root?.nodeType === Node.ELEMENT_NODE) elements.push(root);
  if (root?.querySelectorAll) elements.push(...root.querySelectorAll("input[placeholder],textarea[placeholder],[title],[aria-label]"));
  const unique = [...new Set(elements)];
  for (const element of unique) {
    if (generation !== activeGeneration || !element.isConnected || shouldSkip(element)) continue;
    let attrs = attributeRecords.get(element);
    if (!attrs) {
      attrs = new Map();
      attributeRecords.set(element, attrs);
    }
    for (const name of ["placeholder", "title", "aria-label"]) {
      const current = element.getAttribute(name);
      if (!current || !isTranslatableText(current)) continue;
      let record = attrs.get(name);
      if (!record) {
        record = { source: current, rendered: null };
        attrs.set(name, record);
      } else if (record.rendered !== null && current !== record.rendered) {
        record.source = current;
        record.rendered = null;
      }
      if (record.rendered !== null && current === record.rendered) continue;
      try {
        const result = await requestTranslation(current, target);
        if (generation !== activeGeneration || !element.isConnected || element.getAttribute(name) !== current) return;
        record.source = current;
        record.rendered = result;
        element.setAttribute(name, result);
      } catch {
        // Keep the original accessible label or placeholder.
      }
    }
  }
}

async function translateRoot(root, target, generation) {
  if (generation !== activeGeneration || !root) return;
  const nodes = [];
  if (root.nodeType === Node.TEXT_NODE) nodes.push(root);
  else if (root.nodeType === Node.ELEMENT_NODE || root.nodeType === Node.DOCUMENT_NODE) {
    const scope = root.nodeType === Node.DOCUMENT_NODE ? root.body : root;
    if (!scope) return;
    const walker = document.createTreeWalker(scope, NodeFilter.SHOW_TEXT);
    let current;
    while ((current = walker.nextNode())) nodes.push(current);
    if (scope.nodeType === Node.ELEMENT_NODE && scope.matches?.("input[placeholder],textarea[placeholder],[title],[aria-label]")) {
      await translateAttributes(scope, target, generation);
    }
    await translateAttributes(scope, target, generation);
  }
  const queue = nodes.filter(node => node.parentElement && !shouldSkip(node.parentElement) && isTranslatableText(node.nodeValue || ""));
  let cursor = 0;
  const worker = async () => {
    while (cursor < queue.length && generation === activeGeneration) {
      const node = queue[cursor++];
      await translateTextNode(node, target, generation);
    }
  };
  await Promise.all(Array.from({ length: 4 }, worker));
}

export function applyDocumentLanguage(selectedLanguage) {
  activeGeneration += 1;
  const generation = activeGeneration;
  activeObserver?.disconnect();
  activeObserver = null;
  if (activeTimer) clearTimeout(activeTimer);
  restoreOriginals();

  const target = resolveLanguage(selectedLanguage);
  document.documentElement.lang = target;
  if (target === "tr") {
    return () => {
      if (generation === activeGeneration) activeGeneration += 1;
    };
  }

  translateRoot(document.body, target, generation);
  activeObserver = new MutationObserver(records => {
    if (generation !== activeGeneration) return;
    const roots = [];
    for (const record of records) {
      if (record.type === "characterData") roots.push(record.target);
      else for (const node of record.addedNodes) if (node.nodeType === Node.ELEMENT_NODE || node.nodeType === Node.TEXT_NODE) roots.push(node);
    }
    if (!roots.length) return;
    if (activeTimer) clearTimeout(activeTimer);
    activeTimer = setTimeout(() => {
      activeTimer = null;
      roots.forEach(root => translateRoot(root, target, generation));
    }, 80);
  });
  activeObserver.observe(document.body, { subtree: true, childList: true, characterData: true });

  return () => {
    if (generation !== activeGeneration) return;
    activeGeneration += 1;
    activeObserver?.disconnect();
    activeObserver = null;
    if (activeTimer) clearTimeout(activeTimer);
  };
}
