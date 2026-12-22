import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { useTheme } from "expo-router/react-navigation";
import { Platform, Pressable, View } from "react-native";

import { Text } from "@/components/Text";
import Card from "@/components/ui/Card";
import { useIsDark } from "@/lib/useColorScheme";
import { palette, radii, readableTextColor } from "@/styles/theme";

export default function TapToPayBanner({
  onDismiss,
  orgId,
  orgSlug,
}: {
  onDismiss: () => void;
  orgId: `org_${string}`;
  orgSlug: string;
}) {
  const { colors: themeColors } = useTheme();
  const isDark = useIsDark();

  const handlePress = () => {
    router.push({
      pathname: "/(events)/[id]/donations/new",
      params: { id: orgId, orgSlug },
    });
  };

  return (
    <View>
      <Card>
        <Pressable
          accessibilityRole="button"
          onPress={handlePress}
          style={({ pressed }) => ({
            flexDirection: "row",
            gap: 14,
            padding: 16,
            paddingRight: 48,
            backgroundColor: pressed ? themeColors.background : undefined,
          })}
        >
          <View
            style={{
              width: 44,
              height: 44,
              borderRadius: radii.md,
              borderCurve: "continuous",
              backgroundColor: `${palette.red}1f`,
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            {/* On its side, the Wi-Fi mark is the contactless symbol. */}
            <Ionicons
              name="wifi"
              size={24}
              color={readableTextColor(palette.red, isDark)}
              style={{ transform: [{ rotate: "90deg" }] }}
            />
          </View>
          <View style={{ flex: 1, gap: 3 }}>
            <Text style={{ fontSize: 17, fontWeight: "600" }}>
              Tap to Pay{Platform.OS === "ios" ? " on iPhone" : ""}
            </Text>
            <Text
              style={{ color: palette.muted, fontSize: 15, lineHeight: 21 }}
            >
              Accept contactless donations with just your phone. No extra
              hardware needed.
            </Text>
            <Text
              style={{
                color: palette.blue,
                fontSize: 15,
                fontWeight: "600",
                marginTop: 5,
              }}
            >
              Get started
            </Text>
          </View>
        </Pressable>
      </Card>
      {/* A sibling of the banner's touchable, not a child: screen readers can't
          reach buttons nested in another touchable. */}
      <Pressable
        onPress={onDismiss}
        accessibilityRole="button"
        accessibilityLabel="Dismiss"
        style={({ pressed }) => ({
          position: "absolute",
          top: 2,
          right: 2,
          width: 44,
          height: 44,
          justifyContent: "center",
          alignItems: "center",
          opacity: pressed ? 0.5 : 1,
        })}
      >
        <Ionicons
          name="close"
          size={20}
          color={readableTextColor(palette.muted, isDark)}
        />
      </Pressable>
    </View>
  );
}
