import { type BrandPalette, type FormConfig, PALETTES } from "@/config/registration-form";

const HEX_COLOR_RE = /^#[0-9a-f]{6}$/i;

export function getBrandPalette(config: Pick<FormConfig, "brand" | "custom">): BrandPalette {
  const custom = config.brand === "custom" ? config.custom : null;
  if (
    custom &&
    HEX_COLOR_RE.test(custom.l) &&
    HEX_COLOR_RE.test(custom.d) &&
    HEX_COLOR_RE.test(custom.a) &&
    HEX_COLOR_RE.test(custom.ad)
  ) {
    return custom;
  }
  return PALETTES[config.brand] ?? PALETTES.azul;
}

export function applyBrandToDocument(config: Pick<FormConfig, "brand" | "custom">): void {
  if (typeof document === "undefined") return;
  const palette = getBrandPalette(config);
  const styleId = "isgp-brand-style";
  let styleEl = document.getElementById(styleId) as HTMLStyleElement | null;
  if (!styleEl) {
    styleEl = document.createElement("style");
    styleEl.id = styleId;
    document.head.appendChild(styleEl);
  }
  styleEl.textContent =
    `:root{--brand:${palette.l};--brand2:${palette.a}}` +
    `@media (prefers-color-scheme: dark){:root:not([data-theme="light"]){--brand:${palette.d};--brand2:${palette.ad}}}` +
    `:root[data-theme="dark"]{--brand:${palette.d};--brand2:${palette.ad}}`;
}

function hslToHex(hue: number, sat: number, light: number): string {
  const h = hue / 360;
  const s = sat / 100;
  const l = light / 100;
  const channel = (n: number) => {
    const k = (n + h * 12) % 12;
    const a = s * Math.min(l, 1 - l);
    const c = l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1));
    return Math.round(255 * c)
      .toString(16)
      .padStart(2, "0");
  };
  return `#${channel(0)}${channel(8)}${channel(4)}`;
}

function relativeLuminance(hex: string): number {
  const [r, g, b] = [1, 3, 5]
    .map((idx) => Number.parseInt(hex.slice(idx, idx + 2), 16) / 255)
    .map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function darkEnough(hue: number, sat: number): string {
  let light = 46;
  while (light > 18) {
    const hex = hslToHex(hue, sat, light);
    if (1.05 / (relativeLuminance(hex) + 0.05) >= 4.6) {
      return hex;
    }
    light -= 2;
  }
  return hslToHex(hue, sat, 18);
}

export async function extractPaletteFromImage(src: string): Promise<BrandPalette | null> {
  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const el = new Image();
    el.crossOrigin = "anonymous";
    el.onload = () => resolve(el);
    el.onerror = reject;
    el.src = src;
  });

  const scale = 64 / Math.max(img.naturalWidth, img.naturalHeight, 1);
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(img.naturalWidth * scale));
  canvas.height = Math.max(1, Math.round(img.naturalHeight * scale));
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;

  ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
  const data = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
  const bins = Array.from({ length: 12 }, () => ({ w: 0, off: 0 }));

  for (let i = 0; i < data.length; i += 4) {
    if (data[i + 3] < 200) continue;
    const r = data[i] / 255;
    const g = data[i + 1] / 255;
    const b = data[i + 2] / 255;
    const mx = Math.max(r, g, b);
    const mn = Math.min(r, g, b);
    const l = (mx + mn) / 2;
    const df = mx - mn;
    if (df < 0.05) continue;
    const s = df / (1 - Math.abs(2 * l - 1));
    if (s < 0.28 || l < 0.14 || l > 0.9) continue;

    let hue = mx === r ? ((g - b) / df) % 6 : mx === g ? (b - r) / df + 2 : (r - g) / df + 4;
    hue = (hue * 60 + 360) % 360;
    const weight = s * (1 - Math.abs(l - 0.5) * 1.4);
    const binIdx = Math.floor(hue / 30) % 12;
    bins[binIdx].w += weight;
    bins[binIdx].off += (hue - binIdx * 30) * weight;
  }

  const order = bins
    .map((bin, idx) => ({
      idx,
      w: bin.w,
      h: bin.w ? idx * 30 + bin.off / bin.w : 0,
    }))
    .sort((a, b) => b.w - a.w);

  if (!order[0]?.w) return null;
  const primaryHue = order[0].h;
  const hueDistance = (a: number, b: number) => {
    const q = Math.abs(a - b) % 360;
    return q > 180 ? 360 - q : q;
  };
  const secondary = order
    .slice(1)
    .find((o) => o.w > order[0].w * 0.15 && hueDistance(o.h, primaryHue) >= 40);
  const secondaryHue = secondary ? secondary.h : (primaryHue + 150) % 360;

  return {
    l: darkEnough(primaryHue, 80),
    d: hslToHex(primaryHue, 92, 72),
    a: darkEnough(secondaryHue, 86),
    ad: hslToHex(secondaryHue, 92, 68),
  };
}

export async function readBannerImageAsDataUrl(file: File): Promise<string> {
  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = reject;
      el.src = objectUrl;
    });

    const maxWidth = 1400;
    const scale = Math.min(1, maxWidth / Math.max(img.naturalWidth, 1));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(img.naturalWidth * scale));
    canvas.height = Math.max(1, Math.round(img.naturalHeight * scale));
    const ctx = canvas.getContext("2d");
    if (!ctx) {
      throw new Error("No se pudo procesar la imagen.");
    }
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

    const outputType = file.type === "image/png" ? "image/png" : "image/jpeg";
    return canvas.toDataURL(outputType, 0.85);
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}
