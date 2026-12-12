import Icon from "@thedev132/hackclub-icons-rn";
import { useTheme } from "expo-router/react-navigation";
import { View } from "react-native";

import { Text } from "@/components/Text";
import Card from "@/lib/types/Card";
import User from "@/lib/types/User";
import { palette } from "@/styles/theme";

// HCB's system account freezes cards automatically (e.g. fraud checks). Like
// the web app, don't name it as the person who froze the card.
const SYSTEM_USER_EMAIL = "bank@hackclub.com";

// Mirrors the web app's frozen-card callout (`card_grants/_status_callout`):
// say who froze the card and who can defrost it.
export default function FrozenNotice({
  card,
  currentUser,
  canDefrost,
  isGrantCard,
}: {
  card: Card;
  currentUser?: User;
  canDefrost: boolean;
  isGrantCard: boolean;
}) {
  const { colors: themeColors } = useTheme();

  if (card.status !== "frozen") return null;

  const frozenBy =
    card.last_frozen_by && card.last_frozen_by.email !== SYSTEM_USER_EMAIL
      ? card.last_frozen_by
      : undefined;
  const frozenByYou = !!frozenBy && frozenBy.id === currentUser?.id;
  const org = card.organization?.name || "the organization";

  let nextStep: string;
  if (canDefrost) {
    nextStep = "You can defrost it from the controls above.";
  } else if (frozenBy && !frozenByYou) {
    nextStep = `To use it again, ask ${frozenBy.name} or a manager of ${org} to defrost it.`;
  } else {
    nextStep = `To use it again, ask a manager of ${org} to defrost it.`;
  }

  return (
    <View
      style={{
        flexDirection: "row",
        gap: 10,
        padding: 14,
        marginBottom: 16,
        borderRadius: 8,
        borderWidth: 1,
        borderColor: palette.info,
        backgroundColor: "rgba(51, 142, 218, 0.08)",
      }}
    >
      <Icon glyph="freeze" size={22} color={palette.info} />
      <View style={{ flex: 1 }}>
        <Text
          style={{
            fontSize: 16,
            fontWeight: "600",
            color: themeColors.text,
            marginBottom: 4,
          }}
        >
          This card is frozen
        </Text>
        <Text style={{ fontSize: 14, color: themeColors.text }}>
          {frozenBy ? `Frozen by ${frozenByYou ? "you" : frozenBy.name}. ` : ""}
          Nothing can be charged to it until it's defrosted. {nextStep}
          {isGrantCard && !canDefrost
            ? ` HCB doesn't manage grants, so ${org} is the right place to ask.`
            : ""}
        </Text>
      </View>
    </View>
  );
}
