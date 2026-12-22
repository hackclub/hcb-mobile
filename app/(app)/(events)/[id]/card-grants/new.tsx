import { router, useLocalSearchParams } from "expo-router";
import { View } from "react-native";

import Button from "@/components/Button";
import CardGrantScreen from "@/components/organizations/transfer/CardGrant";
import OrganizationFormPage from "@/components/organizations/transfer/OrganizationFormPage";
import EmptyMessage from "@/components/ui/EmptyMessage";
import { useOrganizationPlan } from "@/lib/organization/useOrganizationPlan";

export default function NewCardGrantPage() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { hasFeature, isLoading: planLoading } = useOrganizationPlan(id);

  return (
    <OrganizationFormPage loading={planLoading}>
      {(organization) =>
        hasFeature("card_grants") ? (
          <CardGrantScreen organization={organization} />
        ) : (
          <View style={{ flex: 1, justifyContent: "center" }}>
            <EmptyMessage
              icon="card"
              title="Card grants aren't available"
              message={`${organization.name}'s plan doesn't include card grants. Contact HCB if you think this is a mistake.`}
            >
              <Button variant="secondary" onPress={() => router.back()}>
                Go back
              </Button>
            </EmptyMessage>
          </View>
        )
      }
    </OrganizationFormPage>
  );
}
