# 구경온나

Retro Textures Fantasy로 꾸민 온라인 3D 박물관의 Phase 2 프로토타입입니다. 입구에서 전시실까지 Kenney 캐릭터로 걷고, 로컬 샘플 작품 10점을 감상할 수 있습니다.

## 실행

Node.js 22.18 이상(권장 24), npm을 사용합니다.

```sh
npm ci
npm run dev
```

브라우저에서 http://localhost:3000 을 열고 **산책 시작하기**를 누르세요.

- WASD 또는 방향키: 이동
- 모바일: 화면 화살표를 길게 눌러 이동
- `?`: 조작 안내. 안내창이 열리면 이동 중단
- E 또는 자세히 보기: 가까운 작품의 원본 이미지와 설명 열기
- 작품 바라보기: 해당 작품을 정면으로 보는 시점으로 전환(이동 잠금)
- Esc: 상세/조작 안내 닫기. 작품 바라보기 상태에서는 산책 시점으로 복귀
- 입구로 돌아가기: 시작 위치·방향 복원
- 픽셀 ON/OFF: 장면 렌더링 해상도 변경. 원본 레트로 텍스처는 유지

## 검증

```sh
npm test
npm run typecheck
npm run build
```

개발 서버가 실행된 상태에서 `npm run test:browser`를 실행하면 설치된 Google Chrome으로 데스크톱·모바일 크기의 관람 흐름을 검사합니다. 작품 관람 검증은 `npm run test:exhibition`으로 실행합니다. 스크린샷은 `test-results/`에 저장됩니다.

## 구현 범위

- Next.js App Router, TypeScript, React Three Fiber, Three.js, drei
- 기본 Geometry로 생성한 입구, 직선형 전시실, 좌우 벽, 바닥, 천장
- Retro Textures Fantasy의 원본 색감과 질감, 픽셀 확대 표현
- Kenney `character-a.glb`, `idle` / `walk` 전환
- 캐릭터 반지름을 반영한 경계·입구 충돌, 대각선 속도 정규화
- 고정 추적 카메라, 벽·천장 Raycast 보정
- 현재 위치 안내도, 로딩·오류 안내, 모바일 이동 버튼
- 좌우 10개 슬롯의 가로·세로·정사각형 작품과 원본 비율 액자
- 전면 접근 위치 기준 근접 판정, 가장 가까운 작품 안내
- 원본 지연 로딩, 상세 모달, 입력 잠금, 닫은 뒤 위치·시점·포커스 복원
- 벽 바라보기와 산책 시점 전환, 이미지 누락 시 대체 표시

`src/config/museum-layout.ts`에 공간 규격과 이동 설정을 둡니다. 공간은 초기 프로토타입에 맞춰 8 × 24 × 4.5 단위이며 PRD의 예시 규격과 다릅니다.

## 다음 단계와 제한

현재 작품은 이 프로젝트에서 작성한 SVG 일러스트 10점입니다. Phase 3에서 로그인·박물관 생성·작품 업로드·Supabase 저장·공개 권한을 연결합니다. 동영상 재생과 작품 목록 대체 보기는 아직 구현하지 않았습니다.

카메라는 고정 방향이며 자유 회전하지 않습니다. 충돌 시 즉시 거리를 보정하므로 입구 근처에서 시점 거리가 갑자기 달라질 수 있습니다. 카메라가 너무 가까워지면 캐릭터를 잠시 숨겨 시야를 확보합니다. 모바일은 Chrome의 화면 크기 에뮬레이션으로 검증하며 실제 iOS·Android 기기 성능은 별도 확인이 필요합니다. WebGL 미지원 환경은 안내 메시지를 제공합니다. 작품 목록 대체 보기는 후속 접근성 작업으로 남아 있습니다.

## 에셋

원본 패키지는 `kenny_asset/`에 보관합니다. 실행에 사용하는 파일만 `public/assets/`로 복사했습니다. 캐릭터 GLB는 `Textures/texture-a.png`를 상대 경로로 읽으므로 두 파일을 함께 유지해야 합니다.

- Kenney Blocky Characters 2.0
- Kenney Retro Textures Fantasy 1.0

라이선스 원문은 `public/assets/licenses/`에 있습니다. Pixel UI Pack과 Input Prompts Pixel 원본은 보관 중이며 현재 UI는 CSS와 DOM으로 구현했습니다.

## 샘플 작품 교체

`src/data/artworks.ts`에 작품 제목·설명·원본/프리뷰 경로·실제 이미지 크기·슬롯 ID를 둡니다. `src/config/exhibits.ts`는 슬롯 좌표와 접근 위치를 관리합니다. 프리뷰는 최대 480px 크기로 별도 저장하고, 상세 원본은 모달을 열 때만 요청합니다.

샘플 SVG의 생성 소스는 `scripts/generate-sample-art.mjs`입니다. `npm run artworks:generate`로 재생성할 수 있습니다. 가로형 4점, 세로형 3점, 정사각형 3점이며 외부 이미지나 네트워크 API를 사용하지 않습니다.
