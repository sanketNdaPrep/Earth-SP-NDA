/** Pages that show the site footer (links, disclaimer, Admin access). Every other page, such as the dashboard, sign in, profile, flashcards and tests, stays free of it. */
export function footerShownOn(path: string): boolean {
  const clean = path.split("?")[0].replace(/\/+$/, "") || "/";
  return clean === "/" || clean === "/support" || clean === "/study-material" || clean === "/exams" || clean.startsWith("/exams/");
}
