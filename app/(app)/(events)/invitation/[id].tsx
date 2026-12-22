import { router, useLocalSearchParams } from "expo-router";
import { ActivityIndicator, ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useSWRConfig } from "swr";
import useSWRMutation from "swr/mutation";

import Badge from "@/components/Badge";
import Button from "@/components/Button";
import ErrorHandoff from "@/components/ErrorHandoff";
import LoadFailed from "@/components/LoadFailed";
import { OrgAvatar } from "@/components/organizations/transfer/OrgSelectField";
import { Text } from "@/components/Text";
import Card from "@/components/ui/Card";
import { ListRow, ListSeparator } from "@/components/ui/List";
import UserAvatar from "@/components/UserAvatar";
import { parseApiError, showAlert } from "@/lib/alertUtils";
import useClient from "@/lib/client";
import log from "@/lib/log";
import { redactString } from "@/lib/sentry/redact";
import Invitation from "@/lib/types/Invitation";
import { useHeaderInset } from "@/lib/useHeaderInset";
import { useOffline } from "@/lib/useOffline";
import { useOfflineSWR } from "@/lib/useOfflineSWR";
import { palette, screenPadding, typography } from "@/styles/theme";
import { renderDate } from "@/utils/format";
import { openOnWebsite } from "@/utils/handoff";
import { shareUrl } from "@/utils/shareUrl";

const CATEGORY_LABELS: Record<string, string> = {
  hackathon: "Hackathon",
  hack_club: "Hack Club",
  nonprofit: "Nonprofit",
  event: "Event",
  high_school_hackathon: "High school hackathon",
  robotics_team: "Robotics team",
  hardware_grant: "Hardware grant",
  hack_club_hq: "Hack Club HQ",
  outernet_guild: "Outernet guild",
  grant_recipient: "Grant recipient",
  salary: "Salary",
};

export default function Page() {
  const hcb = useClient();
  const { id: inviteId, invitation: _invitation } = useLocalSearchParams();

  let fallbackInvitation: Invitation | undefined;
  try {
    fallbackInvitation = _invitation
      ? JSON.parse(_invitation as string)
      : undefined;
  } catch {
    fallbackInvitation = undefined;
  }

  const {
    data: invitation,
    error: invitationError,
    isValidating,
    mutate: retryInvitation,
  } = useOfflineSWR<Invitation>(
    `user/invitations/${inviteId}?expand=organization,sender`,
    {
      fallbackData: fallbackInvitation,
    },
  );

  const { mutate } = useSWRConfig();

  const { isOnline } = useOffline();
  const headerInset = useHeaderInset();
  const { bottom } = useSafeAreaInsets();

  const { trigger: accept, isMutating: acceptIsLoading } = useSWRMutation<
    unknown,
    unknown,
    string,
    never,
    Invitation[]
  >(
    `user/invitations`,
    () => hcb.post(`user/invitations/${inviteId}/accept`).json(),
    {
      // `onError` handles failures, so don't also reject.
      throwOnError: false,
      populateCache: (_, invitations) =>
        invitations?.filter((i) => i.id != inviteId) || [],
      onSuccess: () => {
        mutate(`user/organizations`);
        mutate("user/invitations");
        // Home's list, whose key asks for more fields.
        mutate(
          (key) =>
            typeof key === "string" && key.startsWith("user/invitations?"),
        );
        // Needs the organization id to land on the org — without it (an
        // unexpanded response) just go back rather than crash on accept.
        const acceptedOrgId = invitation?.organization?.id;
        if (acceptedOrgId) {
          router.replace({
            pathname: "/(events)/[id]",
            params: { id: acceptedOrgId },
          });
        } else {
          router.back();
        }
      },
      onError: async (err) => {
        const status = (err as { response?: Response } | null)?.response
          ?.status;
        const reason = await parseApiError(
          err,
          status
            ? "You may have to sign the contract. You can finish joining on the website."
            : "Please check your connection and try again.",
        );
        log.warn("Couldn't accept invitation", {
          reason: redactString(reason),
          status,
        });
        showAlert("Failed to accept invitation", reason, [
          { text: "Not now", style: "cancel" },
          {
            text: "Continue on the website",
            onPress: () => openOnWebsite(shareUrl.invite(String(inviteId))),
          },
        ]);
      },
    },
  );

  const { trigger: reject, isMutating: rejectIsLoading } = useSWRMutation<
    unknown,
    unknown,
    string,
    never,
    Invitation[]
  >(
    `user/invitations`,
    () => hcb.post(`user/invitations/${inviteId}/reject`).json(),
    {
      throwOnError: false,
      populateCache: (_, invitations) =>
        invitations?.filter((i) => i.id != inviteId) || [],
      onSuccess: () => {
        mutate("user/invitations");
        // Home's list, whose key asks for more fields.
        mutate(
          (key) =>
            typeof key === "string" && key.startsWith("user/invitations?"),
        );
        router.back();
      },
      onError: async (err) => {
        showAlert(
          "Failed to decline invitation",
          await parseApiError(err, "Please try again."),
          [{ text: "OK" }],
        );
      },
    },
  );

  const org = invitation?.organization;
  const categoryLabel = org?.category
    ? CATEGORY_LABELS[org.category]
    : undefined;

  if (!invitation || !org) {
    if (!isOnline) {
      return (
        <View style={{ flex: 1, justifyContent: "center" }}>
          <LoadFailed
            what="this invitation"
            onRetry={() => retryInvitation()}
          />
        </View>
      );
    }
    if (invitationError || !isValidating) {
      return (
        <ErrorHandoff
          title="Couldn't load this invitation"
          message="You can try again or continue on the website."
          onRetry={() => retryInvitation()}
          websiteUrl={shareUrl.invite(String(inviteId))}
        />
      );
    }
    return (
      <View style={{ flex: 1, justifyContent: "center" }}>
        <ActivityIndicator />
      </View>
    );
  }

  return (
    <ScrollView
      contentInsetAdjustmentBehavior="automatic"
      contentContainerStyle={{
        flexGrow: 1,
        justifyContent: "center",
        paddingHorizontal: screenPadding,
        paddingTop: 16 + headerInset,
        paddingBottom: bottom + 20,
        gap: 20,
      }}
    >
      <Card>
        <View style={{ alignItems: "center", padding: 24, gap: 16 }}>
          <OrgAvatar org={org} size={72} />
          <View style={{ alignItems: "center", gap: 4 }}>
            <Text style={{ color: palette.muted, fontSize: 15 }}>
              You're invited to join
            </Text>
            <Text
              accessibilityRole="header"
              style={[typography.title, { textAlign: "center" }]}
            >
              {org.name}
            </Text>
          </View>
          {(categoryLabel || org.playground_mode) && (
            <View
              style={{
                flexDirection: "row",
                flexWrap: "wrap",
                justifyContent: "center",
                gap: 8,
              }}
            >
              {categoryLabel && <Badge>{categoryLabel}</Badge>}
              {org.playground_mode && (
                <Badge color={palette.blue}>Playground</Badge>
              )}
            </View>
          )}
        </View>
        {invitation.sender && (
          <>
            <ListSeparator />
            <ListRow
              title="Invited by"
              value={invitation.sender.name}
              trailing={<UserAvatar user={invitation.sender} size={28} />}
            />
          </>
        )}
        {invitation.created_at && (
          <>
            <ListSeparator />
            <ListRow
              title="Sent"
              value={renderDate(invitation.created_at, { local: true })}
            />
          </>
        )}
        {org.transparent && (
          <>
            <ListSeparator />
            <ListRow title="Finances" value="Transparent" />
          </>
        )}
      </Card>

      <View style={{ gap: 10 }}>
        <Button
          variant="green"
          onPress={() => accept()}
          loading={acceptIsLoading}
          accessibilityLabel={`Join ${org.name}`}
        >
          Join
        </Button>
        <Button
          variant="secondary"
          onPress={() =>
            showAlert(
              "Are you sure you want to decline this invitation?",
              undefined,
              [
                { text: "Cancel" },
                {
                  text: "Decline",
                  style: "destructive",
                  onPress: () => reject(),
                },
              ],
            )
          }
          loading={rejectIsLoading}
          accessibilityLabel={`Decline invitation to ${org.name}`}
        >
          Decline
        </Button>
      </View>
    </ScrollView>
  );
}
