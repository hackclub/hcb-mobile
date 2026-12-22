import { DarkTheme, DefaultTheme, Theme } from "expo-router/react-navigation";

export const splashBackgroundColor = "#EC3750";

export const palette = {
  primary: "#ec3750",
  background: "#17171d",
  muted: "#8492a6",
  slate: "#3c4858",
  darkless: "#252429",
  smoke: "#e0e6ed",
  info: "#338eda",
  success: "#33d6a6",
  warning: "#ff8c37",
  black: "#1f2d3d",
  // Full HCB color set
  dark: "#151413",
  darker: "#0f0e0e",
  darkless2: "#252429",
  snow: "#f9fafc",
  red: "#ec3750",
  orange: "#ff8c37",
  yellow: "#f1c40f",
  green: "#33d6a6",
  cyan: "#5bc0de",
  blue: "#338eda",
  purple: "#a633d6",
};

/** Standard card/section border color — use everywhere a bordered card appears */
export function cardBorderColor(isDark: boolean): string {
  return isDark ? "rgba(255,255,255,0.1)" : "rgba(0,0,0,0.08)";
}

/** Secondary/muted text color for labels, metadata */
export function subTextColor(isDark: boolean): string {
  return isDark ? "rgba(255,255,255,0.55)" : "rgba(0,0,0,0.6)";
}

/**
 * Shades of the brand colors that stay readable as small text. Each has at
 * least 4.5:1 contrast on the screen and card backgrounds, and on a 15% tint of
 * the original color (what Badge and TagChip draw behind their text).
 */
const readableTextColors: Record<string, { light: string; dark: string }> = {
  [palette.muted]: { light: "#586579", dark: "#aab4c2" },
  [palette.red]: { light: "#bf122a", dark: "#f16d7f" },
  [palette.orange]: { light: "#aa4800", dark: palette.orange },
  [palette.yellow]: { light: "#7e6707", dark: palette.yellow },
  [palette.green]: { light: "#177559", dark: palette.green },
  [palette.cyan]: { light: "#1c7089", dark: palette.cyan },
  [palette.blue]: { light: "#1e66a3", dark: "#56a1e0" },
  [palette.purple]: { light: "#9427c1", dark: "#c477e4" },
};

/** Readable shade of a palette color; any other color is returned unchanged. */
export function readableTextColor(color: string, isDark: boolean): string {
  return readableTextColors[color]?.[isDark ? "dark" : "light"] ?? color;
}

/**
 * Input placeholder color. Deliberately dimmer than `subTextColor` so an
 * example value never reads as data the user already entered — on a money form
 * a placeholder routing number that looks filled in is a real hazard.
 */
export function placeholderColor(isDark: boolean): string {
  return isDark ? "rgba(255,255,255,0.25)" : "rgba(0,0,0,0.24)";
}

/** Corner sizes. Nested shapes step down one size: sheet, card, control. */
export const radii = {
  /** Small marks inside a row, such as an icon tile. */
  sm: 6,
  /** Buttons, inputs and segmented controls. */
  md: 12,
  /** Cards and grouped lists. */
  lg: 16,
  /** Dialogs and toasts. */
  xl: 20,
  /** Sheets. */
  xxl: 24,
  pill: 9999,
};

/** Left and right edge of every screen. The card artwork's math assumes 20. */
export const screenPadding = 20;

/** Text sizes. They follow the iOS text styles so screens match the system. */
export const typography = {
  title: { fontSize: 22, fontWeight: "700" as const, letterSpacing: -0.3 },
  headline: { fontSize: 17, fontWeight: "600" as const },
  body: { fontSize: 16, fontWeight: "400" as const },
  subhead: { fontSize: 15, fontWeight: "400" as const },
  footnote: { fontSize: 13, fontWeight: "400" as const },
  caption: { fontSize: 12, fontWeight: "500" as const },
  /** The one big number on a screen. */
  display: {
    fontSize: 38,
    fontWeight: "700" as const,
    letterSpacing: -1.2,
    fontVariant: ["tabular-nums"] as "tabular-nums"[],
  },
};

/** Quiet fill for icon tiles, segmented controls and disabled buttons. */
export function fillColor(isDark: boolean): string {
  return isDark ? "rgba(255,255,255,0.08)" : "rgba(60,72,88,0.08)";
}

export const theme: Theme = {
  ...DarkTheme,
  colors: {
    ...DarkTheme.colors,
    background: palette.background,
    card: palette.darkless,
    text: palette.smoke,
    border: "#3b3b45",
    primary: palette.primary,
    notification: palette.primary,
  },
};

export const lightTheme: Theme = {
  ...DefaultTheme,
  colors: {
    ...DefaultTheme.colors,
    background: "#f3f5f8",
    text: palette.black,
    border: palette.smoke,
    card: "#fff",
    primary: palette.primary,
    notification: palette.primary,
  },
};
