import { Ionicons } from "@expo/vector-icons";
import { useTheme } from "expo-router/react-navigation";
import { View } from "react-native";

import Button from "@/components/Button";
import { Text } from "@/components/Text";
import { useOffline } from "@/lib/useOffline";
import { palette } from "@/styles/theme";

interface LoadFailedProps {
  /** What is missing, as it reads after "load", e.g. "your receipts". */
  what: string;
  onRetry: () => void;
}

/**
 * Shown in place of a screen's empty state when its data never arrived.
 *
 * `useOfflineSWR` skips the request while offline, so `data` is undefined with
 * no error and `isLoading` false. A screen that only checks for "no items" then
 * claims there is nothing to show when it simply doesn't know.
 */
export default function LoadFailed({ what, onRetry }: LoadFailedProps) {
  const { colors: themeColors } = useTheme();
  const { isOnline } = useOffline();

  return (
    <View style={{ alignItems: "center", padding: 24 }}>
      <Ionicons
        name={isOnline ? "alert-circle-outline" : "cloud-offline-outline"}
        size={56}
        color={palette.muted}
        style={{ marginBottom: 12 }}
      />
      <Text
        style={{
          color: themeColors.text,
          fontSize: 18,
          fontWeight: "600",
          textAlign: "center",
          marginBottom: 8,
        }}
      >
        {isOnline ? `Couldn't load ${what}` : "You're offline"}
      </Text>
      <Text
        style={{
          color: palette.muted,
          fontSize: 15,
          lineHeight: 22,
          textAlign: "center",
        }}
      >
        {isOnline
          ? "Something went wrong. Please try again."
          : `Connect to the internet to load ${what}.`}
      </Text>
      {/* Offline there is nothing to retry; the request goes out by itself on
          reconnect. */}
      {isOnline && (
        <Button style={{ marginTop: 20 }} onPress={onRetry}>
          Try Again
        </Button>
      )}
    </View>
  );
}
