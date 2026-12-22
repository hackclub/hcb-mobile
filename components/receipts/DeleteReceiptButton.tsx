import { Ionicons } from "@expo/vector-icons";
import { ActivityIndicator, Pressable, View } from "react-native";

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
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel="Delete receipt"
      accessibilityState={{ disabled, busy: deleting }}
      // The circle is 24pt wide; the rest is invisible, to make it easier to tap.
      style={({ pressed }) => ({
        position: "absolute",
        top: 0,
        right: 0,
        width: 44,
        height: 44,
        padding: 6,
        alignItems: "flex-end",
        opacity: pressed ? 0.6 : 1,
      })}
    >
      <View
        style={{
          width: 24,
          height: 24,
          borderRadius: 12,
          alignItems: "center",
          justifyContent: "center",
          backgroundColor: "rgba(0,0,0,0.6)",
        }}
      >
        {deleting ? (
          <ActivityIndicator size={16} color="white" />
        ) : (
          <Ionicons name="close" size={16} color="white" />
        )}
      </View>
    </Pressable>
  );
}
