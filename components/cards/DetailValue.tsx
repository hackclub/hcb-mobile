import { Text } from "@/components/Text";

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
  return (
    <Text
      style={{
        flexShrink: 1,
        textAlign: "right",
        fontSize: 15,
        fontVariant: ["tabular-nums"],
        ...(mono && { fontFamily: "JetBrainsMono-Regular" }),
      }}
    >
      {children}
    </Text>
  );
}
