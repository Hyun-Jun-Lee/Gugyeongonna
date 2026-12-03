"use client";
import { Canvas } from "@react-three/fiber";
import { Suspense, Component, useCallback, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { Group } from "three";
import { SettingsDialog } from "./SettingsDialog";
import { useMuseumSettings } from "./useMuseumSettings";
import { useMuseumAppearance } from "./useMuseumAppearance";
import { SpaceEditor } from "./SpaceEditor";
import { Environment } from "./Environment";
import { Player, type Controls } from "./Player";
import { GalleryCamera } from "./GalleryCamera";
import { ArtworkDetail } from "./ArtworkDetail";
import { ExhibitionIntroduction } from "./ExhibitionIntroduction";
import { artworks } from "@/data/artworks";
import { exhibitSlots } from "@/config/exhibits";
import { layout } from "@/config/museum-layout";
import { findRoute } from "@/config/navigation";
import { defaultView, zoomView } from "@/config/camera";
import type { Artwork } from "@/types/artwork";

class SceneError extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  render() {
    return this.state.failed ? <div className="scene-error">
      <h2>박물관을 불러오지 못했어요</h2><p>WebGL을 지원하는 브라우저에서 다시 시도해 주세요.</p>
      <button onClick={() => location.reload()}>다시 불러오기</button>
    </div> : this.props.children;
  }
}
const guideKey = "gugyeongonna:isometric-guide:v1";
export default function MuseumExperience() {
  const preferences = useMuseumSettings();
  const appearance = useMuseumAppearance();
  const editing = appearance.draft !== null;
  const [floorFailed, setFloorFailed] = useState(false);
  const [floorRetry, setFloorRetry] = useState(0);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [introductionOpen, setIntroductionOpen] = useState(false);
  const controls = useRef<Controls>({ keys: new Set(), paused: true, position: { ...layout.spawn }, route: [], targetExhibit: null });
  const view = useRef(defaultView());
  const savedView = useRef(defaultView());
  const spaceButton = useRef<HTMLButtonElement>(null);
  const wasEditing = useRef(false);
  const scene = useRef<Group>(null);
  const [ready, setReady] = useState(false);
  const [help, setHelp] = useState(false);
  const [nearestId, setNearestId] = useState<string | null>(null);
  const [travelId, setTravelId] = useState<string | null>(null);
  const [notice, setNotice] = useState("");
  const [selected, setSelected] = useState<Artwork | null>(null);
  const nearby = artworks.find(art => art.slotId === nearestId) ?? null;
  const travelling = artworks.find(art => art.slotId === travelId);
  const shell = useRef<HTMLElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const guideTrigger = useRef<HTMLElement | null>(null);
  const index = useRef<HTMLDetailsElement>(null);
  const detailButton = useRef<HTMLButtonElement>(null);
  const introductionButton = useRef<HTMLButtonElement>(null);
  const enabled = ready && !help && !settingsOpen && !selected && !introductionOpen && !editing;
  useLayoutEffect(() => {
    // Restore focus after the header becomes visible again.
    if (wasEditing.current && !editing) spaceButton.current?.focus();
    wasEditing.current = editing;
  }, [editing]);
  function openSpaceEditor() {
    if (!enabled || !appearance.ready) return;
    if (index.current) index.current.open = false;
    savedView.current = { ...view.current };
    view.current = defaultView();
    appearance.open();
  }
  function closeSpaceEditor() {
    view.current = { ...savedView.current };
    appearance.close();
  }
  const openIntroduction = useCallback(() => {
    if (!enabled) return;
    introductionButton.current?.focus();
    setIntroductionOpen(true);
  }, [enabled]);
  const closeIntroduction = useCallback(() => setIntroductionOpen(false), []);
  const onReady = useCallback(() => {
    let seen = false;
    try { seen = localStorage.getItem(guideKey) === "true"; } catch { /* Storage is optional. */ }
    setHelp(!seen); setReady(true);
  }, []);
  useLayoutEffect(() => {
    controls.current.paused = !enabled;
    if (!enabled) {
      controls.current.keys.clear(); controls.current.route = []; controls.current.targetExhibit = null;
      setTravelId(null);
    }
  }, [enabled]);
  useLayoutEffect(() => {
    if (help) {
      guideTrigger.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
      dialog.current?.showModal();
    } else dialog.current?.close();
  }, [help]);
  const openDetail = useCallback(() => {
    if (!enabled || !nearby) return;
    detailButton.current?.focus();
    setSelected(nearby);
  }, [enabled, nearby]);
  const closeDetail = useCallback(() => setSelected(null), []);
  useEffect(() => {
    const movement = new Set(["KeyW", "KeyA", "KeyS", "KeyD", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"]);
    const clear = () => { controls.current.keys.clear(); controls.current.route = []; controls.current.targetExhibit = null; setTravelId(null); };
    const down = (e: KeyboardEvent) => {
      if (e.defaultPrevented || e.isComposing || !enabled) return;
      if (e.target instanceof HTMLElement && (e.target.matches("input, textarea, select") || e.target.isContentEditable)) return;
      if (e.code === "KeyE" && !e.repeat) { e.preventDefault(); openDetail(); }
      if (e.code === "Escape") { e.preventDefault(); clear(); if (index.current) index.current.open = false; }
      if (movement.has(e.code)) {
        e.preventDefault(); controls.current.keys.add(e.code);
        controls.current.route = []; controls.current.targetExhibit = null; setTravelId(null);
      }
    };
    const up = (e: KeyboardEvent) => controls.current.keys.delete(e.code);
    window.addEventListener("keydown", down); window.addEventListener("keyup", up);
    window.addEventListener("blur", clear); document.addEventListener("visibilitychange", clear);
    return () => {
      window.removeEventListener("keydown", down); window.removeEventListener("keyup", up);
      window.removeEventListener("blur", clear); document.removeEventListener("visibilitychange", clear);
    };
  }, [enabled, openDetail]);
  function closeHelp() {
    setHelp(false);
    try { localStorage.setItem(guideKey, "true"); } catch { /* Storage is optional. */ }
    dialog.current?.close();
    const trigger = guideTrigger.current;
    if (trigger?.isConnected && trigger !== document.body) trigger.focus(); else shell.current?.focus();
  }
  function visit(slotId: string) {
    if (!enabled) return;
    const slot = exhibitSlots.find(item => item.id === slotId)!;
    const route = findRoute(controls.current.position, slot.approach);
    if (index.current) index.current.open = false;
    if (!route.length) { setNotice("이 작품으로 이동할 수 없어요."); return; }
    controls.current.route = route; controls.current.targetExhibit = slotId;
    setTravelId(slotId); setNotice(""); shell.current?.focus();
  }
  return <main ref={shell} tabIndex={-1} aria-busy={!ready} className={`museum-shell gallery-shell${editing ? " space-editing" : ""}`}>
    <header className="gallery-header">
      <div className="gallery-brand">
        <span className="gallery-mark" aria-hidden="true"><i /><i /><i /><i /></span>
        <div><span className="eyebrow">GUGYEONGONNA · EXHIBITION 01</span><h1>{preferences.settings.museumName}</h1></div>
      </div>
      <nav className="gallery-actions" aria-label="박물관 메뉴">
        <details className="artwork-index" ref={index}>
          <summary>작품 목록 <span>10</span></summary>
          <div className="artwork-index-list">
            <p>마음에 드는 작품으로 걸어가세요.</p>
            {artworks.map(art => <button key={art.id} disabled={!enabled} onClick={() => visit(art.slotId)}>
              <img src={art.previewSrc} alt="" /><span><small>{art.id}</small>{art.title}</span><span aria-hidden="true">↗</span>
            </button>)}
          </div>
        </details>
        <button disabled={!ready} onClick={() => setHelp(true)}>안내</button>
        <button disabled={!ready} onClick={() => setSettingsOpen(true)}>설정</button>
        <button ref={spaceButton} disabled={!ready || !appearance.ready} onClick={openSpaceEditor}>공간 수정</button>
      </nav>
    </header>
    <div className="scene" aria-label="클릭해서 걷는 3D 전시실">
      <SceneError>
        <Canvas orthographic shadows dpr={[1, 1.5]} camera={{ near: 0.1, far: 150, position: [22, 24, 16], zoom: 30 }}
          gl={{ antialias: false }} fallback={<div className="scene-error">이 브라우저에서는 3D 관람을 지원하지 않습니다.</div>}>
          <GalleryCamera view={view} />
          <Suspense fallback={null}>
            <Environment scene={scene} controls={controls} activeId={travelId ?? nearestId} museumName={preferences.settings.museumName}
              appearance={appearance.appearance} floorRetry={floorRetry} onFloorError={setFloorFailed} />
            {preferences.loaded && <Player controls={controls} scene={scene} view={view} enabled={!!enabled}
              gltf={preferences.loaded.gltf} nickname={preferences.settings.nickname}
              onReady={onReady} onNearest={setNearestId} onTravel={setTravelId} onNotice={setNotice} onIntroduction={openIntroduction} />}
          </Suspense>
        </Canvas>
      </SceneError>
    </div>
    {editing && <div className="space-preview-caption" aria-hidden="true"><span>LIVE PREVIEW</span><strong>{preferences.settings.museumName}</strong><small>저장 전 미리보기</small></div>}
    {floorFailed && !editing && <div className="floor-notice" role="status">바닥 질감을 불러오지 못해 단색으로 표시합니다. <button onClick={() => setFloorRetry(value => value + 1)}>다시 불러오기</button></div>}
    {!ready && <div className="scene-loading" role="status">
      {preferences.error ? <>캐릭터를 불러오지 못했어요. <button onClick={() => preferences.retry()}>다시 시도</button></> : "작은 전시실을 준비하고 있어요…"}
    </div>}
    <div className="gallery-tools" role="group" aria-label="화면 크기">
      <button disabled={!enabled} aria-label="축소" onClick={() => zoomView(view.current, 1 / 1.25)}>−</button>
      <button disabled={!enabled} onClick={() => { view.current = defaultView(); }}>전체 보기</button>
      <button disabled={!enabled} aria-label="확대" onClick={() => zoomView(view.current, 1.25)}>+</button>
    </div>
    <footer className="gallery-footer">
      <div className="collection-heading"><span className="eyebrow">WOODLAND STUDIES</span>
        <h2><button ref={introductionButton} className="exhibition-intro-trigger" aria-label="전시 소개" disabled={!ready} onClick={openIntroduction}>숲에서 가져온 작은 기록들 <span aria-hidden="true">↗</span></button></h2>
        <p>열 점의 그림과 함께하는 조용한 산책</p></div>
      <div className="gallery-instructions"><p role="status">{notice || (travelling ? travelling.title + " 앞으로 이동 중…" : "바닥을 클릭해 걷고, 작품 앞에서 잠시 머물러 보세요.")}</p><span>휠 · 두 손가락으로 확대 &nbsp; / &nbsp; 확대 후 드래그로 둘러보기</span></div>
    </footer>
    {nearby && !travelId && ready && !help && !settingsOpen && !editing && <section className="interaction-card" aria-label="가까운 작품">
      <div className="interaction-caption"><span className="eyebrow">작품 {nearby.id} / 10</span><h2>{nearby.title}</h2></div>
      <button ref={detailButton} className="detail-action" onClick={openDetail}><kbd>E</kbd> 자세히 보기 <span aria-hidden="true">↗</span></button>
    </section>}
    {settingsOpen && <SettingsDialog settings={preferences.settings} pending={preferences.pending} onSave={preferences.save}
      onClose={() => { preferences.cancel(); setSettingsOpen(false); }} />}
    {appearance.draft && <SpaceEditor draft={appearance.draft} sessionOnly={appearance.sessionOnly} floorFailed={floorFailed}
      onRetryFloor={() => setFloorRetry(value => value + 1)} onEdit={appearance.edit}
      onSave={() => { if (appearance.save()) closeSpaceEditor(); }} onClose={closeSpaceEditor} />}
    <dialog ref={dialog} aria-labelledby="guide-title" className="help-dialog" onCancel={e => { e.preventDefault(); closeHelp(); }}>
      <span className="eyebrow">A SMALL GUIDE</span><h2 id="guide-title">작은 박물관을 거닐어 보세요</h2>
      <p><strong>바닥을 클릭하거나 탭</strong>하면 캐릭터가 그곳까지 걸어갑니다. 벽과 벤치는 알아서 피해 갑니다.</p>
      <p>작품을 선택하면 그 앞으로 이동합니다. 가까이에서 <strong>자세히 보기</strong> 또는 <kbd>E</kbd>로 원본과 설명을 감상하세요. 작은 작품은 상단의 작품 목록에서도 선택할 수 있어요.</p>
      <p>입구 옆 소개 스탠드나 화면 아래 전시 제목을 누르면 전시 이야기를 읽을 수 있어요.</p>
      <p>휠이나 두 손가락으로 확대하고, 확대 후 드래그로 둘러보세요. <strong>전체 보기</strong>로 처음 화면에 돌아옵니다.</p>
      <p>WASD·방향키로 직접 걸을 수 있고, Esc로 이동을 멈춥니다.</p>
      <button className="primary-button" onClick={closeHelp}>알겠어요</button>
    </dialog>
    {selected && <ArtworkDetail key={selected.id} artwork={selected} onClose={closeDetail} />}
    {introductionOpen && <ExhibitionIntroduction onClose={closeIntroduction} />}
  </main>;
}
