import Icon from "@thedev132/hackclub-icons-rn";

import WiseIcon from "@/components/icons/WiseIcon";
import { PayoutMethodType } from "@/lib/types/Payment";

const GLYPHS = {
  ach_transfer: "payment-transfer",
  check: "email",
  international_wire: "web",
} as const;

export default function PayoutMethodIcon({
  type,
  size = 26,
  color,
}: {
  type: PayoutMethodType;
  size?: number;
  color: string;
}) {
  if (type === "wise_transfer")
    return <WiseIcon size={size - 2} color={color} />;
  return <Icon glyph={GLYPHS[type] ?? "payment"} size={size} color={color} />;
}
