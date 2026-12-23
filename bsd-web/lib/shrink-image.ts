const MAX_SIDE = 1600;

/**
 * An event banner: under 30 KB where the picture allows it, so event pages stay quick on mobile data. Tries a lower quality
 * first, then fewer pixels. The server adds the bayconnect.uk mark to every banner.
 */
export async function shrinkBanner(file: File, target = 30_000): Promise<File> {
  try {
    const bmp = await createImageBitmap(file);
    let best: Blob | null = null;
    for (const [side, quality] of [[1200, 0.7], [1200, 0.5], [960, 0.5], [800, 0.45], [640, 0.4]] as const) {
      const k = Math.min(1, side / Math.max(bmp.width, bmp.height));
      const canvas = document.createElement("canvas");
      canvas.width = Math.round(bmp.width * k);
      canvas.height = Math.round(bmp.height * k);
      canvas.getContext("2d")!.drawImage(bmp, 0, 0, canvas.width, canvas.height);
      const blob = await new Promise<Blob | null>((ok) => canvas.toBlob(ok, "image/webp", quality));
      if (blob?.type !== "image/webp") break; // Safari cannot write WebP
      best = blob;
      if (blob.size <= target) break;
    }
    bmp.close();
    if (!best || best.size >= file.size) return file;
    return new File([best], file.name.replace(/\.\w+$/, "") + ".webp", { type: "image/webp" });
  } catch {
    return file;
  }
}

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
