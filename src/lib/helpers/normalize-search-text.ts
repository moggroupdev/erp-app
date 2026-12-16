const ARABIC_MARKS = /[\u064B-\u065F\u0670\u0640]/g; // tashkeel, dagger alef, tatweel
const ALEF_VARIANTS = /[\u0622\u0623\u0625\u0671]/g;
const ARABIC_INDIC_DIGITS = /[\u0660-\u0669]/g;
const EXTENDED_ARABIC_INDIC_DIGITS = /[\u06F0-\u06F9]/g;

/** Lowercase, strip Arabic marks, unify alef/yaa/taa-marbuta forms and digits so Arabic and Latin text compare loosely. */
export function normalizeSearchText(value: string | null | undefined) {
  if (!value) return "";

  return value
    .toLowerCase()
    .replace(ARABIC_MARKS, "")
    .replace(ALEF_VARIANTS, "\u0627")
    .replace(/\u0649/g, "\u064A")
    .replace(/\u0629/g, "\u0647")
    .replace(ARABIC_INDIC_DIGITS, (digit) => String(digit.charCodeAt(0) - 0x0660))
    .replace(EXTENDED_ARABIC_INDIC_DIGITS, (digit) => String(digit.charCodeAt(0) - 0x06f0))
    .replace(/\s+/g, " ")
    .trim();
}
