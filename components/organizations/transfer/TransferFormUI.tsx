import { Ionicons } from "@expo/vector-icons";
import { useTheme } from "expo-router/react-navigation";
import { ReactNode, useState } from "react";
import {
  Pressable,
  StyleProp,
  StyleSheet,
  Switch,
  TextInput,
  TextInputProps,
  View,
  ViewStyle,
} from "react-native";

import Button from "@/components/Button";
import { Text } from "@/components/Text";
import Card from "@/components/ui/Card";
import SectionTitle from "@/components/ui/SectionTitle";
import { useIsDark } from "@/lib/useColorScheme";
import {
  cardBorderColor,
  palette,
  placeholderColor,
  radii,
  readableTextColor,
} from "@/styles/theme";

/** A titled card that groups related fields. */
export function FormSection({
  title,
  children,
  style,
}: {
  title?: string;
  children: ReactNode;
  style?: ViewStyle;
}) {
  return (
    <View style={style}>
      {title ? <SectionTitle>{title}</SectionTitle> : null}
      <Card style={{ padding: 16, gap: 18 }}>{children}</Card>
    </View>
  );
}

/** The label, help text and error around any kind of input. */
export function Field({
  label,
  description,
  optional,
  error,
  children,
}: {
  label: string;
  description?: string;
  optional?: boolean;
  error?: string;
  children: ReactNode;
}) {
  const { colors: themeColors } = useTheme();
  const isDark = useIsDark();

  return (
    <View style={{ gap: 8 }}>
      <View style={{ gap: 2 }}>
        <View
          style={{
            flexDirection: "row",
            flexWrap: "wrap",
            alignItems: "baseline",
            columnGap: 6,
          }}
        >
          <Text style={[styles.label, { color: themeColors.text }]}>
            {label}
          </Text>
          {optional ? <Text style={styles.optional}>Optional</Text> : null}
        </View>
        {description ? (
          <Text style={styles.description}>{description}</Text>
        ) : null}
      </View>
      {children}
      {error ? (
        <Text
          accessibilityLiveRegion="polite"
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

/** The inset box every input sits in. */
export function useFieldBox(borderColor?: string): ViewStyle {
  const { colors: themeColors } = useTheme();
  const isDark = useIsDark();

  return {
    minHeight: 48,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: themeColors.background,
    borderRadius: radii.md,
    borderCurve: "continuous",
    borderWidth: 1,
    borderColor: borderColor ?? cardBorderColor(isDark),
    paddingHorizontal: 14,
    paddingVertical: 12,
  };
}

type FormFieldProps = TextInputProps & {
  label: string;
  description?: string;
  optional?: boolean;
  prefix?: string;
  /** Sits at the right edge of the box, such as a clear button. */
  trailing?: ReactNode;
  error?: string;
};

export function FormField({
  label,
  description,
  optional,
  prefix,
  trailing,
  error,
  style,
  ...inputProps
}: FormFieldProps) {
  const { colors: themeColors } = useTheme();
  const isDark = useIsDark();
  const [focused, setFocused] = useState(false);
  const box = useFieldBox(
    error ? palette.red : focused ? palette.blue : undefined,
  );

  return (
    <Field
      label={label}
      description={description}
      optional={optional}
      error={error}
    >
      <View style={[box, { gap: 4 }]}>
        {prefix ? (
          <Text
            style={{ color: palette.muted, fontSize: 16, fontWeight: "500" }}
          >
            {prefix}
          </Text>
        ) : null}
        <TextInput
          accessibilityLabel={label}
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
        {trailing}
      </View>
    </Field>
  );
}

/** Looks like FormField but opens a picker on tap. */
export function SelectField({
  label,
  description,
  value,
  placeholder,
  leading,
  onPress,
}: {
  label: string;
  description?: string;
  value?: string;
  placeholder?: string;
  /** Sits before the value, such as a logo. */
  leading?: ReactNode;
  onPress: () => void;
}) {
  const { colors: themeColors } = useTheme();
  const box = useFieldBox();

  return (
    <Field label={label} description={description}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={[label, value || placeholder]
          .filter(Boolean)
          .join(", ")}
        onPress={onPress}
        style={({ pressed }) => [box, pressed && { opacity: 0.6 }]}
      >
        {leading}
        <Text
          style={{
            flex: 1,
            color: value ? themeColors.text : palette.muted,
            fontSize: 16,
          }}
        >
          {value || placeholder}
        </Text>
        <Ionicons name="chevron-expand" size={18} color={palette.muted} />
      </Pressable>
    </Field>
  );
}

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
      <View style={{ flex: 1, gap: 2 }}>
        <Text style={[styles.label, { color: themeColors.text }]}>{label}</Text>
        {description ? (
          <Text style={styles.description}>{description}</Text>
        ) : null}
      </View>
      <Switch
        accessibilityLabel={label}
        value={value}
        onValueChange={onValueChange}
      />
    </View>
  );
}

/** An attach button that becomes the file's name, with a way to remove it. */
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
  const box = useFieldBox();

  return (
    <Field label={label} description={description}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={fileName ? "Replace file" : "Attach file"}
        onPress={onPress}
        style={({ pressed }) => [
          box,
          { justifyContent: "center" },
          pressed && { opacity: 0.6 },
        ]}
      >
        <Ionicons
          name="cloud-upload-outline"
          size={18}
          color={themeColors.text}
        />
        <Text style={{ flexShrink: 1, fontSize: 16, fontWeight: "500" }}>
          {fileName ? "Replace file" : "Attach file"}
        </Text>
      </Pressable>
      {fileName ? (
        <View style={box}>
          <Ionicons name="document-outline" size={18} color={palette.muted} />
          <Text numberOfLines={1} style={{ fontSize: 15, flex: 1 }}>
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
    </Field>
  );
}

/** A value the person can't change here, such as "From". */
export function ReadOnlyField({
  label,
  value,
  secondary,
}: {
  label: string;
  value: string;
  secondary?: string;
}) {
  const box = useFieldBox();

  return (
    <Field label={label}>
      <View
        style={[
          box,
          {
            flexWrap: "wrap",
            justifyContent: "space-between",
            columnGap: 12,
            rowGap: 0,
          },
        ]}
      >
        <Text style={{ fontSize: 16, flexShrink: 1 }}>{value}</Text>
        {secondary ? (
          <Text
            style={{
              color: palette.muted,
              fontSize: 16,
              fontVariant: ["tabular-nums"],
            }}
          >
            {secondary}
          </Text>
        ) : null}
      </View>
    </Field>
  );
}

export function SearchField({
  value,
  onChangeText,
  placeholder,
  style,
}: {
  value: string;
  onChangeText: (value: string) => void;
  placeholder: string;
  style?: StyleProp<ViewStyle>;
}) {
  const { colors: themeColors } = useTheme();
  const iconColor = readableTextColor(palette.muted, useIsDark());
  const box = useFieldBox();

  return (
    <View
      style={[
        box,
        { minHeight: 44, paddingVertical: 10 },
        { backgroundColor: themeColors.card },
        style,
      ]}
    >
      <Ionicons name="search" size={17} color={iconColor} />
      <TextInput
        accessibilityLabel={placeholder}
        placeholder={placeholder}
        placeholderTextColor={iconColor}
        value={value}
        onChangeText={onChangeText}
        autoCapitalize="none"
        autoCorrect={false}
        returnKeyType="search"
        style={{ flex: 1, color: themeColors.text, fontSize: 16, padding: 0 }}
      />
      {value.length > 0 && (
        <Pressable
          onPress={() => onChangeText("")}
          hitSlop={13}
          accessibilityRole="button"
          accessibilityLabel="Clear search"
        >
          <Ionicons name="close-circle" size={18} color={iconColor} />
        </Pressable>
      )}
    </View>
  );
}

function CalloutTitle({
  title,
  color,
  icon,
}: {
  title: string;
  color: string;
  icon: React.ComponentProps<typeof Ionicons>["name"];
}) {
  const tint = readableTextColor(color, useIsDark());

  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
      <Ionicons name={icon} size={20} color={tint} />
      <Text
        accessibilityRole="header"
        style={{ flex: 1, color: tint, fontSize: 16, fontWeight: "600" }}
      >
        {title}
      </Text>
    </View>
  );
}

/** Things to know before sending, as a list. */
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
    <Card style={{ padding: 16, gap: 10 }}>
      <CalloutTitle title={title} color={color} icon={icon} />
      <View style={{ gap: 6 }}>
        {points.map((point, index) => (
          <View key={index} style={{ flexDirection: "row", gap: 8 }}>
            <Text style={styles.calloutBody}>•</Text>
            <Text style={[styles.calloutBody, { flex: 1 }]}>{point}</Text>
          </View>
        ))}
      </View>
    </Card>
  );
}

/** One thing to know, as a paragraph with an optional exception under it. */
export function NoticeCallout({
  title,
  children,
  footer,
  color = palette.info,
  icon = "information-circle",
}: {
  title: string;
  children: ReactNode;
  footer?: ReactNode;
  color?: string;
  icon?: React.ComponentProps<typeof Ionicons>["name"];
}) {
  const isDark = useIsDark();

  return (
    <Card>
      <View style={{ padding: 16, gap: 10 }}>
        <CalloutTitle title={title} color={color} icon={icon} />
        <Text style={styles.calloutBody}>{children}</Text>
      </View>
      {footer ? (
        <View
          style={{
            paddingHorizontal: 16,
            paddingVertical: 14,
            borderTopWidth: StyleSheet.hairlineWidth,
            borderTopColor: cardBorderColor(isDark),
          }}
        >
          <Text style={styles.description}>{footer}</Text>
        </View>
      ) : null}
    </Card>
  );
}

/**
 * The button under every transfer form. It is blue because it only continues
 * to the review; the button that sends the money is green.
 */
export function TransferSubmitButton({
  loading,
  disabled,
  onPress,
  children,
}: {
  loading?: boolean;
  disabled?: boolean;
  onPress: () => void;
  children: string;
}) {
  return (
    <Button
      loading={loading}
      disabled={disabled}
      onPress={onPress}
      icon="view-forward"
      iconSize={24}
    >
      {children}
    </Button>
  );
}

/** Reassurance, or what is still missing, under the submit button. */
export function FooterNote({ children }: { children: ReactNode }) {
  return (
    <Text
      style={{
        color: palette.muted,
        fontSize: 13,
        lineHeight: 18,
        textAlign: "center",
        marginBottom: 24,
      }}
    >
      {children}
    </Text>
  );
}

const styles = StyleSheet.create({
  label: {
    fontSize: 15,
    fontWeight: "600",
  },
  optional: {
    fontSize: 13,
    color: palette.muted,
  },
  description: {
    color: palette.muted,
    fontSize: 13,
    lineHeight: 18,
  },
  calloutBody: {
    fontSize: 15,
    lineHeight: 21,
  },
});
