import { Ionicons } from "@expo/vector-icons";
import { useTheme } from "expo-router/react-navigation";
import { Fragment, useEffect, useRef, useState } from "react";
import { Keyboard, Modal, ScrollView, View } from "react-native";

import Button from "@/components/Button";
import { Text } from "@/components/Text";
import { ListSeparator } from "@/components/ui/List";
import { useIsDark } from "@/lib/useColorScheme";
import { useLargeText } from "@/lib/useLargeText";
import {
  cardBorderColor,
  palette,
  radii,
  readableTextColor,
  typography,
} from "@/styles/theme";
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
  const largeText = useLargeText();

  return (
    <View
      accessible
      style={{
        flexDirection: largeText ? "column" : "row",
        justifyContent: "space-between",
        columnGap: 16,
        rowGap: 2,
        paddingHorizontal: 14,
        paddingVertical: 12,
      }}
    >
      <Text style={{ color: palette.muted, fontSize: 15 }}>{label}</Text>
      <Text
        style={{
          flex: largeText ? undefined : 1,
          textAlign: largeText ? "left" : "right",
          fontSize: 15,
          fontWeight: "500",
        }}
      >
        {value}
      </Text>
    </View>
  );
}

function ReviewRows({ rows }: { rows: { label: string; value?: string }[] }) {
  const { colors: themeColors } = useTheme();
  const filled = rows.filter((row) => row.value);
  if (filled.length === 0) return null;

  return (
    <View
      style={{
        backgroundColor: themeColors.background,
        borderRadius: radii.md,
        borderCurve: "continuous",
      }}
    >
      {filled.map(({ label, value }, index) => (
        <Fragment key={label}>
          {index > 0 && <ListSeparator inset={14} />}
          <ReviewRow label={label} value={value ?? ""} />
        </Fragment>
      ))}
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
              borderCurve: "continuous",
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
              style={[typography.headline, { textAlign: "center" }]}
            >
              {shown.title}
            </Text>

            <ScrollView
              style={{ flexGrow: 0, flexShrink: 1 }}
              contentContainerStyle={{ gap: 16 }}
            >
              <Text
                accessibilityLabel={`Amount, ${shown.amount}`}
                adjustsFontSizeToFit
                numberOfLines={1}
                style={[typography.display, { textAlign: "center" }]}
              >
                {shown.amount}
              </Text>
              <ReviewRows
                rows={[
                  { label: "To", value: shown.recipient },
                  {
                    label: "Account",
                    value: account ? `Ending in ${account}` : undefined,
                  },
                ]}
              />
              <View
                style={{
                  flexDirection: "row",
                  gap: 10,
                  paddingHorizontal: 4,
                }}
              >
                <Ionicons
                  name={
                    shown.irreversible ? "alert-circle" : "information-circle"
                  }
                  size={20}
                  color={readableTextColor(
                    shown.irreversible ? palette.orange : palette.blue,
                    isDark,
                  )}
                />
                <Text style={{ flex: 1, fontSize: 15, lineHeight: 20 }}>
                  {shown.note}
                </Text>
              </View>
              <ReviewRows rows={shown.rows ?? []} />
            </ScrollView>

            <View style={{ gap: 6 }}>
              <Button variant="green" onPress={handleConfirm}>
                {shown.confirmLabel}
              </Button>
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
