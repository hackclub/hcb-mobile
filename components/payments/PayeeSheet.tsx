import { Ionicons } from "@expo/vector-icons";
import { router, useLocalSearchParams } from "expo-router";
import { useTheme } from "expo-router/react-navigation";
import { ReactNode, useEffect, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  TextInput,
  View,
} from "react-native";
import { useSWRConfig } from "swr";

import PayeeAvatar from "./PayeeAvatar";

import Badge from "@/components/Badge";
import Button from "@/components/Button";
import LoadFailed from "@/components/LoadFailed";
import {
  FooterNote,
  FormField,
  NoticeCallout,
  SelectField,
} from "@/components/organizations/transfer/TransferFormUI";
import { Text } from "@/components/Text";
import {
  parseApiError,
  showAlert,
  showDestructiveAlert,
} from "@/lib/alertUtils";
import useClient from "@/lib/client";
import usePaginatedList from "@/lib/organization/usePaginatedList";
import { setPendingPayee } from "@/lib/payeePickerStore";
import { invalidatePayments } from "@/lib/payments";
import { PaginatedResponse } from "@/lib/types/HcbApiObject";
import { Payee, PayeeEntityType } from "@/lib/types/Payment";
import { useIsDark } from "@/lib/useColorScheme";
import { useOffline } from "@/lib/useOffline";
import useOfflineSWR from "@/lib/useOfflineSWR";
import { useOptionPicker } from "@/lib/useOptionPicker";
import { cardBorderColor, palette, radii, subTextColor } from "@/styles/theme";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const ENTITY_TYPES: { value: PayeeEntityType; label: string }[] = [
  { value: "person", label: "An individual" },
  { value: "business", label: "An unincorporated business" },
  { value: "corporation", label: "A corporation" },
];

function useDebounced(value: string, delay = 300) {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const timeout = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(timeout);
  }, [value, delay]);
  return debounced;
}

type Mode =
  | { name: "list" }
  | { name: "new"; prefill?: string }
  | { name: "edit"; payee: Payee };

/**
 * Body of the recipient sheet: pick someone the organization has paid, add
 * someone new, or edit and archive the ones it has. Params:
 *   - selected: the recipient the payment form has now
 *   - edit: a recipient (as JSON) to edit right away. Closes when that's done.
 */
export default function PayeeSheet() {
  const params = useLocalSearchParams<{
    id: string;
    selected?: string;
    edit?: string;
  }>();
  const [mode, setMode] = useState<Mode>(() =>
    params.edit
      ? { name: "edit", payee: JSON.parse(params.edit) as Payee }
      : { name: "list" },
  );

  const choose = (payee: Payee) => {
    setPendingPayee(payee);
    router.back();
  };

  if (mode.name === "list") {
    return (
      <PayeeList
        organizationId={params.id}
        selected={params.selected}
        onChoose={choose}
        onNew={(prefill) => setMode({ name: "new", prefill })}
        onEdit={(payee) => setMode({ name: "edit", payee })}
      />
    );
  }

  const backToList = () => setMode({ name: "list" });
  if (mode.name === "new") {
    return (
      <NewPayeeForm
        organizationId={params.id}
        prefill={mode.prefill}
        onBack={backToList}
        onDone={choose}
      />
    );
  }

  const close = params.edit ? () => router.back() : backToList;
  return (
    <EditPayeeForm
      organizationId={params.id}
      payee={mode.payee}
      onBack={close}
      onDone={(payee) => {
        if (payee.id === params.selected) setPendingPayee(payee);
        close();
      }}
    />
  );
}

function PayeeList({
  organizationId,
  selected,
  onChoose,
  onNew,
  onEdit,
}: {
  organizationId: string;
  selected?: string;
  onChoose: (payee: Payee) => void;
  onNew: (prefill?: string) => void;
  onEdit: (payee: Payee) => void;
}) {
  const { colors: themeColors } = useTheme();
  const isDark = useIsDark();
  const subColor = subTextColor(isDark);
  const hcb = useClient();
  const { mutate } = useSWRConfig();
  const { withOfflineCheck } = useOffline();
  const pickOption = useOptionPicker();

  const [query, setQuery] = useState("");
  const q = useDebounced(query.trim());
  const {
    items: payees,
    totalCount,
    isLoading,
    isLoadingMore,
    loadMore,
    refresh,
  } = usePaginatedList<Payee>(
    `payees?organization_id=${organizationId}${q ? `&q=${encodeURIComponent(q)}` : ""}`,
  );

  const archive = withOfflineCheck(async (payee: Payee) => {
    try {
      await hcb.post(`payees/${payee.id}/archive`);
      if (payee.id === selected) setPendingPayee(null);
      await invalidatePayments(mutate, organizationId);
    } catch (error) {
      showAlert("Couldn't archive recipient", await parseApiError(error));
    }
  });

  const openOptions = (payee: Payee) =>
    pickOption(
      ["Edit recipient", "Archive recipient"],
      (index) => {
        if (index === 0) return onEdit(payee);
        showDestructiveAlert(
          `Archive ${payee.name}?`,
          "They'll be hidden from the recipient list. Payments you've already made to them stay.",
          "Archive",
          () => archive(payee),
        );
      },
      { destructive: 1 },
    );

  const renderEmpty = () => {
    if (isLoading) return <ActivityIndicator style={{ marginTop: 32 }} />;
    if (totalCount === undefined)
      return <LoadFailed what="your recipients" onRetry={refresh} />;
    return (
      <View style={{ alignItems: "center", gap: 16, paddingTop: 32 }}>
        <Text style={{ color: subColor, fontSize: 15, textAlign: "center" }}>
          {q
            ? `No recipients match "${q}".`
            : "People you pay will show up here."}
        </Text>
        <Button
          variant="secondary"
          icon="plus"
          iconPosition="left"
          iconSize={22}
          onPress={() => onNew(q)}
        >
          {q ? `Add "${q}"` : "Add a recipient"}
        </Button>
      </View>
    );
  };

  return (
    // No backgroundColor: the formSheet's own material shows through.
    <FlatList
      style={{ flex: 1 }}
      data={payees}
      keyExtractor={(payee) => payee.id}
      keyboardShouldPersistTaps="handled"
      contentInsetAdjustmentBehavior="automatic"
      contentContainerStyle={{
        paddingHorizontal: 16,
        paddingTop: 8,
        paddingBottom: 24,
      }}
      onEndReached={loadMore}
      onEndReachedThreshold={0.3}
      ItemSeparatorComponent={() => (
        <View style={{ height: 1, backgroundColor: cardBorderColor(isDark) }} />
      )}
      ListHeaderComponent={
        <View style={{ gap: 10, paddingBottom: 6 }}>
          <View style={{ flexDirection: "row", gap: 10 }}>
            <View
              style={{
                flex: 1,
                flexDirection: "row",
                alignItems: "center",
                gap: 10,
                backgroundColor: themeColors.card,
                borderRadius: radii.md,
                borderWidth: 1,
                borderColor: cardBorderColor(isDark),
                paddingHorizontal: 14,
                paddingVertical: 10,
              }}
            >
              <Ionicons name="search-outline" size={16} color={subColor} />
              <TextInput
                value={query}
                onChangeText={setQuery}
                placeholder="Search recipients"
                accessibilityLabel="Search recipients"
                placeholderTextColor={subColor}
                autoCapitalize="none"
                autoCorrect={false}
                returnKeyType="search"
                clearButtonMode="while-editing"
                style={{
                  color: themeColors.text,
                  fontSize: 15,
                  flex: 1,
                  paddingVertical: 0,
                }}
              />
            </View>
            <Button
              variant="secondary"
              icon="plus"
              iconPosition="left"
              iconSize={22}
              accessibilityLabel="New recipient"
              onPress={() => onNew()}
            >
              New
            </Button>
          </View>
          {totalCount ? (
            <Text style={{ color: subColor, fontSize: 13 }}>
              {totalCount} {totalCount === 1 ? "recipient" : "recipients"}
            </Text>
          ) : null}
        </View>
      }
      ListEmptyComponent={renderEmpty()}
      ListFooterComponent={
        isLoadingMore ? <ActivityIndicator style={{ margin: 16 }} /> : null
      }
      renderItem={({ item: payee }) => (
        <View style={{ flexDirection: "row", alignItems: "center" }}>
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ selected: payee.id === selected }}
            onPress={() => onChoose(payee)}
            style={({ pressed }) => ({
              flex: 1,
              flexDirection: "row",
              alignItems: "center",
              gap: 12,
              paddingVertical: 12,
              opacity: pressed ? 0.6 : 1,
            })}
          >
            <PayeeAvatar payee={payee} />
            <View style={{ flex: 1, gap: 2 }}>
              <Text numberOfLines={1} style={{ fontSize: 16 }}>
                {payee.name}
              </Text>
              <Text numberOfLines={1} style={{ color: subColor, fontSize: 13 }}>
                {payee.email}
              </Text>
            </View>
            {payee.managed ? (
              <Badge style={{ alignSelf: "center" }}>Managed</Badge>
            ) : null}
            {payee.id === selected ? (
              <Ionicons
                name="checkmark"
                size={20}
                color={themeColors.primary}
              />
            ) : null}
          </Pressable>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Options for ${payee.name}`}
            hitSlop={8}
            onPress={() => openOptions(payee)}
            style={({ pressed }) => ({
              paddingLeft: 14,
              paddingVertical: 12,
              opacity: pressed ? 0.6 : 1,
            })}
          >
            <Ionicons name="ellipsis-horizontal" size={20} color={subColor} />
          </Pressable>
        </View>
      )}
    />
  );
}

function SheetForm({
  title,
  onBack,
  children,
}: {
  title: string;
  onBack: () => void;
  children: ReactNode;
}) {
  const { colors: themeColors } = useTheme();
  return (
    // KeyboardAvoidingView measures from the sheet's top, not the screen's, so
    // on iOS it leaves the button covered. The scroll view gets that right.
    <KeyboardAvoidingView
      style={{ flex: 1 }}
      behavior="height"
      enabled={Platform.OS !== "ios"}
    >
      <ScrollView
        contentInsetAdjustmentBehavior="automatic"
        automaticallyAdjustKeyboardInsets
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ padding: 16, gap: 16 }}
      >
        <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Back"
            hitSlop={12}
            onPress={onBack}
          >
            <Ionicons name="chevron-back" size={24} color={themeColors.text} />
          </Pressable>
          <Text
            accessibilityRole="header"
            style={{ fontSize: 18, fontWeight: "700" }}
          >
            {title}
          </Text>
        </View>
        {children}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

function NameAndEmail({
  name,
  email,
  onName,
  onEmail,
}: {
  name: string;
  email: string;
  onName: (name: string) => void;
  onEmail: (email: string) => void;
}) {
  return (
    <>
      <FormField
        label="Name"
        description="Doesn't have to match their legal name. It's public if your organization is in transparency mode."
        value={name}
        onChangeText={onName}
        placeholder="Orpheus"
        autoCapitalize="words"
        autoCorrect={false}
      />
      <FormField
        label="Email"
        value={email}
        onChangeText={onEmail}
        placeholder="orpheus@hackclub.com"
        keyboardType="email-address"
        autoCapitalize="none"
        autoCorrect={false}
      />
    </>
  );
}

function NewPayeeForm({
  organizationId,
  prefill = "",
  onBack,
  onDone,
}: {
  organizationId: string;
  prefill?: string;
  onBack: () => void;
  onDone: (payee: Payee) => void;
}) {
  const hcb = useClient();
  const { mutate } = useSWRConfig();
  const { withOfflineCheck } = useOffline();
  const pickOption = useOptionPicker();

  const prefillIsEmail = EMAIL_REGEX.test(prefill);
  const [name, setName] = useState(prefillIsEmail ? "" : prefill);
  const [email, setEmail] = useState(prefillIsEmail ? prefill : "");
  const [managed, setManaged] = useState(false);
  const [entityType, setEntityType] = useState<PayeeEntityType | null>(null);
  const [saving, setSaving] = useState(false);

  // HCB allows duplicates, but the recipient would have to set up all over
  // again, so offer the one that's already there.
  const lookup = useDebounced(email.trim().toLowerCase());
  const { data: matches } = useOfflineSWR<PaginatedResponse<Payee>>(
    EMAIL_REGEX.test(lookup)
      ? `payees?organization_id=${organizationId}&email=${encodeURIComponent(lookup)}&limit=5`
      : null,
    { keepPreviousData: false },
  );
  const duplicates =
    lookup === email.trim().toLowerCase() ? (matches?.data ?? []) : [];

  const ready =
    !!name.trim() &&
    EMAIL_REGEX.test(email.trim()) &&
    (!managed || !!entityType);

  const save = withOfflineCheck(async () => {
    setSaving(true);
    try {
      const payee = await hcb
        .post("payees", {
          json: {
            organization_id: organizationId,
            payee: {
              name: name.trim(),
              email: email.trim(),
              ...(managed && { managed: true, entity_type: entityType }),
            },
          },
        })
        .json<Payee>();
      void invalidatePayments(mutate, organizationId);
      onDone(payee);
    } catch (error) {
      showAlert("Couldn't add recipient", await parseApiError(error));
      setSaving(false);
    }
  });

  return (
    <SheetForm title="New recipient" onBack={onBack}>
      <NameAndEmail
        name={name}
        email={email}
        onName={setName}
        onEmail={setEmail}
      />

      {duplicates.length > 0 ? (
        <View style={{ gap: 10 }}>
          <NoticeCallout
            title="Already a recipient"
            color={palette.warning}
            icon="alert-circle-outline"
          >
            You have a recipient with this email. Only add a new one if this is
            a different person or business.
          </NoticeCallout>
          {duplicates.map((payee) => (
            <Button
              key={payee.id}
              variant="secondary"
              onPress={() => onDone(payee)}
            >
              {`Use ${payee.name}${payee.managed ? " (managed)" : ""}`}
            </Button>
          ))}
        </View>
      ) : null}

      {managed ? (
        <>
          <SelectField
            label="Recipient type"
            value={
              ENTITY_TYPES.find(({ value }) => value === entityType)?.label
            }
            placeholder="Select type"
            onPress={() =>
              pickOption(
                ENTITY_TYPES.map(({ label }) => label),
                (index) => setEntityType(ENTITY_TYPES[index].value),
              )
            }
          />
          <NoticeCallout
            title="You'll enter their payout details"
            color={palette.warning}
            icon="alert-circle-outline"
          >
            Only use this if the recipient can&apos;t submit their own.
          </NoticeCallout>
        </>
      ) : (
        <NoticeCallout title="HCB will email the recipient">
          When you pay them, they&apos;ll be asked for their payout method, and
          tax information if it&apos;s needed, before they get the money.
        </NoticeCallout>
      )}

      <Button onPress={save} loading={saving} disabled={!ready}>
        Continue
      </Button>
      <Button
        variant="ghost"
        fontSize={14}
        onPress={() => setManaged((value) => !value)}
      >
        {managed
          ? "Have the recipient fill this out instead"
          : "Enter payout details for the recipient"}
      </Button>
    </SheetForm>
  );
}

function EditPayeeForm({
  organizationId,
  payee,
  onBack,
  onDone,
}: {
  organizationId: string;
  payee: Payee;
  onBack: () => void;
  onDone: (payee: Payee) => void;
}) {
  const hcb = useClient();
  const { mutate } = useSWRConfig();
  const { withOfflineCheck } = useOffline();
  const [name, setName] = useState(payee.name);
  const [email, setEmail] = useState(payee.email);
  const [saving, setSaving] = useState(false);

  const emailChanged = email.trim().toLowerCase() !== payee.email;
  const changes = {
    ...(name.trim() !== payee.name && { name: name.trim() }),
    ...(emailChanged && { email: email.trim() }),
  };
  const ready =
    Object.keys(changes).length > 0 &&
    !!name.trim() &&
    EMAIL_REGEX.test(email.trim());

  const save = withOfflineCheck(async () => {
    setSaving(true);
    try {
      const updated = await hcb
        .patch(`payees/${payee.id}`, { json: { payee: changes } })
        .json<Payee>();
      void invalidatePayments(mutate, organizationId);
      onDone(updated);
    } catch (error) {
      showAlert("Couldn't save recipient", await parseApiError(error));
      setSaving(false);
    }
  });

  return (
    <SheetForm title="Edit recipient" onBack={onBack}>
      <NameAndEmail
        name={name}
        email={email}
        onName={setName}
        onEmail={setEmail}
      />
      <Button onPress={save} loading={saving} disabled={!ready}>
        Save
      </Button>
      <FooterNote>
        {emailChanged
          ? "HCB will email the new address about any payments that are waiting on them."
          : "The email can't be changed once the recipient has set up their details."}
      </FooterNote>
    </SheetForm>
  );
}
