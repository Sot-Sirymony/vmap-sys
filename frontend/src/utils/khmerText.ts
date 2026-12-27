const KHMER = /[\u1780-\u17FF\u19E0-\u19FF]/g;
const LETTER = /\p{L}/u;

export function hasKhmer(text: string): boolean {
  return text.search(KHMER) !== -1;
}

export function hasLetters(text: string): boolean {
  return LETTER.test(text);
}

/** V119 (FR-119-09): a text for English that is mostly Khmer, or one for Khmer without any. */
export function looksLikeOtherLanguage(language: string, text: string): boolean {
  if (language === 'km') return hasLetters(text) && !hasKhmer(text);
  const letters = text.match(/[\p{L}\p{M}]/gu)?.length ?? 0;
  return (text.match(KHMER)?.length ?? 0) * 2 > letters;
}
