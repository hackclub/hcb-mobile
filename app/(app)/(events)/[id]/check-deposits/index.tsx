import { Ionicons } from "@expo/vector-icons";
import { format } from "date-fns";
import { router, useLocalSearchParams, useNavigation } from "expo-router";
import { useTheme } from "expo-router/react-navigation";
import { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  ScrollView,
} from "react-native";

import Badge from "@/components/Badge";
import Button from "@/components/Button";
import LoadFailed from "@/components/LoadFailed";
import { Text } from "@/components/Text";
import EmptyMessage from "@/components/ui/EmptyMessage";
import { ListRow, ListSection } from "@/components/ui/List";
import { useHeaderInset } from "@/lib/useHeaderInset";
import { useOfflineSWR } from "@/lib/useOfflineSWR";
import { palette, screenPadding } from "@/styles/theme";
import { capitalize, renderMoney, statusColor } from "@/utils/format";

interface CheckDepositSummary {
  id: string;
  status: string;
  amount_cents: number;
  created_at: string;
}

export default function CheckDepositsPage() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { colors: themeColors } = useTheme();
  const navigation = useNavigation();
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

  useEffect(() => {
    navigation.setOptions({
      headerRight: () => (
        <Pressable
          onPress={goToNewDeposit}
          style={({ pressed }) => ({ padding: 8, opacity: pressed ? 0.6 : 1 })}
          accessibilityLabel="Deposit a check"
          accessibilityRole="button"
        >
          <Ionicons name="add" size={26} color={themeColors.text} />
        </Pressable>
      ),
    });
  }, [navigation, goToNewDeposit, themeColors.text]);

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
      <ListSection>
        {deposits.map((deposit) => (
          <ListRow
            key={deposit.id}
            title={
              <Text
                style={{
                  color:
                    deposit.status === "deposited"
                      ? themeColors.text
                      : palette.muted,
                  fontSize: 17,
                  fontWeight: "600",
                  fontVariant: ["tabular-nums"],
                }}
              >
                {renderMoney(deposit.amount_cents)}
              </Text>
            }
            subtitle={format(new Date(deposit.created_at), "MMM d, yyyy")}
            trailing={
              <Badge
                color={statusColor(deposit.status)}
                style={{ alignSelf: "center" }}
              >
                {capitalize(deposit.status.replace(/_/g, " "))}
              </Badge>
            }
            onPress={() =>
              router.push({
                pathname: "/(events)/[id]/check-deposits/[depositId]",
                params: { id, depositId: deposit.id },
              })
            }
          />
        ))}
      </ListSection>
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
