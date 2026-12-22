import Icon from "@thedev132/hackclub-icons-rn";
import * as Clipboard from "expo-clipboard";
import { impactAsync, ImpactFeedbackStyle } from "expo-haptics";
import { useLocalSearchParams } from "expo-router";
import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Linking,
  Pressable,
  ScrollView,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import Button from "@/components/Button";
import LoadFailed from "@/components/LoadFailed";
import { Text } from "@/components/Text";
import EmptyMessage from "@/components/ui/EmptyMessage";
import { OrganizationExpanded } from "@/lib/types/Organization";
import { useIsDark } from "@/lib/useColorScheme";
import { useOfflineSWR } from "@/lib/useOfflineSWR";
import {
  fillColor,
  palette,
  radii,
  readableTextColor,
  screenPadding,
} from "@/styles/theme";

function AccountDetail({
  title,
  value,
}: {
  title: string;
  value: string | undefined;
}) {
  const isDark = useIsDark();
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (copied) {
      const timeout = setTimeout(() => setCopied(false), 2000);
      return () => clearTimeout(timeout);
    }
  }, [copied]);

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${title}, ${value}`}
      accessibilityHint="Copies the number"
      onPress={() => {
        if (value) {
          impactAsync(ImpactFeedbackStyle.Heavy);
          Clipboard.setStringAsync(value);
          setCopied(true);
        }
      }}
      style={({ pressed }) => ({
        flexDirection: "row",
        alignItems: "center",
        gap: 12,
        opacity: pressed ? 0.6 : 1,
      })}
    >
      <View style={{ flex: 1, gap: 2 }}>
        <Text style={{ color: palette.muted }}>{title}</Text>
        <Text
          numberOfLines={1}
          adjustsFontSizeToFit
          style={{ fontFamily: "JetBrainsMono-Regular", fontSize: 26 }}
        >
          {value}
        </Text>
      </View>
      <View
        style={{
          width: 36,
          height: 36,
          borderRadius: radii.xl,
          backgroundColor: fillColor(isDark),
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <Icon
          glyph={copied ? "checkmark" : "copy"}
          size={26}
          color={readableTextColor(
            copied ? palette.green : palette.muted,
            isDark,
          )}
        />
      </View>
    </Pressable>
  );
}

export default function AccountNumberPage() {
  const params = useLocalSearchParams<{ id: string; fallbackData?: string }>();
  const { bottom } = useSafeAreaInsets();

  const {
    data: organization,
    isLoading: organizationLoading,
    mutate: reloadOrganization,
  } = useOfflineSWR<OrganizationExpanded>(`organizations/${params.id}`, {
    fallbackData: params.fallbackData
      ? (JSON.parse(params.fallbackData) as OrganizationExpanded)
      : undefined,
  });

  // The fallback can be a list entry, which never carries account details. Only
  // the full organization, which has `users`, can say whether they exist.
  if (!organization || !("users" in organization)) {
    return (
      <View style={{ flex: 1, justifyContent: "center", alignItems: "center" }}>
        {organizationLoading ? (
          <ActivityIndicator />
        ) : (
          <LoadFailed
            what="your account details"
            onRetry={() => reloadOrganization()}
          />
        )}
      </View>
    );
  }

  // The API leaves these fields out entirely when the user can't see them, and
  // sends null when they haven't been generated.
  const canViewDetails = "account_number" in organization;

  if (
    organization.routing_number == null ||
    organization.account_number == null ||
    organization.swift_bic_code == null
  ) {
    return (
      <View style={{ flex: 1, justifyContent: "center" }}>
        <EmptyMessage
          ionicon="document-text-outline"
          title="Account details not available"
          message={
            canViewDetails
              ? "Your account details haven't been generated yet. Please generate them on the website."
              : "Only managers can see account details, and some organizations don't have them. Ask a manager of this organization if you need them."
          }
        >
          {canViewDetails && (
            <Button
              onPress={() => {
                Linking.openURL(
                  `https://hcb.hackclub.com/${organization.slug}/account-number`,
                );
              }}
            >
              Open on the website
            </Button>
          )}
        </EmptyMessage>
      </View>
    );
  }

  return (
    <ScrollView
      contentContainerStyle={{
        paddingHorizontal: screenPadding,
        paddingTop: 8,
        paddingBottom: bottom + 24,
        gap: 24,
      }}
    >
      <Text style={{ color: palette.muted, lineHeight: 23 }}>
        Connect your HCB account to GoFundMe, Shopify, Venmo, and more. Tap a
        number to copy it.
      </Text>
      <AccountDetail
        title="Account number"
        value={organization.account_number}
      />
      <AccountDetail
        title="Routing number"
        value={organization.routing_number}
      />
      <AccountDetail
        title="SWIFT / BIC code"
        value={organization.swift_bic_code}
      />
    </ScrollView>
  );
}
