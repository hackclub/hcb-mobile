import { Alert, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import Button from "@/components/Button";
import AppSplash from "@/components/core/AppSplash";
import { splashBackgroundColor } from "@/styles/theme";

interface LockScreenProps {
  onLayout?: () => void;
  onUnlock: () => void;
  onSignOut: () => void;
}

export default function LockScreen({
  onLayout,
  onUnlock,
  onSignOut,
}: LockScreenProps) {
  const insets = useSafeAreaInsets();

  const confirmSignOut = () => {
    Alert.alert("Sign out?", "You'll need to log in again to use HCB.", [
      { text: "Cancel", style: "cancel" },
      { text: "Sign out", style: "destructive", onPress: onSignOut },
    ]);
  };

  return (
    <View style={styles.container} onLayout={onLayout}>
      <AppSplash />
      <View style={[styles.actions, { bottom: insets.bottom + 24 }]}>
        <Button
          color={splashBackgroundColor}
          style={styles.unlock}
          onPress={onUnlock}
        >
          Unlock
        </Button>
        <Button variant="ghost" color="white" onPress={confirmSignOut}>
          Sign out
        </Button>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  actions: {
    position: "absolute",
    left: 24,
    right: 24,
    gap: 12,
  },
  unlock: {
    backgroundColor: "white",
    borderColor: "white",
  },
});
