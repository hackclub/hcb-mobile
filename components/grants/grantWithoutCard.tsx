import { useState } from "react";
import { ScrollView } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import Badge from "@/components/Badge";
import Button from "@/components/Button";
import { grantDetails } from "@/components/cards/CardDetails";
import DetailValue from "@/components/cards/DetailValue";
import GrantTermsModal from "@/components/grants/GrantTermsModal";
import TransactionDetails from "@/components/transaction/TransactionDetails";
import EmptyMessage from "@/components/ui/EmptyMessage";
import GrantCard from "@/lib/types/GrantCard";
import User from "@/lib/types/User";
import { useHeaderInset } from "@/lib/useHeaderInset";
import { palette, screenPadding } from "@/styles/theme";
import { renderMoney } from "@/utils/format";

export default function GrantWithoutCard({
  grantCard,
  user,
  isActivating,
  handleActivateGrant,
}: {
  grantCard: GrantCard;
  user: User;
  isActivating: boolean;
  handleActivateGrant: () => void;
}) {
  const { bottom } = useSafeAreaInsets();
  const headerInset = useHeaderInset();
  const isGrantCardholder = grantCard?.user?.id === user?.id;
  const [showTerms, setShowTerms] = useState(false);

  const isActive = grantCard.status === "active";
  const status =
    grantCard.status.charAt(0).toUpperCase() + grantCard.status.slice(1);

  return (
    <ScrollView
      contentInsetAdjustmentBehavior="automatic"
      contentContainerStyle={{
        padding: screenPadding,
        paddingTop: 20 + headerInset,
        paddingBottom: bottom + 20,
      }}
      showsVerticalScrollIndicator={false}
    >
      <EmptyMessage
        icon="card"
        title={
          isActive
            ? isGrantCardholder
              ? `${grantCard.organization.name} sent you a grant`
              : "Not accepted yet"
            : grantCard.status === "canceled"
              ? "This grant was canceled"
              : "This grant isn't available"
        }
        message={
          isActive
            ? isGrantCardholder
              ? "Activate it to get a card you can spend from."
              : "This grant will have a card and a balance once it's accepted."
            : "It can't be spent from anymore."
        }
        style={{ paddingTop: 12, paddingHorizontal: 0, paddingBottom: 28 }}
      >
        {isActive && isGrantCardholder && (
          <Button
            onPress={() =>
              // Pre-authorized grants are activated (and their terms accepted)
              // on the web, so skip the terms modal: opening the browser over
              // it makes iOS close the browser and freezes the app.
              grantCard.pre_authorization_required
                ? handleActivateGrant()
                : setShowTerms(true)
            }
            loading={isActivating}
          >
            {grantCard.pre_authorization_required
              ? "Activate on the web"
              : "Activate grant"}
          </Button>
        )}
      </EmptyMessage>

      {isActive && isGrantCardholder && (
        <GrantTermsModal
          visible={showTerms}
          onClose={() => setShowTerms(false)}
          onAgree={handleActivateGrant}
          organizationName={grantCard.organization.name}
          activating={isActivating}
        />
      )}

      <TransactionDetails
        title="Grant"
        details={[
          {
            label: "Status",
            value: (
              <Badge color={isActive ? palette.orange : palette.muted}>
                {isActive ? "Not activated" : status}
              </Badge>
            ),
          },
          {
            label: "Grant amount",
            value: (
              <DetailValue>{renderMoney(grantCard.amount_cents)}</DetailValue>
            ),
          },
          {
            label: "Available balance",
            value: <DetailValue>$0</DetailValue>,
          },
          ...grantDetails(grantCard, !isGrantCardholder),
        ]}
      />
    </ScrollView>
  );
}
