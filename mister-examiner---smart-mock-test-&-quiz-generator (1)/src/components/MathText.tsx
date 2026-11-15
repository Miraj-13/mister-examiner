import React from 'react';

const SUPERSCRIPT_MAP: Record<string, string> = {
  '⁰': '0',
  '¹': '1',
  '²': '2',
  '³': '3',
  '⁴': '4',
  '⁵': '5',
  '⁶': '6',
  '⁷': '7',
  '⁸': '8',
  '⁹': '9',
  '⁺': '+',
  '⁻': '−',
  '⁼': '=',
  '⁽': '(',
  '⁾': ')',
  'ⁿ': 'n',
};

const SUBSCRIPT_MAP: Record<string, string> = {
  '₀': '0',
  '₁': '1',
  '₂': '2',
  '₃': '3',
  '₄': '4',
  '₅': '5',
  '₆': '6',
  '₇': '7',
  '₈': '8',
  '₉': '9',
  '₊': '+',
  '₋': '−',
  '₌': '=',
  '₍': '(',
  '₎': ')',
};

/**
 * Normalizes raw PDF question/option text so flattened powers of 10 (e.g. "6.6 × 10 –34", "3 × 10 8"),
 * unit exponents (e.g. "m s -1", "m/s 2"), caret powers ("10^-34"), and unicode superscripts
 * are converted into explicit ^{...} and _{...} notation for crisp rendering.
 */
export function normalizeMathNotation(input: string): string {
  if (!input) return '';

  let text = input
    // Remove stray LaTeX dollar wrappers if any
    .replace(/\$([^$]+)\$/g, '$1')
    // Clean up "J. s" -> "J·s" and extra spaces before closing parens
    .replace(/\bJ\.\s*s\b/g, 'J·s')
    .replace(/\s+\)/g, ')');

  // 1. Convert existing Unicode superscript runs into ^{...}
  text = text.replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹⁺⁻⁼⁽⁾ⁿ]+/g, (match) => {
    const converted = match
      .split('')
      .map((ch) => SUPERSCRIPT_MAP[ch] || ch)
      .join('');
    return `^{${converted}}`;
  });

  // 2. Convert existing Unicode subscript runs into _{...}
  text = text.replace(/[₀₁₂₃₄₅₆₇₈₉₊₋₌₍₎]+/g, (match) => {
    const converted = match
      .split('')
      .map((ch) => SUBSCRIPT_MAP[ch] || ch)
      .join('');
    return `_{${converted}}`;
  });

  // 3. Fix flattened powers of 10 after multiplication sign:
  // e.g. "6.6 × 10 –34", "6.6 × 10 -34", "3 × 10 8", "1.6 x 10 -19", "3 * 10 8"
  text = text.replace(
    /([×x✕\*·]\s*10)\s+([+\-–—]?\s*\d{1,3})\b(?!\s*\.\d)/g,
    (_, prefix, expRaw) => {
      const cleanExp = expRaw.replace(/\s+/g, '').replace(/[-–—]/g, '−');
      return `${prefix}^{${cleanExp}}`;
    }
  );

  // 4. Fix standalone "10 -34", "10 –19", "10 +8" (signed exponent after 10)
  text = text.replace(
    /\b10\s+([+\-–—]\s*\d{1,3})\b(?!\s*\.\d)/g,
    (_, expRaw) => {
      const cleanExp = expRaw.replace(/\s+/g, '').replace(/[-–—]/g, '−');
      return `10^{${cleanExp}}`;
    }
  );

  // 5. Fix standalone "10 8 m/s", "10 6 Hz", "10 23" before units or closing punctuation
  text = text.replace(
    /\b10\s+(\d{1,2})\s*(?=(?:m\/s|cm\/s|m|cm|mm|km|s|J|N|W|Pa|Hz|F|C|V|A|Ω|K|mol|kg|g|eV|erg|dyne|\)|,|\.|;|:))/g,
    (_, expRaw) => `10^{${expRaw}}`
  );

  // 6. Fix caret powers like 10^-34, 10^{-34}, x^2, r^3
  text = text.replace(
    /\^\s*\{\s*([+\-–—]?\s*[0-9a-zA-Z+\-–—\/]+)\s*\}/g,
    (_, expRaw) => `^{${expRaw.replace(/\s+/g, '').replace(/[-–—]/g, '−')}}`
  );
  text = text.replace(
    /\^\s*([+\-–—]?\d{1,3}|[a-zA-Z])\b/g,
    (_, expRaw) => `^{${expRaw.replace(/[-–—]/g, '−')}}`
  );

  // 7. Fix flattened physics unit powers like "m s -1", "m s -2", "cm -3", "kg m -3", "mol -1", "K -1", "s -1", "s -2"
  text = text.replace(
    /\b(m\/s|cm\/s|km\/h|m|cm|mm|km|s|sec|kg|g|mol|K|A|V|J|N|W|Pa|Hz|C|Ω)\s+([\-–—]\s*[1-4])\b/g,
    (_, unit, expRaw) => {
      const cleanExp = expRaw.replace(/\s+/g, '').replace(/[-–—]/g, '−');
      return `${unit}^{${cleanExp}}`;
    }
  );

  // 8. Fix "m/s 2", "m 2", "m 3", "cm 2", "cm 3", "s 2"
  text = text.replace(
    /\b(m\/s|cm\/s|m|cm|mm|km)\s+([23])\b(?![\.\d])/g,
    (_, unit, expRaw) => `${unit}^{${expRaw}}`
  );

  return text;
}

interface MathTextProps {
  text: string;
  className?: string;
}

/**
 * Renders question & option text with genuine raised <sup> and lowered <sub> elements
 * so powers of 10 (e.g. 6.6 × 10⁻³⁴ and 3 × 10⁸) never look like multiplication by 10.
 */
export const MathText: React.FC<MathTextProps> = ({ text, className }) => {
  const normalized = normalizeMathNotation(text);

  // Split by ^{...} and _{...} tokens
  const tokens = normalized.split(/(\^\{[^}]+\}|_\{[^}]+\})/g);

  return (
    <span className={className}>
      {tokens.map((token, idx) => {
        if (token.startsWith('^{') && token.endsWith('}')) {
          const content = token.slice(2, -1);
          return (
            <sup
              key={idx}
              className="text-[0.76em] font-bold text-amber-300 align-super leading-none ml-[1px] mr-[1px]"
            >
              {content}
            </sup>
          );
        }
        if (token.startsWith('_{') && token.endsWith('}')) {
          const content = token.slice(2, -1);
          return (
            <sub
              key={idx}
              className="text-[0.76em] font-semibold align-sub leading-none ml-[0.5px]"
            >
              {content}
            </sub>
          );
        }
        return <React.Fragment key={idx}>{token}</React.Fragment>;
      })}
    </span>
  );
};
