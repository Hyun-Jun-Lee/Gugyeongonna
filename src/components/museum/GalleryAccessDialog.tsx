"use client";

import { useLayoutEffect, useRef, useState } from "react";
import "./supabase-dialogs.css";

export type GuestPolicy = "all" | "members" | "password";
const policies: { value: GuestPolicy; label: string; description: string }[] = [
  { value: "all", label: "모두", description: "로그인하지 않은 방문자도 바로 입장할 수 있어요." },
  { value: "members", label: "불가능", description: "게스트는 입장할 수 없어요. 로그인한 회원은 입장할 수 있어요." },
  { value: "password", label: "암호", description: "게스트는 전시관 암호를 입력해야 입장할 수 있어요." },
];

export function GalleryAccessDialog({ policy, busy, error, onSave, onClose }: {
  policy: GuestPolicy; busy: boolean; error: string;
  onSave: (policy: GuestPolicy, password?: string) => void; onClose: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const firstInput = useRef<HTMLInputElement>(null);
  const [draft, setDraft] = useState(policy);
  const [password, setPassword] = useState("");
  const [validation, setValidation] = useState("");
  useLayoutEffect(() => {
    const trigger = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const node = dialog.current; node?.showModal(); firstInput.current?.focus();
    return () => { node?.close(); if (trigger?.isConnected) trigger.focus(); };
  }, []);
  function save() {
    if (busy) return;
    setValidation("");
    if (draft === "password" && !(policy === "password" && !password)) {
      if (Array.from(password).length < 8 || new TextEncoder().encode(password).length > 72) {
        setValidation("암호는 8자 이상, 72바이트 이하로 입력해 주세요. 한글은 한 글자당 보통 3바이트입니다."); return;
      }
    }
    onSave(draft, draft === "password" && password ? password : undefined);
  }
  return <dialog ref={dialog} className="museum-account-dialog" aria-labelledby="gallery-access-title" onCancel={event => { event.preventDefault(); if (!busy) onClose(); }}>
    <form noValidate onSubmit={event => { event.preventDefault(); save(); }} onKeyDown={event => { if (event.key === "Enter" && event.nativeEvent.isComposing) event.preventDefault(); }}>
      <div className="museum-account-heading"><div><span className="eyebrow">WELCOME YOUR GUESTS</span><h2 id="gallery-access-title">게스트 입장 설정</h2></div><button type="button" disabled={busy} aria-label="입장 설정 닫기" onClick={onClose}>닫기 ×</button></div>
      <p className="museum-account-description">로그인하지 않은 방문자의 입장 방식을 정합니다. 로그인한 회원과 전시관 소유자는 입장할 수 있어요.</p>
      <fieldset className="museum-policy-options" disabled={busy}><legend className="museum-account-sr-only">게스트 입장 방식</legend>
        {policies.map((option, index) => <label className={draft === option.value ? "is-selected" : ""} key={option.value}>
          <input ref={index === 0 ? firstInput : undefined} type="radio" name="guest-policy" value={option.value} checked={draft === option.value} onChange={() => { setDraft(option.value); setValidation(""); }} /><span><strong>{option.label}</strong><small>{option.description}</small></span>
        </label>)}
      </fieldset>
      {draft === "password" && <div className="museum-account-fields"><label htmlFor="gallery-new-password">{policy === "password" ? "새 전시관 암호" : "전시관 암호"}<input id="gallery-new-password" disabled={busy} type="password" autoComplete="new-password" value={password} onChange={event => { setPassword(event.target.value); setValidation(""); }} aria-describedby="gallery-password-help" /></label><small id="gallery-password-help">{policy === "password" ? "비워 두면 기존 암호를 유지합니다. " : ""}암호는 8자 이상으로 설정해 주세요.</small></div>}
      {(validation || error) && <p className="museum-account-error" role="alert">{validation || error}</p>}
      <div className="museum-account-actions"><button type="button" disabled={busy} onClick={onClose}>취소</button><button type="submit" className="primary-button" disabled={busy}>{busy ? "저장 중…" : "입장 설정 저장"}</button></div>
    </form>
  </dialog>;
}
