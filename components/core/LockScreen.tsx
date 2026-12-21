import * as LocalAuthentication from "expo-local-authentication";
import { StatusBar } from "expo-status-bar";
import { useEffect, useState } from "react";
import { Alert, Image, Platform, StyleSheet, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import Button from "@/components/Button";
import { Text } from "@/components/Text";
import { useIsDark } from "@/lib/useColorScheme";
import { palette } from "@/styles/theme";

interface LockScreenProps {
  onLayout?: () => void;
  onUnlock: () => void;
  onSignOut: () => void;
}

function useUnlockLabel() {
  const [label, setLabel] = useState("Unlock");

  useEffect(() => {
    // Android phones can have several sensors and choose one themselves, so
    // naming one here could be wrong.
    if (Platform.OS !== "ios") return;

    LocalAuthentication.supportedAuthenticationTypesAsync()
      .then((types) => {
        const { FACIAL_RECOGNITION, FINGERPRINT } =
          LocalAuthentication.AuthenticationType;
        if (types.includes(FACIAL_RECOGNITION)) {
          setLabel("Unlock with Face ID");
        } else if (types.includes(FINGERPRINT)) {
          setLabel("Unlock with Touch ID");
        }
      })
      .catch(() => {
        // Keep the generic label
      });
  }, []);

  return label;
}

/**
 * Shown when the biometric check fails. Deliberately unlike the login screen,
 * so it doesn't look like you've been signed out.
 */
export default function LockScreen({
  onLayout,
  onUnlock,
  onSignOut,
}: LockScreenProps) {
  const isDark = useIsDark();
  const unlockLabel = useUnlockLabel();
  const mutedColor = isDark ? "#8b95a5" : "#52606d";

  const confirmSignOut = () => {
    Alert.alert("Sign out?", "You'll need to log in again to use HCB.", [
      { text: "Cancel", style: "cancel" },
      { text: "Sign out", style: "destructive", onPress: onSignOut },
    ]);
  };

  return (
    <View
      style={[
        styles.fill,
        { backgroundColor: isDark ? palette.background : palette.snow },
      ]}
      onLayout={onLayout}
    >
      <StatusBar style={isDark ? "light" : "dark"} />
      <SafeAreaView style={styles.fill}>
        <View style={styles.message}>
          <Image
            source={
              isDark
                ? require("../../assets/icon.png")
                : require("../../assets/icon-light.png")
            }
            style={styles.icon}
          />
          <Text
            style={[styles.title, { color: isDark ? "#FFFFFF" : "#17171E" }]}
            bold
          >
            HCB is locked
          </Text>
          <Text style={[styles.subtitle, { color: mutedColor }]}>
            You're still signed in. Unlock to pick up where you left off.
          </Text>
        </View>

        <View style={styles.actions}>
          <Button style={styles.button} onPress={onUnlock}>
            {unlockLabel}
          </Button>
          <Button
            style={styles.button}
            variant="ghost"
            color={mutedColor}
            onPress={confirmSignOut}
          >
            Sign out
          </Button>
        </View>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  fill: {
    flex: 1,
  },
  message: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 40,
  },
  icon: {
    width: 88,
    height: 88,
    borderRadius: 24,
    marginBottom: 24,
  },
  title: {
    fontSize: 28,
    letterSpacing: -0.5,
    marginBottom: 8,
    textAlign: "center",
  },
  subtitle: {
    fontSize: 17,
    lineHeight: 24,
    textAlign: "center",
  },
  actions: {
    gap: 4,
    paddingHorizontal: 24,
    paddingBottom: Platform.OS === "android" ? 20 : 8,
  },
  button: {
    paddingVertical: 14,
    borderRadius: 12,
  },
});
