import Icon from "@thedev132/hackclub-icons-rn";
import { formatDistanceToNowStrict, parseISO } from "date-fns";
import * as Clipboard from "expo-clipboard";
import { router, useLocalSearchParams } from "expo-router";
import { useFocusEffect, useTheme } from "expo-router/react-navigation";
import { capitalize } from "lodash";
import { useCallback, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Pressable,
  RefreshControl,
  ScrollView,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useSWRConfig } from "swr";

import Button from "@/components/Button";
import LoadFailed from "@/components/LoadFailed";
import { SearchField } from "@/components/organizations/transfer/TransferFormUI";
import { Text } from "@/components/Text";
import Card from "@/components/ui/Card";
import EmptyMessage from "@/components/ui/EmptyMessage";
import FilterBar from "@/components/ui/FilterBar";
import IconButton from "@/components/ui/IconButton";
import { ListRow } from "@/components/ui/List";
import SectionTitle from "@/components/ui/SectionTitle";
import UserAvatar from "@/components/UserAvatar";
import { parseApiError, showAlert } from "@/lib/alertUtils";
import useClient from "@/lib/client";
import { OrganizerPositionPolicy, OrgPolicy } from "@/lib/policies";
import { toast } from "@/lib/toast";
import { PaginatedResponse } from "@/lib/types/HcbApiObject";
import { OrganizationExpanded } from "@/lib/types/Organization";
import OrganizerPosition, {
  OrganizerPositionRole,
} from "@/lib/types/OrganizerPosition";
import User from "@/lib/types/User";
import { useIsDark } from "@/lib/useColorScheme";
import { useHeaderInset } from "@/lib/useHeaderInset";
import { useOfflineSWR } from "@/lib/useOfflineSWR";
import {
  palette,
  readableTextColor,
  screenPadding,
  typography,
} from "@/styles/theme";
import * as Haptics from "@/utils/haptics";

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

/** "7 months ago" and the like. */
function timeAgo(date: string) {
  return formatDistanceToNowStrict(parseISO(date), { addSuffix: true });
}

async function copyEmail(email: string) {
  await Clipboard.setStringAsync(email);
  Haptics.selectionAsync();
  toast.show({ type: "success", title: "Email copied" });
}

function MemberCard({
  position,
  canRemove,
  onRemove,
}: {
  position: OrganizerPosition;
  canRemove: boolean;
  onRemove: (position: OrganizerPosition) => void;
}) {
  const { user } = position;
  const mutedColor = readableTextColor(palette.muted, useIsDark());

  return (
    <Card style={{ padding: 16, gap: 12 }}>
      <View style={{ flexDirection: "row", gap: 14 }}>
        <UserAvatar user={user} size={56} />
        <View style={{ flex: 1, justifyContent: "center", gap: 2 }}>
          <Text style={typography.heading}>{user.name}</Text>
          <Text style={{ color: palette.blue, fontWeight: "500" }}>
            {capitalize(position.role ?? "member")}
          </Text>
        </View>
        {canRemove && (
          <IconButton
            icon="member-remove"
            tone="error"
            onPress={() => onRemove(position)}
            accessibilityLabel={`Request removal of ${user.name}`}
          />
        )}
      </View>
      <View style={{ gap: 6 }}>
        {user.email && (
          <Pressable
            onPress={() => copyEmail(user.email)}
            hitSlop={{ top: 12, bottom: 6 }}
            accessibilityRole="button"
            accessibilityLabel={user.email}
            accessibilityHint="Copies the email address"
            style={({ pressed }) => ({
              flexDirection: "row",
              alignItems: "center",
              gap: 6,
              opacity: pressed ? 0.5 : 1,
            })}
          >
            <Icon glyph="email" size={22} color={mutedColor} />
            <Text style={{ flexShrink: 1, color: palette.muted }}>
              {user.email}
            </Text>
          </Pressable>
        )}
        <Text style={{ color: palette.muted, fontSize: 13 }}>
          Joined {timeAgo(position.created_at)}
          {position.signee && " as the contract signee"}
        </Text>
      </View>
    </Card>
  );
}

function InvitationCard({
  invite,
  onCancel,
}: {
  invite: OrgInvitation;
  onCancel: (id: string) => void;
}) {
  const { invitee, sender } = invite;
  const name = invitee.name || invitee.email;

  return (
    <Card
      style={{
        flexDirection: "row",
        alignItems: "center",
        gap: 12,
        paddingHorizontal: 16,
        paddingVertical: 12,
      }}
    >
      <View style={{ flex: 1, gap: 3 }}>
        <Text style={{ fontWeight: "600" }}>{name}</Text>
        {name !== invitee.email && (
          <Text style={{ color: palette.muted, fontSize: 14 }}>
            {invitee.email}
          </Text>
        )}
        <Text style={{ color: palette.muted, fontSize: 13, lineHeight: 18 }}>
          Invited {timeAgo(invite.created_at)} as a{" "}
          <Text
            style={{ color: palette.blue, fontSize: 13, fontWeight: "600" }}
          >
            {invite.role ?? "member"}
          </Text>{" "}
          by {sender.name}
        </Text>
      </View>
      <IconButton
        icon="view-close"
        tone="error"
        onPress={() => onCancel(invite.id)}
        accessibilityLabel={`Cancel invitation for ${name}`}
      />
    </Card>
  );
}

export default function Page() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { cache } = useSWRConfig();
  const hcb = useClient();
  const { colors: themeColors } = useTheme();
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
      <View style={{ gap: 16 }}>
        <View
          style={{
            flexDirection: "row",
            flexWrap: "wrap",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 12,
            minHeight: 44,
          }}
        >
          <Text accessibilityRole="header" style={typography.title}>
            {positions
              ? `${shownCount} ${shownCount === 1 ? "person" : "people"}`
              : " "}
          </Text>
          {canManage && (
            <Button
              variant="green"
              icon="member-add"
              iconPosition="left"
              iconSize={26}
              onPress={() =>
                router.push({
                  pathname: "/(events)/[id]/invite",
                  params: { id },
                })
              }
            >
              Invite
            </Button>
          )}
        </View>
        <SearchField
          value={search}
          onChangeText={setSearch}
          placeholder="Search by name"
        />
        <FilterBar options={TABS} value={activeTab} onChange={setActiveTab} />

        {filteredPositions.length > 0 ? (
          filteredPositions.map((position) => (
            <MemberCard
              key={position.id}
              position={position}
              canRemove={new OrganizerPositionPolicy(
                currentUser ?? null,
                position,
                policyOrg,
              ).canRequestRemoval()}
              onRemove={requestRemoval}
            />
          ))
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
        <View style={{ gap: 12 }}>
          <SectionTitle style={{ marginBottom: 0 }}>
            Pending invitations
          </SectionTitle>
          {pendingInvitations.map((invite) => (
            <InvitationCard
              key={invite.id}
              invite={invite}
              onCancel={cancelInvitation}
            />
          ))}
        </View>
      )}

      {canManage && positions && !invitations && !invitationsLoading && (
        <View>
          <SectionTitle>Pending invitations</SectionTitle>
          <Card>
            <ListRow
              title="Couldn't load pending invitations"
              subtitle="Tap to try again"
              chevron={false}
              onPress={() => reloadInvitations()}
            />
          </Card>
        </View>
      )}
    </ScrollView>
  );
}
