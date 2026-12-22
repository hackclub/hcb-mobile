import Button from "@/components/Button";
import EmptyMessage from "@/components/ui/EmptyMessage";
import { useOffline } from "@/lib/useOffline";

interface LoadFailedProps {
  /** What is missing, as it reads after "load", e.g. "your receipts". */
  what: string;
  onRetry: () => void;
}

/**
 * Shown in place of a screen's empty state when its data never arrived.
 *
 * `useOfflineSWR` skips the request while offline, so `data` is undefined with
 * no error and `isLoading` false. A screen that only checks for "no items" then
 * claims there is nothing to show when it simply doesn't know.
 */
export default function LoadFailed({ what, onRetry }: LoadFailedProps) {
  const { isOnline } = useOffline();

  // Offline there is nothing to retry; the request goes out by itself on
  // reconnect.
  if (!isOnline) {
    return (
      <EmptyMessage
        ionicon="cloud-offline-outline"
        title="You're offline"
        message={`Connect to the internet to load ${what}.`}
      />
    );
  }

  return (
    <EmptyMessage
      ionicon="alert-circle-outline"
      title={`Couldn't load ${what}`}
      message="Something went wrong. Please try again."
    >
      <Button variant="secondary" onPress={onRetry}>
        Try again
      </Button>
    </EmptyMessage>
  );
}
