"use client";
import dynamic from "next/dynamic";
const MuseumExperience = dynamic(() => import("./MuseumExperience"), {
  ssr: false,
  loading: () => (
    <main className="loading-screen">박물관을 준비하고 있어요…</main>
  ),
});
export default function Museum() {
  return <MuseumExperience />;
}
