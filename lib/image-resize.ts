/**
 * Reads an uploaded image file, proportionally downscales it to `maxDim` (default 960px),
 * and encodes as JPEG at 0.84 quality so it stays compact (~80-160 KB) in localStorage.
 */
export function readAndResizeImageFile(
  file: File,
  maxDim: number = 960,
): Promise<string> {
  return new Promise((resolve, reject) => {
    if (typeof window === "undefined" || typeof document === "undefined") {
      reject(new Error("Image resizing is only available in the browser."));
      return;
    }

    const reader = new FileReader();
    reader.onerror = () => {
      reject(new Error("Could not read the selected image file."));
    };

    reader.onload = () => {
      const result = reader.result;
      if (typeof result !== "string") {
        reject(new Error("Unexpected file reader payload."));
        return;
      }

      const img = new Image();
      img.onerror = () => {
        reject(new Error("Could not decode the uploaded image."));
      };

      img.onload = () => {
        try {
          const safeMax = Math.max(64, Math.round(maxDim));
          const naturalW = img.naturalWidth || img.width;
          const naturalH = img.naturalHeight || img.height;
          if (naturalW <= 0 || naturalH <= 0) {
            reject(new Error("Uploaded image has invalid dimensions."));
            return;
          }

          const longest = Math.max(naturalW, naturalH);
          const scale = longest > safeMax ? safeMax / longest : 1;
          const targetW = Math.max(1, Math.round(naturalW * scale));
          const targetH = Math.max(1, Math.round(naturalH * scale));

          const canvas = document.createElement("canvas");
          canvas.width = targetW;
          canvas.height = targetH;

          const ctx = canvas.getContext("2d");
          if (!ctx) {
            reject(new Error("Canvas 2D context unavailable."));
            return;
          }

          // Warm ivory backing prevents transparent PNGs from turning black on JPEG encode
          ctx.fillStyle = "#FAF7F2";
          ctx.fillRect(0, 0, targetW, targetH);
          ctx.imageSmoothingEnabled = true;
          ctx.imageSmoothingQuality = "high";
          ctx.drawImage(img, 0, 0, targetW, targetH);

          const encoded = canvas.toDataURL("image/jpeg", 0.84);
          resolve(encoded);
        } catch (err) {
          reject(err instanceof Error ? err : new Error("Failed to resize uploaded image."));
        }
      };

      img.src = result;
    };

    reader.readAsDataURL(file);
  });
}
