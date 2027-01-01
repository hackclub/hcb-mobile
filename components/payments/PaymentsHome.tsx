import { Ionicons } from "@expo/vector-icons";
import { FlashList } from "@shopify/flash-list";
import { format } from "date-fns";
import { router, Stack } from "expo-router";
import { useFocusEffect, useTheme } from "expo-router/react-navigation";
import { useCallback, useRef, useState } from "react";
import { ActivityIndicator, Pressable, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import Badge from "@/components/Badge";
import Button from "@/components/Button";
import LoadFailed from "@/components/LoadFailed";
import { LoadingSkeleton } from "@/components/organizations/LoadingSkeleton";
import { NoticeCallout } from "@/components/organizations/transfer/TransferFormUI";
import { Text } from "@/components/Text";
import { useOrganizationPlan } from "@/lib/organization/useOrganizationPlan";
import usePaginatedList from "@/lib/organization/usePaginatedList";
import { OrgPolicy } from "@/lib/policies/OrgPolicy";
import { OrganizationExpanded } from "@/lib/types/Organization";
import Payment, {
  PaymentStatus,
  paymentStatusBadge,
} from "@/lib/types/Payment";
import User from "@/lib/types/User";
import { useIsDark } from "@/lib/useColorScheme";
import { useHeaderInset } from "@/lib/useHeaderInset";
import { useOffline } from "@/lib/useOffline";
import { useOfflineSWR } from "@/lib/useOfflineSWR";
import { cardBorderColor, palette, radii } from "@/styles/theme";
import { renderMoney } from "@/utils/format";

const FILTERS: { label: string; statuses?: PaymentStatus[] }[] = [
  { label: "All" },
  { label: "Waiting on recipient", statuses: ["pending_legal_entity"] },
  { label: "Under review", statuses: ["under_review"] },
  { label: "Sent", statuses: ["sent", "successful"] },
  { label: "Canceled", statuses: ["canceled", "rejected"] },
];

/** The payments an organization has made, and the ways to send money. */
export default function PaymentsHome({
  organization,
}: {
  organization: OrganizationExpanded;
}) {
  const { colors: themeColors } = useTheme();
  const { bottom } = useSafeAreaInsets();
  const headerInset = useHeaderInset();
  const { isOnline } = useOffline();
  const { data: user } = useOfflineSWR<User>("user");
  const { hasFeature } = useOrganizationPlan(organization.id);
  const canSend = new OrgPolicy(user ?? null, organization).createTransfer();

  const [filter, setFilter] = useState(FILTERS[0]);
  const {
    items: payments,
    totalCount,
    isLoading,
    isLoadingMore,
    error,
    loadMore,
    refresh,
  } = usePaginatedList<Payment>(
    `payments?organization_id=${organization.id}&expand=payee${
      filter.statuses ? `&status=${filter.statuses.join(",")}` : ""
    }`,
  );

  const [refreshing, setRefreshing] = useState(false);
  const onRefresh = async () => {
    if (!isOnline) return;
    setRefreshing(true);
    try {
      await refresh();
    } catch {
      // The list keeps what it had, and the fetcher has reported it.
    } finally {
      setRefreshing(false);
    }
  };

  // Recipients and HCB move payments along while this is in the background.
  const latestRefresh = useRef(refresh);
  latestRefresh.current = refresh;
  const hasFocused = useRef(false);
  useFocusEffect(
    useCallback(() => {
      if (hasFocused.current) void latestRefresh.current().catch(() => {});
      hasFocused.current = true;
    }, []),
  );

  const header = (
    <View style={{ paddingTop: 16, paddingBottom: 20, gap: 16 }}>
      {organization.financially_frozen ? (
        <NoticeCallout
          title="This organization is frozen"
          color={palette.warning}
          icon="snow-outline"
        >
          New payments can&apos;t be sent right now. Contact HCB if you have
          questions.
        </NoticeCallout>
      ) : canSend ? (
        <View style={{ gap: 10 }}>
          <Button
            icon="send"
            iconSize={24}
            onPress={() =>
              router.push({
                pathname: "/(events)/[id]/payments/new",
                params: { id: organization.id },
              })
            }
          >
            Send a payment
          </Button>
          <View style={{ flexDirection: "row", gap: 10 }}>
            <Button
              variant="secondary"
              style={{ flex: 1 }}
              onPress={() =>
                router.push({
                  pathname: "/(events)/[id]/transfers/hcb",
                  params: { id: organization.id },
                })
              }
            >
              HCB transfer
            </Button>
            {hasFeature("card_grants") ? (
              <Button
                variant="secondary"
                style={{ flex: 1 }}
                onPress={() =>
                  router.push({
                    pathname: "/(events)/[id]/card-grants/new",
                    params: { id: organization.id },
                  })
                }
              >
                Card grant
              </Button>
            ) : null}
          </View>
        </View>
      ) : null}

      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
        {FILTERS.map((option) => {
          const active = option === filter;
          return (
            <Pressable
              key={option.label}
              accessibilityRole="button"
              accessibilityState={{ selected: active }}
              onPress={() => setFilter(option)}
              style={({ pressed }) => ({
                paddingHorizontal: 14,
                paddingVertical: 7,
                borderRadius: 9999,
                backgroundColor: active ? palette.primary : themeColors.card,
                opacity: pressed ? 0.7 : 1,
              })}
            >
              <Text
                style={{
                  fontSize: 13,
                  fontWeight: "600",
                  color: active ? "#fff" : themeColors.text,
                }}
              >
                {option.label}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {totalCount ? (
        <Text style={{ color: palette.muted, fontSize: 13 }}>
          {totalCount} {totalCount === 1 ? "payment" : "payments"}
        </Text>
      ) : null}
    </View>
  );

  const empty = isLoading ? (
    <LoadingSkeleton />
  ) : totalCount === undefined ? (
    <LoadFailed what="your payments" onRetry={onRefresh} />
  ) : (
    <Text
      style={{
        color: palette.muted,
        fontSize: 15,
        textAlign: "center",
        paddingTop: 32,
      }}
    >
      {filter.statuses
        ? "No payments match this filter."
        : "Payments you send will show up here. Older transfers are in your transactions."}
    </Text>
  );

  return (
    <>
      <Stack.Screen options={{ title: "Payments" }} />
      <FlashList
        data={payments}
        keyExtractor={(payment) => payment.id}
        renderItem={({ item, index }) => (
          <PaymentRow
            payment={item}
            orgId={organization.id}
            isFirst={index === 0}
            isLast={index === payments.length - 1}
          />
        )}
        // Rounded corners depend on the length, which isn't part of an item.
        extraData={payments.length}
        ListHeaderComponent={header}
        ListEmptyComponent={empty}
        ListFooterComponent={
          isLoadingMore ? (
            <ActivityIndicator style={{ padding: 20 }} />
          ) : error && payments.length > 0 ? (
            <Button
              variant="ghost"
              fontSize={14}
              style={{ marginTop: 12 }}
              onPress={onRefresh}
            >
              Couldn&apos;t refresh payments. Try again
            </Button>
          ) : null
        }
        onEndReached={loadMore}
        onEndReachedThreshold={0.3}
        refreshing={refreshing}
        onRefresh={onRefresh}
        contentInsetAdjustmentBehavior="automatic"
        contentContainerStyle={{
          paddingHorizontal: 20,
          paddingTop: headerInset,
          paddingBottom: bottom + 24,
        }}
      />
    </>
  );
}

function PaymentRow({
  payment,
  orgId,
  isFirst,
  isLast,
}: {
  payment: Payment;
  orgId: string;
  isFirst: boolean;
  isLast: boolean;
}) {
  const { colors: themeColors } = useTheme();
  const isDark = useIsDark();
  const border = cardBorderColor(isDark);
  const badge = paymentStatusBadge(payment);

  return (
    <Pressable
      accessibilityRole="button"
      onPress={() =>
        router.push({
          pathname: "/(events)/[id]/payments/[paymentId]",
          params: { id: orgId, paymentId: payment.id },
        })
      }
      style={({ pressed }) => ({
        backgroundColor: themeColors.card,
        borderColor: border,
        borderLeftWidth: 1,
        borderRightWidth: 1,
        borderTopWidth: 1,
        borderBottomWidth: isLast ? 1 : 0,
        borderTopLeftRadius: isFirst ? radii.lg : 0,
        borderTopRightRadius: isFirst ? radii.lg : 0,
        borderBottomLeftRadius: isLast ? radii.lg : 0,
        borderBottomRightRadius: isLast ? radii.lg : 0,
        flexDirection: "row",
        alignItems: "center",
        gap: 12,
        paddingHorizontal: 16,
        paddingVertical: 14,
        opacity: pressed ? 0.6 : 1,
      })}
    >
      <View style={{ flex: 1, gap: 4 }}>
        <Text numberOfLines={1} style={{ fontSize: 15, fontWeight: "600" }}>
          {payment.payee?.name ?? "Recipient"}
        </Text>
        <Text numberOfLines={1} style={{ color: palette.muted, fontSize: 13 }}>
          {format(new Date(payment.created_at), "MMM d")} · {payment.purpose}
        </Text>
      </View>
      <View style={{ alignItems: "flex-end", gap: 6 }}>
        <Text style={{ fontSize: 15, fontWeight: "700" }}>
          {renderMoney(payment.amount_cents)}
        </Text>
        <Badge color={badge.color} style={{ alignSelf: "flex-end" }}>
          {badge.label}
        </Badge>
      </View>
      <Ionicons name="chevron-forward" size={16} color={palette.muted} />
    </Pressable>
  );
}
