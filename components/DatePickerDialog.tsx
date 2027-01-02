import { DateTimePicker } from "@expo/ui/community/datetime-picker";
import { useTheme } from "expo-router/react-navigation";
import { useEffect, useState } from "react";
import { Keyboard, Modal, Platform, View } from "react-native";

import Button from "@/components/Button";
import { Text } from "@/components/Text";
import { useIsDark } from "@/lib/useColorScheme";
import { cardBorderColor, palette, radii } from "@/styles/theme";
import { fromDateParam, toDateParam } from "@/utils/transactionFilters";

// Android's Material picker works in UTC days, while iOS's works in local ones.
// Without converting, the picked day is off by one in most time zones.
function toPickerDate(date: Date): Date {
  if (Platform.OS !== "android") return date;
  return new Date(
    Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()),
  );
}

function fromPickerDate(date: Date): Date {
  if (Platform.OS !== "android") return date;
  return new Date(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate());
}

interface DatePickerDialogProps {
  open: boolean;
  title: string;
  /** YYYY-MM-DD, or undefined when no date is set. */
  value: string | undefined;
  /** The day to start on when no date is set. */
  initialDate?: Date;
  minimumDate?: Date;
  maximumDate?: Date;
  /** Wheels are quicker for a day that's years away, like a date of birth. */
  display?: "calendar" | "wheels";
  /** Called only once the date is confirmed. */
  onSelect: (value: string) => void;
  onClose: () => void;
}

/**
 * Picks a day in a dialog: Android's own, and a matching one around the system
 * calendar or wheels on iOS, which has none. Nothing changes until it's
 * confirmed, so opening it just to look is safe.
 */
export default function DatePickerDialog(props: DatePickerDialogProps) {
  const { open, onClose } = props;

  useEffect(() => {
    if (open) Keyboard.dismiss();
  }, [open]);

  if (Platform.OS === "android") {
    return open ? <AndroidDialog {...props} /> : null;
  }

  return (
    <Modal
      visible={open}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      {open ? <IOSDialog {...props} /> : null}
    </Modal>
  );
}

function startingDate({
  value,
  initialDate = new Date(),
  minimumDate,
  maximumDate,
}: DatePickerDialogProps): Date {
  const date = value ? fromDateParam(value) : initialDate;
  if (minimumDate && date < minimumDate) return minimumDate;
  if (maximumDate && date > maximumDate) return maximumDate;
  return date;
}

function AndroidDialog(props: DatePickerDialogProps) {
  const { onSelect, onClose } = props;
  // Kept from when it opened: a change to any of these resets what's being
  // picked, and callers make new limits each time they render.
  const [{ date, minimumDate, maximumDate }] = useState(() => ({
    date: toPickerDate(startingDate(props)),
    minimumDate: props.minimumDate,
    maximumDate: props.maximumDate,
  }));

  return (
    <DateTimePicker
      value={date}
      mode="date"
      presentation="dialog"
      minimumDate={minimumDate}
      maximumDate={maximumDate}
      accentColor={palette.primary}
      onValueChange={(_event, picked) => {
        onSelect(toDateParam(fromPickerDate(picked)));
        onClose();
      }}
      onDismiss={onClose}
    />
  );
}

function IOSDialog(props: DatePickerDialogProps) {
  const { title, minimumDate, maximumDate, display, onSelect, onClose } = props;
  const { colors: themeColors } = useTheme();
  const isDark = useIsDark();
  // The picker doesn't report a tap on the day it starts on, so start from that
  // day here too: "Done" always gives the day that's showing.
  const [date, setDate] = useState(() => startingDate(props));

  return (
    <View
      style={{
        flex: 1,
        backgroundColor: "rgba(0, 0, 0, 0.5)",
        justifyContent: "center",
        alignItems: "center",
        paddingHorizontal: 16,
      }}
    >
      <View
        accessibilityViewIsModal
        style={{
          backgroundColor: themeColors.card,
          borderRadius: radii.xl,
          borderWidth: 1,
          borderColor: cardBorderColor(isDark),
          // The system calendar needs 320 points, even on the smallest iPhone.
          paddingHorizontal: 10,
          paddingVertical: 20,
          gap: 12,
          width: "100%",
          maxWidth: 380,
        }}
      >
        <Text
          accessibilityRole="header"
          style={{ fontSize: 20, fontWeight: "700", paddingHorizontal: 10 }}
        >
          {title}
        </Text>
        <DateTimePicker
          value={date}
          mode="date"
          display={display === "wheels" ? "spinner" : "inline"}
          minimumDate={minimumDate}
          maximumDate={maximumDate}
          accentColor={palette.primary}
          themeVariant={isDark ? "dark" : "light"}
          onValueChange={(_event, picked) => setDate(picked)}
        />
        <View style={{ gap: 10, paddingHorizontal: 10 }}>
          <Button
            onPress={() => {
              onSelect(toDateParam(date));
              onClose();
            }}
          >
            Done
          </Button>
          <Button variant="ghost" onPress={onClose}>
            Cancel
          </Button>
        </View>
      </View>
    </View>
  );
}
