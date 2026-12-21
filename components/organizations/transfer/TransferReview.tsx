import { useTheme } from "expo-router/react-navigation";
import { useEffect, useRef, useState } from "react";
import { Keyboard, Modal, ScrollView, View } from "react-native";

import Button from "@/components/Button";
import { Text } from "@/components/Text";
import { useIsDark } from "@/lib/useColorScheme";
import { cardBorderColor, palette, radii } from "@/styles/theme";
import { renderMoney } from "@/utils/format";

export type TransferReviewDetails = {
  title: string;
  /** Build this from the cents that will be sent, not from the typed text. */
  amount: string;
  recipient: string;
  /** The full account number. Only its last four characters are displayed. */
  accountNumber?: string;
  /** Extra details to check. Rows without a value are skipped. */
  rows?: { label: string; value?: string }[];
  /** What happens after sending, e.g. that it can't be undone. */
  note: string;
  irreversible?: boolean;
  confirmLabel: string;
};

/** Formats an amount for review, naming the currency when it isn't dollars. */
export function reviewAmount(cents: number, currency = "USD") {
  if (currency === "USD") return renderMoney(cents);
  const value = (cents / 100).toLocaleString(undefined, {
    minimumFractionDigits: 2,
  });
  return `${value} ${currency}`;
}

function ReviewRow({ label, value }: { label: string; value: string }) {
  const { colors: themeColors } = useTheme();

  return (
    <View accessible style={{ gap: 2 }}>
      <Text style={{ color: themeColors.text, opacity: 0.7, fontSize: 13 }}>
        {label}
      </Text>
      <Text style={{ fontSize: 16, fontWeight: "600" }}>{value}</Text>
    </View>
  );
}

/**
 * The confirmation step every form that sends money goes through. The form's
 * button sets `review`, and only `onConfirm` may submit.
 */
export default function TransferReview({
  review,
  onCancel,
  onConfirm,
}: {
  review: TransferReviewDetails | null;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  const { colors: themeColors } = useTheme();
  const isDark = useIsDark();

  // Keep the last details on screen while the modal fades out.
  const [shown, setShown] = useState(review);
  if (review && review !== shown) setShown(review);

  // Armed once the review is on screen, and disarmed by the first confirm, so
  // a double tap can neither skip the review nor send the money twice.
  const armed = useRef(false);

  useEffect(() => {
    if (review) Keyboard.dismiss();
    else armed.current = false;
  }, [review]);

  const handleConfirm = () => {
    if (!armed.current) return;
    armed.current = false;
    onConfirm();
  };

  const account = shown?.accountNumber?.replace(/\s/g, "").slice(-4);

  return (
    <Modal
      visible={!!review}
      transparent
      animationType="fade"
      onRequestClose={onCancel}
      onShow={() => {
        armed.current = true;
      }}
    >
      <View
        style={{
          flex: 1,
          backgroundColor: "rgba(0, 0, 0, 0.5)",
          justifyContent: "center",
          alignItems: "center",
          paddingHorizontal: 20,
          paddingVertical: 60,
        }}
      >
        {shown ? (
          <View
            accessibilityViewIsModal
            style={{
              backgroundColor: themeColors.card,
              borderRadius: radii.xl,
              borderWidth: 1,
              borderColor: cardBorderColor(isDark),
              padding: 20,
              gap: 20,
              width: "100%",
              maxWidth: 400,
              maxHeight: "100%",
            }}
          >
            <Text
              accessibilityRole="header"
              style={{ fontSize: 20, fontWeight: "700" }}
            >
              {shown.title}
            </Text>

            <ScrollView
              style={{ flexGrow: 0, flexShrink: 1 }}
              contentContainerStyle={{ gap: 14 }}
            >
              <View accessible style={{ gap: 2 }}>
                <Text
                  style={{
                    color: themeColors.text,
                    opacity: 0.7,
                    fontSize: 13,
                  }}
                >
                  Amount
                </Text>
                <Text style={{ fontSize: 32, fontWeight: "700" }}>
                  {shown.amount}
                </Text>
              </View>
              <ReviewRow label="To" value={shown.recipient} />
              {account ? (
                <ReviewRow label="Account" value={`Ending in ${account}`} />
              ) : null}
              <View
                style={{
                  borderLeftWidth: 3,
                  borderLeftColor: shown.irreversible
                    ? palette.warning
                    : palette.info,
                  paddingLeft: 12,
                }}
              >
                <Text style={{ fontSize: 14, lineHeight: 20 }}>
                  {shown.note}
                </Text>
              </View>
              {shown.rows?.map(({ label, value }) =>
                value ? (
                  <ReviewRow key={label} label={label} value={value} />
                ) : null,
              )}
            </ScrollView>

            <View style={{ gap: 10 }}>
              <Button onPress={handleConfirm}>{shown.confirmLabel}</Button>
              <Button variant="ghost" onPress={onCancel}>
                Go back and edit
              </Button>
            </View>
          </View>
        ) : null}
      </View>
    </Modal>
  );
}
