/**
 * Reduces text to a form where harmless spelling differences disappear:
 * vowel marks, hamza seats, tāʾ marbūṭah, punctuation, and Latin
 * transliteration marks (so "irab" matches "iʿrāb").
 */
export function normaliseText(text: string): string {
  return text
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .replace(/[ءـʿʾ’‘']/g, '')
    .replace(/ٱ/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه')
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase()
}
