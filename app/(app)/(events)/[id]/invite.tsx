import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { KeyboardAvoidingView, Platform, ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import useSWRMutation from "swr/mutation";

import Button from "@/components/Button";
import KeyboardDoneBar from "@/components/KeyboardDoneBar";
import {
  Field,
  FormField,
  FormSection,
  ToggleField,
} from "@/components/organizations/transfer/TransferFormUI";
import { Text } from "@/components/Text";
import SegmentedControl from "@/components/ui/SegmentedControl";
import { parseApiError, showAlert } from "@/lib/alertUtils";
import useClient from "@/lib/client";
import { OrganizerPositionRole } from "@/lib/types/OrganizerPosition";
import { palette, screenPadding } from "@/styles/theme";
import { parseAmountCents } from "@/utils/amount";

const ALLOWANCE_ACCESSORY_ID = "invite-allowance";

const ROLES: { key: OrganizerPositionRole; label: string }[] = [
  { key: "reader", label: "Reader" },
  { key: "member", label: "Member" },
  { key: "manager", label: "Manager" },
];

const ROLE_DESCRIPTIONS: Record<OrganizerPositionRole, string> = {
  reader: "Can view the organization, but not change anything.",
  member: "Can view finances and use cards, but not transfer money.",
  manager: "Can do everything in the organization.",
};

export default function InvitePage() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { bottom } = useSafeAreaInsets();
  const hcb = useClient();

  const [email, setEmail] = useState("");
  const [emailError, setEmailError] = useState("");
  const [role, setRole] = useState<OrganizerPositionRole>("member");
  const [spendingControls, setSpendingControls] = useState(false);
  const [initialAmount, setInitialAmount] = useState("");
  const [amountError, setAmountError] = useState("");

  // Left blank means no starting allowance, as the "0.00" placeholder shows.
  const allowanceText = initialAmount.trim() || "0";

  const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

  const validate = () => {
    let valid = true;

    if (!email.trim()) {
      setEmailError("Email is required.");
      valid = false;
    } else if (!EMAIL_RE.test(email.trim())) {
      setEmailError("Enter a valid email address.");
      valid = false;
    } else {
      setEmailError("");
    }

    if (role === "member" && spendingControls) {
      if (parseAmountCents(allowanceText) === null) {
        setAmountError("Enter a valid amount (0 or more).");
        valid = false;
      } else {
        setAmountError("");
      }
    } else {
      setAmountError("");
    }

    return valid;
  };

  const { trigger: sendInvite, isMutating } = useSWRMutation(
    `organizations/${id}/invitations`,
    async () => {
      const body: Record<string, unknown> = { email: email.trim(), role };
      if (role === "member" && spendingControls) {
        body.enable_spending_controls = true;
        body.initial_control_allowance_amount = (
          (parseAmountCents(allowanceText) ?? 0) / 100
        ).toFixed(2);
      }
      return hcb.post(`organizations/${id}/invitations`, { json: body }).json();
    },
    {
      onSuccess: () => router.back(),
      onError: async (err) => {
        showAlert(
          "Failed to send invite",
          await parseApiError(err, "Please try again."),
        );
      },
    },
  );

  return (
    <KeyboardAvoidingView
      style={{ flex: 1 }}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <ScrollView
        contentContainerStyle={{
          paddingHorizontal: screenPadding,
          paddingTop: 8,
          paddingBottom: bottom + 24,
          gap: 20,
        }}
        keyboardShouldPersistTaps="handled"
      >
        <FormSection>
          <FormField
            label="Email"
            placeholder="teammate@example.com"
            value={email}
            onChangeText={(v) => {
              setEmail(v);
              if (emailError) setEmailError("");
            }}
            error={emailError}
            autoCapitalize="none"
            keyboardType="email-address"
            autoCorrect={false}
          />
          <Field label="Role">
            <SegmentedControl
              accessibilityLabel="Role"
              options={ROLES}
              value={role}
              onChange={setRole}
            />
            <Text
              style={{ color: palette.muted, fontSize: 13, lineHeight: 18 }}
            >
              {ROLE_DESCRIPTIONS[role]}
            </Text>
          </Field>
        </FormSection>

        {role === "member" && (
          <FormSection>
            <ToggleField
              label="Spending controls"
              description="Limit how much this member can spend."
              value={spendingControls}
              onValueChange={(v) => {
                setSpendingControls(v);
                if (!v) setAmountError("");
              }}
            />
            {spendingControls && (
              <View>
                <FormField
                  label="Initial allowance"
                  prefix="$"
                  placeholder="0.00"
                  value={initialAmount}
                  onChangeText={(v) => {
                    setInitialAmount(v);
                    if (amountError) setAmountError("");
                  }}
                  error={amountError}
                  keyboardType="decimal-pad"
                  inputAccessoryViewID={ALLOWANCE_ACCESSORY_ID}
                />
                <KeyboardDoneBar nativeID={ALLOWANCE_ACCESSORY_ID} />
              </View>
            )}
          </FormSection>
        )}

        <Button
          variant="green"
          loading={isMutating}
          disabled={!email.trim()}
          onPress={() => {
            if (validate()) sendInvite();
          }}
        >
          Send invite
        </Button>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
