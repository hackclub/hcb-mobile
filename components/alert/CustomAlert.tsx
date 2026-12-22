import { useTheme } from "expo-router/react-navigation";
import React from "react";
import { Modal, StyleSheet, TouchableOpacity, View } from "react-native";

import { Text } from "@/components/Text";
import { useIsDark } from "@/lib/useColorScheme";
import { palette, radii, readableTextColor } from "@/styles/theme";

interface AlertButton {
  text: string;
  onPress?: () => void;
  style?: "default" | "cancel" | "destructive";
}

interface CustomAlertProps {
  visible: boolean;
  title?: string;
  message?: string;
  buttons?: AlertButton[];
  onDismiss?: () => void;
}

export const CustomAlert: React.FC<CustomAlertProps> = ({
  visible,
  title,
  message,
  buttons = [{ text: "OK" }],
  onDismiss,
}) => {
  const { colors: themeColors } = useTheme();
  const isDark = useIsDark();

  const handleButtonPress = (button: AlertButton) => {
    if (button.onPress) {
      button.onPress();
    }
    onDismiss?.();
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onDismiss}
    >
      <View style={styles.overlay}>
        <View
          accessibilityViewIsModal
          style={[styles.alertContainer, { backgroundColor: themeColors.card }]}
        >
          {title && (
            <Text accessibilityRole="header" style={styles.title}>
              {title}
            </Text>
          )}
          {message && <Text style={styles.message}>{message}</Text>}
          <View style={styles.buttonContainer}>
            {buttons.map((button, index) => (
              <TouchableOpacity
                accessibilityRole="button"
                key={index}
                style={styles.button}
                onPress={() => handleButtonPress(button)}
                activeOpacity={0.6}
              >
                <Text
                  style={[
                    styles.buttonText,
                    {
                      color:
                        button.style === "destructive"
                          ? readableTextColor(palette.red, isDark)
                          : button.style === "cancel"
                            ? palette.muted
                            : palette.blue,
                    },
                  ]}
                >
                  {button.text}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.5)",
    justifyContent: "center",
    alignItems: "center",
    padding: 32,
  },
  alertContainer: {
    width: "100%",
    maxWidth: 340,
    borderRadius: radii.xxl,
    paddingTop: 24,
    paddingHorizontal: 24,
    paddingBottom: 12,
  },
  title: {
    fontSize: 20,
    fontWeight: "600",
    marginBottom: 8,
  },
  message: {
    fontSize: 15,
    lineHeight: 21,
    color: palette.muted,
  },
  // Wraps and stacks when the labels are long or the text is large.
  buttonContainer: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "flex-end",
    marginTop: 16,
    marginHorizontal: -12,
  },
  button: {
    minHeight: 48,
    justifyContent: "center",
    paddingHorizontal: 12,
  },
  buttonText: {
    fontSize: 16,
    fontWeight: "600",
  },
});
