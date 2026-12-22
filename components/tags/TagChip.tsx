import { View } from "react-native";

import { Text } from "@/components/Text";
import { TagColor } from "@/lib/types/Tag";
import { useIsDark } from "@/lib/useColorScheme";
import { palette, radii, readableTextColor } from "@/styles/theme";

export const TAG_COLORS: Record<TagColor, string> = {
  muted: palette.muted,
  red: palette.red,
  orange: palette.orange,
  yellow: palette.yellow,
  green: palette.green,
  cyan: palette.cyan,
  blue: palette.blue,
  purple: palette.purple,
};

export function resolveTagColor(color: string): string {
  return TAG_COLORS[color as TagColor] ?? TAG_COLORS.muted;
}

interface TagChipProps {
  tag: { label: string; color: string; emoji?: string | null };
  small?: boolean;
  active?: boolean;
}

export default function TagChip({
  tag,
  small = false,
  active = false,
}: TagChipProps) {
  const isDark = useIsDark();
  const hex = resolveTagColor(tag.color);
  // White is too faint on the light fills.
  const isLight = ["muted", "orange", "yellow", "green", "cyan"].includes(
    tag.color,
  );
  const bg = active ? hex : hex + "26"; // solid when active, ~15% opacity otherwise
  const border = active ? hex : hex + "4D";
  const textColor = active
    ? isLight
      ? palette.black
      : "#fff"
    : readableTextColor(hex, isDark);
  const dotColor = active ? textColor : hex;

  return (
    <View
      style={{
        flexDirection: "row",
        alignItems: "center",
        gap: 5,
        paddingHorizontal: small ? 7 : 10,
        paddingVertical: small ? 2 : 5,
        borderRadius: radii.pill,
        backgroundColor: bg,
        borderWidth: 1,
        borderColor: border,
        alignSelf: "flex-start",
        maxWidth: "100%",
      }}
    >
      {tag.emoji ? (
        <Text
          style={{ fontSize: small ? 11 : 13, lineHeight: small ? 16 : 18 }}
        >
          {tag.emoji}
        </Text>
      ) : (
        <View
          style={{
            width: small ? 6 : 8,
            height: small ? 6 : 8,
            borderRadius: 4,
            backgroundColor: dotColor,
          }}
        />
      )}
      <Text
        style={{
          color: textColor,
          flexShrink: 1,
          fontSize: small ? 11 : 13,
          fontWeight: "600",
        }}
      >
        {tag.label}
      </Text>
    </View>
  );
}
