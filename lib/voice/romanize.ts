// Devanagari → everyday Hinglish in English letters ("बाल झड़ रहे हैं" → "baal jhad rahe hain").
// Users read Hinglish, not Hindi script, so nothing in Devanagari is ever shown. The server first asks a model
// to romanise (it also gets English loanwords right: "हेयर फॉल" → "hair fall"); this is the instant, offline
// fallback and the safety net for anything stored before. It follows how people text, not a formal scheme.

const DEVA = /[ऀ-ॿ]/;
export const hasDevanagari = (s: string) => DEVA.test(s);

const VOWELS: Record<string, string> = { 'अ': 'a', 'आ': 'aa', 'इ': 'i', 'ई': 'ee', 'उ': 'u', 'ऊ': 'oo', 'ऋ': 'ri', 'ए': 'e', 'ऐ': 'ai', 'ओ': 'o', 'औ': 'au', 'ऑ': 'o', 'ऍ': 'e' };
const MATRAS: Record<string, string> = { 'ा': 'aa', 'ि': 'i', 'ी': 'ee', 'ु': 'u', 'ू': 'oo', 'ृ': 'ri', 'े': 'e', 'ै': 'ai', 'ो': 'o', 'ौ': 'au', 'ॉ': 'o', 'ॅ': 'e' };
const CONS: Record<string, string> = {
  'क': 'k', 'ख': 'kh', 'ग': 'g', 'घ': 'gh', 'ङ': 'n', 'च': 'ch', 'छ': 'chh', 'ज': 'j', 'झ': 'jh', 'ञ': 'n',
  'ट': 't', 'ठ': 'th', 'ड': 'd', 'ढ': 'dh', 'ण': 'n', 'त': 't', 'थ': 'th', 'द': 'd', 'ध': 'dh', 'न': 'n',
  'प': 'p', 'फ': 'ph', 'ब': 'b', 'भ': 'bh', 'म': 'm', 'य': 'y', 'र': 'r', 'ल': 'l', 'व': 'v', 'श': 'sh', 'ष': 'sh', 'स': 's', 'ह': 'h',
};
const NUKTA: Record<string, string> = { 'क': 'q', 'ख': 'kh', 'ग': 'g', 'ज': 'z', 'ड': 'd', 'ढ': 'dh', 'फ': 'f' };
const DIGITS = '०१२३४५६७८९';

// Words people text the same way every time.
const COMMON: Record<string, string> = {
  'नहीं': 'nahi', 'नही': 'nahi', 'हैं': 'hain', 'है': 'hai', 'मैं': 'main', 'में': 'mein', 'हूँ': 'hoon', 'हूं': 'hoon', 'क्या': 'kya', 'यह': 'yeh', 'ये': 'ye',
  'वह': 'woh', 'वो': 'wo', 'और': 'aur', 'बहुत': 'bahut', 'भाई': 'bhai', 'ठीक': 'theek', 'कुछ': 'kuch', 'भी': 'bhi', 'की': 'ki', 'के': 'ke', 'का': 'ka',
  'को': 'ko', 'से': 'se', 'पर': 'par', 'तो': 'toh', 'हो': 'ho', 'था': 'tha', 'थी': 'thi', 'थे': 'the', 'रहा': 'raha', 'रही': 'rahi', 'रहे': 'rahe',
  'गया': 'gaya', 'गई': 'gayi', 'गए': 'gaye', 'मुझे': 'mujhe', 'मेरा': 'mera', 'मेरी': 'meri', 'मेरे': 'mere', 'अब': 'ab', 'जब': 'jab', 'कब': 'kab',
  'कैसे': 'kaise', 'क्यों': 'kyun', 'लेकिन': 'lekin', 'सकता': 'sakta', 'सकते': 'sakte', 'बाल': 'baal', 'दवाई': 'dawai', 'दवा': 'dawa', 'हाँ': 'haan', 'हां': 'haan',
  'ज़्यादा': 'zyada', 'ज्यादा': 'zyada', 'कम': 'kam', 'दिन': 'din', 'हफ्ते': 'hafte', 'महीने': 'mahine', 'पैसे': 'paise', 'चाहिए': 'chahiye', 'करूँ': 'karun', 'करूं': 'karun',
  'हेयर': 'hair', 'फॉल': 'fall', 'फ़ॉल': 'fall', 'नॉर्मल': 'normal', 'डॉक्टर': 'doctor', 'प्रोडक्ट': 'product', 'सेफ': 'safe', 'सेफ़': 'safe', 'बॉटल': 'bottle',
};

const isCons = (c: string) => c in CONS;

function word(w: string): string {
  if (COMMON[w]) return COMMON[w];
  const chars = [...w];
  // Syllables: each consonant (with nukta) gets a vowel: a matra, none (virama), or the inherent "a".
  type Syl = { c: string; v: string; inherent: boolean };
  const syl: Syl[] = [];
  let out = '';
  const flush = () => { out += syl.map((s) => s.c + s.v).join(''); syl.length = 0; };
  for (let i = 0; i < chars.length; i++) {
    const ch = chars[i];
    if (isCons(ch)) {
      let c = CONS[ch];
      if (chars[i + 1] === '़') { c = NUKTA[ch] ?? c; i++; }
      const next = chars[i + 1];
      if (next === '्') { syl.push({ c, v: '', inherent: false }); i++; }
      else if (next && MATRAS[next]) { syl.push({ c, v: MATRAS[next], inherent: false }); i++; }
      else syl.push({ c, v: 'a', inherent: true });
    } else if (VOWELS[ch]) {
      syl.push({ c: '', v: VOWELS[ch], inherent: false });
    } else if (ch === 'ं' || ch === 'ँ') {
      if (syl.length) syl[syl.length - 1].v += 'n'; else out += 'n';
    } else if (ch === 'ः') {
      if (syl.length) syl[syl.length - 1].v += 'h';
    } else {
      flush();
      const d = DIGITS.indexOf(ch);
      out += d >= 0 ? String(d) : ch === '।' ? '.' : ch === '़' ? '' : ch;
    }
  }
  // Schwa deletion, the way it's spoken: never at the start; drop it at the end of a word, and in the middle
  // when a vowel comes before and after ("करता" → kar-ta, not ka-ra-ta).
  for (let i = 1; i < syl.length; i++) {
    const s = syl[i];
    if (!s.inherent || s.v !== 'a') continue;
    const last = i === syl.length - 1;
    const prevVowel = !!syl[i - 1].v && syl[i - 1].v !== '';
    const nextVowel = !last && !!syl[i + 1].v && !syl[i + 1].inherent;
    if (last || (prevVowel && nextVowel && i + 1 === syl.length - 1)) s.v = '';
  }
  // Texting habits: a long vowel at the very end is written short ("gaya", "paani" stays readable).
  for (let i = 1; i < syl.length - 1; i++) if (syl[i].v === 'aa' && syl[i].c) syl[i].v = 'a'; // "lagaane" → "lagane"
  if (syl.length > 1) {
    const end = syl[syl.length - 1];
    if (end.v === 'aa') end.v = 'a';
    else if (end.v === 'ee') end.v = 'i';
  }
  flush();
  return out;
}

/** Romanise any Devanagari in a string; text already in English letters passes through untouched. */
export function romanize(text: string): string {
  if (!hasDevanagari(text)) return text;
  const startsHindi = DEVA.test(text.trimStart()[0] ?? '');
  const out = text
    .replace(/[ऀ-ॿ]+/g, (w) => word(w))
    .replace(/\s+([.,?!])/g, '$1')
  return startsHindi ? out.replace(/^\s*([a-z])/, (_, c: string) => c.toUpperCase()) : out;
}

// Speech models spell Hinglish phonetically and inconsistently ("naheen", "bahoot"). People text these words one
// way; use that. Only whole words, only spellings that can't mean anything else.
const SPELLING: Record<string, string> = {
  naheen: 'nahi', nahin: 'nahi', nahee: 'nahi',
  bahoot: 'bahut', bohot: 'bahut', bahot: 'bahut', bohat: 'bahut', bhaiot: 'bahut', bahout: 'bahut',
  chaheye: 'chahiye', chahie: 'chahiye', chahye: 'chahiye',
  mujhi: 'mujhe', mujhey: 'mujhe', mereko: 'mujhe',
  kyaa: 'kya',
  haii: 'hai', hein: 'hain',
  reha: 'raha', rehe: 'rahe', rehi: 'rahi',
  dikhh: 'dikh', dikhai: 'dikhayi',
  theekh: 'theek', thik: 'theek',
  merah: 'mera', meraa: 'mera',
  dabai: 'dawai', dawaai: 'dawai', dawaee: 'dawai',
};
const SPELL_RE = new RegExp(`\\b(${Object.keys(SPELLING).join('|')})\\b`, 'gi');

/** Romanise, then settle the spelling of common Hinglish words. English words are left exactly as heard. */
export function tidyHinglish(text: string): string {
  return romanize(text)
    .replace(SPELL_RE, (w) => {
      const fixed = SPELLING[w.toLowerCase()];
      return w[0] === w[0].toUpperCase() && w[0] !== w[0].toLowerCase() ? fixed[0].toUpperCase() + fixed.slice(1) : fixed;
    })
    .replace(/^\s*([a-z])/, (_, c: string) => c.toUpperCase());
}
