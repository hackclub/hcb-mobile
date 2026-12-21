import { router, useLocalSearchParams } from "expo-router";
import { useTheme } from "expo-router/react-navigation";
import { View } from "react-native";

import Button from "@/components/Button";
import CardGrantScreen from "@/components/organizations/transfer/CardGrant";
import OrganizationFormPage from "@/components/organizations/transfer/OrganizationFormPage";
import { Text } from "@/components/Text";
import { useOrganizationPlan } from "@/lib/organization/useOrganizationPlan";
import { palette } from "@/styles/theme";

export default function NewCardGrantPage() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { colors: themeColors } = useTheme();
  const { hasFeature, isLoading: planLoading } = useOrganizationPlan(id);

  return (
    <OrganizationFormPage loading={planLoading}>
      {(organization) =>
        hasFeature("card_grants") ? (
          <CardGrantScreen organization={organization} />
        ) : (
          <View
            style={{
              flex: 1,
              justifyContent: "center",
              alignItems: "center",
              gap: 16,
            }}
          >
            <Text
              style={{
                color: themeColors.text,
                fontSize: 20,
                fontWeight: "700",
                textAlign: "center",
              }}
            >
              Card grants aren't available
            </Text>
            <Text
              style={{
                color: palette.muted,
                fontSize: 15,
                lineHeight: 22,
                textAlign: "center",
              }}
            >
              {organization.name}'s plan doesn't include card grants. Contact
              HCB if you think this is a mistake.
            </Text>
            <Button style={{ marginTop: 8 }} onPress={() => router.back()}>
              Go back
            </Button>
          </View>
        )
      }
    </OrganizationFormPage>
  );
}
