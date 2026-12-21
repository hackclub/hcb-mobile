import { Ionicons } from "@expo/vector-icons";
import { ObserveInteractiveMarker } from "expo-observe";
import { router } from "expo-router";
import { useFocusEffect, useTheme } from "expo-router/react-navigation";
import * as WebBrowser from "expo-web-browser";
import { memo, useCallback, useEffect, useMemo, useState } from "react";
import { Platform, Pressable, RefreshControl, View } from "react-native";
import { Gesture } from "react-native-gesture-handler";
import { runOnJS } from "react-native-reanimated";
import ReorderableList, {
  useReorderableDrag,
} from "react-native-reorderable-list";
import { useSWRConfig } from "swr";

import CardLockBanner from "@/components/cards/CardLockBanner";
import ErrorHandoff from "@/components/ErrorHandoff";
import Event from "@/components/organizations/Event";
import GrantInvite from "@/components/organizations/GrantInvite";
import { HomeLoadingSkeleton } from "@/components/organizations/HomeLoadingSkeleton";
import InvitationCard from "@/components/organizations/InvitationCard";
import { NoOrganizationsEmptyState } from "@/components/organizations/NoOrganizationsEmptyState";
import { Text } from "@/components/Text";
import { asArray } from "@/lib/asArray";
import { organizationPlanKey } from "@/lib/organization/useOrganizationPlan";
import useReorderedOrgs from "@/lib/organization/useReorderedOrgs";
import { preloadData } from "@/lib/preloadData";
import { REORDER_PAN_MS } from "@/lib/reorderTiming";
import GrantCard from "@/lib/types/GrantCard";
import Invitation from "@/lib/types/Invitation";
import Organization from "@/lib/types/Organization";
import { useIsDark } from "@/lib/useColorScheme";
import { useHeaderInset } from "@/lib/useHeaderInset";
import { useOffline } from "@/lib/useOffline";
import { useOfflineSWR } from "@/lib/useOfflineSWR";
import { cardBorderColor, palette } from "@/styles/theme";
import * as Haptics from "@/utils/haptics";
import { BASE } from "@/utils/shareUrl";

const ItemSeparator = () => <View style={{ height: 16 }} />;

const EventItem = memo(
  ({
    organization,
    orgCount,
  }: {
    organization: Organization;
    orgCount: number;
  }) => {
    const drag = useReorderableDrag();
    const handlePress = useCallback(() => {
      router.push({
        pathname: "[id]",
        params: {
          id: organization.id,
          fallbackData: JSON.stringify(organization),
        },
      });
    }, [organization]);

    return (
      <Event
        event={organization}
        drag={drag}
        isActive={false}
        showTransactions={orgCount <= 2}
        onPress={handlePress}
      />
    );
  },
  (prev, next) =>
    prev.organization.id === next.organization.id &&
    prev.organization.name === next.organization.name &&
    prev.organization.icon === next.organization.icon &&
    prev.organization.background_image === next.organization.background_image &&
    prev.orgCount === next.orgCount,
);

EventItem.displayName = "EventItem";

export default function App() {
  const [refreshEnabled, setRefreshEnabled] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const handleDragStart = useCallback(() => {
    "worklet";

    // NOTE: If it's refreshing we don't want the refresh control to disappear
    // and we can keep it enabled since it won't conflict with the drag.
    if (Platform.OS === "android" && !refreshing) {
      runOnJS(setRefreshEnabled)(false);
    }
  }, [refreshing]);

  const handleDragEnd = useCallback(() => {
    "worklet";

    if (Platform.OS === "android") {
      runOnJS(setRefreshEnabled)(true);
    }
  }, []);

  const {
    data: rawOrganizations,
    error,
    mutate: reloadOrganizations,
    isLoading: organizationsLoading,
  } = useOfflineSWR<Organization[]>("user/organizations", {
    fallbackData: [],
  });

  const organizations = useMemo(
    () => asArray(rawOrganizations, "user/organizations"),
    [rawOrganizations],
  );

  const { isOnline } = useOffline();

  const [sortedOrgs, moveOrg] = useReorderedOrgs(organizations);

  const { data: rawInvitations, mutate: reloadInvitations } = useOfflineSWR<
    Invitation[]
  >("user/invitations?expand=organization,sender", {
    fallbackData: [],
  });

  const { data: grantCards, mutate: reloadGrantCards } = useOfflineSWR<
    GrantCard[]
  >("user/card_grants", {
    fallbackData: [],
  });

  const invitations = useMemo(
    () => asArray(rawInvitations, "user/invitations").filter(Boolean),
    [rawInvitations],
  );

  const grantInvites = useMemo(
    () =>
      asArray(grantCards, "user/card_grants").filter(
        (grant) => grant && grant.status === "active" && !grant.card_id,
      ),
    [grantCards],
  );

  const { fetcher, mutate } = useSWRConfig();
  const { colors: themeColors } = useTheme();
  const isDark = useIsDark();
  const headerInset = useHeaderInset();
  const panGesture = useMemo(
    () => Gesture.Pan().activateAfterLongPress(REORDER_PAN_MS),
    [],
  );

  const openApply = useCallback(() => {
    WebBrowser.openBrowserAsync("https://hackclub.com/hcb/apply", {
      presentationStyle: WebBrowser.WebBrowserPresentationStyle.POPOVER,
      controlsColor: palette.primary,
      dismissButtonStyle: "cancel",
    }).then(() => {
      mutate("user/organizations");
      mutate("user/invitations");
      // Home's list, whose key asks for more fields.
      mutate(
        (key) => typeof key === "string" && key.startsWith("user/invitations?"),
      );
    });
  }, [mutate]);

  useEffect(() => {
    if (!organizations.length) return;

    preloadData("user", fetcher!);
    preloadData("user/cards", fetcher!);

    organizations.forEach((org) => {
      preloadData(`organizations/${org.id}`, fetcher!);
      preloadData(organizationPlanKey(org.id), fetcher!);
      preloadData(`organizations/${org.id}/transactions?limit=35`, fetcher!);
      preloadData(`organizations/${org.id}/balance_by_date`, fetcher!);
    });
  }, [organizations, fetcher]);

  const onRefresh = useCallback(async () => {
    if (refreshing) return;

    setRefreshing(true);
    try {
      await Promise.all([
        reloadOrganizations(),
        reloadInvitations(),
        reloadGrantCards(),
      ]);
      await mutate(
        (k) => typeof k === "string" && k.startsWith("organizations"),
      );
    } finally {
      setRefreshing(false);
    }
  }, [reloadOrganizations, reloadInvitations, reloadGrantCards, mutate]);

  useFocusEffect(
    useCallback(() => {
      mutate((k) => typeof k === "string" && k.startsWith("organizations"));
    }, [mutate]),
  );

  const orgCount = organizations.length;

  const renderItem = useCallback(
    ({ item: organization }: { item: Organization }) => (
      <EventItem organization={organization} orgCount={orgCount} />
    ),
    [orgCount],
  );

  const listHeader = useMemo(() => {
    if (invitations.length === 0 && grantInvites.length === 0) return null;

    return (
      <View style={{ marginTop: 10, marginBottom: 20, borderRadius: 10 }}>
        {invitations.length > 0 && (
          <>
            <Text
              style={{
                color: palette.muted,
                fontSize: 12,
                textTransform: "uppercase",
                marginBottom: 10,
              }}
            >
              Pending invitations
            </Text>
            <View style={{ gap: 10 }}>
              {invitations.map((invitation) => (
                <InvitationCard
                  key={invitation.id}
                  invitation={invitation}
                  onPress={() =>
                    router.push({
                      pathname: "/invitation/[id]",
                      params: {
                        id: invitation.id,
                        invitation: JSON.stringify(invitation),
                      },
                    })
                  }
                />
              ))}
            </View>
          </>
        )}

        {grantInvites.length > 0 && (
          <>
            <Text
              style={{
                color: palette.muted,
                fontSize: 12,
                textTransform: "uppercase",
                marginBottom: 10,
                marginTop: invitations.length > 0 ? 20 : 0,
              }}
            >
              Available grants
            </Text>
            <View style={{ gap: 10 }}>
              {grantInvites.map((grant) => (
                <GrantInvite key={grant.id} grant={grant} />
              ))}
            </View>
          </>
        )}
      </View>
    );
  }, [invitations, grantInvites]);

  const listFooter = useMemo(() => {
    if (orgCount === 0) return null;

    return (
      <>
        <Pressable
          accessibilityLabel="Apply for new organization"
          accessibilityHint="Opens the HCB application form in browser"
          accessibilityRole="button"
          onPress={openApply}
          style={({ pressed }) => ({
            flexDirection: "row",
            alignItems: "center",
            gap: 8,
            marginTop: 10,
            paddingHorizontal: 16,
            paddingVertical: 14,
            borderRadius: 8,
            justifyContent: "center",
            backgroundColor: themeColors.card,
            borderWidth: 1,
            borderColor: cardBorderColor(isDark),
            opacity: pressed ? 0.7 : 1,
          })}
        >
          <Ionicons name="add" size={20} color={palette.muted} />
          <Text
            style={{
              color: palette.muted,
              fontSize: 15,
              fontWeight: "500",
            }}
          >
            Start a new organization
          </Text>
        </Pressable>

        {orgCount > 2 && (
          <Text
            style={{
              color: palette.muted,
              textAlign: "center",
              marginTop: 10,
              marginBottom: 10,
            }}
          >
            Drag to reorder organizations
          </Text>
        )}
      </>
    );
  }, [orgCount, openApply, themeColors.card, isDark]);

  // While offline nothing is requested, so there is no `error` to go by. Without
  // this check, someone with nothing saved is told they have no organizations.
  if (!isOnline && orgCount === 0) {
    return (
      <>
        <ObserveInteractiveMarker params={{ offline: true }} />
        <ErrorHandoff
          icon="cloud-offline"
          title="You're offline"
          message="Your organizations will load when you're back online."
        />
      </>
    );
  }

  if (error && orgCount === 0 && !refreshing) {
    return (
      <>
        <ObserveInteractiveMarker params={{ offline: false }} />
        <ErrorHandoff
          message="We couldn't load your organizations."
          onRetry={onRefresh}
          websiteUrl={BASE}
        />
      </>
    );
  }

  if (organizationsLoading || (error && orgCount === 0)) {
    return <HomeLoadingSkeleton />;
  }

  return (
    <>
      <ObserveInteractiveMarker params={{ orgCount }} />
      <ReorderableList
        keyExtractor={(item, index) => item?.id ?? `org-${index}`}
        onReorder={({ from, to }) => {
          if (moveOrg(from, to)) {
            Haptics.selectionAsync();
          }
        }}
        contentContainerStyle={{
          paddingHorizontal: 20,
          paddingBottom: 20,
          paddingTop: headerInset,
        }}
        contentInsetAdjustmentBehavior="automatic"
        data={sortedOrgs}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            enabled={refreshEnabled}
          />
        }
        panGesture={panGesture}
        onDragStart={handleDragStart}
        onDragEnd={handleDragEnd}
        ListEmptyComponent={NoOrganizationsEmptyState}
        ListHeaderComponent={
          <>
            <CardLockBanner style={{ marginBottom: 20 }} />
            {listHeader}
          </>
        }
        renderItem={renderItem}
        ListFooterComponent={listFooter}
        ItemSeparatorComponent={ItemSeparator}
      />
    </>
  );
}
