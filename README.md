# 구경온나

브라우저에서 캐릭터로 걸어 다니며 작품을 감상하는 **3D 쿼터뷰 박물관 프로토타입**입니다. 도트 질감의 전시실 전체를 비스듬히 내려다보며, 바닥이나 작품을 클릭해 이동합니다. 열린 입구, 가벽 두 개, 벤치와 전시대에 샘플 SVG 작품 10점을 배치했습니다. 박물관 이름, 닉네임, 캐릭터를 바꿀 수 있으며 설정은 현재 브라우저에 저장됩니다.

잎·솔방울·돌·식물 도감 모형을 담은 낮은 유리 진열장과 숲새·도자기 조각 전시대를 함께 둘러볼 수 있습니다. 입구 옆 소개 스탠드나 화면 아래 전시 제목을 선택하면 전시 설명이 열립니다.

현재 범위는 단일 박물관의 관람 경험(Phase 2)입니다. 계정, 박물관 생성, 작품 업로드, 서버 저장 기능은 구현되어 있지 않습니다.

## 실행

- Node.js 22.18 이상(24 권장), npm
- WebGL을 지원하는 브라우저

```sh
npm ci
npm run dev
```

[http://localhost:3000](http://localhost:3000)에 접속하면 공간을 불러온 뒤 바로 관람할 수 있습니다. 첫 방문 안내는 한 번 닫으면 같은 브라우저에 기록됩니다. 환경 변수나 외부 API 설정은 필요하지 않습니다.

프로덕션 빌드를 로컬에서 확인하려면 `npm run build` 후 `npm run start`를 실행하세요.

## 관람 방법

| 동작 | 조작 |
| --- | --- |
| 이동 | 바닥 클릭·탭으로 자동 이동하거나 WASD·방향키로 직접 이동 |
| 확대·축소 | 마우스 휠, 두 손가락 벌리기·오므리기 또는 `+` / `−` 버튼 |
| 화면 이동 | 확대 후 마우스 드래그 또는 모바일 스와이프 |
| 전체 화면 복원 | **전체 보기**로 전시실 전체를 다시 표시 |
| 작품 선택 | 작품 클릭·탭 또는 상단 **작품 목록**에서 선택하면 작품 앞으로 이동 |
| 작품 상세 | 작품 근처에서 `E` 또는 **자세히 보기** 선택 |
| 전시 소개 | 입구 옆 소개 스탠드 또는 화면 아래 전시 제목 선택 |
| 중단·닫기 | `Esc`로 자동 이동 중단 또는 상세·설정·안내 닫기 |

바닥을 다시 선택하면 이동 목적지가 바뀝니다. 직접 이동하면 자동 이동이 취소됩니다. 카메라는 캐릭터를 따라가거나 작품 정면으로 전환되지 않습니다. 캐릭터를 가리는 가벽은 흐리게 표시하지만 통과할 수는 없습니다.

상단 **설정**에서 박물관 이름(최대 16자), 닉네임(최대 12자), Kenney 캐릭터 20종 중 하나를 선택할 수 있습니다. 설정과 첫 방문 안내 기록은 브라우저의 로컬 저장소를 사용하므로 다른 기기와 동기화되지 않습니다. 저장소 접근이 차단되어도 현재 관람은 계속할 수 있습니다.

## 개발과 검증

Next.js App Router, React, TypeScript, React Three Fiber, Three.js, drei로 구현했습니다. 공간·이동·카메라·전시 위치는 `src/config/`, 작품과 캐릭터 데이터는 `src/data/`, 3D 장면과 UI는 `src/components/museum/`에 있습니다. 현재 작품은 `public/assets/artworks/`의 로컬 SVG를 사용합니다.

```sh
npm test
npm run typecheck
npm run build
```

브라우저 검증은 Google Chrome이 설치되어 있어야 합니다. 한 터미널에서 `npm run dev`를 켜 두고 다른 터미널에서 실행하세요.

```sh
npm run test:browser
npm run test:exhibition
```

`test:browser`는 바닥·작품 클릭, 가벽 우회, 확대·화면 이동·전체 보기, 상세와 모바일 관람을 검사합니다. `test:exhibition`은 원본 지연 로딩·포커스·이미지 실패 복구를 검사합니다. 설정 저장·취소·실패 복구는 `node tests/settings-check.mjs`, 터치 탭·두 손가락 확대·가로 화면은 `node tests/touch-check.mjs`로 확인합니다. 화면 캡처는 `test-results/`에 저장됩니다.

전시 가구와 소개 스탠드 클릭, 소개 창의 입력 잠금·포커스 복원·모바일 배치는 `node tests/objects-check.mjs`로 확인합니다.

## 작품과 에셋

- 작품 제목·설명·이미지 경로·비율·슬롯 ID: `src/data/artworks.ts`
- 외벽·가벽의 전시 슬롯 좌표와 접근 위치: `src/config/exhibits.ts`
- 공간 크기와 렌더링·충돌이 함께 사용하는 가구 배치: `src/config/museum-layout.ts`
- 고정 정투영 카메라의 화면 맞춤·확대·이동 범위: `src/config/camera.ts`
- 샘플 작품 생성 소스: `scripts/generate-sample-art.mjs` (`npm run artworks:generate`로 재생성)
- 실행에 필요한 캐릭터 모델·텍스처·작품: `public/assets/`
- Kenney 에셋 라이선스: `public/assets/characters/License.txt`, `public/assets/licenses/`

작품을 교체할 때는 원본과 프리뷰 파일을 `public/assets/artworks/`에 넣고 `src/data/artworks.ts`의 경로와 실제 이미지 크기를 함께 수정하세요. 원본 이미지는 상세 창을 열 때 불러옵니다. 캐릭터 모델이 참조하는 `public/assets/characters/Textures/colormap.png`도 함께 유지해야 합니다. `kenny_asset/` 같은 원본 에셋 폴더는 Git에 포함되지 않으며 실행에 필요하지 않습니다.

## 현재 제한

작품은 실제 업로드가 아닌 프로젝트 샘플이며 동영상 재생은 없습니다. 작품 목록은 3D 공간의 이동 목적지를 선택하는 기능으로, WebGL 없이 관람하는 대체 화면은 아직 없습니다. 모바일에서는 전체 보기의 작품이 작아지므로 확대하거나 작품 목록을 이용할 수 있습니다. 실제 iOS·Android 기기의 성능은 별도 확인이 필요합니다.

향후 계정·박물관 생성·업로드·공개 권한과 서버 저장을 연결할 계획입니다. [`virtual_museum_prd.md`](virtual_museum_prd.md)와 [`docs/`](docs/)는 이전 3인칭 관람 방식의 기획·구현 기록이며, 현재 조작 방식은 이 README를 기준으로 합니다.
