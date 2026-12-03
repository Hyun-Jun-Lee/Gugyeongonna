---
title: "feat: 박물관 공간 수정 메뉴와 스타일 커스터마이징"
date: 2026-12-02
type: feat
artifact_contract: ce-unified-plan/v1
artifact_readiness: implementation-ready
product_contract_source: ce-plan-bootstrap
execution: code
---

# Museum Space Customization

## Goal Capsule

- **Objective:** 사용자가 박물관을 보면서 자신의 취향에 맞는 분위기로 꾸미고, 다음 방문에도 그 모습을 유지할 수 있다.
- **Means:** 설정 옆 공간 수정 메뉴에서 테마·부분 스타일·조각품을 선택한다(KTD1–KTD3).
- **Authority:** 사용자의 최신 요청, 아래 Product Contract, Planning Contract 순으로 적용한다.
- **Execution profile:** 현재 `dev/iosmetric` 코드에 대한 기능 계획이다. 이번 요청은 계획 작성이며 구현·커밋·푸시는 후속 실행 범위다.
- **Stop conditions:** 아래 Definition of Done 충족. 사용자 계정이나 공유 기능이 필요해지면 범위를 다시 정한다.
- **Tail ownership:** 구현 담당자가 관련 검증과 README 반영까지 완료한다.

## Product Contract

### Summary

상단의 설정 바로 오른쪽에 공간 수정 버튼을 추가한다. 테마를 고른 뒤 벽·바닥·액자·가구·조명과 조각품을 조정하고, 실제 전시실에서 미리 본 후 저장한다.

### Problem Frame

현재 이름과 캐릭터는 선택할 수 있지만 전시실 외형은 고정되어 있어 사용자가 자신의 공간으로 꾸밀 수 없다.

### Requirements

- R1. 상단 메뉴를 작품 목록 → 안내 → 설정 → 공간 수정 순서로 제공한다. 준비 중에는 공간 수정을 비활성화한다.
- R2. 자연사 전시관·화이트 갤러리·클래식 박물관 테마를 제공한다. 최초 기본값은 현재 공간의 외형을 유지하는 자연사 테마다.
- R3. 벽색, 바닥 종류, 액자색, 가구·받침대 색상 세트, 조명 프리셋을 개별 선택할 수 있다. 지정된 선택지로 제공하고 임의 색상 입력과 세부 수치 슬라이더는 포함하지 않는다.
- R4. 고정된 세 받침대 각각에서 새·화병·고리 조각을 선택할 수 있다. 같은 조각을 여러 받침대에 둘 수 있으며, 조각 이름표도 선택과 함께 바뀐다.
- R5. 선택 즉시 미리보기에 반영하되 저장 전에는 영구 저장하지 않는다. 저장하면 적용·보존하고, 취소·닫기·Esc는 마지막 적용 상태로 되돌린다. 배경 클릭은 닫지 않는다.
- R6. 테마 변경은 스타일 항목 전체를 해당 테마 값으로 바꾸고 조각 선택은 유지한다. 개별 스타일이 달라지면 테마에 사용자 지정 상태를 표시한다. 기본값 복원은 스타일과 조각을 모두 최초 상태로 미리보기하며 저장해야 확정된다.
- R7. 저장은 현재 브라우저에 한정한다. 저장 실패 시 편집값을 현재 관람에 적용하고 패널을 유지해 실패 안내와 다시 저장·닫기를 제공한다. 이후 닫기는 적용값을 유지하고, 새로고침 시 마지막으로 저장된 값 또는 기본값으로 돌아간다.
- R8. 편집 중에는 캐릭터 이동·작품 상호작용·기존 화면 조작을 중지한다. 전시실 미리보기는 보이며, 패널은 키보드 조작·포커스 유지·닫은 후 실행 버튼으로의 포커스 복귀를 지원한다.

### Initial Options

| 항목 | 1차 선택지 |
|---|---|
| 테마 | 자연사 전시관 / 화이트 갤러리 / 클래식 박물관 |
| 벽색 | 아이보리 / 세이지 / 차콜 — 외벽·가벽·몰딩은 각각 어울리는 색으로 연결 |
| 바닥 | 밝은 나무 / 짙은 나무 / 석재 — 기존 나무·석재 텍스처 활용 |
| 액자 | 내추럴 우드 / 다크 우드 / 황동 |
| 가구 | 내추럴 / 라이트 / 다크 — 벤치·받침대·진열장·안내대에 재질별 색상 적용 |
| 조명 | 따뜻한 빛 / 중성광 / 차분한 빛 — 작품을 읽을 수 있는 밝기 범위 |
| 조각품 | 받침대 3곳에서 각각 새 / 화병 / 고리 선택 |

기본 자연사 테마는 현재 외벽·가벽의 서로 다른 색까지 보존한다. 표의 이름은 사용자에게 보여줄 옵션명이며 정확한 색·광량은 구현 시 화면을 보고 조정한다.

### Scope Boundaries

이번 구현은 위치와 충돌 영역이 고정된 공간의 외형 편집이다. 가구 추가·삭제·이동·회전, 가벽 이동, 방 크기 변경, 작품 업로드·재배치, 전시 문구 편집, 서버 저장·공유는 포함하지 않는다.

### Deferred to Follow-Up Work

다음 단계는 가벽을 고정하고 가구만 격자에 배치하는 편집 모드다. 이때 동적 충돌 영역과 길찾기 갱신, 입구·작품 접근 경로 검사가 필요하다.

## Planning Contract

### Key Technical Decisions

- KTD1. **외형 편집부터 제공한다.** (session-settled: user-approved — chosen over free furniture placement: 스타일 선택부터 시작하고 배치 편집은 다음 단계로 확장하기로 동의함.) R2–R4를 구현하며 `museum-layout.ts`의 위치·크기와 `navigation.ts`의 정적 격자는 변경하지 않는다.
- KTD2. **공간 설정을 별도 데이터로 저장한다.** 새 `museum-appearance.ts`에 옵션 ID, 테마, 기본값, 검증·정규화와 저장 규칙을 둔다. `gugyeongonna:appearance:v1` 키를 사용하며 기존 캐릭터·이름 설정 키에는 쓰지 않는다. 외부 모델이나 텍스처 경로 대신 허용된 ID만 저장한다.
- KTD3. **저장값·적용값·초안을 구분한다.** `useMuseumAppearance`가 적용 상태와 편집 초안을 관리한다. 열 때 적용값을 복사하고, 렌더링에는 초안 우선으로 전달한다. 정상 저장·취소·저장 실패는 R5–R7에 따른다. 입력마다 localStorage에 쓰지 않는다.
- KTD4. **조각 종류를 받침대 ID에서 분리한다.** 받침대 ID는 안정적인 위치 식별자로 유지하고 `sculptureType`을 별도로 선택한다. 조각은 받침대의 크기에 맞게 표시하고 이름표 문구도 종류에서 가져온다. 표본 진열장 내부 구성은 고정한다.
- KTD5. **화면을 가리지 않는 편집 패널을 사용한다.** 데스크톱은 오른쪽 패널, 모바일 세로는 하단 패널, 낮은 가로 화면은 오른쪽 패널로 배치한다. 미리보기 영역과 패널이 공간을 나누며 입력은 패널에 한정한다. 기존 Canvas를 유지한 채 사용 가능한 크기로 카메라를 맞추고, 열기 전 확대·이동 상태를 보관했다가 닫을 때 복원한다.
- KTD6. **기존 리소스와 클라이언트 패턴을 사용한다.** 추가 라이브러리 없이 구현한다. 재질 변경은 props로 전달하고 공유 텍스처는 직접 변형하지 않는다. 최초 저장값 읽기는 클라이언트 마운트 후 실행하며, 로드가 끝나기 전에는 편집을 열지 않는다.

### High-Level Technical Design

```mermaid
flowchart TD
  Storage[브라우저 저장소] --> Hook[공간 설정 상태]
  Catalog[기본값과 테마 목록] --> Hook
  Panel[공간 수정 패널] -->|선택 변경| Draft[편집 초안]
  Hook -->|열 때 복사| Draft
  Draft --> Scene[전시실 미리보기]
  Panel -->|저장| Hook
  Hook -->|저장 시에만 기록| Storage
  Hook -->|취소 후 적용값| Scene
```

```mermaid
stateDiagram-v2
  Viewing --> Editing: 공간 수정
  Editing --> Editing: 옵션 변경 또는 기본값 복원
  Editing --> Viewing: 취소 또는 닫기 / 적용값 복구
  Editing --> Viewing: 저장 성공 / 적용 및 영구 저장
  Editing --> SessionOnly: 저장 실패 / 현재 관람에 적용
  SessionOnly --> Viewing: 닫기 / 적용값 유지
  SessionOnly --> Viewing: 재저장 성공
  SessionOnly --> Editing: 추가 편집
```

### Assumptions and Evidence

- 브라우저별 개인 공간을 유지한다. 계정·다중 기기 동기화는 이번 요구가 아니다.
- `Environment.tsx`에 벽·바닥·조명 색상, `ArtworkFrame.tsx`에 액자색이 직접 지정되어 있다.
- `MuseumObjects.tsx`는 받침대 ID로 조각을 결정한다. `museum-layout.ts`는 화면과 이동이 공유하는 충돌 영역을 제공한다.
- `navigation.ts`는 모듈 초기화 시 길찾기 격자를 만든다. 외형만 변경하는 범위에서는 재생성할 필요가 없다.
- `SettingsDialog.tsx`, `ExhibitionIntroduction.tsx`의 모달·포커스 패턴과 `museum-settings.ts`의 검증·저장 실패 처리 패턴을 참고한다.
- `GalleryCamera.tsx`는 Canvas 크기 변화를 감지한다. 패널에 맞춘 영역 분할은 이 경로를 활용한다.
- 구현 전 `AGENTS.md`와 설치된 Next.js의 `node_modules/next/dist/docs/01-app/03-api-reference/01-directives/use-client.md`를 따른다.

## Implementation Units

### U1. Appearance Data and Persistence

**Goal:** 테마·개별 옵션·받침대별 조각 선택을 검증하고 브라우저에 저장할 수 있게 한다. **Requirements:** R2–R7. **Dependencies:** 없음.

**Files:** 새 `src/config/museum-appearance.ts`, `src/components/museum/useMuseumAppearance.ts`, `tests/appearance.test.ts`.

**Approach:** KTD2·KTD3·KTD6에 따라 기본값, 정규화, 테마 적용, 초안과 적용값의 경계를 정의한다. 테마 일치 여부는 스타일 값으로 판정해 조각 교체만으로 사용자 지정 표시가 되지 않게 한다.

**Test scenarios:**

1. 저장값 없음·손상된 JSON·알 수 없는 옵션 ID·누락된 받침대 값은 유효한 기본값으로 복구된다.
2. 테마 변경은 스타일 전체를 바꾸면서 조각 선택을 보존한다.
3. 공간 저장 전후 기존 이름·캐릭터 저장값은 동일하다.
4. 저장소 접근·쓰기가 실패해도 초기 진입이 가능하고 실패 결과를 UI에 전달한다.

**Verification:** 정규화·테마 적용·저장 실패에 대한 단위 검증 통과.

### U2. Themeable Scene and Sculpture Selection

**Goal:** 공간 설정을 현재 전시실에 반영한다. **Requirements:** R2–R4·R6. **Dependencies:** U1.

**Files:** `src/components/museum/Environment.tsx`, `MuseumObjects.tsx`, `ArtworkFrame.tsx`, `MuseumExperience.tsx` 및 새 `tests/appearance-check.mjs`.

위 네 컴포넌트는 모두 `src/components/museum/` 아래에 있다.

**Approach:** 벽·몰딩·바닥·가구·조명·액자에 의미별 스타일 값을 전달한다. 기존 바닥의 색상 오버레이도 테마에 포함한다. KTD4에 따라 조각과 이름표를 선택값에서 결정하며, 가벽 투명화에 쓰이는 재질 원본 정보가 스타일 변경 후에도 올바른지 확인한다.

**Test scenarios:**

1. 기본값 적용 시 기존 공간 외형을 유지하며 세 테마가 실제 재질·바닥·광원에 반영된다.
2. 세 받침대 모두 세 조각으로 교체할 수 있고 이름표가 일치한다. 기존 새·화병 받침대에서도 고리 조각이 과도하게 돌출하지 않는다.
3. 반복 스타일 변경 후에도 가벽 가림 처리와 액자 선택 표시가 정상이다.
4. 조각 교체 전후 충돌 영역과 작품 접근 경로가 동일하다.
5. 석재 텍스처 로드 실패 시 전시실 전체를 잃지 않고 단색 대체 바닥과 재시도 안내를 제공한다.

**Verification:** 주요 조합의 데스크톱 화면을 확인하고 기존 이동·작품 관람 회귀 검증 통과.

### U3. Space Editor and Integration

**Goal:** 사용자가 공간을 보며 편집·저장·취소할 수 있게 한다. **Requirements:** R1·R5–R8. **Dependencies:** U1·U2.

**Files:** 새 `src/components/museum/SpaceEditor.tsx`, 기존 `src/components/museum/MuseumExperience.tsx`, `src/app/globals.css`, `tests/appearance-check.mjs`, `tests/settings-check.mjs`, `README.md`. 카메라 여백 보정이 실제로 필요할 때만 `src/components/museum/GalleryCamera.tsx`를 수정한다.

**Approach:** 테마 → 벽과 바닥 → 액자와 가구 → 조명 → 조각품 순서로 패널을 구성한다. KTD5에 따른 영역 분할과 모달 입력 차단을 함께 구현한다. 편집 진입은 진행 중 경로·키 입력과 작품 목록을 정리하며, 근접 작품 카드를 숨긴다. 저장·취소는 고정 하단에, 기본값 복원은 별도 보조 버튼으로 둔다.

**Test scenarios:**

1. 설정 옆 메뉴로 열면 현재 적용값이 선택되어 있고 선택 즉시 전시실이 바뀐다.
2. 저장 후 재진입·새로고침하면 값이 유지된다. 취소·닫기·Esc는 미저장 변경을 되돌린다.
3. 기본값 복원 후 취소하면 이전 모습으로 돌아가고, 저장하면 기본 모습이 유지된다.
4. 쓰기 실패 시 R7의 현재 관람 적용·재시도·닫기·새로고침 동작이 일치한다.
5. 이동 중 열면 캐릭터가 멈추고 편집 중 클릭·WASD·E·휠·핀치가 관람을 조작하지 않는다. 닫으면 새 입력부터 정상 동작한다.
6. Tab 포커스는 패널 안에 머물고 닫으면 공간 수정 버튼으로 돌아간다. 색상 선택지에는 텍스트 이름과 선택 상태가 있다.
7. 데스크톱, 390×844 세로, 667×375 가로에서 전시실과 저장 버튼이 보이고 가로 스크롤이 생기지 않는다. 패널 내용은 스크롤할 수 있다.
8. 편집 진입·종료 후 캐릭터 모델·위치와 기존 카메라 시점이 유지되고 설정·안내·작품 상세가 정상 동작한다.

**Verification:** 신규 브라우저 흐름과 기존 설정 회귀 검증 통과. README에 조작 방법과 브라우저 한정 저장을 기록한다.

## Verification Contract

U1 단위 검증, U2 장면 연동, U3 실제 사용자 흐름 순서로 검증한다. 구현 시 `typecheck`와 `build` 스크립트를 실행한다. 기존 `tests/navigation.test.ts`, `tests/movement.test.ts`, `tests/settings.test.ts`와 `tests/browser-check.mjs`, `tests/objects-check.mjs`, `tests/settings-check.mjs`, `tests/touch-check.mjs` 중 변경 영향을 받는 흐름을 함께 확인한다.

브라우저 검증은 UI의 선택 표시뿐 아니라 실제 화면·재질 반영, 새로고침 복원, 이동 잠금까지 확인한다. 계획 작성 단계에서는 실행하지 않는다.

## Definition of Done

- U1–U3의 요구사항과 검증 시나리오가 충족되고 구현 중 미완성·실험 코드가 남지 않는다.
- 현재 전시실의 기본 외형과 관람 기능을 유지하면서 사용자가 선택·미리보기·저장·취소할 수 있다.
- 세 테마 및 조각 선택을 데스크톱·모바일에서 육안 확인하고 관련 타입 검사·빌드·회귀 검증을 통과한다.
- 저장 한계와 실패 상태가 사용자에게 설명되며 기존 개인 설정을 덮어쓰지 않는다.
- README에 새로운 메뉴와 사용법을 반영한다.
