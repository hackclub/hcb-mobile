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

/** The edge of cards, tables and bars. Draw it one hairline wide. */
export function cardBorderColor(isDark: boolean): string {
  return isDark ? "rgba(255,255,255,0.25)" : "rgba(0,0,0,0.16)";
}

/** The edge of inputs, which are quieter than cards. */
export function inputBorderColor(isDark: boolean): string {
  return isDark ? "rgba(255,255,255,0.14)" : "rgba(60,72,88,0.2)";
}

/** Lines between rows inside a card or table. */
export function rowBorderColor(isDark: boolean): string {
  return isDark ? "rgba(255,255,255,0.125)" : "rgba(0,0,0,0.0625)";
}

/**
 * Transaction rows are green when money came in and red when it went out. These
 * are HCB's translucent tints flattened onto the screen background, because
 * rows overlap slightly and must be opaque.
 */
export const rowTints = {
  positive: { light: "#e0f5f1", dark: "#1e473f" },
  negative: { light: "#f7e2e6", dark: "#331820" },
};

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
  [palette.muted]: { light: "#586579", dark: "#9aa6b8" },
  [palette.red]: { light: "#891a2a", dark: "#e8808f" },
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

/** Corner sizes, the same as on hcb.hackclub.com. They are small on purpose. */
export const radii = {
  /** Small marks inside a row, such as a file thumbnail. */
  sm: 4,
  /** Buttons, inputs, segmented bars. */
  md: 6,
  /** Cards, tables, dialogs. */
  lg: 8,
  /** Square icon buttons. */
  xl: 12,
  /** Sheets. */
  xxl: 18,
  /** Badges and shortcuts. */
  pill: 9999,
};

/** Left and right edge of every screen. The card artwork's math assumes 20. */
export const screenPadding = 20;

/** Text sizes, from the headings on hcb.hackclub.com. */
export const typography = {
  /** A screen's own heading, or a person's name on their card. */
  title: { fontSize: 24, fontWeight: "600" as const, letterSpacing: -0.48 },
  /** A group of content, such as "Recent transactions". */
  heading: { fontSize: 20, fontWeight: "600" as const, letterSpacing: -0.4 },
  /** Small capitals over a list of settings or fields. */
  eyebrow: {
    fontSize: 12,
    fontWeight: "700" as const,
    letterSpacing: 0.6,
    textTransform: "uppercase" as const,
  },
  /** The one big number on a screen. */
  display: {
    fontSize: 36,
    fontWeight: "700" as const,
    letterSpacing: -0.9,
    fontVariant: ["tabular-nums"] as "tabular-nums"[],
  },
};

/** Quiet fill for icon buttons, badges and disabled controls. */
export function fillColor(isDark: boolean): string {
  return isDark ? "rgba(132,146,166,0.2)" : "rgba(132,146,166,0.125)";
}

/** The selected choice in a bar of them, raised off a slightly darker bar. */
export function selectedChoice(isDark: boolean) {
  return {
    bar: isDark ? "transparent" : "rgba(60,72,88,0.06)",
    shadow: isDark ? undefined : "0 1px 3px rgba(0,0,0,0.2)",
  };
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
    background: palette.snow,
    text: palette.black,
    border: palette.smoke,
    card: "#fff",
    primary: palette.primary,
    notification: palette.primary,
  },
};
