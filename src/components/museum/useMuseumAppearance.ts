"use client";
import { useEffect, useState } from "react";
import { defaultAppearance, normalizeAppearance, readAppearance, writeAppearance, type Appearance } from "@/config/museum-appearance";

export function useMuseumAppearance() {
  const [applied, setApplied] = useState<Appearance>(defaultAppearance);
  const [draft, setDraft] = useState<Appearance | null>(null);
  const [ready, setReady] = useState(false);
  const [sessionOnly, setSessionOnly] = useState(false);
  useEffect(() => {
    try { setApplied(readAppearance(localStorage)); } catch { /* Browser storage is optional. */ }
    setReady(true);
  }, []);
  function open() {
    setDraft(normalizeAppearance(applied));
    setSessionOnly(false);
  }
  function edit(next: Appearance) { setDraft(normalizeAppearance(next)); setSessionOnly(false); }
  function close() { setDraft(null); setSessionOnly(false); }
  function save() {
    if (!draft) return false;
    const next = normalizeAppearance(draft);
    setApplied(next);
    let stored = false;
    try { stored = writeAppearance(localStorage, next); } catch { /* Access itself may be denied. */ }
    setSessionOnly(!stored);
    return stored;
  }
  return { appearance: draft ?? applied, draft, ready, sessionOnly, open, edit, close, save };
}
