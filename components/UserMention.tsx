import Icon from "@thedev132/hackclub-icons-rn";
import { useTheme } from "expo-router/react-navigation";
import { TextStyle, View } from "react-native";

import UserAvatar from "./UserAvatar";

import { Text } from "@/components/Text";
import User from "@/lib/types/User";
import { palette } from "@/styles/theme";

export default function UserMention({
  user,
  scale = 1,
  fontSize,
  fontWeight,
}: {
  user: User;
  scale?: number;
  fontSize?: number;
  fontWeight?: TextStyle["fontWeight"];
}) {
  const { colors: themeColors } = useTheme();

  const avatarSize = 25 * scale;
  const badgeSize = 40 * scale;

  return (
    <View
      style={{
        flexDirection: "row",
        alignItems: "center",
        flexShrink: 1,
        gap: user.auditor ? 0 : 8,
      }}
    >
      <View style={{ flexDirection: "row", alignItems: "center" }}>
        <UserAvatar user={user} size={avatarSize} />
        {user.auditor && (
          <View style={{ marginLeft: -10 }}>
            <Icon glyph="admin-badge" color={palette.yellow} size={badgeSize} />
          </View>
        )}
      </View>
      <Text
        style={{
          flexShrink: 1,
          color: themeColors.text,
          marginLeft: user.auditor ? -5 : 0,
          ...(fontSize !== undefined && { fontSize }),
          ...(fontWeight !== undefined && { fontWeight }),
        }}
      >
        {user.name}
      </Text>
    </View>
  );
}
