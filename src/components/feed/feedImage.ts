import { IMAGE_RATIOS, validatePostImage, type ImageRatio } from "./careerFeedModel";

/** Export the same centered crop shown by the composer, removing source metadata. */
export async function prepareFeedImage(file: File, ratio: ImageRatio): Promise<Blob> {
  const error = validatePostImage(file);
  if (error) throw new Error(error);
  const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
  try {
    const target = IMAGE_RATIOS.find((r) => r.id === ratio)?.ratio;
    if (!target || !bitmap.width || !bitmap.height) throw new Error("This picture couldn't be opened.");
    const cropWidth = Math.min(bitmap.width, bitmap.height * target);
    const cropHeight = cropWidth / target;
    const scale = Math.min(1, 1600 / Math.max(cropWidth, cropHeight));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(cropWidth * scale);
    canvas.height = Math.round(cropHeight * scale);
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("This picture couldn't be prepared.");
    ctx.drawImage(bitmap, (bitmap.width - cropWidth) / 2, (bitmap.height - cropHeight) / 2, cropWidth, cropHeight, 0, 0, canvas.width, canvas.height);
    return await new Promise<Blob>((resolve, reject) => canvas.toBlob((blob) => blob ? resolve(blob) : reject(new Error("This picture couldn't be prepared.")), "image/webp", 0.88));
  } finally { bitmap.close(); }
}