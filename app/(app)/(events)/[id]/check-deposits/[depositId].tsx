import { format } from "date-fns";
import { Image } from "expo-image";
import { useLocalSearchParams, useNavigation } from "expo-router";
import { useTheme } from "expo-router/react-navigation";
import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  ScrollView,
  View,
} from "react-native";
import ImageView from "react-native-image-viewing";

import Badge from "@/components/Badge";
import ErrorHandoff from "@/components/ErrorHandoff";
import LoadFailed from "@/components/LoadFailed";
import { NoticeCallout } from "@/components/organizations/transfer/TransferFormUI";
import { ShareHeaderButton } from "@/components/ShareHeaderButton";
import { Text } from "@/components/Text";
import TransactionDetails from "@/components/transaction/TransactionDetails";
import TransactionTitle, {
  Muted,
} from "@/components/transaction/TransactionTitle";
import Card from "@/components/ui/Card";
import UserMention from "@/components/UserMention";
import Organization from "@/lib/types/Organization";
import User from "@/lib/types/User";
import { useHeaderInset } from "@/lib/useHeaderInset";
import { useOfflineSWR } from "@/lib/useOfflineSWR";
import { palette, screenPadding } from "@/styles/theme";
import {
  capitalize,
  renderShortDate,
  renderMoney,
  statusColor,
} from "@/utils/format";
import { shareUrl } from "@/utils/shareUrl";

interface CheckDepositDetail {
  id: string;
  status: string;
  amount_cents: number;
  created_at: string;
  updated_at: string;
  estimated_arrival_date?: string;
  rejection?: {
    reason: string;
    description?: string;
  };
  front_url?: string;
  back_url?: string;
  submitter: User | null;
}

function CheckPhoto({
  label,
  uri,
  onPress,
}: {
  label: string;
  uri: string;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`View ${label.toLowerCase()} of check`}
      style={({ pressed }) => ({
        flex: 1,
        gap: 6,
        opacity: pressed ? 0.7 : 1,
      })}
    >
      <Card style={{ aspectRatio: 1.6 }}>
        <Image source={{ uri }} style={{ flex: 1 }} contentFit="cover" />
      </Card>
      <Text style={{ color: palette.muted, fontSize: 13, textAlign: "center" }}>
        {label}
      </Text>
    </Pressable>
  );
}

export default function CheckDepositDetailPage() {
  const { id, depositId } = useLocalSearchParams<{
    id: string;
    depositId: string;
  }>();
  const { colors: themeColors } = useTheme();
  const navigation = useNavigation();
  const headerInset = useHeaderInset();

  const {
    data: deposit,
    error: depositError,
    isLoading,
    mutate: mutateDeposit,
  } = useOfflineSWR<CheckDepositDetail>(`check_deposits/${depositId}`);
  const { data: organization } = useOfflineSWR<Organization>(
    `organizations/${id}`,
  );
  const [refreshing, setRefreshing] = useState(false);
  const [viewerIndex, setViewerIndex] = useState<number | null>(null);

  useEffect(() => {
    if (organization && deposit) {
      navigation.setOptions({
        headerRight: () => (
          <ShareHeaderButton
            url={shareUrl.checkDeposit(organization.slug, depositId)}
          />
        ),
      });
    }
  }, [organization, deposit, navigation, depositId]);

  if (depositError && !deposit) {
    return (
      <ErrorHandoff
        message="We couldn't load this check deposit."
        onRetry={() => mutateDeposit()}
        websiteUrl={shareUrl.checkDeposit(organization?.slug ?? id, depositId)}
      />
    );
  }

  if (!deposit) {
    return (
      <View
        style={{
          flex: 1,
          backgroundColor: themeColors.background,
          justifyContent: "center",
        }}
      >
        {isLoading ? (
          <ActivityIndicator />
        ) : (
          <LoadFailed
            what="this check deposit"
            onRetry={() => mutateDeposit()}
          />
        )}
      </View>
    );
  }

  const onRefresh = async () => {
    setRefreshing(true);
    try {
      await mutateDeposit();
    } finally {
      setRefreshing(false);
    }
  };

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: themeColors.background }}
      contentInsetAdjustmentBehavior="automatic"
      contentContainerStyle={{
        paddingHorizontal: screenPadding,
        paddingTop: 24 + headerInset,
        paddingBottom: 40,
      }}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
      }
    >
      <TransactionTitle
        badge={
          <Badge color={statusColor(deposit.status)}>
            {capitalize(deposit.status.replace(/_/g, " "))}
          </Badge>
        }
      >
        {renderMoney(deposit.amount_cents)}
        {"\n"}
        <Muted>check deposit</Muted>
      </TransactionTitle>
      {deposit.rejection && (
        <View style={{ marginBottom: 24 }}>
          <NoticeCallout
            title="This check was rejected"
            color={palette.red}
            icon="alert-circle-outline"
            footer={deposit.rejection.description}
          >
            {capitalize(deposit.rejection.reason.replace(/_/g, " "))}
          </NoticeCallout>
        </View>
      )}
      {(deposit.front_url || deposit.back_url) && (
        <View style={{ flexDirection: "row", gap: 12, marginBottom: 24 }}>
          {deposit.front_url && (
            <CheckPhoto
              label="Front"
              uri={deposit.front_url}
              onPress={() => setViewerIndex(0)}
            />
          )}
          {deposit.back_url && (
            <CheckPhoto
              label="Back"
              uri={deposit.back_url}
              onPress={() => setViewerIndex(deposit.front_url ? 1 : 0)}
            />
          )}
        </View>
      )}
      <TransactionDetails
        details={[
          {
            label: "Submitted",
            value: format(
              new Date(deposit.created_at),
              "MMM d, yyyy 'at' h:mm a",
            ),
          },
          ...(deposit.submitter
            ? [
                {
                  label: "Submitted by",
                  value: <UserMention user={deposit.submitter} fontSize={15} />,
                },
              ]
            : []),
          ...(deposit.estimated_arrival_date && !deposit.rejection
            ? [
                {
                  label: "Estimated arrival",
                  value: renderShortDate(deposit.estimated_arrival_date),
                },
              ]
            : []),
        ]}
      />
      <ImageView
        images={[
          ...(deposit.front_url ? [{ uri: deposit.front_url }] : []),
          ...(deposit.back_url ? [{ uri: deposit.back_url }] : []),
        ]}
        imageIndex={viewerIndex ?? 0}
        visible={viewerIndex !== null}
        onRequestClose={() => setViewerIndex(null)}
        presentationStyle="fullScreen"
      />
    </ScrollView>
  );
}
