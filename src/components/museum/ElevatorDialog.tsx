"use client";
import { useLayoutEffect, useRef, useState } from "react";
import "./elevator.css";

type Floor = { number: number; title: string; description: string };
export function ElevatorDialog({ currentFloor, floors, onSelect, onClose }: {
  currentFloor: number; floors: Floor[]; onSelect: (floor: number) => void; onClose: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const [selected, setSelected] = useState(currentFloor);
  const sent = useRef(false);
  const ordered = [...[...floors].sort((a, b) => b.number - a.number), { number: 0, title: "박물관 외부", description: "건물 밖으로 나가 주변을 둘러보세요." }];
  const selectedFloor = ordered.find(floor => floor.number === selected);
  useLayoutEffect(() => {
    const trigger = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const node = dialog.current;
    node?.showModal();
    const initial = list.current?.querySelector<HTMLButtonElement>(`[data-floor="${currentFloor}"]`);
    initial?.focus({ preventScroll: true });
    initial?.scrollIntoView({ block: "center", behavior: "instant" });
    return () => { node?.close(); if (trigger?.isConnected) trigger.focus(); };
  }, [currentFloor]);
  function choose(floor: number) {
    setSelected(floor);
    list.current?.querySelector<HTMLButtonElement>(`[data-floor="${floor}"]`)?.scrollIntoView({ block: "nearest", behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth" });
  }
  function move() {
    if (sent.current || selected === currentFloor || !selectedFloor) return;
    sent.current = true;
    onSelect(selected);
  }
  return <dialog ref={dialog} className="lift-dialog" aria-labelledby="lift-title" onCancel={event => { event.preventDefault(); onClose(); }}>
    <div className="lift-cabinet">
      <div className="lift-topline"><span>GUGYEONGONNA</span><button type="button" onClick={onClose} aria-label="엘리베이터 닫기">닫기 ×</button></div>
      <div className="lift-heading"><span className="lift-pixel-mark" aria-hidden="true">↕</span><div><span className="lift-kicker">MUSEUM DIRECTORY</span><h2 id="lift-title">어느 층으로 갈까요?</h2></div></div>
      <div className="lift-current"><span><i aria-hidden="true" />현재 위치</span><strong>{String(currentFloor).padStart(2, "0")}<small> F</small></strong></div>
      <div className="lift-screen">
        <div className="lift-screen-edge" aria-hidden="true"><span>▲</span><span>FLOOR SELECT</span><span>▲</span></div>
        <p className="lift-scroll-hint" id="lift-scroll-help">위아래로 스크롤해 층을 골라보세요</p>
        <div ref={list} className="lift-floor-scroll" role="group" aria-label="층 목록" aria-describedby="lift-scroll-help" onKeyDown={event => {
          if (!["ArrowUp", "ArrowDown", "Home", "End"].includes(event.key)) return;
          event.preventDefault();
          const focused = event.target instanceof HTMLElement ? Number(event.target.closest<HTMLButtonElement>("[data-floor]")?.dataset.floor) : selected;
          const index = ordered.findIndex(floor => floor.number === (Number.isFinite(focused) ? focused : selected));
          const next = event.key === "Home" ? 0 : event.key === "End" ? ordered.length - 1 : Math.max(0, Math.min(ordered.length - 1, index + (event.key === "ArrowDown" ? 1 : -1)));
          const floor = ordered[next];
          if (floor) { choose(floor.number); list.current?.querySelector<HTMLButtonElement>(`[data-floor="${floor.number}"]`)?.focus({ preventScroll: true }); }
        }}>
          {ordered.map(floor => <button type="button" className={`lift-floor${selected === floor.number ? " is-selected" : ""}`} key={floor.number} data-floor={floor.number} aria-pressed={selected === floor.number} onClick={() => choose(floor.number)}>
            <span className="lift-floor-top"><span>{floor.number === 0 ? "OUTSIDE" : floor.number === currentFloor ? "YOU ARE HERE" : "EXHIBITION FLOOR"}</span><span aria-hidden="true">{selected === floor.number ? "◆" : "◇"}</span></span>
            <span className="lift-floor-main"><strong>{floor.number === 0 ? "EXIT" : <>{String(floor.number).padStart(2, "0")}<small> F</small></>}</strong><span>{floor.title}</span></span>
            <span className="lift-floor-description">{floor.description}</span>
          </button>)}
        </div>
        <div className="lift-screen-edge" aria-hidden="true"><span>▼</span><span>SCROLL TO EXPLORE</span><span>▼</span></div>
      </div>
      <div className="lift-destination" role="status"><span>선택한 목적지</span><strong>{selected === 0 ? "EXIT · 박물관 외부" : `${selected}층${selected === currentFloor ? " · 현재 층" : " · 공용 로비"}`}</strong></div>
      <button className="lift-go" type="button" disabled={selected === currentFloor || !selectedFloor} onClick={move}><span>{selected === 0 ? "외부로 나가기" : selected === currentFloor ? "다른 층을 선택하세요" : `${selected}층으로 이동`}</span><span aria-hidden="true">→</span></button>
      <p className="lift-footnote">층에 도착하면 걸어서 전시관을 방문할 수 있어요.</p>
      <span className="lift-screw screw-tl" aria-hidden="true" /><span className="lift-screw screw-tr" aria-hidden="true" /><span className="lift-screw screw-bl" aria-hidden="true" /><span className="lift-screw screw-br" aria-hidden="true" />
    </div>
  </dialog>;
}
