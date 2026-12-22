import EmptyMessage from "@/components/ui/EmptyMessage";

interface EmptyStateProps {
  isOnline: boolean;
  /** Replaces the "no transactions" text, e.g. when filters match nothing. */
  title?: string;
  message?: string;
}

export const EmptyState = ({
  isOnline,
  title = "No transactions yet",
  message = "Money in and out of this organization will show up here.",
}: EmptyStateProps) =>
  isOnline ? (
    <EmptyMessage icon="payment-docs" title={title} message={message} />
  ) : (
    <EmptyMessage
      ionicon="cloud-offline-outline"
      title="You're offline"
      message="Transactions will load when you're back online."
    />
  );
