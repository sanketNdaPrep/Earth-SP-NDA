import { describe, expect, it } from "vitest";
import { footerShownOn } from "../lib/footer-paths";

describe("footerShownOn", () => {
  it("shows the footer on the public pages", () => {
    for (const p of ["/", "/support", "/study-material", "/exams/nda", "/exams/cds/", "/support?x=1"]) expect(footerShownOn(p), p).toBe(true);
  });
  it("keeps it off everything else", () => {
    for (const p of ["/dashboard", "/dashboard/analytics", "/login", "/signup", "/register", "/profile", "/flashcards", "/flashcards/abc", "/quizzes", "/quizzes/abc", "/quiz/abc", "/admin/login", "/admin/dashboard", "/callback"]) expect(footerShownOn(p), p).toBe(false);
  });
});
