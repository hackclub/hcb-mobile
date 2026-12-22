import { useTheme } from "expo-router/react-navigation";

import BalanceChart from "./BalanceChart";

import { Text } from "@/components/Text";
import Card from "@/components/ui/Card";
import Organization, { OrganizationExpanded } from "@/lib/types/Organization";
import { palette, typography } from "@/styles/theme";
import { renderMoney } from "@/utils/format";

interface HeaderProps {
  organization: Organization | OrganizationExpanded;
  showChart?: boolean;
}

export default function Header({
  organization,
  showChart = true,
}: HeaderProps) {
  const { colors: themeColors } = useTheme();
  const balance =
    "balance_cents" in organization ? organization.balance_cents : 0;

  return (
    <Card style={{ padding: 20 }}>
      <Text style={{ color: palette.muted, fontSize: 15, marginBottom: 2 }}>
        Account balance
      </Text>
      <Text
        numberOfLines={1}
        adjustsFontSizeToFit
        minimumFontScale={0.5}
        style={[typography.display, { color: themeColors.text }]}
      >
        {renderMoney(balance)}
      </Text>
      {showChart && <BalanceChart organizationId={organization.id} />}
    </Card>
  );
}
