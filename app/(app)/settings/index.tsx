import { Ionicons } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Sentry from "@sentry/react-native";
import { SendFeedbackParams } from "@sentry/react-native";
import { supportsAlternateIcons } from "expo-alternate-app-icons";
import { revokeAsync, type DiscoveryDocument } from "expo-auth-session";
import Constants from "expo-constants";
import * as Device from "expo-device";
import * as LocalAuthentication from "expo-local-authentication";
import { ObserveInteractiveMarker } from "expo-observe";
import { router } from "expo-router";
import { useFocusEffect, useTheme } from "expo-router/react-navigation";
import * as StoreReview from "expo-store-review";
import * as SystemUI from "expo-system-ui";
import { useCallback, useContext, useEffect, useRef, useState } from "react";
import {
  Animated,
  Linking,
  Platform,
  ScrollView,
  Switch,
  useColorScheme as useSystemColorScheme,
  View,
} from "react-native";
import { useSWRConfig } from "swr";

import FeedbackModal from "@/components/FeedbackModal";
import FaceIdIcon from "@/components/icons/FaceIdIcon";
import { Text } from "@/components/Text";
import Card from "@/components/ui/Card";
import { ListRow, ListSection } from "@/components/ui/List";
import SectionTitle from "@/components/ui/SectionTitle";
import SegmentedControl from "@/components/ui/SegmentedControl";
import { showDestructiveAlert } from "@/lib/alertUtils";
import AuthContext from "@/lib/auth/auth";
import { useThemeContext } from "@/lib/providers/ThemeContext";
import { toast } from "@/lib/toast";
import User from "@/lib/types/User";
import { useBiometricMethod } from "@/lib/useBiometricMethod";
import { useIsDark } from "@/lib/useColorScheme";
import { useHeaderInset } from "@/lib/useHeaderInset";
import { useOfflineSWR } from "@/lib/useOfflineSWR";
import { palette, readableTextColor } from "@/styles/theme";
import { contactSupport, SUPPORT_EMAIL } from "@/utils/contactSupport";
import * as Haptics from "@/utils/haptics";

const PRIVACY_URL = "https://hack.club/hcb-privacy-policy";

const THEME_KEY = "app_theme";
const BIOMETRICS_KEY = "biometrics_required";

const discovery: DiscoveryDocument = {
  authorizationEndpoint: `${process.env.EXPO_PUBLIC_API_BASE}/oauth/authorize`,
  tokenEndpoint: `${process.env.EXPO_PUBLIC_API_BASE}/oauth/token`,
  revocationEndpoint: `${process.env.EXPO_PUBLIC_API_BASE}/oauth/revoke`,
};

const themeOptions: {
  key: "light" | "system" | "dark";
  label: string;
  icon: keyof typeof Ionicons.glyphMap;
}[] = [
  {
    key: "light",
    label: "Light",
    icon: "sunny",
  },
  {
    key: "system",
    label: "System",
    icon: "phone-portrait",
  },
  {
    key: "dark",
    label: "Dark",
    icon: "moon",
  },
];

function isTapToPaySupported() {
  if (Constants.platform?.ios && Device.osVersion) {
    return parseInt(Device.osVersion, 10) >= 17;
  }
  return false;
}

export default function SettingsPage() {
  const { tokenResponse, setTokenResponse } = useContext(AuthContext);
  const { mutate } = useSWRConfig();
  const { data: user } = useOfflineSWR<User>("user");
  const { colors } = useTheme();
  const { theme, setTheme } = useThemeContext();
  const animation = useRef(new Animated.Value(0)).current;
  const deviceColorScheme = useSystemColorScheme();
  const isDark = useIsDark();
  const headerInset = useHeaderInset();
  const [biometricsRequired, setBiometricsRequired] = useState(false);
  const [biometricsAvailable, setBiometricsAvailable] = useState(false);
  const biometricMethod = useBiometricMethod();
  const [feedbackModalVisible, setFeedbackModalVisible] = useState(false);
  const [storeReviewAvailable, setStoreReviewAvailable] = useState(false);

  useEffect(() => {
    (async () => {
      const available = await StoreReview.isAvailableAsync();
      setStoreReviewAvailable(available);
    })();
  }, []);

  useEffect(() => {
    (async () => {
      const storedBiometrics = await AsyncStorage.getItem(BIOMETRICS_KEY);
      setBiometricsRequired(storedBiometrics === "true");

      const hasHardware = await LocalAuthentication.hasHardwareAsync();
      const isEnrolled = await LocalAuthentication.isEnrolledAsync();
      setBiometricsAvailable(hasHardware && isEnrolled);
    })();
  }, []);

  useEffect(() => {
    (async () => {
      try {
        const storedTheme = await AsyncStorage.getItem(THEME_KEY);
        if (
          storedTheme === "light" ||
          storedTheme === "dark" ||
          storedTheme === "system"
        ) {
          setTheme(storedTheme);
        }
      } catch (error) {
        console.error("Error loading settings", error, {
          context: { action: "settings_load" },
        });
      }
    })();
  }, [setTheme]);

  useEffect(() => {
    Animated.timing(animation, {
      toValue: 1,
      duration: 600,
      useNativeDriver: true,
    }).start();
  }, [animation]);

  useEffect(() => {
    if (Platform.OS === "android" && theme === "system") {
      (async () => {
        try {
          const shouldBeDark = deviceColorScheme === "dark";
          await SystemUI.setBackgroundColorAsync(
            shouldBeDark ? "#252429" : "white",
          );
        } catch (error) {
          console.error("Error setting system UI background color", error, {
            context: { theme, deviceColorScheme },
          });
        }
      })();
    }
  }, [theme, deviceColorScheme]);

  useFocusEffect(
    useCallback(() => {
      mutate("user");
    }, [mutate]),
  );

  const handleThemeChange = async (value: "light" | "dark" | "system") => {
    setTheme(value);

    if (Platform.OS === "android") {
      try {
        const currentDeviceTheme = deviceColorScheme ?? "light";
        const shouldBeDark =
          value === "dark" ||
          (value === "system" && currentDeviceTheme === "dark");

        await SystemUI.setBackgroundColorAsync(
          shouldBeDark ? "#252429" : "white",
        );
      } catch (error) {
        console.error("Error setting system UI background color", error, {
          context: { theme: value, deviceColorScheme },
        });
      }
    }
  };

  const handleBiometricsToggle = async (value: boolean) => {
    try {
      const hasHardware = await LocalAuthentication.hasHardwareAsync();
      const isEnrolled = await LocalAuthentication.isEnrolledAsync();

      if (!hasHardware || !isEnrolled) {
        return;
      }

      const result = await LocalAuthentication.authenticateAsync({
        promptMessage: "Authenticate to change biometric settings",
        cancelLabel: "Cancel",
        fallbackLabel: "Use passcode",
        disableDeviceFallback: false,
      });

      if (!result.success) {
        return;
      }

      Haptics.toggleAsync(value);
      setBiometricsRequired(value);
      await AsyncStorage.setItem(BIOMETRICS_KEY, value.toString());
    } catch (error) {
      console.error("Error saving biometrics setting", error, {
        context: { action: "biometrics_toggle", value },
      });
    }
  };

  const handleSignOut = async () => {
    try {
      if (user?.id) {
        await AsyncStorage.setItem("last_logged_in_user_id", String(user.id));
      }

      if (tokenResponse?.refreshToken) {
        try {
          await revokeAsync(
            {
              clientId: process.env.EXPO_PUBLIC_CLIENT_ID!,
              token: tokenResponse.refreshToken,
            },
            discovery,
          );
        } catch {
          // Token revocation is non-critical; continue sign-out regardless
        }
      }

      setTokenResponse(null);
    } catch (error) {
      console.error("Error during sign out", error, {
        context: { action: "sign_out" },
      });
      setTokenResponse(null);
    }
  };

  const iconColor = readableTextColor(palette.muted, isDark);
  const showTutorials = isTapToPaySupported();

  return (
    <ScrollView
      contentInsetAdjustmentBehavior="automatic"
      contentContainerStyle={{ paddingBottom: 40, paddingTop: headerInset }}
      style={{ backgroundColor: colors.background }}
    >
      <ObserveInteractiveMarker />
      <View style={{ paddingHorizontal: 20, gap: 28 }}>
        <Card
          style={{
            flexDirection: "row",
            alignItems: "center",
            padding: 16,
            marginTop: 4,
          }}
        >
          <Animated.Image
            source={{ uri: user?.avatar }}
            style={{
              width: 54,
              height: 54,
              borderRadius: 27,
              marginRight: 14,
              opacity: animation,
              transform: [
                {
                  scale: animation.interpolate({
                    inputRange: [0, 1],
                    outputRange: [0.8, 1],
                  }),
                },
              ],
            }}
          />
          <View style={{ flex: 1 }}>
            <Text
              maxFontSizeMultiplier={1.8}
              style={{
                fontWeight: "700",
                fontSize: 20,
                color: colors.text,
                marginBottom: 2,
              }}
            >
              {user?.name || " "}
            </Text>
            <Text style={{ color: palette.muted, fontSize: 15 }}>
              {user?.email || " "}
            </Text>
          </View>
        </Card>

        <View>
          <SectionTitle small>Appearance</SectionTitle>
          <SegmentedControl
            accessibilityLabel="Appearance"
            options={themeOptions}
            value={theme}
            onChange={handleThemeChange}
          />
        </View>

        <ListSection title="App" inset="icon">
          {biometricsAvailable && (
            <ListRow
              leading={
                <View style={{ width: 26, alignItems: "center" }}>
                  {biometricMethod.kind === "face" ? (
                    <FaceIdIcon size={22} color={iconColor} />
                  ) : (
                    <Ionicons name="finger-print" size={22} color={iconColor} />
                  )}
                </View>
              }
              title={`Require ${biometricMethod.name ?? "biometrics"}`}
              subtitle={`Ask for ${biometricMethod.name ?? "biometrics"} when you open the app`}
              trailing={
                <Switch
                  accessibilityLabel={`Require ${biometricMethod.name ?? "biometrics"}`}
                  value={biometricsRequired}
                  onValueChange={handleBiometricsToggle}
                  trackColor={{ true: palette.green }}
                />
              }
            />
          )}
          {supportsAlternateIcons && Platform.OS != "android" && (
            <ListRow
              ionicon="color-palette-outline"
              title="App icon"
              onPress={() => router.push("/settings/app-icon")}
            />
          )}
          <ListRow
            ionicon="link"
            title="Open HCB links in the app"
            onPress={() => router.push("/settings/deep-linking")}
          />
          {showTutorials && (
            <ListRow
              ionicon="book-outline"
              title="Tutorials"
              onPress={() => router.push("/settings/tutorials")}
            />
          )}
        </ListSection>

        <ListSection title="Support" inset="icon">
          <ListRow
            ionicon="chatbox-ellipses-outline"
            title="Contact support"
            subtitle={SUPPORT_EMAIL}
            onPress={contactSupport}
          />
          <ListRow
            ionicon="create-outline"
            title="Send feedback"
            onPress={() => setFeedbackModalVisible(true)}
          />
          {storeReviewAvailable && (
            <ListRow
              ionicon="star-outline"
              title="Rate the app"
              onPress={async () => {
                const storeUrl = StoreReview.storeUrl();
                if (storeUrl) {
                  Linking.openURL(storeUrl);
                } else if (storeReviewAvailable) {
                  try {
                    await StoreReview.requestReview();
                  } catch (error) {
                    console.error("Error requesting store review", error);
                  }
                }
              }}
            />
          )}
        </ListSection>

        <ListSection title="About" inset="icon">
          <ListRow
            ionicon="shield-outline"
            title="Privacy policy"
            onPress={() => Linking.openURL(PRIVACY_URL)}
          />
          <ListRow
            ionicon="information-circle-outline"
            title="About HCB"
            onPress={() => router.push("/settings/about")}
          />
        </ListSection>

        <ListSection inset="icon">
          <ListRow
            ionicon="log-out-outline"
            title="Sign out"
            destructive
            onPress={() =>
              showDestructiveAlert(
                "Sign out?",
                "You'll need to sign in again to use HCB.",
                "Sign out",
                handleSignOut,
              )
            }
          />
        </ListSection>
      </View>

      <FeedbackModal
        visible={feedbackModalVisible}
        onClose={() => setFeedbackModalVisible(false)}
        onSubmit={(feedback) => {
          try {
            Sentry.captureFeedback(
              {
                message: feedback.message,
              } as SendFeedbackParams,
              {
                captureContext: {
                  tags: {
                    category: feedback.category,
                  },
                },
              },
            );
            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
            toast.show({
              type: "success",
              title: "Feedback submitted!",
              message: "Thank you for your feedback!",
            });
          } catch (error) {
            console.error("Failed to submit feedback:", error);
            toast.show({
              type: "error",
              title: "Failed to submit feedback",
              message: "Please try again later.",
            });
          }
        }}
      />
    </ScrollView>
  );
}
