import { Image } from "expo-image";
import {
  ImageStyle,
  StyleProp,
  StyleSheet,
  View,
  ViewStyle,
} from "react-native";

import { Text } from "@/components/Text";
import User from "@/lib/types/User";
import { userColor, userInitials } from "@/lib/userUtils";

export default function UserAvatar({
  user,
  size = 25,
  style,
  accessibilityLabel,
}: {
  user: User;
  size?: number;
  accessibilityLabel?: string;
} & { style?: StyleProp<ImageStyle> & StyleProp<ViewStyle> }) {
  if (user.avatar) {
    return (
      <Image
        source={user.avatar}
        placeholder={require("../assets/placeholder.png")}
        cachePolicy="disk"
        style={StyleSheet.compose(
          { width: size, height: size, borderRadius: 400 },
          style,
        )}
        accessible={true}
        accessibilityRole="image"
        accessibilityLabel={
          accessibilityLabel || `${user.name}'s profile picture`
        }
      />
    );
  } else {
    return (
      <View
        style={StyleSheet.compose(
          {
            width: size,
            height: size,
            backgroundColor: userColor(user.id),
            borderRadius: 999,
            alignItems: "center",
            justifyContent: "center",
          },
          style,
        )}
        accessible={true}
        accessibilityRole="image"
        accessibilityLabel={
          accessibilityLabel ||
          `${user.name}'s profile picture with initials ${userInitials(user.name)}`
        }
      >
        <Text
          style={{ color: "white", fontSize: size * 0.5 }}
          maxFontSizeMultiplier={1}
        >
          {userInitials(user.name)}
        </Text>
      </View>
    );
  }
}
