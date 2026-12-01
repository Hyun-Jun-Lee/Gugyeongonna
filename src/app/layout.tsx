import type { Metadata } from "next";
import "./globals.css";
export const metadata: Metadata = {
  title: "구경온나 — 작은 박물관",
  description: "오래된 돌벽과 나무 바닥 사이, 나만의 작은 박물관을 산책하세요.",
};
export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="ko">
      <body>{children}</body>
    </html>
  );
}
