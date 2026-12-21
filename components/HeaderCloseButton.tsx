import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { Pressable } from "react-native";

/** Close button for the header of screens presented as sheets */
export default function HeaderCloseButton() {
  return (
    <Pressable
      onPress={() => router.back()}
      hitSlop={10}
      accessibilityRole="button"
      accessibilityLabel="Close"
    >
      <Ionicons name="close" size={28} color="#8e8e93" />
    </Pressable>
  );
}
