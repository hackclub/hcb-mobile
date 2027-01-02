import * as Crypto from "expo-crypto";
import { useEffect, useState } from "react";

const hashes = new Map<string, string>();

/**
 * The Gravatar picture for an email, or `null` until its address is worked out.
 * The address fails to load when the email has no Gravatar, so show something
 * else underneath.
 */
export function useGravatar(email: string, size: number): string | null {
  const key = email.trim().toLowerCase();
  const [, setHashed] = useState<string>();

  useEffect(() => {
    if (!key || hashes.has(key)) return;
    let active = true;
    Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, key)
      .then((hash) => {
        hashes.set(key, hash);
        if (active) setHashed(key);
      })
      .catch((error) => console.warn("Couldn't hash an email", error));
    return () => {
      active = false;
    };
  }, [key]);

  const hash = hashes.get(key);
  return hash
    ? `https://www.gravatar.com/avatar/${hash}?s=${Math.round(size)}&d=404`
    : null;
}
