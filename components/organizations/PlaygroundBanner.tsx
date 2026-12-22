import { Ionicons } from "@expo/vector-icons";
import { useTheme } from "expo-router/react-navigation";
import { View } from "react-native";

import { Text } from "@/components/Text";
import { useIsDark } from "@/lib/useColorScheme";
import { palette, radii, readableTextColor } from "@/styles/theme";

export default function PlaygroundBanner() {
  const { colors } = useTheme();
  const isDark = useIsDark();

  return (
    <View
      style={{
        flexDirection: "row",
        gap: 12,
        backgroundColor: `${palette.blue}1f`,
        padding: 16,
        borderRadius: radii.lg,
        borderCurve: "continuous",
      }}
    >
      <Ionicons
        name="flask-outline"
        size={22}
        color={readableTextColor(palette.blue, isDark)}
      />
      <View style={{ flex: 1, gap: 2 }}>
        <Text style={{ color: colors.text, fontWeight: "600" }}>
          Playground mode
        </Text>
        <Text style={{ color: palette.muted, fontSize: 15, lineHeight: 21 }}>
          You can raise and spend money once HCB staff activate this
          organization.
        </Text>
      </View>
    </View>
  );
}
