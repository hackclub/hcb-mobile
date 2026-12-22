import { useMemo } from "react";
import { Dimensions, View } from "react-native";
import Svg, { Path } from "react-native-svg";

import { useOfflineSWR } from "@/lib/useOfflineSWR";
import { palette } from "@/styles/theme";

interface BalancePoint {
  date: string;
  amount: number;
}

interface BalanceChartProps {
  organizationId: string;
}

export default function BalanceChart({ organizationId }: BalanceChartProps) {
  const { data } = useOfflineSWR<BalancePoint[]>(
    `organizations/${organizationId}/balance_by_date`,
  );

  const chartWidth = Dimensions.get("window").width - 40; // full card width (screen minus outer horizontal padding)
  const chartHeight = 140;

  const { linePath, areaPath } = useMemo(() => {
    if (!data || data.length < 2) return { linePath: "", areaPath: "" };

    const amounts = data.map((p) => p.amount);
    const maxVal = Math.max(...amounts);
    const range = maxVal || 1;

    const padding = 2;
    const drawHeight = chartHeight - padding * 2;

    const points = data.map((point, i) => {
      const x = (i / (data.length - 1)) * chartWidth;
      const y = padding + drawHeight - (point.amount / range) * drawHeight;
      return { x, y };
    });

    const lineD = points
      .map((p, i) => `${i === 0 ? "M" : "L"}${p.x},${p.y}`)
      .join(" ");

    const areaD = `${lineD} L${chartWidth},${chartHeight} L0,${chartHeight} Z`;

    return { linePath: lineD, areaPath: areaD };
  }, [data, chartWidth, chartHeight]);

  if (!data || data.length < 2) return null;

  return (
    <View style={{ marginTop: 12, marginHorizontal: -16, marginBottom: -16 }}>
      <Svg width={chartWidth} height={chartHeight}>
        <Path d={areaPath} fill={palette.success} fillOpacity={0.25} />
        <Path
          d={linePath}
          fill="none"
          stroke={palette.success}
          strokeWidth={2}
          strokeLinejoin="round"
        />
      </Svg>
    </View>
  );
}
