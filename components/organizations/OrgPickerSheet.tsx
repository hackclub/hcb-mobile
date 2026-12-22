import { Ionicons } from "@expo/vector-icons";
import { router, useLocalSearchParams } from "expo-router";
import { ActivityIndicator, ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import useSWR from "swr";

import LoadFailed from "@/components/LoadFailed";
import { OrgAvatar } from "@/components/organizations/transfer/OrgSelectField";
import EmptyMessage from "@/components/ui/EmptyMessage";
import { ListRow, ListSection } from "@/components/ui/List";
import { asArray } from "@/lib/asArray";
import { setPendingOrg } from "@/lib/orgPickerStore";
import Organization from "@/lib/types/Organization";
import { useOffline } from "@/lib/useOffline";
import { palette, screenPadding } from "@/styles/theme";

/**
 * Body of the org-picker bottom sheet. Rendered by thin formSheet route files in
 * each navigation stack that needs it. Reads two optional params:
 *   - selected: the currently chosen org id (shown with a checkmark)
 *   - exclude:  an org id to omit from the list (e.g. the sender in a transfer)
 * On tap it stashes the choice via the org-picker store and pops back; the
 * opener reads it in a useFocusEffect.
 */
export default function OrgPickerSheet() {
  const { selected, exclude } = useLocalSearchParams<{
    selected?: string;
    exclude?: string;
  }>();
  const { bottom } = useSafeAreaInsets();
  const { isOnline } = useOffline();
  const {
    data: organizations,
    error,
    mutate,
  } = useSWR<Organization[]>("user/organizations");

  const eligibleOrgs = asArray(organizations, "user/organizations")
    .filter((org) => org.playground_mode === false)
    .filter((org) => org.id !== exclude);

  const handleSelect = (orgId: string) => {
    setPendingOrg(orgId);
    router.back();
  };

  if (!organizations) {
    return (
      <View style={{ flex: 1, justifyContent: "center" }}>
        {error || !isOnline ? (
          <LoadFailed what="your organizations" onRetry={() => mutate()} />
        ) : (
          <ActivityIndicator />
        )}
      </View>
    );
  }

  return (
    // No backgroundColor: the formSheet's own material shows through, matching
    // the translucent native header above it.
    <ScrollView
      style={{ flex: 1 }}
      contentContainerStyle={{
        paddingHorizontal: screenPadding,
        paddingTop: 12,
        paddingBottom: bottom + 24,
      }}
      contentInsetAdjustmentBehavior="automatic"
    >
      {eligibleOrgs.length === 0 ? (
        <EmptyMessage
          icon="bank-account"
          title="No organizations to choose"
          message="Organizations you can use here will show up in this list."
        />
      ) : (
        <ListSection inset="avatar">
          {eligibleOrgs.map((org) => {
            const isSelected = org.id === selected;
            return (
              <ListRow
                key={org.id}
                leading={<OrgAvatar org={org} size={40} />}
                title={org.name}
                chevron={false}
                accessibilityState={{ selected: isSelected }}
                trailing={
                  isSelected && (
                    <Ionicons name="checkmark" size={22} color={palette.blue} />
                  )
                }
                onPress={() => handleSelect(org.id)}
              />
            );
          })}
        </ListSection>
      )}
    </ScrollView>
  );
}
