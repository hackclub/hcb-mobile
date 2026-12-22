import BalanceChart from "./BalanceChart";

import { Text } from "@/components/Text";
import Card from "@/components/ui/Card";
import Statset from "@/components/ui/Statset";
import Organization, { OrganizationExpanded } from "@/lib/types/Organization";
import { typography } from "@/styles/theme";
import { renderMoney } from "@/utils/format";

interface HeaderProps {
  organization: Organization | OrganizationExpanded;
  showChart?: boolean;
}

export default function Header({
  organization,
  showChart = true,
}: HeaderProps) {
  const balance = renderMoney(
    "balance_cents" in organization ? organization.balance_cents : 0,
  );

  if (!showChart) {
    return <Statset stats={[{ label: "Account balance", value: balance }]} />;
  }

  return (
    <Card style={{ padding: 16 }}>
      <Text style={typography.heading}>Account balance</Text>
      <Text
        numberOfLines={1}
        adjustsFontSizeToFit
        minimumFontScale={0.5}
        style={typography.display}
      >
        {balance}
      </Text>
      <BalanceChart organizationId={organization.id} />
    </Card>
  );
}
