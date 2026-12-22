import { useLocalSearchParams } from "expo-router";
import { useTheme } from "expo-router/react-navigation";
import { ReactNode } from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import ErrorHandoff from "@/components/ErrorHandoff";
import { OrganizationExpanded } from "@/lib/types/Organization";
import { useHeaderInset } from "@/lib/useHeaderInset";
import { useOffline } from "@/lib/useOffline";
import { useOfflineSWR } from "@/lib/useOfflineSWR";
import { screenPadding } from "@/styles/theme";

/**
 * Loads the organization in the route and renders a money form for it, with a
 * way to retry when the organization can't be loaded.
 */
export default function OrganizationFormPage({
  loading,
  children,
}: {
  /** Keep the spinner up while the page loads something else it needs. */
  loading?: boolean;
  children: (organization: OrganizationExpanded) => ReactNode;
}) {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { colors: themeColors } = useTheme();
  const headerInset = useHeaderInset();
  const { bottom } = useSafeAreaInsets();
  const { isOnline } = useOffline();
  const {
    data: organization,
    error,
    mutate,
  } = useOfflineSWR<OrganizationExpanded>(`organizations/${id}`);

  if (!organization && !isOnline) {
    return (
      <ErrorHandoff
        title="You're offline"
        message="Connect to the internet to load this form."
      />
    );
  }

  if (!organization && error) {
    return (
      <ErrorHandoff
        title="Couldn't load this form"
        message="We couldn't load your organization. Please try again."
        onRetry={() => mutate()}
      />
    );
  }

  if (!organization || loading) {
    return (
      <View
        style={{
          flex: 1,
          backgroundColor: themeColors.background,
          justifyContent: "center",
          alignItems: "center",
        }}
      >
        <ActivityIndicator />
      </View>
    );
  }

  return (
    <KeyboardAvoidingView
      style={{ flex: 1 }}
      behavior={Platform.OS === "ios" ? "padding" : "height"}
    >
      <ScrollView
        contentInsetAdjustmentBehavior="automatic"
        contentContainerStyle={{
          flexGrow: 1,
          paddingHorizontal: screenPadding,
          paddingTop: 16 + headerInset,
          paddingBottom: bottom + 20,
        }}
        keyboardShouldPersistTaps="handled"
      >
        {children(organization)}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
