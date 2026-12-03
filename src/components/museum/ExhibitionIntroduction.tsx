"use client";
import { useLayoutEffect, useRef } from "react";

export function ExhibitionIntroduction({ onClose, title, description }: { onClose: () => void; title?: string; description?:string }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const close = useRef<HTMLButtonElement>(null);
  useLayoutEffect(() => {
    const trigger = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const node = dialog.current;
    node?.showModal(); close.current?.focus();
    return () => { node?.close(); if (trigger?.isConnected) trigger.focus(); };
  }, []);
  return <dialog ref={dialog} className="exhibition-intro" aria-labelledby="exhibition-intro-title"
    onCancel={event => { event.preventDefault(); onClose(); }}>
    <div className="exhibition-intro-heading">
      <span className="eyebrow">EXHIBITION 01 · WOODLAND STUDIES</span>
      <button ref={close} onClick={onClose} aria-label="전시 소개 닫기">닫기 ×</button>
    </div>
    <h2 id="exhibition-intro-title">{title ?? "숲에서 가져온 작은 기록들"}</h2>
    <p className="exhibition-intro-lead">{description ?? "풍경을 보고, 잎을 기록하고, 사물을 모읍니다. 열 점의 그림과 작은 소장품 사이를 천천히 거닐어 보세요."}</p>
    <div className="exhibition-chapters">
      <section><span>01</span><h3>풍경</h3><p>겹쳐진 능선, 굽이치는 강, 마지막 빛. 산책에서 마주친 순간을 담았습니다.</p></section>
      <section><span>02</span><h3>식물</h3><p>잎과 고사리, 작은 버섯. 표본 진열장에는 잎·솔방울·돌과 식물 도감 모형을 모았습니다.</p></section>
      <section><span>03</span><h3>작은 수집</h3><p>카메라와 책, 그릇과 숲새. 가까이 두고 싶은 사물의 형태를 살펴보세요.</p></section>
    </div>
    <p className="exhibition-intro-note">그림과 전시 소품은 구경온나를 위해 만든 샘플 일러스트와 3D 모형입니다.</p>
    <button className="primary-button" onClick={onClose}>전시실로 돌아가기 <span aria-hidden="true">↗</span></button>
  </dialog>;
}
