"use client";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import type { Artwork } from "@/types/artwork";
export function ArtworkDetail({
  artwork,
  onClose,
  resolveSource,
}: {
  artwork: Artwork;
  onClose: () => void;
  resolveSource?: () => Promise<string>;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const closeButton = useRef<HTMLButtonElement>(null);
  const [status, setStatus] = useState<"loading" | "ready" | "error">(
    "loading",
  );
  const resolver = useRef(resolveSource); resolver.current = resolveSource;
  const [source, setSource] = useState(resolveSource ? "" : artwork.originalSrc);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let cancelled = false;
    setStatus("loading");
    if (!resolver.current) { setSource(artwork.originalSrc); return; }
    setSource("");
    void resolver.current().then(url => { if (!cancelled) setSource(url); }).catch(() => { if (!cancelled) setStatus("error"); });
    return () => { cancelled = true; };
  }, [artwork.id, artwork.originalSrc, attempt]);
  useLayoutEffect(() => {
    const trigger =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;
    const node = dialog.current;
    node?.showModal();
    closeButton.current?.focus();
    return () => {
      node?.close();
      if (trigger?.isConnected) trigger.focus();
    };
  }, []);
  return (
    <dialog
      ref={dialog}
      className="artwork-dialog"
      aria-labelledby="artwork-title"
      aria-describedby="artwork-description"
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
    >
      <button
        ref={closeButton}
        className="detail-close"
        aria-label="작품 상세 닫기"
        onClick={onClose}
      >
        닫기 <kbd>ESC</kbd> <span aria-hidden>×</span>
      </button>
      <div className="detail-image-wrap" aria-busy={status === "loading"}>
        {status === "loading" && (
          <p className="image-status" role="status">
            작품을 불러오는 중…
          </p>
        )}
        {status === "error" ? (
          <p className="image-status" role="alert">
            작품 파일을 불러오지 못했어요.
            <br />
            설명을 읽거나 닫고 다시 시도해 주세요.
            <br /><button onClick={() => setAttempt(value => value + 1)}>다시 불러오기</button>
          </p>
        ) : !source ? null : artwork.kind === "video" ? (
          <video key={attempt} className="detail-image" src={source} poster={artwork.previewSrc}
            controls playsInline preload="metadata" aria-label={artwork.title}
            onLoadedMetadata={() => setStatus("ready")} onError={() => setStatus("error")}
            style={{ maxWidth: "100%", maxHeight: "100%" }} />
        ) : (
          <img
            className="detail-image"
            key={attempt}
            src={source}
            alt={artwork.title}
            width={artwork.width}
            height={artwork.height}
            onLoad={() => setStatus("ready")}
            onError={() => setStatus("error")}
            style={{ opacity: status === "ready" ? 1 : 0 }}
          />
        )}
      </div>
      <section className="detail-copy">
        <span className="eyebrow">{artwork.storagePath ? "GALLERY COLLECTION" : `WOODLAND STUDIES · ${artwork.id} / 10`}</span>
        <h2 id="artwork-title">{artwork.title}</h2>
        <p className="artwork-medium">{artwork.artist} · {artwork.year}<br />{artwork.medium}</p>
        <span className="detail-divider" />
        <p id="artwork-description">{artwork.description}</p>
        <p className="collection-note">
          {artwork.storagePath ? "관람객과 나누는 나의 작품" : "숲에서 가져온 작은 기록들"}
          <br />
          <span>{artwork.storagePath ? "사용자 전시 작품" : "구경온나 샘플 컬렉션"}</span>
        </p>
        <button className="return-to-walk" onClick={onClose}>
          ← 감상하던 자리로 돌아가기
        </button>
      </section>
    </dialog>
  );
}
