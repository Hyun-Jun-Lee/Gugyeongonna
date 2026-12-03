---
title: "박물관 층별 로비와 전시관 이동 - Plan"
type: feat
date: 2026-12-03
artifact_contract: ce-unified-plan/v1
artifact_readiness: implementation-ready
product_contract_source: ce-plan-bootstrap
execution: code
---

# 박물관 층별 로비와 전시관 이동 - Plan

## Goal Capsule

- **Objective:** 관람자가 박물관의 층을 선택하고, 캐릭터로 로비를 걸으며 서로 다른 사용자의 전시관을 방문할 수 있다.
- **Means:** 2D 엘리베이터와 층별 3D 공용 로비, 세 전시관을 연결한다(KTD1–KTD3).
- **Authority:** 최신 사용자 지시 → 이 문서의 Product Contract → Planning Contract → 기존 계획과 기록 순서다.
- **Execution profile:** 현재 문서는 계획 작성 결과다. 구현·커밋·배포는 시작하지 않는다. 이후 구현 범위는 U1–U6의 로컬 데모이며 실제 계정 운영은 후속 단계다.
- **Stop conditions:** Definition of Done을 충족하면 1차 구현을 종료한다. 계정·업로드·실시간 멀티플레이를 암묵적으로 추가하지 않는다.
- **Tail ownership:** 구현 담당자가 관련 테스트, 브라우저 확인, README의 기능·제한 설명까지 완료한다.

---

## Product Contract

### Summary

층마다 공용 로비와 사용자 전시관 세 곳을 둔다. 관람자는 2D 엘리베이터에서 층을 선택하고, 로비에서 직접 걸어 전시관에 입장한다. 입구에는 관 번호·관 이름·소유자만 표시하며 대표 작품이나 썸네일은 표시하지 않는다.

### Problem Frame

현재 하나의 전시실만 있어 다른 사용자의 공간을 찾아가는 경험이 없다. 공간 설정도 브라우저의 단일 값으로 저장되어 여러 전시관의 꾸미기를 구분할 수 없다.

### Actors

- A1. 관람자: 로비 이동, 층 이동, 전시관 관람을 한다.
- A2. 전시관 소유자: 자기 전시관의 기존 꾸미기 기능을 사용한다. 1차에서는 고정된 데모 소유자로 표현한다.
- A3. 실제 계정 사용자: 서버가 소유권을 확인하고 방을 배정하는 후속 단계의 사용자다. A2의 로컬 표현은 인증을 대체하지 않는다.

### Requirements

**건물과 동선**

- R1. 층마다 공용 로비 하나와 전시관 자리 세 개를 제공한다. 화면의 공간 명칭은 ‘전시관’으로 통일한다.
- R2. 엘리베이터에서 층을 고르면 해당 층 로비의 엘리베이터 앞에 도착한다. 층 선택으로 전시관에 바로 진입하지 않는다.
- R3. 로비는 기존 아이소메트릭 시점과 클릭·탭 이동, WASD·방향키 이동을 지원한다.
- R4. 전시관 문을 클릭·탭하면 문 앞 접근 지점까지 이동한다. 도착 후 ‘입장’ 버튼 또는 E로 입장을 확정하며, 단순 접근으로 자동 입장하지 않는다.
- R5. 전시관에서 출입구를 통해 나가면 같은 층의 해당 관 문 앞 로비로 돌아온다. 진입 직후 자동 퇴장하거나 연속으로 전환되지 않는다.
- R6. 로비의 엘리베이터 앞에서 ‘층 이동’ 버튼 또는 E를 누르면 2D 층 선택 화면을 연다. 취소·Esc는 기존 로비 위치로 복귀한다.
- R7. 입구 표시는 관 번호·관 이름·소유자 이름으로 제한한다. 대표 작품, 작품 이미지, 썸네일은 제외한다. 빈 관에는 번호와 ‘전시 준비 중’을 표시하고 입장을 막는다.

**전시관과 꾸미기**

- R8. 전시관의 작품·전시 소개·이름·꾸미기 데이터를 관 ID별로 구분한다. 작품 목록과 개수는 현재 전시관 데이터에서 표시한다.
- R9. 기존 벽·바닥·액자·가구 색·조명·조각품 선택을 유지한다. 1차 데모에서 내 관은 편집하고 다른 관은 관람만 할 수 있다.
- R10. 브라우저 저장은 관별로 분리한다. 캐릭터·관람자 닉네임은 관 이동과 무관하게 유지한다. 박물관 이름 설정은 전시관 이름과 구분하여 다른 관의 이름을 덮어쓰지 않는다.
- R11. 편집 중에는 이동·층 전환을 막는다. 저장·취소·저장 실패 처리의 기존 의미를 유지한다.

**전환과 검증 범위**

- R12. 장면 전환 시 이전 경로·눌린 키·작품 선택·근접 안내를 해제한다. 목적지 준비 전에는 입력을 잠그고, 실패하면 재시도 또는 이전 공간 복귀를 제공한다.
- R13. 1차 최종 데모는 두 층과 여섯 자리를 제공한다. 기본 데이터는 다섯 전시관과 빈 자리 하나로 구성하여 빈 관 동작도 확인한다.
- R14. 모바일에서 세 입구와 안내를 식별하고 터치만으로 왕복할 수 있어야 한다. 엘리베이터는 키보드 선택·포커스 복귀·현재 층 안내를 지원한다.

### Key Flows

- F1. 첫 방문 → 1층 로비 → 관 입구로 이동 → 입장 → 작품 관람 → 출입구로 퇴장 → 해당 문 앞 로비. Covers R1, R3–R5, R8.
- F2. 로비 → 엘리베이터로 이동 → 층 선택 → 선택한 층 로비 도착 → 다른 전시관 방문. Covers R2, R6, R12.
- F3. 내 관 입장 → 공간 수정 → 저장 → 다른 관 방문 → 내 관 재방문·새로고침 → 저장한 외형 확인. Covers R9–R11.

### Scope Boundaries

1차는 로컬 샘플 데이터로 이동과 관별 상태 분리를 완성한다. 전체 서비스의 ‘사용자 한 명당 전시관 하나’ 모델을 준비하되 실제 가입·서버 배정이 완료된 것으로 표현하지 않는다.

포함하지 않는 기능: 실제 로그인·DB·서버 권한, 작품 업로드, 가구 자유 배치, 로비 꾸미기, 실시간 다른 관람자 표시, 건물 외부, 계단, 지하층, URL별 직접 입장, 마지막 방문 위치 복원.

### Deferred to Follow-Up Work

- 사용자별 계정·서버 저장·공개 범위·전시관 자동 배정.
- 입구 반대편 문과 같은 소유자의 추가 전시실. 현재 뒷벽은 유지하며 다른 사용자 관으로 직결하지 않는다.
- 실제 서버에서 네 번째 소유자가 첫 관을 생성할 때 다음 층이 열리는 동작.
- 작품 업로드와 전시 내용 편집, 자유로운 가구 배치, 실시간 공동 관람.

---

## Planning Contract

### Current Evidence

- `src/app/page.tsx` → `src/components/museum/Museum.tsx` → `MuseumExperience.tsx`가 현재 진입 경로다. Museum은 클라이언트에서 3D 경험을 동적으로 불러온다.
- `Environment.tsx`는 현재 전시실 좌표와 작품 데이터를 직접 참조한다. 로비는 별도 환경 컴포넌트가 필요하다.
- `museum-layout.ts`, `movement.ts`, `navigation.ts`는 단일 전시실 구조에 결합되어 있다. 특히 navigation은 모듈 초기화 시 한 번 격자와 이웃을 계산한다.
- `Player.tsx`는 전시 슬롯과 소개 안내대에 직접 결합되어 있다. 로비에서는 작품 탐색 대신 문과 엘리베이터를 상호작용 대상으로 처리해야 한다.
- `camera.ts`는 전시실 치수로 전체 보기 범위를 계산한다. 로비 범위도 입력받아야 한다.
- `useMuseumAppearance.ts`와 `museum-appearance.ts`는 하나의 저장 키를 쓴다. `museum-settings.ts`는 박물관 이름과 방문자 설정을 함께 저장한다.
- 기존 공간 수정 계획 `docs/plans/2026-12-02-1709-feat-museum-space-customization-plan.md`는 고정 배치·외형 편집·브라우저 저장만 다룬다. 본 계획에서도 자유 배치를 추가하지 않는다.
- `README.md`가 현재 관람 조작의 기준이다. `virtual_museum_prd.md`와 phase 기록은 이전 시점의 기획이므로 현재 동작보다 우선하지 않는다.

### Key Technical Decisions

- KTD1. **층 선택과 도보 탐방을 분리한다.** 2D 엘리베이터는 화면 UI로, 로비·전시관은 3D로 표현한다. (session-settled: user-approved — chosen over 층 선택 후 목록에서 관 바로 입장: 박물관 안을 걸어 탐방하는 경험을 유지.) Governs R1–R6.
- KTD2. **현재 공간 하나만 렌더링한다.** 로비와 전시관을 독립 장면으로 전환하며 건물 전체를 동시에 생성하지 않는다. (session-settled: user-approved — chosen over 전 층·전 관 동시 렌더링: 층 확장 시 표시 비용을 제한.) Governs R12–R13.
- KTD3. **공통 로비 템플릿을 재사용한다.** 뒤쪽 중앙에 한 관, 좌우에 각 한 관, 앞쪽에 엘리베이터를 두는 구성으로 시작한다. 정확한 크기와 안내판 위치는 모바일 가독성 확인 후 조정한다. Governs R1, R3, R7, R14.
- KTD4. **공간 정의를 이동·카메라와 공유한다.** 공간별 경계·장애물·도착 지점·상호작용 접근 지점을 정의하고, 경로 그래프를 레이아웃 ID별로 캐시한다. 층마다 동일 로비 구조를 복제 계산하지 않는다. Governs R3–R6, R12.
- KTD5. **장면 전환을 한 곳에서 관리한다.** 로비/전시관 위치와 전환 상태를 경험 컨트롤러가 소유한다. 엘리베이터는 로비 위의 모달로 취급한다. 로딩 완료 확인 후 목적지를 확정하고 실패 시 출발 공간을 복원한다. Governs R2, R5–R6, R12.
- KTD6. **전시관 ID와 표시 번호를 분리한다.** 안정적인 관 ID로 콘텐츠와 저장값을 찾고 층 번호·자리 번호로 101–103, 201–203을 표시한다. 소유자 ID는 데모 데이터이며 인증 증명이 아니다. Governs R8–R10, R13.
- KTD7. **기존 저장을 내 데모 관으로 이관한다.** 새 관별 저장값이 없을 때만 기존 외형·박물관 이름을 101관에 적용한다. 기존 키는 삭제하지 않으며 신규 저장 실패 시 재시도할 수 있게 한다. 새로고침으로 다른 관에 전파되지 않도록 한다. Governs R9–R11.
- KTD8. **샘플 관람과 실제 운영을 단계적으로 분리한다.** 후속 서버 구현이 로컬 저장 경계를 교체할 수 있도록 관 데이터 조회·저장을 분리한다. 서버 제품 선택이나 인증 구현은 이번 단위에 포함하지 않는다. Governs R8–R13.

### High-Level Technical Design

```mermaid
flowchart TD
    Start[첫 방문] --> Lobby[1층 공용 로비]
    Lobby --> Approach[전시관 문 앞으로 이동]
    Approach --> Enter[입장 버튼 또는 E]
    Enter --> Gallery[선택한 전시관]
    Gallery --> Exit[출입구 경계 밖으로 이동]
    Exit --> Return[같은 층의 해당 문 앞]
    Return --> Lobby
    Lobby --> Lift[엘리베이터 접근 및 층 이동]
    Lift --> Panel[2D 층 선택 화면]
    Panel -->|층 선택| Other[선택한 층 로비]
    Panel -->|취소| Lobby
    Other --> Approach
```

위 도식의 Lobby는 현재 층 로비이며 첫 방문만 1층이다. 전시관 안에는 로비로 향하는 출구 하나를 둔다.

데이터 경계:

| 개념 | 주요 정보 | 책임 |
|---|---|---|
| 건물 | 층 목록, 층별 자리 3개 | 엘리베이터 목록과 로비 입구 구성 |
| 전시관 | ID, 층, 자리, 소유자, 이름, 콘텐츠 | 관 표시와 조회 |
| 외형 | 관 ID, 스타일, 조각 선택, 저장 버전 | 관별 꾸미기 |
| 방문자 | 닉네임, 캐릭터, 데모 사용자 ID | 공간에 독립적인 방문자 상태 |
| 공간 정의 | 레이아웃 ID, 경계, 장애물, 접근·도착 지점 | 렌더링·충돌·길찾기·카메라 기준 |
| 현재 위치 | 공간 종류, 층, 관 ID, 진입 경로 | 왕복과 전환 복원 |

퇴장 판정은 전시관 내부에 진입한 뒤 활성화한다. 초기 도착 지점은 출구 경계 안쪽의 안전한 위치다. 문 열림 연출 중에는 입력을 잠그고 목적지가 확정된 뒤 다시 활성화한다. 일반 설정 변경으로 플레이어가 재생성되어도 위치를 초기화하지 않는다.

### Assumptions — 이번 계획의 권장 기본값

다음 항목은 사용자 확정 사항과 구분되는 구현 기본값이다. 수정 요청이 없으면 1차에 적용할 수 있다.

| 항목 | 권장 기본값 | 이유 |
|---|---|---|
| 첫 방문·새로고침 위치 | 1층 로비 | 층별 탐방 구조를 먼저 보여줌 |
| 내 데모 관 | 101관 한 곳 | 기존 꾸미기를 보존하고 타 관과 구분 |
| 빈 관 | ‘전시 준비 중’, 입장 불가 | 빈 공간에 들어가 길을 잃는 상황 방지 |
| 현재 층 버튼 | 선택 불가, 현재 층 표시 | 불필요한 재전환 방지 |
| 전시관 퇴장 | 입구 경계를 바깥으로 통과하면 로비로 이동 | 걸어 나가는 동작과 일치 |
| 문 연출 | 짧은 열림과 페이드, 동작 줄이기 설정 존중 | 이동을 확인시키되 긴 대기 배제 |
| 로비 꾸미기 | 공통 고정 테마 | 사용자 편집 범위를 관 내부로 한정 |
| 장면 전환 시 화면 | 공간별 전체 보기로 초기화 | 도착 위치와 동선 식별 |

### Further Decisions — 실제 사용자 운영 전에 확정

1차 구현을 막는 미결정 사항은 없다. 아래는 후속 서버 단계의 범위와 정책을 바꾸므로 운영 구현 전에 결정한다.

| 결정할 사항 | 권장 방향 | 결정이 필요한 이유 |
|---|---|---|
| 가입·로그인 수단 | 기존 서비스 계정 요구를 확인한 뒤 제공자 선택 | 현재 인증·서버 구현이 없음 |
| 방 배정 시점 | 가입 즉시가 아닌 ‘내 전시관 만들기’ 최초 실행 | 관람 전용 사용자 때문에 층이 늘지 않게 함 |
| 빈자리 재사용 | 빈자리 우선, 기존 관 번호는 유지 | 탈퇴 시 기존 주소·위치 변경 방지 |
| 관 공개 범위 | 공개 관람을 기본으로 검토 | 비공개·임시 저장을 지원하면 목록·입장 권한도 달라짐 |
| 전시관 개수 | 소유자당 하나, 추가 전시실은 관 내부 확장 | 층당 세 소유자 모델 유지 |

서버 배정은 사용자별 단일 관, 층·자리 중복 금지, 동시 생성의 원자적 배정, 재시도 중 중복 생성 방지가 필요하다. 총 회원 수로 매번 방 번호를 다시 계산하지 않는다. 모든 자리가 찼을 때 다음 층의 첫 자리를 배정하며, UI 버튼 숨김과 별도로 서버에서 소유권을 검증한다. 최종 DB·인증 설계와 관련 테스트 계획은 위 정책 확정 후 별도 작성한다.

---

## Implementation Units

### U1. 건물·전시관 데이터와 관별 저장 분리

- **Goal / Requirements:** 관마다 독립된 콘텐츠와 외형을 표현한다. R7–R11, R13.
- **Dependencies:** 없음.
- **Files:** `src/types/museum.ts`(신규), `src/data/museum-building.ts`(신규), `src/data/artworks.ts`, `src/config/museum-appearance.ts`, `src/config/museum-settings.ts`, `src/components/museum/useMuseumAppearance.ts`, `src/components/museum/useMuseumSettings.ts`, `tests/building.test.ts`(신규), `tests/appearance.test.ts`, `tests/settings.test.ts`.
- **Approach:** KTD6–KTD8에 따라 데이터와 저장을 분리한다. 방 변경 시 이전 관의 비동기 상태가 새 관에 적용되지 않게 한다. 전시 소개·작품 목록도 관 데이터로 이동한다. 같은 샘플 작품을 재사용해도 관 소속과 저장 식별자는 구분한다.
- **Patterns:** 기존 normalize/read/write 함수와 저장 실패 반환 방식을 따른다.
- **Test scenarios:**
  1. 두 층에 자리 세 개씩 있고 관 ID·층/자리 조합이 중복되지 않는다.
  2. 101관 저장 후 102관의 외형·이름은 바뀌지 않는다.
  3. 새 관별 저장이 있으면 기존 단일 저장값으로 덮어쓰지 않는다.
  4. 기존 저장이 손상되거나 저장소 접근이 거부되어도 기본값으로 관람할 수 있다.
  5. 관을 바꿔도 방문자 닉네임·캐릭터는 유지된다.
- **Verification:** 저장 호환성과 관 간 분리 테스트가 통과한다.

### U2. 공간별 이동·길찾기·카메라 분리

- **Goal / Requirements:** 같은 이동 시스템으로 로비와 전시관을 안전하게 탐색한다. R3–R6, R12, R14.
- **Dependencies:** U1.
- **Files:** `src/config/museum-layout.ts`, `src/config/lobby-layout.ts`(신규), `src/config/movement.ts`, `src/config/navigation.ts`, `src/config/camera.ts`, `src/config/exhibits.ts`, `src/components/museum/Player.tsx`, `src/components/museum/GalleryCamera.tsx`, `tests/movement.test.ts`, `tests/navigation.test.ts`, `tests/camera.test.ts`.
- **Approach:** KTD4에 따라 공간 정의를 주입한다. 작품이 없는 로비에서는 작품 탐색을 하지 않는다. 이동 목표를 작품·문·엘리베이터로 구분한다. 기존 전시관의 고정 충돌 영역을 보존한다.
- **Patterns:** 기존 A*와 경로 단순화, 화면 기준 키보드 이동, 카메라 전체 보기 계산을 확장한다.
- **Test scenarios:**
  1. 로비의 모든 도착 지점에서 세 문과 엘리베이터 접근 지점까지 경로가 존재한다.
  2. 벽 바깥·장애물 안으로 이동하지 않는다.
  3. 공간 전환 후 이전 레이아웃의 경로를 사용하지 않는다.
  4. 로비·전시관 각각 데스크톱·모바일 화면의 전체 보기에 들어온다.
- **Verification:** 기존 전시관 이동 테스트와 신규 로비 경로 테스트가 함께 통과한다.

### U3. 공용 로비와 전시관 입구

- **Goal / Requirements:** 로비에서 전시관을 식별하고 문 앞까지 걸어간다. R1, R3–R4, R7, R14.
- **Dependencies:** U1, U2.
- **Files:** `src/components/museum/LobbyEnvironment.tsx`(신규), `src/components/museum/GalleryEntrance.tsx`(신규), `src/components/museum/WallLabel.tsx`, `src/components/museum/Player.tsx`, `src/app/globals.css`, `tests/lobby-check.mjs`(신규).
- **Approach:** KTD3의 로비를 구현하고 입구 식별 정보를 HTML 또는 기존 라벨 방식으로 제공한다. 안내판과 문 클릭이 같은 접근 목표로 연결되게 한다. 빈 관은 입장 행동을 제공하지 않는다.
- **Patterns:** 기존 userData 기반 선택과 접근 후 상호작용 안내를 따른다.
- **Test scenarios:**
  1. 각 입구에 올바른 관 번호·관 이름·소유자가 표시되고 작품 이미지가 없다.
  2. 먼 문 선택 시 즉시 입장하지 않고 문 앞까지 걸어간다.
  3. 가까이에서만 입장할 수 있고 빈 관은 진입되지 않는다.
  4. 모바일에서 문·안내판이 캐릭터나 UI에 가려 조작 불가능하지 않다.
- **Verification:** 로비 세 입구의 선택과 접근을 브라우저에서 확인한다.

### U4. 로비와 전시관 왕복 전환

- **Goal / Requirements:** 전시관 관람과 정확한 로비 복귀를 연결한다. R4–R5, R8–R12.
- **Dependencies:** U1–U3.
- **Files:** `src/config/museum-travel.ts`(신규), `src/components/museum/MuseumExperience.tsx`, `src/components/museum/Environment.tsx`, `src/components/museum/Player.tsx`, `src/components/museum/ExhibitionIntroduction.tsx`, `src/components/museum/SettingsDialog.tsx`, `tests/travel.test.ts`(신규), `tests/entrance.test.ts`, `tests/lobby-check.mjs`.
- **Approach:** KTD5의 전환 컨트롤러를 연결한다. 전시관 출구 안쪽에 도착시키고 로비 복귀 위치는 관별로 관리한다. 로비에서는 작품 목록·전시 소개·공간 수정 UI를 표시하지 않는다. 관 내부에서도 데모 소유권에 따라 이름·외형 편집을 제한한다.
- **Patterns:** 기존 enabled/paused 입력 잠금과 대화상자 닫기 후 포커스 복귀를 확장한다.
- **Test scenarios:**
  1. 102관 입장 후 퇴장하면 같은 층 102관 문 앞이다.
  2. 입장 직후 정지해 있어도 퇴장하지 않는다.
  3. E 연타·클릭 중복에도 한 번만 전환한다.
  4. 이동 중 전환되면 이전 경로·작품 안내가 남지 않는다.
  5. 대상 공간 로딩 실패 시 재시도하거나 원래 공간으로 복귀한다.
  6. 편집·작품 상세·설정 화면이 열린 동안 이동되지 않는다.
- **Verification:** F1과 F3을 데스크톱에서 왕복하고 브라우저 오류가 없는지 확인한다.

### U5. 2D 엘리베이터와 층 전환

- **Goal / Requirements:** 엘리베이터를 통해 다른 층의 로비로 이동한다. R2, R6, R12–R14.
- **Dependencies:** U4.
- **Files:** `src/components/museum/ElevatorDialog.tsx`(신규), `src/components/museum/MuseumExperience.tsx`, `src/config/museum-travel.ts`, `src/app/globals.css`, `tests/travel.test.ts`, `tests/elevator-check.mjs`(신규).
- **Approach:** 기존 dialog 패턴으로 층 버튼과 현재 층을 표시한다. 층 목록은 건물 데이터에서 만들며 층 추가 시 버튼 코드를 수정하지 않는다. 문 열림·페이드 중 입력을 잠그고 장면 준비 후 선택 층의 엘리베이터 앞에 배치한다.
- **Test scenarios:**
  1. 1층에서 2층 선택 후 2층 로비에 도착하고 201–203 표시를 확인한다.
  2. 취소·Esc는 같은 층·기존 위치로 복귀한다.
  3. 현재 층 선택·층 버튼 연타로 중복 전환하지 않는다.
  4. Tab과 키보드로 선택·취소하고 닫은 뒤 이동 입력이 정상 동작한다.
  5. 층 데이터가 추가되면 새 버튼과 해당 로비의 전시관 정보가 나타난다.
- **Verification:** F2를 터치와 키보드로 각각 검증한다.

### U6. 통합 검증과 사용 안내 갱신

- **Goal / Requirements:** 새 동선과 기존 관람·꾸미기가 함께 작동한다. R1–R14.
- **Dependencies:** U1–U5.
- **Files:** `tests/browser-check.mjs`, `tests/appearance-check.mjs`, `tests/settings-check.mjs`, `tests/exhibition-check.mjs`, `tests/touch-check.mjs`, `tests/lobby-check.mjs`, `tests/elevator-check.mjs`, `src/components/museum/MuseumExperience.tsx`, `README.md`, `package.json`.
- **Approach:** 기존 브라우저 테스트는 1층 로비에서 101관으로 입장한 뒤 기존 검증을 수행하도록 바꾼다. 새 동선 안내와 로컬 데모 제한을 설명하고 관련 실행 스크립트를 정리한다.
- **Test scenarios:**
  1. 두 층의 모든 배정 관을 방문하고 각 문 앞에 정확하게 복귀한다.
  2. 내 관 변경이 다른 관에 전파되지 않고 새로고침 후 유지된다.
  3. 작품 상세·전시 소개·캐릭터 변경·카메라 조작이 기존처럼 동작한다.
  4. 데스크톱과 모바일에서 층 이동부터 퇴장까지 끊김 없이 완료한다.
  5. 저장 불가·에셋 실패 상태에서도 안내와 복구 동작을 제공한다.
- **Verification:** Verification Contract와 Definition of Done을 충족한다.

---

## Verification Contract

계획 작성 중에는 테스트나 빌드를 실행하지 않는다. 아래는 구현 완료 시 수행할 검증이다.

| 검증 | 대상 | 통과 기준 |
|---|---|---|
| `npm run typecheck` | U1–U6 | 타입 오류 없음 |
| `npm test` | 데이터·저장·길찾기·전환 | 기존 및 신규 단위 테스트 통과 |
| `npm run build` | 앱 통합 | 프로덕션 빌드 성공 |
| `npm run test:browser`, `npm run test:exhibition` | 기존 관람 회귀 | 새 진입 동선에서도 기존 관람 기능 정상 |
| `tests/lobby-check.mjs`, `tests/elevator-check.mjs` | 새 동선 | 두 층 왕복·빈 관·키보드·모바일 검증 통과 |
| 기존 appearance/settings/touch 브라우저 검사 | 저장·설정·터치 | 관별 저장과 방문자 설정 유지 |
| 화면 확인 | 데스크톱 1440×900, 모바일 390×844 | 안내 식별, 입력 가능, 심각한 가림 없음 |

실제 모바일 기기 성능은 에뮬레이션 결과와 구분하여 보고한다. 기존 코드에 성능 기준값이 없으므로 근거 없는 FPS 보장은 하지 않는다. 전환 반복 후 이벤트 중복과 유휴 장면의 렌더링 여부를 확인한다.

---

## Definition of Done

- 두 층의 로비에서 각 세 자리와 올바른 입구 정보를 확인할 수 있다.
- 대표 작품·썸네일은 어느 입구에도 표시되지 않는다.
- 캐릭터로 접근·입장·퇴장·엘리베이터 층 이동이 가능하며 잘못된 층이나 문 앞으로 복귀하지 않는다.
- 빈 전시관, 취소, 중복 입력, 로딩 실패에 대한 동작이 검증된다.
- 기존 관람 기능과 내 관 꾸미기가 유지되고 다른 관에 설정이 섞이지 않는다.
- 기존 브라우저 저장 데이터의 이관과 실패 처리가 검증된다.
- 관련 타입·단위·브라우저 검사와 빌드가 통과한다.
- README에 새 동선, 데모 소유권, 브라우저 저장 제한, 후속 서버 작업을 명시한다.
- 실제 사용자 자동 배정·서버 권한·추가 전시실이 완료된 것처럼 설명하지 않는다.
