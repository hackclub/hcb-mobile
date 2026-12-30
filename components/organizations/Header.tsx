import { useTheme } from "expo-router/react-navigation";
import { TextStyle, View } from "react-native";

import BalanceChart from "./BalanceChart";

import RollingMoney from "@/components/RollingMoney";
import { Text } from "@/components/Text";
import Organization, { OrganizationExpanded } from "@/lib/types/Organization";
import { useIsDark } from "@/lib/useColorScheme";
import { cardBorderColor, palette } from "@/styles/theme";

interface HeaderProps {
  organization: Organization | OrganizationExpanded;
  showChart?: boolean;
}

const balanceStyle: TextStyle = {
  fontSize: 38,
  fontWeight: "700",
  letterSpacing: -1.5,
  fontVariant: ["tabular-nums"],
};

export default function Header({
  organization,
  showChart = true,
}: HeaderProps) {
  const { colors: themeColors } = useTheme();
  const isDark = useIsDark();

  // Missing until the full organization loads: the list this screen opens from
  // doesn't include balances.
  const balanceCents =
    "balance_cents" in organization ? organization.balance_cents : undefined;

  return (
    <View
      style={{
        backgroundColor: themeColors.card,
        borderRadius: 8,
        padding: 20,
        overflow: "hidden",
        borderWidth: 1,
        borderColor: cardBorderColor(isDark),
      }}
    >
      <View
        style={{
          flexDirection: "row",
          alignItems: "flex-start",
          justifyContent: "space-between",
        }}
      >
        <View style={{ flex: 1 }}>
          <Text
            style={{
              color: palette.muted,
              fontSize: 13,
              fontWeight: "600",
              textTransform: "uppercase",
              letterSpacing: 0.8,
              marginBottom: 6,
            }}
            bold
          >
            Account Balance
          </Text>
          {balanceCents !== undefined ? (
            <RollingMoney
              key={organization.id}
              cents={balanceCents}
              style={[balanceStyle, { color: themeColors.text }]}
            />
          ) : (
            <View>
              {/* Holds the line's height so nothing moves when it loads. */}
              <Text
                style={[balanceStyle, { color: "transparent" }]}
                accessibilityLabel="Loading balance"
              >
                $
              </Text>
              <View
                style={{
                  position: "absolute",
                  top: "15%",
                  bottom: "15%",
                  width: 180,
                  borderRadius: 6,
                  backgroundColor: isDark
                    ? "rgba(255, 255, 255, 0.08)"
                    : "rgba(0, 0, 0, 0.08)",
                }}
              />
            </View>
          )}
        </View>
      </View>
      {showChart && <BalanceChart organizationId={organization.id} />}
    </View>
  );
}
