import { Ionicons } from "@expo/vector-icons";
import { useTheme } from "expo-router/react-navigation";
import { useState } from "react";
import { Pressable, View } from "react-native";

import DatePickerDialog from "@/components/DatePickerDialog";
import { Text } from "@/components/Text";
import { useIsDark } from "@/lib/useColorScheme";
import { subTextColor } from "@/styles/theme";
import { formatDateParam } from "@/utils/transactionFilters";

interface DateFieldProps {
  label: string;
  /** YYYY-MM-DD, or undefined when no date is set. */
  value: string | undefined;
  onChange: (value: string | undefined) => void;
  /** The day the picker starts on when no date is set. */
  initialDate?: Date;
  minimumDate?: Date;
  maximumDate?: Date;
}

/** An optional date, as a row that opens a calendar. */
export default function DateField({
  label,
  value,
  onChange,
  initialDate,
  minimumDate,
  maximumDate,
}: DateFieldProps) {
  const [open, setOpen] = useState(false);
  const { colors: themeColors } = useTheme();
  const isDark = useIsDark();
  const subColor = subTextColor(isDark);

  return (
    <View>
      <View style={{ flexDirection: "row", alignItems: "center" }}>
        <Pressable
          onPress={() => setOpen(true)}
          accessibilityRole="button"
          accessibilityLabel={`${label} date`}
          accessibilityValue={{ text: value ? formatDateParam(value) : "Any" }}
          style={({ pressed }) => ({
            flex: 1,
            flexDirection: "row",
            justifyContent: "space-between",
            paddingHorizontal: 14,
            paddingVertical: 12,
            opacity: pressed ? 0.6 : 1,
          })}
        >
          <Text style={{ color: themeColors.text, fontSize: 15 }}>{label}</Text>
          <Text
            style={{
              color: value ? themeColors.text : subColor,
              fontSize: 15,
            }}
          >
            {value ? formatDateParam(value) : "Any"}
          </Text>
        </Pressable>
        {value && (
          <Pressable
            onPress={() => onChange(undefined)}
            hitSlop={8}
            accessibilityRole="button"
            accessibilityLabel={`Clear ${label.toLowerCase()} date`}
            style={({ pressed }) => ({
              paddingRight: 14,
              opacity: pressed ? 0.6 : 1,
            })}
          >
            <Ionicons name="close-circle" size={18} color={subColor} />
          </Pressable>
        )}
      </View>
      <DatePickerDialog
        open={open}
        title={label}
        value={value}
        initialDate={initialDate}
        minimumDate={minimumDate}
        maximumDate={maximumDate}
        onSelect={onChange}
        onClose={() => setOpen(false)}
      />
    </View>
  );
}
