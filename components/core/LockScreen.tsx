import { Ionicons } from "@expo/vector-icons";
import { Image, ImageBackground } from "expo-image";
import { StatusBar } from "expo-status-bar";
import {
  Alert,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  useWindowDimensions,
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

// Above this, the text is too tall to stay below the photo's faded area.
const MAX_FONT_SCALE_OVER_PHOTO = 1.2;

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
 * Shown when the biometric check fails or is canceled. It mirrors the login
 * screen's layout, but shows whose account is open so it doesn't look like
 * you've been signed out.
 */
export default function LockScreen({
  onLayout,
  onUnlock,
  onSignOut,
}: LockScreenProps) {
  const isDark = useIsDark();
  const { fontScale } = useWindowDimensions();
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
    <ImageBackground
      source={
        fontScale > MAX_FONT_SCALE_OVER_PHOTO
          ? undefined
          : isDark
            ? require("../../assets/login-bg.png")
            : require("../../assets/login-bg-light.png")
      }
      style={[
        styles.fill,
        { backgroundColor: isDark ? palette.background : palette.snow },
      ]}
      onLayout={onLayout}
    >
      <StatusBar style={isDark ? "light" : "dark"} />
      <SafeAreaView style={styles.fill}>
        <ScrollView
          contentContainerStyle={styles.content}
          alwaysBounceVertical={false}
        >
          {user ? (
            <UserAvatar user={user} size={72} />
          ) : (
            <Image
              source={
                isDark
                  ? require("../../assets/icon.png")
                  : require("../../assets/icon-light.png")
              }
              style={styles.icon}
            />
          )}

          <View>
            <Text
              style={[styles.title, { color: textColor }]}
              maxFontSizeMultiplier={1.4}
              bold
            >
              Welcome back{firstName ? ",\n" : " to "}
              <Text style={styles.titleAccent} maxFontSizeMultiplier={1.4} bold>
                {firstName ?? "HCB"}.
              </Text>
            </Text>
            <Text
              style={[styles.subtitle, { color: mutedColor }]}
              maxFontSizeMultiplier={2}
            >
              You're still signed in. Unlock to pick up where you left off.
            </Text>
          </View>
        </ScrollView>
        <View style={styles.actions}>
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
            <Text style={styles.unlockText} maxFontSizeMultiplier={1.6}>
              {unlockLabel}
            </Text>
          </Pressable>
          <Pressable
            onPress={confirmSignOut}
            accessibilityRole="button"
            style={({ pressed }) => [styles.signOut, pressed && styles.pressed]}
          >
            <Text
              style={[styles.signOutText, { color: mutedColor }]}
              maxFontSizeMultiplier={1.6}
            >
              Sign out
            </Text>
          </Pressable>
        </View>
      </SafeAreaView>
    </ImageBackground>
  );
}

const styles = StyleSheet.create({
  fill: {
    flex: 1,
  },
  pressed: {
    opacity: 0.6,
  },
  content: {
    flexGrow: 1,
    justifyContent: "flex-end",
    gap: 24,
    paddingHorizontal: 24,
    paddingBottom: 24,
  },
  icon: {
    width: 72,
    height: 72,
    borderRadius: 20,
  },
  title: {
    fontSize: 34,
    letterSpacing: -1,
    marginBottom: 8,
  },
  titleAccent: {
    color: palette.primary,
    fontSize: 34,
  },
  subtitle: {
    fontSize: 20,
    lineHeight: 27,
    letterSpacing: -0.2,
  },
  actions: {
    gap: 4,
    paddingHorizontal: 24,
    paddingBottom: Platform.OS === "android" ? 20 : 8,
  },
  unlock: {
    minHeight: 48,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    paddingHorizontal: 18,
    paddingVertical: 8,
    borderRadius: 6,
    backgroundColor: palette.primary,
  },
  unlockText: {
    flexShrink: 1,
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "600",
  },
  signOut: {
    minHeight: 44,
    alignItems: "center",
    justifyContent: "center",
  },
  signOutText: {
    fontWeight: "600",
  },
});
