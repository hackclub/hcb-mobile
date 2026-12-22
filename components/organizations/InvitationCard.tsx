import Ionicons from "@expo/vector-icons/Ionicons";
import { Image } from "expo-image";
import { useTheme } from "expo-router/react-navigation";
import { TouchableHighlight, View } from "react-native";

import { Text } from "@/components/Text";
import Invitation from "@/lib/types/Invitation";
import { useIsDark } from "@/lib/useColorScheme";
import { useLargeText } from "@/lib/useLargeText";
import { cardBorderColor, palette, radii } from "@/styles/theme";
import { orgColor } from "@/utils/org";

export default function InvitationCard({
  invitation,
  onPress,
}: {
  invitation: Invitation;
  onPress?: () => void;
}) {
  const { colors: themeColors } = useTheme();
  const isDark = useIsDark();
  const largeText = useLargeText();
  // `organization` is only embedded when the request expands it, and a
  // response that omitted it used to crash this card on `org.icon`. Render the
  // invitation anyway — it's real and actionable, and the detail screen
  // re-fetches it — just without org-specific branding.
  const org = invitation.organization;
  const orgName = org?.name?.trim() || "An organization";

  return (
    <TouchableHighlight
      accessibilityRole="button"
      onPress={onPress}
      underlayColor={themeColors.background}
      activeOpacity={0.7}
      style={{
        borderRadius: radii.lg,
        overflow: "hidden",
        backgroundColor: themeColors.card,
        borderWidth: 1,
        borderColor: cardBorderColor(isDark),
      }}
    >
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          padding: 16,
          gap: 12,
        }}
      >
        {org?.icon ? (
          <Image
            source={{ uri: org.icon }}
            cachePolicy="memory-disk"
            contentFit="cover"
            style={{ width: 44, height: 44, borderRadius: 11 }}
          />
        ) : (
          <View
            style={{
              width: 44,
              height: 44,
              borderRadius: 11,
              // Falls back to the invitation's own id so the colour stays
              // stable per-invite even with no organization to key off.
              backgroundColor: orgColor(org?.id ?? invitation.id),
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <Text style={{ color: "white", fontSize: 18, fontWeight: "600" }}>
              {orgName.charAt(0).toUpperCase()}
            </Text>
          </View>
        )}
        <View style={{ flex: 1 }}>
          <Text
            numberOfLines={largeText ? undefined : 1}
            style={{
              color: themeColors.text,
              fontSize: 17,
              fontWeight: "600",
            }}
          >
            {orgName}
          </Text>
          <Text
            numberOfLines={largeText ? undefined : 1}
            style={{ color: palette.muted, fontSize: 15, marginTop: 2 }}
          >
            {invitation.sender
              ? `${invitation.sender.name} invited you`
              : "You've been invited"}
          </Text>
        </View>
        <Ionicons name="chevron-forward" size={18} color={palette.muted} />
      </View>
    </TouchableHighlight>
  );
}
