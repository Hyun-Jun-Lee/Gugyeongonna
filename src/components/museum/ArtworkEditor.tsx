"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { exhibitSlots } from "@/config/exhibits";
import type { Artwork } from "@/types/artwork";
import "./artwork-editor.css";

type Metadata = { title: string; description: string; artist: string; year: string };
const emptyMetadata: Metadata = { title: "", description: "", artist: "", year: "" };
function metadataFor(artwork?: Artwork): Metadata {
  return artwork ? { title: artwork.title, description: artwork.description, artist: artwork.artist, year: artwork.year } : { ...emptyMetadata };
}
const acceptedTypes = ["image/jpeg", "image/png", "image/webp", "video/mp4", "video/webm"];

export function ArtworkEditor({ artworks, busy, error, onSave, onDelete, onClose }: {
  artworks: Artwork[]; busy: boolean; error: string;
  onSave: (slotId: string, file: File, metadata: Metadata) => Promise<void>;
  onDelete: (slotId: string) => Promise<void>; onClose: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const firstSlot = useRef<HTMLButtonElement>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  const sending = useRef(false);
  const mounted = useRef(false);
  const [slotId, setSlotId] = useState(exhibitSlots[0].id);
  const [metadata, setMetadata] = useState(() => metadataFor(artworks.find(artwork => artwork.slotId === exhibitSlots[0].id)));
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState("");
  const [validation, setValidation] = useState("");
  const [notice, setNotice] = useState("");
  const [pending, setPending] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const locked = busy || pending;
  const current = artworks.find(artwork => artwork.slotId === slotId);
  const slotNumber = exhibitSlots.findIndex(slot => slot.id === slotId) + 1;
  const previewSrc = file ? preview : current?.originalSrc;
  const previewIsVideo = file ? file.type.startsWith("video/") : current?.kind === "video";

  useLayoutEffect(() => {
    mounted.current = true;
    const trigger = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const node = dialog.current; node?.showModal(); firstSlot.current?.focus();
    return () => { mounted.current = false; node?.close(); if (trigger?.isConnected) trigger.focus(); };
  }, []);
  useEffect(() => {
    if (!file) { setPreview(""); return; }
    const url = URL.createObjectURL(file); setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  function resetFile() { setFile(null); if (fileInput.current) fileInput.current.value = ""; }
  function selectSlot(id: string) {
    if (locked || sending.current) return;
    setSlotId(id); setMetadata(metadataFor(artworks.find(artwork => artwork.slotId === id)));
    resetFile(); setValidation(""); setNotice(""); setConfirmDelete(false);
  }
  function selectFile(next: File | undefined) {
    setValidation(""); setNotice(""); setConfirmDelete(false);
    if (!next) return;
    if (!acceptedTypes.includes(next.type)) {
      resetFile(); setValidation("JPG·PNG·WebP 이미지 또는 MP4·WebM 동영상을 선택해 주세요."); return;
    }
    const maxSize = (next.type.startsWith("video/") ? 50 : 10) * 1024 * 1024;
    if (!next.size || next.size > maxSize) {
      resetFile(); setValidation("빈 파일은 올릴 수 없어요. 이미지는 10MB, 동영상은 50MB 이하로 선택해 주세요."); return;
    }
    setFile(next);
    if (!metadata.title.trim()) setMetadata(previous => ({ ...previous, title: next.name.replace(/\.[^.]+$/, "").slice(0, 120) }));
  }
  function close() { if (!busy && !sending.current) onClose(); }
  async function save() {
    if (busy || sending.current) return;
    setValidation(""); setNotice("");
    if (!file) { setValidation("등록하거나 교체할 파일을 선택해 주세요."); fileInput.current?.focus(); return; }
    if (!metadata.title.trim() || /[\u0000-\u001f\u007f]/.test(metadata.title)) {
      setValidation("작품 제목을 입력해 주세요. 제목에는 줄바꿈을 사용할 수 없어요."); return;
    }
    sending.current = true; setPending(true);
    try {
      await onSave(slotId, file, { ...metadata, title: metadata.title.trim(), artist: metadata.artist.trim(), year: metadata.year.trim() });
      if (mounted.current) { resetFile(); setConfirmDelete(false); setNotice(`${slotNumber}번 자리에 작품을 저장했어요.`); }
    } catch {
      if (mounted.current) setValidation("저장하지 못했어요. 선택한 파일과 입력 내용은 유지됩니다. 다시 시도해 주세요.");
    } finally { sending.current = false; if (mounted.current) setPending(false); }
  }
  async function remove() {
    if (busy || sending.current || !current) return;
    sending.current = true; setPending(true); setValidation(""); setNotice("");
    try {
      await onDelete(slotId);
      if (mounted.current) {
        resetFile(); setMetadata({ ...emptyMetadata }); setConfirmDelete(false); setNotice(`${slotNumber}번 자리를 비웠어요.`);
      }
    } catch {
      if (mounted.current) setValidation("작품을 삭제하지 못했어요. 잠시 후 다시 시도해 주세요.");
    } finally { sending.current = false; if (mounted.current) setPending(false); }
  }

  return <dialog ref={dialog} className="artwork-editor" aria-labelledby="artwork-editor-title" onCancel={event => { event.preventDefault(); close(); }}>
    <div className="artwork-editor-heading"><div><span className="eyebrow">YOUR COLLECTION</span><h2 id="artwork-editor-title">작품 관리</h2></div>
      <button type="button" disabled={locked} aria-label="작품 관리 닫기" onClick={close}>닫기 ×</button></div>
    <p className="artwork-editor-intro">전시할 자리를 고른 뒤 이미지나 동영상을 올려 주세요. 동영상은 전시장에 썸네일로 표시되고, 상세 창에서 재생됩니다.</p>
    <div className="artwork-editor-layout">
      <nav className="artwork-slot-list" aria-label="전시 자리">
        {exhibitSlots.map((slot, index) => {
          const artwork = artworks.find(item => item.slotId === slot.id);
          return <button ref={index === 0 ? firstSlot : undefined} type="button" key={slot.id} disabled={locked}
            aria-label={`${index + 1}번 전시 자리${artwork ? ` · ${artwork.title}` : " · 비어 있음"}`} aria-pressed={slotId === slot.id} onClick={() => selectSlot(slot.id)}>
            <span className="artwork-slot-number">{String(index + 1).padStart(2, "0")}</span>
            {artwork ? <img src={artwork.previewSrc} alt="" /> : <span className="artwork-slot-empty" aria-hidden="true">＋</span>}
            <span className="artwork-slot-copy"><strong>{artwork?.title ?? "작품 추가"}</strong><small>{artwork ? artwork.kind === "video" ? "동영상" : "이미지" : "비어 있는 자리"}</small></span>
          </button>;
        })}
      </nav>
      <form className="artwork-editor-form" noValidate onSubmit={event => { event.preventDefault(); void save(); }}
        onKeyDown={event => { if (event.key === "Enter" && event.nativeEvent.isComposing) event.preventDefault(); }}>
        <h3>{String(slotNumber).padStart(2, "0")}번 전시 자리</h3>
        {current?.mediaUnavailable && <p className="artwork-editor-error" role="status">저장된 파일을 불러오지 못했어요. 파일을 교체하거나 이 자리를 비울 수 있습니다.</p>}
        <div className="artwork-editor-preview" aria-label="작품 미리보기">
          {previewSrc ? previewIsVideo ? <video key={previewSrc} src={previewSrc} controls playsInline preload="metadata" />
            : <img key={previewSrc} src={previewSrc} alt={metadata.title || "선택한 작품"} /> : <p>이미지나 동영상을 선택하면<br />여기에서 미리 볼 수 있어요.</p>}
        </div>
        <fieldset disabled={locked} className="artwork-editor-fields">
          <label htmlFor="artwork-media-file">{current ? "교체할 파일" : "전시할 파일"}<input ref={fileInput} id="artwork-media-file" type="file" accept={acceptedTypes.join(",")} onChange={event => selectFile(event.target.files?.[0])} aria-describedby="artwork-file-help" /></label>
          <p id="artwork-file-help" className="artwork-editor-hint">JPG·PNG·WebP 최대 10MB / MP4·WebM 최대 50MB</p>
          {file && <p className="artwork-selected-file">{file.name} · {(file.size / 1024 / 1024).toFixed(1)}MB</p>}
          <label htmlFor="artwork-edit-title">작품 제목<input id="artwork-edit-title" value={metadata.title} maxLength={120} required onChange={event => setMetadata(previous => ({ ...previous, title: event.target.value }))} /></label>
          <div className="artwork-editor-row">
            <label htmlFor="artwork-edit-artist">작가<input id="artwork-edit-artist" value={metadata.artist} maxLength={120} onChange={event => setMetadata(previous => ({ ...previous, artist: event.target.value }))} /></label>
            <label htmlFor="artwork-edit-year">제작 연도<input id="artwork-edit-year" value={metadata.year} maxLength={40} onChange={event => setMetadata(previous => ({ ...previous, year: event.target.value }))} /></label>
          </div>
          <label htmlFor="artwork-edit-description">작품 설명<textarea id="artwork-edit-description" value={metadata.description} maxLength={2000} rows={4} onChange={event => setMetadata(previous => ({ ...previous, description: event.target.value }))} /></label>
        </fieldset>
        {(error || validation) && <p className="artwork-editor-error" role="alert">{error || validation}</p>}
        {notice && <p className="artwork-editor-notice" role="status">{notice}</p>}
        {locked && <p className="artwork-editor-hint" role="status">파일을 처리하고 있어요. 완료될 때까지 창을 열어 두세요.</p>}
        {confirmDelete ? <div className="artwork-delete-confirm" role="group" aria-label="작품 삭제 확인"><p>이 자리의 작품을 삭제할까요? 저장된 작품 파일도 정리됩니다.</p>
          <button type="button" disabled={locked} onClick={() => setConfirmDelete(false)}>삭제 취소</button><button type="button" disabled={locked} onClick={() => void remove()}>작품 삭제 확정</button></div>
          : <div className="artwork-editor-actions">{current && <button type="button" className="artwork-delete-button" disabled={locked} onClick={() => { setConfirmDelete(true); setNotice(""); }}>작품 삭제</button>}
            <button type="submit" className="artwork-save-button" disabled={locked || !file}>{locked ? "처리 중…" : current ? "작품 교체 저장" : "작품 등록"}</button></div>}
      </form>
    </div>
  </dialog>;
}
