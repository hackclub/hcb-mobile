import { useTheme } from "expo-router/react-navigation";
import { StyleSheet, Text as NativeText, TextProps } from "react-native";

import { palette, readableTextColor } from "@/styles/theme";

export function Text(props: TextProps & { bold?: boolean; italic?: boolean }) {
  const { colors, dark } = useTheme();
  const { bold, italic, style, ...rest } = props;

  // Palette colors such as `palette.muted` are too faint for small text in at
  // least one theme, so they are swapped for a readable shade here rather than
  // at every call site. Brand red is left alone: it is used for the wordmark
  // and links, and is close to the 4.5:1 target already.
  const color = StyleSheet.flatten(style)?.color;
  const readableColor =
    typeof color === "string" && color !== palette.primary
      ? readableTextColor(color, dark)
      : color;

  return (
    <NativeText
      {...rest}
      style={[
        {
          fontSize: 16,
          color: colors.text,
          ...(bold && { fontWeight: "bold" }),
          ...(italic && { fontStyle: "italic" }),
        },
        style,
        readableColor !== color && { color: readableColor },
      ]}
    />
  );
}
