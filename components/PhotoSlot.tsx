import { Ionicons } from "@expo/vector-icons";
import { Image } from "expo-image";
import { Pressable, View } from "react-native";

import { Field } from "@/components/organizations/transfer/TransferFormUI";
import { Text } from "@/components/Text";
import { useIsDark } from "@/lib/useColorScheme";
import { palette, radii, readableTextColor } from "@/styles/theme";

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
  const isDark = useIsDark();
  const color = isDark
    ? palette.smoke
    : readableTextColor(palette.muted, false);

  return (
    <Field label={label} description={hint}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={uri ? `${label}, added` : `Add ${label}`}
        accessibilityHint={uri ? "Changes the photo" : hint}
        onPress={onPress}
        style={({ pressed }) => ({
          minHeight: 120,
          borderRadius: radii.lg,
          backgroundColor: isDark ? palette.slate : palette.smoke,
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
            <View style={{ position: "absolute", bottom: 10, right: 10 }}>
              <PhotoTag>Change</PhotoTag>
            </View>
          </>
        ) : (
          <View
            style={{
              flex: 1,
              margin: 10,
              padding: 8,
              gap: 4,
              alignItems: "center",
              justifyContent: "center",
              borderWidth: 2,
              borderStyle: "dashed",
              borderColor: palette.muted,
              borderRadius: radii.sm,
            }}
          >
            <Ionicons name="camera" size={24} color={color} />
            <Text style={{ color, fontWeight: "500", textAlign: "center" }}>
              Tap to add a photo
            </Text>
          </View>
        )}
      </Pressable>
    </Field>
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
