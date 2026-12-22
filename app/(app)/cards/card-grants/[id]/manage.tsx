import { useLocalSearchParams } from "expo-router";
import { useState } from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Switch,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useSWRConfig } from "swr";

import Button, { ButtonProps } from "@/components/Button";
import { grantDetails } from "@/components/cards/CardDetails";
import LoadFailed from "@/components/LoadFailed";
import {
  FormField,
  FormSection,
} from "@/components/organizations/transfer/TransferFormUI";
import { Text } from "@/components/Text";
import TransactionDetails from "@/components/transaction/TransactionDetails";
import { ListRow, ListSection } from "@/components/ui/List";
import useClient from "@/lib/client";
import { CardGrantPolicy } from "@/lib/policies";
import Card from "@/lib/types/Card";
import GrantCardType from "@/lib/types/GrantCard";
import { OrganizationExpanded } from "@/lib/types/Organization";
import User from "@/lib/types/User";
import { useOffline } from "@/lib/useOffline";
import { useOfflineSWR } from "@/lib/useOfflineSWR";
import { palette, screenPadding, typography } from "@/styles/theme";
import { parseAmountCents } from "@/utils/amount";
import {
  handleOneTimeUse,
  handleSetPurpose,
  handleTopup,
  handleWithdraw,
} from "@/utils/cardActions";
import { renderMoney } from "@/utils/format";

function InlineForm({
  label,
  value,
  onChangeText,
  placeholder,
  amount,
  confirmLabel,
  confirmVariant,
  confirmDisabled,
  loading,
  onCancel,
  onConfirm,
}: {
  label: string;
  value: string;
  onChangeText: (value: string) => void;
  placeholder: string;
  amount?: boolean;
  confirmLabel: string;
  confirmVariant?: ButtonProps["variant"];
  confirmDisabled?: boolean;
  loading?: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  return (
    <FormSection style={{ marginBottom: 28 }}>
      <FormField
        label={label}
        accessibilityLabel={label}
        prefix={amount ? "$" : undefined}
        placeholder={placeholder}
        keyboardType={amount ? "decimal-pad" : "default"}
        value={value}
        onChangeText={onChangeText}
        autoFocus
      />
      <View style={{ flexDirection: "row", gap: 10 }}>
        <Button
          variant="secondary"
          style={{ flex: 1 }}
          onPress={onCancel}
          disabled={loading}
        >
          Cancel
        </Button>
        <Button
          variant={confirmVariant}
          style={{ flex: 1 }}
          onPress={onConfirm}
          loading={loading}
          disabled={confirmDisabled}
        >
          {confirmLabel}
        </Button>
      </View>
    </FormSection>
  );
}

export default function ManageGrantPage() {
  const { id: grantId } = useLocalSearchParams<{ id: string }>();
  const fullGrantId = grantId.startsWith("cdg_") ? grantId : `cdg_${grantId}`;
  const { bottom } = useSafeAreaInsets();
  const { isOnline } = useOffline();
  const hcb = useClient();
  const { mutate } = useSWRConfig();

  const grantKey = `card_grants/${fullGrantId}?expand=balance_cents`;
  const { data: grantCard, error } = useOfflineSWR<GrantCardType>(grantKey);
  const { data: user } = useOfflineSWR<User>(`user`);
  const { data: card } = useOfflineSWR<Card>(
    grantCard?.card_id ? `cards/${grantCard.card_id}` : null,
  );
  const { data: organization } = useOfflineSWR<OrganizationExpanded>(
    card?.organization?.id
      ? `organizations/${card.organization.id}?expand=users`
      : null,
  );

  const grantPolicy = grantCard
    ? new CardGrantPolicy(user ?? null, grantCard, organization ?? null)
    : null;

  const [expanded, setExpanded] = useState<
    "topup" | "withdraw" | "purpose" | null
  >(null);
  const [topupAmount, setTopupAmount] = useState("");
  const [isToppingUp, setIsToppingUp] = useState(false);
  const [withdrawAmount, setWithdrawAmount] = useState("");
  const [isWithdrawing, setIsWithdrawing] = useState(false);
  const [purposeText, setPurposeText] = useState("");
  const [isSettingPurpose, setIsSettingPurpose] = useState(false);
  const [isOneTimeUse, setIsOneTimeUse] = useState(false);

  // handlers close their "modal" on success — collapse the inline form
  const collapse = (show: boolean) => {
    if (!show) setExpanded(null);
  };

  const isValidAmount = (value: string) => (parseAmountCents(value) ?? 0) > 0;

  // action handlers revalidate the bare card_grants key; this screen reads
  // the expanded one
  const reloadGrant = () => mutate(grantKey);

  if (!grantCard) {
    return (
      <View style={{ flex: 1, justifyContent: "center" }}>
        {error || !isOnline ? (
          <LoadFailed what="this grant" onRetry={() => reloadGrant()} />
        ) : (
          <ActivityIndicator />
        )}
      </View>
    );
  }

  const canTopup =
    grantPolicy?.topup() &&
    card?.status !== "canceled" &&
    card?.status !== "expired";
  const canWithdraw = grantPolicy?.withdraw() && card?.status !== "canceled";
  const canToggleOneTimeUse = grantPolicy?.toggleOneTimeUse();
  const canEditPurpose = grantPolicy?.editPurpose();

  return (
    <KeyboardAvoidingView
      style={{ flex: 1 }}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <ScrollView
        contentInsetAdjustmentBehavior="automatic"
        contentContainerStyle={{
          padding: screenPadding,
          paddingBottom: bottom + 24,
        }}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        <View style={{ alignItems: "center", marginBottom: 20 }}>
          <Text style={{ fontSize: 15, color: palette.muted }}>
            Balance remaining
          </Text>
          <Text
            numberOfLines={1}
            adjustsFontSizeToFit
            minimumFontScale={0.5}
            style={typography.display}
          >
            {renderMoney(grantCard.balance_cents)}
          </Text>
          <Text
            style={{
              fontSize: 15,
              color: palette.muted,
              fontVariant: ["tabular-nums"],
            }}
          >
            of {renderMoney(grantCard.amount_cents)} granted
          </Text>
        </View>

        {expanded === "topup" ? (
          <InlineForm
            label="Amount to add"
            value={topupAmount}
            onChangeText={setTopupAmount}
            placeholder="500.00"
            amount
            confirmLabel="Top up"
            confirmVariant="green"
            confirmDisabled={!isValidAmount(topupAmount)}
            loading={isToppingUp}
            onCancel={() => {
              setTopupAmount("");
              setExpanded(null);
            }}
            onConfirm={() =>
              handleTopup(
                topupAmount,
                card as Card,
                fullGrantId,
                setIsToppingUp,
                setTopupAmount,
                collapse,
                mutate,
                hcb,
              ).then(reloadGrant)
            }
          />
        ) : expanded === "withdraw" ? (
          <InlineForm
            label="Amount to withdraw"
            value={withdrawAmount}
            onChangeText={setWithdrawAmount}
            placeholder="500.00"
            amount
            confirmLabel="Withdraw"
            confirmDisabled={!isValidAmount(withdrawAmount)}
            loading={isWithdrawing}
            onCancel={() => {
              setWithdrawAmount("");
              setExpanded(null);
            }}
            onConfirm={() =>
              handleWithdraw(
                withdrawAmount,
                card as Card,
                fullGrantId,
                setIsWithdrawing,
                setWithdrawAmount,
                collapse,
                mutate,
                hcb,
              ).then(reloadGrant)
            }
          />
        ) : (
          (canTopup || canWithdraw) && (
            <View style={{ flexDirection: "row", gap: 10, marginBottom: 28 }}>
              {canTopup && (
                <Button
                  variant="green"
                  style={{ flex: 1 }}
                  onPress={() => setExpanded("topup")}
                >
                  Top up
                </Button>
              )}
              {canWithdraw && (
                <Button
                  variant="secondary"
                  style={{ flex: 1 }}
                  onPress={() => setExpanded("withdraw")}
                >
                  Withdraw
                </Button>
              )}
            </View>
          )
        )}

        {expanded === "purpose" && (
          <InlineForm
            label="Purpose"
            value={purposeText}
            onChangeText={setPurposeText}
            placeholder="What should this grant be spent on?"
            confirmLabel="Save"
            confirmDisabled={!purposeText.trim()}
            loading={isSettingPurpose}
            onCancel={() => {
              setPurposeText("");
              setExpanded(null);
            }}
            onConfirm={() =>
              handleSetPurpose(
                card as Card,
                setIsSettingPurpose,
                setPurposeText,
                collapse,
                mutate,
                hcb,
                fullGrantId,
                purposeText,
              ).then(reloadGrant)
            }
          />
        )}

        {(canToggleOneTimeUse || canEditPurpose) && (
          <ListSection title="Settings" style={{ marginBottom: 28 }}>
            {canEditPurpose && expanded !== "purpose" && (
              <ListRow
                title={grantCard.purpose ? "Purpose" : "Set a purpose"}
                subtitle={
                  grantCard.purpose ||
                  "Describe what this grant should be spent on"
                }
                accessibilityHint="Edits what this grant should be spent on"
                onPress={() => {
                  setPurposeText(grantCard.purpose ?? "");
                  setExpanded("purpose");
                }}
              />
            )}
            {canToggleOneTimeUse && (
              <ListRow
                title="One-time use"
                subtitle="Cancel this grant after its next purchase"
                trailing={
                  <Switch
                    accessibilityLabel="One-time use"
                    value={grantCard.one_time_use}
                    disabled={isOneTimeUse}
                    trackColor={{ true: palette.green }}
                    onValueChange={() =>
                      handleOneTimeUse(
                        card as Card,
                        setIsOneTimeUse,
                        mutate,
                        hcb,
                        fullGrantId,
                        grantCard,
                      ).then(reloadGrant)
                    }
                  />
                }
              />
            )}
          </ListSection>
        )}

        <TransactionDetails
          title="Details"
          details={grantDetails(grantCard, true).filter(
            ({ label }) =>
              !(label === "Purpose" && canEditPurpose) &&
              !(label === "One-time use" && canToggleOneTimeUse),
          )}
        />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
