"use client";
import { useLayoutEffect, useRef, type CSSProperties } from "react";
import {
  appearanceOptions, applyTheme, defaultAppearance, matchingTheme, plinthOptions, sculptureOptions, themes,
  type Appearance, type StyleKey,
} from "@/config/museum-appearance";

export function SpaceEditor({ draft, sessionOnly, floorFailed, onRetryFloor, onEdit, onSave, onClose, cloud = false, pending = false, saveError = "" }: {
  cloud?: boolean; pending?: boolean; saveError?: string;
  draft: Appearance; sessionOnly: boolean; floorFailed: boolean; onRetryFloor: () => void;
  onEdit: (next: Appearance) => void; onSave: () => void; onClose: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const closeButton = useRef<HTMLButtonElement>(null);
  const themeId = matchingTheme(draft);
  useLayoutEffect(() => {
    const node = dialog.current;
    node?.showModal(); closeButton.current?.focus();
    // Backdrop touches target the dialog. Keep preview pinches from zooming
    // the whole page while allowing normal scrolling/zooming inside the panel.
    const preventPreviewPinch = (event: TouchEvent) => {
      if (!node || event.touches.length < 2) return;
      const bounds = node.getBoundingClientRect();
      if (Array.from(event.touches).some(touch => touch.clientX < bounds.left || touch.clientX > bounds.right || touch.clientY < bounds.top || touch.clientY > bounds.bottom)) event.preventDefault();
    };
    node?.addEventListener("touchstart", preventPreviewPinch, { passive: false });
    node?.addEventListener("touchmove", preventPreviewPinch, { passive: false });
    return () => {
      node?.removeEventListener("touchstart", preventPreviewPinch);
      node?.removeEventListener("touchmove", preventPreviewPinch);
      node?.close();
    };
  }, []);
  const choices = (key: StyleKey, label: string) => <fieldset className="space-options">
    <legend>{label}</legend>
    <div className="space-option-grid">
      {appearanceOptions[key].map(option => <button type="button" key={option.id} aria-pressed={draft[key] === option.id}
        onClick={() => onEdit({ ...draft, [key]: option.id })}>
        <span className="space-swatch" style={{ background: option.color }} aria-hidden="true" />
        <span>{option.name}</span><span className="space-check" aria-hidden="true">{draft[key] === option.id ? "✓" : ""}</span>
      </button>)}
    </div>
  </fieldset>;
  return <dialog ref={dialog} className="space-editor" aria-labelledby="space-editor-title" aria-describedby="space-editor-description"
    onCancel={event => { event.preventDefault(); onClose(); }}
    onKeyDown={event => {
      if (event.key !== "Tab") return;
      const buttons = event.currentTarget.querySelectorAll<HTMLButtonElement>("button:not(:disabled)");
      const first = buttons[0], last = buttons[buttons.length - 1];
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last?.focus(); }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first?.focus(); }
    }}>
    <header className="space-editor-heading">
      <div><span className="eyebrow">YOUR OWN GALLERY</span><h2 id="space-editor-title">공간 수정</h2></div>
      <button type="button" className="space-close" ref={closeButton} aria-label="공간 수정 닫기" onClick={onClose}>닫기 ×</button>
    </header>
    <fieldset className="space-editor-body" disabled={pending} style={{border:0,margin:0,minWidth:0}}>
      <p id="space-editor-description">전시실을 보며 취향을 골라보세요.<br />저장을 누르면 다음 방문에도 유지됩니다.</p>
      <fieldset className="space-themes">
        <legend>테마 <span className="space-custom" role="status">{themeId ? "" : "사용자 지정"}</span></legend>
        {themes.map(theme => <button type="button" key={theme.id} aria-pressed={themeId === theme.id}
          onClick={() => onEdit(applyTheme(draft, theme.id))}>
          <span className="space-theme-preview" style={{ "--wall": theme.colors[0], "--floor": theme.colors[1], "--object": theme.colors[2] } as CSSProperties} aria-hidden="true"><i /><i /><i /></span>
          <span><strong>{theme.name}</strong><small>{theme.description}</small></span>
          <span className="space-check" aria-hidden="true">{themeId === theme.id ? "✓" : ""}</span>
        </button>)}
        <p className="space-hint">테마를 바꿔도 선택한 조각품은 유지돼요.</p>
      </fieldset>
      <section className="space-section" aria-label="벽과 바닥">
        <h3><span>01</span> 벽과 바닥</h3>
        {choices("wall", "벽색")}{choices("floor", "바닥")}
        {floorFailed && <p className="space-warning" role="alert">바닥 질감을 불러오지 못해 단색으로 표시합니다. <button type="button" onClick={onRetryFloor}>다시 불러오기</button></p>}
      </section>
      <section className="space-section" aria-label="액자와 가구">
        <h3><span>02</span> 액자와 가구</h3>
        {choices("frame", "액자색")}{choices("furniture", "가구색")}
      </section>
      <section className="space-section" aria-label="조명">
        <h3><span>03</span> 조명</h3>{choices("lighting", "빛의 분위기")}
      </section>
      <section className="space-section" aria-label="조각품">
        <h3><span>04</span> 조각품</h3>
        <p className="space-hint">전시실 뒤쪽, 세 받침대 위의 작은 수집품</p>
        {plinthOptions.map(plinth => <fieldset className="space-options" key={plinth.id}>
          <legend>{plinth.name} <small>{plinth.description}</small></legend>
          <div className="space-option-grid">
            {sculptureOptions.map(option => <button type="button" key={option.id} aria-pressed={draft.sculptures[plinth.id] === option.id}
              onClick={() => onEdit({ ...draft, sculptures: { ...draft.sculptures, [plinth.id]: option.id } })}>
              <span aria-hidden="true" className="space-sculpture-icon">{option.glyph}</span><span>{option.name}</span>
              <span className="space-check" aria-hidden="true">{draft.sculptures[plinth.id] === option.id ? "✓" : ""}</span>
            </button>)}
          </div>
        </fieldset>)}
      </section>
      <button type="button" className="space-reset" onClick={() => onEdit(defaultAppearance)}>기본값 복원</button>
      <p className="space-hint">처음 모습으로 미리 봅니다. 저장해야 확정돼요.</p>
    </fieldset>
    <footer className="space-editor-footer">
      {sessionOnly && <p className="space-warning" role="alert">현재 관람에는 적용했지만 브라우저에 저장하지 못했어요. 새로고침하면 이전 모습으로 돌아갈 수 있습니다.</p>}
      {saveError && <p className="space-warning" role="alert">{saveError}</p>}
      <p>{cloud ? "내 전시관에 저장되어 다른 방문자에게도 보여요." : "이 브라우저에만 저장됩니다."}</p>
      <div><button type="button" onClick={onClose}>{sessionOnly ? "닫기" : "취소"}</button>
        <button type="button" className="space-save" disabled={pending} onClick={onSave}>{pending ? "저장 중…" : sessionOnly ? "다시 저장" : "저장"}</button></div>
    </footer>
  </dialog>;
}
