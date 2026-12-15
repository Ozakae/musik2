const colorCache = new Map<string, string>();
const DEFAULT_RGB = "255 7 58";

export async function extractCoverColor(coverUrl: string | null | undefined): Promise<string> {
  if (!coverUrl) return DEFAULT_RGB;
  const cached = colorCache.get(coverUrl);
  if (cached) return cached;

  if (typeof window === "undefined") return DEFAULT_RGB;

  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      try {
        const size = 24;
        const canvas = document.createElement("canvas");
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext("2d", { willReadFrequently: true });
        if (!ctx) {
          resolve(DEFAULT_RGB);
          return;
        }
        ctx.drawImage(img, 0, 0, size, size);
        const { data } = ctx.getImageData(0, 0, size, size);

        let rSum = 0;
        let gSum = 0;
        let bSum = 0;
        let weightSum = 0;

        for (let i = 0; i < data.length; i += 4) {
          const r = data[i];
          const g = data[i + 1];
          const b = data[i + 2];
          const a = data[i + 3];
          if (a < 128) continue;

          const max = Math.max(r, g, b);
          const min = Math.min(r, g, b);
          const lum = (max + min) / 2;
          const sat = max === min ? 0 : (max - min) / (255 - Math.abs(max + min - 255) || 1);

          // Skip near-black and near-white pixels for rich obsidian glow
          if (lum < 26 || lum > 235) continue;

          const weight = 0.35 + sat * 1.8;
          rSum += r * weight;
          gSum += g * weight;
          bSum += b * weight;
          weightSum += weight;
        }

        if (weightSum === 0) {
          colorCache.set(coverUrl, DEFAULT_RGB);
          resolve(DEFAULT_RGB);
          return;
        }

        let rAvg = Math.round(rSum / weightSum);
        let gAvg = Math.round(gSum / weightSum);
        let bAvg = Math.round(bSum / weightSum);

        // Gentle vibrancy boost so ambient gradients never look muddy
        const maxC = Math.max(rAvg, gAvg, bAvg);
        if (maxC > 0 && maxC < 155) {
          const boost = 155 / maxC;
          rAvg = Math.min(255, Math.round(rAvg * boost));
          gAvg = Math.min(255, Math.round(gAvg * boost));
          bAvg = Math.min(255, Math.round(bAvg * boost));
        }

        const rgb = `${rAvg} ${gAvg} ${bAvg}`;
        colorCache.set(coverUrl, rgb);
        resolve(rgb);
      } catch {
        resolve(DEFAULT_RGB);
      }
    };
    img.onerror = () => resolve(DEFAULT_RGB);
    img.src = coverUrl;
  });
}
