import { Ionicons } from "@expo/vector-icons";
import { router, useLocalSearchParams, useNavigation } from "expo-router";
import { useTheme } from "expo-router/react-navigation";
import { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  ScrollView,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import Button from "@/components/Button";
import LoadFailed from "@/components/LoadFailed";
import TagChip from "@/components/tags/TagChip";
import EmptyMessage from "@/components/ui/EmptyMessage";
import { ListRow, ListSection } from "@/components/ui/List";
import {
  parseApiError,
  showAlert,
  showDestructiveAlert,
} from "@/lib/alertUtils";
import useClient from "@/lib/client";
import Tag from "@/lib/types/Tag";
import { useIsDark } from "@/lib/useColorScheme";
import { useHeaderInset } from "@/lib/useHeaderInset";
import { useOfflineSWR } from "@/lib/useOfflineSWR";
import { palette, readableTextColor, screenPadding } from "@/styles/theme";

export default function TagsPage() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { colors: themeColors } = useTheme();
  const hcb = useClient();
  const navigation = useNavigation();
  const iconColor = readableTextColor(palette.muted, useIsDark());
  const headerInset = useHeaderInset();
  const { bottom } = useSafeAreaInsets();
  const [refreshing, setRefreshing] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const {
    data: tags,
    isLoading,
    mutate: refreshTags,
  } = useOfflineSWR<Tag[]>(`tags?organization_id=${id}`);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    try {
      await refreshTags();
    } finally {
      setRefreshing(false);
    }
  }, [refreshTags]);

  const openNewTag = useCallback(
    () =>
      router.push({
        pathname: "/(events)/[id]/tags/new",
        params: { id },
      }),
    [id],
  );

  useEffect(() => {
    navigation.setOptions({
      headerRight: () => (
        <Pressable
          onPress={openNewTag}
          style={({ pressed }) => ({ padding: 8, opacity: pressed ? 0.6 : 1 })}
          accessibilityLabel="New tag"
          accessibilityRole="button"
        >
          <Ionicons name="add" size={26} color={themeColors.text} />
        </Pressable>
      ),
    });
  }, [navigation, openNewTag, themeColors.text]);

  const handleDelete = (tag: Tag) => {
    showDestructiveAlert(
      "Delete tag",
      `Delete "${tag.label}"? It will be removed from all tagged transactions.`,
      "Delete",
      async () => {
        setDeletingId(tag.id);
        try {
          await hcb.delete(`tags/${tag.id}`);
          refreshTags();
        } catch (err) {
          console.error("Tag deletion failed", err, {
            context: { tagId: tag.id, action: "delete_tag" },
          });
          showAlert("Error", await parseApiError(err));
        } finally {
          setDeletingId(null);
        }
      },
    );
  };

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
      {tags?.length ? (
        <ListSection footer="Use tags to organize and filter transactions.">
          {tags.map((tag) => (
            <ListRow
              key={tag.id}
              title={<TagChip tag={tag} />}
              trailing={
                <Pressable
                  onPress={() => handleDelete(tag)}
                  disabled={deletingId === tag.id}
                  accessibilityRole="button"
                  accessibilityLabel={`Delete tag ${tag.label}`}
                  style={({ pressed }) => ({
                    width: 44,
                    height: 44,
                    marginVertical: -7,
                    marginRight: -12,
                    alignItems: "center",
                    justifyContent: "center",
                    opacity: pressed || deletingId === tag.id ? 0.4 : 1,
                  })}
                >
                  {deletingId === tag.id ? (
                    <ActivityIndicator size="small" color={iconColor} />
                  ) : (
                    <Ionicons
                      name="trash-outline"
                      size={20}
                      color={iconColor}
                    />
                  )}
                </Pressable>
              }
            />
          ))}
        </ListSection>
      ) : tags ? (
        <EmptyMessage
          ionicon="pricetag-outline"
          title="No tags yet"
          message="Create tags to organize and filter transactions."
        >
          <Button variant="green" onPress={openNewTag}>
            New tag
          </Button>
        </EmptyMessage>
      ) : isLoading ? (
        <ActivityIndicator style={{ paddingTop: 40 }} />
      ) : (
        <LoadFailed what="tags" onRetry={() => refreshTags()} />
      )}
    </ScrollView>
  );
}
