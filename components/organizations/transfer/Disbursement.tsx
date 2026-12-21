import { router, Stack } from "expo-router";
import { useFocusEffect, useTheme } from "expo-router/react-navigation";
import { useCallback, useContext, useState } from "react";
import { ActivityIndicator, View } from "react-native";
import useSWR from "swr";

import { OrgSelectField } from "./OrgSelectField";
import {
  FooterNote,
  FormField,
  FormSection,
  ReadOnlyField,
  TransferSubmitButton,
} from "./TransferFormUI";
import TransferReview, {
  reviewAmount,
  TransferReviewDetails,
} from "./TransferReview";

import ErrorHandoff from "@/components/ErrorHandoff";
import { parseApiError, showAlert } from "@/lib/alertUtils";
import { asArray } from "@/lib/asArray";
import AuthContext from "@/lib/auth/auth";
import { getAccessToken } from "@/lib/auth/tokenUtils";
import { consumePendingOrg } from "@/lib/orgPickerStore";
import { OrganizationExpanded } from "@/lib/types/Organization";
import { useOffline } from "@/lib/useOffline";
import { AMOUNT_FORMAT_HINT, parseAmountCents } from "@/utils/amount";
import { renderMoney } from "@/utils/format";

type DisbursementScreenProps = {
  organization: OrganizationExpanded;
};

const DisbursementScreen = ({ organization }: DisbursementScreenProps) => {
  const [amount, setAmount] = useState("");
  const [chosenOrg, setOrganization] = useState("");
  const [reason, setReason] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [review, setReview] = useState<TransferReviewDetails | null>(null);
  const { colors: themeColors } = useTheme();
  const {
    data: organizations,
    error: organizationsError,
    mutate: reloadOrganizations,
  } = useSWR<OrganizationExpanded[]>("user/organizations");
  const { tokenResponse } = useContext(AuthContext);

  const accessToken = getAccessToken(tokenResponse);
  const { withOfflineCheck } = useOffline();

  const selectedOrg = asArray(organizations, "user/organizations").find(
    (o) => o.id === chosenOrg,
  );

  // When returning from the org-picker sheet, apply the chosen recipient.
  useFocusEffect(
    useCallback(() => {
      const pending = consumePendingOrg();
      if (pending) setOrganization(pending);
    }, []),
  );

  const openOrgPicker = () => {
    router.push({
      pathname: "/(events)/[id]/transfers/select-org",
      params: {
        id: organization.id,
        selected: chosenOrg,
        exclude: organization.id,
      },
    });
  };

  // Single source of truth for "is this sendable" — drives both the button's
  // enabled state and the reason shown under it, so they can't disagree.
  const amountCents = parseAmountCents(amount);
  const blockingReason = ((): string | null => {
    if (!selectedOrg) return "Select an organization to transfer to.";
    if (amount.trim() && amountCents === null) return AMOUNT_FORMAT_HINT;
    if (amountCents === null || amountCents <= 0)
      return "Enter an amount greater than $0.";
    if (amountCents > organization.balance_cents)
      return `This exceeds your available balance of ${renderMoney(organization.balance_cents)}.`;
    if (!reason.trim()) return "Describe what this transfer is for.";
    return null;
  })();

  const hasInput = Boolean(chosenOrg || amount || reason);

  const handleTransfer = withOfflineCheck(async () => {
    if (blockingReason) {
      showAlert("Can't send yet", blockingReason);
      return;
    }

    setIsLoading(true);
    try {
      const response = await fetch(
        process.env.EXPO_PUBLIC_API_BASE +
          `/organizations/${organization.id}/transfers`,
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${accessToken}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            event_id: organization.id,
            to_organization_id: chosenOrg,
            amount_cents: amountCents,
            name: reason,
          }),
        },
      );

      if (!response.ok) {
        const errorData = await response.json();
        showAlert(
          "Error",
          errorData.messages?.[0] ||
            "Failed to complete the transfer. Please try again.",
        );
      } else {
        showAlert("Success", "Transfer completed successfully!");
        setOrganization("");
        setAmount("");
        setReason("");
      }
    } catch (error) {
      console.error("Transfer operation failed", error, {
        context: {
          organizationId: organization.id,
          targetOrgId: chosenOrg,
          amount: amount,
          action: "organization_transfer",
        },
      });
      showAlert("Error", await parseApiError(error));
    } finally {
      setIsLoading(false);
    }
  });

  const openReview = withOfflineCheck(() => {
    if (blockingReason || !selectedOrg || amountCents === null) return;
    setReview({
      title: "Review HCB transfer",
      amount: reviewAmount(amountCents),
      recipient: selectedOrg.name,
      rows: [
        { label: "From", value: organization.name },
        { label: "For", value: reason.trim() },
      ],
      note: "Transfers between HCB organizations are instant. The money moves as soon as you send it.",
      confirmLabel: "Send transfer",
    });
  });

  if (!organizations && organizationsError) {
    return (
      <ErrorHandoff
        title="Couldn't load this form"
        message="We couldn't load your organizations. Please try again."
        onRetry={() => reloadOrganizations()}
      />
    );
  }

  if (!organizations) {
    return (
      <View style={{ flex: 1, justifyContent: "center", alignItems: "center" }}>
        <ActivityIndicator size="large" color={themeColors.primary} />
      </View>
    );
  }

  return (
    <>
      <Stack.Screen
        options={{ headerLargeTitle: true, title: "New HCB transfer" }}
      />

      <View style={{ gap: 24 }}>
        <FormSection title="Transfer details">
          <ReadOnlyField
            label="From"
            value={organization.name}
            secondary={renderMoney(organization.balance_cents)}
          />

          <OrgSelectField
            label="To"
            description="You can transfer to any organization you're a part of."
            selectedOrg={selectedOrg}
            onPress={openOrgPicker}
          />

          <FormField
            label="Amount"
            prefix="$"
            value={amount}
            onChangeText={setAmount}
            placeholder="0.00"
            keyboardType="decimal-pad"
          />

          <FormField
            label="What's this transfer for?"
            description="This is to help HCB keep a record of your transactions."
            value={reason}
            onChangeText={setReason}
            placeholder="Donating extra funds to another organization"
          />
        </FormSection>

        <TransferSubmitButton
          loading={isLoading}
          disabled={!!blockingReason}
          onPress={openReview}
          icon="view-forward"
        >
          Review transfer
        </TransferSubmitButton>

        <FooterNote>
          {blockingReason && hasInput
            ? blockingReason
            : "Transfers between HCB organizations are instant."}
        </FooterNote>
      </View>

      <TransferReview
        review={review}
        onCancel={() => setReview(null)}
        onConfirm={() => {
          setReview(null);
          handleTransfer();
        }}
      />
    </>
  );
};

export default DisbursementScreen;
