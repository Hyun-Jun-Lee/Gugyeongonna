"use client";
import { useEffect, useState } from "react";
import { defaultAppearance, normalizeAppearance, readAppearance, writeAppearance, type Appearance } from "@/config/museum-appearance";

export function useMuseumAppearance(roomId = "101", fallback: Appearance = defaultAppearance, cloud = false) {
  const [rooms, setRooms] = useState<Record<string, Appearance>>({});
  const [editing, setEditing] = useState<{roomId:string; value:Appearance} | null>(null);
  const [failedRoom, setFailedRoom] = useState<string | null>(null);
  const applied = cloud ? fallback : rooms[roomId] ?? fallback;
  const draft = editing?.roomId === roomId ? editing.value : null;
  const ready = cloud || Object.hasOwn(rooms, roomId);
  useEffect(() => {
    if (ready) return;
    let initial = normalizeAppearance(fallback);
    try { initial = readAppearance(localStorage, roomId, fallback); } catch { /* Storage is optional. */ }
    setRooms(previous => ({...previous, [roomId]:initial}));
  }, [roomId, fallback, ready]);
  function open() { if (ready) setEditing({roomId,value:normalizeAppearance(applied)}); setFailedRoom(null); }
  function edit(next: Appearance) { setEditing({roomId,value:normalizeAppearance(next)}); setFailedRoom(null); }
  function close() { setEditing(null); setFailedRoom(null); }
  function save() {
    if (cloud) return false;
    if (!draft) return false;
    const next = normalizeAppearance(draft);
    setRooms(previous => ({...previous,[roomId]:next}));
    let stored = false;
    try { stored = writeAppearance(localStorage, next, roomId); } catch { /* Storage is optional. */ }
    setFailedRoom(stored ? null : roomId);
    return stored;
  }
  return { appearance: draft ?? applied, draft, ready, sessionOnly:failedRoom===roomId, open, edit, close, save };
}
