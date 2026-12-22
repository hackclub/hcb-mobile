import AsyncStorage from "@react-native-async-storage/async-storage";
import { ObserveInteractiveMarker } from "expo-observe";
import {
  router,
  useFocusEffect,
  useLocalSearchParams,
  useNavigation,
} from "expo-router";
import { useTheme } from "expo-router/react-navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ActivityIndicator,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  View,
} from "react-native";
import { useSWRConfig } from "swr";

import ErrorHandoff from "@/components/ErrorHandoff";
import AccessDenied from "@/components/organizations/AccessDenied";
import { EmptyState } from "@/components/organizations/EmptyState";
import Header from "@/components/organizations/Header";
import PlaygroundBanner from "@/components/organizations/PlaygroundBanner";
import RecentTransactionsSkeleton from "@/components/organizations/RecentTransactionsSkeleton";
import SectionCard from "@/components/organizations/SectionCard";
import SubOrganizations from "@/components/organizations/SubOrganizations";
import TapToPayBanner from "@/components/organizations/TapToPayBanner";
import TeamAvatars from "@/components/organizations/TeamAvatars";
import TransactionWrapper from "@/components/organizations/TransactionWrapper";
import { ShareHeaderButton } from "@/components/ShareHeaderButton";
import { ListRow, ListSection } from "@/components/ui/List";
import { QuickAction, QuickActions } from "@/components/ui/QuickActions";
import { organizationPlanKey } from "@/lib/organization/useOrganizationPlan";
import { OrgPolicy } from "@/lib/policies";
import { preloadData } from "@/lib/preloadData";
import { PaginatedResponse } from "@/lib/types/HcbApiObject";
import Organization, { OrganizationExpanded } from "@/lib/types/Organization";
import ITransaction from "@/lib/types/Transaction";
import User from "@/lib/types/User";
import { useHeaderInset } from "@/lib/useHeaderInset";
import { useOffline } from "@/lib/useOffline";
import { useOfflineSWR } from "@/lib/useOfflineSWR";
import { useStripeTerminalInit } from "@/lib/useStripeTerminalInit";
import { screenPadding } from "@/styles/theme";
import { addPendingFeeToTransactions } from "@/utils/org";
import { shareUrl } from "@/utils/shareUrl";

export default function Page() {
  const navigation = useNavigation();
  const params = useLocalSearchParams<{ id: string; fallbackData?: string }>();
  const { isOnline } = useOffline();
  const headerInset = useHeaderInset();

  const {
    data: organization,
    error: organizationError,
    mutate: mutateOrganization,
  } = useOfflineSWR<Organization | OrganizationExpanded>(
    `organizations/${params.id}`,
    {
      fallbackData: params.fallbackData
        ? (JSON.parse(params.fallbackData) as
            | Organization
            | OrganizationExpanded)
        : undefined,
      onError: (err) => {
        console.error("Error fetching organization:", err, {
          context: { orgId: params.id, isOnline },
        });
      },
    },
  );

  const { data: user } = useOfflineSWR<User>("user");
  const [showTapToPayBanner, setShowTapToPayBanner] = useState(false);
  const { supportsTapToPay } = useStripeTerminalInit({
    organizationId: organization?.id,
    enabled: !!(organization && !organization.playground_mode),
  });
  const orgPolicy = useMemo(() => {
    if (!organization || !("users" in organization)) return null;
    return new OrgPolicy(user ?? null, organization as OrganizationExpanded);
  }, [organization, user]);
  const playgroundMode = organization?.playground_mode;
  const isAccessDenied = useMemo(
    () => organizationError?.toString().includes("403"),
    [organizationError],
  );
  const isOfflineNoData = !!(organizationError && !isOnline && !organization);

  const {
    data: transactionsPage,
    error: transactionsError,
    isLoading,
  } = useOfflineSWR<PaginatedResponse<ITransaction>>(
    `organizations/${params.id}/transactions?limit=35`,
  );

  useEffect(() => {
    if (isAccessDenied) {
      navigation.setOptions({ title: "No access" });
    } else if (isOfflineNoData) {
      navigation.setOptions({ title: "Offline" });
    } else if (organization) {
      navigation.setOptions({
        title: organization.name || "Organization",
        headerRight: () => (
          <ShareHeaderButton url={shareUrl.org(organization.slug)} />
        ),
      });
    }
  }, [
    organizationError,
    organization,
    navigation,
    isOnline,
    isAccessDenied,
    isOfflineNoData,
  ]);

  useEffect(() => {
    const checkTapToPayBanner = async () => {
      try {
        const hasSeenBanner = await AsyncStorage.getItem(
          "hasSeenTapToPayBanner",
        );
        if (
          !hasSeenBanner &&
          orgPolicy?.donationPage() &&
          orgPolicy?.show() &&
          supportsTapToPay &&
          Platform.OS === "ios"
        ) {
          setShowTapToPayBanner(true);
        } else {
          setShowTapToPayBanner(false);
        }
      } catch (error) {
        console.error("Error checking tap to pay banner status", error, {
          context: { action: "check_ttp_banner" },
        });
        setShowTapToPayBanner(false);
      }
    };
    checkTapToPayBanner();
  }, [supportsTapToPay, orgPolicy, organization, user]);

  const handleDismissTapToPayBanner = async () => {
    try {
      await AsyncStorage.setItem("hasSeenTapToPayBanner", "true");
      setShowTapToPayBanner(false);
    } catch (error) {
      console.error("Error saving tap to pay banner dismiss status", error, {
        context: { action: "dismiss_ttp_banner" },
      });
      setShowTapToPayBanner(false);
    }
  };

  useEffect(() => {
    if (organizationError?.toString().includes("401")) {
      mutateOrganization();
    }
  }, [organizationError, mutateOrganization]);

  const { colors: themeColors } = useTheme();
  const { mutate, fetcher } = useSWRConfig();
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    if (!params.id || !fetcher) return;
    preloadData(organizationPlanKey(params.id), fetcher);
  }, [params.id, fetcher]);

  const onRefresh = useCallback(async () => {
    if (refreshing) return;

    setRefreshing(true);
    try {
      await mutate(
        (k) =>
          typeof k === "string" && k.startsWith(`organizations/${params.id}`),
      );
    } finally {
      setRefreshing(false);
    }
  }, [refreshing, mutate, params.id]);

  // This screen stays mounted under the ones it opens, so after a transfer, a
  // rename or any other change it still has the old balance and transactions.
  const hasFocusedRef = useRef(false);
  useFocusEffect(
    useCallback(() => {
      if (!hasFocusedRef.current) {
        hasFocusedRef.current = true;
        return;
      }
      mutate(
        (k) =>
          typeof k === "string" && k.startsWith(`organizations/${params.id}`),
      );
    }, [mutate, params.id]),
  );

  const recentTransactions = useMemo(
    () =>
      addPendingFeeToTransactions(
        transactionsPage?.data ?? [],
        organization,
      ).slice(0, 6),
    [transactionsPage, organization],
  );

  const teamUsers = useMemo(() => {
    if (organization && "users" in organization) {
      return organization.users;
    }
    return [];
  }, [organization]);

  const navTo = (path: string, extraParams?: Record<string, string>) => {
    router.push({
      pathname: path,
      params: { id: params.id, ...extraParams },
    });
  };

  if (isAccessDenied) {
    return <AccessDenied orgId={params.id} onGoBack={() => router.back()} />;
  }

  if (organizationError && !organization && !isOfflineNoData) {
    return (
      <ErrorHandoff
        message="We couldn't load this organization."
        onRetry={() => mutateOrganization()}
        websiteUrl={shareUrl.org(params.id)}
      />
    );
  }

  if (!organization) {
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
    <ScrollView
      style={{ flex: 1, backgroundColor: themeColors.background }}
      contentInsetAdjustmentBehavior="automatic"
      showsVerticalScrollIndicator={false}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
      }
    >
      <ObserveInteractiveMarker params={{ offline: !isOnline }} />
      <View
        style={{
          paddingHorizontal: 20,
          paddingTop: 16 + headerInset,
          gap: 16,
        }}
      >
        {showTapToPayBanner && (
          <TapToPayBanner
            onDismiss={handleDismissTapToPayBanner}
            orgId={params.id as `org_${string}`}
            orgSlug={organization.slug}
          />
        )}
        {playgroundMode && <PlaygroundBanner />}
        <Header organization={organization} />
      </View>

      <View
        style={{
          paddingHorizontal: screenPadding,
          paddingTop: 12,
          gap: 28,
          paddingBottom: 40,
        }}
      >
        <QuickActions>
          <QuickAction
            icon="payment-transfer"
            label="Transfer money"
            onPress={() => navTo("/(events)/[id]/transfers")}
          />
          <QuickAction
            icon="checkdeposit"
            label="Deposit a check"
            onPress={() => navTo("/(events)/[id]/check-deposits/new")}
          />
          <QuickAction
            icon="channel"
            label="Account numbers"
            onPress={() => navTo("/(events)/[id]/account-numbers")}
          />
          {supportsTapToPay &&
            orgPolicy?.donationPage() &&
            orgPolicy?.show() && (
              <QuickAction
                icon="support"
                label="Collect donation"
                onPress={() =>
                  navTo("/(events)/[id]/donations/new", {
                    orgSlug: organization.slug,
                  })
                }
              />
            )}
        </QuickActions>

        {isLoading || (transactionsError && !transactionsPage) ? (
          <RecentTransactionsSkeleton />
        ) : recentTransactions.length > 0 ? (
          <SectionCard
            title="Recent transactions"
            onSeeAll={() =>
              router.push({
                pathname: "/(events)/[id]/transactions",
                params: { id: params.id, fallbackData: params.fallbackData },
              })
            }
          >
            <View>
              {recentTransactions.map((transaction, index) => (
                <TransactionWrapper
                  key={(transaction as ITransaction).id || index}
                  item={transaction as ITransaction}
                  user={user}
                  organization={organization}
                  orgId={params.id as `org_${string}`}
                  isFirst={index === 0}
                />
              ))}
            </View>
          </SectionCard>
        ) : (
          <EmptyState isOnline={isOnline} />
        )}

        {/* Reimbursements aren't in the app yet, so there is no row for them. */}
        <ListSection title="Manage" inset="icon">
          <ListRow
            icon="card"
            title="Cards"
            onPress={() => navTo("/(events)/[id]/cards")}
          />
          <ListRow
            icon="support"
            title="Donations"
            onPress={() =>
              navTo("/(events)/[id]/donations", { orgSlug: organization.slug })
            }
          />
          <ListRow
            icon="checkdeposit"
            title="Check deposits"
            onPress={() => navTo("/(events)/[id]/check-deposits")}
          />
          <ListRow
            icon="channel"
            title="Account numbers"
            onPress={() => navTo("/(events)/[id]/account-numbers")}
          />
        </ListSection>

        <SubOrganizations
          organizationId={params.id}
          enabled={orgPolicy?.subOrganizationsInV4() ?? false}
        />

        {teamUsers.length > 0 && (
          <SectionCard
            title="Team"
            onSeeAll={() =>
              router.push({
                pathname: "/(events)/[id]/team",
                params: { id: params.id },
              })
            }
          >
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`Team, ${teamUsers.length} ${teamUsers.length === 1 ? "person" : "people"}`}
              onPress={() => navTo("/(events)/[id]/team")}
              style={({ pressed }) => ({ opacity: pressed ? 0.6 : 1 })}
            >
              <TeamAvatars users={teamUsers} />
            </Pressable>
          </SectionCard>
        )}
      </View>
    </ScrollView>
  );
}
