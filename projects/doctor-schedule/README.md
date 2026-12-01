# 연세제일안과 원장별 진료 일정

2026-12-01에 기존 병원 안내 앱에서 원장별 진료 일정만 분리한 독립 정적 웹/PWA 프로젝트입니다. 이 폴더 전체를 다른 위치나 새 GitHub 저장소로 복사해도 실행할 수 있으며, 상위 프로젝트 파일을 실행 중 참조하지 않습니다.

## 기존 앱과 함께 사용하는 관리자

- 관리자: https://jeileye.2025work11a.workers.dev/admin.html
- 기존 관리자 로그인과 권한을 그대로 사용합니다. 이 프로젝트에는 별도 관리자·회원·DB 생성 기능이 없습니다.
- 두 프로젝트는 `issyhftzmzpudoeidoum`의 같은 테이블을 조회합니다. 관리자가 한 번 저장하면 각각 다시 조회할 때 같은 일정이 반영됩니다.
- 공유 테이블: `doctors`, `doctor_weekly_schedules`, `doctor_date_schedules`, `doctor_closures`, `clinic_hours`.
- 공개 연결 설정: `scripts/supabase-config.js`. 이는 공개용 키이며 쓰기 권한은 DB 정책과 기존 관리자 인증이 통제합니다. 비밀키·service_role을 넣지 않습니다.
- 관리자 링크를 바꿀 때는 `config.js`의 `sharedAdminUrl`을 수정합니다. **두 프로젝트의 DB 연결을 서로 다른 프로젝트로 바꾸지 마세요.**
- 신규 프로젝트는 처음 열 때, 화면 복귀·온라인 복구 때, 그리고 화면이 열려 있는 동안 60초마다 새로 조회합니다. 즉시 확인은 ‘최신 일정 새로고침’을 누릅니다. 기존 앱에도 일정 화면의 60초 갱신을 추가했습니다. 각 프로젝트를 배포해야 해당 변경이 공개 화면에 적용됩니다.
- 실시간 DB 이벤트 구독 방식은 아닙니다. 저장 즉시 모든 기기가 동시에 바뀌는 것은 아니며 정상 연결 시 다음 조회(최대 약 1분)에 반영됩니다.

## 포함된 화면

월 이동 달력, 전체·휴진·원장 필터, 날짜별 진료·휴진 카드, 격주 토요일 규칙, 공휴일·대체공휴일, 병원 진료시간입니다. 기존 Pretendard와 모바일 디자인을 유지합니다. 수술 일정·안약·알람·병원 안내 등의 기능이나 환자 기록은 포함하지 않습니다.

DB 응답은 캐시하지 않습니다. 오프라인이거나 조회 실패 시 이전 일정을 최신 정보처럼 표시하지 않고 오류·재시도를 제공합니다. PWA는 앱 화면과 폰트만 캐시하며, 캐시 이름과 설치 ID는 기존 앱과 구분합니다. 기존 앱의 저장 데이터에 접근하거나 삭제하지 않습니다.

## 실행

### 당겨서 새로고침과 눈 건강 배너

페이지 맨 위에서 아래로 충분히 당긴 뒤 놓으면 현재 월·원장 선택을 유지한 채 DB 일정을 다시 조회합니다. 당기는 중에는 ‘놓으면 새로고침됩니다’, 조회 중에는 진행 표시를 제공합니다. 바텀 시트 내부의 스와이프·페이지 중간·가로 스와이프·취소된 제스처는 새로고침하지 않습니다. 화면을 다시 여는 자동 조회는 문구를 바꾸지 않으며, 사용자가 당기거나 새로고침 버튼을 누르면 상식 문구도 변경합니다.

배너는 첫 접속과 수동 새로고침 시 무작위 문구를 고르고 바로 전 문구는 제외합니다. 문구 6종과 출처는 `scripts/eye-tips.js`에 있으며 배너의 ‘정보 출처’에서 원문을 볼 수 있습니다. 2026-12-01에 [NEI 눈 건강 안내](https://www.nei.nih.gov/eye-health-information/healthy-vision/how-eyes-work/keep-your-eyes-healthy)와 [CDC 콘택트렌즈 관리 안내](https://www.cdc.gov/contact-lenses/prevention/index.html)를 확인해 일반적인 눈 건강 정보로 작성했습니다. 환자별 처방·수술 안내를 대체하는 문구는 넣지 않습니다.

```powershell
cd C:\Users\2025w\OneDrive\Desktop\eyeclinic-app\projects\doctor-schedule
npm start
```

브라우저: `http://localhost:4173`. 기존 앱 서버와 함께 실행할 때는 먼저 `$env:PORT=4174`로 다른 포트를 지정하세요. Node가 PATH에 없다면 설치된 Node 실행 파일로 `scripts/serve.cjs`를 실행해도 됩니다. 패키지 설치나 번들 빌드는 필요하지 않습니다.

```powershell
npm test
```

검증은 모의 DB를 사용합니다. 실제 관리자 저장이나 운영 데이터 변경은 하지 않습니다.

## 새 프로젝트로 이어가기

이 폴더를 VS Code/Codex에서 새 작업 폴더로 여세요. 2026-12-01 사용자 지시에 따라 기존 공개 주소 `https://jeileye.2025work11a.workers.dev/`의 배포 대상을 이 프로젝트로 전환합니다. 루트의 `scripts/prepare-deploy.cjs`가 이 소스와 공용 관리자를 합쳐 `public/`을 만듭니다. Cloudflare는 그 폴더만 배포합니다. 관리자 URL은 기존 주소를 유지합니다. 이후에도 배포는 사용자 지시가 있을 때만 진행합니다.

정적 파일 변경 후 배포할 때 `sw.js`의 `jeileye-doctor-schedule-v2` 버전도 갱신하세요. 기존 앱의 `jeileye-app-*` 캐시는 삭제하지 않습니다.

## 주요 파일

| 파일 | 역할 |
| --- | --- |
| `index.html`, `app.js` | 일정 전용 진입점·탐색·갱신 |
| `scripts/schedule-view.js` | 기존 앱에서 분리한 달력·상세·진료시간 렌더러 |
| `scripts/schedule-model.js` | 기존과 동일한 진료·휴진 우선순위 |
| `scripts/schedule-source.js` | 기존과 동일한 공개 DB 조회·페이지 분할 |
| `config.js` | 공용 관리자 주소·갱신 주기 |
| `styles.css`, `schedule.css`, `typography.css` | 기본·달력·글씨 스타일 |
| `manifest.webmanifest`, `sw.js` | 독립 설치·화면 캐시 |

디자인 소스는 분리 시점의 복사본입니다. 앞으로 화면 코드를 바꾸면 상대 프로젝트의 화면까지 자동 수정되지는 않습니다. **공유되는 것은 관리자 DB의 일정 데이터**입니다. 법정 공휴일 데이터는 `scripts/holidays.js`에 포함된 지원 연도 범위를 유지·점검해야 합니다.
