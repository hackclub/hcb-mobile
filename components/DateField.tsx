import { DateTimePicker } from "@expo/ui/community/datetime-picker";
import { Ionicons } from "@expo/vector-icons";
import { useTheme } from "expo-router/react-navigation";
import { Platform, Pressable, View } from "react-native";

import { Text } from "@/components/Text";
import { useIsDark } from "@/lib/useColorScheme";
import { palette } from "@/styles/theme";
import {
  formatDateParam,
  fromDateParam,
  toDateParam,
} from "@/utils/transactionFilters";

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

interface DateFieldProps {
  label: string;
  /** YYYY-MM-DD, or undefined when no date is set. */
  value: string | undefined;
  onChange: (value: string | undefined) => void;
  minimumDate?: Date;
  maximumDate?: Date;
  /** Whether the picker is showing. */
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

/**
 * An optional date. Tapping the row shows a calendar: expanded under the row on
 * iOS, and in a dialog on Android.
 */
export default function DateField({
  label,
  value,
  onChange,
  minimumDate,
  maximumDate,
  open,
  onOpenChange,
}: DateFieldProps) {
  const { colors: themeColors } = useTheme();
  const isDark = useIsDark();

  const selected = value ? fromDateParam(value) : (maximumDate ?? new Date());

  const handlePress = () => {
    // The iOS calendar always has a day selected and doesn't report a tap on
    // it, so fill that day in up front to match what the calendar shows.
    if (!open && !value && Platform.OS === "ios") {
      onChange(toDateParam(selected));
    }
    onOpenChange(!open);
  };

  return (
    <View>
      <View style={{ flexDirection: "row", alignItems: "center" }}>
        <Pressable
          onPress={handlePress}
          accessibilityRole="button"
          accessibilityLabel={`${label} date`}
          accessibilityValue={{ text: value ? formatDateParam(value) : "Any" }}
          accessibilityState={{ expanded: open }}
          style={({ pressed }) => ({
            flex: 1,
            flexDirection: "row",
            justifyContent: "space-between",
            alignItems: "center",
            alignContent: "center",
            flexWrap: "wrap",
            columnGap: 12,
            minHeight: 50,
            paddingHorizontal: 16,
            paddingVertical: 12,
            opacity: pressed ? 0.6 : 1,
          })}
        >
          <Text style={{ color: themeColors.text }}>{label}</Text>
          <Text
            style={{
              color: open
                ? palette.blue
                : value
                  ? themeColors.text
                  : palette.muted,
            }}
          >
            {value ? formatDateParam(value) : "Any"}
          </Text>
        </Pressable>
        {value && (
          <Pressable
            onPress={() => {
              onChange(undefined);
              onOpenChange(false);
            }}
            hitSlop={8}
            accessibilityRole="button"
            accessibilityLabel={`Clear ${label.toLowerCase()} date`}
            style={({ pressed }) => ({
              paddingRight: 16,
              opacity: pressed ? 0.6 : 1,
            })}
          >
            <Ionicons name="close-circle" size={18} color={palette.muted} />
          </Pressable>
        )}
      </View>
      {open && (
        <DateTimePicker
          value={toPickerDate(selected)}
          mode="date"
          display="inline"
          presentation="dialog"
          minimumDate={minimumDate}
          maximumDate={maximumDate}
          accentColor={palette.blue}
          themeVariant={isDark ? "dark" : "light"}
          onValueChange={(_event, date) => {
            onChange(toDateParam(fromPickerDate(date)));
            if (Platform.OS === "android") onOpenChange(false);
          }}
          onDismiss={() => onOpenChange(false)}
          style={
            Platform.OS === "ios"
              ? { marginHorizontal: 8, marginBottom: 8 }
              : undefined
          }
        />
      )}
    </View>
  );
}
