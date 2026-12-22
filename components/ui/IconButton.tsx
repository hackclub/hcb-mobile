import { Ionicons } from "@expo/vector-icons";
import Icon from "@thedev132/hackclub-icons-rn";
import { ComponentProps, Ref } from "react";
import { ActivityIndicator, Pressable, View } from "react-native";

import { useIsDark } from "@/lib/useColorScheme";
import { fillColor, palette, radii, readableTextColor } from "@/styles/theme";

/** A small square button that is only an icon, such as removing a person. */
export default function IconButton({
  ref,
  icon,
  ionicon,
  tone = "muted",
  opaque,
  onPress,
  loading,
  disabled = loading,
  accessibilityLabel,
  accessibilityHint,
}: {
  ref?: Ref<View>;
  /** An icon from the HCB set. */
  icon?: ComponentProps<typeof Icon>["glyph"];
  /** An icon from Ionicons, where the HCB set has none that fits. */
  ionicon?: ComponentProps<typeof Ionicons>["name"];
  /** `error` takes something away. */
  tone?: "muted" | "error";
  /** For buttons that sit on a photo. */
  opaque?: boolean;
  onPress: () => void;
  loading?: boolean;
  disabled?: boolean;
  accessibilityLabel: string;
  accessibilityHint?: string;
}) {
  const isDark = useIsDark();
  const color = readableTextColor(
    tone === "error" ? palette.red : palette.muted,
    isDark,
  );
  const tint =
    tone === "error"
      ? isDark
        ? "rgba(137,26,42,0.3)"
        : "rgba(137,26,42,0.125)"
      : fillColor(isDark);

  return (
    <Pressable
      ref={ref}
      onPress={onPress}
      disabled={disabled}
      // The square is 36pt; the rest is invisible, to make it easier to tap.
      hitSlop={4}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled, busy: loading }}
      style={({ pressed }) => ({
        width: 36,
        height: 36,
        borderRadius: radii.xl,
        overflow: "hidden",
        backgroundColor: opaque
          ? isDark
            ? palette.darkless
            : "#ffffff"
          : undefined,
        opacity: pressed || (disabled && !loading) ? 0.5 : 1,
      })}
    >
      <View
        style={{
          flex: 1,
          alignItems: "center",
          justifyContent: "center",
          backgroundColor: tint,
        }}
      >
        {loading ? (
          <ActivityIndicator size="small" color={color} />
        ) : icon ? (
          <Icon glyph={icon} size={26} color={color} />
        ) : (
          <Ionicons name={ionicon} size={20} color={color} />
        )}
      </View>
    </Pressable>
  );
}
