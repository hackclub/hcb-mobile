import { useTheme } from "expo-router/react-navigation";
import { ReactNode } from "react";
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  ScrollView,
  View,
} from "react-native";

import { Text } from "@/components/Text";
import { useIsDark } from "@/lib/useColorScheme";
import { cardBorderColor, palette, radii, typography } from "@/styles/theme";

/** A small dialog in the middle of the screen. */
export default function CardDialog({
  visible,
  onClose,
  title,
  message,
  children,
}: {
  visible: boolean;
  onClose: () => void;
  title: string;
  message: string;
  children: ReactNode;
}) {
  const { colors: themeColors } = useTheme();
  const isDark = useIsDark();

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        style={{
          flex: 1,
          backgroundColor: "rgba(0, 0, 0, 0.5)",
          justifyContent: "center",
          alignItems: "center",
          padding: 20,
        }}
      >
        <View
          accessibilityViewIsModal
          style={{
            backgroundColor: themeColors.card,
            borderRadius: radii.xl,
            borderCurve: "continuous",
            borderWidth: 1,
            borderColor: cardBorderColor(isDark),
            overflow: "hidden",
            width: "100%",
            maxWidth: 400,
            maxHeight: "100%",
          }}
        >
          <ScrollView
            style={{ flexGrow: 0, flexShrink: 1 }}
            contentContainerStyle={{ padding: 20, gap: 20 }}
            keyboardShouldPersistTaps="handled"
            bounces={false}
          >
            <View style={{ gap: 6 }}>
              <Text accessibilityRole="header" style={typography.title}>
                {title}
              </Text>
              <Text
                style={{ color: palette.muted, fontSize: 15, lineHeight: 21 }}
              >
                {message}
              </Text>
            </View>
            {children}
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}
