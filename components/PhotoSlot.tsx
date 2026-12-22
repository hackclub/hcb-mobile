import { Ionicons } from "@expo/vector-icons";
import { Image } from "expo-image";
import { useTheme } from "expo-router/react-navigation";
import { Pressable, View } from "react-native";

import { Text } from "@/components/Text";
import { useIsDark } from "@/lib/useColorScheme";
import { fillColor, palette, radii, readableTextColor } from "@/styles/theme";

/** A place for one photo: what to add while it is empty, then the photo. */
export default function PhotoSlot({
  label,
  hint,
  uri,
  onPress,
}: {
  /** What the photo is of, such as "Front of check". */
  label: string;
  hint?: string;
  uri?: string;
  onPress: () => void;
}) {
  const { colors: themeColors } = useTheme();
  const isDark = useIsDark();
  const mutedColor = readableTextColor(palette.muted, isDark);

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={uri ? `${label}, added` : `Add ${label}`}
      accessibilityHint={uri ? "Changes the photo" : hint}
      onPress={onPress}
      style={({ pressed }) => ({
        minHeight: 132,
        borderRadius: radii.lg,
        borderCurve: "continuous",
        borderWidth: uri ? 0 : 1.5,
        borderStyle: "dashed",
        borderColor: `${palette.muted}80`,
        backgroundColor: fillColor(isDark),
        overflow: "hidden",
        justifyContent: "center",
        opacity: pressed ? 0.7 : 1,
      })}
    >
      {uri ? (
        <>
          <Image
            source={{ uri }}
            style={{ width: "100%", height: 160 }}
            contentFit="cover"
          />
          <View
            style={{
              position: "absolute",
              bottom: 10,
              left: 10,
              right: 10,
              flexDirection: "row",
              flexWrap: "wrap",
              justifyContent: "space-between",
              gap: 8,
            }}
          >
            <PhotoTag>{label}</PhotoTag>
            <PhotoTag>Change</PhotoTag>
          </View>
        </>
      ) : (
        <View style={{ alignItems: "center", padding: 16, gap: 4 }}>
          <Ionicons
            name="camera-outline"
            size={28}
            color={mutedColor}
            style={{ marginBottom: 2 }}
          />
          <Text style={{ color: themeColors.text, fontWeight: "600" }}>
            {label}
          </Text>
          {hint && (
            <Text
              style={{
                color: palette.muted,
                fontSize: 13,
                textAlign: "center",
              }}
            >
              {hint}
            </Text>
          )}
        </View>
      )}
    </Pressable>
  );
}

function PhotoTag({ children }: { children: string }) {
  return (
    <View
      style={{
        backgroundColor: "rgba(0,0,0,0.6)",
        borderRadius: radii.pill,
        paddingHorizontal: 10,
        paddingVertical: 4,
      }}
    >
      <Text style={{ color: "#fff", fontSize: 13, fontWeight: "600" }}>
        {children}
      </Text>
    </View>
  );
}
