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
import { SettingsDialog } from "./SettingsDialog";
import { useMuseumSettings } from "./useMuseumSettings";
import type { DoorPhase } from "./Entrance";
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
  const preferences = useMuseumSettings();
  const [settingsOpen, setSettingsOpen] = useState(false);
  const controls = useRef<Controls>({
    keys: new Set(),
    paused: true,
    doorOpen: false,
    viewing: null,
    route: [],
    targetExhibit: null,
  });
  const [doorPhase, setDoorPhase] = useState<DoorPhase>("closed");
  const doorPhaseRef = useRef<DoorPhase>("closed");
  const [doorNear, setDoorNear] = useState(false);
  const doorNearRef = useRef(false);
  const door = useRef<Group>(null);
  const onDoorNear = useCallback((near: boolean) => {
    doorNearRef.current = near;
    setDoorNear(near);
  }, []);
  const onDoorClick = useCallback(() => {
    if (!doorNearRef.current || controls.current.paused || doorPhaseRef.current !== "closed") return;
    controls.current.route = [];
    controls.current.targetExhibit = null;
    doorPhaseRef.current = "opening";
    setDoorPhase("opening");
  }, []);
  const onDoorOpened = useCallback(() => {
    controls.current.doorOpen = true;
    doorPhaseRef.current = "open";
    setDoorPhase("open");
  }, []);
  const colliders = useRef<Group>(null);
  const exhibition = useRef<Group>(null);
  const marker = useRef<HTMLSpanElement>(null);
  const [ready, setReady] = useState(false);
  const [help, setHelp] = useState(false);
  const shell = useRef<HTMLElement>(null);
  const [nearestId, setNearestId] = useState<string | null>(null);
  const [viewingId, setViewingId] = useState<string | null>(null);
  const [selected, setSelected] = useState<Artwork | null>(null);
  const nearby =
    artworks.find((artwork) => artwork.slotId === nearestId) ?? null;
  const detailButton = useRef<HTMLButtonElement>(null);
  const onNearest = useCallback((id: string | null) => setNearestId(id), []);
  const onView = useCallback((id: string) => setViewingId(id), []);
  const closeDetail = useCallback(() => setSelected(null), []);
  const dialog = useRef<HTMLDialogElement>(null);
  const onReady = useCallback(() => {
    let seen = false;
    try {
      seen = localStorage.getItem("gugyeongonna:guide-seen:v1") === "true";
    } catch {
      // Browsing remains available when storage is blocked.
    }
    setHelp(!seen);
    setReady(true);
  }, []);
  useLayoutEffect(() => {
    controls.current.paused = !ready || help || settingsOpen || !!selected || !!viewingId;
    controls.current.viewing =
      exhibitSlots.find((slot) => slot.id === viewingId) ?? null;
    controls.current.keys.clear();
    controls.current.route = [];
    controls.current.targetExhibit = null;
  }, [ready, help, selected, viewingId, settingsOpen]);
  useLayoutEffect(() => {
    if (help) dialog.current?.showModal();
    else dialog.current?.close();
  }, [help]);
  const openDetail = useCallback(() => {
    if (!ready || help || settingsOpen || selected || !nearby) return;
    controls.current.paused = true;
    controls.current.keys.clear();
    detailButton.current?.focus();
    setSelected(nearby);
  }, [ready, help, selected, nearby, settingsOpen]);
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
      if (e.defaultPrevented || settingsOpen || e.isComposing) return;
      if (e.code === "KeyE" && !e.repeat) {
        e.preventDefault();
        openDetail();
        return;
      }
      if (e.code === "Escape" && !selected && !help && !settingsOpen) {
        e.preventDefault();
        setViewingId(null);
        controls.current.route = [];
        controls.current.targetExhibit = null;
        return;
      }
      if (accepted.has(e.code) && !controls.current.paused) {
        e.preventDefault();
        controls.current.keys.add(e.code);
      }
    };
    const up = (e: KeyboardEvent) => controls.current.keys.delete(e.code);
    const clear = () => {
      controls.current.keys.clear();
      controls.current.route = [];
      controls.current.targetExhibit = null;
    };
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
  }, [openDetail, viewingId, selected, help, settingsOpen]);
  function closeHelp() {
    dialog.current?.close();
    setHelp(false);
    try {
      localStorage.setItem("gugyeongonna:guide-seen:v1", "true");
    } catch {
      // The guide is still dismissible without persistent storage.
    }
    shell.current?.focus();
  }
  return (
    <main ref={shell} tabIndex={-1} aria-busy={!ready} data-door-state={doorPhase} className={`museum-shell${viewingId || selected ? " is-viewing" : ""}`}>
      <div className="scene">
        <SceneError>
          <Canvas
            dpr={1.5}
            camera={{ fov: 52, near: 0.08, far: 100, position: [0, 3, 8.7] }}
            gl={{ antialias: false }}
            fallback={
              <div className="scene-error">
                이 브라우저에서는 3D 관람을 지원하지 않습니다.
              </div>
            }
          >
            <Suspense fallback={null}>
              <Environment museumName={preferences.settings.museumName} colliders={colliders} door={door} doorPhase={doorPhase} onDoorOpened={onDoorOpened} />
              <group ref={exhibition}>
              <ArtworkFrame
                artwork={artworks[0]}
                slot={{ ...exhibitSlots[0], position: [2.75, 1.95, 0.08], rotation: 0 }}
                active={false}
              />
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
              </group>
              {preferences.loaded && <Player
                gltf={preferences.loaded.gltf}
                nickname={preferences.settings.nickname}
                door={door} onDoorClick={onDoorClick} onDoorNear={onDoorNear}
                controls={controls}
                colliders={colliders}
                exhibition={exhibition}
                marker={marker}
                onReady={onReady}
                onNearest={onNearest}
                onView={onView}
                cameraEnabled={ready && !help && !selected && !viewingId && !settingsOpen}
              />}
            </Suspense>
          </Canvas>
        </SceneError>
      </div>
      <div className="vignette" />
      {!ready && <div className="scene-loading" role="status">
        {preferences.error ? <>캐릭터를 불러오지 못했어요. <button onClick={() => preferences.retry()}>다시 시도</button></> : "공간을 불러오는 중…"}
      </div>}
      <aside className="map-card" aria-label="현재 위치 지도">
        <h1 className="map-title">{preferences.settings.museumName}</h1>
        <div className="mini-map">
          <div className="map-room">전시실</div>
          <div className="map-court">입구</div>
          <span
            ref={marker}
            className="map-player"
            style={{ left: "50%", top: "83%" }}
          />
        </div>
        {ready && <button className="settings-trigger" onClick={() => setSettingsOpen(true)}>설정</button>}
      </aside>
      {settingsOpen && <SettingsDialog settings={preferences.settings} pending={preferences.pending}
        onSave={preferences.save} onClose={() => { preferences.cancel(); setSettingsOpen(false); }} />}
      {ready && (
        <>
          {doorNear && doorPhase !== "open" && !help && !settingsOpen && !selected && (
            <button className="door-action" disabled={doorPhase === "opening"} onClick={onDoorClick}>
              {doorPhase === "opening" ? "문이 열리는 중…" : "문 열기"}
            </button>
          )}
          {nearby && (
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
          )}

        </>
      )}
      <dialog
        ref={dialog}
        aria-labelledby="guide-title"
        onCancel={(e) => {
          e.preventDefault();
          closeHelp();
        }}
        className="help-dialog"
      >
        <span className="eyebrow">A SMALL GUIDE</span>
        <h2 id="guide-title">편안하게 둘러보세요</h2>
        <p>
          <strong>바닥을 클릭</strong>하면 그곳까지 걸어갑니다.
          <br />
          휴대폰에서는 가고 싶은 바닥을 탭하세요.
          <br />
          마우스로 화면을 드래그하면 시점을 돌릴 수 있어요.
          휴대폰에서는 빈 화면을 쓸어 둘러보세요.
          <br />
          W A S D / 방향키로 직접 이동할 수도 있어요.
        </p>
        <p>
          문 가까이 다가가 문을 클릭하면 열립니다.
          <br />
          안으로 들어가 벽에 걸린 작품을 둘러보세요.
          <br />
          작품을 클릭하면 앞으로 이동해 정면으로 감상합니다.
          <br />
          E 또는 자세히 보기로 원본과 설명을 확인하세요.
          <br />
          작품 바라보기를 누르면 정면으로 감상할 수 있습니다.
          <br />
          Esc로 이동을 멈추거나 감상 화면을 닫습니다.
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
