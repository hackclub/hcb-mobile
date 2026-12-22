import { format, parseISO } from "date-fns";
import * as Clipboard from "expo-clipboard";
import * as Linking from "expo-linking";
import * as ScreenCapture from "expo-screen-capture";
import { ComponentProps, useEffect } from "react";

import { CardStatus } from "./CardStatus";
import DetailValue from "./DetailValue";

import TransactionDetails from "@/components/transaction/TransactionDetails";
import UserMention from "@/components/UserMention";
import { toast } from "@/lib/toast";
import Card from "@/lib/types/Card";
import GrantCard from "@/lib/types/GrantCard";
import User from "@/lib/types/User";
import { CardDetails as StripeCardDetails } from "@/lib/useStripeCardDetails";
import {
  redactedCardNumber,
  renderCardNumber,
  renderMoney,
} from "@/utils/format";
import { formatCategoryNames, formatMerchantNames } from "@/utils/org";

// HCB's system account freezes cards automatically (e.g. fraud checks). Like
// the web app, don't show it as the person who froze the card.
const SYSTEM_USER_EMAIL = "bank@hackclub.com";

type Details = ComponentProps<typeof TransactionDetails>["details"];

const copy = async (value: string, label: string) => {
  await Clipboard.setStringAsync(value);
  toast.show({
    type: "success",
    title: "Copied",
    message: `${label} copied to clipboard`,
  });
};

const copyable = (label: string, value: string, mono?: boolean) => ({
  label,
  value: <DetailValue mono={mono}>{value}</DetailValue>,
  onPress: () => copy(value, label),
  pressIconName: "copy-outline" as const,
});

interface CardDetailsProps {
  card: Card;
  grantCard?: GrantCard;
  isCardholder: boolean;
  details: StripeCardDetails | undefined;
  detailsRevealed: boolean;
  /** Keeps the numbers hidden until they have all arrived. */
  detailsLoading: boolean;
  user?: User;
}

export default function CardDetails({
  card,
  grantCard,
  isCardholder,
  details,
  detailsRevealed,
  detailsLoading,
  user,
}: CardDetailsProps) {
  useEffect(() => {
    if (detailsRevealed && details) {
      ScreenCapture.preventScreenCaptureAsync("card-details");
    } else {
      ScreenCapture.allowScreenCaptureAsync("card-details");
    }

    return () => {
      ScreenCapture.allowScreenCaptureAsync("card-details");
    };
  }, [detailsRevealed, details]);

  const billingAddress = user?.billing_address ?? card.user?.billing_address;

  const numbers: Details =
    detailsRevealed && details && !detailsLoading
      ? [
          {
            ...copyable("Card number", renderCardNumber(details.number), true),
            // Copied without the spaces it is shown with.
            onPress: () => copy(details.number, "Card number"),
          },
          copyable(
            "Expiry date",
            `${String(details.exp_month).padStart(2, "0")}/${details.exp_year}`,
            true,
          ),
          copyable("CVC", details.cvc, true),
        ]
      : [
          {
            label: "Card number",
            value: (
              <DetailValue mono>
                {redactedCardNumber(card.last4 ?? grantCard?.last4)}
              </DetailValue>
            ),
          },
          {
            label: "Expiry date",
            value: <DetailValue mono>••/••</DetailValue>,
          },
          { label: "CVC", value: <DetailValue mono>•••</DetailValue> },
        ];

  const about: Details = [
    { label: "Status", value: <CardStatus card={card} /> },
  ];
  if (
    card.status === "frozen" &&
    card.last_frozen_by &&
    card.last_frozen_by.email !== SYSTEM_USER_EMAIL
  ) {
    about.push({
      label: "Frozen by",
      value: <UserMention user={card.last_frozen_by} fontSize={15} />,
    });
  }
  if (card.user?.id) {
    about.push({
      label: "Cardholder",
      value: <UserMention user={card.user} fontSize={15} />,
    });
  }
  about.push({
    label: "Type",
    value: (
      <DetailValue>
        {card.type === "virtual" ? "Virtual" : "Physical"}
      </DetailValue>
    ),
  });
  if (card.total_spent_cents != null) {
    about.push(
      {
        label: "Spending limit",
        value: (
          <DetailValue>{renderMoney(card.balance_available ?? 0)}</DetailValue>
        ),
      },
      {
        label: "Total spent",
        value: <DetailValue>{renderMoney(card.total_spent_cents)}</DetailValue>,
      },
    );
  }

  return (
    <>
      <TransactionDetails title="Card details" details={numbers} />
      <TransactionDetails title="About this card" details={about} />

      {grantCard && (
        <TransactionDetails
          title="Grant"
          details={grantDetails(grantCard, !isCardholder)}
        />
      )}

      {billingAddress && isCardholder && (
        <TransactionDetails
          title="Billing address"
          details={[
            copyable("Address line 1", billingAddress.address_line1),
            ...(billingAddress.address_line2
              ? [copyable("Address line 2", billingAddress.address_line2)]
              : []),
            copyable("City", billingAddress.city),
            copyable("State", billingAddress.state),
            copyable("Postal code", billingAddress.postal_code),
          ]}
        />
      )}
    </>
  );
}

/** The rules a grant was sent with, as label and value rows. */
export function grantDetails(
  grantCard: GrantCard,
  showRecipient: boolean,
): Details {
  const email = showRecipient ? grantCard.user?.email : undefined;

  return [
    ...(email
      ? [
          {
            label: "Sent to",
            value: <DetailValue>{email}</DetailValue>,
            onPress: () => Linking.openURL(`mailto:${email}`),
            pressIconName: "mail-outline" as const,
          },
        ]
      : []),
    ...(grantCard.purpose
      ? [
          {
            label: "Purpose",
            value: <DetailValue>{grantCard.purpose}</DetailValue>,
          },
        ]
      : []),
    ...(grantCard.expires_on
      ? [
          {
            label: "Spend by",
            value: (
              <DetailValue>
                {format(parseISO(grantCard.expires_on), "MMM d, yyyy")}
              </DetailValue>
            ),
          },
        ]
      : []),
    {
      label: "One-time use",
      value: <DetailValue>{grantCard.one_time_use ? "Yes" : "No"}</DetailValue>,
    },
    {
      label: "Allowed merchants",
      value: (
        <DetailValue>
          {formatMerchantNames(grantCard.allowed_merchants)}
        </DetailValue>
      ),
    },
    {
      label: "Allowed categories",
      value: (
        <DetailValue>
          {formatCategoryNames(grantCard.allowed_categories)}
        </DetailValue>
      ),
    },
  ];
}
