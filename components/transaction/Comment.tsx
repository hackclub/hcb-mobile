import { Ionicons } from "@expo/vector-icons";
import { formatDistanceToNow, parseISO } from "date-fns";
import { useTheme } from "expo-router/react-navigation";
import { useState } from "react";
import { Pressable, View } from "react-native";

import Badge from "@/components/Badge";
import FileViewerModal from "@/components/FileViewerModal";
import { Text } from "@/components/Text";
import Card from "@/components/ui/Card";
import UserMention from "@/components/UserMention";
import IComment from "@/lib/types/Comment";
import { useIsDark } from "@/lib/useColorScheme";
import { fillColor, palette, radii, readableTextColor } from "@/styles/theme";

export default function Comment({ comment }: { comment: IComment }) {
  const { colors: themeColors } = useTheme();
  const [fileViewerVisible, setFileViewerVisible] = useState(false);
  const isDark = useIsDark();

  const getFileIcon = (filename: string) => {
    const extension = filename.split(".").pop()?.toLowerCase();

    if (
      ["jpg", "jpeg", "png", "gif", "webp", "bmp", "tiff"].includes(
        extension || "",
      )
    ) {
      return "image-outline";
    } else if (["pdf"].includes(extension || "")) {
      return "document-text-outline";
    } else if (["doc", "docx"].includes(extension || "")) {
      return "document-outline";
    } else if (["xls", "xlsx"].includes(extension || "")) {
      return "grid-outline";
    } else if (["ppt", "pptx"].includes(extension || "")) {
      return "easel-outline";
    } else if (["zip", "rar", "7z"].includes(extension || "")) {
      return "archive-outline";
    } else {
      return "document-attach-outline";
    }
  };

  const getFileName = (fileUrl: string): string => {
    return fileUrl.split("/").pop() || "Attachment";
  };

  const age = `${formatDistanceToNow(parseISO(comment.created_at))} ago`;

  return (
    <>
      <Card
        style={{
          padding: 16,
          gap: 8,
          ...(comment.admin_only && {
            borderColor: palette.orange,
            borderStyle: "dashed",
          }),
        }}
      >
        <View
          style={{
            flexDirection: "row",
            flexWrap: "wrap",
            alignItems: "center",
            justifyContent: "space-between",
            columnGap: 12,
            rowGap: 4,
          }}
        >
          <UserMention user={comment.user} fontSize={15} fontWeight="600" />
          <Text style={{ color: palette.muted, fontSize: 13 }}>{age}</Text>
        </View>

        {comment.admin_only && <Badge color={palette.orange}>Admin only</Badge>}

        <Text style={{ color: themeColors.text, lineHeight: 22 }} selectable>
          {comment.content}
        </Text>

        {comment.file && (
          <Pressable
            accessibilityRole="button"
            accessibilityHint="Opens the file"
            style={({ pressed }) => ({
              flexDirection: "row",
              alignItems: "center",
              gap: 10,
              minHeight: 44,
              marginTop: 2,
              paddingHorizontal: 12,
              paddingVertical: 10,
              borderRadius: radii.md,
              backgroundColor: fillColor(isDark),
              opacity: pressed ? 0.6 : 1,
            })}
            onPress={() => setFileViewerVisible(true)}
          >
            <Ionicons
              name={getFileIcon(getFileName(comment.file))}
              size={20}
              color={readableTextColor(palette.muted, isDark)}
            />
            <Text
              style={{ color: themeColors.text, fontSize: 15, flex: 1 }}
              numberOfLines={1}
            >
              {getFileName(comment.file)}
            </Text>
            <Ionicons name="chevron-forward" size={18} color={palette.muted} />
          </Pressable>
        )}
      </Card>

      <FileViewerModal
        fileUrl={comment.file || null}
        filename={comment.file ? getFileName(comment.file) : null}
        visible={fileViewerVisible}
        onRequestClose={() => setFileViewerVisible(false)}
      />
    </>
  );
}
