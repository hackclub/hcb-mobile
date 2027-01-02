import { router } from "expo-router";
import { useFocusEffect, useTheme } from "expo-router/react-navigation";
import { useCallback, useRef } from "react";
import { Pressable, View } from "react-native";

import PayoutMethodIcon from "./PayoutMethodIcon";

import {
  DateSelectField,
  FormField,
  NoticeCallout,
  SelectField,
} from "@/components/organizations/transfer/TransferFormUI";
import { Text } from "@/components/Text";
import { consumePendingCountry } from "@/lib/countryPickerStore";
import {
  birthdayFromDateParam,
  birthdayToDateParam,
  PayoutValues,
  wireExtraFields,
  wiseExtraFields,
} from "@/lib/payoutMethods";
import { PAYOUT_METHOD_LABELS, PayoutMethodType } from "@/lib/types/Payment";
import { useIsDark } from "@/lib/useColorScheme";
import { useOptionPicker } from "@/lib/useOptionPicker";
import { POSTAL_CODE_FORMATS, WIRE_COUNTRIES } from "@/lib/wireCountryFields";
import {
  WISE_CURRENCIES,
  WiseCurrencyField,
  wiseFieldsFor,
} from "@/lib/wiseCurrencyFields";
import { cardBorderColor, palette, radii } from "@/styles/theme";

const METHODS: { type: PayoutMethodType; region: string }[] = [
  { type: "ach_transfer", region: "United States" },
  { type: "check", region: "United States" },
  { type: "wise_transfer", region: "International" },
  { type: "international_wire", region: "International" },
];

const ABOUT: Record<PayoutMethodType, string> = {
  ach_transfer:
    "ACH transfers take 1 to 3 business days and only go to bank accounts in the United States.",
  check:
    "Mailed checks take 10 to 12 business days to arrive, only go to addresses in the United States, and must be deposited within 180 days.",
  wise_transfer:
    "Wise pays out to the recipient's local bank account. They don't need a Wise account. Wise's fee is charged to your organization.",
  international_wire:
    "Wires take 1 to 5 business days. The recipient's bank may charge a fee to receive one.",
};

export type PayoutMethodDraft = {
  type: PayoutMethodType | null;
  /** Kept apart, so a bank account typed for one never ends up on another. */
  values: Partial<Record<PayoutMethodType, PayoutValues>>;
};

export const EMPTY_PAYOUT_METHOD: PayoutMethodDraft = {
  type: null,
  values: {},
};

/** The payout details an organization enters for a recipient it manages. */
export default function PayoutMethodFields({
  organizationId,
  draft,
  onChange,
}: {
  organizationId: string;
  draft: PayoutMethodDraft;
  onChange: (update: (draft: PayoutMethodDraft) => PayoutMethodDraft) => void;
}) {
  const { colors: themeColors } = useTheme();
  const isDark = useIsDark();
  const pickOption = useOptionPicker();
  const { type } = draft;
  const values: PayoutValues = (type && draft.values[type]) || {};

  const update = useCallback(
    (changes: PayoutValues) =>
      onChange((current) =>
        current.type
          ? {
              ...current,
              values: {
                ...current.values,
                [current.type]: { ...current.values[current.type], ...changes },
              },
            }
          : current,
      ),
    [onChange],
  );

  // When returning from the country sheet, apply the chosen country. What was
  // typed for another country's own fields doesn't carry over.
  const openedCountryPicker = useRef(false);
  useFocusEffect(
    useCallback(() => {
      if (!openedCountryPicker.current) return;
      openedCountryPicker.current = false;
      const country = consumePendingCountry();
      if (!country) return;
      update({
        ...(type === "international_wire" &&
          country !== values.recipient_country &&
          blank(wireExtraFields(values.recipient_country ?? ""))),
        recipient_country: country,
      });
    }, [type, update, values.recipient_country]),
  );

  const text = (
    key: string,
    props: Omit<React.ComponentProps<typeof FormField>, "value">,
  ) => (
    <FormField
      key={`${type}-${key}`}
      autoCorrect={false}
      onChangeText={(value) => update({ [key]: value })}
      {...props}
      value={values[key] ?? ""}
    />
  );

  const extraField = (field: WiseCurrencyField) => {
    if (field.type !== "select" || !field.options) {
      return text(field.key, {
        label: field.label,
        description: field.description,
        placeholder: field.placeholder,
        optional: field.optional,
        multiline: field.type === "textarea",
        autoCapitalize: field.key === "email" ? "none" : "characters",
        keyboardType: field.key === "email" ? "email-address" : "default",
      });
    }
    const labels = Object.keys(field.options);
    const options = field.options;
    return (
      <SelectField
        key={field.key}
        label={field.label}
        description={field.description}
        value={labels.find((label) => options[label] === values[field.key])}
        placeholder="Select one"
        onPress={() =>
          pickOption(labels, (index) =>
            update({ [field.key]: options[labels[index]] }),
          )
        }
      />
    );
  };

  const isWise = type === "wise_transfer";
  const international = isWise || type === "international_wire";

  return (
    <>
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 10 }}>
        {METHODS.map((method) => {
          const selected = method.type === type;
          return (
            <Pressable
              key={method.type}
              accessibilityRole="radio"
              accessibilityState={{ checked: selected }}
              onPress={() =>
                onChange((current) => ({ ...current, type: method.type }))
              }
              style={({ pressed }) => ({
                flexBasis: "45%",
                flexGrow: 1,
                alignItems: "center",
                gap: 6,
                paddingVertical: 16,
                paddingHorizontal: 8,
                backgroundColor: themeColors.background,
                borderRadius: radii.lg,
                borderWidth: 2,
                borderColor: selected ? palette.info : cardBorderColor(isDark),
                opacity: pressed ? 0.7 : 1,
              })}
            >
              <PayoutMethodIcon
                type={method.type}
                color={themeColors.text as string}
              />
              <Text
                style={{ fontSize: 15, fontWeight: "700", textAlign: "center" }}
              >
                {PAYOUT_METHOD_LABELS[method.type]}
              </Text>
              <Text style={{ fontSize: 13, color: palette.muted }}>
                {method.region}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {type ? (
        <Text style={{ color: palette.muted, fontSize: 14, lineHeight: 20 }}>
          {ABOUT[type]}
        </Text>
      ) : null}

      {type === "ach_transfer" ? (
        <>
          {text("routing_number", {
            label: "Bank routing number",
            placeholder: "123456789",
            keyboardType: "number-pad",
            maxLength: 9,
          })}
          {text("account_number", {
            label: "Bank account number",
            placeholder: "Bank account number",
            keyboardType: "number-pad",
          })}
        </>
      ) : null}

      {international ? (
        <SelectField
          label="Recipient country"
          value={
            WIRE_COUNTRIES.find(({ code }) => code === values.recipient_country)
              ?.name
          }
          placeholder="Select a country"
          onPress={() => {
            openedCountryPicker.current = true;
            router.push({
              pathname: "/(events)/[id]/transfers/select-country",
              params: {
                id: organizationId,
                selected: values.recipient_country,
              },
            });
          }}
        />
      ) : null}

      {type === "check" || international ? (
        <>
          {text("address_line1", {
            label: "Street address",
            placeholder: "123 Main St",
            autoCapitalize: "words",
          })}
          {text("address_line2", {
            label: "Apt, suite, etc.",
            optional: true,
            placeholder: "Apt 4B",
            autoCapitalize: "words",
          })}
          {text("address_city", {
            label: "City",
            placeholder: international ? "London" : "San Francisco",
            autoCapitalize: "words",
          })}
          <View style={{ flexDirection: "row", gap: 12 }}>
            <View style={{ flex: 1 }}>
              {type === "check"
                ? text("address_state", {
                    label: "State",
                    placeholder: "CA",
                    autoCapitalize: "characters",
                    maxLength: 2,
                    onChangeText: (value) =>
                      update({
                        address_state: value
                          .toUpperCase()
                          .replace(/[^A-Z]/g, ""),
                      }),
                  })
                : text("address_state", {
                    label: "State / region",
                    optional: !isWise,
                    placeholder: "England",
                    autoCapitalize: "words",
                  })}
            </View>
            <View style={{ flex: 1 }}>
              {text("address_postal_code", {
                label: type === "check" ? "ZIP code" : "Postal code",
                optional:
                  type === "international_wire" &&
                  !POSTAL_CODE_FORMATS[values.recipient_country ?? ""],
                placeholder: type === "check" ? "94107" : "EC1A 1BB",
                autoCapitalize: "characters",
                keyboardType:
                  type === "check" ? "numbers-and-punctuation" : "default",
              })}
            </View>
          </View>
        </>
      ) : null}

      {type === "international_wire" ? (
        <>
          {text("recipient_name", {
            label: "Name on account",
            optional: true,
            description: "If it's different from the recipient's name.",
            autoCapitalize: "words",
          })}
          {text("account_number", {
            label: "Account number / IBAN",
            placeholder: "GB29 NWBK 6016 1331 9268 19",
            autoCapitalize: "characters",
          })}
          {text("bic_code", {
            label: "BIC / SWIFT code",
            placeholder: "NWBKGB2L",
            autoCapitalize: "characters",
            maxLength: 11,
            onChangeText: (value) =>
              update({
                bic_code: value.toUpperCase().replace(/[^A-Z0-9]/g, ""),
              }),
          })}
          {wireExtraFields(values.recipient_country ?? "").map(extraField)}
          <NoticeCallout title="Small wires have a fee">
            Your organization may be charged $25 for a wire under $500. Wise is
            usually cheaper.
          </NoticeCallout>
        </>
      ) : null}

      {isWise ? (
        <>
          <SelectField
            label="Currency"
            description="What the recipient's bank account is in."
            value={values.currency}
            placeholder="Select a currency"
            onPress={() =>
              pickOption(WISE_CURRENCIES, (index) => {
                const currency = WISE_CURRENCIES[index];
                if (currency === values.currency) return;
                update({
                  // The same fields mean something else in another currency.
                  ...blank(wiseFieldsFor(values.currency ?? "")),
                  currency,
                });
              })
            }
          />
          {text("account_holder", {
            label: "Account holder's full name",
            description: "Must match the name on the bank account exactly.",
            placeholder: "Fiona Hackworth",
            autoCapitalize: "words",
          })}
          <DateSelectField
            label="Recipient's date of birth"
            value={birthdayToDateParam(values.recipient_birthday)}
            onChange={(date) =>
              update({ recipient_birthday: birthdayFromDateParam(date) })
            }
            display="wheels"
            initialDate={new Date(2000, 0, 1)}
            minimumDate={new Date(1900, 0, 1)}
            maximumDate={new Date()}
          />
          {text("bank_name", {
            label: "Name of financial institution",
            placeholder: "Silicon Valley Bank",
            autoCapitalize: "words",
          })}
          {wiseExtraFields(values.currency ?? "", values.account_type).map(
            extraField,
          )}
        </>
      ) : null}
    </>
  );
}

function blank(fields: { key: string }[]): PayoutValues {
  return Object.fromEntries(fields.map(({ key }) => [key, ""]));
}
