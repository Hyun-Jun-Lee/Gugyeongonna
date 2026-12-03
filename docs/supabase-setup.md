# Supabase 연결과 데이터베이스 적용

앱은 프로젝트 URL과 공개용 Publishable key를 사용한다. 관리자 키나 데이터베이스 비밀번호를 브라우저 코드에 넣지 않는다.

## 1. 환경변수

프로젝트 루트의 `.env.local`에 다음 값을 둔다. 실제 값은 Git에 커밋하지 않는다.

```dotenv
NEXT_PUBLIC_SUPABASE_URL=https://YOUR_PROJECT.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_YOUR_KEY
```

## 2. 데이터베이스 생성

Supabase 대시보드의 프로젝트 **SQL Editor**에서 `supabase/migrations/202612030001_museum_accounts.sql`의 전체 내용을 실행한다. 하나의 트랜잭션으로 적용되므로 실패하면 원인을 해결한 뒤 전체를 다시 실행한다. 성공한 마이그레이션은 다시 실행하지 않는다. 후속 변경은 새로운 마이그레이션으로 관리한다.

이 작업은 테이블과 권한을 생성한다. 기존 Auth 사용자나 샘플 전시관을 임의로 만들지 않는다. 사용자가 로그인한 뒤 ‘내 전시관 만들기’를 실행할 때 처음 자리를 배정한다. 세 자리가 차면 다음 층에 배정하고, 빈자리가 있으면 먼저 사용한다. 기존 관의 번호는 바뀌지 않는다.

`pgcrypto`는 `extensions` 스키마에 있어야 한다. 다른 스키마에 설치된 프로젝트에서는 마이그레이션이 명시적으로 중단된다. 기존 사용처를 확인하지 않고 확장을 이동하지 않는다.

## 3. 인증 설정

- 이메일 인증을 활성화하고 메일 확인 정책을 유지한다. 사용자는 회원가입 후 받은 확인 메일을 처리한 다음 로그인한다.
- 게스트 방문을 위해 **Authentication** 설정의 **Anonymous Sign-Ins**를 활성화한다. 게스트도 서버에서는 익명 Auth 사용자로 구분된다.
- 실제 서비스 URL과 필요한 로컬 주소를 Auth의 허용 URL 설정에 등록한다. 이메일 확인 후 돌아갈 주소가 의도한 사이트인지 확인한다.
- 공개 운영 전 익명 가입 남용 방지를 위한 Supabase CAPTCHA/속도 제한 설정을 검토한다. 아래 암호 시도 제한은 같은 익명 사용자에 대한 제한이므로 새 익명 계정을 반복 생성하는 공격까지 막지는 않는다.

## 4. 저장·입장 계약

| 데이터 / 함수 | 역할 |
|---|---|
| `public.galleries` | 공개 목록: 관 ID, 소유자 ID·표시명, 관 이름, 층·자리·번호, 게스트 정책 |
| `public.gallery_contents` | 권한 확인 후 읽을 수 있는 전시 제목·소개·꾸미기·작품 데이터 |
| `museum_private.*` | 암호 해시, 게스트 입장 허가, 암호 시도 횟수. API에서 직접 접근 불가 |
| `create_gallery` | 영구 로그인 사용자당 관 하나를 원자적으로 배정. 재시도 시 기존 ID 반환 |
| `update_gallery` | 서버에서 소유권을 검사한 뒤 관 이름·내용 저장. `null` 인자는 현재 저장값 유지 |
| `set_gallery_access` | 소유자의 게스트 정책·암호 변경 |
| `enter_gallery` | 현재 방문자의 입장 허용 여부 또는 거절 이유 반환 |
| `can_access_gallery` | 콘텐츠 RLS에서 사용하는 접근 검사 |

직접 테이블 쓰기 권한은 클라이언트에 주지 않는다. 사용자 요청은 권한을 검사하는 함수로만 저장한다. 서비스 키로 이 경계를 우회하지 않는다.

게스트 정책은 **비로그인 방문자**에게 적용된다. 소유자와 로그인한 일반 사용자는 모든 정책에서 입장 가능하다.

- `all`: 익명 Auth 세션이 있으면 관람 가능.
- `members`: 게스트 입장 불가, 일반 계정 로그인 필요.
- `password`: 게스트가 암호 확인을 통과해야 관람 가능. 암호는 bcrypt 해시로만 저장하며 클라이언트에 내려주지 않는다.

암호는 8자 이상, UTF-8 기준 72바이트 이하이다. 게스트는 관별로 15분 동안 틀린 암호를 다섯 번까지 시도할 수 있다. 성공하면 그 사용자·관에 한정된 1시간 허가를 받는다. 정책 또는 암호 변경은 기존 게스트 허가를 폐기한다. 이미 방문자 브라우저에 전달된 데이터까지 회수할 수는 없으며, 이후 읽기 요청에서 접근을 다시 검사한다.

`enter_gallery`는 `{ "allowed": true }` 또는 `{ "allowed": false, "reason": "..." }`를 반환한다. 실패 이유는 `login_required`, `not_found`, `password_required`, `incorrect_password`, `rate_limited` 중 하나다. 실패 응답은 SQL 예외로 만들지 않아 시도 횟수가 롤백되지 않는다.

## 5. 검증

```sh
node --experimental-strip-types --test --test-isolation=none tests/supabase-db.test.ts
```

이 검사는 PGlite의 실제 PostgreSQL·pgcrypto에서 마이그레이션과 RLS·함수 권한·암호 해싱을 실행한다. Supabase Auth의 사용자 테이블·현재 사용자 ID만 로컬 테스트용으로 구성한다. 운영 프로젝트에 테스트 계정이나 데이터를 쓰지 않는다.

검증 범위는 관 배정, 사용자별 하나의 관, 비소유자 쓰기 차단, 공개 목록과 보호 콘텐츠 분리, 게스트 정책, 암호 시도 제한, 허가 만료·폐기다. PGlite의 단일 연결 검사이므로 실제 서버의 다중 연결 부하나 이메일 전송을 검증했다는 의미는 아니다. 운영 적용 후 별도 브라우저 두 개로 로그인·게스트 입장과 저장 공유를 확인한다.

현재 마이그레이션은 전시관 저장과 입장 정책을 위한 기반이다. 작품 파일 업로드용 Storage 버킷이나 실시간 방문자 위치 채널을 생성하지 않는다. 콘텐츠의 URL은 접근 권한 자체가 아니므로, 향후 비공개 업로드 파일은 공개 버킷에 두지 않고 별도 Storage 접근 정책과 짧은 서명 URL을 사용해야 한다.

앱은 두 공개 환경변수가 있으면 서버 전시관 목록을 사용한다. 연결에 실패해도 로컬 데모로 전환하지 않는다. 환경변수 없이 실행하는 로컬 데모는 기존 브라우저 저장을 유지한다. 환경변수를 변경한 경우 개발 서버를 재시작하고, 프로덕션은 다시 빌드한다.

`node tests/supabase-check.mjs`는 실행 중인 사이트에서 Supabase 응답을 모킹하여 계정·입장·저장 UI를 검증한다. 기본 검사 주소는 `http://localhost:3117`이며 `MUSEUM_BASE_URL`로 바꿀 수 있다. 실제 계정 생성이나 이메일 전송은 하지 않는다. 기존 데모용 브라우저 검사는 Supabase 환경변수 없이 빌드한 앱에서 실행한다.

## 참고

- [Supabase API keys](https://supabase.com/docs/guides/getting-started/api-keys)
- [Anonymous Sign-Ins](https://supabase.com/docs/guides/auth/auth-anonymous)
- [Row Level Security](https://supabase.com/docs/guides/database/postgres/row-level-security)
- [PGlite pgcrypto](https://pglite.dev/extensions/)
