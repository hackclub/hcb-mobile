import { Ionicons } from "@expo/vector-icons";
import Icon from "@thedev132/hackclub-icons-rn";
import { useTheme } from "expo-router/react-navigation";
import { Children, Fragment, isValidElement, ReactNode } from "react";
import {
  AccessibilityRole,
  AccessibilityState,
  ActivityIndicator,
  Pressable,
  StyleProp,
  StyleSheet,
  View,
  ViewStyle,
} from "react-native";

import { Text } from "@/components/Text";
import Card from "@/components/ui/Card";
import SectionTitle from "@/components/ui/SectionTitle";
import { useIsDark } from "@/lib/useColorScheme";
import { useLargeText } from "@/lib/useLargeText";
import { palette, readableTextColor, rowBorderColor } from "@/styles/theme";

const ROW_PADDING = 16;
const ICON_WIDTH = 26;
const ICON_GAP = 12;

/** How far a separator is inset so it starts under the row's text. */
export const LIST_INSET = {
  text: ROW_PADDING,
  icon: ROW_PADDING + ICON_WIDTH + ICON_GAP,
  /** For a 40pt avatar or logo in `leading`. */
  avatar: ROW_PADDING + 40 + ICON_GAP,
};

export function ListSeparator({ inset = LIST_INSET.text }: { inset?: number }) {
  const isDark = useIsDark();
  return (
    <View
      style={{
        height: StyleSheet.hairlineWidth,
        marginLeft: inset,
        backgroundColor: rowBorderColor(isDark),
      }}
    />
  );
}

/** A titled card of rows, with a separator between each pair. */
export function ListSection({
  title,
  trailing,
  footer,
  inset = "text",
  children,
  style,
}: {
  title?: string;
  /** Sits beside the title. */
  trailing?: ReactNode;
  /** Small explanation under the card. */
  footer?: string;
  /** What the rows start with, so separators line up with their text. */
  inset?: keyof typeof LIST_INSET;
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
}) {
  const rows = Children.toArray(children);
  if (rows.length === 0) return null;

  return (
    <View style={style}>
      {title && (
        <SectionTitle small trailing={trailing}>
          {title}
        </SectionTitle>
      )}
      <Card>
        {rows.map((row, index) => (
          <Fragment key={isValidElement(row) ? row.key : index}>
            {index > 0 && <ListSeparator inset={LIST_INSET[inset]} />}
            {row}
          </Fragment>
        ))}
      </Card>
      {footer && (
        <Text
          style={{
            color: palette.muted,
            fontSize: 13,
            lineHeight: 18,
            marginTop: 8,
          }}
        >
          {footer}
        </Text>
      )}
    </View>
  );
}

export interface ListRowProps {
  title: ReactNode;
  subtitle?: ReactNode;
  /** Text at the right edge. */
  value?: string;
  /** An icon from the HCB set. */
  icon?: React.ComponentProps<typeof Icon>["glyph"];
  /** An icon from Ionicons, where the HCB set has none that fits. */
  ionicon?: React.ComponentProps<typeof Ionicons>["name"];
  /** Replaces the icon, such as an avatar. */
  leading?: ReactNode;
  /** Replaces the chevron, such as a switch or a badge. */
  trailing?: ReactNode;
  onPress?: () => void;
  destructive?: boolean;
  disabled?: boolean;
  loading?: boolean;
  /** Leave out the chevron when a tap acts in place instead of opening. */
  chevron?: boolean;
  accessibilityLabel?: string;
  accessibilityHint?: string;
  accessibilityRole?: AccessibilityRole;
  accessibilityState?: AccessibilityState;
}

export function ListRow({
  title,
  subtitle,
  value,
  icon,
  ionicon,
  leading,
  trailing,
  onPress,
  destructive,
  disabled,
  loading,
  chevron = !!onPress && !destructive,
  accessibilityRole = "button",
  accessibilityState,
  ...accessibility
}: ListRowProps) {
  const { colors: themeColors } = useTheme();
  const isDark = useIsDark();
  const largeText = useLargeText();
  const tint = destructive ? palette.red : palette.muted;
  const iconColor = readableTextColor(tint, isDark);

  const content = (
    <>
      {leading ??
        ((icon || ionicon) && (
          <View style={{ width: ICON_WIDTH, alignItems: "center" }}>
            {icon ? (
              <Icon glyph={icon} size={26} color={iconColor} />
            ) : (
              <Ionicons name={ionicon} size={22} color={iconColor} />
            )}
          </View>
        ))}
      <View style={{ flex: 1, gap: 2 }}>
        {typeof title === "string" ? (
          <Text
            style={{
              color: destructive
                ? readableTextColor(palette.red, isDark)
                : themeColors.text,
            }}
          >
            {title}
          </Text>
        ) : (
          title
        )}
        {typeof subtitle === "string" ? (
          <Text style={{ color: palette.muted, fontSize: 14, lineHeight: 19 }}>
            {subtitle}
          </Text>
        ) : (
          subtitle
        )}
        {value && largeText && (
          <Text style={{ color: palette.muted }}>{value}</Text>
        )}
      </View>
      {value && !largeText && (
        <Text
          numberOfLines={1}
          style={{ color: palette.muted, flexShrink: 1, maxWidth: "55%" }}
        >
          {value}
        </Text>
      )}
      {loading ? <ActivityIndicator size="small" /> : trailing}
      {chevron && !loading && (
        <Ionicons name="chevron-forward" size={18} color={palette.muted} />
      )}
    </>
  );

  if (!onPress) {
    return (
      <View
        {...accessibility}
        accessible={!!accessibility.accessibilityLabel}
        style={styles.row}
      >
        {content}
      </View>
    );
  }

  return (
    <Pressable
      {...accessibility}
      accessibilityRole={accessibilityRole}
      accessibilityState={{ disabled, busy: loading, ...accessibilityState }}
      onPress={onPress}
      disabled={disabled || loading}
      style={({ pressed }) => [
        styles.row,
        pressed && { backgroundColor: themeColors.background },
        disabled && { opacity: 0.5 },
      ]}
    >
      {content}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    minHeight: 54,
    flexDirection: "row",
    alignItems: "center",
    gap: ICON_GAP,
    paddingHorizontal: ROW_PADDING,
    paddingVertical: 12,
  },
});
