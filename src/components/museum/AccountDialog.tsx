"use client";

import { useLayoutEffect, useRef, useState } from "react";
import type { SupabaseClient, User } from "@supabase/supabase-js";
import "./supabase-dialogs.css";

export function AccountDialog({ client, user, onClose, onAuthenticated, onSignOut }: {
  client: SupabaseClient; user: User | null; onClose: () => void;
  onAuthenticated?: () => void; onSignOut?: () => Promise<void>;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const firstInput = useRef<HTMLInputElement>(null);
  const closeButton = useRef<HTMLButtonElement>(null);
  const generation = useRef(0);
  const sending = useRef(false);
  const [mode, setMode] = useState<"login" | "register">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const member = !!user && !user.is_anonymous;

  useLayoutEffect(() => {
    const trigger = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const node = dialog.current;
    node?.showModal();
    (firstInput.current ?? closeButton.current)?.focus();
    return () => { generation.current++; node?.close(); if (trigger?.isConnected) trigger.focus(); };
  }, []);

  function close() { generation.current++; onClose(); }
  async function authenticate() {
    if (sending.current) return;
    setError(""); setNotice("");
    if (!email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError("이메일 주소를 확인해 주세요."); firstInput.current?.focus(); return;
    }
    if (!password || (mode === "register" && password.length < 8)) {
      setError(mode === "register" ? "비밀번호를 8자 이상 입력해 주세요." : "비밀번호를 입력해 주세요."); return;
    }
    sending.current = true; setBusy(true);
    const token = ++generation.current;
    try {
      const credentials = { email: email.trim(), password };
      const result = mode === "login"
        ? await client.auth.signInWithPassword(credentials)
        : await client.auth.signUp(credentials);
      if (token !== generation.current) return;
      if (result.error) {
        setError(mode === "login" ? "로그인하지 못했어요. 이메일·비밀번호와 이메일 인증 여부를 확인해 주세요." : "가입 요청을 완료하지 못했어요. 잠시 후 다시 시도하거나 로그인해 주세요.");
        return;
      }
      setPassword("");
      if (result.data.session) { onAuthenticated?.(); close(); }
      else setNotice("이메일로 보낸 인증 안내를 확인한 뒤 로그인해 주세요. 이미 가입한 이메일이라면 로그인할 수 있습니다.");
    } catch {
      if (token === generation.current) setError("서버에 연결하지 못했어요. 잠시 후 다시 시도해 주세요.");
    } finally {
      sending.current = false;
      if (token === generation.current) setBusy(false);
    }
  }

  async function signOut() {
    if (sending.current) return;
    sending.current = true; setBusy(true); setError("");
    const token = ++generation.current;
    try {
      if (onSignOut) await onSignOut();
      else { const { error: failure } = await client.auth.signOut(); if (failure) throw failure; }
      if (token === generation.current) close();
    } catch {
      if (token === generation.current) setError("로그아웃하지 못했어요. 다시 시도해 주세요.");
    } finally {
      sending.current = false;
      if (token === generation.current) setBusy(false);
    }
  }

  return <dialog ref={dialog} className="museum-account-dialog" aria-labelledby="account-title" onCancel={event => { event.preventDefault(); close(); }}>
    <div className="museum-account-heading"><div><span className="eyebrow">YOUR MUSEUM</span><h2 id="account-title">{member ? "내 계정" : "로그인 · 회원가입"}</h2></div><button ref={closeButton} type="button" aria-label="계정 닫기" onClick={close}>닫기 ×</button></div>
    {member ? <>
      <p className="museum-account-description">로그인한 계정으로 내 전시관을 저장하고 관리합니다.</p>
      <p className="museum-account-email">{user.email ?? "로그인한 관람객"}</p>
      {error && <p className="museum-account-error" role="alert">{error}</p>}
      <div className="museum-account-actions"><button type="button" disabled={busy} onClick={signOut}>{busy ? "로그아웃 중…" : "로그아웃"}</button></div>
    </> : <form noValidate onSubmit={event => { event.preventDefault(); void authenticate(); }} onKeyDown={event => { if (event.key === "Enter" && event.nativeEvent.isComposing) event.preventDefault(); }}>
      <p className="museum-account-description">{mode === "login" ? "내 전시관을 관리하거나 회원으로 전시를 둘러보세요." : "이메일 인증 후 나만의 전시관을 만들 수 있어요."}</p>
      <div className="museum-account-tabs" role="group" aria-label="계정 이용 방식">
        <button type="button" disabled={busy} aria-pressed={mode === "login"} onClick={() => { setMode("login"); setPassword(""); setError(""); setNotice(""); }}>로그인</button>
        <button type="button" disabled={busy} aria-pressed={mode === "register"} onClick={() => { setMode("register"); setPassword(""); setError(""); setNotice(""); }}>회원가입</button>
      </div>
      <fieldset className="museum-account-fields" disabled={busy}>
        <label htmlFor="account-email">이메일<input ref={firstInput} id="account-email" type="email" autoComplete="email" inputMode="email" value={email} maxLength={254} onChange={event => setEmail(event.target.value)} required /></label>
        <label htmlFor="account-password">비밀번호<input id="account-password" type="password" autoComplete={mode === "register" ? "new-password" : "current-password"} value={password} onChange={event => setPassword(event.target.value)} required minLength={mode === "register" ? 8 : undefined} /></label>
        {mode === "register" && <small>8자 이상의 비밀번호를 사용해 주세요.</small>}
      </fieldset>
      {error && <p className="museum-account-error" role="alert">{error}</p>}
      {notice && <p className="museum-account-notice" role="status">{notice}</p>}
      <div className="museum-account-actions"><button type="button" onClick={close}>닫기</button><button type="submit" className="primary-button" disabled={busy}>{busy ? "확인 중…" : mode === "login" ? "로그인" : "가입하기"}</button></div>
    </form>}
  </dialog>;
}
