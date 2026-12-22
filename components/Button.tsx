import Icon from "@thedev132/hackclub-icons-rn";
import { useTheme } from "expo-router/react-navigation";
import { PropsWithChildren } from "react";
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
  ViewProps,
} from "react-native";

import { useIsDark } from "@/lib/useColorScheme";
import { fillColor, palette, radii, readableTextColor } from "@/styles/theme";
import * as Haptics from "@/utils/haptics";

export interface ButtonProps {
  onPress?: () => void;
  color?: string;
  iconColor?: string;
  fontSize?: number;
  fontWeight?:
    | "normal"
    | "bold"
    | "100"
    | "200"
    | "300"
    | "400"
    | "500"
    | "600"
    | "700"
    | "800"
    | "900";
  maxFontSizeMultiplier?: number;
  loading?: boolean;
  disabled?: boolean;
  icon?: React.ComponentProps<typeof Icon>["glyph"];
  iconSize?: number;
  iconOffset?: number;
  accessibilityLabel?: string;
  accessibilityHint?: string;
  hapticFeedback?: boolean;
  /** `small` is for a button that sits beside other content. */
  size?: "small";
  iconPosition?: "left" | "right";
  /**
   * `blue` submits or continues, `green` creates or adds, `secondary` is every
   * other choice and `error` is destructive. `primary` is the brand red, kept
   * for signing in and welcome screens.
   */
  variant?:
    | "primary"
    | "secondary"
    | "outline"
    | "ghost"
    | "error"
    | "green"
    | "blue";
}

const styles = StyleSheet.create({
  button: {
    minHeight: 44,
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: "transparent",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  small: {
    minHeight: 36,
    paddingVertical: 4,
    paddingHorizontal: 14,
  },
  buttonText: {
    fontSize: 16,
    textAlign: "center",
    fontWeight: "600",
  },
  buttonTextSmall: { fontSize: 15 },
});

export default function Button(
  props: PropsWithChildren<ViewProps & ButtonProps>,
) {
  const { colors: themeColors } = useTheme();
  const isDark = useIsDark();
  const { variant = "blue", iconPosition = "right", size } = props;
  const small = size === "small";

  // The same pairs as hcb.hackclub.com: a fill, and text of the same hue that
  // reads on it. White on the light fills would be too faint.
  const { fill, text, border } = {
    primary: { fill: palette.primary, text: "#ffffff", border: undefined },
    blue: isDark
      ? { fill: "#123e62", text: "#e0eef9", border: "rgba(255,255,255,0.2)" }
      : { fill: "#74b2e6", text: "#0a2e4c", border: undefined },
    green: { fill: palette.green, text: "#0a3327", border: undefined },
    secondary: {
      fill: themeColors.card,
      text: themeColors.text as string,
      // Stronger than a card's border, so the button still shows on a card.
      border: isDark ? "rgba(255,255,255,0.25)" : "rgba(60,72,88,0.24)",
    },
    outline: {
      fill: "transparent",
      text: palette.primary,
      border: palette.primary,
    },
    ghost: {
      fill: "transparent",
      text: themeColors.text as string,
      border: undefined,
    },
    error: {
      fill: isDark ? "rgba(137,26,42,0.3)" : "rgba(137,26,42,0.125)",
      text: readableTextColor(palette.red, isDark),
      border: undefined,
    },
  }[variant];

  const contentColor = props.disabled
    ? readableTextColor(palette.muted, isDark)
    : (props.color ?? text);

  return (
    <Pressable
      hitSlop={small ? 6 : undefined}
      style={({ pressed }) => [
        styles.button,
        small && styles.small,
        { backgroundColor: fill, borderColor: border ?? "transparent" },
        props.style,
        props.disabled && {
          backgroundColor: fillColor(isDark),
          borderColor: "transparent",
        },
        pressed && !props.loading && { opacity: 0.6 },
      ]}
      onPress={() => {
        if (props.hapticFeedback !== false) {
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Rigid);
        }
        props.onPress && props.onPress();
      }}
      disabled={props.loading || props.disabled}
      accessible={true}
      accessibilityRole="button"
      accessibilityLabel={
        props.accessibilityLabel ||
        (typeof props.children === "string" ? props.children : undefined)
      }
      accessibilityHint={props.accessibilityHint}
      accessibilityState={{
        disabled: props.disabled || props.loading,
        busy: props.loading,
      }}
    >
      {props.icon && iconPosition === "left" && (
        <View
          style={{
            width: 24,
            height: 24,
            alignItems: "center",
            justifyContent: "center",
            paddingBottom: props.iconOffset || 0,
          }}
        >
          <Icon
            size={props.iconSize || 20}
            glyph={props.icon}
            style={{
              color: props.disabled
                ? contentColor
                : (props.iconColor ?? contentColor),
              opacity: props.loading ? 0 : 1,
            }}
          />
        </View>
      )}
      <Text
        style={[
          styles.buttonText,
          small && styles.buttonTextSmall,
          {
            color: contentColor,
            ...(props.fontSize && { fontSize: props.fontSize }),
            ...(props.fontWeight && { fontWeight: props.fontWeight }),
            opacity: props.loading ? 0 : 1,
          },
        ]}
        maxFontSizeMultiplier={props.maxFontSizeMultiplier}
      >
        {props.children}
      </Text>
      {props.icon && iconPosition === "right" && (
        <View
          style={{
            width: 24,
            height: 24,
            alignItems: "center",
            justifyContent: "center",
            paddingBottom: props.iconOffset || 0,
          }}
        >
          <Icon
            size={props.iconSize || 20}
            glyph={props.icon}
            style={{
              color: props.disabled
                ? contentColor
                : (props.iconColor ?? contentColor),
              opacity: props.loading ? 0 : 1,
            }}
          />
        </View>
      )}
      {props.loading && (
        <View
          style={{
            position: "absolute",
            top: 0,
            left: 0,
            bottom: 0,
            right: 0,
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <ActivityIndicator color={contentColor} />
        </View>
      )}
    </Pressable>
  );
}
