import { useTheme } from "expo-router/react-navigation";
import { ReactNode } from "react";
import { KeyboardAvoidingView, Modal, Platform, View } from "react-native";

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
            padding: 20,
            gap: 20,
            width: "100%",
            maxWidth: 400,
          }}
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
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}
