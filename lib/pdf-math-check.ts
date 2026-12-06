import katex from "katex";

/** Symbols that only mean something inside LaTeX. Seen outside it, the reader missed the equation. */
const LOOSE = /[∑∏∫∮√⃗ˆ˜¯˙¨ˇ]|[\u0000-\u0008\u000b\u000c\u000e-\u001f]/;

/** The pieces of text that sit between dollar signs. */
function formulas(text: string): { tex: string; display: boolean }[] {
  const out: { tex: string; display: boolean }[] = [];
  for (const m of text.matchAll(/\$\$([^$]+)\$\$|\$([^$]+)\$/g)) out.push({ tex: (m[1] ?? m[2]).trim(), display: m[1] !== undefined });
  return out;
}

function outside(text: string): string {
  return text.replace(/\$\$[^$]+\$\$|\$[^$]+\$/g, " ");
}

/** A formula whose round brackets do not pair up was cut in the wrong place. */
function bracketsBroken(tex: string): boolean {
  const plain = tex.replace(/\\(?:left|right|big|Big|bigg|Bigg)(?![a-zA-Z])/g, "").replace(/\\[()]/g, "");
  let depth = 0;
  for (const ch of plain) {
    if (ch === "(") depth += 1;
    else if (ch === ")") depth -= 1;
    if (depth < 0) return true;
  }
  return depth !== 0;
}

/** What is wrong with the maths in one piece of text, in plain words. Empty when it looks fine. */
export function mathProblems(text: string, label: string): string[] {
  if (!text) return [];
  const problems: string[] = [];
  if (formulas(text).some((f) => bracketsBroken(f.tex))) problems.push(`${label}: an equation looks cut in the wrong place.`);
  const dollars = text.replace(/\\\$/g, "").split("$").length - 1;
  if (dollars % 2 === 1) problems.push(`${label}: an equation was not closed properly.`);
  for (const f of formulas(text)) {
    try {
      katex.renderToString(f.tex, { displayMode: f.display, throwOnError: true, strict: "ignore", trust: false });
    } catch {
      problems.push(`${label}: an equation could not be drawn.`);
      break;
    }
  }
  if (LOOSE.test(outside(text))) problems.push(`${label}: some maths symbols were left as plain text.`);
  return problems;
}

/** One line to show the admin for a question, or none. Compares nothing with the picture: that is the admin's job. */
export function mathFlags(q: { text: string; options: Record<string, string>; explanation: string }): string[] {
  const found = [
    ...mathProblems(q.text, "Question"),
    ...Object.entries(q.options).flatMap(([letter, value]) => mathProblems(value, `Option ${letter}`)),
    ...mathProblems(q.explanation, "Explanation"),
  ];
  // A label that starts with a capital ("Height", "Unit vector") or a small joining word ("in") is meant as text. Other words in the middle of an equation are what went wrong.
  const stray = (tex: string) => tex.replace(/\\text\{(?:[A-Z][^{}]*|(?:in|of|at|by|for|to|and|or|is)\s*)\}/g, "").match(/\\text\{[^}]*[a-z]{2}[^}]*\}/);
  if (formulas(q.explanation).some((f) => stray(f.tex))) found.push("Explanation: words got mixed into an equation.");
  const filled = Object.entries(q.options).filter(([, v]) => v.trim());
  const same = filled.find(([letter, v], i) => filled.findIndex(([, w]) => w.replace(/\s+/g, "") === v.replace(/\s+/g, "")) !== i && letter);
  if (same) found.push("Two options came out the same. A sign such as | | or a bracket may have been missed.");
  if (found.length === 0) return [];
  return [...found, "Check this maths against the original picture."];
}

const GREEK: Record<string, string> = {
  α: "\\alpha ", β: "\\beta ", γ: "\\gamma ", δ: "\\delta ", ε: "\\epsilon ", θ: "\\theta ", λ: "\\lambda ", μ: "\\mu ",
  π: "\\pi ", σ: "\\sigma ", φ: "\\phi ", ω: "\\omega ", ϕ: "\\phi ", Δ: "\\Delta ", Σ: "\\Sigma ", Ω: "\\Omega ",
};

/** Plain text that can sit inside an equation: signs, digits, single letters, Greek letters. Null when it is a real word. */
function asTex(gap: string): string | null {
  if (/[A-Za-z]{3,}/.test(gap) || gap.length > 24) return null;
  let out = "";
  for (const ch of gap) {
    if (GREEK[ch]) out += GREEK[ch];
    else if (ch === "−") out += "-";
    else if (ch === "·") out += "\\cdot ";
    else if (ch === "×") out += "\\times ";
    else if (/[\s\w,.+\-=()/|<>]/.test(ch)) out += ch;
    else return null;
  }
  return out;
}

function open(tex: string): number {
  const plain = tex.replace(/\\(?:left|right|big|Big|bigg|Bigg)(?![a-zA-Z])/g, "").replace(/\\[()]/g, "");
  return (plain.match(/\(/g)?.length ?? 0) - (plain.match(/\)/g)?.length ?? 0);
}

/**
 * The PDF sometimes breaks one equation around a Greek letter or a minus sign: "$(a\cos$ α, a $\sin$ α)".
 * An equation that opens a bracket and does not close it is joined to what follows until the bracket closes.
 */
export function joinBrokenFormulas(text: string): string {
  if (!text.includes("$")) return text;
  const parts = text.split(/(\$\$[^$]+\$\$|\$[^$]+\$)/);
  const out: string[] = [];
  for (let i = 0; i < parts.length; i += 1) {
    const part = parts[i];
    const isMath = part.startsWith("$") && !part.startsWith("$$") && part.length > 2;
    if (!isMath || open(part.slice(1, -1)) <= 0) {
      out.push(part);
      continue;
    }
    let tex = part.slice(1, -1);
    let j = i + 1;
    let rest = "";
    let ok = false;
    while (j < parts.length && !ok) {
      const gap = parts[j];
      // Take plain text up to the bracket that closes the equation, or all of it if the equation stays open.
      let take = gap.length;
      for (let k = 0; k < gap.length; k += 1) {
        if (gap[k] === ")" && open(tex + (asTex(gap.slice(0, k + 1)) ?? "")) <= 0 && asTex(gap.slice(0, k + 1)) !== null) {
          take = k + 1;
          break;
        }
      }
      const g = asTex(gap.slice(0, take));
      if (g === null) break;
      tex += g;
      rest = gap.slice(take);
      j += 1;
      if (open(tex) <= 0) {
        ok = true;
        break;
      }
      const next = parts[j];
      if (next === undefined || !next.startsWith("$") || next.startsWith("$$")) break;
      tex += next.slice(1, -1) + " ";
      j += 1;
      if (open(tex) <= 0) {
        ok = true;
        rest = "";
      }
    }
    if (ok) {
      out.push(`$${tex.replace(/\s+/g, " ").trim()}$${rest}`);
      i = j - 1;
    } else out.push(part);
  }
  return out.join("");
}

// ---------------------------------------------------------------------------------------------
// Stitching formulas that the PDF cut into pieces
// ---------------------------------------------------------------------------------------------

const FUNC_NAMES = ["sin", "cos", "tan", "cot", "sec", "cosec", "csc", "log", "ln", "lim", "exp", "max", "min", "det", "arg", "gcd"];
const FUNC_AT_END = new RegExp(`(?:^|[^A-Za-z\\\\])(${FUNC_NAMES.join("|")})\\s*$`);
const TWO_LETTER_WORDS = new Set(["of", "or", "is", "in", "if", "to", "on", "at", "by", "an", "as", "be", "no", "so", "we", "it", "do", "go", "he", "me", "my", "up", "us"]);

/** How the round brackets of a formula stand: closes with no opening before them, and opens never closed. */
function bracketBalance(tex: string): { closes: number; opens: number } {
  const plain = tex.replace(/\\(?:left|right|big|Big|bigg|Bigg)(?![a-zA-Z])/g, "").replace(/\\[()]/g, "");
  let depth = 0;
  let min = 0;
  for (const ch of plain) {
    if (ch === "(") depth += 1;
    else if (ch === ")") depth -= 1;
    if (depth < min) min = depth;
  }
  return { closes: -min, opens: depth - min };
}

/** Plain text turned into LaTeX when it is only signs, digits, Greek letters, single letters and function names. Null for real words. */
function plainAsTex(text: string): string | null {
  let rest = text;
  let out = "";
  const fn = new RegExp(`^(${FUNC_NAMES.join("|")})(?![A-Za-z])`);
  while (rest.length > 0) {
    const f = fn.exec(rest);
    if (f) {
      out += `\\${f[1] === "cosec" ? "operatorname{cosec}" : f[1]} `;
      rest = rest.slice(f[0].length);
      continue;
    }
    const word = /^[A-Za-z]+/.exec(rest);
    if (word) {
      if (word[0].length >= 3 || TWO_LETTER_WORDS.has(word[0].toLowerCase())) return null;
      out += word[0];
      rest = rest.slice(word[0].length);
      continue;
    }
    const ch = rest[0];
    if (GREEK[ch]) out += GREEK[ch];
    else if (ch === "−") out += "-";
    else if (ch === "·") out += "\\cdot ";
    else if (ch === "×") out += "\\times ";
    else if (ch === "±") out += "\\pm ";
    else if (/[\s\d+\-=()/|<>^]/.test(ch)) out += ch;
    else return null;
    rest = rest.slice(1);
  }
  return out;
}

/** The gap between two formulas that is only a sign, a Greek letter or a little spacing: the formulas are one equation. */
function isJoiner(gap: string): string | null {
  if (gap.length > 14 || /[.,;:?!]/.test(gap)) return null;
  return plainAsTex(gap);
}

/**
 * Puts back together formulas the PDF cut into pieces:
 *  - two formulas with only a sign or a letter between them become one ("$\tan$ θ $+\frac{1}{x}$"),
 *  - a formula that closes a bracket it never opened takes the opening bracket, and a function name before it, from the text before it.
 */
export function stitchFormulas(text: string): string {
  return tidyPrint(stitchInner(text));
}

/** Signs this PDF prints as two glyphs on top of each other, and decimals it prints with a gap. */
function tidyPrint(text: string): string {
  return text
    .replace(/\s*=\s*\$\s*⇒/g, "$ ⟹")
    .replace(/\s=\s*⇒/g, " ⟹")
    .replace(/⇐\s*⇒/g, "⇔")
    .replace(/(\d)\.\s+(\d)/g, "$1.$2")
    .replace(/\{([^{}$]*)\$([^$]*?)\\\}\$/g, "$\\{$1$2\\}$");
}

function stitchInner(text: string): string {
  if (!text.includes("$")) return text;
  let parts = text.split(/(\$\$[^$]+\$\$|\$[^$]+\$)/);
  const isInline = (p: string | undefined) => p !== undefined && p.startsWith("$") && !p.startsWith("$$") && p.length > 2;
  for (let round = 0; round < 6; round += 1) {
    let changed = false;
    // One equation cut around a short gap.
    for (let i = 1; i + 2 < parts.length; i += 2) {
      if (!isInline(parts[i]) || !isInline(parts[i + 2])) continue;
      const joiner = isJoiner(parts[i + 1]);
      if (joiner === null) continue;
      const left = parts[i].slice(1, -1);
      const right = parts[i + 2].slice(1, -1);
      parts = [...parts.slice(0, i), `$${left} ${joiner} ${right}$`.replace(/\s+/g, " "), ...parts.slice(i + 3)];
      changed = true;
      i -= 2;
    }
    // A formula that closes a bracket opened in the text before it.
    for (let i = 1; i < parts.length; i += 2) {
      if (!isInline(parts[i])) continue;
      const tex = parts[i].slice(1, -1);
      const { closes } = bracketBalance(tex);
      if (closes === 0) continue;
      const before = parts[i - 1];
      // Walk back to the opening bracket that balances it.
      let need = closes;
      let at = -1;
      for (let k = before.length - 1; k >= 0 && need > 0; k -= 1) {
        if (before[k] === ")") need += 1;
        else if (before[k] === "(") {
          need -= 1;
          if (need === 0) at = k;
        }
      }
      if (at < 0) continue;
      let start = at;
      const fnMatch = FUNC_AT_END.exec(before.slice(0, at));
      if (fnMatch) start = at - (fnMatch[0].length - (/^[A-Za-z]/.test(fnMatch[0]) ? 0 : 1));
      const tail = before.slice(start);
      const tailTex = plainAsTex(tail);
      if (tailTex === null) continue;
      parts[i - 1] = before.slice(0, start);
      parts[i] = `$${tailTex}${tex}$`.replace(/\s+/g, " ");
      changed = true;
    }
    if (!changed) break;
  }
  return parts.join("");
}
