/* Pure color helpers. No DOM access, so they are safe to unit test. */

const HEX_RE = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i;

export const isValidHex = (value) => HEX_RE.test(String(value ?? "").trim());

export const normalizeHex = (value) => {
  const raw = String(value ?? "").trim().replace(/^#/, "");
  if (!HEX_RE.test(`#${raw}`)) return null;
  const full =
    raw.length === 3
      ? raw
          .split("")
          .map((c) => c + c)
          .join("")
      : raw;
  return `#${full.toLowerCase()}`;
};

const toRgb = (hex) => {
  const n = normalizeHex(hex) ?? "#000000";
  return [1, 3, 5].map((i) => parseInt(n.slice(i, i + 2), 16));
};

const toHex = ([r, g, b]) =>
  "#" +
  [r, g, b]
    .map((v) => Math.round(Math.min(255, Math.max(0, v))).toString(16).padStart(2, "0"))
    .join("");

/** Linear blend: t = 0 returns a, t = 1 returns b. */
export const mix = (a, b, t) => {
  const A = toRgb(a);
  const B = toRgb(b);
  return toHex(A.map((v, i) => v + (B[i] - v) * t));
};

const WHITE = "#ffffff";
const BLACK = "#000000";

/**
 * Brand scale (50–950) anchored on the palette:
 *   300 = accent, 600 = primary, 900 = secondary.
 * Shades in between are blended, so one picked color yields a full ramp.
 */
export const buildBrandScale = ({ primary, secondary, accent }) => ({
  50: mix(accent, WHITE, 0.88),
  100: mix(accent, WHITE, 0.72),
  200: mix(accent, WHITE, 0.5),
  300: accent,
  400: mix(accent, primary, 0.5),
  500: mix(accent, primary, 0.8),
  600: primary,
  700: mix(primary, secondary, 0.35),
  800: mix(primary, secondary, 0.7),
  900: secondary,
  950: mix(secondary, BLACK, 0.35),
});

/**
 * Neutral scale runs from the page background (50) to the text color (900).
 * Because it is anchored on both values, the same formula gives a correct
 * light scale and a correct inverted dark scale.
 */
export const buildNeutralScale = ({ background, text }) => {
  const at = (t) => mix(background, text, t);
  return {
    50: at(0),
    100: at(0.04),
    200: at(0.1),
    300: at(0.2),
    400: at(0.36),
    500: at(0.5),
    600: at(0.64),
    700: at(0.76),
    800: at(0.86),
    900: at(1),
    950: mix(text, BLACK, 0.35),
  };
};

/** Full set of CSS custom properties for one role + mode palette. */
export const paletteToCssVars = (palette) => {
  const brand = buildBrandScale(palette);
  const neutral = buildNeutralScale(palette);
  const vars = {};

  Object.entries(brand).forEach(([step, value]) => {
    vars[`--brand-${step}`] = value;
  });
  Object.entries(neutral).forEach(([step, value]) => {
    vars[`--neutral-${step}`] = value;
  });

  vars["--app-bg"] = palette.background;
  vars["--surface"] = palette.surface;
  vars["--surface-muted"] = mix(palette.surface, palette.background, 0.5);
  vars["--line"] = palette.border;
  vars["--text"] = palette.text;

  return vars;
};
