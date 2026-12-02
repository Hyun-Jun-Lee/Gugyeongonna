"use client";
import { useEffect, useRef } from "react";
import { useThree } from "@react-three/fiber";
import { initialOrbit, rotateOrbit } from "@/config/camera";

export function useOrbitCamera(enabled: boolean, onClick: (x: number, y: number) => void) {
  const { gl } = useThree();
  const orbit = useRef({ ...initialOrbit });
  useEffect(() => {
    if (!enabled) return;
    const canvas = gl.domElement;
    let drag: { id: number; x: number; y: number; startX: number; startY: number; rotating: boolean } | null = null;
    const stop = () => {
      const id = drag?.id;
      drag = null;
      if (id !== undefined && canvas.hasPointerCapture(id)) canvas.releasePointerCapture(id);
      canvas.style.cursor = "grab";
    };
    const down = (event: PointerEvent) => {
      if (!event.isPrimary || event.button !== 0 || drag) return;
      drag = { id: event.pointerId, x: event.clientX, y: event.clientY, startX: event.clientX, startY: event.clientY, rotating: false };
      canvas.setPointerCapture(event.pointerId);
      canvas.style.cursor = "grabbing";
      event.preventDefault();
    };
    const move = (event: PointerEvent) => {
      if (!drag || drag.id !== event.pointerId) return;
      if (!drag.rotating && Math.hypot(event.clientX - drag.startX, event.clientY - drag.startY) < 6) return;
      drag.rotating = true;
      orbit.current = rotateOrbit(orbit.current, event.clientX - drag.x, event.clientY - drag.y);
      drag.x = event.clientX;
      drag.y = event.clientY;
    };
    const up = (event: PointerEvent) => {
      if (drag?.id !== event.pointerId) return;
      const clicked = event.type === "pointerup" && !drag.rotating &&
        Math.hypot(event.clientX - drag.startX, event.clientY - drag.startY) < 6;
      stop();
      if (clicked) onClick(event.clientX, event.clientY);
    };
    canvas.style.cursor = "grab";
    canvas.addEventListener("pointerdown", down);
    canvas.addEventListener("pointermove", move);
    canvas.addEventListener("pointerup", up);
    canvas.addEventListener("pointercancel", up);
    canvas.addEventListener("lostpointercapture", up);
    window.addEventListener("blur", stop);
    document.addEventListener("visibilitychange", stop);
    return () => {
      stop();
      canvas.style.cursor = "";
      canvas.removeEventListener("pointerdown", down);
      canvas.removeEventListener("pointermove", move);
      canvas.removeEventListener("pointerup", up);
      canvas.removeEventListener("pointercancel", up);
      canvas.removeEventListener("lostpointercapture", up);
      window.removeEventListener("blur", stop);
      document.removeEventListener("visibilitychange", stop);
    };
  }, [enabled, gl, onClick]);
  return orbit;
}
