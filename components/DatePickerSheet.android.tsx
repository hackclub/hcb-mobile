import { DateTimePicker } from "@expo/ui/community/datetime-picker";
import { useEffect, useState } from "react";
import { Keyboard } from "react-native";

import { palette } from "@/styles/theme";
import { DatePickerSheetProps, openingState } from "@/utils/datePicker";
import { toDateParam } from "@/utils/transactionFilters";

/** Picks a day in Android's own Material dialog. */
export default function DatePickerSheet(props: DatePickerSheetProps) {
  const { open } = props;

  useEffect(() => {
    if (open) Keyboard.dismiss();
  }, [open]);

  return open ? <Dialog {...props} /> : null;
}

function Dialog(props: DatePickerSheetProps) {
  const { onSelect, onClose } = props;
  const [{ date, minimumDate, maximumDate }] = useState(() =>
    openingState(props),
  );
  // The Material picker works in UTC days. Without converting both ways, the
  // picked day is off by one in most time zones.
  const [utcDate] = useState(
    () =>
      new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate())),
  );

  return (
    <DateTimePicker
      value={utcDate}
      mode="date"
      presentation="dialog"
      minimumDate={minimumDate}
      maximumDate={maximumDate}
      accentColor={palette.primary}
      onValueChange={(_event, picked) => {
        onSelect(
          toDateParam(
            new Date(
              picked.getUTCFullYear(),
              picked.getUTCMonth(),
              picked.getUTCDate(),
            ),
          ),
        );
        onClose();
      }}
      onDismiss={onClose}
    />
  );
}
