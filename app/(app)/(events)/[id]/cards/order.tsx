import { Ionicons } from "@expo/vector-icons";
import { Image } from "expo-image";
import { router, Stack, useLocalSearchParams } from "expo-router";
import { useFocusEffect, useTheme } from "expo-router/react-navigation";
import { ComponentProps, useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Linking,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  useWindowDimensions,
  View,
  ViewStyle,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import useSWR, { useSWRConfig } from "swr";

import Badge from "@/components/Badge";
import Button from "@/components/Button";
import { OrgSelectField } from "@/components/organizations/transfer/OrgSelectField";
import {
  FormField,
  FormSection,
  ReadOnlyField,
} from "@/components/organizations/transfer/TransferFormUI";
import { Text } from "@/components/Text";
import { ListRow, ListSection } from "@/components/ui/List";
import SectionTitle from "@/components/ui/SectionTitle";
import { asArray } from "@/lib/asArray";
import useClient from "@/lib/client";
import { consumePendingOrg } from "@/lib/orgPickerStore";
import CardDesign from "@/lib/types/CardDesign";
import Organization, { OrganizationExpanded } from "@/lib/types/Organization";
import User from "@/lib/types/User";
import { useIsDark } from "@/lib/useColorScheme";
import { useHeaderInset } from "@/lib/useHeaderInset";
import { useLargeText } from "@/lib/useLargeText";
import useOfflineSWR from "@/lib/useOfflineSWR";
import { cardBorderColor, palette, radii, screenPadding } from "@/styles/theme";
import { handleCreateCard } from "@/utils/cardActions";

type FormFieldProps = ComponentProps<typeof FormField>;

const DESIGN_GAP = 12;

type CardType = "virtual" | "plastic";

const CARD_TYPES: {
  key: CardType;
  title: string;
  subtitle: string;
  icon: ComponentProps<typeof ListRow>["icon"];
}[] = [
  {
    key: "virtual",
    title: "Virtual",
    subtitle: "Online only, ready right away",
    icon: "web",
  },
  {
    key: "plastic",
    title: "Physical",
    subtitle: "Mailed within the US in 10–12 business days",
    icon: "card",
  },
];

export default function Page() {
  const largeText = useLargeText();
  const { bottom } = useSafeAreaInsets();
  const headerInset = useHeaderInset();
  const [isLoading, setIsLoading] = useState(false);
  const { data: user } = useOfflineSWR<User>(`user?expand=shipping_address`);
  const [cardType, setCardType] = useState<CardType>("virtual");
  const isPhysical = cardType === "plastic";
  const [cardDesign, setCardDesign] = useState<CardDesign | null>(null);
  const params = useLocalSearchParams();
  const [organizationId, setOrganizationId] = useState<string>(
    String(params?.id || ""),
  );
  const [shippingName, setShippingName] = useState(user?.name || "");
  const [addressLine1, setAddressLine1] = useState(
    user?.shipping_address?.address_line1 || "",
  );
  const [addressLine2, setAddressLine2] = useState(
    user?.shipping_address?.address_line2 || "",
  );
  const [city, setCity] = useState(user?.shipping_address?.city || "");
  const [stateProvince, setStateProvince] = useState(
    user?.shipping_address?.state || "",
  );
  const [zipCode, setZipCode] = useState(
    user?.shipping_address?.postal_code || "",
  );
  const [, setExpandedOrganizations] = useState<
    Record<string, OrganizationExpanded>
  >({});
  const { data: cardDesigns, isLoading: designsLoading } = useOfflineSWR<
    CardDesign[]
  >(
    organizationId
      ? `cards/card_designs?event_id=${organizationId}`
      : `cards/card_designs`,
  );
  const hcb = useClient();
  const { data: organizations } = useSWR<Organization[]>("user/organizations");
  const { fetcher } = useSWRConfig();
  const currentUserId = user?.id;

  const orgPreselected = Boolean(params?.id);
  const selectableOrganizations = asArray(
    organizations,
    "user/organizations",
  ).filter((org) => org.playground_mode === false);
  const selectedOrganization = selectableOrganizations.find(
    (org) => org.id === organizationId,
  );

  // Apply the org chosen in the picker sheet when returning to this screen.
  useFocusEffect(
    useCallback(() => {
      const pending = consumePendingOrg();
      if (pending) {
        setOrganizationId(pending);
        setCardDesign(null);
      }
    }, []),
  );

  const openOrgPicker = () => {
    router.push({
      pathname: "/cards/select-org",
      params: { selected: organizationId },
    });
  };

  useEffect(() => {
    if (params?.id) {
      setOrganizationId(String(params.id));
      setCardDesign(null);
    }
  }, [params?.id]);

  useEffect(() => {
    if (orgPreselected || organizationId || !organizations) return;
    const firstOrg = organizations.find((org) => org.playground_mode === false);
    if (firstOrg) setOrganizationId(firstOrg.id);
  }, [orgPreselected, organizationId, organizations]);

  useEffect(() => {
    if (!organizations || !fetcher || !currentUserId) return;

    const fetchOrganizations = async () => {
      const expanded: Record<string, OrganizationExpanded> = {};

      try {
        const fetchPromises = organizations
          .filter((org) => org.playground_mode === false)
          .map(async (org) => {
            try {
              const expandedOrg = (await fetcher(
                `organizations/${org.id}`,
              )) as OrganizationExpanded;
              if (expandedOrg && "users" in expandedOrg) {
                expanded[org.id] = expandedOrg;
              }
            } catch (error) {
              console.error(`Error fetching organization ${org.id}:`, error);
            }
          });

        await Promise.all(fetchPromises);
        setExpandedOrganizations(expanded);
      } catch (error) {
        console.error("Error fetching organizations:", error);
      }
    };

    fetchOrganizations();
  }, [organizations, fetcher, currentUserId]);

  const handleOrderCard = async () => {
    if (!user) return;
    await handleCreateCard(
      organizationId,
      cardType,
      shippingName,
      city,
      addressLine1,
      addressLine2,
      zipCode,
      stateProvince,
      cardDesign?.id ?? null,
      hcb,
      user,
      setIsLoading,
    );
  };

  const shippingField = (label: string, field: Partial<FormFieldProps>) => (
    <View style={!largeText && { flex: 1 }}>
      <FormField label={label} accessibilityLabel={label} {...field} />
    </View>
  );
  const pairStyle: ViewStyle = largeText
    ? { gap: 16 }
    : { flexDirection: "row", gap: 12 };

  return (
    <KeyboardAvoidingView
      style={{ flex: 1 }}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <Stack.Screen
        options={{ headerLargeTitle: true, title: "Order a card" }}
      />
      <ScrollView
        contentInsetAdjustmentBehavior="automatic"
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{
          paddingHorizontal: screenPadding,
          paddingTop: 12 + headerInset,
          paddingBottom: bottom + 24,
          gap: 28,
        }}
      >
        {!orgPreselected && (
          <FormSection>
            <OrgSelectField
              label="Organization"
              description="The card spends from this organization's balance."
              selectedOrg={selectedOrganization}
              onPress={openOrgPicker}
            />
          </FormSection>
        )}

        <ListSection title="Card type" inset="icon">
          {CARD_TYPES.map((type) => {
            const selected = cardType === type.key;
            return (
              <ListRow
                key={type.key}
                icon={type.icon}
                title={type.title}
                subtitle={type.subtitle}
                accessibilityRole="radio"
                accessibilityState={{ selected, checked: selected }}
                chevron={false}
                trailing={<RadioMark selected={selected} />}
                onPress={() => setCardType(type.key)}
              />
            );
          })}
        </ListSection>

        {isPhysical && (
          <FormSection title="Ship to">
            <FormField
              label="Name"
              accessibilityLabel="Shipping name"
              autoComplete="name"
              value={shippingName}
              onChangeText={setShippingName}
            />
            <FormField
              label="Address"
              accessibilityLabel="Address line 1"
              autoComplete="address-line1"
              value={addressLine1}
              onChangeText={setAddressLine1}
            />
            <FormField
              label="Apartment, suite, etc."
              accessibilityLabel="Address line 2"
              autoComplete="address-line2"
              optional
              value={addressLine2}
              onChangeText={setAddressLine2}
            />
            <View style={pairStyle}>
              {shippingField("City", { value: city, onChangeText: setCity })}
              {shippingField("State", {
                value: stateProvince,
                onChangeText: setStateProvince,
              })}
            </View>
            <View style={pairStyle}>
              {shippingField("ZIP code", {
                value: zipCode,
                onChangeText: setZipCode,
                autoComplete: "postal-code",
              })}
              <View style={!largeText && { flex: 1 }}>
                <ReadOnlyField label="Country" value="United States" />
              </View>
            </View>
          </FormSection>
        )}

        {isPhysical && (
          <View>
            <SectionTitle>Card design</SectionTitle>
            {designsLoading ? (
              <ActivityIndicator style={{ padding: 24 }} />
            ) : cardDesigns?.length ? (
              <View
                accessibilityRole="radiogroup"
                style={{
                  flexDirection: "row",
                  flexWrap: "wrap",
                  gap: DESIGN_GAP,
                }}
              >
                {cardDesigns.map((design) => (
                  <DesignOption
                    key={design.id}
                    design={design}
                    selected={cardDesign?.id === design.id}
                    onPress={() => setCardDesign(design)}
                  />
                ))}
              </View>
            ) : (
              <Text style={{ color: palette.muted, paddingHorizontal: 4 }}>
                {cardDesigns
                  ? "Your card will have HCB's standard design."
                  : "We couldn't load the designs. If you order now, your card will have HCB's standard design."}
              </Text>
            )}
          </View>
        )}

        <View style={{ gap: 12 }}>
          <Button
            variant="green"
            loading={isLoading}
            disabled={!organizationId}
            onPress={handleOrderCard}
          >
            {isPhysical ? "Order physical card" : "Create virtual card"}
          </Button>
          <Text style={styles.terms}>
            By submitting, you agree to Stripe's{" "}
            <Text
              accessibilityRole="link"
              style={[styles.terms, { textDecorationLine: "underline" }]}
              onPress={() =>
                Linking.openURL(
                  "https://stripe.com/legal/issuing/celtic-authorized-user-terms",
                )
              }
            >
              cardholder terms
            </Text>
            . Your name, birthday, and contact information is shared with them
            and their banking partners.
          </Text>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

function RadioMark({ selected }: { selected: boolean }) {
  return (
    <Ionicons
      name={selected ? "checkmark-circle" : "ellipse-outline"}
      size={24}
      color={selected ? palette.blue : palette.muted}
    />
  );
}

function DesignOption({
  design,
  selected,
  onPress,
}: {
  design: CardDesign;
  selected: boolean;
  onPress: () => void;
}) {
  const { colors: themeColors } = useTheme();
  const isDark = useIsDark();
  const { width } = useWindowDimensions();

  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityLabel={
        design.unlisted ? `${design.name}, unlisted` : design.name
      }
      accessibilityState={{ selected, checked: selected }}
      onPress={onPress}
      style={({ pressed }) => ({
        width: (width - 2 * screenPadding - DESIGN_GAP) / 2,
        padding: 10,
        gap: 10,
        backgroundColor: themeColors.card,
        borderRadius: radii.lg,
        borderCurve: "continuous",
        borderWidth: 2,
        borderColor: selected ? palette.blue : cardBorderColor(isDark),
        opacity: pressed ? 0.7 : 1,
      })}
    >
      <View
        style={{
          aspectRatio: 1.586,
          borderRadius: 8,
          borderWidth: 1,
          borderColor: cardBorderColor(isDark),
          backgroundColor: design.color,
          alignItems: "flex-end",
          padding: 10,
        }}
      >
        <Image
          source={{ uri: design.logo_url }}
          style={{ width: "55%", height: "50%" }}
          tintColor={design.color === "black" ? "white" : "black"}
          contentFit="contain"
          contentPosition="top right"
        />
      </View>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
        <Text style={{ flex: 1, fontSize: 14, fontWeight: "600" }}>
          {design.name}
        </Text>
        <RadioMark selected={selected} />
      </View>
      {design.unlisted && <Badge color={palette.orange}>Unlisted</Badge>}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  terms: { color: palette.muted, fontSize: 13, lineHeight: 18 },
});
