import humanizeString from "humanize-string";
import { View } from "react-native";

import { TransactionViewProps } from "./TransactionViewProps";

import Badge from "@/components/Badge";
import CheckComponent from "@/components/transaction/Check";
import TransactionDetails, {
  descriptionDetail,
} from "@/components/transaction/TransactionDetails";
import TransactionTitle, {
  Muted,
} from "@/components/transaction/TransactionTitle";
import UserMention from "@/components/UserMention";
import { TransactionCheck } from "@/lib/types/Transaction";
import { renderMoney, statusColor } from "@/utils/format";

export default function CheckTransaction({
  transaction: { check, ...transaction },
  navigation: _navigation,
  ...props
}: TransactionViewProps<TransactionCheck>) {
  const checkNumber = check.check_number
    ? String(check.check_number)
    : undefined;
  const joinPresent = (parts: (string | null | undefined)[], separator = " ") =>
    parts.filter(Boolean).join(separator);
  const address = joinPresent(
    [
      joinPresent([check.address_line1, check.address_line2]),
      check.address_city,
      joinPresent([check.address_state, check.address_zip]),
    ],
    ", ",
  );

  return (
    <View>
      <TransactionTitle
        badge={
          check.status && (
            <Badge color={statusColor(check.status)}>
              {humanizeString(check.status)}
            </Badge>
          )
        }
      >
        {renderMoney(Math.abs(transaction.amount_cents))}{" "}
        {check.recipient_name ? (
          <>
            <Muted>check to</Muted> {check.recipient_name}
          </>
        ) : (
          <Muted>check</Muted>
        )}
      </TransactionTitle>
      <View
        style={{
          flex: 1,
          justifyContent: "center",
          alignItems: "center",
          marginBottom: 20,
        }}
      >
        <CheckComponent
          checkNumber={checkNumber}
          date={transaction.date}
          recipientName={check.recipient_name}
          amount={transaction.amount_cents / 100}
          memo={check.memo}
          orgId={props.orgId}
        />
      </View>
      <TransactionDetails
        details={[
          descriptionDetail(props.orgId, transaction),
          ...(check.sender
            ? [
                {
                  label: "Sent by",
                  value: <UserMention user={check.sender} />,
                },
                ...(check.recipient_name
                  ? [{ label: "Sent to", value: check.recipient_name }]
                  : []),
                ...(check.recipient_email
                  ? [{ label: "Recipient email", value: check.recipient_email }]
                  : []),
                ...(checkNumber
                  ? [{ label: "Check number", value: checkNumber }]
                  : []),
                ...(check.payment_for
                  ? [{ label: "Payment purpose", value: check.payment_for }]
                  : []),
                ...(address ? [{ label: "Addressed to", value: address }] : []),
              ]
            : []),
        ]}
      />
    </View>
  );
}
