"use client";

import { useLayoutEffect, useRef, useState } from "react";
import type { GuestPolicy } from "./GalleryAccessDialog";
import "./supabase-dialogs.css";

export function GalleryEntryDialog({ galleryName, policy, busy, error, onSubmit, onClose, onLogin }: {
  galleryName: string; policy: GuestPolicy; busy: boolean; error: string;
  onSubmit: (password: string) => void; onClose: () => void; onLogin: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const close = useRef<HTMLButtonElement>(null);
  const [password, setPassword] = useState("");
  useLayoutEffect(() => {
    const trigger = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const node = dialog.current; node?.showModal(); (input.current ?? close.current)?.focus();
    return () => { node?.close(); if (trigger?.isConnected) trigger.focus(); };
  }, []);
  return <dialog ref={dialog} className="museum-account-dialog" aria-labelledby="gallery-entry-title" onCancel={event => { event.preventDefault(); onClose(); }}>
    <form onSubmit={event => { event.preventDefault(); if (!busy && policy !== "members") onSubmit(password); }} onKeyDown={event => { if (event.key === "Enter" && event.nativeEvent.isComposing) event.preventDefault(); }}>
      <div className="museum-account-heading"><div><span className="eyebrow">ENTER THE GALLERY</span><h2 id="gallery-entry-title">전시관 입장</h2></div><button ref={close} type="button" aria-label="전시관 입장 닫기" onClick={onClose}>닫기 ×</button></div>
      <p className="museum-entry-name">{galleryName}</p>
      <p className="museum-account-description">{policy === "members" ? "이 전시관은 로그인한 회원만 입장할 수 있어요." : policy === "password" ? "게스트로 입장하려면 소유자에게 받은 전시관 암호를 입력해 주세요." : "입장을 다시 확인해 주세요."}</p>
      {policy === "password" && <div className="museum-account-fields"><label htmlFor="gallery-entry-password">전시관 암호<input ref={input} id="gallery-entry-password" type="password" autoComplete="off" value={password} disabled={busy} onChange={event => setPassword(event.target.value)} required /></label></div>}
      {error && <p className="museum-account-error" role="alert">{error}</p>}
      <div className="museum-account-actions"><button type="button" onClick={onClose}>취소</button>{policy === "members" ? <button type="button" className="primary-button" disabled={busy} onClick={onLogin}>로그인하기</button> : <button type="submit" className="primary-button" disabled={busy}>{busy ? "입장 확인 중…" : "입장 확인"}</button>}</div>
      {policy !== "members" && <button type="button" className="museum-account-link" disabled={busy} onClick={onLogin}>회원으로 로그인하기</button>}
    </form>
  </dialog>;
}
