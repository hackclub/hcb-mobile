import { useActionSheet } from "@expo/react-native-action-sheet";
import { Ionicons } from "@expo/vector-icons";
import { formatDistanceToNowStrict, parseISO } from "date-fns";
import { router, useLocalSearchParams, useNavigation } from "expo-router";
import { useFocusEffect, useTheme } from "expo-router/react-navigation";
import { capitalize } from "lodash";
import {
  ReactNode,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  ActivityIndicator,
  Alert,
  findNodeHandle,
  Pressable,
  RefreshControl,
  ScrollView,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useSWRConfig } from "swr";

import Badge from "@/components/Badge";
import Button from "@/components/Button";
import LoadFailed from "@/components/LoadFailed";
import { SearchField } from "@/components/organizations/transfer/TransferFormUI";
import { Text } from "@/components/Text";
import EmptyMessage from "@/components/ui/EmptyMessage";
import FilterChips from "@/components/ui/FilterChips";
import { ListRow, ListSection } from "@/components/ui/List";
import UserAvatar from "@/components/UserAvatar";
import { parseApiError, showAlert } from "@/lib/alertUtils";
import useClient from "@/lib/client";
import { OrganizerPositionPolicy, OrgPolicy } from "@/lib/policies";
import { PaginatedResponse } from "@/lib/types/HcbApiObject";
import { OrganizationExpanded } from "@/lib/types/Organization";
import OrganizerPosition, {
  OrganizerPositionRole,
} from "@/lib/types/OrganizerPosition";
import User from "@/lib/types/User";
import { useIsDark } from "@/lib/useColorScheme";
import { useHeaderInset } from "@/lib/useHeaderInset";
import { useOfflineSWR } from "@/lib/useOfflineSWR";
import { palette, readableTextColor, screenPadding } from "@/styles/theme";

interface OrgInvitation {
  id: string;
  organization_id: string;
  role?: OrganizerPositionRole;
  accepted: boolean;
  created_at: string;
  invitee: User;
  sender: User;
}

type FilterTab = "all" | "reader" | "member" | "manager";

const TABS: { key: FilterTab; label: string }[] = [
  { key: "all", label: "All" },
  { key: "reader", label: "Readers" },
  { key: "member", label: "Members" },
  { key: "manager", label: "Managers" },
];

/** "Joined 7 months ago" and the like. */
function timeAgo(date: string) {
  return formatDistanceToNowStrict(parseISO(date), { addSuffix: true });
}

function PersonRow({
  user,
  name,
  role,
  details,
  trailing,
}: {
  user: User;
  name: string;
  role?: OrganizerPositionRole;
  /** Lines under the name. */
  details: (string | false | undefined)[];
  trailing?: ReactNode;
}) {
  return (
    <ListRow
      leading={<UserAvatar user={user} size={40} />}
      title={
        <View
          style={{
            flexDirection: "row",
            flexWrap: "wrap",
            alignItems: "center",
            columnGap: 8,
            rowGap: 4,
          }}
        >
          <Text style={{ flexShrink: 1, fontWeight: "500" }}>{name}</Text>
          {role && (
            <Badge style={{ alignSelf: "center" }}>{capitalize(role)}</Badge>
          )}
        </View>
      }
      subtitle={
        <View style={{ gap: 1 }}>
          {details.map(
            (detail) =>
              detail && (
                <Text
                  key={detail}
                  style={{ color: palette.muted, fontSize: 14, lineHeight: 19 }}
                >
                  {detail}
                </Text>
              ),
          )}
        </View>
      }
      trailing={trailing}
    />
  );
}

function MemberRow({
  position,
  canRemove,
  onOpenMenu,
}: {
  position: OrganizerPosition;
  canRemove: boolean;
  onOpenMenu: (position: OrganizerPosition, anchor?: number) => void;
}) {
  const { user } = position;
  const buttonRef = useRef<View>(null);
  const iconColor = readableTextColor(palette.muted, useIsDark());

  return (
    <PersonRow
      user={user}
      name={user.name}
      role={position.role ?? "member"}
      details={[
        user.email,
        `${position.signee ? "Signee · " : ""}Joined ${timeAgo(position.created_at)}`,
      ]}
      trailing={
        canRemove && (
          <Pressable
            ref={buttonRef}
            onPress={() =>
              onOpenMenu(
                position,
                findNodeHandle(buttonRef.current) ?? undefined,
              )
            }
            accessibilityRole="button"
            accessibilityLabel={`Options for ${user.name}`}
            accessibilityHint="Lets you request their removal"
            style={({ pressed }) => ({
              width: 44,
              height: 44,
              marginRight: -12,
              alignItems: "center",
              justifyContent: "center",
              opacity: pressed ? 0.5 : 1,
            })}
          >
            <Ionicons name="ellipsis-horizontal" size={20} color={iconColor} />
          </Pressable>
        )
      }
    />
  );
}

function InvitationRow({
  invite,
  onCancel,
}: {
  invite: OrgInvitation;
  onCancel: (id: string) => void;
}) {
  const { invitee, sender } = invite;
  const name = invitee.name || invitee.email;

  return (
    <PersonRow
      user={{ ...invitee, name }}
      name={name}
      details={[
        name !== invitee.email && invitee.email,
        `${capitalize(invite.role ?? "member")} · Invited by ${sender.name}`,
        capitalize(timeAgo(invite.created_at)),
      ]}
      trailing={
        <Button
          size="small"
          variant="secondary"
          onPress={() => onCancel(invite.id)}
          accessibilityLabel={`Cancel invitation for ${name}`}
        >
          Cancel
        </Button>
      }
    />
  );
}

export default function Page() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { cache } = useSWRConfig();
  const hcb = useClient();
  const navigation = useNavigation();
  const { showActionSheetWithOptions } = useActionSheet();
  const { colors: themeColors } = useTheme();
  const isDark = useIsDark();
  const { bottom: tabBarHeight } = useSafeAreaInsets();
  const headerInset = useHeaderInset();
  const [refreshing, setRefreshing] = useState(false);
  const [search, setSearch] = useState("");
  const [activeTab, setActiveTab] = useState<FilterTab>("all");

  const {
    data: organization,
    isLoading: organizationLoading,
    mutate: reloadOrganization,
  } = useOfflineSWR<OrganizationExpanded>(
    `organizations/${id}?avatar_size=50`,
    {
      fallbackData: cache.get(`organizations/${id}`)?.data,
    },
  );

  const { data: currentUser } = useOfflineSWR<User>("user");

  const {
    data: positionsPage,
    isLoading: positionsLoading,
    mutate: reloadPositions,
  } = useOfflineSWR<PaginatedResponse<OrganizerPosition>>(
    `organizer_positions?organization_id=${id}&expand=user&avatar_size=50&limit=100`,
  );

  const positions = positionsPage?.data;

  const policyOrg = useMemo(() => {
    if (!organization) return null;
    if (!positions) return organization;
    return {
      ...organization,
      users: positions.map((p) => ({
        ...p.user,
        role: p.role,
        joined_at: p.created_at,
      })),
    };
  }, [organization, positions]);

  const canManage = policyOrg
    ? new OrgPolicy(currentUser ?? null, policyOrg).canInviteUser()
    : false;

  const {
    data: invitations,
    isLoading: invitationsLoading,
    mutate: reloadInvitations,
  } = useOfflineSWR<OrgInvitation[]>(
    canManage
      ? `organizations/${id}/invitations?organization_id=${id}&expand=sender,invitee`
      : null,
  );

  useEffect(() => {
    navigation.setOptions({
      headerRight: canManage
        ? () => (
            <Pressable
              onPress={() =>
                router.push({
                  pathname: "/(events)/[id]/invite",
                  params: { id },
                })
              }
              style={({ pressed }) => ({
                padding: 8,
                opacity: pressed ? 0.6 : 1,
              })}
              accessibilityLabel="Invite a teammate"
              accessibilityRole="button"
            >
              <Ionicons name="add" size={26} color={themeColors.text} />
            </Pressable>
          )
        : undefined,
    });
  }, [navigation, canManage, id, themeColors.text]);

  useFocusEffect(
    useCallback(() => {
      reloadPositions();
      if (canManage) reloadInvitations();
    }, [canManage, reloadPositions, reloadInvitations]),
  );

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    try {
      await Promise.all([
        reloadOrganization(),
        reloadPositions(),
        canManage ? reloadInvitations() : Promise.resolve(),
      ]);
    } finally {
      setRefreshing(false);
    }
  }, [reloadOrganization, reloadPositions, reloadInvitations, canManage]);

  const requestRemoval = useCallback(
    (position: OrganizerPosition) => {
      router.push({
        pathname: "/(events)/[id]/remove-member",
        params: {
          id,
          positionId: position.id,
          name: position.user.name,
          self: position.user.id === currentUser?.id ? "1" : "0",
        },
      });
    },
    [id, currentUser],
  );

  const openMemberMenu = useCallback(
    (position: OrganizerPosition, anchor?: number) => {
      const isSelf = position.user.id === currentUser?.id;
      showActionSheetWithOptions(
        {
          title: position.user.name,
          options: [isSelf ? "Request to leave" : "Request removal", "Cancel"],
          destructiveButtonIndex: 0,
          cancelButtonIndex: 1,
          userInterfaceStyle: isDark ? "dark" : "light",
          containerStyle: { backgroundColor: themeColors.card },
          textStyle: { color: themeColors.text },
          titleTextStyle: { color: readableTextColor(palette.muted, isDark) },
          anchor,
        },
        (index) => {
          if (index === 0) requestRemoval(position);
        },
      );
    },
    [
      showActionSheetWithOptions,
      requestRemoval,
      currentUser,
      isDark,
      themeColors,
    ],
  );

  const cancelInvitation = useCallback(
    (inviteId: string) => {
      Alert.alert(
        "Cancel invitation?",
        "This will revoke the pending invite.",
        [
          { text: "Keep" },
          {
            text: "Cancel invite",
            style: "destructive",
            onPress: async () => {
              try {
                await hcb.delete(`organizations/${id}/invitations/${inviteId}`);
                reloadInvitations();
              } catch (error) {
                showAlert(
                  "Failed to cancel",
                  await parseApiError(error, "Please try again."),
                );
              }
            },
          },
        ],
      );
    },
    [hcb, id, reloadInvitations],
  );

  const filteredPositions = useMemo(() => {
    let result = positions ?? [];
    if (activeTab !== "all") {
      result = result.filter((p) => p.role === activeTab);
    }
    if (search.trim()) {
      const q = search.toLowerCase();
      result = result.filter((p) => p.user.name.toLowerCase().includes(q));
    }
    return result;
  }, [positions, activeTab, search]);

  if (!organization) {
    return (
      <View style={{ flex: 1, justifyContent: "center", alignItems: "center" }}>
        {organizationLoading ? (
          <ActivityIndicator />
        ) : (
          <LoadFailed what="the team" onRetry={onRefresh} />
        )}
      </View>
    );
  }

  const noMatchesText = search.trim()
    ? `No ${activeTab === "all" ? "one" : `${activeTab}s`} matching “${search.trim()}”`
    : activeTab === "all"
      ? "No team members yet"
      : `No ${activeTab}s on this team`;

  const isFiltered = activeTab !== "all" || !!search.trim();
  const shownCount = isFiltered
    ? filteredPositions.length
    : (positionsPage?.total_count ?? filteredPositions.length);

  const pendingInvitations = (invitations ?? []).filter(
    (invite) => !invite.accepted,
  );

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: themeColors.background }}
      contentInsetAdjustmentBehavior="automatic"
      keyboardShouldPersistTaps="handled"
      keyboardDismissMode="on-drag"
      contentContainerStyle={{
        paddingHorizontal: screenPadding,
        paddingTop: 8 + headerInset,
        paddingBottom: tabBarHeight + 20,
        gap: 28,
      }}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
      }
    >
      <View style={{ gap: 20 }}>
        <View style={{ gap: 12 }}>
          <SearchField
            value={search}
            onChangeText={setSearch}
            placeholder="Search by name"
          />
          <FilterChips
            options={TABS}
            value={activeTab}
            onChange={setActiveTab}
          />
        </View>

        {filteredPositions.length > 0 ? (
          <ListSection
            title={`${shownCount} ${shownCount === 1 ? "person" : "people"}`}
            inset="avatar"
          >
            {filteredPositions.map((position) => (
              <MemberRow
                key={position.id}
                position={position}
                canRemove={new OrganizerPositionPolicy(
                  currentUser ?? null,
                  position,
                  policyOrg,
                ).canRequestRemoval()}
                onOpenMenu={openMemberMenu}
              />
            ))}
          </ListSection>
        ) : positions ? (
          <EmptyMessage
            ionicon={search.trim() ? "search" : "people-outline"}
            title={noMatchesText}
          />
        ) : positionsLoading ? (
          <ActivityIndicator style={{ padding: 32 }} />
        ) : (
          <LoadFailed what="the team" onRetry={onRefresh} />
        )}
      </View>

      {canManage && pendingInvitations.length > 0 && (
        <ListSection title="Pending invites" inset="avatar">
          {pendingInvitations.map((invite) => (
            <InvitationRow
              key={invite.id}
              invite={invite}
              onCancel={cancelInvitation}
            />
          ))}
        </ListSection>
      )}

      {canManage && positions && !invitations && !invitationsLoading && (
        <ListSection title="Pending invites">
          <ListRow
            title="Couldn't load pending invites"
            subtitle="Tap to try again"
            chevron={false}
            onPress={() => reloadInvitations()}
          />
        </ListSection>
      )}
    </ScrollView>
  );
}
