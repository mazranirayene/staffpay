// Free machine translation for short job names, using the public MyMemory API (no key needed).
// On any error the original text is returned, so the app never fails because of translation.

const LANGS = ['fr', 'en', 'ro'];
const ENDPOINT = 'https://api.mymemory.translated.net/get';
const MAX_LENGTH = 40;

function clean(text) {
  return String(text === undefined || text === null ? '' : text)
    .replace(/\s+/g, ' ')
    .trim();
}

async function translateText(text, from, to) {
  const source = clean(text);
  if (!source || from === to) return source;

  const params = new URLSearchParams({ q: source, langpair: `${from}|${to}` });
  if (process.env.MYMEMORY_EMAIL) params.set('de', process.env.MYMEMORY_EMAIL);

  try {
    const res = await fetch(`${ENDPOINT}?${params.toString()}`, { signal: AbortSignal.timeout(6000) });
    if (!res.ok) return source;
    const data = await res.json();
    const out = clean(data && data.responseData && data.responseData.translatedText);
    if (!out || /MYMEMORY WARNING|QUERY LENGTH LIMIT|INVALID/i.test(out)) return source;
    return out.slice(0, MAX_LENGTH);
  } catch (e) {
    return source;
  }
}

// Returns the name in the three languages: { fr, en, ro }.
// `from` is the language of the given text; the other two are translated.
async function translateAll(text, from) {
  const source = clean(text).slice(0, MAX_LENGTH);
  const out = { fr: source, en: source, ro: source };
  if (!source || !LANGS.includes(from)) return out;
  for (const to of LANGS) {
    if (to !== from) out[to] = (await translateText(source, from, to)) || source;
  }
  out[from] = source;
  return out;
}

module.exports = { translateText, translateAll, LANGS, MAX_LENGTH };
