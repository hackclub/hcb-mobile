import { useShareIntentContext as useExpoShareIntentContext } from "expo-share-intent";
import {
  createContext,
  ReactNode,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";

import { SharedFile, toSharedFiles } from "../shareIntent";
import { toast } from "../toast";

interface ShareIntentContextType {
  /** Files shared from another app that haven't been shown to the user yet. */
  pendingFiles: SharedFile[] | null;
  clearPendingFiles: () => void;
}

const ShareIntentContext = createContext<ShareIntentContextType | undefined>(
  undefined,
);

/**
 * The only consumer of expo-share-intent. It copies shared files out as soon as
 * they arrive, because expo-share-intent drops them when the app leaves the
 * foreground, which includes the Face ID prompt and the login browser.
 */
export function ShareIntentProvider({ children }: { children: ReactNode }) {
  const { hasShareIntent, shareIntent, resetShareIntent, error } =
    useExpoShareIntentContext();
  const [pendingFiles, setPendingFiles] = useState<SharedFile[] | null>(null);

  useEffect(() => {
    if (!hasShareIntent) return;

    const files = toSharedFiles(shareIntent.files);
    const skipped = (shareIntent.files?.length ?? 0) - files.length;

    if (files.length > 0) setPendingFiles(files);
    if (files.length === 0 || skipped > 0) {
      toast.show({
        type: "warning",
        title:
          files.length === 0
            ? "Couldn't add what you shared"
            : `Skipped ${skipped} ${skipped === 1 ? "file" : "files"}`,
        message: "Receipts need to be images or PDFs.",
      });
    }
    resetShareIntent();
  }, [hasShareIntent, shareIntent, resetShareIntent]);

  useEffect(() => {
    if (!error) return;
    console.error("Reading shared files failed", new Error(error), {
      context: { action: "share_intent" },
    });
    toast.show({
      type: "error",
      title: "Couldn't open what you shared",
      message: "Please try sharing it again.",
    });
  }, [error]);

  const clearPendingFiles = useCallback(() => setPendingFiles(null), []);

  const value = useMemo(
    () => ({ pendingFiles, clearPendingFiles }),
    [pendingFiles, clearPendingFiles],
  );

  return (
    <ShareIntentContext.Provider value={value}>
      {children}
    </ShareIntentContext.Provider>
  );
}

export function useShareIntentContext() {
  const context = useContext(ShareIntentContext);
  if (context === undefined) {
    throw new Error(
      "useShareIntentContext must be used within a ShareIntentProvider",
    );
  }
  return context;
}
