import * as Clipboard from "expo-clipboard";
import { impactAsync, ImpactFeedbackStyle } from "expo-haptics";
import { useLocalSearchParams } from "expo-router";
import { useEffect, useState } from "react";
import { ActivityIndicator, Linking, ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import Button from "@/components/Button";
import LoadFailed from "@/components/LoadFailed";
import { Text } from "@/components/Text";
import EmptyMessage from "@/components/ui/EmptyMessage";
import { ListRow, ListSection } from "@/components/ui/List";
import { OrganizationExpanded } from "@/lib/types/Organization";
import { useOfflineSWR } from "@/lib/useOfflineSWR";
import { palette, screenPadding } from "@/styles/theme";

function AccountDetail({
  title,
  value,
}: {
  title: string;
  value: string | undefined;
}) {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (copied) {
      const timeout = setTimeout(() => setCopied(false), 2000);
      return () => clearTimeout(timeout);
    }
  }, [copied]);

  return (
    <ListRow
      title={
        <Text style={{ color: palette.muted, fontSize: 14 }}>{title}</Text>
      }
      subtitle={
        <Text
          selectable
          style={{ fontFamily: "JetBrainsMono-Regular", fontSize: 20 }}
        >
          {value}
        </Text>
      }
      trailing={
        <Button
          size="small"
          variant="secondary"
          hapticFeedback={false}
          accessibilityLabel={copied ? "Copied" : `Copy ${title}`}
          onPress={() => {
            if (value) {
              impactAsync(ImpactFeedbackStyle.Heavy);
              Clipboard.setStringAsync(value);
              setCopied(true);
            }
          }}
        >
          {copied ? "Copied" : "Copy"}
        </Button>
      }
    />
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
      }}
    >
      <ListSection footer="Use these details to receive ACH and wire transfers.">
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
      </ListSection>
    </ScrollView>
  );
}
