import { describe, expect, it } from "vitest";
import { parseFixture } from "./helpers-pdf";

// The first question on a page sits right under a short page header. It used to be taken for a repeating header and dropped,
// so 8 of the 120 questions went missing.
describe("CDS English mock 01 (120 questions, a short header on every page)", () => {
  it("finds every question, with its options, answer and explanation", async () => {
    const { result } = await parseFixture("tests/fixtures/cds-english-mock01.pdf");
    const numbers = result.questions.map((q) => q.number);
    expect(numbers).toEqual(Array.from({ length: 120 }, (_, i) => i + 1));
    expect(result.warnings).toEqual([]);
    for (const q of result.questions) {
      expect(q.flags, `Q${q.number}`).toEqual([]);
      expect(q.correct, `Q${q.number}`).toBeTruthy();
      expect(Object.values(q.options).every(Boolean), `Q${q.number}`).toBe(true);
    }
  }, 120000);

  it("keeps the questions that were lost before", async () => {
    const { result } = await parseFixture("tests/fixtures/cds-english-mock01.pdf");
    const q = (n: number) => result.questions.find((x) => x.number === n)!;
    for (const n of [28, 38, 48, 58, 90, 100, 110, 119]) expect(q(n), `Q${n}`).toBeTruthy();
    expect(q(28).text).toContain("INDIGENOUS");
    expect(q(119).correct).toBe("B");
  }, 120000);
});
