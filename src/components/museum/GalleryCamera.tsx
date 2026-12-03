"use client";
import { useFrame, useThree } from "@react-three/fiber";
import { useRef, type RefObject } from "react";
import { OrthographicCamera } from "three";
import { fitGalleryCamera, type GalleryView } from "@/config/camera";
import { gallerySpace, type SpaceDefinition } from "@/config/museum-space";
export function GalleryCamera({ view, space = gallerySpace }: { view: RefObject<GalleryView>; space?: SpaceDefinition }) {
  const { camera, size } = useThree();
  const previous = useRef("");
  useFrame(() => {
    const state = view.current;
    const key = [space.id, size.width, size.height, state.zoom, state.panX, state.panY].join(":");
    if (key === previous.current || !(camera instanceof OrthographicCamera)) return;
    fitGalleryCamera(camera, size.width, size.height, state, space);
    previous.current = key;
  }, -2);
  return null;
}
