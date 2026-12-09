/** Picture rules for profile photos. Kept apart from the screen so they can be tested. */

export const AVATAR_PHOTO_SIDE = 512;
/** Largest picture a person may pick from the gallery, before it is shrunk. */
export const AVATAR_PICK_MAX_BYTES = 15 * 1024 * 1024;

const ALLOWED = ["image/jpeg", "image/png", "image/webp"];

/** A short message when the picked file cannot be used, otherwise null. */
export function avatarFileProblem(file: Pick<File, "type" | "size">): string | null {
  if (!ALLOWED.includes(file.type)) return "Pick a JPG, PNG or WebP picture.";
  if (file.size > AVATAR_PICK_MAX_BYTES) return "That picture is too large. Pick one under 15 MB.";
  return null;
}

/** The square (left, top, side) to cut from the middle of a picture. */
export function centerSquare(width: number, height: number): { x: number; y: number; side: number } {
  const side = Math.max(1, Math.min(width, height));
  return { x: Math.floor((width - side) / 2), y: Math.floor((height - side) / 2), side };
}

/** Cuts the middle square out of a picture and shrinks it to a small JPEG, ready to upload. */
export async function squareAvatarJpeg(file: Blob): Promise<Blob> {
  const bitmap = await createImageBitmap(file);
  const { x, y, side } = centerSquare(bitmap.width, bitmap.height);
  const out = Math.min(AVATAR_PHOTO_SIDE, side);
  const canvas = document.createElement("canvas");
  canvas.width = out;
  canvas.height = out;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("This browser cannot prepare the picture.");
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, out, out);
  ctx.drawImage(bitmap, x, y, side, side, 0, 0, out, out);
  bitmap.close();
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.9));
  canvas.width = 0;
  if (!blob) throw new Error("The picture could not be prepared.");
  return blob;
}
