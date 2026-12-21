import { Ionicons } from "@expo/vector-icons";
import Intercom from "@intercom/intercom-react-native";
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
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  useColorScheme as useSystemColorScheme,
  View,
} from "react-native";
import { mutate } from "swr";

import Button from "@/components/Button";
import FeedbackModal from "@/components/FeedbackModal";
import FaceIdIcon from "@/components/icons/FaceIdIcon";
import { Text } from "@/components/Text";
import { showDestructiveAlert } from "@/lib/alertUtils";
import AuthContext from "@/lib/auth/auth";
import { tryIntercom } from "@/lib/intercom";
import { useThemeContext } from "@/lib/providers/ThemeContext";
import { toast } from "@/lib/toast";
import User from "@/lib/types/User";
import { useBiometricMethod } from "@/lib/useBiometricMethod";
import { useIsDark } from "@/lib/useColorScheme";
import { useHeaderInset } from "@/lib/useHeaderInset";
import { useOfflineSWR } from "@/lib/useOfflineSWR";
import { cardBorderColor, palette } from "@/styles/theme";
import * as Haptics from "@/utils/haptics";

const PRIVACY_URL = "https://hack.club/hcb-privacy-policy";

const THEME_KEY = "app_theme";
const BIOMETRICS_KEY = "biometrics_required";

const discovery: DiscoveryDocument = {
  authorizationEndpoint: `${process.env.EXPO_PUBLIC_API_BASE}/oauth/authorize`,
  tokenEndpoint: `${process.env.EXPO_PUBLIC_API_BASE}/oauth/token`,
  revocationEndpoint: `${process.env.EXPO_PUBLIC_API_BASE}/oauth/revoke`,
};

const themeOptions = [
  {
    key: "light",
    label: "Light",
    icon: "sunny" as keyof typeof Ionicons.glyphMap,
  },
  {
    key: "system",
    label: "System",
    icon: "phone-portrait" as keyof typeof Ionicons.glyphMap,
  },
  {
    key: "dark",
    label: "Dark",
    icon: "moon" as keyof typeof Ionicons.glyphMap,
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
  const { data: user } = useOfflineSWR<User>("user");
  const { data: intercomToken } = useOfflineSWR<{ token: string }>(
    "user/intercom_token",
  );
  const { colors } = useTheme();
  const { theme, setTheme } = useThemeContext();
  const animation = useRef(new Animated.Value(0)).current;
  const deviceColorScheme = useSystemColorScheme();
  const isDark = useIsDark();
  const headerInset = useHeaderInset();
  const borderColor = cardBorderColor(isDark);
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
    }, []),
  );

  const handleThemeChange = async (value: "light" | "dark" | "system") => {
    Haptics.selectionAsync();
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
      mutate(() => true, undefined, { revalidate: false });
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

  const dividerColor = isDark ? palette.slate : colors.border;
  const showTutorials = isTapToPaySupported();

  return (
    <ScrollView
      contentInsetAdjustmentBehavior="automatic"
      contentContainerStyle={{ paddingBottom: 40, paddingTop: headerInset }}
      style={{ backgroundColor: colors.background }}
    >
      <ObserveInteractiveMarker />
      <View style={{ padding: 20, paddingTop: 0 }}>
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            backgroundColor: colors.card,
            borderRadius: 8,
            padding: 18,
            marginBottom: 12,
            borderWidth: 1,
            borderColor,
          }}
        >
          <Animated.Image
            source={{ uri: user?.avatar }}
            style={{
              width: 54,
              height: 54,
              borderRadius: 27,
              marginRight: 16,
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
          <View>
            <Text
              style={{
                fontWeight: "bold",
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
        </View>

        <Text
          style={{
            fontSize: 13,
            fontWeight: "600",
            color: palette.muted,
            marginBottom: 8,
            marginTop: 16,
            textTransform: "uppercase",
            letterSpacing: 0.5,
          }}
        >
          Theme
        </Text>
        <View
          style={{
            backgroundColor: colors.card,
            borderRadius: 8,
            flexDirection: "row",
            alignItems: "center",
            padding: 18,
            marginBottom: 24,
            borderWidth: 1,
            borderColor,
          }}
        >
          <View
            style={{
              flexDirection: "row",
              backgroundColor: colors.card,
              borderRadius: 8,
              overflow: "hidden",
              flex: 1,
              justifyContent: "space-between",
            }}
          >
            {themeOptions.map((opt, idx) => (
              <Pressable
                accessibilityRole="radio"
                accessibilityState={{ selected: theme === opt.key }}
                key={opt.key}
                style={[
                  {
                    flex: 1,
                    flexDirection: "row",
                    alignItems: "center",
                    justifyContent: "center",
                    paddingVertical: 10,
                    backgroundColor: "transparent",
                  },
                  theme === opt.key && {
                    backgroundColor: colors.primary,
                    borderRadius: 6,
                  },
                  idx === 1 && { marginHorizontal: 2 },
                ]}
                onPress={() =>
                  handleThemeChange(opt.key as "light" | "dark" | "system")
                }
              >
                <Ionicons
                  name={opt.icon}
                  size={18}
                  color={theme === opt.key ? "#fff" : palette.muted}
                  style={{ marginRight: 6 }}
                />
                <Text
                  style={{
                    color: theme === opt.key ? "#fff" : palette.muted,
                    fontWeight: "600",
                    fontSize: 16,
                  }}
                >
                  {opt.label}
                </Text>
              </Pressable>
            ))}
          </View>
        </View>

        <Text
          style={{
            fontSize: 13,
            fontWeight: "600",
            color: palette.muted,
            marginBottom: 8,
            marginTop: 16,
            textTransform: "uppercase",
            letterSpacing: 0.5,
          }}
        >
          App Settings
        </Text>
        <View
          style={{
            backgroundColor: colors.card,
            borderRadius: 8,
            marginBottom: 24,
            borderWidth: 1,
            borderColor,
            overflow: "hidden",
          }}
        >
          {biometricsAvailable && (
            <>
              <View
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  padding: 18,
                  justifyContent: "space-between",
                }}
              >
                <View
                  style={{
                    flexDirection: "row",
                    alignItems: "center",
                    flex: 1,
                  }}
                >
                  {biometricMethod.kind === "face" ? (
                    <View style={{ marginRight: 12 }}>
                      <FaceIdIcon size={22} color={palette.muted} />
                    </View>
                  ) : (
                    <Ionicons
                      name="finger-print"
                      size={22}
                      color={palette.muted}
                      style={{ marginRight: 12 }}
                    />
                  )}
                  <View style={{ flex: 1 }}>
                    <Text style={{ color: colors.text, fontSize: 16 }}>
                      Require {biometricMethod.name ?? "biometrics"}
                    </Text>
                    <Text
                      style={{
                        color: palette.muted,
                        fontSize: 14,
                        marginTop: 2,
                      }}
                    >
                      Ask for {biometricMethod.name ?? "biometrics"} when you
                      open the app
                    </Text>
                  </View>
                </View>
                <Switch
                  style={{ marginRight: 12 }}
                  value={biometricsRequired}
                  onValueChange={handleBiometricsToggle}
                  trackColor={{ false: palette.muted, true: colors.primary }}
                  thumbColor={biometricsRequired ? "#fff" : "#f4f3f4"}
                />
              </View>
              <View
                style={{
                  height: StyleSheet.hairlineWidth,
                  backgroundColor: dividerColor,
                  marginHorizontal: 18,
                }}
              />
            </>
          )}
          {supportsAlternateIcons && Platform.OS != "android" && (
            <>
              <Pressable
                accessibilityRole="button"
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  padding: 18,
                }}
                onPress={() => router.push("/settings/app-icon")}
              >
                <Ionicons
                  name="color-palette-outline"
                  size={22}
                  color={palette.muted}
                  style={{ marginRight: 12 }}
                />
                <Text style={{ color: colors.text, fontSize: 16 }}>
                  Change App Icon
                </Text>
                <Ionicons
                  name="chevron-forward"
                  size={20}
                  color={palette.muted}
                  style={{ marginLeft: "auto" }}
                />
              </Pressable>
              <View
                style={{
                  height: StyleSheet.hairlineWidth,
                  backgroundColor: dividerColor,
                  marginHorizontal: 18,
                }}
              />
            </>
          )}

          <Pressable
            accessibilityRole="button"
            style={{ flexDirection: "row", alignItems: "center", padding: 18 }}
            onPress={() => router.push("/settings/deep-linking")}
          >
            <Ionicons
              name="link"
              size={22}
              color={palette.muted}
              style={{ marginRight: 12 }}
            />
            <Text style={{ color: colors.text, fontSize: 16 }}>
              Deep Linking
            </Text>
            <Ionicons
              name="chevron-forward"
              size={20}
              color={palette.muted}
              style={{ marginLeft: "auto" }}
            />
          </Pressable>

          {showTutorials && (
            <>
              <View
                style={{
                  height: StyleSheet.hairlineWidth,
                  backgroundColor: dividerColor,
                  marginHorizontal: 18,
                }}
              />
              <Pressable
                accessibilityRole="button"
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  padding: 18,
                }}
                onPress={() => router.push("/settings/tutorials")}
              >
                <Ionicons
                  name="book-outline"
                  size={22}
                  color={palette.muted}
                  style={{ marginRight: 12 }}
                />
                <Text style={{ color: colors.text, fontSize: 16 }}>
                  Tutorials
                </Text>
                <Ionicons
                  name="chevron-forward"
                  size={20}
                  color={palette.muted}
                  style={{ marginLeft: "auto" }}
                />
              </Pressable>
            </>
          )}
        </View>

        <Text
          style={{
            fontSize: 13,
            fontWeight: "600",
            color: palette.muted,
            marginBottom: 8,
            marginTop: 16,
            textTransform: "uppercase",
            letterSpacing: 0.5,
          }}
        >
          Support & Feedback
        </Text>
        <View
          style={{
            backgroundColor: colors.card,
            borderRadius: 8,
            paddingVertical: 0,
            paddingHorizontal: 0,
            marginBottom: 24,
            borderWidth: 1,
            borderColor,
            overflow: "hidden",
          }}
        >
          <Pressable
            accessibilityRole="button"
            style={{
              flexDirection: "row",
              alignItems: "center",
              paddingVertical: 18,
              paddingHorizontal: 18,
            }}
            onPress={async () => {
              if (user && intercomToken) {
                const identified = await tryIntercom("login", async () => {
                  await Intercom.logout();
                  await Intercom.setUserJwt(intercomToken.token);
                  await Intercom.loginUserWithUserAttributes({
                    email: user.email,
                  });
                  return true;
                });

                if (!identified) {
                  await tryIntercom("loginUnidentifiedUser", () =>
                    Intercom.loginUnidentifiedUser(),
                  );
                }

                await tryIntercom("present", () => Intercom.present());
              } else {
                toast.show({
                  type: "warning",
                  title: "Unable to open support",
                  message:
                    "User information is not available. Please try again later.",
                });
              }
            }}
          >
            <Ionicons
              name="chatbox-ellipses-outline"
              size={22}
              color={palette.muted}
              style={{ marginRight: 12 }}
            />
            <Text style={{ color: colors.text, fontSize: 16 }}>
              Contact Support
            </Text>
            <Ionicons
              name="chevron-forward"
              size={20}
              color={palette.muted}
              style={{ marginLeft: "auto" }}
            />
          </Pressable>
          <View
            style={{
              height: StyleSheet.hairlineWidth,
              backgroundColor: dividerColor,
              marginHorizontal: 18,
            }}
          />
          <Pressable
            accessibilityRole="button"
            style={{
              flexDirection: "row",
              alignItems: "center",
              paddingVertical: 18,
              paddingHorizontal: 18,
            }}
            onPress={() => setFeedbackModalVisible(true)}
          >
            <Ionicons
              name="create-outline"
              size={22}
              color={palette.muted}
              style={{ marginRight: 12 }}
            />
            <Text style={{ color: colors.text, fontSize: 16 }}>Feedback</Text>
            <Ionicons
              name="chevron-forward"
              size={20}
              color={palette.muted}
              style={{ marginLeft: "auto" }}
            />
          </Pressable>
          {storeReviewAvailable && (
            <>
              <View
                style={{
                  height: StyleSheet.hairlineWidth,
                  backgroundColor: dividerColor,
                  marginHorizontal: 18,
                }}
              />
              <Pressable
                accessibilityRole="button"
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  paddingVertical: 18,
                  paddingHorizontal: 18,
                }}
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
              >
                <Ionicons
                  name="star-outline"
                  size={22}
                  color={palette.muted}
                  style={{ marginRight: 12 }}
                />
                <Text style={{ color: colors.text, fontSize: 16 }}>
                  Rate Us
                </Text>
                <Ionicons
                  name="chevron-forward"
                  size={20}
                  color={palette.muted}
                  style={{ marginLeft: "auto" }}
                />
              </Pressable>
            </>
          )}
        </View>

        <Text
          style={{
            fontSize: 13,
            fontWeight: "600",
            color: palette.muted,
            marginBottom: 8,
            marginTop: 16,
            textTransform: "uppercase",
            letterSpacing: 0.5,
          }}
        >
          Legal & Info
        </Text>
        <View
          style={{
            backgroundColor: colors.card,
            borderRadius: 8,
            paddingVertical: 0,
            paddingHorizontal: 0,
            borderWidth: 1,
            borderColor,
            overflow: "hidden",
            marginBottom: 24,
          }}
        >
          <Pressable
            accessibilityRole="button"
            style={{
              flexDirection: "row",
              alignItems: "center",
              paddingVertical: 18,
              paddingHorizontal: 18,
            }}
            onPress={() => Linking.openURL(PRIVACY_URL)}
          >
            <Ionicons
              name="shield-outline"
              size={22}
              color={palette.muted}
              style={{ marginRight: 12 }}
            />
            <Text style={{ color: colors.text, fontSize: 16 }}>
              Privacy Policy
            </Text>
            <Ionicons
              name="chevron-forward"
              size={20}
              color={palette.muted}
              style={{ marginLeft: "auto" }}
            />
          </Pressable>
          <View
            style={{
              height: StyleSheet.hairlineWidth,
              backgroundColor: dividerColor,
              marginHorizontal: 18,
            }}
          />
          <Pressable
            accessibilityRole="button"
            style={{
              flexDirection: "row",
              alignItems: "center",
              paddingVertical: 18,
              paddingHorizontal: 18,
            }}
            onPress={() => router.push("/settings/about")}
          >
            <Ionicons
              name="information-circle-outline"
              size={22}
              color={palette.muted}
              style={{ marginRight: 12 }}
            />
            <Text style={{ color: colors.text, fontSize: 16 }}>
              Info / About
            </Text>
            <Ionicons
              name="chevron-forward"
              size={20}
              color={palette.muted}
              style={{ marginLeft: "auto" }}
            />
          </Pressable>
        </View>

        <Button
          style={{
            marginTop: 12,
            marginBottom: 32,
            backgroundColor: colors.primary,
            borderRadius: 8,
            paddingVertical: 16,
            alignItems: "center",
          }}
          onPress={() =>
            showDestructiveAlert(
              "Sign out?",
              "You'll need to sign in again to use HCB.",
              "Sign Out",
              handleSignOut,
            )
          }
        >
          Sign Out
        </Button>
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
