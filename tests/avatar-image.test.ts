import { describe, expect, it } from "vitest";
import { avatarFileProblem, centerSquare } from "../lib/avatar-image";

describe("avatar photo rules", () => {
  it("accepts jpg, png and webp", () => {
    for (const type of ["image/jpeg", "image/png", "image/webp"]) expect(avatarFileProblem({ type, size: 1000 })).toBeNull();
  });
  it("rejects other types and huge files", () => {
    expect(avatarFileProblem({ type: "application/pdf", size: 10 })).toMatch(/JPG/);
    expect(avatarFileProblem({ type: "image/png", size: 16 * 1024 * 1024 })).toMatch(/too large/);
  });
  it("cuts the middle square", () => {
    expect(centerSquare(1000, 600)).toEqual({ x: 200, y: 0, side: 600 });
    expect(centerSquare(600, 1000)).toEqual({ x: 0, y: 200, side: 600 });
  });
});
