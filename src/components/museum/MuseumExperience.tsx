"use client";
import { Canvas } from "@react-three/fiber";
import {
  Suspense,
  Component,
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import type { ReactNode } from "react";
import { Group } from "three";
import { Environment } from "./Environment";
import { Player, type Controls } from "./Player";
import { ArtworkFrame } from "./ArtworkFrame";
import { ArtworkDetail } from "./ArtworkDetail";
import { artworks } from "@/data/artworks";
import { exhibitSlots } from "@/config/exhibits";
import type { Artwork } from "@/types/artwork";
class SceneError extends Component<
  { children: ReactNode },
  { failed: boolean }
> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? (
      <div className="scene-error">
        <h2>박물관을 불러오지 못했어요</h2>
        <p>WebGL을 지원하는 브라우저에서 다시 시도해 주세요.</p>
        <button onClick={() => location.reload()}>다시 불러오기</button>
      </div>
    ) : (
      this.props.children
    );
  }
}
export default function MuseumExperience() {
  const controls = useRef<Controls>({
    keys: new Set(),
    paused: true,
    reset: 0,
    viewing: null,
  });
  const colliders = useRef<Group>(null);
  const marker = useRef<HTMLSpanElement>(null);
  const [ready, setReady] = useState(false),
    [started, setStarted] = useState(false),
    [help, setHelp] = useState(false),
    [inside, setInside] = useState(false),
    [crisp, setCrisp] = useState(true);
  const [nearestId, setNearestId] = useState<string | null>(null);
  const [viewingId, setViewingId] = useState<string | null>(null);
  const [selected, setSelected] = useState<Artwork | null>(null);
  const nearby =
    artworks.find((artwork) => artwork.slotId === nearestId) ?? null;
  const detailButton = useRef<HTMLButtonElement>(null);
  const onNearest = useCallback((id: string | null) => setNearestId(id), []);
  const closeDetail = useCallback(() => setSelected(null), []);
  const dialog = useRef<HTMLDialogElement>(null);
  const helpButton = useRef<HTMLButtonElement>(null);
  const onReady = useCallback(() => setReady(true), []);
  const onZone = useCallback((v: boolean) => setInside(v), []);
  useLayoutEffect(() => {
    controls.current.paused = !started || help || !!selected || !!viewingId;
    controls.current.viewing =
      exhibitSlots.find((slot) => slot.id === viewingId) ?? null;
    controls.current.keys.clear();
  }, [started, help, selected, viewingId]);
  useLayoutEffect(() => {
    if (help) dialog.current?.showModal();
    else dialog.current?.close();
  }, [help]);
  const openDetail = useCallback(() => {
    if (!started || help || selected || !nearby) return;
    controls.current.paused = true;
    controls.current.keys.clear();
    detailButton.current?.focus();
    setSelected(nearby);
  }, [started, help, selected, nearby]);
  useEffect(() => {
    const accepted = new Set([
      "KeyW",
      "KeyA",
      "KeyS",
      "KeyD",
      "ArrowUp",
      "ArrowDown",
      "ArrowLeft",
      "ArrowRight",
    ]);
    const down = (e: KeyboardEvent) => {
      if (e.defaultPrevented) return;
      if (e.code === "KeyE" && !e.repeat) {
        e.preventDefault();
        openDetail();
        return;
      }
      if (e.code === "Escape" && viewingId && !selected && !help) {
        e.preventDefault();
        setViewingId(null);
        return;
      }
      if (accepted.has(e.code) && !controls.current.paused) {
        e.preventDefault();
        controls.current.keys.add(e.code);
      }
    };
    const up = (e: KeyboardEvent) => controls.current.keys.delete(e.code);
    const clear = () => controls.current.keys.clear();
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    window.addEventListener("blur", clear);
    document.addEventListener("visibilitychange", clear);
    return () => {
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
      window.removeEventListener("blur", clear);
      document.removeEventListener("visibilitychange", clear);
    };
  }, [openDetail, viewingId, selected, help]);
  function closeHelp() {
    setHelp(false);
    helpButton.current?.focus();
  }
  return (
    <main className={`museum-shell${started ? " is-walking" : ""}${viewingId || selected ? " is-viewing" : ""}`}>
      <div className="scene">
        <SceneError>
          <Canvas
            dpr={crisp ? 0.65 : 1}
            camera={{ fov: 52, near: 0.08, far: 100, position: [0, 3, 8.7] }}
            gl={{ antialias: false }}
            fallback={
              <div className="scene-error">
                이 브라우저에서는 3D 관람을 지원하지 않습니다.
              </div>
            }
          >
            <Suspense fallback={null}>
              <Environment colliders={colliders} />
              {artworks.map((artwork) => {
                const slot = exhibitSlots.find(
                  (slot) => slot.id === artwork.slotId,
                )!;
                return (
                  <ArtworkFrame
                    key={artwork.id}
                    artwork={artwork}
                    slot={slot}
                    active={nearestId === slot.id}
                  />
                );
              })}
              <Player
                controls={controls}
                colliders={colliders}
                marker={marker}
                onReady={onReady}
                onZone={onZone}
                onNearest={onNearest}
              />
            </Suspense>
          </Canvas>
        </SceneError>
      </div>
      <div className="vignette" />
      <header className="topbar">
        <a className="brand" href="/" aria-label="구경온나 처음으로">
          <span className="brand-mark">門</span>
          <span>
            구경온나<small>A LITTLE MUSEUM</small>
          </span>
        </a>
        <div className="header-actions">
          <span className="edition">첫 번째 공간 · 숲길 박물관</span>
          <button
            ref={helpButton}
            className="icon-button"
            onClick={() => setHelp(true)}
            aria-label="조작 안내"
          >
            ?
          </button>
        </div>
      </header>
      <aside className="location-card">
        <span className="eyebrow">THE WOODLAND GALLERY</span>
        <h1>숲길 박물관</h1>
        <p>돌벽의 온기, 나무의 시간.</p>
        <div className="location-status">
          <span className="status-dot" />
          <span aria-live="polite">
            {inside ? "전시실을 걷고 있어요" : "박물관 앞마당"}
          </span>
        </div>
      </aside>
      <aside className="map-card" aria-label="현재 위치 지도">
        <div className="map-title">
          안내도 <span>N ↑</span>
        </div>
        <div className="mini-map">
          <div className="map-room">전시실</div>
          <div className="map-court">입구</div>
          <span
            ref={marker}
            className="map-player"
            style={{ left: "50%", top: "83%" }}
          />
        </div>
      </aside>
      {!started && (
        <section className="welcome">
          <span className="eyebrow">COME IN, TAKE YOUR TIME</span>
          <h2>
            조금 천천히,
            <br />
            구경하고 가세요.
          </h2>
          <p>오래된 돌벽 사이로 작은 산책을 시작해 보세요.</p>
          <button
            className="primary-button"
            disabled={!ready}
            onClick={() => setStarted(true)}
          >
            {ready ? "산책 시작하기" : "공간을 불러오는 중…"} <span>→</span>
          </button>
          <small>숲에서 가져온 작은 기록들 · 10점의 샘플 전시</small>
        </section>
      )}
      {started && (
        <>
          {nearby ? (
            <section className="interaction-card" aria-label="가까운 작품">
              <div className="interaction-caption">
                <span className="eyebrow">작품 {nearby.id} / 10</span>
                <h2>{nearby.title}</h2>
              </div>
              <div className="interaction-actions">
                <button
                  ref={detailButton}
                  className="detail-action"
                  onClick={openDetail}
                >
                  <kbd>E</kbd> 자세히 보기
                </button>
                <button
                  className="view-action"
                  aria-pressed={!!viewingId}
                  onClick={() => setViewingId(viewingId ? null : nearby.slotId)}
                >
                  {viewingId ? "산책 시점으로" : "작품 바라보기"}
                </button>
              </div>
            </section>
          ) : (
            <div className="walk-hint">
              {inside
                ? "벽에 걸린 작품 가까이 다가가 보세요."
                : "앞쪽 문으로 들어가 보세요."}
            </div>
          )}
          <nav className="touch-controls" aria-label="이동 버튼">
            {[
              ["KeyW", "↑", "앞으로"],
              ["KeyA", "←", "왼쪽으로"],
              ["KeyS", "↓", "뒤로"],
              ["KeyD", "→", "오른쪽으로"],
            ].map(([code, symbol, label]) => (
              <button
                key={code}
                aria-label={label}
                onPointerDown={(e) => {
                  e.preventDefault();
                  e.currentTarget.setPointerCapture(e.pointerId);
                  if (!controls.current.paused) controls.current.keys.add(code);
                }}
                onPointerUp={() => controls.current.keys.delete(code)}
                onPointerCancel={() => controls.current.keys.delete(code)}
                onLostPointerCapture={() => controls.current.keys.delete(code)}
              >
                {symbol}
              </button>
            ))}
          </nav>
        </>
      )}
      <footer className="bottom-bar">
        <div className="key-guide">
          <kbd>W</kbd>
          <kbd>A</kbd>
          <kbd>S</kbd>
          <kbd>D</kbd>
          <span>이동</span>
          <i />
          <span>작품 가까이에서 E</span>
        </div>
        <div className="footer-actions">
          <button aria-pressed={crisp} onClick={() => setCrisp(!crisp)}>
            픽셀 {crisp ? "ON" : "OFF"}
          </button>
          <button
            onClick={() => {
              setViewingId(null);
              setNearestId(null);
              controls.current.reset++;
              controls.current.keys.clear();
            }}
          >
            입구로 돌아가기 ↗
          </button>
        </div>
      </footer>
      <dialog
        ref={dialog}
        onCancel={(e) => {
          e.preventDefault();
          closeHelp();
        }}
        className="help-dialog"
      >
        <span className="eyebrow">A SMALL GUIDE</span>
        <h2>편안하게 둘러보세요</h2>
        <p>
          <strong>W A S D / 방향키</strong>로 움직입니다.
          <br />
          휴대폰에서는 화면의 화살표를 길게 누르세요.
        </p>
        <p>
          카메라는 자동으로 따라옵니다.
          <br />
          작품에 다가가 E 또는 자세히 보기를 누르세요.
          <br />
          작품 바라보기를 누르면 정면으로 감상할 수 있습니다.
          <br />
          Esc로 상세 화면을 닫거나 산책 시점으로 돌아갑니다.
        </p>
        <button className="primary-button" onClick={closeHelp}>
          알겠어요
        </button>
      </dialog>
      {selected && (
        <ArtworkDetail
          key={selected.id}
          artwork={selected}
          onClose={closeDetail}
        />
      )}
    </main>
  );
}
