import { Ionicons } from "@expo/vector-icons";
import { useTheme } from "expo-router/react-navigation";
import { ReactNode, useState } from "react";
import {
  AccessibilityInfo,
  Pressable,
  StyleSheet,
  Switch,
  TextInput,
  TextInputProps,
  View,
  ViewStyle,
} from "react-native";

import Button from "@/components/Button";
import DatePickerDialog from "@/components/DatePickerDialog";
import { Text } from "@/components/Text";
import { useIsDark } from "@/lib/useColorScheme";
import {
  cardBorderColor,
  palette,
  placeholderColor,
  radii,
  readableTextColor,
} from "@/styles/theme";
import { formatDateParam } from "@/utils/transactionFilters";

/* -------------------------------------------------------------------------- */
/*  Section — a plain bold title above a card that groups its fields.          */
/* -------------------------------------------------------------------------- */

export function FormSection({
  title,
  children,
  style,
}: {
  title?: string;
  children: ReactNode;
  style?: ViewStyle;
}) {
  const { colors: themeColors } = useTheme();
  const isDark = useIsDark();

  return (
    <View style={style}>
      {title ? <Text style={styles.sectionTitle}>{title}</Text> : null}
      <View
        style={{
          backgroundColor: themeColors.card,
          borderRadius: radii.lg,
          borderWidth: 1,
          borderColor: cardBorderColor(isDark),
          padding: 16,
          gap: 16,
        }}
      >
        {children}
      </View>
    </View>
  );
}

/* -------------------------------------------------------------------------- */
/*  Field — label, optional description, and an inset input box.               */
/* -------------------------------------------------------------------------- */

type FormFieldProps = TextInputProps & {
  label: string;
  description?: string;
  optional?: boolean;
  prefix?: string;
  /** What's wrong with what they typed. Shown once they leave the field. */
  error?: string | null;
};

export function FormField({
  label,
  description,
  optional,
  prefix,
  error,
  style,
  ...inputProps
}: FormFieldProps) {
  const { colors: themeColors } = useTheme();
  const isDark = useIsDark();
  const [focused, setFocused] = useState(false);

  return (
    <View style={{ gap: 6 }}>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
        <Text style={[styles.label, { color: themeColors.text }]}>{label}</Text>
        {optional ? <Text style={styles.optional}>Optional</Text> : null}
      </View>
      {description ? (
        <Text style={styles.description}>{description}</Text>
      ) : null}
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          gap: 4,
          backgroundColor: themeColors.background,
          borderRadius: radii.md,
          borderWidth: 1,
          borderColor: focused ? themeColors.primary : cardBorderColor(isDark),
          paddingHorizontal: 14,
          paddingVertical: 11,
        }}
      >
        {prefix ? (
          <Text
            style={{ color: palette.muted, fontSize: 16, fontWeight: "500" }}
          >
            {prefix}
          </Text>
        ) : null}
        <TextInput
          {...inputProps}
          onFocus={(e) => {
            setFocused(true);
            inputProps.onFocus?.(e);
          }}
          onBlur={(e) => {
            setFocused(false);
            inputProps.onBlur?.(e);
          }}
          placeholderTextColor={placeholderColor(isDark)}
          style={[
            { color: themeColors.text, fontSize: 16, flex: 1, padding: 0 },
            style,
          ]}
        />
      </View>
      {error && !focused ? (
        <Text
          style={{
            color: readableTextColor(palette.red, isDark),
            fontSize: 13,
            lineHeight: 18,
          }}
        >
          {error}
        </Text>
      ) : null}
    </View>
  );
}

/* -------------------------------------------------------------------------- */
/*  Select field — looks like FormField but opens a picker on tap.             */
/* -------------------------------------------------------------------------- */

export function SelectField({
  label,
  description,
  value,
  placeholder,
  onPress,
}: {
  label: string;
  description?: string;
  value?: string;
  placeholder?: string;
  onPress: () => void;
}) {
  const { colors: themeColors } = useTheme();
  const isDark = useIsDark();

  return (
    <View style={{ gap: 6 }}>
      <Text style={[styles.label, { color: themeColors.text }]}>{label}</Text>
      {description ? (
        <Text style={styles.description}>{description}</Text>
      ) : null}
      <Pressable
        accessibilityRole="button"
        onPress={onPress}
        style={({ pressed }) => ({
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
          backgroundColor: themeColors.background,
          borderRadius: radii.md,
          borderWidth: 1,
          borderColor: cardBorderColor(isDark),
          paddingHorizontal: 14,
          paddingVertical: 12,
          opacity: pressed ? 0.7 : 1,
        })}
      >
        <Text
          style={{
            color: value ? themeColors.text : palette.muted,
            fontSize: 16,
          }}
        >
          {value || placeholder}
        </Text>
        <Ionicons name="chevron-down" size={18} color={palette.muted} />
      </Pressable>
    </View>
  );
}

/* -------------------------------------------------------------------------- */
/*  Date select field — looks like SelectField but opens a date picker.        */
/* -------------------------------------------------------------------------- */

export function DateSelectField({
  label,
  description,
  optional,
  value,
  onChange,
  ...picker
}: {
  label: string;
  description?: string;
  /** Lets the date be cleared again. */
  optional?: boolean;
  /** YYYY-MM-DD, or undefined when no date is set. */
  value: string | undefined;
  onChange: (value: string | undefined) => void;
} & Pick<
  React.ComponentProps<typeof DatePickerDialog>,
  "initialDate" | "minimumDate" | "maximumDate" | "display"
>) {
  const { colors: themeColors } = useTheme();
  const isDark = useIsDark();
  const [open, setOpen] = useState(false);

  return (
    <View style={{ gap: 6 }}>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
        <Text style={[styles.label, { color: themeColors.text }]}>{label}</Text>
        {optional ? <Text style={styles.optional}>Optional</Text> : null}
      </View>
      {description ? (
        <Text style={styles.description}>{description}</Text>
      ) : null}
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          backgroundColor: themeColors.background,
          borderRadius: radii.md,
          borderWidth: 1,
          borderColor: cardBorderColor(isDark),
        }}
      >
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={label}
          accessibilityValue={{
            text: value ? formatDateParam(value) : "No date selected",
          }}
          onPress={() => setOpen(true)}
          style={({ pressed }) => ({
            flex: 1,
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "space-between",
            paddingHorizontal: 14,
            paddingVertical: 12,
            opacity: pressed ? 0.7 : 1,
          })}
        >
          <Text
            style={{
              color: value ? themeColors.text : palette.muted,
              fontSize: 16,
            }}
          >
            {value ? formatDateParam(value) : "Select a date"}
          </Text>
          {optional && value ? null : (
            <Ionicons name="calendar-outline" size={18} color={palette.muted} />
          )}
        </Pressable>
        {optional && value ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Clear ${label.toLowerCase()}`}
            hitSlop={12}
            onPress={() => onChange(undefined)}
            style={({ pressed }) => ({
              paddingRight: 14,
              opacity: pressed ? 0.6 : 1,
            })}
          >
            <Ionicons name="close-circle" size={20} color={palette.muted} />
          </Pressable>
        ) : null}
      </View>
      <DatePickerDialog
        {...picker}
        open={open}
        title={label}
        value={value}
        onSelect={onChange}
        onClose={() => setOpen(false)}
      />
    </View>
  );
}

/* -------------------------------------------------------------------------- */
/*  Toggle field — label/description on the left, a Switch on the right.        */
/* -------------------------------------------------------------------------- */

export function ToggleField({
  label,
  description,
  value,
  onValueChange,
}: {
  label: string;
  description?: string;
  value: boolean;
  onValueChange: (value: boolean) => void;
}) {
  const { colors: themeColors } = useTheme();

  return (
    <View
      style={{
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        gap: 12,
      }}
    >
      <View style={{ flex: 1, gap: 4 }}>
        <Text style={[styles.label, { color: themeColors.text }]}>{label}</Text>
        {description ? (
          <Text style={styles.description}>{description}</Text>
        ) : null}
      </View>
      <Switch value={value} onValueChange={onValueChange} />
    </View>
  );
}

/* -------------------------------------------------------------------------- */
/*  Attach field — label/description on the left, an attach button on the      */
/*  right; once a file is picked it shows the filename with a remove button.    */
/* -------------------------------------------------------------------------- */

export function AttachField({
  label,
  description,
  fileName,
  onPress,
  onClear,
}: {
  label: string;
  description?: string;
  fileName?: string;
  onPress: () => void;
  onClear: () => void;
}) {
  const { colors: themeColors } = useTheme();
  const isDark = useIsDark();

  return (
    <View style={{ gap: 6 }}>
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 12,
        }}
      >
        <View style={{ flex: 1, gap: 4 }}>
          <Text style={[styles.label, { color: themeColors.text }]}>
            {label}
          </Text>
          {description ? (
            <Text style={styles.description}>{description}</Text>
          ) : null}
        </View>
        <Pressable
          accessibilityRole="button"
          onPress={onPress}
          style={({ pressed }) => ({
            flexDirection: "row",
            alignItems: "center",
            gap: 6,
            backgroundColor: themeColors.background,
            borderRadius: radii.md,
            borderWidth: 1,
            borderColor: cardBorderColor(isDark),
            paddingHorizontal: 14,
            paddingVertical: 10,
            opacity: pressed ? 0.7 : 1,
          })}
        >
          <Ionicons
            name="cloud-upload-outline"
            size={18}
            color={themeColors.text}
          />
          <Text
            style={{ color: themeColors.text, fontSize: 15, fontWeight: "600" }}
          >
            Attach file
          </Text>
        </Pressable>
      </View>
      {fileName ? (
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            gap: 8,
            backgroundColor: themeColors.background,
            borderRadius: radii.md,
            borderWidth: 1,
            borderColor: cardBorderColor(isDark),
            paddingHorizontal: 14,
            paddingVertical: 10,
          }}
        >
          <Ionicons name="document-outline" size={18} color={palette.muted} />
          <Text
            numberOfLines={1}
            style={{ color: themeColors.text, fontSize: 14, flex: 1 }}
          >
            {fileName}
          </Text>
          <Pressable
            onPress={onClear}
            hitSlop={12}
            accessibilityRole="button"
            accessibilityLabel="Remove file"
          >
            <Ionicons name="close-circle" size={20} color={palette.muted} />
          </Pressable>
        </View>
      ) : null}
    </View>
  );
}

/* -------------------------------------------------------------------------- */
/*  Read-only field — a non-editable value box (used for "From").              */
/* -------------------------------------------------------------------------- */

export function ReadOnlyField({
  label,
  value,
  secondary,
}: {
  label: string;
  value: string;
  secondary?: string;
}) {
  const { colors: themeColors } = useTheme();
  const isDark = useIsDark();
  return (
    <View style={{ gap: 6 }}>
      <Text style={[styles.label, { color: themeColors.text }]}>{label}</Text>
      <View
        style={{
          flexDirection: "row",
          flexWrap: "wrap",
          alignItems: "center",
          justifyContent: "space-between",
          columnGap: 12,
          backgroundColor: themeColors.background,
          borderRadius: radii.md,
          borderWidth: 1,
          borderColor: cardBorderColor(isDark),
          paddingHorizontal: 14,
          paddingVertical: 11,
        }}
      >
        <Text style={{ color: themeColors.text, fontSize: 16, flexShrink: 1 }}>
          {value}
        </Text>
        {secondary ? (
          <Text style={{ color: palette.muted, fontSize: 15 }}>
            {secondary}
          </Text>
        ) : null}
      </View>
    </View>
  );
}

/* -------------------------------------------------------------------------- */
/*  Info callout — tinted box with icon, title and bullet points.             */
/* -------------------------------------------------------------------------- */

export function InfoCallout({
  title,
  points,
  color = palette.info,
  icon = "information-circle",
}: {
  title: string;
  points: ReactNode[];
  color?: string;
  icon?: React.ComponentProps<typeof Ionicons>["name"];
}) {
  return (
    <View
      style={{
        backgroundColor: color + "14",
        borderRadius: radii.lg,
        borderWidth: 1,
        borderColor: color + "40",
        padding: 14,
        gap: 10,
      }}
    >
      <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
        <Ionicons name={icon} size={18} color={color} />
        <Text style={{ color, fontSize: 15, fontWeight: "700" }}>{title}</Text>
      </View>
      <View style={{ gap: 6 }}>
        {points.map((point, index) => (
          <View key={index} style={{ flexDirection: "row", gap: 8 }}>
            <Text style={{ color, fontSize: 14, lineHeight: 20 }}>•</Text>
            <Text
              style={{
                color: palette.muted,
                fontSize: 14,
                lineHeight: 20,
                flex: 1,
              }}
            >
              {point}
            </Text>
          </View>
        ))}
      </View>
    </View>
  );
}

/* -------------------------------------------------------------------------- */
/*  Notice callout — card with a colored title, a paragraph body, and an       */
/*  optional muted footer section (e.g. "this requirement is waived …").        */
/* -------------------------------------------------------------------------- */

export function NoticeCallout({
  title,
  children,
  footer,
  color = palette.info,
  icon = "information-circle-outline",
}: {
  title: string;
  children: ReactNode;
  footer?: ReactNode;
  color?: string;
  icon?: React.ComponentProps<typeof Ionicons>["name"];
}) {
  const { colors: themeColors } = useTheme();
  const isDark = useIsDark();

  return (
    <View
      style={{
        borderRadius: radii.lg,
        borderWidth: 1,
        borderColor: cardBorderColor(isDark),
        backgroundColor: themeColors.card,
        overflow: "hidden",
      }}
    >
      <View style={{ padding: 16, gap: 10 }}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
          <Ionicons name={icon} size={20} color={color} />
          <Text style={{ flex: 1, color, fontSize: 17, fontWeight: "700" }}>
            {title}
          </Text>
        </View>
        <Text style={{ color: themeColors.text, fontSize: 15, lineHeight: 22 }}>
          {children}
        </Text>
      </View>
      {footer ? (
        <View
          style={{
            paddingHorizontal: 16,
            paddingVertical: 14,
            borderTopWidth: 1,
            borderTopColor: cardBorderColor(isDark),
            backgroundColor: isDark
              ? "rgba(255,255,255,0.04)"
              : "rgba(0,0,0,0.03)",
          }}
        >
          <Text style={{ color: palette.muted, fontSize: 14, lineHeight: 21 }}>
            {footer}
          </Text>
        </View>
      ) : null}
    </View>
  );
}

/* -------------------------------------------------------------------------- */
/*  Submit button — the shared button at the bottom of every transfer form.  */
/* -------------------------------------------------------------------------- */

export function TransferSubmitButton({
  loading,
  disabled,
  onPress,
  children,
  icon = "send",
}: {
  loading?: boolean;
  disabled?: boolean;
  onPress: () => void;
  children: string;
  icon?: React.ComponentProps<typeof Button>["icon"];
}) {
  // Primary HCB red, matching every other primary action in the app. Letting
  // Button own the colors also means its disabled treatment (muted fill) isn't
  // fighting a hardcoded foreground.
  return (
    <Button
      variant="primary"
      loading={loading}
      disabled={disabled}
      onPress={onPress}
      icon={icon}
      iconPosition="right"
      iconSize={24}
    >
      {children}
    </Button>
  );
}

/* -------------------------------------------------------------------------- */
/*  Submit section — the submit button and the note under it.                  */
/* -------------------------------------------------------------------------- */

/**
 * The button stays tappable while something is missing. Tapping it then says
 * what, and that stays up to date until it's fixed. Nothing is called an error
 * before that.
 */
export function FormSubmit({
  label,
  problem,
  unavailable,
  note,
  loading,
  onSubmit,
}: {
  label: string;
  /** What's missing or wrong in the form, if anything. */
  problem: string | null;
  /** Why it can't be submitted no matter what they fill in. Shown right away. */
  unavailable?: string | null;
  note: string;
  loading?: boolean;
  onSubmit: () => void;
}) {
  const isDark = useIsDark();
  const [attempted, setAttempted] = useState(false);
  const shownProblem = !unavailable && attempted ? problem : null;

  return (
    <View style={{ gap: 24 }}>
      <TransferSubmitButton
        loading={loading}
        disabled={!!unavailable}
        icon="view-forward"
        onPress={() => {
          setAttempted(!!problem);
          if (problem) AccessibilityInfo.announceForAccessibility(problem);
          else onSubmit();
        }}
      >
        {label}
      </TransferSubmitButton>
      {shownProblem ? (
        <FooterNote color={readableTextColor(palette.red, isDark)}>
          {shownProblem}
        </FooterNote>
      ) : (
        <FooterNote>{unavailable ?? note}</FooterNote>
      )}
    </View>
  );
}

/* -------------------------------------------------------------------------- */
/*  Footer reassurance note under the submit button.                          */
/* -------------------------------------------------------------------------- */

export function FooterNote({
  children,
  color = palette.muted,
}: {
  children: ReactNode;
  color?: string;
}) {
  return (
    <Text
      style={{
        color,
        fontSize: 13,
        textAlign: "center",
        marginBottom: 24,
      }}
    >
      {children}
    </Text>
  );
}

const styles = StyleSheet.create({
  sectionTitle: {
    fontSize: 18,
    fontWeight: "700",
    marginBottom: 10,
    marginLeft: 2,
  },
  label: {
    fontSize: 15,
    fontWeight: "600",
  },
  optional: {
    fontSize: 12,
    fontWeight: "500",
    color: palette.muted,
  },
  description: {
    color: palette.muted,
    fontSize: 13,
    lineHeight: 18,
  },
});
