/**
 * JS-side design tokens, consumed from the single source of truth in
 * `palette.json`, which `tailwind.config.js` also reads for its `max-*`
 * colors. Tailwind classes remain the default way to consume tokens, but a
 * handful of places need raw values in JavaScript — Recharts props,
 * react-spinners, the Sonner Toaster, and the QR canvas.
 */
import paletteData from "./palette.json";

export const PALETTE = paletteData;

function hexToRgba(hex, alpha) {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${alpha})`;
}

/** Rotating accents for multi-series charts (repeats when exhausted). */
export const CHART_COLORS = [
  PALETTE.magenta,
  PALETTE.cyan,
  PALETTE.yellow,
  PALETTE.orange,
  PALETTE.purple,
];

/** Shared Recharts tooltip styling. */
export const CHART_TOOLTIP_STYLE = {
  backgroundColor: PALETTE.muted,
  border: `3px solid ${PALETTE.magenta}`,
  borderRadius: "12px",
  color: PALETTE.white,
  fontWeight: 700,
};

/** Shared Recharts axis tick styling. Spread + override to tweak per chart. */
export const CHART_AXIS_TICK = {
  fill: PALETTE.white,
  fontSize: 11,
  fontWeight: 700,
};

/** Dashed chart grid line. */
export const CHART_GRID_STROKE = "rgba(255,255,255,0.08)";

/** Translucent area fill under the clicks-over-time line (magenta at 20%). */
export const CHART_AREA_FILL = hexToRgba(PALETTE.magenta, 0.2);

/** Sonner toast theme (matches the App.jsx Toaster config). */
export const TOAST_STYLE = {
  background: PALETTE.muted,
  border: `4px solid ${PALETTE.magenta}`,
  borderRadius: "16px",
  color: PALETTE.white,
  fontWeight: 700,
};

/** Format an ISO timestamp as M/D for chart axes. */
export function formatShortDate(iso) {
  const d = new Date(iso);
  return `${d.getMonth() + 1}/${d.getDate()}`;
}
