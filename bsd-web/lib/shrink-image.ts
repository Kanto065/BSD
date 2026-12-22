const MAX_SIDE = 1600;

/**
 * Makes a photo small before it is uploaded: at most 1600 px, WebP. Saves data on a phone. The server still checks,
 * shrinks and stamps every photo. Any browser that cannot do it (or a photo that would not get smaller) sends the original.
 */
export async function shrinkImage(file: File): Promise<File> {
  try {
    const bmp = await createImageBitmap(file); // applies the camera rotation
    const k = Math.min(1, MAX_SIDE / Math.max(bmp.width, bmp.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bmp.width * k);
    canvas.height = Math.round(bmp.height * k);
    canvas.getContext("2d")!.drawImage(bmp, 0, 0, canvas.width, canvas.height);
    bmp.close();
    const blob = await new Promise<Blob | null>((ok) => canvas.toBlob(ok, "image/webp", 0.82));
    // Safari answers with a PNG when it cannot write WebP.
    if (!blob || blob.type !== "image/webp" || blob.size >= file.size) return file;
    return new File([blob], file.name.replace(/\.\w+$/, "") + ".webp", { type: "image/webp" });
  } catch {
    return file;
  }
}
