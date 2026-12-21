import { Ionicons } from "@expo/vector-icons";
import { formatDistanceToNow, parseISO } from "date-fns";
import { useTheme } from "expo-router/react-navigation";
import { useState } from "react";
import { Pressable, View } from "react-native";

import FileViewerModal from "@/components/FileViewerModal";
import { Text } from "@/components/Text";
import UserMention from "@/components/UserMention";
import IComment from "@/lib/types/Comment";
import { useIsDark } from "@/lib/useColorScheme";
import { palette } from "@/styles/theme";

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

  return (
    <View>
      <View
        style={{
          backgroundColor: themeColors.card,
          borderWidth: 1,
          borderColor: isDark ? "#3B4858" : "rgba(51,142,218,.25)",
          borderRadius: 8,
          padding: 16,
          ...(comment.admin_only && {
            borderColor: "#ff8c37",
            borderStyle: "dashed",
          }),
        }}
      >
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            marginBottom: 4,
            borderBottomWidth: 1,
            borderColor: isDark ? "#3B4858" : "#EBF4FA",
            paddingBottom: 8,
            backgroundColor: comment.admin_only
              ? isDark
                ? "#3B2E2A"
                : "#FFF4EB"
              : isDark
                ? "#262F3B"
                : "#EBF4FA",
            margin: -16,
            paddingHorizontal: 16,
            paddingTop: 6,
            borderTopLeftRadius: 14,
            borderTopRightRadius: 14,
          }}
        >
          <View style={{ flex: 1 }}>
            <View
              style={{
                flexDirection: "row",
                alignItems: "center",
                justifyContent: "space-between",
              }}
            >
              <UserMention user={comment.user} scale={0.9} />

              <Text
                style={{
                  color: palette.muted,
                  fontSize: 10,
                  fontWeight: "500",
                }}
              >
                {formatDistanceToNow(parseISO(comment.created_at))} ago
              </Text>
            </View>
          </View>
        </View>

        <Text
          style={{
            color: themeColors.text,
            fontSize: 15,
            lineHeight: 22,
            paddingTop: 4,
            marginBottom: comment.file ? 12 : 0,
          }}
          selectable
        >
          {comment.content}
        </Text>

        {comment.file && (
          <Pressable
            accessibilityRole="button"
            style={({ pressed }) => ({
              flexDirection: "row",
              alignItems: "center",
              backgroundColor: themeColors.background,
              borderRadius: 10,
              padding: 12,
              borderWidth: 1,
              borderColor: themeColors.border,
              marginTop: 8,
              opacity: pressed ? 0.7 : 1,
            })}
            onPress={() => setFileViewerVisible(true)}
          >
            <View
              style={{
                width: 32,
                height: 32,
                borderRadius: 6,
                backgroundColor: palette.primary + "15",
                alignItems: "center",
                justifyContent: "center",
                marginRight: 12,
              }}
            >
              <Ionicons
                name={getFileIcon(getFileName(comment.file))}
                size={16}
                color={palette.primary}
              />
            </View>

            <View style={{ flex: 1 }}>
              <Text
                style={{
                  color: themeColors.text,
                  fontSize: 14,
                  fontWeight: "500",
                  marginBottom: 2,
                }}
                numberOfLines={1}
              >
                {getFileName(comment.file)}
              </Text>
              <Text
                style={{
                  color: palette.muted,
                  fontSize: 12,
                }}
              >
                Tap to view
              </Text>
            </View>

            <Ionicons name="chevron-forward" size={16} color={palette.muted} />
          </Pressable>
        )}
      </View>

      <FileViewerModal
        fileUrl={comment.file || null}
        filename={comment.file ? getFileName(comment.file) : null}
        visible={fileViewerVisible}
        onRequestClose={() => setFileViewerVisible(false)}
      />
    </View>
  );
}
