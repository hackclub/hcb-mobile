import { View } from "react-native";

import PaymentCard from "@/components/PaymentCard";
import { Text } from "@/components/Text";
import Card from "@/lib/types/Card";
import GrantCard from "@/lib/types/GrantCard";
import { CardDetails as StripeCardDetails } from "@/lib/useStripeCardDetails";
import { palette, typography } from "@/styles/theme";
import { renderMoney } from "@/utils/format";

interface CardDisplayProps {
  card: Card;
  /** Shows the grant's balance under the card. */
  grantCard?: GrantCard;
  details: StripeCardDetails | undefined;
  onCardLoad: () => void;
  pattern?: string;
  patternDimensions?: { width: number; height: number };
}

export default function CardDisplay({
  card,
  grantCard,
  details,
  onCardLoad,
  pattern,
  patternDimensions,
}: CardDisplayProps) {
  return (
    <View style={{ alignItems: "center", marginBottom: 20 }}>
      <PaymentCard
        details={details}
        card={card}
        onCardLoad={onCardLoad}
        pattern={pattern}
        patternDimensions={patternDimensions}
      />

      {grantCard && (
        <View style={{ alignItems: "center", marginTop: 20 }}>
          <Text style={{ fontSize: 15, color: palette.muted }}>
            Available balance
          </Text>
          <Text
            numberOfLines={1}
            adjustsFontSizeToFit
            minimumFontScale={0.5}
            style={typography.display}
          >
            {card.status === "expired" || card.status === "canceled"
              ? "$0"
              : renderMoney(grantCard.balance_cents ?? 0)}
          </Text>
        </View>
      )}
    </View>
  );
}
