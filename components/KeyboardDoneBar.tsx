import { useTheme } from "expo-router/react-navigation";
import {
  InputAccessoryView,
  Keyboard,
  Platform,
  Pressable,
  View,
} from "react-native";

import { Text } from "@/components/Text";
import { palette } from "@/styles/theme";

/**
 * A "Done" bar above the keyboard, for iOS number pads, which have no return
 * key to dismiss them with. Pass the same id to the input's
 * `inputAccessoryViewID`. Android's number pad has its own key.
 */
export default function KeyboardDoneBar({ nativeID }: { nativeID: string }) {
  const { colors: themeColors } = useTheme();

  if (Platform.OS !== "ios") return null;

  return (
    <InputAccessoryView
      nativeID={nativeID}
      backgroundColor={themeColors.card as string}
    >
      <View style={{ flexDirection: "row", justifyContent: "flex-end" }}>
        <Pressable
          onPress={() => Keyboard.dismiss()}
          accessibilityRole="button"
          style={({ pressed }) => ({
            paddingHorizontal: 20,
            paddingVertical: 12,
            opacity: pressed ? 0.6 : 1,
          })}
        >
          <Text
            style={{ color: palette.info, fontSize: 17, fontWeight: "600" }}
          >
            Done
          </Text>
        </Pressable>
      </View>
    </InputAccessoryView>
  );
}
