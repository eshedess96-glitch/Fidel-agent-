// GeezFlow phonetic input engine for Fidel — type Amharic on any
// Latin keyboard, no Amharic keyboard needed. Longest-match composition,
// following the GeezFlow rule: LE=ለ LU=ሉ LI=ሊ LA=ላ LIE=ሌ L=ል LO=ሎ LUA=ሏ
// (5th order is IE, not simple E).
//
// Vowel suffixes:  e=1st  u=2nd  i=3rd  a=4th  ie=5th  (none)=6th  o=7th  ua=labialized
// Capital letters are the other families: H=ሐ S=ሠ Q=ቐ K=ኸ N=ኘ Z=ዠ T=ጠ C=ጨ P=ጰ
// Digraphs: sh=ሸ ch=ቸ zh=ዠ ny=ኘ ts=ጸ kh/x=ኀ, backtick ` = ዐ family.

const FAMILIES = {
  h: "ሀሁሂሃሄህሆሗ", l: "ለሉሊላሌልሎሏ", H: "ሐሑሒሓሔሕሖ", m: "መሙሚማሜምሞሟ",
  S: "ሠሡሢሣሤሥሦ", r: "ረሩሪራሬርሮሯ", s: "ሰሱሲሳሴስሶሷ", sh: "ሸሹሺሻሼሽሾሿ",
  q: "ቀቁቂቃቄቅቆቋ", Q: "ቐቑቒቓቔቕቖ", b: "በቡቢባቤብቦቧ", t: "ተቱቲታቴትቶቷ",
  ch: "ቸቹቺቻቼችቾቿ", x: "ኀኁኂኃኄኅኆ", kh: "ኀኁኂኃኄኅኆ", n: "ነኑኒናኔንኖኗ",
  N: "ኘኙኚኛኜኝኞኟ", ny: "ኘኙኚኛኜኝኞኟ", k: "ከኩኪካኬክኮኳ", K: "ኸኹኺኻኼኽኾ",
  w: "ወዉዊዋዌውዎ", "`": "ዐዑዒዓዔዕዖ", z: "ዘዙዚዛዜዝዞዟ", Z: "ዠዡዢዣዤዥዦዧ",
  zh: "ዠዡዢዣዤዥዦዧ", y: "የዩዪያዬይዮ", d: "ደዱዲዳዴድዶዷ", j: "ጀጁጂጃጄጅጆጇ",
  g: "ገጉጊጋጌግጎጏ", T: "ጠጡጢጣጤጥጦጧ", C: "ጨጩጪጫጬጭጮጯ", P: "ጰጱጲጳጴጵጶ",
  ts: "ጸጹጺጻጼጽጾጿ", f: "ፈፉፊፋፌፍፎፏ", p: "ፐፑፒፓፔፕፖ", v: "ቨቩቪቫቬቭቮ",
};
const VOWELS = { e: 0, u: 1, i: 2, a: 3, ie: 4, o: 6, ua: 7 };
const STANDALONE = { e: "አ", u: "ኡ", i: "ኢ", a: "ኣ", ie: "ኤ", o: "ኦ" };
const CONSONANTS = Object.keys(FAMILIES).sort((a, b) => b.length - a.length);

export function transliterate(text = "") {
  let out = "";
  let i = 0;
  while (i < text.length) {
    const rest = text.slice(i);
    // consonant + vowel (longest consonant first, longest vowel first)
    let matched = false;
    for (const cons of CONSONANTS) {
      if (!rest.startsWith(cons)) continue;
      const after = rest.slice(cons.length);
      const vowel = ["ie", "ua", "e", "u", "i", "a", "o"].find((v) => after.startsWith(v));
      const family = FAMILIES[cons];
      if (vowel && family[VOWELS[vowel]]) {
        out += family[VOWELS[vowel]];
        i += cons.length + vowel.length;
      } else {
        out += family[5]; // 6th order: bare consonant
        i += cons.length;
      }
      matched = true;
      break;
    }
    if (matched) continue;
    // standalone vowel
    const vowel = ["ie", "e", "u", "i", "a", "o"].find((v) => rest.startsWith(v));
    if (vowel) {
      out += STANDALONE[vowel];
      i += vowel.length;
      continue;
    }
    out += text[i]; // spaces, punctuation, Fidel, digits pass through
    i++;
  }
  return out;
}

// Live composition for a textarea: keeps the raw Latin buffer for the
// word being typed so "s" -> ስ then "e" correctly becomes ሰ, not ስአ.
export function attachPhoneticInput(textarea, { onBuffer } = {}) {
  let enabled = false;
  let raw = "";
  let prefix = "";

  function render() {
    textarea.value = prefix + transliterate(raw);
    textarea.selectionStart = textarea.selectionEnd = textarea.value.length;
    onBuffer?.(raw);
  }
  function commit() {
    prefix = textarea.value;
    raw = "";
    onBuffer?.("");
  }

  textarea.addEventListener("keydown", (e) => {
    if (!enabled || e.ctrlKey || e.metaKey || e.altKey) return;
    const atEnd = textarea.selectionStart === textarea.value.length;
    if (!atEnd) return;
    if (e.key === "Backspace" && raw) {
      e.preventDefault();
      raw = raw.slice(0, -1);
      render();
    } else if (/^[a-zA-Z`]$/.test(e.key)) {
      e.preventDefault();
      if (!raw) prefix = textarea.value;
      raw += e.key;
      render();
    } else if (raw) {
      commit(); // space, Enter, punctuation finish the word
    }
  });
  textarea.addEventListener("paste", (e) => {
    if (!enabled) return;
    const text = e.clipboardData?.getData("text");
    if (!text) return;
    e.preventDefault();
    commit();
    textarea.value += transliterate(text);
    prefix = textarea.value;
  });

  return {
    setEnabled(value) {
      enabled = value;
      if (!value) commit();
    },
    isEnabled: () => enabled,
    reset() {
      raw = "";
      prefix = "";
      onBuffer?.("");
    },
  };
}
