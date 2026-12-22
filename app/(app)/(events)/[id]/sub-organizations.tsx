import { useLocalSearchParams } from "expo-router";
import { useTheme } from "expo-router/react-navigation";
import { useCallback, useState } from "react";
import { ActivityIndicator, RefreshControl, ScrollView } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import LoadFailed from "@/components/LoadFailed";
import { SubOrganizationRow } from "@/components/organizations/SubOrganizations";
import EmptyMessage from "@/components/ui/EmptyMessage";
import { ListSection } from "@/components/ui/List";
import Organization from "@/lib/types/Organization";
import { useHeaderInset } from "@/lib/useHeaderInset";
import { useOfflineSWR } from "@/lib/useOfflineSWR";
import { screenPadding } from "@/styles/theme";

export default function SubOrganizationsPage() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { colors: themeColors } = useTheme();
  const headerInset = useHeaderInset();
  const { bottom } = useSafeAreaInsets();
  const [refreshing, setRefreshing] = useState(false);
  const {
    data: subOrganizations,
    isLoading,
    mutate,
  } = useOfflineSWR<Organization[]>(`organizations/${id}/sub_organizations`);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    try {
      await mutate();
    } finally {
      setRefreshing(false);
    }
  }, [mutate]);

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: themeColors.background }}
      contentInsetAdjustmentBehavior="automatic"
      contentContainerStyle={{
        paddingHorizontal: screenPadding,
        paddingTop: 16 + headerInset,
        paddingBottom: bottom + 20,
      }}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
      }
    >
      {subOrganizations?.length ? (
        <ListSection inset="avatar">
          {subOrganizations.map((subOrg) => (
            <SubOrganizationRow key={subOrg.id} subOrg={subOrg} />
          ))}
        </ListSection>
      ) : subOrganizations ? (
        <EmptyMessage
          ionicon="business-outline"
          title="No sub-organizations"
          message="Organizations that belong to this one will show up here."
        />
      ) : isLoading ? (
        <ActivityIndicator style={{ paddingTop: 40 }} />
      ) : (
        <LoadFailed what="sub-organizations" onRetry={() => mutate()} />
      )}
    </ScrollView>
  );
}
