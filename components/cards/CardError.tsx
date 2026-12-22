import Button from "@/components/Button";
import Card from "@/components/ui/Card";
import EmptyMessage from "@/components/ui/EmptyMessage";

interface CardErrorProps {
  error: string;
  onRetry?: () => void;
}

export default function CardError({ error, onRetry }: CardErrorProps) {
  return (
    <Card style={{ marginBottom: 20 }}>
      <EmptyMessage
        ionicon="alert-circle-outline"
        title="Something went wrong"
        message={error}
        style={{ paddingVertical: 24 }}
      >
        {onRetry && (
          <Button variant="secondary" onPress={onRetry}>
            Try again
          </Button>
        )}
      </EmptyMessage>
    </Card>
  );
}
