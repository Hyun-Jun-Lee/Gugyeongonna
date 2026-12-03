"use client";
import { useFrame, useThree } from "@react-three/fiber";
import { useRef, type RefObject } from "react";
import { OrthographicCamera } from "three";
import { fitGalleryCamera, type GalleryView } from "@/config/camera";
export function GalleryCamera({ view }: { view: RefObject<GalleryView> }) {
  const { camera, size } = useThree();
  const previous = useRef("");
  useFrame(() => {
    const state = view.current;
    const key = [size.width, size.height, state.zoom, state.panX, state.panY].join(":");
    if (key === previous.current || !(camera instanceof OrthographicCamera)) return;
    fitGalleryCamera(camera, size.width, size.height, state);
    previous.current = key;
  }, -2);
  return null;
}
