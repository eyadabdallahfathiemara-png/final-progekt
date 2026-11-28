"use client";

import { useEffect } from "react";

export function TeamActivitySessionExpiry({ expiresAt }: { expiresAt: number }) {
  useEffect(() => {
    const remaining = Math.max(0, expiresAt * 1000 - Date.now());
    const timer = window.setTimeout(() => window.location.reload(), remaining + 100);
    return () => window.clearTimeout(timer);
  }, [expiresAt]);

  return null;
}
