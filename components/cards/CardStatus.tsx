import Badge from "@/components/Badge";
import Card from "@/lib/types/Card";
import { palette } from "@/styles/theme";

const STATUSES: Record<
  Card["status"],
  {
    label: string;
    icon: React.ComponentProps<typeof Badge>["icon"];
    color: string;
  }
> = {
  inactive: { label: "Not activated", icon: "time", color: palette.orange },
  active: { label: "Active", icon: "checkmark-circle", color: palette.green },
  frozen: { label: "Frozen", icon: "snow", color: palette.blue },
  canceled: { label: "Canceled", icon: "close-circle", color: palette.muted },
  expired: { label: "Expired", icon: "time", color: palette.muted },
};

export const CardStatus = ({ card }: { card: Card }) => {
  const status = STATUSES[card.status];
  if (!status) return null;

  return (
    <Badge icon={status.icon} color={status.color}>
      {status.label}
    </Badge>
  );
};
