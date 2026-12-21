import { Ionicons } from "@expo/vector-icons";
import { StatusBar } from "expo-status-bar";
import {
  Alert,
  Image,
  Platform,
  Pressable,
  StyleSheet,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import useSWR from "swr";

import FaceIdIcon from "@/components/icons/FaceIdIcon";
import { Text } from "@/components/Text";
import UserAvatar from "@/components/UserAvatar";
import User from "@/lib/types/User";
import { BiometricMethod, useBiometricMethod } from "@/lib/useBiometricMethod";
import { useIsDark } from "@/lib/useColorScheme";
import { nameParts } from "@/lib/userUtils";
import { palette } from "@/styles/theme";
import * as Haptics from "@/utils/haptics";

interface LockScreenProps {
  onLayout?: () => void;
  onUnlock: () => void;
  onSignOut: () => void;
}

function MethodIcon({ kind }: { kind: BiometricMethod["kind"] }) {
  if (kind === "face") return <FaceIdIcon size={22} color="#FFFFFF" />;
  return (
    <Ionicons
      name={kind === "fingerprint" ? "finger-print" : "lock-open-outline"}
      size={21}
      color="#FFFFFF"
    />
  );
}

/**
 * Shown when the biometric check fails or is canceled. It shows whose account
 * is open, so it doesn't look like you've been signed out.
 */
export default function LockScreen({
  onLayout,
  onUnlock,
  onSignOut,
}: LockScreenProps) {
  const isDark = useIsDark();
  const method = useBiometricMethod();
  const { data: user } = useSWR<User>("user");
  const firstName = user?.name ? nameParts(user.name).firstName : null;
  const textColor = isDark ? "#FFFFFF" : "#17171E";
  const mutedColor = isDark ? "#8b95a5" : "#52606d";
  const unlockLabel = method.name ? `Unlock with ${method.name}` : "Unlock";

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
        <View style={styles.header}>
          <Pressable
            onPress={confirmSignOut}
            accessibilityRole="button"
            hitSlop={8}
            style={({ pressed }) => [styles.signOut, pressed && styles.pressed]}
          >
            <Text style={{ color: mutedColor }}>Sign out</Text>
          </Pressable>
        </View>

        <View style={styles.account}>
          {user && firstName ? (
            <>
              <UserAvatar user={user} size={88} />
              <Text style={[styles.greeting, { color: mutedColor }]}>
                Welcome back
              </Text>
              <Text style={[styles.name, { color: textColor }]} bold>
                {firstName}
              </Text>
            </>
          ) : (
            <>
              <Image
                source={
                  isDark
                    ? require("../../assets/icon.png")
                    : require("../../assets/icon-light.png")
                }
                style={styles.icon}
              />
              <Text style={[styles.greeting, { color: mutedColor }]}>
                Welcome back
              </Text>
            </>
          )}
        </View>

        <Pressable
          onPress={() => {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Rigid);
            onUnlock();
          }}
          accessibilityRole="button"
          accessibilityLabel={unlockLabel}
          style={({ pressed }) => [styles.unlock, pressed && styles.pressed]}
        >
          <MethodIcon kind={method.kind} />
          <Text style={styles.unlockText}>{unlockLabel}</Text>
        </Pressable>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  fill: {
    flex: 1,
  },
  pressed: {
    opacity: 0.6,
  },
  header: {
    alignItems: "flex-end",
    paddingHorizontal: 12,
  },
  signOut: {
    minHeight: 44,
    justifyContent: "center",
    paddingHorizontal: 12,
  },
  account: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 32,
    paddingBottom: 44,
  },
  icon: {
    width: 88,
    height: 88,
    borderRadius: 24,
  },
  greeting: {
    fontSize: 17,
    marginTop: 20,
    textAlign: "center",
  },
  name: {
    fontSize: 32,
    letterSpacing: -0.5,
    marginTop: 2,
    textAlign: "center",
  },
  unlock: {
    minHeight: 54,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    marginHorizontal: 20,
    marginBottom: Platform.OS === "android" ? 20 : 8,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 14,
    backgroundColor: palette.primary,
  },
  unlockText: {
    color: "#FFFFFF",
    fontSize: 17,
    fontWeight: "600",
  },
});
