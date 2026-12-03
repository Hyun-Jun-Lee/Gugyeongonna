"use client";
import { useLayoutEffect, useRef, useState } from "react";
import { characters } from "@/data/characters";
import { nameError, nameLimits, type MuseumSettings } from "@/config/museum-settings";
import type { SaveResult } from "./useMuseumSettings";

export function SettingsDialog({ settings, pending, onSave, onClose, canRename = true, cloud = false }: {
  canRename?: boolean; cloud?: boolean;
  settings: MuseumSettings; pending: boolean;
  onSave: (draft: MuseumSettings) => Promise<SaveResult>; onClose: () => void;
}) {
  const [draft, setDraft] = useState({ ...settings });
  const [submitted, setSubmitted] = useState(false);
  const [notice, setNotice] = useState("");
  const [applied, setApplied] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const close = useRef<HTMLButtonElement>(null);
  const museumInput = useRef<HTMLInputElement>(null), nicknameInput = useRef<HTMLInputElement>(null);
  const museumError = canRename ? nameError(draft.museumName, nameLimits.museumName) : null;
  const nicknameError = nameError(draft.nickname, nameLimits.nickname);
  useLayoutEffect(() => {
    const trigger = document.activeElement as HTMLElement | null;
    const node = dialog.current;
    node?.showModal();
    close.current?.focus();
    return () => { node?.close(); if (trigger?.isConnected) trigger.focus(); };
  }, []);
  function edit(change: Partial<MuseumSettings>) {
    setDraft(previous => ({ ...previous, ...change }));
    setNotice("");
    setApplied(false);
  }
  return <dialog ref={dialog} className="settings-dialog" aria-labelledby="settings-title"
    onCancel={event => { event.preventDefault(); onClose(); }}>
    <form noValidate onKeyDown={event => {
      if (event.key === "Enter" && event.nativeEvent.isComposing) event.preventDefault();
    }} onSubmit={async event => {
      event.preventDefault();
      if (pending) return;
      setSubmitted(true);
      if (museumError || nicknameError) {
        (museumError ? museumInput : nicknameInput).current?.focus();
        return;
      }
      setNotice("");
      const result = await onSave(draft);
      if (result === "saved") onClose();
      if (result === "cloud-error") setNotice("전시관 이름을 서버에 저장하지 못했어요. 입력한 내용은 유지됩니다.");
      if (result === "error") setNotice("캐릭터를 불러오지 못했어요. 입력한 내용은 유지됩니다. 다시 저장해 주세요.");
      if (result === "session-only") {
        setApplied(true);
        setNotice("현재 관람에는 적용했지만 브라우저에 저장하지 못했어요. 새로고침하면 변경 내용이 사라질 수 있습니다.");
      }
    }}>
      <div className="settings-heading">
        <div><span className="eyebrow">MAKE IT YOURS</span><h2 id="settings-title">설정</h2></div>
        <button type="button" ref={close} onClick={onClose} aria-label="설정 닫기">닫기 ×</button>
      </div>
      <p className="settings-description">내 박물관의 이름과 함께 걸을 모습을 정해보세요.</p>
      <fieldset className="settings-fields" disabled={pending}>
        {canRename && <div className="settings-field">
          <label htmlFor="museum-name">박물관 이름</label>
          <input id="museum-name" ref={museumInput} value={draft.museumName} autoComplete="off"
            aria-invalid={submitted && !!museumError} aria-describedby="museum-name-help"
            onChange={event => edit({ museumName: event.target.value })} />
          <small id="museum-name-help">{submitted && museumError ? museumError : "박물관 제목과 입구에 표시됩니다. 최대 16자"}</small>
        </div>}
        <div className="settings-field">
          <label htmlFor="nickname">닉네임</label>
          <input id="nickname" ref={nicknameInput} value={draft.nickname} autoComplete="nickname"
            aria-invalid={submitted && !!nicknameError} aria-describedby="nickname-help"
            onChange={event => edit({ nickname: event.target.value })} />
          <small id="nickname-help">{submitted && nicknameError ? nicknameError : "캐릭터 위에 표시됩니다. 최대 12자"}</small>
        </div>
      </fieldset>
      <fieldset className="settings-characters" disabled={pending}>
        <legend>캐릭터 <span>20종</span></legend>
        <div className="settings-preview">
          <img src={`/assets/characters/${draft.characterId}.png`} alt="선택한 캐릭터 미리보기" width={72} height={72} />
          <div><strong>{draft.nickname.trim() || "관람객"}</strong><p>{characters.find(c => c.id === draft.characterId)?.name}</p></div>
        </div>
        <div className="character-grid">
          {characters.map(character => <button type="button" key={character.id}
            className="character-option" aria-pressed={draft.characterId === character.id}
            onClick={() => edit({ characterId: character.id })}>
            <img src={`/assets/characters/${character.id}.png`} alt="" width={128} height={128} />
            <span>{character.name}</span><small>{draft.characterId === character.id ? "선택됨" : "선택"}</small>
          </button>)}
        </div>
      </fieldset>
      <div className="settings-footer">
        {notice && <p role="alert">{notice}</p>}
        <p role="status">{pending ? "캐릭터를 불러와 설정을 적용하는 중…" : cloud ? "전시관 이름은 계정에, 캐릭터와 닉네임은 이 브라우저에 저장됩니다." : "이 브라우저에만 적용됩니다."}</p>
        <div className="settings-actions">
          <button type="button" onClick={onClose}>{applied ? "닫기" : "취소"}</button>
          <button type="submit" className="primary-button" disabled={pending}>{pending ? "저장 중…" : "저장"}</button>
        </div>
      </div>
    </form>
  </dialog>;
}
