"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { Mesh, SkinnedMesh, Texture } from "three";
import { GLTFLoader, type GLTF } from "three/addons/loaders/GLTFLoader.js";
import { defaultSettings, normalizeSettings, readSettings, writeSettings, type MuseumSettings } from "@/config/museum-settings";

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

export type SaveResult = "saved" | "session-only" | "error" | "cancelled";

export function useMuseumSettings() {
  const [settings, setSettings] = useState<MuseumSettings>(defaultSettings);
  const [loaded, setLoaded] = useState<{ id: string; gltf: GLTF } | null>(null);
  const active = useRef<typeof loaded>(null);
  const initial = useRef(defaultSettings);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState(false);
  const generation = useRef(0);
  const apply = useCallback(async (draft: MuseumSettings, persist: boolean): Promise<SaveResult> => {
    const token = ++generation.current;
    const next = normalizeSettings(draft);
    setPending(true);
    setError(false);
    try {
      const model = active.current?.id === next.characterId ? active.current.gltf
        : await new GLTFLoader().loadAsync(`/assets/characters/${next.characterId}.glb`);
      if (token !== generation.current) {
        if (model !== active.current?.gltf) dispose(model);
        return "cancelled";
      }
      // Commit all fields only after the requested character is ready.
      if (model !== active.current?.gltf) {
        active.current = { id: next.characterId, gltf: model };
        setLoaded(active.current);
      }
      setSettings(next);
      let stored = true;
      if (persist) {
        try { stored = writeSettings(localStorage, next); } catch { stored = false; }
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
    try { initial.current = readSettings(localStorage); } catch { initial.current = defaultSettings; }
    void apply(initial.current, false);
    return () => { generation.current++; };
  }, [apply]);
  useEffect(() => () => { if (loaded) dispose(loaded.gltf); }, [loaded]);
  return {
    settings, loaded, pending, error,
    save: (draft: MuseumSettings) => apply(draft, true),
    retry: () => apply(initial.current, false),
    cancel: () => { generation.current++; setPending(false); setError(false); },
  };
}
