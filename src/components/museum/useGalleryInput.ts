"use client";
import { useEffect, type RefObject } from "react";
import { useThree } from "@react-three/fiber";
import { OrthographicCamera } from "three";
import { zoomView, type GalleryView } from "@/config/camera";
export function useGalleryInput(enabled: boolean, onClick: (x: number, y: number) => void, view: RefObject<GalleryView>) {
  const { gl, camera } = useThree();
  useEffect(() => {
    if (!enabled) return;
    const canvas = gl.domElement;
    const pointers = new Map<number, { x: number; y: number }>();
    let start = { x: 0, y: 0 }, moved = false;
    const pair = () => {
      const [a, b] = [...pointers.values()];
      return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, distance: Math.hypot(a.x - b.x, a.y - b.y) };
    };
    const pan = (dx: number, dy: number) => {
      if (view.current.zoom <= 1 || !(camera instanceof OrthographicCamera)) return;
      view.current.panX -= dx / camera.zoom;
      view.current.panY += dy / camera.zoom;
      zoomView(view.current, 1);
    };
    const down = (e: PointerEvent) => {
      if (e.button !== 0 || pointers.size >= 2) return;
      if (!pointers.size) { start = { x: e.clientX, y: e.clientY }; moved = false; }
      else moved = true;
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      canvas.setPointerCapture(e.pointerId);
      e.preventDefault();
    };
    const move = (e: PointerEvent) => {
      const previous = pointers.get(e.pointerId);
      if (!previous) return;
      if (pointers.size === 2) {
        const before = pair();
        pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
        const after = pair();
        if (before.distance > 2) zoomView(view.current, after.distance / before.distance);
        pan(after.x - before.x, after.y - before.y);
        moved = true;
      } else {
        if (Math.hypot(e.clientX - start.x, e.clientY - start.y) > 6) moved = true;
        if (moved) pan(e.clientX - previous.x, e.clientY - previous.y);
        pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      }
    };
    const up = (e: PointerEvent) => {
      if (!pointers.has(e.pointerId)) return;
      const click = e.type === "pointerup" && pointers.size === 1 && !moved &&
        Math.hypot(e.clientX - start.x, e.clientY - start.y) < 6;
      pointers.delete(e.pointerId);
      if (canvas.hasPointerCapture(e.pointerId)) canvas.releasePointerCapture(e.pointerId);
      if (click) onClick(e.clientX, e.clientY);
    };
    const clear = () => {
      for (const id of pointers.keys()) if (canvas.hasPointerCapture(id)) canvas.releasePointerCapture(id);
      pointers.clear(); moved = true;
    };
    const wheel = (e: WheelEvent) => {
      e.preventDefault();
      zoomView(view.current, Math.exp(-Math.max(-100, Math.min(100, e.deltaY)) * 0.002));
    };
    canvas.addEventListener("pointerdown", down);
    canvas.addEventListener("pointermove", move);
    canvas.addEventListener("pointerup", up);
    canvas.addEventListener("pointercancel", up);
    canvas.addEventListener("lostpointercapture", up);
    canvas.addEventListener("wheel", wheel, { passive: false });
    window.addEventListener("blur", clear);
    document.addEventListener("visibilitychange", clear);
    return () => {
      clear();
      canvas.removeEventListener("pointerdown", down);
      canvas.removeEventListener("pointermove", move);
      canvas.removeEventListener("pointerup", up);
      canvas.removeEventListener("pointercancel", up);
      canvas.removeEventListener("lostpointercapture", up);
      canvas.removeEventListener("wheel", wheel);
      window.removeEventListener("blur", clear);
      document.removeEventListener("visibilitychange", clear);
    };
  }, [enabled, onClick, view, gl, camera]);
}
