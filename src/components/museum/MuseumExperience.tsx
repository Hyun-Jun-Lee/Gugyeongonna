"use client";
import { Canvas } from "@react-three/fiber";
import { Suspense, Component, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from "react";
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
import { floors, getGallery, roomsForFloor, demoOwnerId } from "@/data/museum-building";

import { gallerySpace, type InteractionTarget } from "@/config/museum-space";
import { lobbySpace, lobbyDoors, elevatorApproach } from "@/config/lobby-layout";
import { galleryDestination, lobbyDestination, type MuseumLocation, type TravelDestination } from "@/config/museum-travel";
import { LobbyEnvironment } from "./LobbyEnvironment";
import { ElevatorDialog } from "./ElevatorDialog";
import { exhibitSlots } from "@/config/exhibits";
import { findRoute } from "@/config/navigation";
import { defaultView, zoomView } from "@/config/camera";
import type { Artwork } from "@/types/artwork";

class SceneError extends Component<{ children: ReactNode; onRecover: () => void; onFailure: () => void }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch() { this.props.onFailure(); }
  render() {
    return this.state.failed ? <div className="scene-error">
      <h2>박물관을 불러오지 못했어요</h2><p>WebGL을 지원하는 브라우저에서 다시 시도해 주세요.</p>
      <button onClick={this.props.onRecover}>이전 공간으로 돌아가기</button>
    </div> : this.props.children;
  }
}
function SceneReady({onReady}:{onReady:()=>void}) { useEffect(()=>{onReady();},[onReady]);return null; }

const guideKey = "gugyeongonna:isometric-guide:v1";
export default function MuseumExperience() {
  const [location, setLocation] = useState<MuseumLocation>({kind:"lobby",floor:1});
  const gallery = location.kind === "gallery" ? getGallery(location.galleryId) : undefined;
  const artworks = gallery?.artworks ?? [];
  const ownGallery = gallery?.ownerId === demoOwnerId;
  const space = gallery ? gallerySpace : lobbySpace;
  const preferences = useMuseumSettings(gallery?.id, gallery?.name);
  const appearance = useMuseumAppearance(gallery?.id ?? "101", gallery?.appearance);
  const [elevatorOpen, setElevatorOpen] = useState(false);
  const [openingAction, setOpeningAction] = useState<string|null>(null);
  const openingTimer = useRef<ReturnType<typeof setTimeout>|null>(null);
  useEffect(()=>()=>{if(openingTimer.current) clearTimeout(openingTimer.current);},[]);
  const [nearAction, setNearAction] = useState<string|null>(null);
  const [sceneVersion, setSceneVersion] = useState(0);
  const [transitioning, setTransitioning] = useState(false);
  const [transitionError, setTransitionError] = useState(false);
  const transitionLock = useRef(false);
  const previousLocation = useRef<TravelDestination|null>(null);
  const guideChecked = useRef(false);
  const exitArmed = useRef(false);
  const editing = appearance.draft !== null;
  const [floorFailed, setFloorFailed] = useState(false);
  const [floorRetry, setFloorRetry] = useState(0);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [introductionOpen, setIntroductionOpen] = useState(false);
  const controls = useRef<Controls>({ keys: new Set(), paused: true, position: { ...lobbySpace.layout.spawn }, route: [], targetExhibit: null });
  const view = useRef(defaultView());
  const savedView = useRef(defaultView());
  const spaceButton = useRef<HTMLButtonElement>(null);
  const settingsButton = useRef<HTMLButtonElement>(null);
  const helpButton = useRef<HTMLButtonElement>(null);
  const previousDialogs = useRef({ settings: false, help: false });
  const wasEditing = useRef(false);
  const scene = useRef<Group>(null);
  const lobbyLabels = useRef(new Map<string, HTMLButtonElement>());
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
  const enabled = ready && !help && !settingsOpen && !selected && !introductionOpen && !editing && !elevatorOpen && !transitioning && !transitionError && !openingAction;
  const interactions = useMemo<InteractionTarget[]>(() => gallery ? [] : [
    ...roomsForFloor(location.floor).map(room => {
      let name = room.gallery?.name ?? "전시 준비 중";
      if (room.gallery) name = preferences.nameForGallery(room.gallery.id, name);
      return {id:`gallery-${room.slot}`,label:`${room.number}관 ${name}${room.gallery ? ` · ${room.gallery.ownerName}` : ""}`, actionLabel:"입장", approach:lobbyDoors[room.slot-1].approach, disabled:!room.gallery};
    }),
    {id:"elevator",label:"엘리베이터",actionLabel:"층 이동",approach:elevatorApproach},
  ],[gallery,location.floor,sceneVersion]);
  useLayoutEffect(() => {
    if (previousDialogs.current.settings && !settingsOpen) settingsButton.current?.focus();
    if (previousDialogs.current.help && !help) helpButton.current?.focus();
    previousDialogs.current = { settings: settingsOpen, help };
  }, [settingsOpen, help]);
  const currentAction = interactions.find(item=>item.id===nearAction);
  function travel(destination:TravelDestination) {
    if (transitionLock.current || editing) return;
    previousLocation.current = {location,position:{...controls.current.position}};
    transitionLock.current = true; setTransitioning(true); setReady(false); setTransitionError(false);
    controls.current.paused=true; controls.current.keys.clear(); controls.current.route=[]; controls.current.targetExhibit=null;
    controls.current.position={...destination.position};
    setOpeningAction(null);setNearAction(null);setNearestId(null);setTravelId(null);setSelected(null);setIntroductionOpen(false);setNotice("");setElevatorOpen(false);setFloorFailed(false);
    view.current=defaultView();exitArmed.current=false;
    setLocation(destination.location);setSceneVersion(value=>value+1);
  }
  function recover() {
    const destination=previousLocation.current ?? lobbyDestination(1);
    transitionLock.current=false;setTransitionError(false);setTransitioning(false);
    controls.current.position={...destination.position};
    setLocation(destination.location);setSceneVersion(value=>value+1);setReady(false);
  }
  useEffect(()=>{
    if (!transitioning) return;
    const timeout=window.setTimeout(()=>{setTransitionError(true);setTransitioning(false);},20000);
    return ()=>window.clearTimeout(timeout);
  },[transitioning,sceneVersion]);
  function approach(id:string) {
    if (!enabled) return;
    const target=interactions.find(item=>item.id===id);
    if (!target || target.disabled) {setNotice("전시 준비 중인 관이에요.");return;}
    controls.current.route=findRoute(controls.current.position,target.approach,space);
    controls.current.targetExhibit=null;setNotice(`${target.label} 앞으로 이동 중…`);shell.current?.focus();
  }
  function activateAction() {
    if (!enabled || !currentAction) return;
    controls.current.route=[];
    if(currentAction.id==="elevator") {setElevatorOpen(true);return;}
    const slot=Number(currentAction.id.split("-")[1]);
    const room=roomsForFloor(location.floor).find(item=>item.slot===slot)?.gallery;
    if(room && !openingTimer.current) {
      setOpeningAction(currentAction.id); controls.current.paused=true;
      const duration=window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 280;
      openingTimer.current=setTimeout(()=>{openingTimer.current=null;travel(galleryDestination(room.id,room.floor));},duration);
    }
  }
  function observePosition(position:{x:number;z:number}) {
    if(!gallery || !enabled || transitionLock.current) return;
    if(position.z<-.5) exitArmed.current=true;
    if(exitArmed.current && position.z>.7) travel(lobbyDestination(location.floor,gallery.slot));
  }
  useLayoutEffect(() => {
    // Restore focus after the header becomes visible again.
    if (wasEditing.current && !editing) spaceButton.current?.focus();
    wasEditing.current = editing;
  }, [editing]);
  function openSpaceEditor() {
    if (!enabled || !appearance.ready || !ownGallery) return;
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
    if (!guideChecked.current) {
      let seen = false;
      try { seen = localStorage.getItem(guideKey) === "true"; } catch {}
      setHelp(!seen); guideChecked.current=true;
    }
    transitionLock.current=false;setTransitioning(false);setReady(true);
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
      if (e.code === "KeyE" && !e.repeat) { e.preventDefault(); if (gallery) openDetail(); else activateAction(); }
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
  }, [enabled, openDetail, currentAction, location, gallery]);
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
  return <main ref={shell} tabIndex={-1} aria-busy={!ready} data-space={location.kind} data-floor={location.floor} data-gallery={gallery?.id ?? ""} className={`museum-shell gallery-shell${editing ? " space-editing" : ""}`}>
    <header className="gallery-header">
      <div className="gallery-brand">
        <span className="gallery-mark" aria-hidden="true"><i /><i /><i /><i /></span>
        <div><span className="eyebrow">GUGYEONGONNA · {location.floor}F {gallery ? `· ${gallery.number}` : "LOBBY"}</span><h1>{gallery ? preferences.settings.museumName : `${location.floor}층 공용 로비`}</h1></div>
      </div>
      <nav className="gallery-actions" aria-label="박물관 메뉴">
        {gallery && <details className="artwork-index" ref={index}>
          <summary>작품 목록 <span>{artworks.length}</span></summary>
          <div className="artwork-index-list">
            <p>마음에 드는 작품으로 걸어가세요.</p>
            {artworks.map(art => <button key={art.id} disabled={!enabled} onClick={() => visit(art.slotId)}>
              <img src={art.previewSrc} alt="" /><span><small>{art.id}</small>{art.title}</span><span aria-hidden="true">↗</span>
            </button>)}
          </div>
        </details>}
        {gallery && <button disabled={!enabled} onClick={()=>{controls.current.route=findRoute(controls.current.position,{x:0,z:1.2});controls.current.targetExhibit=null;setNotice("로비 출구로 이동 중…");}}>로비 출구 앞으로</button>}
        <button ref={helpButton} disabled={!enabled} onClick={() => setHelp(true)}>안내</button>
        <button ref={settingsButton} disabled={!enabled} onClick={() => setSettingsOpen(true)}>설정</button>
        {ownGallery && <button ref={spaceButton} disabled={!enabled || !appearance.ready} onClick={openSpaceEditor}>공간 수정</button>}
      </nav>
    </header>
    <div className="scene" aria-label="클릭해서 걷는 3D 전시실">
      <SceneError key={sceneVersion} onRecover={recover} onFailure={()=>setTransitionError(true)}>
        <Canvas orthographic shadows dpr={[1, 1.5]} camera={{ near: 0.1, far: 150, position: [22, 24, 16], zoom: 30 }}
          gl={{ antialias: false }} fallback={<div className="scene-error">이 브라우저에서는 3D 관람을 지원하지 않습니다.</div>}>
          <GalleryCamera view={view} space={space} />
          <Suspense fallback={null}>
            {gallery ? <Environment artworks={artworks} scene={scene} controls={controls} activeId={travelId ?? nearestId} museumName={preferences.settings.museumName}
              appearance={appearance.appearance} floorRetry={floorRetry} onFloorError={setFloorFailed} /> : <LobbyEnvironment openingId={openingAction} scene={scene} targets={interactions} labelElements={lobbyLabels} />}
            {preferences.loaded && <Player space={space} interactions={interactions} onInteraction={setNearAction} onPosition={observePosition} controls={controls} scene={scene} view={view} enabled={!!enabled}
              gltf={preferences.loaded.gltf} nickname={preferences.settings.nickname}
              onNearest={setNearestId} onTravel={setTravelId} onNotice={setNotice} onIntroduction={openIntroduction} />}
            {preferences.loaded && <SceneReady onReady={onReady}/>}
          </Suspense>
        </Canvas>
      </SceneError>
      {!gallery && ready && !transitionError && <div className="lobby-labels">
        {interactions.map((target,index) => <button key={target.id}
          ref={element=>{if(element) lobbyLabels.current.set(target.id,element);else lobbyLabels.current.delete(target.id);}}
          data-gallery-slot={target.id === 'elevator' ? undefined : index+1}
          className={`lobby-sign${target.disabled?' is-vacant':''}${target.id==='elevator'?' elevator-sign':''}`}
          disabled={!enabled} onClick={()=>approach(target.id)} aria-label={`${target.label} 앞으로 이동`}>
          <small>{target.id==='elevator'?`LIFT · ${location.floor}F`:`${location.floor}0${index+1} GALLERY`}</small>
          <strong>{target.label}</strong><span>{target.id==='elevator'?'다른 층 둘러보기 ↕':target.disabled?'전시 준비 중':'전시관 앞으로 →'}</span>
        </button>)}
      </div>}
    </div>
    {editing && <div className="space-preview-caption" aria-hidden="true"><span>LIVE PREVIEW</span><strong>{preferences.settings.museumName}</strong><small>저장 전 미리보기</small></div>}
    {floorFailed && !editing && <div className="floor-notice" role="status">바닥 질감을 불러오지 못해 단색으로 표시합니다. <button onClick={() => setFloorRetry(value => value + 1)}>다시 불러오기</button></div>}
    {transitionError && <div className="scene-loading" role="alert">공간을 준비하지 못했어요. <button onClick={recover}>이전 공간으로 돌아가기</button></div>}
    {!ready && !transitionError && <div className="scene-loading" role="status">
      {preferences.error ? <>캐릭터를 불러오지 못했어요. <button onClick={() => preferences.retry()}>다시 시도</button></> : "작은 전시실을 준비하고 있어요…"}
    </div>}
    <div className="gallery-tools" role="group" aria-label="화면 크기">
      <button disabled={!enabled} aria-label="축소" onClick={() => zoomView(view.current, 1 / 1.25)}>−</button>
      <button disabled={!enabled} onClick={() => { view.current = defaultView(); }}>전체 보기</button>
      <button disabled={!enabled} aria-label="확대" onClick={() => zoomView(view.current, 1.25)}>+</button>
    </div>
    <footer className="gallery-footer">
      {gallery ? <div className="collection-heading"><span className="eyebrow">WOODLAND STUDIES</span>
        <h2><button ref={introductionButton} className="exhibition-intro-trigger" aria-label="전시 소개" disabled={!ready} onClick={openIntroduction}>{gallery.title} <span aria-hidden="true">↗</span></button></h2>
        <p>{gallery.description}</p></div> : <div className="collection-heading"><span className="eyebrow">A MUSEUM OF SMALL WORLDS</span><h2>{floors.find(floor=>floor.number===location.floor)?.title}</h2><p>문 앞으로 걸어가, 누군가의 작은 세계를 만나세요.</p></div>}
      <div className="gallery-instructions"><p role="status">{notice || (travelling ? travelling.title + " 앞으로 이동 중…" : gallery ? "바닥을 클릭해 걷고, 작품 앞에서 잠시 머물러 보세요." : "문 앞으로 걸어가 입장하거나, 엘리베이터로 층을 옮겨보세요.")}</p><span>휠 · 두 손가락으로 확대 &nbsp; / &nbsp; 확대 후 드래그로 둘러보기</span></div>
    </footer>
    {currentAction && enabled && <section className="interaction-card" aria-label="가까운 출입구"><div className="interaction-caption"><span className="eyebrow">{location.floor}F · EXPLORE</span><h2>{currentAction.label}</h2></div><button className="detail-action" onClick={activateAction} aria-label={currentAction.actionLabel}><kbd>E</kbd> {currentAction.actionLabel} →</button></section>}
    {elevatorOpen && <ElevatorDialog currentFloor={location.floor} floors={floors} onSelect={floor=>{if(floor!==location.floor && floors.some(item=>item.number===floor)) travel(lobbyDestination(floor));}} onClose={()=>{setElevatorOpen(false);shell.current?.focus();}}/>}
    {nearby && !travelId && ready && !help && !settingsOpen && !editing && <section className="interaction-card" aria-label="가까운 작품">
      <div className="interaction-caption"><span className="eyebrow">작품 {nearby.id} / {artworks.length}</span><h2>{nearby.title}</h2></div>
      <button ref={detailButton} className="detail-action" onClick={openDetail}><kbd>E</kbd> 자세히 보기 <span aria-hidden="true">↗</span></button>
    </section>}
    {settingsOpen && <SettingsDialog canRename={!!ownGallery} settings={preferences.settings} pending={preferences.pending} onSave={preferences.save}
      onClose={() => { preferences.cancel(); setSettingsOpen(false); }} />}
    {appearance.draft && <SpaceEditor draft={appearance.draft} sessionOnly={appearance.sessionOnly} floorFailed={floorFailed}
      onRetryFloor={() => setFloorRetry(value => value + 1)} onEdit={appearance.edit}
      onSave={() => { if (appearance.save()) closeSpaceEditor(); }} onClose={closeSpaceEditor} />}
    <dialog ref={dialog} aria-labelledby="guide-title" className="help-dialog" onCancel={e => { e.preventDefault(); closeHelp(); }}>
      <span className="eyebrow">A SMALL GUIDE</span><h2 id="guide-title">작은 박물관을 거닐어 보세요</h2>
      <p><strong>바닥을 클릭하거나 탭</strong>하면 캐릭터가 그곳까지 걸어갑니다. 벽과 벤치는 알아서 피해 갑니다.</p>
      <p>로비의 문을 누르면 그 앞으로 걸어갑니다. 가까이에서 <strong>입장</strong> 또는 <kbd>E</kbd>를 누르세요. 엘리베이터에서는 층 목록을 스크롤해 다른 층으로 이동할 수 있어요.</p>
      <p>작품을 선택하면 그 앞으로 이동합니다. 가까이에서 <strong>자세히 보기</strong> 또는 <kbd>E</kbd>로 원본과 설명을 감상하세요. 작은 작품은 상단의 작품 목록에서도 선택할 수 있어요.</p>
      <p>입구 옆 소개 스탠드나 화면 아래 전시 제목을 누르면 전시 이야기를 읽을 수 있어요.</p>
      <p>휠이나 두 손가락으로 확대하고, 확대 후 드래그로 둘러보세요. <strong>전체 보기</strong>로 처음 화면에 돌아옵니다.</p>
      <p>WASD·방향키로 직접 걸을 수 있고, Esc로 이동을 멈춥니다.</p>
      <button className="primary-button" onClick={closeHelp}>알겠어요</button>
    </dialog>
    {selected && <ArtworkDetail key={selected.id} artwork={selected} onClose={closeDetail} />}
    {introductionOpen && <ExhibitionIntroduction title={gallery?.title} description={gallery?.description} onClose={closeIntroduction} />}
  </main>;
}
