"use client";
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { Mesh, SkinnedMesh, Texture } from "three";
import { GLTFLoader, type GLTF } from "three/addons/loaders/GLTFLoader.js";
import { defaultSettings, normalizeSettings, readSettings, readGalleryName, writeSettings, type MuseumSettings } from "@/config/museum-settings";

function dispose(gltf: GLTF) {
  const resources = new Set<{ dispose(): void }>();
  gltf.scene.traverse(object => {
    if (!(object instanceof Mesh)) return;
    resources.add(object.geometry);
    if (object instanceof SkinnedMesh) resources.add(object.skeleton);
    for (const material of Array.isArray(object.material) ? object.material : [object.material]) {
      resources.add(material);
      for (const value of Object.values(material)) if (value instanceof Texture) resources.add(value);
    }
  });
  resources.forEach(resource => resource.dispose());
}

export type SaveResult = "saved" | "session-only" | "error" | "cancelled" | "cloud-error";

export function useMuseumSettings(roomId?: string, fallbackName = defaultSettings.museumName, remote?: { cloud: boolean; saveName?: (name: string) => Promise<boolean> }) {
  const [settings, setSettings] = useState<MuseumSettings>(defaultSettings);
  const [loaded, setLoaded] = useState<{ id: string; gltf: GLTF } | null>(null);
  const active = useRef<typeof loaded>(null);
  const initial = useRef(defaultSettings);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState(false);
  const generation = useRef(0);
  const context = useRef({roomId, fallbackName, remote});
  context.current = {roomId, fallbackName, remote};
  const names = useRef<Record<string,string>>({});
  useLayoutEffect(() => {
    let name = fallbackName;
    if (roomId && !remote?.cloud) {
      try { name = names.current[roomId] ?? readGalleryName(localStorage, roomId, fallbackName); } catch { /* Optional storage. */ }
    }
    setSettings(previous => ({...previous,museumName:name}));
  }, [roomId, fallbackName, remote?.cloud]);
  const apply = useCallback(async (draft: MuseumSettings, persist: boolean): Promise<SaveResult> => {
    const token = ++generation.current;
    const next = normalizeSettings(draft);
    const savingRoom = context.current.roomId;
    setPending(true);
    setError(false);
    try {
      const model = active.current?.id === next.characterId ? active.current.gltf
        : await new GLTFLoader().loadAsync(`/assets/characters/${next.characterId}.glb`);
      if (token !== generation.current || savingRoom !== context.current.roomId) {
        if (model !== active.current?.gltf) dispose(model);
        if (token === generation.current) setPending(false);
        return "cancelled";
      }
      if (persist && context.current.remote?.cloud && context.current.remote.saveName) {
        const stored = await context.current.remote.saveName(next.museumName);
        if (!stored) { if (model !== active.current?.gltf) dispose(model); setPending(false); return "cloud-error"; }
        if (token !== generation.current || savingRoom !== context.current.roomId) {
          if (model !== active.current?.gltf) dispose(model);
          if (token === generation.current) setPending(false);
          return "cancelled";
        }
      }
      // Commit all fields only after the requested character is ready.
      if (model !== active.current?.gltf) {
        active.current = { id: next.characterId, gltf: model };
        setLoaded(active.current);
      }
      if (persist && !context.current.remote?.cloud && savingRoom === "101") names.current[savingRoom] = next.museumName;
      setSettings(next);
      let stored = true;
      if (persist) {
        try { stored = writeSettings(localStorage, next, context.current.remote?.cloud ? "" : savingRoom ?? ""); } catch { stored = false; }
      }
      setPending(false);
      return stored ? "saved" : "session-only";
    } catch {
      if (token !== generation.current) return "cancelled";
      setPending(false);
      setError(true);
      return "error";
    }
  }, []);
  useEffect(() => {
    try { initial.current = readSettings(localStorage, context.current.remote?.cloud ? "" : context.current.roomId ?? "", context.current.fallbackName); } catch { initial.current = defaultSettings; }
    void apply(initial.current, false);
    return () => { generation.current++; };
  }, [apply]);
  useEffect(() => () => { if (loaded) dispose(loaded.gltf); }, [loaded]);
  return {
    settings, loaded, pending, error,
    nameForGallery: (id: string, fallback: string) => {
      if (names.current[id]) return names.current[id];
      try { return readGalleryName(localStorage, id, fallback); } catch { return fallback; }
    },
    save: (draft: MuseumSettings) => apply(draft, true),
    retry: () => apply(initial.current, false),
    cancel: () => { generation.current++; setPending(false); setError(false); },
  };
}
