import {
  BottomSheet,
  Button,
  DatePicker,
  Group,
  Host,
  HStack,
  Spacer,
  Text,
  VStack,
  ZStack,
} from "@expo/ui/swift-ui";
import {
  accessibilityAddTraits,
  datePickerStyle,
  font,
  padding,
  presentationBackground,
  presentationDragIndicator,
  tint,
} from "@expo/ui/swift-ui/modifiers";
import { useEffect, useState } from "react";
import { Keyboard } from "react-native";

import { useIsDark } from "@/lib/useColorScheme";
import { palette } from "@/styles/theme";
import { DatePickerSheetProps, openingState } from "@/utils/datePicker";
import { toDateParam } from "@/utils/transactionFilters";

/**
 * Picks a day in the system's own sheet and date picker. Android's version is
 * its Material dialog. Nothing changes until it's confirmed.
 */
export default function DatePickerSheet(props: DatePickerSheetProps) {
  const { open } = props;
  // Stays until the sheet has finished sliding away.
  const [mounted, setMounted] = useState(false);

  // A keyboard that's still closing when the sheet opens comes back once the
  // sheet is gone, so wait for it. The timeout is in case its event never comes.
  useEffect(() => {
    if (!open || mounted) return;
    const show = () => setMounted(true);
    if (!Keyboard.isVisible()) {
      show();
      return;
    }
    const hidden = Keyboard.addListener("keyboardDidHide", show);
    const timeout = setTimeout(show, 600);
    Keyboard.dismiss();
    return () => {
      hidden.remove();
      clearTimeout(timeout);
    };
  }, [open, mounted]);

  return mounted ? (
    <Sheet {...props} onDismissed={() => setMounted(false)} />
  ) : null;
}

function Sheet({
  onDismissed,
  ...props
}: DatePickerSheetProps & { onDismissed: () => void }) {
  const { open, title, display, onSelect, onClose } = props;
  const isDark = useIsDark();
  const [{ date: openingDate, minimumDate, maximumDate }] = useState(() =>
    openingState(props),
  );
  // The picker doesn't report a tap on the day it starts on, so start from that
  // day here too: "Done" always gives the day that's showing.
  const [date, setDate] = useState(openingDate);

  return (
    <Host style={{ position: "absolute", width: 1, height: 1 }}>
      <BottomSheet
        isPresented={open}
        onIsPresentedChange={(isPresented) => {
          if (!isPresented) onClose();
        }}
        onDismiss={onDismissed}
        fitToContents
      >
        <Group
          modifiers={[
            presentationDragIndicator("visible"),
            // Solid, or the colors of the screen behind show through.
            presentationBackground(isDark ? palette.darkless : "#ffffff"),
            tint(palette.primary),
          ]}
        >
          <VStack
            spacing={12}
            modifiers={[padding({ top: 24, bottom: 8, horizontal: 16 })]}
          >
            <ZStack>
              <Text
                modifiers={[
                  font({ size: 17, weight: "semibold" }),
                  accessibilityAddTraits(["isHeader"]),
                ]}
              >
                {title}
              </Text>
              <HStack>
                <Button label="Cancel" role="cancel" onPress={onClose} />
                <Spacer />
                <Button
                  label="Done"
                  onPress={() => {
                    onSelect(toDateParam(date));
                    onClose();
                  }}
                  modifiers={[font({ size: 17, weight: "semibold" })]}
                />
              </HStack>
            </ZStack>
            <DatePicker
              selection={date}
              range={
                minimumDate || maximumDate
                  ? { start: minimumDate, end: maximumDate }
                  : undefined
              }
              onDateChange={setDate}
              modifiers={[
                datePickerStyle(display === "wheels" ? "wheel" : "graphical"),
              ]}
            />
          </VStack>
        </Group>
      </BottomSheet>
    </Host>
  );
}
