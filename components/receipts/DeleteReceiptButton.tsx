import Icon from "@thedev132/hackclub-icons-rn";
import { ActivityIndicator, Pressable, View } from "react-native";

import { useIsDark } from "@/lib/useColorScheme";

/**
 * Delete button for the top right corner of a receipt thumbnail. Render it next
 * to the thumbnail's touchable, not inside it: screen readers treat a touchable
 * as one element and can't reach buttons nested in it.
 */
export default function DeleteReceiptButton({
  onPress,
  deleting,
  disabled = deleting,
}: {
  onPress: () => void;
  deleting: boolean;
  disabled?: boolean;
}) {
  const isDark = useIsDark();

  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel="Delete receipt"
      accessibilityState={{ disabled, busy: deleting }}
      // The circle is 28pt wide; the rest is invisible, to make it easier to tap.
      style={({ pressed }) => ({
        position: "absolute",
        top: 0,
        right: 0,
        width: 48,
        height: 48,
        padding: 6,
        alignItems: "flex-end",
        opacity: pressed ? 0.6 : 0.8,
      })}
    >
      <View
        style={{
          padding: 4,
          borderRadius: 100,
          backgroundColor: isDark ? "#26181F" : "#ECE0E2",
        }}
      >
        {deleting ? (
          <ActivityIndicator size={20} color="red" />
        ) : (
          <Icon glyph="view-close" size={20} color="red" />
        )}
      </View>
    </Pressable>
  );
}
