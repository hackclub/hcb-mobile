import { Image } from "expo-image";
import { router, useLocalSearchParams } from "expo-router";
import { useTheme } from "expo-router/react-navigation";
import { Fragment, useCallback, useState } from "react";
import {
  ActivityIndicator,
  RefreshControl,
  ScrollView,
  StyleSheet,
  View,
} from "react-native";

import Badge from "@/components/Badge";
import Button from "@/components/Button";
import LoadFailed from "@/components/LoadFailed";
import { Text } from "@/components/Text";
import Card from "@/components/ui/Card";
import EmptyMessage from "@/components/ui/EmptyMessage";
import { ListRow, ListSeparator } from "@/components/ui/List";
import SectionTitle from "@/components/ui/SectionTitle";
import { useIsDark } from "@/lib/useColorScheme";
import { useHeaderInset } from "@/lib/useHeaderInset";
import { useOfflineSWR } from "@/lib/useOfflineSWR";
import {
  cardBorderColor,
  fillColor,
  radii,
  screenPadding,
} from "@/styles/theme";
import {
  capitalize,
  renderMoney,
  renderShortDate,
  statusColor,
} from "@/utils/format";

interface CheckDepositSummary {
  id: string;
  status: string;
  amount_cents: number;
  created_at: string;
  /** Left out when the user can't see the photos. */
  front_url?: string;
}

function DepositRow({
  deposit,
  onPress,
}: {
  deposit: CheckDepositSummary;
  onPress: () => void;
}) {
  const isDark = useIsDark();
  const photo = {
    width: 44,
    height: 44,
    borderRadius: radii.sm,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: cardBorderColor(isDark),
    backgroundColor: fillColor(isDark),
  };

  return (
    <ListRow
      leading={
        <Image
          source={deposit.front_url}
          cachePolicy="disk"
          contentFit="cover"
          accessible={false}
          style={photo}
        />
      }
      title={
        <Badge color={statusColor(deposit.status)}>
          {capitalize(deposit.status.replace(/_/g, " "))}
        </Badge>
      }
      subtitle={renderShortDate(deposit.created_at, { local: true })}
      trailing={
        <Text style={{ fontVariant: ["tabular-nums"] }}>
          {renderMoney(deposit.amount_cents)}
        </Text>
      }
      onPress={onPress}
    />
  );
}

export default function CheckDepositsPage() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { colors: themeColors } = useTheme();
  const headerInset = useHeaderInset();
  const [refreshing, setRefreshing] = useState(false);
  const {
    data: deposits,
    isLoading,
    mutate,
  } = useOfflineSWR<CheckDepositSummary[]>(
    `check_deposits?organization_id=${id}`,
  );

  const goToNewDeposit = useCallback(
    () =>
      router.push({
        pathname: "/(events)/[id]/check-deposits/new",
        params: { id },
      }),
    [id],
  );

  const onRefresh = async () => {
    setRefreshing(true);
    try {
      await mutate();
    } finally {
      setRefreshing(false);
    }
  };

  const renderContent = () => {
    if (!deposits) {
      return isLoading ? (
        <ActivityIndicator style={{ paddingTop: 40 }} />
      ) : (
        <LoadFailed what="your check deposits" onRetry={() => mutate()} />
      );
    }
    if (deposits.length === 0) {
      return (
        <EmptyMessage
          icon="checkdeposit"
          title="No check deposits yet"
          message="Take a photo of each side of a check to deposit it. You can follow its progress here."
        >
          <Button onPress={goToNewDeposit}>Deposit a check</Button>
        </EmptyMessage>
      );
    }
    return (
      <View style={{ gap: 24 }}>
        <Button
          icon="checkdeposit"
          iconPosition="left"
          onPress={goToNewDeposit}
        >
          Deposit a check
        </Button>
        <View>
          <SectionTitle>Deposit history</SectionTitle>
          <Card>
            {deposits.map((deposit, index) => (
              <Fragment key={deposit.id}>
                {index > 0 && <ListSeparator inset={0} />}
                <DepositRow
                  deposit={deposit}
                  onPress={() =>
                    router.push({
                      pathname: "/(events)/[id]/check-deposits/[depositId]",
                      params: { id, depositId: deposit.id },
                    })
                  }
                />
              </Fragment>
            ))}
          </Card>
        </View>
      </View>
    );
  };

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: themeColors.background }}
      contentInsetAdjustmentBehavior="automatic"
      contentContainerStyle={{
        paddingHorizontal: screenPadding,
        paddingTop: 16 + headerInset,
        paddingBottom: 40,
      }}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
      }
    >
      {renderContent()}
    </ScrollView>
  );
}
