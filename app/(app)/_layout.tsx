import { ActionSheetProvider } from "@expo/react-native-action-sheet";
import Intercom from "@intercom/intercom-react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { StripeTerminalProvider } from "@stripe/stripe-terminal-react-native";
import * as Linking from "expo-linking";
import * as LocalAuthentication from "expo-local-authentication";
import * as Notifications from "expo-notifications";
import { usePathname } from "expo-router";
import { ThemeProvider } from "expo-router/react-navigation";
import { NativeTabs } from "expo-router/unstable-native-tabs";
import * as SplashScreen from "expo-splash-screen";
import { StatusBar } from "expo-status-bar";
import * as SystemUI from "expo-system-ui";
import {
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { Appearance, Platform, View } from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { SafeAreaProvider, SafeAreaView } from "react-native-safe-area-context";
import useSWR from "swr";

import { SWRCacheProvider } from "../_layout";

import AppSplash from "@/components/core/AppSplash";
import LockScreen from "@/components/core/LockScreen";
import NotificationTapHandler from "@/components/core/NotificationTapHandler";
import ObserveUserBridge from "@/components/core/ObserveUserBridge";
import SentryUserBridge from "@/components/core/SentryUserBridge";
import UserChangeDetector from "@/components/core/UserChangeDetector";
import AuthContext from "@/lib/auth/auth";
import { tokenResponseToLegacyTokens } from "@/lib/auth/tokenUtils";
import useClient from "@/lib/client";
import { tryIntercom } from "@/lib/intercom";
import log from "@/lib/log";
import { navigateUnguarded } from "@/lib/navigationGuard";
import { useLinkingPref } from "@/lib/providers/LinkingContext";
import { useShareIntentContext } from "@/lib/providers/ShareIntentContext";
import { useThemeContext } from "@/lib/providers/ThemeContext";
import { registerPushDevice } from "@/lib/pushDevice";
import { MISSING_RECEIPTS_KEY } from "@/lib/receipts";
import { encodeJsonParam, isShareExtensionUrl } from "@/lib/shareIntent";
import { PaginatedResponse } from "@/lib/types/HcbApiObject";
import Invitation from "@/lib/types/Invitation";
import { useIsDark } from "@/lib/useColorScheme";
import { usePushNotifications } from "@/lib/usePushNotifications";
import {
  resetStripeTerminalInitialization,
  useStripeTerminalInit,
} from "@/lib/useStripeTerminalInit";
import { useUpdateMonitor } from "@/lib/useUpdateMonitor";
import { waitUntilForeground } from "@/lib/waitUntilForeground";
import { lightTheme, theme } from "@/styles/theme";
import { openOnWebsite } from "@/utils/handoff";
import { trackAppOpen } from "@/utils/storeReview";

function StripeTerminalInitializer({ enabled }: { enabled: boolean }) {
  useStripeTerminalInit({
    enabled,
    enableReaderPreConnection: true,
    enableSoftwareUpdates: true,
  });

  return null;
}

SplashScreen.preventAutoHideAsync();

SplashScreen.setOptions({
  duration: 500,
  fade: true,
});

const ROOT_TABS = ["/", "/cards", "/receipts", "/settings"];

// Presented over the tabs from the root layout, so the tab bar is covered.
const ROOT_SHEETS = ["/share-intent", "/receipt-selection"];

function Navigation() {
  const { data: missingReceiptData } =
    useSWR<PaginatedResponse<never>>(MISSING_RECEIPTS_KEY);
  const { data: invitations } = useSWR<Invitation[]>(`user/invitations`);

  const { tokenResponse } = useContext(AuthContext);
  const { pendingFiles, clearPendingFiles } = useShareIntentContext();

  const pathname = usePathname();

  // Leave the tab bar as it was while a sheet covers it. Hiding it under the
  // sheet means showing it again as the sheet closes, which can leave the tab
  // bar missing until the app restarts.
  const isAtRoot = ROOT_TABS.includes(pathname);
  const isUnderSheet = ROOT_SHEETS.includes(pathname);
  const [showTabBar, setShowTabBar] = useState(isAtRoot || isUnderSheet);
  if (!isUnderSheet && showTabBar !== isAtRoot) setShowTabBar(isAtRoot);

  // Files shared while signed out wait here until login has finished and its
  // redirect home has landed; that redirect would replace the sheet otherwise.
  const canShowSharedFiles =
    !!tokenResponse?.accessToken && pathname !== "/login";

  useEffect(() => {
    if (!pendingFiles || !canShowSharedFiles) return;

    navigateUnguarded({
      pathname: "/share-intent",
      params: { files: encodeJsonParam(pendingFiles) },
    });
    clearPendingFiles();
  }, [pendingFiles, canShowSharedFiles, clearPendingFiles]);

  return (
    <NativeTabs
      tintColor="#ec3750"
      indicatorColor="#ec375026"
      rippleColor="#ec375033"
      hidden={!showTabBar}
      labelVisibilityMode="labeled"
    >
      <NativeTabs.Trigger name="(events)">
        <NativeTabs.Trigger.Icon
          src={require("../../assets/tab-icons/home.png")}
          renderingMode="template"
        />
        <NativeTabs.Trigger.Label>Home</NativeTabs.Trigger.Label>
        {!!invitations?.length && (
          <NativeTabs.Trigger.Badge>
            {invitations.length.toString()}
          </NativeTabs.Trigger.Badge>
        )}
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="cards">
        <NativeTabs.Trigger.Icon
          src={require("../../assets/tab-icons/card.png")}
          renderingMode="template"
        />
        <NativeTabs.Trigger.Label>Cards</NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="receipts">
        <NativeTabs.Trigger.Icon
          src={require("../../assets/tab-icons/payment-docs.png")}
          renderingMode="template"
        />
        <NativeTabs.Trigger.Label>Receipts</NativeTabs.Trigger.Label>
        {!!missingReceiptData?.total_count && (
          <NativeTabs.Trigger.Badge>
            {missingReceiptData.total_count.toString()}
          </NativeTabs.Trigger.Badge>
        )}
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="settings">
        <NativeTabs.Trigger.Icon
          src={require("../../assets/tab-icons/settings.png")}
          renderingMode="template"
        />
        <NativeTabs.Trigger.Label>Settings</NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>
    </NativeTabs>
  );
}

export default function Layout() {
  const { scheme } = useContext(SWRCacheProvider)!;
  const { tokenResponse, codeVerifier, setTokenResponse } =
    useContext(AuthContext);

  const tokens = useMemo(
    () => tokenResponseToLegacyTokens(tokenResponse, codeVerifier),
    [tokenResponse, codeVerifier],
  );
  const { theme: themePref } = useThemeContext();
  const { enabled: isUniversalLinkingEnabled } = useLinkingPref();
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isLocked, setIsLocked] = useState(false);
  const [appIsReady, setAppIsReady] = useState(false);
  const isDark = useIsDark();
  const isBiometricAuthInProgress = useRef(false);
  const lastAuthenticatedToken = useRef<string | null>(null);
  const hasPassedBiometrics = useRef(false);
  const hcb = useClient();
  const { register: registerPushNotifications } = usePushNotifications();
  const pushNotificationsRegistered = useRef(false);

  useUpdateMonitor();

  useEffect(() => {
    resetStripeTerminalInitialization();
  }, []);

  useEffect(() => {
    const apiKey = Platform.select({
      ios: process.env.EXPO_PUBLIC_INTERCOM_IOS_API_KEY,
      android: process.env.EXPO_PUBLIC_INTERCOM_ANDROID_API_KEY,
    });
    void tryIntercom("initialize", () =>
      Intercom.initialize(apiKey, process.env.EXPO_PUBLIC_INTERCOM_APP_ID),
    );
  }, []);

  const inFlightTokenRequest = useRef<Promise<string> | null>(null);
  const recentTokenFetches = useRef<number[]>([]);
  const TOKEN_FETCH_WINDOW = 60 * 1000;
  const MAX_TOKEN_FETCHES_PER_WINDOW = 20;

  const fetchTokenProvider = async (): Promise<string> => {
    if (!tokens?.accessToken) {
      return "";
    }

    if (inFlightTokenRequest.current) {
      return await inFlightTokenRequest.current;
    }

    const now = Date.now();
    recentTokenFetches.current = recentTokenFetches.current.filter(
      (at) => now - at < TOKEN_FETCH_WINDOW,
    );

    if (recentTokenFetches.current.length >= MAX_TOKEN_FETCHES_PER_WINDOW) {
      console.error("Stripe Terminal connection token request loop detected", {
        context: { fetches: recentTokenFetches.current.length },
      });
      throw new Error(
        "Too many connection token requests. Please wait a moment and try again.",
      );
    }

    recentTokenFetches.current.push(now);

    const request = (async () => {
      try {
        const token = (await hcb
          .get("stripe_terminal_connection_token")
          .json()) as {
          terminal_connection_token: {
            secret: string;
          };
        };

        return token.terminal_connection_token.secret;
      } catch (error) {
        console.error("Stripe Terminal connection token fetch failed", error);

        if (
          error &&
          typeof error === "object" &&
          "status" in error &&
          error.status === 429
        ) {
          throw new Error(
            "HCB is rate limiting connection token requests. Please wait a moment and try again.",
          );
        }

        throw error;
      } finally {
        inFlightTokenRequest.current = null;
      }
    })();

    inFlightTokenRequest.current = request;
    return await request;
  };

  useEffect(() => {
    const setStatusBar = async () => {
      await SystemUI.setBackgroundColorAsync(isDark ? "#252429" : "#fff");
      // When themePref is "system", defer to the device's actual color scheme
      if (themePref === "system") {
        Appearance.setColorScheme("unspecified");
      } else {
        Appearance.setColorScheme(isDark ? "dark" : "light");
      }
    };
    setStatusBar();
  }, [isDark, themePref]);

  // Failing or canceling the check locks the app; it never ends the session.
  const promptBiometrics = useCallback(async () => {
    if (isBiometricAuthInProgress.current) return;
    isBiometricAuthInProgress.current = true;

    try {
      // The daily update task launches the app in the background, where the
      // prompt can't be shown and fails.
      await waitUntilForeground();

      const result = await LocalAuthentication.authenticateAsync({
        promptMessage: "Authenticate to access HCB",
        cancelLabel: "Cancel",
        fallbackLabel: "Use passcode",
        disableDeviceFallback: false,
      });

      hasPassedBiometrics.current = result.success;
      setIsAuthenticated(result.success);
      setIsLocked(!result.success);
    } catch (error) {
      console.error("Biometric authentication error", error, {
        context: { action: "biometric_auth" },
      });
      hasPassedBiometrics.current = false;
      setIsAuthenticated(false);
      setIsLocked(true);
    } finally {
      setAppIsReady(true);
      isBiometricAuthInProgress.current = false;
    }
  }, []);

  useEffect(() => {
    const checkAuth = async () => {
      if (tokens?.accessToken) {
        if (
          lastAuthenticatedToken.current === tokens.accessToken &&
          hasPassedBiometrics.current
        ) {
          return;
        }

        // On token refresh, update the reference without re-prompting for biometrics
        if (lastAuthenticatedToken.current !== null) {
          lastAuthenticatedToken.current = tokens.accessToken;
          return;
        }

        if (__DEV__) {
          lastAuthenticatedToken.current = tokens.accessToken;
          setIsAuthenticated(true);
          setAppIsReady(true);
          return;
        }
        try {
          const biometricsRequired = await AsyncStorage.getItem(
            "biometrics_required",
          );

          if (biometricsRequired !== "true") {
            lastAuthenticatedToken.current = tokens.accessToken;
            hasPassedBiometrics.current = true;
            setIsAuthenticated(true);
            setAppIsReady(true);
            return;
          }

          const hasHardware = await LocalAuthentication.hasHardwareAsync();
          const isEnrolled = await LocalAuthentication.isEnrolledAsync();

          if (!hasHardware || !isEnrolled) {
            lastAuthenticatedToken.current = tokens.accessToken;
            hasPassedBiometrics.current = true;
            setIsAuthenticated(true);
            setAppIsReady(true);
            return;
          }

          // Set before prompting so later runs of this effect don't prompt again;
          // from here on only the lock screen does.
          lastAuthenticatedToken.current = tokens.accessToken;
          await promptBiometrics();
        } catch (error) {
          console.error("Biometric check failed", error, {
            context: { action: "biometric_auth" },
          });
          lastAuthenticatedToken.current = tokens.accessToken;
          setIsAuthenticated(false);
          setIsLocked(true);
          setAppIsReady(true);
        }
      } else {
        lastAuthenticatedToken.current = null;
        hasPassedBiometrics.current = false;
        setIsLocked(false);
        setIsAuthenticated(true);
        setAppIsReady(true);
      }
    };

    void checkAuth();
  }, [promptBiometrics, tokens]);

  useEffect(() => {
    // The next person to sign in needs this device registered to them
    if (!tokens?.accessToken) pushNotificationsRegistered.current = false;

    if (
      tokens?.accessToken &&
      isAuthenticated &&
      appIsReady &&
      !pushNotificationsRegistered.current
    ) {
      pushNotificationsRegistered.current = true;
      registerPushNotifications()
        .then(async (result) => {
          if (result.nativePushToken) {
            await tryIntercom("sendTokenToIntercom", () =>
              Intercom.sendTokenToIntercom(result.nativePushToken!),
            );
          }
          if (result.expoPushToken) {
            await registerPushDevice(hcb, result.expoPushToken);
          }
        })
        .catch((error) => {
          log.warn("Push notification registration failed", {
            reason: error instanceof Error ? error.message : String(error),
          });
        });
    }
  }, [
    tokens?.accessToken,
    isAuthenticated,
    appIsReady,
    hcb,
    registerPushNotifications,
  ]);

  useEffect(() => {
    if (appIsReady) {
      trackAppOpen();
    }
  }, [appIsReady]);

  useEffect(() => {
    Intercom.setInAppMessageVisibility("GONE");

    const notifSubscription =
      Notifications.addNotificationResponseReceivedListener((response) => {
        const contentData = response.notification.request.content.data as
          | Record<string, unknown>
          | undefined;
        const trigger = response.notification.request.trigger as {
          payload?: Record<string, unknown>;
        } | null;
        const data = contentData || trigger?.payload;
        if (data?.intercom_push_type) {
          Intercom.present();
        }
      });

    return () => {
      notifSubscription.remove();
    };
  }, []);

  const onLayoutRootView = useCallback(() => {
    if (appIsReady) {
      SplashScreen.hide();
    }
  }, [appIsReady]);

  // Redirect blocked paths to the browser and honour the universal linking toggle.
  // Cold-start deep links are handled by Expo Router via app.json linking config.
  useEffect(() => {
    if (isUniversalLinkingEnabled === null) return;

    const blockedPaths = [
      "/branding",
      "/security",
      "/roles",
      "/wrapped",
      "/mobile",
      "/applications",
    ];

    const subscription = Linking.addEventListener("url", ({ url }) => {
      if (!url || isShareExtensionUrl(url)) return;

      try {
        const parsed = new URL(url);
        if (blockedPaths.some((p) => parsed.pathname.startsWith(p))) {
          openOnWebsite(parsed.pathname + parsed.search + parsed.hash);
          return;
        }
      } catch {
        // Ignore URL parse errors
      }

      if (!isUniversalLinkingEnabled) {
        Linking.openURL(url).catch((err) =>
          console.error("Failed to open URL in browser", err, {
            context: { url },
          }),
        );
      }
    });

    return () => subscription.remove();
  }, [isUniversalLinkingEnabled]);

  let navTheme = lightTheme;
  if (themePref === "dark") navTheme = theme;
  else if (themePref === "system")
    navTheme = scheme === "dark" ? theme : lightTheme;

  if (tokens?.accessToken && isLocked) {
    return (
      <LockScreen
        onLayout={onLayoutRootView}
        onUnlock={promptBiometrics}
        onSignOut={() => setTokenResponse(null)}
      />
    );
  }

  if (
    isUniversalLinkingEnabled === null ||
    (tokens?.accessToken && !isAuthenticated) ||
    !appIsReady
  ) {
    return <AppSplash />;
  }

  return (
    <SafeAreaProvider>
      <SafeAreaView edges={[]} style={{ flex: 1 }}>
        <StripeTerminalProvider tokenProvider={fetchTokenProvider}>
          <StripeTerminalInitializer
            enabled={!!tokens?.accessToken && isAuthenticated}
          />
          <View onLayout={onLayoutRootView} style={{ flex: 1 }}>
            <GestureHandlerRootView>
              <StatusBar style={isDark ? "light" : "dark"} />

              <SentryUserBridge />
              <ObserveUserBridge />
              <UserChangeDetector />
              <ActionSheetProvider>
                <ThemeProvider value={navTheme}>
                  <Navigation />
                  <NotificationTapHandler />
                </ThemeProvider>
              </ActionSheetProvider>
            </GestureHandlerRootView>
          </View>
        </StripeTerminalProvider>
      </SafeAreaView>
    </SafeAreaProvider>
  );
}
