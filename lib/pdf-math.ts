/**
 * Turns the pieces of a maths PDF back into LaTeX.
 *
 * A PDF made with LaTeX stores a fraction as a small number over another small number with a drawn line between,
 * a power as a smaller number raised up, and a square root as a sign with a line over the number. Reading the
 * text line by line flattens all of that ("3/5" arrives as "53"). This file reads the positions and sizes instead
 * and writes the formula as LaTeX: \frac{3}{5}, x^{2}, \sqrt{3}. Everything else is left exactly as it was.
 *
 * Pure functions only, so it runs in tests and in the browser.
 */
import type { TextItem } from "./pdf-questions";

/** A horizontal line drawn on a page (a fraction bar or the top of a square root). y counts down from the top. */
export interface Rule {
  page: number;
  x0: number;
  x1: number;
  y: number;
}

interface G {
  x: number;
  w: number;
  y: number;
  size: number;
  str: string;
  /** Ready-made LaTeX for pieces this file built itself (a fraction, a root). */
  latex?: string;
  dead?: boolean;
  /** The original item, kept so text that needs no change is passed on untouched. */
  orig?: TextItem;
  /** Sits next to the following letter as an accent: a hat over i, j, k. */
  hatNext?: boolean;
  big?: boolean;
  /** First half of a piece cut in two; the second half is the top of a fraction, not a continuation. */
  cutBefore?: boolean;
  /** For a fraction or root built here: how far up and down the whole piece reaches (y counts down). */
  top?: number;
  bottom?: number;
}

interface Tok {
  g: G;
  sup: G[];
  sub: G[];
  /** Small pieces printed before the letter, like the n of nPr. */
  pre?: G[];
}

type Kind = "E" | "N" | "T";

// ---------------------------------------------------------------------------------------------
// Symbols
// ---------------------------------------------------------------------------------------------

const FUNCS = ["sin", "cos", "tan", "cot", "sec", "cosec", "csc", "log", "ln", "lim", "exp", "max", "min", "det", "sinh", "cosh", "tanh", "arg", "gcd", "mod"];
const FUNC_SET = new Set(FUNCS);
const FUNC_TAIL = new RegExp(`(?:^|[^A-Za-z])(${FUNCS.join("|")})\\s*$`);
const SHORT_WORDS = new Set(["and", "the", "for", "are", "not", "but", "any", "all", "has", "its", "who", "how", "why", "one", "two", "is", "if", "or", "of", "to", "in", "on", "at", "by", "an", "as", "be", "no", "so", "we", "it"]);

const SYM: Record<string, string> = {
  "−": "-", "–": "-", "×": "\\times ", "÷": "\\div ", "±": "\\pm ", "∓": "\\mp ", "≤": "\\le ", "≥": "\\ge ", "≠": "\\ne ", "≈": "\\approx ",
  "≡": "\\equiv ", "∼": "\\sim ", "≅": "\\cong ", "→": "\\to ", "←": "\\leftarrow ", "↔": "\\leftrightarrow ", "⇒": "\\Rightarrow ", "⟹": "\\Longrightarrow ",
  "⇔": "\\Leftrightarrow ", "⟺": "\\Longleftrightarrow ", "⇐": "\\Leftarrow ", "∈": "\\in ", "∉": "\\notin ", "∋": "\\ni ", "⊂": "\\subset ", "⊃": "\\supset ",
  "⊆": "\\subseteq ", "⊇": "\\supseteq ", "∪": "\\cup ", "∩": "\\cap ", "∅": "\\emptyset ", "∞": "\\infty ", "∂": "\\partial ", "∇": "\\nabla ",
  "∑": "\\sum ", "∏": "\\prod ", "∫": "\\int ", "∮": "\\oint ", "√": "\\sqrt{}", "·": "\\cdot ", "⋅": "\\cdot ", "∘": "\\circ ", "◦": "\\circ ",
  "°": "^{\\circ}", "′": "'", "″": "''", "∠": "\\angle ", "△": "\\triangle ", "∥": "\\parallel ", "⊥": "\\perp ", "∴": "\\therefore ", "∵": "\\because ",
  "∀": "\\forall ", "∃": "\\exists ", "¬": "\\neg ", "∧": "\\wedge ", "∨": "\\vee ", "…": "\\ldots ", "⋯": "\\cdots ", "ℝ": "\\mathbb{R}", "ℕ": "\\mathbb{N}",
  "ℤ": "\\mathbb{Z}", "ℚ": "\\mathbb{Q}", "ℂ": "\\mathbb{C}", "ı": "\\imath ", "ȷ": "\\jmath ", "{": "\\{", "}": "\\}", "%": "\\%", "&": "\\&", "#": "\\#",
  "_": "\\_", "$": "\\$", "⌊": "\\lfloor ", "⌋": "\\rfloor ", "⌈": "\\lceil ", "⌉": "\\rceil ", "⟨": "\\langle ", "⟩": "\\rangle ", "‖": "\\| ",
  "²": "^{2}", "³": "^{3}", "¹": "^{1}", "½": "\\frac{1}{2}", "¼": "\\frac{1}{4}", "¾": "\\frac{3}{4}", "ℓ": "\\ell ", "ℏ": "\\hbar ", "′′": "''",
};
const GREEK: Record<string, string> = {
  α: "alpha", β: "beta", γ: "gamma", δ: "delta", ε: "epsilon", ϵ: "epsilon", ζ: "zeta", η: "eta", θ: "theta", ϑ: "vartheta", ι: "iota", κ: "kappa",
  λ: "lambda", μ: "mu", ν: "nu", ξ: "xi", π: "pi", ρ: "rho", σ: "sigma", τ: "tau", υ: "upsilon", φ: "phi", ϕ: "varphi", χ: "chi", ψ: "psi", ω: "omega",
  Γ: "Gamma", Δ: "Delta", Θ: "Theta", Λ: "Lambda", Ξ: "Xi", Π: "Pi", Σ: "Sigma", Φ: "Phi", Ψ: "Psi", Ω: "Omega",
};

/** Tall brackets and operators come out of the LaTeX extension font as control characters. L and R mark a left and a right bracket. */
const TALL: Record<number, string> = {
  0: "L(", 1: "R)", 2: "L[", 3: "R]", 4: "L\\lfloor ", 5: "R\\rfloor ", 6: "L\\lceil ", 7: "R\\rceil ", 8: "L\\{", 9: "R\\}", 10: "L\\langle ", 11: "R\\rangle ",
  12: "|", 13: "\\| ", 16: "L(", 17: "R)", 18: "L(", 19: "R)", 20: "L[", 21: "R]", 22: "L\\lfloor ", 23: "R\\rfloor ", 24: "L\\lceil ", 25: "R\\rceil ",
  26: "L\\{", 27: "R\\}", 28: "L\\langle ", 29: "R\\rangle ",
};
const ACCENT: Record<string, string> = { "⃗": "\\vec", "ˆ": "\\hat", "˜": "\\tilde", "¯": "\\bar", "˙": "\\dot", "¨": "\\ddot", "ˇ": "\\check" };
// Symbols that need LaTeX to show properly. Plain signs like − × ≤ ≠ π show fine as they are.
const MATH_CHAR = /[∑∏∫∮√\u20d7ˆ˜¯˙¨ˇ]/;
const hasControl = (s: string) => /[\u0000-\u0008\u000e-\u001f]/.test(s);

const isLetter = (c: string) => /^[A-Za-zıȷ]$/.test(c);

/** One piece of text as LaTeX in maths mode. */
function mapString(str: string, hat: { on: boolean }): string {
  let out = "";
  const cmex = hasControl(str);
  const chars = [...str];
  for (let i = 0; i < chars.length; i += 1) {
    const c = chars[i];
    const code = c.codePointAt(0) ?? 0;
    if (code < 32 && code !== 9 && code !== 10) {
      const t = TALL[code];
      out += t ?? "\\text{?}";
      continue;
    }
    if (c === "ˆ" || c === "^") {
      // A hat that was printed before its letter.
      if (c === "ˆ") {
        hat.on = true;
        continue;
      }
    }
    if (cmex && (c === "R" || c === "P" || c === "Q")) {
      out += c === "R" ? "\\int " : c === "P" ? "\\sum " : "\\prod ";
      continue;
    }
    if (/[A-Za-z]/.test(c)) {
      let j = i;
      while (j < chars.length && /[A-Za-z]/.test(chars[j])) j += 1;
      const word = chars.slice(i, j).join("");
      if (FUNC_SET.has(word)) {
        out += word === "cosec" ? "\\operatorname{cosec} " : `\\${word} `;
        i = j - 1;
        continue;
      }
      const prevChar = chars.slice(0, i).join("").trimEnd().slice(-1);
      const glued = (i > 0 && /\d/.test(chars[i - 1])) || (j < chars.length && /\d/.test(chars[j]));
      const afterOperator = /[+\-−×·=<>(/]/.test(prevChar);
      const shortWord = SHORT_WORDS.has(word.toLowerCase()) && !glued && !(word.length === 2 && afterOperator);
      if (word.length >= 4 || (word.length === 3 && shortWord)) {
        out += `\\text{${word}} `;
        i = j - 1;
        continue;
      }
      // Single letters of a word that is not a function: plain variables.
      for (const ch of word) {
        out += hat.on ? `\\hat{${ch === "i" ? "\\imath " : ch === "j" ? "\\jmath " : ch}}` : ch;
        hat.on = false;
      }
      i = j - 1;
      continue;
    }
    if (c === " ") continue;
    if (GREEK[c]) {
      out += `\\${GREEK[c]} `;
      continue;
    }
    if (SYM[c] !== undefined) {
      out += SYM[c];
      continue;
    }
    out += c;
  }
  return out;
}

// ---------------------------------------------------------------------------------------------
// Rebuilding structure
// ---------------------------------------------------------------------------------------------

const GAP_BEFORE = -2.4;
const GAP_AFTER = 3.6;
const RUN_GAP = 6;
const AXIS = 0.25;

function endOf(g: G): number {
  return g.x + g.w;
}
function tokEnd(t: Tok): number {
  return Math.max(endOf(t.g), ...t.sup.map(endOf), ...t.sub.map(endOf));
}
function median(values: number[]): number {
  const s = [...values].sort((a, b) => a - b);
  return s[Math.floor(s.length / 2)] ?? 0;
}

/** Direction of a small piece relative to the letter it follows. */
function direction(dy: number): "up" | "down" | "flat" {
  if (dy < -1.4) return "up";
  if (dy > 0.9) return "down";
  return "flat";
}

function copy(g: G, patch: Partial<G>): G {
  return { ...g, orig: undefined, ...patch };
}

/** Splits the end of a text piece off, so a power can sit on just the last character. */
function splitTail(g: G): [G | null, G] {
  const text = g.str.replace(/\s+$/, "");
  if (text.length <= 1 || g.latex) return [null, g];
  let m = /(\d+(?:\.\d+)?)$/.exec(text);
  if (!m) {
    const word = /([A-Za-z]+)$/.exec(text);
    if (word) {
      const w = word[1];
      m = FUNC_SET.has(w) ? word : /^[A-Z]{2,3}$/.test(w) ? word : ([w.slice(-1), w.slice(-1)] as unknown as RegExpExecArray);
    }
  }
  const tail = m ? m[1] : text.slice(-1);
  if (tail.length >= text.length) return [null, g];
  const total = g.str.length || 1;
  const tailW = (g.w * tail.length) / total;
  const prefixStr = text.slice(0, text.length - tail.length);
  const prefix = copy(g, { str: prefixStr, w: (g.w * prefixStr.length) / total });
  const rest = copy(g, { str: tail, x: endOf(g) - tailW, w: tailW });
  return [prefix, rest];
}

function isOptionMarker(str: string): boolean {
  return /^\(?[A-Da-d][).](?:\s|$)/.test(str.trim());
}

function evidence(t: Tok): boolean {
  const g = t.g;
  if (t.sup.length || t.sub.length || g.latex || g.hatNext || g.big) return true;
  const s = g.str.trim();
  if (FUNC_SET.has(s)) return true;
  return MATH_CHAR.test(g.str) || hasControl(g.str);
}

/** A word of three letters or more, or a short common word ("is", "of"). Letters stuck to digits or signs are not words. */
function hasRealWord(s: string): boolean {
  for (const m of s.matchAll(/[A-Za-z]+/g)) {
    const w = m[0];
    const before = s[(m.index ?? 0) - 1];
    const after = s[(m.index ?? 0) + w.length];
    const stuck = (before !== undefined && /[\d]/.test(before)) || (after !== undefined && /[\d]/.test(after));
    const prevOp = /[+\-−×·=<>(/]/.test(s.slice(0, m.index ?? 0).trimEnd().slice(-1));
    if (FUNC_SET.has(w) || (w.length >= 3 && !stuck) || (SHORT_WORDS.has(w.toLowerCase()) && !stuck && !(w.length === 2 && prevOp))) return true;
  }
  return false;
}

function kindOf(t: Tok): Kind {
  if (evidence(t)) return "E";
  const s = t.g.str.trim();
  if (isOptionMarker(s)) return "T";
  if (/^[\s\d().,;:+\-\u2212\u00b1\u00d7\u00f7=<>\u2264\u2265\u2260\u2248|[\]{}/!?*'’"%]*$/.test(t.g.str)) return "N";
  if (s.length === 1 && isLetter(s)) return "N";
  // A short piece with no real word in it, like "5x + 6 = 0}" or "4(1)(9) =", is maths that carries on from the formula beside it.
  if (s.length <= 24 && /[A-Za-z]/.test(s) && !hasRealWord(s) && !/^(?:Q\.?\s*\d|\d{1,3}[.)]\s)/i.test(s)) return "N";
  return "T";
}

/** All pieces of a group turned into LaTeX in maths mode. Scripts are read recursively. */
function renderGroup(items: G[]): string {
  const toks = buildTokens(items, Math.max(...items.map((g) => g.size), 1));
  return tokensToLatex(toks.sort((a, b) => a.g.x - b.g.x));
}

function tokenLatex(t: Tok, hat: { on: boolean }): string {
  let base = t.g.latex ?? mapString(t.g.str, hat);
  if (t.pre?.length) base = `{}^{${renderGroup(t.pre)}}${base}`;
  if (t.g.hatNext) hat.on = true;
  // A value written at the foot of a fraction is the point where its bar is evaluated: dy/dx at x = x0.
  if (t.sub.length && t.g.latex?.startsWith("\\frac")) base = `\\left.${base}\\right|`;
  if (t.sub.length) base += `_{${renderGroup(t.sub)}}`;
  if (t.sup.length) base += `^{${renderGroup(t.sup)}}`;
  return base;
}

function tokensToLatex(toks: Tok[]): string {
  const hat = { on: false };
  let out = toks.map((t) => tokenLatex(t, hat)).join("");
  // Tall brackets need a partner. When they do not pair up, use plain ones.
  const left = (out.match(/\bL(?=[(\[\\|])/g) ?? []).length;
  out = out.replace(/(^|[^\\A-Za-z])L(?=\(|\[|\\\{|\\lfloor|\\lceil|\\langle)/g, "$1\\left").replace(/(^|[^\\A-Za-z])R(?=\)|\]|\\\}|\\rfloor|\\rceil|\\rangle)/g, "$1\\right");
  void left;
  const lefts = (out.match(/\\left/g) ?? []).length;
  const rights = (out.match(/\\right/g) ?? []).length;
  if (lefts !== rights) out = out.replace(/\\left|\\right/g, "");
  return out
    .replace(/\s+/g, " ")
    .replace(/\{\s+/g, "{")
    .replace(/\s+\}/g, "}")
    .replace(/=\s*\\Rightarrow\s*/g, "\\Longrightarrow ")
    .trim();
}

/** Accents (a vector arrow, a hat) sit over the letter they belong to. */
function attachAccents(pool: G[]): G[] {
  const out = [...pool];
  for (const acc of pool) {
    const ch = acc.str.trim();
    if (acc.dead || ch.length !== 1 || !ACCENT[ch]) continue;
    const letters = out.filter((g) => g !== acc && !g.dead && g.size >= acc.size * 0.8 && Math.abs(g.y - acc.y) <= 7 && acc.x >= g.x - 3 && acc.x <= endOf(g) + 1.5 && /[A-Za-zıȷ]$/.test(g.str.trim()));
    if (letters.length === 0) continue;
    const base = letters.reduce((a, b) => (Math.abs(b.x + b.w / 2 - acc.x) < Math.abs(a.x + a.w / 2 - acc.x) ? b : a));
    const [prefix, tail] = splitTail(base);
    const letter = tail.str.trim().slice(-1);
    const shown = letter === "i" && ch === "ˆ" ? "\\imath " : letter === "j" && ch === "ˆ" ? "\\jmath " : letter;
    const merged = copy(tail, { str: letter, latex: `${ACCENT[ch]}{${shown}}` });
    out.splice(out.indexOf(base), 1, ...(prefix ? [prefix, merged] : [merged]));
    acc.dead = true;
    // |a⃗| is printed with its first bar on top of the letter. Put that bar back in front of it.
    const bars = out.filter((g) => !g.dead && g.str.trim() === "|" && Math.abs(g.y - merged.y) <= 3);
    const firstBar = bars.find((g) => g.x >= merged.x - 0.5 && g.x < endOf(merged) - 0.5);
    if (firstBar) {
      const at = out.indexOf(firstBar);
      out[at] = copy(firstBar, { x: merged.x - firstBar.w - 0.2 });
    }
  }
  return out.filter((g) => !g.dead);
}

/** Makes tall brackets and big operators sit on the baseline of the row they belong to. */
function snapBig(pool: G[]): void {
  for (const b of pool) {
    if (!b.big) continue;
    const near = pool.filter((g) => !g.big && !g.dead && g.size >= b.size * 0.85 && g.y >= b.y - 1.5 && g.y <= b.y + b.size * 1.5 && (Math.abs(g.x - endOf(b)) < 30 || Math.abs(endOf(g) - b.x) < 30));
    if (near.length === 0) continue;
    const closest = near.reduce((a, c) => (Math.min(Math.abs(c.x - endOf(b)), Math.abs(endOf(c) - b.x)) < Math.min(Math.abs(a.x - endOf(b)), Math.abs(endOf(a) - b.x)) ? c : a));
    b.y = closest.y;
  }
}

/** Groups pieces into letters with powers and subscripts attached. */
function buildTokens(input: G[], ref: number): Tok[] {
  let pool = attachAccents(input.filter((g) => !g.dead));
  snapBig(pool);
  // A lone R, P or Q with two small numbers beside it is an integral, a sum or a product sign.
  // The sign is drawn taller than the line, so the bounds are placed around it, and its baseline is set between them.
  pool = pool.map((g) => {
    const s = g.str.trim();
    // The integral sign of the big-symbol font is about half an em wide; the letter R is wider. Without limits it sits on the line of what follows.
    if (s === "R" && !g.latex && g.size >= 6 && g.size < 9 && g.w <= g.size * 0.6) {
      // The same sign set small, as part of a power: e^{∫P(x)dx}. It stays a small piece so it joins the power.
      const after = pool.find((o) => o !== g && o.x >= endOf(g) - 1 && o.x - endOf(g) <= 6 && o.size < 9 && Math.abs(o.y - g.y) < 12 && o.str.trim() !== "");
      return copy(g, { str: "∫", y: after ? after.y : g.y });
    }
    if (s === "R" && !g.latex && g.w <= g.size * 0.55 && g.size >= 9) {
      const limits = pool.filter((o) => o !== g && o.size < g.size * 0.85 && o.x >= endOf(g) - 3.5 && o.x <= endOf(g) + 8 && Math.abs(o.y - g.y) < g.size * 1.7);
      const ys = [...new Set(limits.map((o) => Math.round(o.y)))];
      if (!(ys.length >= 2 && Math.max(...ys) - Math.min(...ys) > 6)) {
        const next = pool.filter((o) => o !== g && o.x >= endOf(g) - 1 && o.x - endOf(g) <= 16 && o.y - g.y >= -3 && o.y - g.y <= 14 && (o.str.trim() !== "" || Boolean(o.latex)) && !(o.size < g.size * 0.85 && !o.latex)).sort((a, b) => a.x - b.x)[0];
        return copy(g, { str: "∫", big: true, y: next ? next.y : g.y });
      }
    }
    if ((s === "R" || s === "P" || s === "Q") && !g.latex) {
      const bounds = pool.filter((o) => o !== g && o.size < g.size * 0.85 && o.x >= endOf(g) - 3.5 && o.x <= endOf(g) + 8 && Math.abs(o.y - g.y) < g.size * 1.7);
      const ys = [...new Set(bounds.map((o) => Math.round(o.y)))];
      if (ys.length >= 2 && Math.max(...ys) - Math.min(...ys) > 6) {
        const mid = (Math.max(...bounds.map((o) => o.y)) + Math.min(...bounds.map((o) => o.y))) / 2;
        return copy(g, { str: s === "R" ? "∫" : s === "P" ? "∑" : "∏", big: true, y: mid });
      }
    }
    return g;
  });
  const isBase = (g: G) => g.size >= ref * 0.88 || (Boolean(g.latex) && g.size >= ref * 0.75) || g.big;
  const toks: Tok[] = pool.filter(isBase).sort((a, b) => a.x - b.x).map((g) => ({ g, sup: [], sub: [] }));
  const small = pool.filter((g) => !isBase(g)).sort((a, b) => a.x - b.x);
  const chains: { tok: Tok; dir: "up" | "down"; items: G[]; end: number }[] = [];
  const lonely: G[] = [];

  for (const s of small) {
    let placed = false;
    for (let i = chains.length - 1; i >= 0; i -= 1) {
      const c = chains[i];
      const gap = s.x - c.end;
      if (gap < GAP_BEFORE || gap > GAP_AFTER) continue;
      if (Math.abs(s.y - c.tok.g.y) > (c.tok.g.big ? c.tok.g.size * 1.3 + 3 : c.tok.g.size * 0.95 + 2)) continue;
      // A smaller piece right after the chain is a script of the chain's last piece, wherever it sits vertically.
      const last = c.items[c.items.length - 1];
      if (direction(s.y - c.tok.g.y) !== c.dir && !(s.size < last.size * 0.9)) continue;
      c.items.push(s);
      c.end = Math.max(c.end, endOf(s));
      placed = true;
      break;
    }
    if (placed) continue;
    const cands = toks.filter((t) => {
      const gap = s.x - endOf(t.g);
      const dy = s.y - t.g.y;
      // Operators carry no scripts; tall brackets carry them higher up.
      return gap >= GAP_BEFORE && gap <= (t.g.latex?.startsWith("\\frac") ? 6.5 : GAP_AFTER) && dy >= (t.g.big ? -12 : -9) && dy <= (t.g.big ? 16 : t.g.latex?.startsWith("\\frac") ? 9 : 5) && !/^\(?[A-Da-d][).]$/.test(t.g.str.trim()) && (t.g.big || Boolean(t.g.latex) || /[\p{L}\p{N})\]}'|]\s*$/u.test(t.g.str));
    });
    // A small raised piece between a word and a capital letter ("of" ²²C_n) belongs to the letter: it is the 22 of 22Cn, not the power of "f".
    const prefixTarget = toks.find((t) => t.g.x - endOf(s) >= -2.4 && t.g.x - endOf(s) <= 2.4 && direction(s.y - t.g.y) === "up" && Math.abs(s.y - t.g.y) <= t.g.size * 1.3 + 3 && /^[A-Z]/.test(t.g.str.trim()));
    if (prefixTarget && cands.length > 0 && cands.every((t) => /(^|\s)[A-Za-z]{2,}$/.test(t.g.str.trim()) && !FUNC_SET.has(t.g.str.trim().split(/\s+/).pop() ?? ""))) {
      (prefixTarget.pre ??= []).push(s);
      continue;
    }
    if (cands.length === 0) {
      // A small piece right before a letter is a prefix script (the n of nPr).
      const after = toks.find((t) => t.g.x - endOf(s) >= -2.4 && t.g.x - endOf(s) <= 2.4 && direction(s.y - t.g.y) === "up" && Math.abs(s.y - t.g.y) <= t.g.size * 1.3 + 3);
      if (after) (after.pre ??= []).push(s);
      else lonely.push(s);
      continue;
    }
    const t = cands.reduce((a, b) => (Math.abs(s.x - endOf(b.g)) < Math.abs(s.x - endOf(a.g)) ? b : a));
    const dir = direction(s.y - t.g.y);
    if (dir === "flat") {
      lonely.push(s);
      continue;
    }
    // A power sits on the last character of a text piece.
    const [prefix, tail] = splitTail(t.g);
    if (prefix) {
      toks.push({ g: prefix, sup: [], sub: [] });
      t.g = tail;
    }
    const chain = chains.find((c) => c.tok === t && c.dir === dir && s.x - c.end >= GAP_BEFORE && s.x - c.end <= GAP_AFTER);
    if (chain) {
      chain.items.push(s);
      chain.end = Math.max(chain.end, endOf(s));
    } else chains.push({ tok: t, dir, items: [s], end: endOf(s) });
  }
  for (const c of chains) (c.dir === "up" ? c.tok.sup : c.tok.sub).push(...c.items);
  for (const s of lonely) toks.push({ g: s, sup: [], sub: [] });
  return toks;
}

// ---------------------------------------------------------------------------------------------
// Fractions and roots from the drawn lines
// ---------------------------------------------------------------------------------------------

const BRACKET_TOP_LEFT = new Set(['"', "\uf8ee"]);
const BRACKET_TOP_RIGHT = new Set(["#", "\uf8f9"]);
const FUNC_WORDS = /\b(?:sin|cos|tan|cot|sec|cosec|log|ln|min|max|lim)\b/g;

/** A piece of a matrix row: no real words, so it is a cell of numbers and letters. */
function isCellText(s: string): boolean {
  return !/[A-Za-z]{3,}/.test(s.replace(FUNC_WORDS, ""));
}

/** The source prints a literal "&" between cells. Cut a piece at each one, spreading its width by character. */
function splitAmp(g: G): G[] {
  if (g.latex || !g.str.includes("&")) return [g];
  const total = g.str.length || 1;
  const out: G[] = [];
  let pos = 0;
  for (const part of g.str.split(/(&)/)) {
    if (part === "") continue;
    out.push(copy(g, { str: part, x: g.x + (g.w * pos) / total, w: (g.w * part.length) / total }));
    pos += part.length;
  }
  return out;
}

const isMain = (g: G) => g.size >= 8.5 || Boolean(g.latex);

/** Rows of an array: main pieces by baseline, small pieces (indices, powers) join the nearest row. */
function buildRows(items: G[]): G[][] {
  const rows: G[][] = [];
  for (const g of items.filter(isMain).sort((a, b) => a.y - b.y)) {
    const row = rows[rows.length - 1];
    if (row && Math.abs(row[0].y - g.y) <= 4.2) row.push(g);
    else rows.push([g]);
  }
  if (rows.length === 0) return [];
  for (const g of items.filter((o) => !isMain(o))) {
    const best = rows.reduce((a, r) => (Math.abs(r[0].y - g.y) < Math.abs(a[0].y - g.y) ? r : a));
    if (Math.abs(best[0].y - g.y) <= 7.5) best.push(g);
  }
  return rows;
}

/** One row as LaTeX cells. Cells are split at "&" when the row has any, otherwise at wide gaps. */
function rowCells(items: G[]): string[] {
  const pieces = items
    .flatMap(splitAmp)
    .filter((p) => p.str.trim() !== "" || Boolean(p.latex))
    .map((p) => (p.latex ? p : copy(p, { str: p.str.trim() })))
    .sort((a, b) => a.x - b.x);
  const hasAmp = pieces.some((p) => !p.latex && p.str === "&");
  const cells: G[][] = [[]];
  let last: G | undefined;
  for (const p of pieces) {
    if (!p.latex && p.str === "&") {
      cells.push([]);
      last = undefined;
      continue;
    }
    if (!hasAmp && last && p.x - endOf(last) > 6 && isMain(p)) cells.push([]);
    cells[cells.length - 1].push(p);
    if (isMain(p)) last = p;
  }
  return cells.map((c) => (c.length ? renderGroup(c) : ""));
}

function arrayLatex(env: string, rows: G[][]): string {
  const body = rows.map((r) => rowCells(r).join(" & ")).join(" \\\\ ");
  return `\\begin{${env}} ${body} \\end{${env}}`;
}

function pushArray(pool: G[], env: string, rows: G[][], x: number, w: number, size: number): void {
  const mid = (rows[0][0].y + rows[rows.length - 1][0].y) / 2;
  pool.push({ x, w, y: mid, size, str: "", latex: arrayLatex(env, rows) });
}

/** Matrices, determinants and piecewise functions. The source prints "&" between cells; the brackets are tall pieces. */
function applyArrays(pool: G[]): void {
  // 1. Matrices between a tall left bracket and a tall right bracket.
  for (const left of pool.filter((g) => !g.dead && BRACKET_TOP_LEFT.has(g.str.trim()))) {
    if (left.dead) continue;
    const right = pool
      .filter((g) => !g.dead && BRACKET_TOP_RIGHT.has(g.str.trim()) && g.x > left.x && Math.abs(g.y - left.y) < 1.5)
      .sort((a, b) => a.x - b.x)[0];
    if (!right) continue;
    const near = (g: G, ref: G) => Math.abs(g.x - ref.x) < 1.5 && g.y > left.y;
    const bottomLeft = pool.filter((g) => !g.dead && g.str.trim() === "\uf8f0" && near(g, left)).sort((a, b) => a.y - b.y)[0];
    const bottomRight = pool.filter((g) => !g.dead && g.str.trim() === "\uf8fb" && near(g, right)).sort((a, b) => a.y - b.y)[0];
    const nextTop = pool
      .filter((g) => !g.dead && g !== left && BRACKET_TOP_LEFT.has(g.str.trim()) && g.y > left.y + 3 && g.x < right.x + right.w && g.x + g.w > left.x)
      .map((g) => g.y)
      .sort((a, b) => a - b)[0];
    const yMax = bottomLeft ? bottomLeft.y + left.size * 1.4 : Math.min(nextTop !== undefined ? nextTop - 3 : Infinity, left.y + left.size * 6);
    const x0 = left.x + left.w - 0.5;
    const x1 = right.x + 0.5;
    const inside = pool.filter((g) => !g.dead && g !== left && g !== right && g !== bottomLeft && g !== bottomRight && !BRACKET_TOP_LEFT.has(g.str.trim()) && !BRACKET_TOP_RIGHT.has(g.str.trim()) && g.x >= x0 - 0.5 && g.x + g.w <= x1 + 0.5 && g.y >= left.y + 3 && g.y <= yMax);
    const allRows = buildRows(inside);
    const rows: G[][] = [];
    for (const r of allRows) {
      if (rows.length && r[0].y - rows[rows.length - 1][0].y > left.size * 2.05) break;
      rows.push(r);
    }
    if (rows.length === 0) continue;
    const kept = new Set(rows.flat());
    const used = inside.filter((g) => kept.has(g));
    pushArray(pool, "bmatrix", rows, left.x, right.x + right.w - left.x, left.size);
    for (const g of [...used, left, right, ...(bottomLeft ? [bottomLeft] : []), ...(bottomRight ? [bottomRight] : [])]) g.dead = true;
  }

  // 2. Rows split by "&" with no bracket pieces: a determinant, or a piecewise function with a brace.
  const anchors = pool.filter((g) => !g.dead && !g.latex && g.str.includes("&") && g.str.trim().length <= 24 && isCellText(g.str)).sort((a, b) => a.y - b.y);
  const used = new Set<G>();
  for (const first of anchors) {
    if (used.has(first) || first.dead) continue;
    // Anchors in the same stack: close in height, and no more than a few cells apart sideways.
    const group = [first];
    used.add(first);
    for (let grew = true; grew; ) {
      grew = false;
      for (const a of anchors) {
        if (used.has(a)) continue;
        if (group.some((m) => Math.abs(m.y - a.y) <= 20 && Math.abs(m.x - a.x) <= 45)) {
          group.push(a);
          used.add(a);
          grew = true;
        }
      }
    }
    const rowYs = [...new Set(group.map((g) => Math.round(g.y * 2) / 2))].sort((a, b) => a - b);
    const lines: number[] = [];
    for (const y of rowYs) if (lines.length === 0 || Math.abs(y - lines[lines.length - 1]) > 4.2) lines.push(y);
    if (lines.length < 2) continue;
    const base = (y: number) => pool.filter((g) => !g.dead && isMain(g) && Math.abs(g.y - y) <= 4.2 && (g.str.trim() !== "" || Boolean(g.latex)));
    // How far each row reaches: walk from its anchors, over close neighbours that are not words, and stop at sentence marks.
    let x0 = Infinity;
    let x1 = -Infinity;
    for (const y of lines) {
      const sameRow = base(y).sort((a, b) => a.x - b.x);
      const seeds = sameRow.filter((g) => group.includes(g));
      let lo = Math.min(...seeds.map((g) => g.x));
      let hi = Math.max(...seeds.map((g) => endOf(g)));
      for (let moved = true; moved; ) {
        moved = false;
        for (const g of sameRow) {
          if (g.dead || !(isCellText(g.str) || g.latex) || /^[\s?.;:!]+$/.test(g.str)) continue;
          if (endOf(g) < lo && lo - endOf(g) <= 4.5) {
            lo = g.x;
            moved = true;
          } else if (g.x > hi && g.x - hi <= 4.5) {
            hi = endOf(g);
            moved = true;
          }
        }
      }
      x0 = Math.min(x0, lo);
      x1 = Math.max(x1, hi);
    }
    const top = lines[0];
    const bottom = lines[lines.length - 1];
    const members = pool.filter((g) => !g.dead && g.x >= x0 - 0.5 && endOf(g) <= x1 + 0.5 && g.y >= top - 7.5 && g.y <= bottom + 7.5 && (g.str.trim() !== "" || Boolean(g.latex)) && !(g.size >= 8.5 && !g.latex && lines.every((y) => Math.abs(g.y - y) > 4.2)));
    const rows = buildRows(members);
    if (rows.length < 2) continue;
    // A tall brace piece just left of the rows makes it a piecewise function.
    const brace = pool.find((g) => !g.dead && /^[({\uf8f1\uf8f2\uf8f3]$/.test(g.str.trim()) && g.w >= 6 && g.x >= x0 - 16 && g.x < x0 && g.y >= top - 16 && g.y <= bottom);
    pushArray(pool, brace ? "cases" : "vmatrix", rows, x0 - 3, x1 - x0 + 6, members[0]?.size ?? 10);
    if (brace) brace.dead = true;
    for (const g of members) g.dead = true;
  }
}

/** A slash drawn over an equals sign ("̸" then "=") is "not equal to". */
function joinNotEqual(pool: G[]): void {
  for (const slash of pool.filter((g) => g.str.trim() === "\u0338")) {
    const eq = pool.find((g) => g !== slash && !g.dead && g.str.startsWith("=") && Math.abs(g.x - slash.x) < 1.5 && Math.abs(g.y - slash.y) < 1.5);
    if (!eq) continue;
    eq.str = "≠" + eq.str.slice(1);
    eq.orig = undefined;
    slash.dead = true;
  }
}

function applyRules(pool: G[], rules: Rule[], body: number): void {
  const sorted = [...rules].filter((r) => r.x1 - r.x0 >= 2.5).sort((a, b) => a.x1 - a.x0 - (b.x1 - b.x0));
  for (let ri = 0; ri < sorted.length; ri += 1) {
    const r = sorted[ri];
    // Long lines (table borders, underlines) are never fraction bars, so they must not claim text from the real ones.
    const pending = sorted.slice(ri).filter((p) => p.x1 - p.x0 <= 220);
    /** Under or over which line a piece of text sits. Options stacked close together each keep their own fraction. */
    const ownerOf = (g: G): Rule | undefined => {
      let best: Rule | undefined;
      for (const p of pending) {
        if (!(g.x >= p.x0 - 3 && g.x < p.x1 + 0.5 && g.x + g.w * 0.5 <= p.x1 + 2.5)) continue;
        // A small piece sits close over the bar it is the top of; one much higher belongs to the line below it.
        if (!g.latex && g.size >= 6 && g.size < 8.5 && p.y - g.y > g.size * 0.62 + 0.9) continue;
        // Parts of a fraction inside a fraction are the smallest print. They belong to the narrowest bar close to them, not the one nearest.
        if (g.size < 6 && best && Math.abs(g.y - p.y) <= 7 && Math.abs(g.y - best.y) <= 7) {
          if (p.x1 - p.x0 < best.x1 - best.x0) best = p;
          continue;
        }
        if (!best || Math.abs(g.y - p.y) < Math.abs(g.y - best.y)) best = p;
      }
      return best;
    };
    const live = pool.filter((g) => !g.dead);
    // A square root: its sign ends where the line begins.
    // A tall root sign (p, q, r or s of the big-symbol font) is a full em wide; the letters of the same names are about half that.
    const isBigRoot = (g: G) => /^[pqrs]$/.test(g.str.trim()) && g.size >= 9 && g.w >= g.size * 0.95;
    const sign = live.find((g) => (g.str.trim() === "√" || isBigRoot(g)) && Math.abs(r.x0 - endOf(g)) <= 3.2 && r.y < g.y + g.size * 0.6 && r.y > g.y - g.size * 2.4);
    const reach = sign && isBigRoot(sign) ? Math.max(sign.y + sign.size * 0.9 - r.y, sign.size * 1.05 + 2) : (sign?.size ?? 10) * 1.05 + 0.8;
    if (sign) {
      // The number under the root may be the first word of a longer piece of text.
      for (const g of live) {
        if (g === sign || g.latex || g.x < r.x0 - 1.5 || g.x > r.x1 || !(g.y > r.y + 0.1 && g.y <= r.y + reach)) continue;
        // Cut where the line ends: at the first space, or after as many characters as fit under it.
        const per = g.w / Math.max(g.str.length, 1);
        const space = g.str.search(/\s/);
        let at = space > 0 && g.x + space * per <= r.x1 + 2.5 ? space : Math.round((r.x1 - g.x) / per);
        if (at < 1 || at >= g.str.length) continue;
        if (g.x + g.w <= r.x1 + 2.5) continue;
        if (space > 0 && space < at) at = space;
        const [head, rest] = cut(g, at, true);
        g.dead = true;
        pool.push(head, rest);
      }
      const underRule = (g: G) => (isBigRoot(sign) && g.latex && g.top !== undefined ? g.top > r.y - 1 && g.top < r.y + sign.size * 0.9 : g.y > r.y + 0.1 && g.y <= r.y + reach);
      const inside = pool.filter((g) => !g.dead && g !== sign && g.x >= r.x0 - 1.5 && g.x + g.w * 0.5 <= r.x1 + 1.5 && underRule(g));
      if (inside.length > 0) {
        // The small number printed over the hook of a root. One that belongs to a fraction bar close by is not an index.
        const index = isBigRoot(sign) ? [] : live.filter((g) => {
          if (g === sign || g.size >= sign.size * 0.95 || g.x >= sign.x + 1 || g.x < sign.x - 8 || endOf(g) > sign.x + 4.5 || endOf(g) < sign.x - 1.2) return false;
          if (!(g.y < sign.y - 1.5 && g.y > sign.y - sign.size * 0.8)) return false;
          const owner = ownerOf(g);
          return !owner || owner === r || Math.abs(g.y - owner.y) > 8;
        });
        const content = renderGroup(inside);
        const idx = index.length ? `[${renderGroup(index)}]` : "";
        for (const g of [...inside, ...index, sign]) g.dead = true;
        const ys = inside.map((g) => g.y);
        pool.push({ x: sign.x - (index.length ? 4 : 0), w: r.x1 - sign.x, y: median(ys), size: Math.max(...inside.map((g) => g.size)), str: "", latex: `\\sqrt${idx}{${content}}`, top: r.y - 1, bottom: Math.max(...inside.map((g) => g.bottom ?? g.y + g.size * 0.2)) });
        continue;
      }
    }
    // A fraction: something above the line and something below it.
    // Text that carries straight on from a line outside this bar ("(b) 2" then "π") is part of that line, not of this fraction.
    const inRange = (g: G) => g.x >= r.x0 - 3 && g.x < r.x1 + 0.5 && g.x + g.w * 0.5 <= r.x1 + 2.5;
    const continuesLine = (g: G) =>
      live.some((h) => {
        if (h === g || h.big || h.cutBefore || inRange(h) || Math.abs(h.y - g.y) > 1.5 || h.size < g.size * 0.9 || h.size > g.size * 1.8 || h.str.trim() === "") return false;
        const before = g.x - endOf(h);
        const after = h.x - endOf(g);
        // Full-size words carrying on to the right ("Concept:" then more words) are a line of text. Small pieces are not judged by what follows.
        const bodyish = g.size >= body * 0.95 && h.size >= body * 0.95;
        return (before >= -1 && before <= 5) || (bodyish && after >= -1 && after <= 8);
      });
    const firstNear = live.filter((g) => inRange(g) && Math.abs(g.y - r.y) <= 24 && ownerOf(g) === r && !continuesLine(g) && (!g.big || (g.x >= r.x0 - 1 && g.x + g.w <= r.x1 + 1)));
    // A small raised or lowered piece right after a full-size letter that lies outside this fraction is that letter's power or index ("e" then "2x" under a fraction).
    const scriptOfOutside = new Set<G>();
    for (let again = true; again; ) {
      again = false;
      for (const g of firstNear) {
        if (scriptOfOutside.has(g) || g.size >= body * 0.9 || g.latex) continue;
        const owner = live.find((h) => h !== g && !firstNear.includes(h) && /[\p{L}\p{N})\]}]\s*$/u.test(h.str) && !h.latex && !h.big && h.size >= body * 0.9 && g.x - endOf(h) >= -2.4 && g.x - endOf(h) <= 3.6 && ((h.y - g.y > 1.4 && h.y - g.y < 5) || (g.y - h.y > 0.9 && g.y - h.y < 3.4)));
        const chained = live.some((h) => scriptOfOutside.has(h) && Math.abs(g.y - h.y) < 4 && g.x - endOf(h) >= -2.4 && g.x - endOf(h) <= 3.6);
        if (owner || chained) {
          scriptOfOutside.add(g);
          again = true;
        }
      }
    }
    // The top and bottom of the fraction, leaving out small pieces that are the power of a letter beside it. When that leaves no fraction, they were the numerator after all.
    const parts = (leaveOutScripts: boolean) => {
      const awayFromBar = firstNear.filter((g) => !(leaveOutScripts && scriptOfOutside.has(g)));
      // Text of the line above or below is bigger than the parts of a small fraction and lies further from the bar than they do.
      const smallest = Math.min(...awayFromBar.map((g) => g.size));
      const near = awayFromBar.filter((g) => !(g.size > smallest * 1.25 && Math.abs(g.y - r.y) > 8 && !g.latex));
      if (near.length === 0) return null;
      const s0 = Math.max(...near.map((g) => g.size));
      // A finished fraction or root only joins this one when it sits close to the line, as a nested fraction does.
      // One stacked right above (the next option in a list) is a separate piece.
      const num = near.filter((g) => g.y - r.y <= 0.8 && r.y - g.y <= s0 + 3.4 && (g.bottom === undefined || r.y - g.bottom <= 5.2));
      const den = near.filter((g) => g.y - r.y > 0.8 && g.y - r.y <= s0 * 1.1 + 6.5 && (g.top === undefined || g.top - r.y <= 5.2));
      return { s0, num, den };
    };
    let found = parts(true);
    if ((!found || found.num.length === 0 || found.den.length === 0) && scriptOfOutside.size > 0) found = parts(false);
    if (!found) continue;
    const { s0, num, den } = found;
    if (num.length === 0 || den.length === 0) continue;
    // A real fraction bar is about as wide as the widest of its two parts. Table borders and underlines are not.
    const all = [...num, ...den];
    const span = Math.max(...all.map(endOf)) - Math.min(...all.map((g) => g.x));
    if (r.x1 - r.x0 > 220 || span < (r.x1 - r.x0) * 0.7 || span > r.x1 - r.x0 + 8) continue;
    const top = renderGroup(num);
    const bottom = renderGroup(den);
    for (const g of [...num, ...den]) g.dead = true;
    const level = s0 <= body * 0.9 ? s0 / 0.73 : s0;
    pool.push({
      x: Math.min(...[...num, ...den].map((g) => g.x)),
      w: r.x1 - r.x0,
      y: r.y + AXIS * level,
      size: level,
      str: "",
      latex: `\\frac{${top}}{${bottom}}`,
      top: Math.min(...num.map((g) => g.top ?? g.y - g.size * 0.72)),
      bottom: Math.max(...den.map((g) => g.bottom ?? g.y + g.size * 0.2)),
    });
  }
}

// ---------------------------------------------------------------------------------------------
// Whole pages
// ---------------------------------------------------------------------------------------------

function mode(values: number[]): number {
  const counts = new Map<number, number>();
  for (const v of values) counts.set(v, (counts.get(v) ?? 0) + 1);
  let best = values[0] ?? 10;
  let n = 0;
  for (const [v, c] of counts) if (c > n) [best, n] = [v, c];
  return best;
}

function toItem(g: G, template: TextItem, str: string): TextItem {
  return { page: template.page, pageHeight: template.pageHeight, x: g.x, y: g.y, w: g.w, str, size: g.size };
}

function convertPage(items: TextItem[], rules: Rule[]): TextItem[] {
  const template = items[0];
  const blank = items.filter((i) => !i.str.trim());
  const gs: G[] = items
    .filter((i) => i.str.trim())
    .map((i) => {
      let str = i.str;
      let hatNext = false;
      if (/ˆ\s*$/.test(str) && str.trim().length > 1) {
        str = str.replace(/ˆ\s*$/, "");
        hatNext = true;
      }
      // The tall square brackets of the big-symbol font come out as the letters h and i. A real h or i is not 4.7 wide at this size.
      const tallSquare = /^[hi]$/.test(str.trim()) && (i.size ?? 10) >= 9 && i.w >= (i.size ?? 10) * 0.44 && i.w <= (i.size ?? 10) * 0.5;
      if (tallSquare) str = str.trim() === "h" ? "\u0002" : "\u0003";
      return { x: i.x, w: i.w, y: i.y, size: i.size ?? 10, str, orig: hatNext ? undefined : i, hatNext, big: hasControl(str) };
    });
  // A small piece such as "1 3" can hold a power and the top of a fraction (cos^{-1}(3/5)); cut it where the space is when a fraction bar sits under the second part.
  for (const g of [...gs]) {
    if (g.size >= 8.5 || !/\S\s+\S/.test(g.str.trim())) continue;
    const parts = g.str.trim().split(/\s+/);
    if (parts.length !== 2) continue;
    const total = g.str.trim().length;
    const px = g.x + (g.w * (parts[0].length + 1)) / total;
    const pw = (g.w * parts[1].length) / total;
    const bar = rules.find((r) => r.y - g.y >= -1 && r.y - g.y <= 5 && px + pw / 2 >= r.x0 - 1 && px + pw / 2 <= r.x1 + 1);
    if (!bar) continue;
    g.dead = true;
    gs.push({ ...g, dead: false, orig: undefined, str: parts[0], w: (g.w * parts[0].length) / total, cutBefore: true });
    gs.push({ ...g, dead: false, orig: undefined, str: parts[1], x: px, w: pw });
  }
  // A tall bracket piece and a tall root sign can come as one piece of text. Pull the sign out on its own.
  for (const g of [...gs]) {
    const m = /^([\u0000-\u001f]+)([pqrs])$/.exec(g.str);
    if (!m || g.w < g.size * 1.5) continue;
    const signW = g.size;
    g.dead = true;
    gs.push({ ...g, dead: false, orig: undefined, str: m[1], w: g.w - signW, big: true });
    gs.push({ ...g, dead: false, orig: undefined, str: m[2], x: g.x + g.w - signW, w: signW, big: false });
  }
  const body = mode(gs.flatMap((g) => Array<number>(Math.max(1, g.str.length)).fill(Math.round(g.size * 10) / 10)));
  const pool = gs.filter((g) => !g.dead);
  joinNotEqual(pool);
  applyRules(pool, rules, body);
  applyArrays(pool);

  // Bars around a fraction, |x−3 over x+3|, are drawn as two wide blank pieces touching the fraction on either side.
  for (const g of pool.filter((o) => !o.dead && o.latex?.startsWith("\\frac"))) {
    const wide = (b: TextItem) => b.w >= 5.2 && b.w <= 8.2;
    const left = blank.find((b) => wide(b) && Math.abs(b.x + b.w - g.x) <= 1.2 && Math.abs(b.y - g.y) <= 8);
    const right = blank.find((b) => b !== left && wide(b) && Math.abs(b.x - (g.x + g.w)) <= 1.2 && Math.abs(b.y - g.y) <= 8);
    // Stretched spaces around an equals sign look the same as the gaps where bars were drawn. Bars are not next to a relation.
    const relation = (b: TextItem | undefined, side: "left" | "right") => {
      if (!b) return false;
      const edge = side === "left" ? b.x : b.x + b.w;
      const outer = items.find((o) => o.str.trim() !== "" && Math.abs(o.y - b.y) <= 5 && (side === "left" ? Math.abs(o.x + o.w - edge) <= 1.5 : Math.abs(o.x - edge) <= 1.5));
      return Boolean(outer && /^[=<>≤≥≈≠≡∼⇒⟹⟺⇔→]/.test(outer.str.trim()));
    };
    if (left && right && !relation(left, "left") && !relation(right, "right")) {
      g.latex = `\\left|${g.latex}\\right|`;
      g.x = left.x;
      g.w = right.x + right.w - left.x;
    }
  }

  // Everything that is not part of a fraction or root yet.
  const toks = buildTokens(pool.filter((g) => !g.dead), body);
  toks.sort((a, b) => a.g.y - b.g.y || a.g.x - b.g.x);

  // Rows: tokens whose baselines are within 3 points.
  const rows: Tok[][] = [];
  for (const t of toks) {
    const row = rows[rows.length - 1];
    if (row && Math.abs(row[0].g.y - t.g.y) <= 3) row.push(t);
    else rows.push([t]);
  }

  const out: TextItem[] = [...blank];
  const plain: TextItem[] = [];
  const emitPlain = (g: G) => {
    const item = g.orig ?? toItem(g, template, g.str);
    plain.push(item);
    out.push(item);
  };
  const merged: TextItem[] = [];

  for (const original of rows) {
    const row = pullNeighbours(original.sort((a, b) => a.g.x - b.g.x));
    const kinds = row.map(kindOf);
    for (let k = 1; k < row.length; k += 1) {
      const t = row[k];
      const p = row[k - 1];
      if (kinds[k] === "T" && /^[A-Za-z]{1,2}$/.test(t.g.str.trim()) && !isOptionMarker(t.g.str) && kinds[k - 1] !== "T" && t.g.x - tokEnd(p) <= 3.6 && !p.g.latex && /[+\-−×·=(\d]$/.test(p.g.str.trim()) && !(/^(is|at|in|of|to|or|as)$/.test(t.g.str.trim()) && /[\d)]$/.test(p.g.str.trim()))) kinds[k] = "N";
    }
    let i = 0;
    while (i < row.length) {
      if (kinds[i] === "T") {
        emitPlain(row[i].g);
        i += 1;
        continue;
      }
      // A run of E and N tokens with small gaps.
      let j = i;
      while (j + 1 < row.length && kinds[j + 1] !== "T" && row[j + 1].g.x - tokEnd(row[j]) <= RUN_GAP) j += 1;
      let a = i;
      let b = j;
      let hasE = false;
      for (let k = a; k <= b; k += 1) if (kinds[k] === "E") hasE = true;
      if (!hasE) {
        for (let k = a; k <= b; k += 1) emitPlain(row[k].g);
        i = j + 1;
        continue;
      }
      // Sentence punctuation at either end stays outside the formula.
      const punct = (t: Tok) => kindOf(t) === "N" && /^[\s.,;:?!]*$/.test(t.g.str) && !t.sup.length && !t.sub.length;
      const before: G[] = [];
      const after: G[] = [];
      while (a < b && punct(row[a])) before.push(row[a++].g);
      while (b > a && punct(row[b])) after.unshift(row[b--].g);
      for (const g of before) emitPlain(g);
      merged.push(...makeRun(row.slice(a, b + 1), template));
      for (const g of after) emitPlain(g);
      i = j + 1;
    }
  }

  // A run sits on the baseline of the text beside it, so the rows of the page stay together.
  for (const m of merged) {
    const mate = plain.find((p) => Math.abs(p.y - m.y) <= 1.9 && p.x < m.x);
    if (mate) m.y = mate.y;
    // Words next to a formula keep a space between them.
    const side = plain.filter((p) => Math.abs(p.y - m.y) <= 3 && p.str.trim());
    const left = side.filter((p) => p.x + p.w <= m.x + 3.5).sort((a, b) => b.x + b.w - (a.x + a.w))[0];
    const right = side.filter((p) => p.x >= m.x + m.w - 3.5).sort((a, b) => a.x - b.x)[0];
    if (left && m.x - (left.x + left.w) < 8 && /[A-Za-z0-9)]\s*$/.test(left.str) && !/\s$/.test(left.str)) m.str = ` ${m.str}`;
    if (right && right.x - (m.x + m.w) < 8 && /^[A-Za-z0-9(]/.test(right.str)) m.str = `${m.str} `;
    out.push(m);
  }
  return out;
}

/** True when the tokens from `from` onward, joined by small gaps, include a formula. */
function seqHasE(row: Tok[], kinds: Kind[], from: number): boolean {
  for (let k = from; k < row.length; k += 1) {
    if (kinds[k] === "T") return false;
    if (kinds[k] === "E") return true;
    if (k + 1 < row.length && row[k + 1].g.x - tokEnd(row[k]) > RUN_GAP) return false;
  }
  return false;
}

/** Cuts a piece off the end or the start of a text piece, keeping the sizes in proportion. */
function cut(g: G, at: number, fromEnd: boolean): [G, G] {
  const total = g.str.length || 1;
  const left = copy(g, { str: g.str.slice(0, at), w: (g.w * at) / total });
  const right = copy(g, { str: g.str.slice(at), x: g.x + (g.w * at) / total, w: (g.w * (total - at)) / total });
  return fromEnd ? [left, right] : [left, right];
}

const NUM_TAIL = /(?:^|[\s(\[{=+\-−×·])(\d+(?:\.\d+)?)\s*$/;
const OPEN_TAIL = /([(\[{=+\-−×·])\s*$/;

/**
 * Words and numbers right beside a formula belong to it: the "sin" of "sin 75°", the "(" of "(x + 2y)10",
 * the "2" of "2a sin x". They are cut out of the neighbouring text.
 */
function pullNeighbours(row: Tok[]): Tok[] {
  const out: Tok[] = [];
  const kinds = row.map(kindOf);
  for (let i = 0; i < row.length; i += 1) {
    const t = row[i];
    if (kinds[i] !== "T" || t.sup.length || t.sub.length || t.g.latex) {
      out.push(t);
      continue;
    }
    let g = t.g;
    const next = row[i + 1];
    const prev = out[out.length - 1];
    const heads: G[] = [];
    const tails: G[] = [];
    // The start of this text belongs to the formula before it (a closing bracket).
    if (prev && kindOf(prev) !== "T" && g.x - tokEnd(prev) <= 4.5) {
      const m = /^\s*(?:[+\-−=×·\d]\s*)*[)\]}]*(?=\s*[^\d\s)\]}+\-−=×·]|\s*$)/.exec(g.str);
      if (m && m[0].trim() && m[0].length < g.str.length) {
        const [h, rest] = cut(g, m[0].length, false);
        heads.push(h);
        g = rest;
      }
    }
    // The end of this text belongs to the formula after it.
    if (next && kinds[i + 1] !== "T" && seqHasE(row, kinds, i + 1) && next.g.x - endOf(g) <= 4.5) {
      for (let n = 0; n < 3; n += 1) {
        const f = FUNC_TAIL.exec(g.str);
        const num = NUM_TAIL.exec(g.str);
        const open = OPEN_TAIL.exec(g.str);
        // An open bracket with only maths after it, "in (ax + by", is the start of the formula that follows.
        const brk = /(\([^()]{1,30})$/.exec(g.str);
        const brkHit = brk && !hasRealWord(brk[1]) ? { at: g.str.length - brk[1].length } : null;
        const hit = f ? { at: g.str.length - f[0].length + (f[0].length - f[1].length - (/\s*$/.exec(f[0])?.[0].length ?? 0)) } : num ? { at: g.str.lastIndexOf(num[1]) } : open ? { at: g.str.lastIndexOf(open[1]) } : brkHit;
        if (!hit || hit.at <= 0 || hit.at >= g.str.length) break;
        const [rest, tail] = cut(g, hit.at, true);
        if (!rest.str.trim()) break;
        tails.unshift(tail);
        g = rest;
      }
    }
    for (const h of heads) out.push({ g: h, sup: [], sub: [] });
    out.push({ g, sup: [], sub: [] });
    for (const tl of tails) out.push({ g: tl, sup: [], sub: [] });
  }
  return out;
}

/** Writes one run of tokens as a single "$...$" piece. */
function makeRun(run: Tok[], template: TextItem): TextItem[] {
  let latex = tokensToLatex(run);
  if (!latex) return [];
  // Words printed one after the other are one piece of text, and "in" stuck to a number is the word.
  for (let before = ""; before !== latex; ) {
    before = latex;
    latex = latex.replace(/\\text\{([^{}]*)\}\s+\\text\{/g, "\\text{$1 ");
  }
  latex = latex.replace(/([=.,;])\}/g, "}$1");
  latex = latex.replace(/¯\s*([A-Za-z])/g, "\\bar{$1}");
  latex = latex.replace(/(\d)in(?=\s*\()/g, "$1\\ \\text{in}\\ ");
  const xs = run.map((t) => t.g.x);
  const ends = run.flatMap((t) => [endOf(t.g), ...t.sup.map(endOf), ...t.sub.map(endOf)]);
  const real = run.filter((t) => !t.g.latex);
  const y = real.length ? median(real.map((t) => t.g.y)) : median(run.map((t) => t.g.y));
  const x = Math.min(...xs);
  return [{ page: template.page, pageHeight: template.pageHeight, x, y, w: Math.max(...ends) - x, str: `$${latex}$`, size: Math.max(...run.map((t) => t.g.size)) }];
}

/**
 * Rebuilds the maths on every page of a PDF. Needs `size` on each item; without it the items are returned as they came.
 * Text with no maths in it comes back unchanged.
 */
export function mathify(items: TextItem[], rules: Rule[]): TextItem[] {
  if (items.length === 0 || items.some((i) => !i.size)) return items;
  const pages = [...new Set(items.map((i) => i.page))];
  return pages.flatMap((page) =>
    convertPage(
      items.filter((i) => i.page === page),
      rules.filter((r) => r.page === page),
    ),
  );
}
