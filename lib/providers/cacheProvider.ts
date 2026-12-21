import { File, Directory, Paths } from "expo-file-system";
import { useEffect } from "react";
import { AppState, InteractionManager } from "react-native";
import { Cache, State } from "swr";
import { useDebouncedCallback } from "use-debounce";

type CacheValue = unknown;

export class CacheProvider implements Cache<CacheValue> {
  private map: Map<string, State<CacheValue, Error>>;
  private cacheDir: string;
  private cacheFile: string;
  private isInitialized: boolean = false;
  // True while signed out. Requests still in flight at sign-out would otherwise
  // write the old account's data back after it was wiped.
  private isWiped: boolean = false;
  private wipedKeys: Set<string> = new Set();

  constructor() {
    this.map = new Map();
    const appCacheDir = new Directory(Paths.cache, "app-cache");
    this.cacheDir = appCacheDir.uri;
    this.cacheFile = new File(appCacheDir, "cache.json").uri;
  }

  async initialize() {
    if (this.isInitialized) return;

    try {
      await this.ensureCacheDirectory();
      const cacheFile = new File(Paths.cache, "app-cache", "cache.json");
      if (await cacheFile.exists) {
        const data = await cacheFile.text();
        if (this.isWiped) return;
        let entries: unknown;
        try {
          entries = JSON.parse(data);
        } catch (parseError) {
          try {
            cacheFile.delete();
          } catch {
            // the next save() overwrites it anyway
          }
          throw parseError;
        }

        if (Array.isArray(entries)) {
          entries.forEach((entry) => {
            if (!Array.isArray(entry) || entry.length < 2) return;
            const [key, value] = entry as [unknown, State<CacheValue, Error>];
            if (
              typeof key !== "string" ||
              value === null ||
              value === undefined
            )
              return;
            // Older versions could save an empty response as "". Screens expect
            // a list or an object and can crash on it at every launch.
            if (value.data === "") return;
            // Never overwrite an entry written since startup. `initialize()` is a
            // floating async call while get/set are synchronous, so a fetch that
            // lands first (e.g. a receipt upload revalidating) would otherwise be
            // clobbered by the stale value from the previous session's file.
            if (this.map.has(key)) return;
            this.map.set(key, value);
          });
        }
      }
      this.isInitialized = true;
    } catch (error) {
      console.error("Error initializing cache", error, {
        context: { cacheSize: this.map.size },
      });
    }
  }

  private async ensureCacheDirectory() {
    try {
      const cacheDir = new Directory(Paths.cache, "app-cache");
      if (!(await cacheDir.exists)) {
        await cacheDir.create();
      }
    } catch (error) {
      console.error("Error ensuring cache directory", error, {
        context: { cacheDir: this.cacheDir },
      });
      throw error; // Re-throw as this is critical for cache functionality
    }
  }

  async save() {
    if (this.isWiped || this.map.size === 0) return;

    try {
      await this.ensureCacheDirectory();
      const cacheDir = new Directory(Paths.cache, "app-cache");
      const cacheFile = new File(cacheDir, "cache.json");
      const tempFile = new File(cacheDir, "cache.json.tmp");
      if (await tempFile.exists) {
        tempFile.delete();
      }
      await tempFile.write(JSON.stringify(Array.from(this.map.entries())));
      if (this.isWiped) {
        if (tempFile.exists) tempFile.delete();
        return;
      }
      await tempFile.move(cacheFile, { overwrite: true });
      // Signed out while the file was being moved into place.
      if (this.isWiped) this.deleteFiles();
    } catch (error) {
      console.error("Error saving cache", error, {
        context: { cacheSize: this.map.size },
      });
    }
  }

  /** Erase everything in memory and on disk, and store nothing until `resume`. */
  wipe(): void {
    this.isWiped = true;
    for (const key of this.map.keys()) this.wipedKeys.add(key);
    this.map.clear();
    this.deleteFiles();
  }

  /** Start storing data again. Returns the keys dropped since `wipe`. */
  resume(): string[] {
    const keys = Array.from(this.wipedKeys);
    this.wipedKeys.clear();
    this.isWiped = false;
    return keys;
  }

  private deleteFiles(): void {
    for (const name of ["cache.json", "cache.json.tmp"]) {
      try {
        const file = new File(Paths.cache, "app-cache", name);
        if (file.exists) file.delete();
      } catch (error) {
        console.error("Error deleting saved cache", error, {
          context: { file: name },
        });
      }
    }
  }

  get(key: string): State<CacheValue, Error> | undefined {
    return this.map.get(key);
  }

  set(key: string, value: State<CacheValue, Error>): void {
    if (this.isWiped) {
      this.wipedKeys.add(key);
      return;
    }
    this.map.set(key, value);
  }

  delete(key: string): boolean {
    return this.map.delete(key);
  }

  clear(): void {
    this.map.clear();
  }

  // SWR Cache interface implementation
  keys(): IterableIterator<string> {
    return this.map.keys();
  }
}

// Create a singleton instance
const cacheProvider = new CacheProvider();

// Initialize cache when the app starts
(async () => {
  await cacheProvider.initialize();
})();

// Set up app state listeners for saving cache
AppState.addEventListener("change", (nextAppState) => {
  if (nextAppState === "background" || nextAppState === "inactive") {
    InteractionManager.runAfterInteractions(() => {
      cacheProvider.save();
    });
  }
});

// Export a hook for using the cache
export function useCache() {
  const saveCache = useDebouncedCallback(() => {
    cacheProvider.save();
  }, 10000);

  // Set up automatic saving
  useEffect(() => {
    const subscription = AppState.addEventListener("change", (nextAppState) => {
      if (nextAppState === "background" || nextAppState === "inactive") {
        saveCache();
      }
    });

    return () => {
      subscription.remove();
    };
  }, [saveCache]);

  return cacheProvider;
}

export default cacheProvider;
