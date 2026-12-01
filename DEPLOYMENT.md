# 현재 배포 대상

2026-12-01 사용자 지시에 따라 배포 화면은 **원장별 진료일정 전용 프로젝트**로 전환합니다.

- 공개 주소: https://jeileye.2025work11a.workers.dev/
- 유지하는 공용 관리자: https://jeileye.2025work11a.workers.dev/admin.html
- 수정할 활성 소스: `projects/doctor-schedule/`
- 배포 파일: `public/` (`node scripts/prepare-deploy.cjs`로 생성).
- Cloudflare Workers 설정: `wrangler.jsonc`, `assets.directory = ./public`.
- 기존 전체 홈페이지 보관본: `archive/whole-site-2026-12-01/`.
- 보관본 무결성 기록: `archive/whole-site-2026-12-01/PRESERVATION.json` (248개 파일 SHA-256).

**전체 홈페이지는 사용자의 별도 재작업 지시 전까지 보관만 합니다.** 루트에 남아 있는 예전 홈페이지 파일과 Android·안약 기능은 현재 배포 대상이 아닙니다. 기존 `scripts/build.cjs`는 전체 앱용이므로 실행해 배포하지 마세요. 기존 전체 앱 작업은 보관 폴더에서 별도 작업 폴더로 복사한 후 지시에 따라 재개합니다. 보관 폴더에는 `.git`, 빌드 도구, 무시된 debug APK, 환자 기기 저장소는 포함하지 않습니다. Git 이력과 로컬 `.tmp` 도구는 기존 위치에 남습니다.

기존 관리자 소스(`admin.html`, `admin.css`, `admin-schedule.css`, `scripts/admin*.js`)는 공용 관리자 원본으로 유지하며, 빌드 시 공개 폴더로 복사합니다. 같은 Supabase 프로젝트를 계속 사용합니다. DB 이전·삭제·관리자 계정 변경은 하지 않습니다. 일정 전용 프로젝트는 조회만 하므로 기존 병원 안내 앱 보관본도 나중에 다시 연결하면 동일한 관리자 데이터에 접근합니다.

```powershell
npm run build
npm test
npm run check
```

GitHub main에 푸시하면 기존 Cloudflare Git 연결로 배포합니다. 빌드 명령이 필요한 경우 `npm run build`, 배포 명령은 `npx wrangler deploy`이며, 원래 전체 홈페이지 폴더를 assets로 지정하지 않습니다. `public`도 저장소에 포함하므로 빌드 명령이 없는 구성에서도 사용 가능합니다. 사용자 배포 지시가 있을 때만 푸시합니다.

기존 PWA 일정·체크 기록의 localStorage는 삭제하지 않습니다. 진료일정 전용 앱은 그 자료를 읽지 않습니다. 캐시 갱신은 `/recover.html`에서 진행할 수 있습니다. 네이티브 APK는 이번 웹 배포로 바뀌지 않습니다.
