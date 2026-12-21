import { Ionicons } from "@expo/vector-icons";
import * as Clipboard from "expo-clipboard";
import { impactAsync, ImpactFeedbackStyle } from "expo-haptics";
import { useLocalSearchParams } from "expo-router";
import { useTheme } from "expo-router/react-navigation";
import { useEffect, useState } from "react";
import { ActivityIndicator, Button, Linking, View } from "react-native";

import LoadFailed from "@/components/LoadFailed";
import { Text } from "@/components/Text";
import { OrganizationExpanded } from "@/lib/types/Organization";
import { useOfflineSWR } from "@/lib/useOfflineSWR";
import { palette } from "@/styles/theme";

function AccountDetail({
  title,
  value,
}: {
  title: string;
  value: string | undefined;
}) {
  const { colors: themeColors } = useTheme();
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (copied) {
      const timeout = setTimeout(() => setCopied(false), 2000);
      return () => clearTimeout(timeout);
    }
  }, [copied]);

  return (
    <View>
      <Text style={{ color: palette.muted, fontSize: 14 }}>{title}</Text>
      <View
        style={{ flexDirection: "row", alignItems: "center", marginBottom: 16 }}
      >
        <Text
          style={{
            color: themeColors.text,
            fontFamily: "JetBrainsMono-Regular",
            fontSize: 26,
          }}
        >
          {value}
        </Text>
        <Ionicons.Button
          accessibilityRole="button"
          accessibilityLabel={copied ? "Copied" : `Copy ${title}`}
          name={copied ? "checkmark" : "copy-outline"}
          iconStyle={{ marginRight: 0 }}
          color={copied ? palette.success : palette.primary}
          backgroundColor="transparent"
          underlayColor={themeColors.background}
          onPress={() => {
            if (value) {
              impactAsync(ImpactFeedbackStyle.Heavy);
              Clipboard.setStringAsync(value);
              setCopied(true);
            }
          }}
        />
      </View>
    </View>
  );
}

export default function AccountNumberPage() {
  const params = useLocalSearchParams<{ id: string; fallbackData?: string }>();

  const {
    data: organization,
    isLoading: organizationLoading,
    mutate: reloadOrganization,
  } = useOfflineSWR<OrganizationExpanded>(`organizations/${params.id}`, {
    fallbackData: params.fallbackData
      ? (JSON.parse(params.fallbackData) as OrganizationExpanded)
      : undefined,
  });

  const { colors: themeColors } = useTheme();

  // The fallback can be a list entry, which never carries account details. Only
  // the full organization, which has `users`, can say whether they exist.
  if (!organization || !("users" in organization)) {
    return (
      <View style={{ flex: 1, justifyContent: "center", alignItems: "center" }}>
        {organizationLoading ? (
          <ActivityIndicator size="large" />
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
      <View
        style={{
          padding: 20,
          alignItems: "center",
          justifyContent: "center",
          flex: 1,
        }}
      >
        <View style={{ alignItems: "center", maxWidth: 320 }}>
          <Ionicons
            name="document-text-outline"
            size={64}
            color={palette.muted}
            style={{ marginBottom: 20 }}
          />
          <Text
            style={{
              fontSize: 20,
              fontWeight: "600",
              color: themeColors.text,
              textAlign: "center",
              marginBottom: 10,
            }}
          >
            Account Details Not Available
          </Text>
          <Text
            style={{
              fontSize: 15,
              color: palette.muted,
              textAlign: "center",
              lineHeight: 22,
              marginBottom: 24,
            }}
          >
            {canViewDetails
              ? "Your account details haven't been generated yet. Please generate them on the website."
              : "Only managers can see account details, and some organizations don't have them. Ask a manager of this organization if you need them."}
          </Text>
          {canViewDetails && (
            <Button
              title="Open Web Dashboard"
              color={palette.primary}
              onPress={() => {
                Linking.openURL(
                  `https://hcb.hackclub.com/${organization.slug}/account-number`,
                );
              }}
            />
          )}
        </View>
      </View>
    );
  }

  return (
    <View
      style={{
        paddingHorizontal: 20,
        paddingTop: 16,
        flex: 1,
      }}
    >
      <Text style={{ fontSize: 15, color: palette.muted, marginBottom: 20 }}>
        Use these details to receive ACH and wire transfers.
      </Text>
      <View style={{ flexDirection: "column" }}>
        <AccountDetail
          title="Routing number"
          value={organization.routing_number}
        />
        <AccountDetail
          title="Account number"
          value={organization.account_number}
        />
        <AccountDetail
          title="SWIFT BIC code"
          value={organization.swift_bic_code}
        />
      </View>
    </View>
  );
}
