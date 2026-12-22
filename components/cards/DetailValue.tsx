import { Text } from "@/components/Text";
import { useLargeText } from "@/lib/useLargeText";

/**
 * A value for a `TransactionDetails` row that wraps instead of being cut off,
 * and leaves taps to the row.
 */
export default function DetailValue({
  children,
  mono,
}: {
  children: string;
  mono?: boolean;
}) {
  const largeText = useLargeText();

  return (
    <Text
      style={{
        flexShrink: 1,
        textAlign: largeText ? "left" : "right",
        fontSize: 15,
        fontVariant: ["tabular-nums"],
        ...(mono && { fontFamily: "JetBrainsMono-Regular" }),
      }}
    >
      {children}
    </Text>
  );
}
