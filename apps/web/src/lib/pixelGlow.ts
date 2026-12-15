import type { WindowPixelGlow } from "@t3tools/contracts/settings";

const WIDTH = 1400;
const HEIGHT = 560;
const CELL = 2;
/** Below 1 so grains still show in the core instead of a flat fill. */
const PEAK = 0.9;

/** Lightness, chroma scale and Spectrum hue shift, from the glow's edge to its core. */
const TONES = {
  dark: [
    [0.36, 0.75, -65],
    [0.5, 0.95, -20],
    [0.65, 1, 25],
    [0.82, 0.7, 70],
  ],
  light: [
    [0.88, 0.45, -65],
    [0.79, 0.7, -20],
    [0.69, 0.9, 25],
    [0.58, 1, 70],
  ],
} as const;

/** Ordered 16×16 Bayer threshold, built by interleaving the cell's coordinate bits. */
function bayerThreshold(x: number, y: number): number {
  let rank = 0;
  for (let bit = 0; bit < 4; bit++) {
    const column = (x >> bit) & 1;
    const row = (y >> bit) & 1;
    rank = rank * 4 + (column ^ row) * 2 + row;
  }
  return (rank + 0.5) / 256;
}

/** Interleaved gradient noise (Jimenez, 2014): irregular like film grain, yet evenly spread. */
function grainThreshold(x: number, y: number): number {
  return (52.9829189 * ((0.06711056 * x + 0.00583715 * y) % 1)) % 1;
}

function glowStrength(x: number, y: number): number {
  const distance = Math.hypot(x, y);
  if (distance >= 1) return 0;
  const halo = (1 - distance) ** 2;
  const core = Math.exp(-((distance / 0.5) ** 2));
  return PEAK * (halo * 0.4 + core * 0.6);
}

/** Lets the browser convert any CSS color, including oklch(), to RGB bytes. */
function readToneColors(
  context: CanvasRenderingContext2D,
  base: string,
  dark: boolean,
  spectrum: boolean,
) {
  return TONES[dark ? "dark" : "light"].map(([lightness, chroma, hue]) => {
    // A gray theme has no hue to shift, so Spectrum brings its own chroma.
    const toneChroma = spectrum ? `calc(max(c, 0.15) * ${chroma})` : `calc(c * ${chroma})`;
    const toneHue = spectrum ? `calc(h + ${hue})` : "h";
    context.clearRect(0, 0, 1, 1);
    context.fillStyle = `oklch(from ${base} ${lightness} ${toneChroma} ${toneHue})`;
    context.fillRect(0, 0, 1, 1);
    return context.getImageData(0, 0, 1, 1).data;
  });
}

let look: WindowPixelGlow = "off";
let renderedKey = "";
let renderVersion = 0;
let objectUrl: string | null = null;
let themeObserver: MutationObserver | null = null;

function setImage(url: string | null) {
  const { style } = document.documentElement;
  if (url) style.setProperty("--pixel-glow-image", `url("${url}")`);
  else style.removeProperty("--pixel-glow-image");
  if (objectUrl) URL.revokeObjectURL(objectUrl);
  objectUrl = url;
}

function render() {
  const root = document.documentElement;
  const base = getComputedStyle(root).getPropertyValue("--primary").trim();
  const dark = root.classList.contains("dark");
  const scale = window.devicePixelRatio || 1;
  const key = [look, base, dark, scale].join("|");
  if (key === renderedKey) return;
  renderedKey = key;
  const version = ++renderVersion;

  // One image pixel per cell; CSS scales it up by a whole number of device pixels.
  const cell = Math.max(1, Math.round(CELL * scale)) / scale;
  const columns = Math.round(WIDTH / cell);
  const rows = Math.round(HEIGHT / cell);
  const canvas = document.createElement("canvas");
  canvas.width = columns;
  canvas.height = rows;
  const context = canvas.getContext("2d", { willReadFrequently: true });
  if (!context) return;
  const tones = readToneColors(context, base, dark, look === "spectrum");
  const threshold = look === "grain" ? grainThreshold : bayerThreshold;
  const image = context.createImageData(columns, rows);
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < columns; x++) {
      const strength = glowStrength(((x + 0.5) / columns) * 2 - 1, ((y + 0.5) / rows) * 2 - 1);
      const level = Math.floor(strength * tones.length + threshold(x, y));
      const tone = tones[level - 1];
      if (tone) image.data.set(tone, (y * columns + x) * 4);
    }
  }
  context.putImageData(image, 0, 0);
  canvas.toBlob((blob) => {
    if (!blob || version !== renderVersion) return;
    root.style.setProperty("--pixel-glow-size", `${columns * cell}px ${rows * cell}px`);
    setImage(URL.createObjectURL(blob));
  });
}

/** Renders one static image; it is redrawn only when the look, theme or display scale changes. */
export function syncPixelGlow(next: WindowPixelGlow) {
  if (next === look) return;
  look = next;
  const root = document.documentElement;
  if (next === "off") {
    root.removeAttribute("data-pixel-glow");
    themeObserver?.disconnect();
    themeObserver = null;
    window.removeEventListener("resize", render);
    renderedKey = "";
    renderVersion++;
    setImage(null);
    return;
  }
  root.setAttribute("data-pixel-glow", next);
  if (!themeObserver) {
    themeObserver = new MutationObserver(render);
    themeObserver.observe(root, { attributes: true, attributeFilter: ["class", "style"] });
    // Moving to a display with another scale also resizes the viewport.
    window.addEventListener("resize", render);
  }
  render();
}
