import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { KeyboardAvoidingView, Platform, ScrollView } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useSWRConfig } from "swr";

import Button from "@/components/Button";
import {
  FormField,
  FormSection,
} from "@/components/organizations/transfer/TransferFormUI";
import Callout from "@/components/ui/Callout";
import { parseApiError, showFailureAlert } from "@/lib/alertUtils";
import useClient from "@/lib/client";
import { toast } from "@/lib/toast";
import { palette, screenPadding } from "@/styles/theme";

export default function RemoveMemberPage() {
  const { id, positionId, name, self } = useLocalSearchParams<{
    id: string;
    positionId: string;
    name: string;
    self?: string;
  }>();
  const hcb = useClient();
  const { bottom } = useSafeAreaInsets();
  const { mutate } = useSWRConfig();

  const isSelf = self === "1";
  const [reason, setReason] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const submit = async () => {
    const trimmed = reason.trim();
    if (!trimmed) {
      toast.warning(
        "Reason required",
        isSelf
          ? "Tell HCB why you're leaving."
          : `Tell HCB why ${name} should lose access.`,
      );
      return;
    }
    setSubmitting(true);
    try {
      await hcb.post(`organizer_positions/${positionId}/removal_request`, {
        json: { reason: trimmed },
      });
      await mutate(
        (key) =>
          typeof key === "string" &&
          key.startsWith(`organizer_positions?organization_id=${id}`),
      );
      toast.success("Removal requested", "HCB will review this request.");
      router.back();
    } catch (error) {
      showFailureAlert(
        "Failed to request removal",
        await parseApiError(error, "Please try again."),
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    // No backgroundColor: this is a formSheet with a systemMaterial header, so
    // an opaque fill defeats the native sheet translucency.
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
        showsVerticalScrollIndicator={false}
      >
        <Callout
          title={isSelf ? "Leaving this organization" : `Removing ${name}`}
          color={palette.orange}
          icon="alert-circle-outline"
        >
          {isSelf
            ? "You keep access until HCB approves this request."
            : `${name} keeps access until HCB approves this request.`}
        </Callout>

        <FormSection>
          <FormField
            label={isSelf ? "Reason for leaving" : "Reason for removal"}
            description={
              isSelf
                ? "Tell HCB why you're leaving."
                : `Tell HCB why ${name} should lose access.`
            }
            value={reason}
            onChangeText={setReason}
            placeholder={
              isSelf
                ? "I'm no longer involved with this organization"
                : "They've graduated and are no longer involved"
            }
            multiline
            numberOfLines={4}
            style={{ minHeight: 88, textAlignVertical: "top" }}
          />
        </FormSection>

        <Button
          variant="error"
          onPress={submit}
          loading={submitting}
          disabled={!reason.trim()}
        >
          {isSelf ? "Request to leave" : "Request removal"}
        </Button>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
