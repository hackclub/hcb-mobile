import Icon from "@thedev132/hackclub-icons-rn";
import { router, useLocalSearchParams } from "expo-router";
import { useTheme } from "expo-router/react-navigation";
import { ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import Badge from "@/components/Badge";
import WiseIcon from "@/components/icons/WiseIcon";
import { Text } from "@/components/Text";
import { ListRow, ListSection } from "@/components/ui/List";
import { showAlert } from "@/lib/alertUtils";
import { useOrganizationPlan } from "@/lib/organization/useOrganizationPlan";
import { OrganizationExpanded } from "@/lib/types/Organization";
import { useIsDark } from "@/lib/useColorScheme";
import { useHeaderInset } from "@/lib/useHeaderInset";
import { useOfflineSWR } from "@/lib/useOfflineSWR";
import { palette, readableTextColor, screenPadding } from "@/styles/theme";
import { openOnWebsite } from "@/utils/handoff";
import * as Haptics from "@/utils/haptics";
import { shareUrl } from "@/utils/shareUrl";

function TransferRow({
  icon,
  title,
  description,
  limit,
  onPress,
}: {
  icon: React.ComponentProps<typeof Icon>["glyph"] | "wise";
  title: string;
  /** When to pick this one. */
  description: string;
  /** Something that could rule it out, such as a minimum. */
  limit?: string;
  onPress: () => void;
}) {
  const iconColor = readableTextColor(palette.muted, useIsDark());

  return (
    <ListRow
      icon={icon === "wise" ? undefined : icon}
      leading={
        icon === "wise" ? (
          <View style={{ width: 26, alignItems: "center" }}>
            <WiseIcon size={24} color={iconColor} />
          </View>
        ) : undefined
      }
      title={
        <View
          style={{
            flexDirection: "row",
            flexWrap: "wrap",
            alignItems: "center",
            columnGap: 8,
            rowGap: 4,
          }}
        >
          <Text style={{ flexShrink: 1, fontWeight: "500" }}>{title}</Text>
          {limit && <Badge style={{ alignSelf: "center" }}>{limit}</Badge>}
        </View>
      }
      subtitle={description}
      onPress={() => {
        Haptics.selectionAsync();
        onPress();
      }}
    />
  );
}

export default function TransfersPage() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { colors: themeColors } = useTheme();
  const headerInset = useHeaderInset();
  const { bottom } = useSafeAreaInsets();
  const { data: organization } = useOfflineSWR<OrganizationExpanded>(
    `organizations/${id}`,
  );
  const { plan, isLoading: planLoading, hasFeature } = useOrganizationPlan(id);
  const cardGrantsEnabled = plan ? hasFeature("card_grants") : !planLoading;

  const openWiseTransfer = () => {
    if (!organization?.slug) {
      showAlert(
        "Not available yet",
        "We're still loading this organization. Please try again in a moment.",
      );
      return;
    }
    openOnWebsite(shareUrl.wiseTransfer(organization.slug));
  };

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: themeColors.background }}
      contentInsetAdjustmentBehavior="automatic"
      contentContainerStyle={{
        paddingHorizontal: screenPadding,
        paddingTop: 16 + headerInset,
        paddingBottom: bottom + 20,
        gap: 28,
      }}
    >
      <ListSection title="In the United States" inset="icon">
        <TransferRow
          icon="payment-transfer"
          title="ACH transfer"
          description="Send money to a U.S. bank account."
          onPress={() =>
            router.push({
              pathname: "/(events)/[id]/transfers/ach",
              params: { id },
            })
          }
        />
        <TransferRow
          icon="email"
          title="Mailed check"
          description="Mail a paper check to a U.S. address."
          onPress={() =>
            router.push({
              pathname: "/(events)/[id]/transfers/check",
              params: { id },
            })
          }
        />
      </ListSection>

      <ListSection title="International" inset="icon">
        <TransferRow
          icon="wise"
          title="Wise transfer"
          description="Usually the cheapest way to send money abroad."
          limit="Web only"
          onPress={openWiseTransfer}
        />
        <TransferRow
          icon="web"
          title="Wire transfer"
          description="Use this when Wise doesn't support the destination."
          limit="$500 minimum"
          onPress={() =>
            router.push({
              pathname: "/(events)/[id]/transfers/wire",
              params: { id },
            })
          }
        />
      </ListSection>

      <ListSection title="Through HCB" inset="icon">
        <TransferRow
          icon="bank-account"
          title="HCB transfer"
          description="Move money to another HCB organization."
          onPress={() =>
            router.push({
              pathname: "/(events)/[id]/transfers/hcb",
              params: { id },
            })
          }
        />
        {cardGrantsEnabled && (
          <TransferRow
            icon="card"
            title="Card grant"
            description="Let someone spend directly from a virtual card."
            onPress={() =>
              router.push({
                pathname: "/(events)/[id]/card-grants/new",
                params: { id },
              })
            }
          />
        )}
      </ListSection>
    </ScrollView>
  );
}
