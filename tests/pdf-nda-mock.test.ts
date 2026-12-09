import { describe, expect, it } from "vitest";
import { parseFixture } from "./helpers-pdf";

describe("NDA Mock Test 01 Mathematics", () => {
  it("reads every question with its options, answer, explanation and no review flags", async () => {
    const { result } = await parseFixture("tests/fixtures/nda-mock01-maths.pdf");
    const qs = result.questions;
    expect(qs).toHaveLength(120);
    for (const q of qs) {
      expect(q.correct, `Q${q.number} answer`).toMatch(/^[A-D]$/);
      expect(q.explanation.length, `Q${q.number} explanation`).toBeGreaterThan(10);
      for (const l of ["A", "B", "C", "D"] as const) expect(q.options[l].trim(), `Q${q.number} ${l}`).not.toBe("");
      expect(q.explanation, `Q${q.number} furniture`).not.toContain("Paper I");
      expect(q.explanation, `Q${q.number} double sign`).not.toMatch(/=\$? ?⇒/);
    }
    expect(qs.filter((q) => (q.flags ?? []).length > 0)).toEqual([]);
  }, 120000);

  it("rebuilds the hard maths", async () => {
    const { result } = await parseFixture("tests/fixtures/nda-mock01-maths.pdf");
    const q = (n: number) => result.questions.find((x) => x.number === n)!;
    expect(q(53).text).toContain("\\frac{3}{5}");
    expect(q(67).explanation).toContain("\\sqrt{1-\\frac{b^{2}}{a^{2}}}");
    expect(q(106).text).toContain("\\int");
    expect(q(106).options.D).toContain("\\left|\\frac{x-3}{x+3}\\right|");
    expect(q(41).text).toContain("\\begin{bmatrix}");
    expect(q(60).options.D).not.toContain("Part B");
    expect(q(42).explanation).not.toContain("\\left|");
    expect(q(79).explanation).toContain("$\\vec{b}$ is $\\vec{a}\\cdot\\frac{\\vec{b}}{|\\vec{b}|}$");
    expect(q(79).explanation).toContain("\\sqrt{4+1+4}");
    expect(q(88).text).toContain("[\\vec{a}\\ \\vec{b}\\ \\vec{c}]");
    expect(q(88).explanation).toContain("|[\\vec{a}\\ \\vec{b}\\ \\vec{c}]|");
    expect(q(88).explanation + q(88).text).not.toContain("\u20D7");
  }, 120000);
});
