/**
 * Fixes two vector pieces the PDF reader gets wrong because of how the arrows and signs are placed on the page:
 * the scalar triple product [a b c], and a projection written "a . b / |b|" with "is" and the dot misplaced.
 */
export function repairVectors(text: string): string {
  return (
    text
      // [a b c] with the arrows lost or stuck on the wrong letters, with or without bars around it.
      .replace(/(\|?)\[?a⃗*\[?⃗*\s*b⃗c(\$)?\]?(\|?)/g, (_m, bar1: string, dollar: string | undefined, bar2: string) => `${bar1}[\\vec{a}\\ \\vec{b}\\ \\vec{c}]${bar2}${dollar ?? ""}`)
      // "on $\vec{b}is^{\vec{a}}\frac{..." is really "on $\vec{b}$ is $\vec{a}\cdot\frac{...".
      .replace(/\\vec\{(\w)\}is\^\{\\vec\{(\w)\}\}\\frac\{/g, "\\vec{$1}$ is $\\vec{$2}\\cdot\\frac{")
      // |\vec{b}|=\sqrt{4}+1+4 is a root over the whole sum.
      .replace(/(\|\\vec\{\w\}\|\s*=\s*)\\sqrt\{(\d+)\}\+(\d+)\+(\d+)/g, "$1\\sqrt{$2+$3+$4}")
  );
}
