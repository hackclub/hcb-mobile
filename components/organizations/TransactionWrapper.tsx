import { router } from "expo-router";
import { useTheme } from "expo-router/react-navigation";
import { memo } from "react";
import { TouchableHighlight, View } from "react-native";

import Transaction from "@/components/transaction/Transaction";
import { TransactionPolicy } from "@/lib/policies";
import Organization, { OrganizationExpanded } from "@/lib/types/Organization";
import ITransaction, { TransactionType } from "@/lib/types/Transaction";
import User from "@/lib/types/User";

interface TransactionWrapperProps {
  item: ITransaction;
  user: User | undefined;
  organization: Organization | OrganizationExpanded | undefined;
  orgId: `org_${string}`;
  index?: number;
  /** The first row of its card, which has no line above it. */
  isFirst?: boolean;
  /** The first row of a `TablePiece`, which would cut off a row pulled up. */
  startsPiece?: boolean;
}

function TransactionWrapper({
  item,
  user,
  organization,
  orgId,
  isFirst = false,
  startsPiece = isFirst,
}: TransactionWrapperProps) {
  const { colors: themeColors } = useTheme();

  const orgExpanded =
    organization && "users" in organization
      ? (organization as OrganizationExpanded)
      : null;

  const canViewTransaction = Boolean(
    item.id &&
      (orgExpanded
        ? new TransactionPolicy(user ?? null, item, orgExpanded).show()
        : user?.auditor),
  );

  const handlePress = () => {
    if (!canViewTransaction) return;

    if (
      item.code === TransactionType.Disbursement &&
      "transfer" in item &&
      item.transfer?.card_grant_id
    ) {
      router.push({
        pathname: "/(events)/card-grants/[id]",
        params: {
          id: item.transfer.card_grant_id,
        },
      });
    } else {
      router.push({
        pathname: "/(events)/[id]/transactions/[transactionId]",
        params: {
          id: orgId,
          transactionId: item.id!,
          orgId,
          transaction: JSON.stringify(item as ITransaction),
        },
      });
    }
  };

  return (
    // Pull each row up onto the previous one so the opaque row background
    // covers the sub-pixel gap Android leaves between stacked rows (which would
    // otherwise show the card through as a faint line).
    <View style={{ overflow: "hidden", marginTop: startsPiece ? 0 : -1 }}>
      <TouchableHighlight
        accessibilityRole={canViewTransaction ? "button" : undefined}
        onPress={canViewTransaction ? handlePress : undefined}
        underlayColor={themeColors.background}
        activeOpacity={0.7}
        style={{ overflow: "hidden" }}
      >
        <Transaction orgId={orgId} transaction={item} top={isFirst} />
      </TouchableHighlight>
    </View>
  );
}

export default memo(TransactionWrapper, (prevProps, nextProps) => {
  return (
    prevProps.item.id === nextProps.item.id &&
    prevProps.item.missing_receipt === nextProps.item.missing_receipt &&
    prevProps.item.memo === nextProps.item.memo &&
    prevProps.item.amount_cents === nextProps.item.amount_cents &&
    prevProps.item.date === nextProps.item.date &&
    prevProps.item.pending === nextProps.item.pending &&
    prevProps.item.declined === nextProps.item.declined &&
    prevProps.item.reversed === nextProps.item.reversed &&
    prevProps.isFirst === nextProps.isFirst &&
    prevProps.startsPiece === nextProps.startsPiece &&
    prevProps.user?.id === nextProps.user?.id &&
    prevProps.organization?.id === nextProps.organization?.id
  );
});
