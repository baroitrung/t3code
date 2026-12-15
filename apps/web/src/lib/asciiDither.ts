const GLYPHS = " .:+*#";
const BAYER_4X4 = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
const CELL_WIDTH = 9;
const CELL_HEIGHT = 15;

/** Dense at the corners, empty toward the reading area in the middle. */
function asciiDitherRows(columns: number, rows: number): string[] {
  const reach = 0.62;
  const lines: string[] = [];
  for (let y = 0; y < rows; y++) {
    let line = "";
    for (let x = 0; x < columns; x++) {
      const dx = Math.min(x, columns - 1 - x) / Math.max(1, columns - 1);
      const dy = Math.min(y, rows - 1 - y) / Math.max(1, rows - 1);
      const falloff = Math.max(0, 1 - Math.hypot(dx * 1.4, dy * 1.4) / reach);
      const threshold = (BAYER_4X4[(y % 4) * 4 + (x % 4)]! + 0.5) / 16 - 0.5;
      const level = Math.floor(falloff * falloff * (GLYPHS.length - 1) + threshold + 0.5);
      line += GLYPHS[Math.min(GLYPHS.length - 1, Math.max(0, level))];
    }
    lines.push(line);
  }
  return lines;
}

let active = false;
let objectUrl: string | null = null;
let resizeTimer: ReturnType<typeof setTimeout> | undefined;
let renderVersion = 0;

function render() {
  const version = ++renderVersion;
  const scale = window.devicePixelRatio || 1;
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(window.innerWidth * scale);
  canvas.height = Math.round(window.innerHeight * scale);
  const context = canvas.getContext("2d");
  if (!context) return;
  context.scale(scale, scale);
  context.font = `12px ui-monospace, "SF Mono", Menlo, Consolas, monospace`;
  context.textBaseline = "top";
  context.fillStyle = "#000";
  const columns = Math.ceil(window.innerWidth / CELL_WIDTH);
  const rows = Math.ceil(window.innerHeight / CELL_HEIGHT);
  asciiDitherRows(columns, rows).forEach((line, y) => {
    for (let x = 0; x < line.length; x++) {
      if (line[x] !== " ") context.fillText(line[x]!, x * CELL_WIDTH + 1, y * CELL_HEIGHT + 1);
    }
  });
  canvas.toBlob((blob) => {
    if (!blob || version !== renderVersion) return;
    const next = URL.createObjectURL(blob);
    document.documentElement.style.setProperty("--ascii-dither-mask", `url("${next}")`);
    if (objectUrl) URL.revokeObjectURL(objectUrl);
    objectUrl = next;
  });
}

function scheduleRender() {
  clearTimeout(resizeTimer);
  resizeTimer = setTimeout(render, 200);
}

/** Renders one static mask sized to the window; it is redrawn only after a resize. */
export function syncAsciiDither(enabled: boolean) {
  if (enabled === active) return;
  active = enabled;
  document.documentElement.toggleAttribute("data-ascii-dither", enabled);
  if (enabled) {
    window.addEventListener("resize", scheduleRender);
    render();
    return;
  }
  window.removeEventListener("resize", scheduleRender);
  clearTimeout(resizeTimer);
  renderVersion++;
  document.documentElement.style.removeProperty("--ascii-dither-mask");
  if (objectUrl) URL.revokeObjectURL(objectUrl);
  objectUrl = null;
}
