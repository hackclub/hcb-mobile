import { Ionicons } from "@expo/vector-icons";
import { useTheme } from "expo-router/react-navigation";
import { useEffect, useState } from "react";
import { View, TextInput, Alert, Keyboard, Pressable } from "react-native";
import useSWR, { useSWRConfig } from "swr";

import {
  useCommentFileActionSheet,
  SelectedFile,
} from "./CommentFileActionSheet";

import Button from "@/components/Button";
import { Text } from "@/components/Text";
import { parseApiError } from "@/lib/alertUtils";
import useClient from "@/lib/client";
import User from "@/lib/types/User";
import { useIsDark } from "@/lib/useColorScheme";
import {
  cardBorderColor,
  fillColor,
  palette,
  placeholderColor,
  radii,
  readableTextColor,
} from "@/styles/theme";
import * as Haptics from "@/utils/haptics";
import { maybeRequestReview } from "@/utils/storeReview";

interface CommentFieldProps {
  orgId: string;
  transactionId: string;
  /** Called when the keyboard has opened for this box. */
  onKeyboardShown?: () => void;
}

export default function CommentField({
  orgId,
  transactionId,
  onKeyboardShown,
}: CommentFieldProps) {
  const { colors: themeColors } = useTheme();
  const isDark = useIsDark();
  const { data: user } = useSWR<User>("user");
  const [focused, setFocused] = useState(false);
  const [comment, setComment] = useState("");
  const [selectedFile, setSelectedFile] = useState<SelectedFile | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [adminOnly, setAdminOnly] = useState(false);
  const hcb = useClient();
  const { handleActionSheet } = useCommentFileActionSheet();
  const { mutate: globalMutate } = useSWRConfig();

  useEffect(() => {
    if (!focused || !onKeyboardShown) return;
    const subscription = Keyboard.addListener(
      "keyboardDidShow",
      onKeyboardShown,
    );
    return () => subscription.remove();
  }, [focused, onKeyboardShown]);

  const pickFile = async () => {
    try {
      const result = await handleActionSheet();
      if (result) {
        setSelectedFile(result);
      }
    } catch (error) {
      Alert.alert("Error", "Failed to pick file");
    }
  };

  const removeFile = () => {
    setSelectedFile(null);
  };

  const submitComment = async () => {
    if (isSubmitting) {
      return;
    }

    if (!comment.trim()) {
      Alert.alert("Error", "Please enter a comment");
      return;
    }

    setIsSubmitting(true);
    try {
      const body = new FormData();
      body.append("content", comment.trim());

      if (adminOnly) {
        body.append("admin_only", "true");
      }

      if (selectedFile) {
        body.append("file", {
          uri: selectedFile.uri,
          name: selectedFile.name,
          type: selectedFile.mimeType,
        } as unknown as Blob);
      }

      await hcb.post(
        `organizations/${orgId}/transactions/${transactionId}/comments`,
        {
          body,
        },
      );

      setComment("");
      setSelectedFile(null);
      setAdminOnly(false);
      setIsSubmitting(false);

      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);

      globalMutate(
        (key) =>
          typeof key === "string" &&
          key.includes(`/transactions/${transactionId}/comments`),
      );
      maybeRequestReview();
    } catch (error) {
      console.error("Error adding comment:", error);
      Alert.alert("Error", await parseApiError(error, "Failed to add comment"));
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!user) {
    return null;
  }

  const iconColor = readableTextColor(palette.muted, isDark);
  const orange = readableTextColor(palette.orange, isDark);

  return (
    <View
      style={{
        backgroundColor: themeColors.card,
        borderWidth: 1,
        borderColor: adminOnly
          ? palette.orange
          : focused
            ? palette.blue
            : cardBorderColor(isDark),
        borderStyle: adminOnly ? "dashed" : "solid",
        borderRadius: radii.lg,
      }}
    >
      <TextInput
        style={{
          minHeight: 48,
          paddingHorizontal: 16,
          paddingTop: 14,
          paddingBottom: 6,
          fontSize: 16,
          color: themeColors.text,
        }}
        accessibilityLabel="Comment"
        placeholder="Add a comment"
        placeholderTextColor={placeholderColor(isDark)}
        value={comment}
        onChangeText={setComment}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        multiline
        textAlignVertical="top"
      />

      {selectedFile && (
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            gap: 8,
            marginHorizontal: 16,
            marginTop: 6,
            paddingLeft: 12,
            borderRadius: radii.md,
            backgroundColor: fillColor(isDark),
          }}
        >
          <Ionicons name="document-outline" size={18} color={iconColor} />
          <Text
            numberOfLines={1}
            style={{
              flex: 1,
              color: themeColors.text,
              fontSize: 14,
              paddingVertical: 10,
            }}
          >
            {selectedFile.name}
          </Text>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Remove file"
            onPress={removeFile}
            style={({ pressed }) => ({
              padding: 12,
              opacity: pressed ? 0.6 : 1,
            })}
          >
            <Ionicons name="close-circle" size={20} color={iconColor} />
          </Pressable>
        </View>
      )}

      <View
        style={{
          flexDirection: "row",
          flexWrap: "wrap",
          alignItems: "center",
          gap: 6,
          paddingLeft: 6,
          paddingRight: 10,
          paddingBottom: 6,
        }}
      >
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={selectedFile ? "Replace file" : "Attach a file"}
          onPress={pickFile}
          style={({ pressed }) => ({
            width: 44,
            height: 44,
            alignItems: "center",
            justifyContent: "center",
            opacity: pressed ? 0.6 : 1,
          })}
        >
          <Ionicons name="attach" size={24} color={iconColor} />
        </Pressable>

        {(user?.admin || user?.auditor) && (
          <Pressable
            accessibilityRole="checkbox"
            accessibilityLabel="Admin only comment"
            accessibilityState={{ checked: adminOnly }}
            onPress={() => setAdminOnly(!adminOnly)}
            style={{
              flexDirection: "row",
              alignItems: "center",
              gap: 6,
              minHeight: 44,
              paddingRight: 8,
            }}
          >
            <Ionicons
              name={adminOnly ? "checkbox" : "square-outline"}
              color={adminOnly ? orange : iconColor}
              size={20}
            />
            <Text
              style={{
                fontSize: 15,
                fontWeight: "500",
                color: adminOnly ? palette.orange : palette.muted,
              }}
            >
              Admin only
            </Text>
          </Pressable>
        )}

        <View style={{ flex: 1 }} />

        <Button
          size="small"
          accessibilityLabel="Send comment"
          onPress={submitComment}
          loading={isSubmitting}
          disabled={!comment.trim() && !selectedFile}
        >
          Send
        </Button>
      </View>
    </View>
  );
}
