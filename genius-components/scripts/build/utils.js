// Sentence-cases identifier-style names for fallback option labels
// ("maxFileSize" -> "Max file size"), replacing lodash's kebabCase.
// Steps, in required order:
//   1. strip straight/curly apostrophes so "can't" joins into one word
//      (must run before step 5 turns them into spaces)
//   2. split camelCase at lower/digit->upper boundaries ("maxFile" -> "max File")
//   3. split acronym-word boundaries ("URLTarget" -> "URL Target")
//   4. split letter->digit boundaries ("Title1" -> "Title 1")
//   5. collapse any run of non-letter/non-digit chars (dots, slashes,
//      hyphens, underscores, spaces) into a single space separator
//   6. trim edge spaces left by leading/trailing separators ("_self" -> "self")
//   7. lowercase everything (after the splits, which rely on case boundaries)
//   8. uppercase the first character
// Matches lodash.kebabCase-derived output except: accented letters are kept
// as-is instead of deburred ("naïve" stays "Naïve", not "Naive"), and
// digit-first tokens don't split ("2col" stays "2col", "1st" stays "1st").
export const humanize = (name) =>
  name
    .replace(/['’]/g, '')
    .replace(/(\p{Ll}|\d)(\p{Lu})/gu, '$1 $2')
    .replace(/(\p{Lu}+)(\p{Lu}\p{Ll})/gu, '$1 $2')
    .replace(/(\p{L})(\d)/gu, '$1 $2')
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim()
    .toLowerCase()
    .replace(/^./, (c) => c.toUpperCase());

export const addIndex = (value, additional = {}) =>
  value.map((child, index) => ({ ...child, ...additional, index }));

export const callChildren = (children) =>
  children.map((child) => (child instanceof Function ? child() : child));

export const deepClone = (value) => JSON.parse(JSON.stringify(value));

export const stripEmojis = (str) =>
  str.replace(/[\u{1F000}-\u{1F9FF}\u{2600}-\u{27BF}]/gu, '');

export const toCssProperty = (key) => {
  if (key.match(/^[a-zA-Z]+$/)) {
    return key.replace(/([A-Z])/g, '-$1').toLowerCase();
  }
  return key;
};

export const stringify = (value) => {
  if (typeof value === 'string') {
    try {
      JSON.parse(value);
      return value;
      // eslint-disable-next-line no-empty
    } catch {}
  }
  return JSON.stringify(value);
};

export const stringifyProps = (props) =>
  Object.entries(props)
    .map(([key, value]) => {
      if (typeof value === 'undefined') return;
      let stringified = stringify(value);
      if (!stringified.startsWith('"')) {
        stringified = `{${stringified}}`;
      }
      return `${key}=${stringified}`;
    })
    .filter((value) => !!value)
    .join(' ');
