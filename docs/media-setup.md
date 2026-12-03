# 전시 작품 업로드 설정

기존 계정 마이그레이션 `202612030001_museum_accounts.sql`과 `museum-media` 버킷을 준비한 프로젝트에 적용한다. 새 SQL은 이전 계정·전시관을 유지하며 파일 자체를 삭제하지 않는다.

1. Supabase 프로젝트의 SQL Editor에서 `supabase/migrations/202612030002_museum_media.sql` 전체를 한 번 실행한다.
2. Storage의 `museum-media` 버킷이 비공개인지 확인한다. 마이그레이션은 버킷 최대 크기를 50MiB, 허용 형식을 JPEG·PNG·WebP·MP4·WebM으로 설정한다. 프로젝트 전체 Storage 제한이 더 작다면 대시보드에서 함께 조정한다.
3. 소유자 계정으로 전시관에 입장해 작품을 등록한 뒤, 다른 회원·게스트 브라우저에서 각 입장 정책에 따른 관람을 확인한다.

이전 초기 SQL을 다시 실행하지 않는다. 이 마이그레이션도 성공 후 반복 실행하지 않는다. 추가 환경변수나 관리자 키는 필요하지 않다.

## 저장 구조와 권한

파일 경로는 `소유자ID/전시관ID/업로드UUID/original.확장자`와 같은 디렉터리의 `preview.jpg`이다. 파일을 덮어쓰지 않고 교체할 때마다 새 UUID를 사용한다. 원본·미리보기는 비공개 Storage에, 제목·설명·종류·파일 경로는 `gallery_contents.artworks`에 저장한다. 임시 서명 URL은 DB에 저장하지 않는다.

- 이미지 원본은 10MiB, 동영상은 50MiB까지 게시할 수 있다. 업로드 전 앱이 검사하며, 게시 RPC에서도 Storage에 기록된 MIME·크기를 검사한다. 파일 내용에 대한 바이러스 검사나 서버 동영상 변환을 제공하는 것은 아니다.
- 소유자만 자기 전시관 경로에 업로드·등록·교체·삭제할 수 있다.
- 다른 방문자는 현재 게시된 파일만 기존 `can_access_gallery` 권한에 따라 조회·서명할 수 있다. 업로드했지만 아직 게시하지 않은 파일은 소유자만 볼 수 있다.
- 임시 URL은 발급 당시 권한을 검사한다. 입장 정책 변경 후에도 이미 발급된 URL은 만료 시점까지 사용될 수 있으므로 앱은 짧은 만료 시간을 사용한다. 이미 내려받은 파일을 회수할 수는 없다.
- 게시 중인 파일은 Storage에서 직접 삭제할 수 없다. 먼저 `save_gallery_artwork`로 작품을 교체·제거한 뒤 반환된 `removedPaths`를 Storage API의 `remove`로 정리한다. 실패한 정리는 전시 상태에 영향을 주지 않지만 미사용 파일이 남을 수 있다. 브라우저 종료·네트워크 실패로 남은 미게시 업로드는 향후 관리용 정리 작업의 대상이다.

Storage 메타데이터 행을 SQL로 삭제하지 않는다. 실제 파일 삭제는 Storage API를 사용해야 한다. 기존의 광범위한 Storage 정책이 있더라도 이 버킷의 제한을 우회하지 못하도록 restrictive 정책을 함께 적용한다. 다른 버킷 정책은 그대로 유지한다.

## RPC 계약

`save_gallery_artwork(p_gallery_id, p_slot_id, p_artwork)`는 해당 자리 하나만 원자적으로 수정한다. `p_artwork = null`이면 해당 자리에서 제거한다. 결과는 `{ artworks: 최신 전체 작품 배열, removedPaths: 정리 가능한 이전 파일 경로 배열 }`이다.

업로드 작품에는 기존 작품 필드에 `kind: image | video`, `storagePath`, `previewPath`를 더한다. 저장할 `originalSrc`, `previewSrc` 값은 `/assets/artworks/media-placeholder.svg`이며 실제 관람 URL은 클라이언트가 권한 확인 후 발급한다. 기존 전체 저장 RPC에도 같은 검증 트리거가 적용되어 다른 전시관의 파일 경로나 아직 업로드하지 않은 파일을 끼워 넣을 수 없다.

## 검증

```sh
node --experimental-strip-types --test --test-isolation=none tests/media-db.test.ts
```

PGlite의 실제 PostgreSQL에서 RLS·RPC·트리거를 실행한다. Auth 세션과 Storage 메타데이터 테이블은 테스트용으로 구성하므로 실제 Storage 서버의 전송·서명 URL 발급까지 검증하는 테스트는 아니다. `tests/media-client.test.ts`는 파일 제한·임시 URL 처리·저장 실패와 정리 순서를 검사한다. `node tests/media-check.mjs`는 기본 `http://localhost:3117`에서 업로드·영상 재생·모바일 UI를 확인하며 Supabase 응답을 모킹한다. 검사 주소는 `MUSEUM_BASE_URL`로 변경할 수 있다.

임시 URL 유효기간은 5분이며 전시관을 보는 동안 4분마다 갱신한다. 원본 상세를 열 때도 새 URL을 발급한다. 장시간 재생 중 링크가 만료되거나 파일 전송에 실패하면 상세의 **다시 불러오기**로 재시도할 수 있다. 업로드는 일반 Storage SDK 전송을 사용하며, 중단된 파일을 이어 올리는 기능은 제공하지 않는다. 지원 확장자라도 브라우저가 해석하지 못하는 동영상 코덱은 업로드 전에 오류로 안내한다.

참고: [Storage 접근 제어](https://supabase.com/docs/guides/storage/security/access-control), [Storage 스키마](https://supabase.com/docs/guides/storage/schema/design), [업로드 제한](https://supabase.com/docs/guides/storage/uploads/file-limits).
