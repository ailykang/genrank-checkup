# 검진 예약 전화 전에

> **"AI 답 231편 중 2027년 내 검진 대상을 알려준 답은 0편"**

GenRank 공모전 개발 트랙 출품작(마감 2027-01-11). 건강검진을 검색하는 사용자가 병원 예약 전화를 걸기 전, 2027년 국가건강검진 대상 여부와 본인부담(0원·10%·대상 아님)을 10초 안에 가르고, AI 답이 권한 비국가검진(유료) 항목과 병원 전화용 한 줄 질문·캘린더 일정(`.ics`)까지 바로 준비하는 정적/SSR 웹 도구입니다.

## 실행 중 호출하는 GenRank.com API

| 어디서 | 무엇을 | 갱신 |
|---|---|---|
| `src/lib/genrank-api.ts` `fetchGenrankLive()` | `GET https://www.genrank.com/api/v2/questions/results?slugs=<질문 11개>&language=ko` (헤더 `Authorization: Bearer $GENRANK_API_KEY`) | Next 데이터 캐시 `revalidate: 3600`(1시간, 하루 최대 24회) |
| `/` (`src/app/page.tsx`) | 위 호출 결과로 최신 측정 주·다음 재측정일·이번 주 답 집계 렌더링. 배지 `LIVE · GenRank API` / `FALLBACK` | ISR `export const revalidate = 3600` |
| `/questions/[slug]` (`src/app/questions/[slug]/page.tsx`) | 그 질문의 최신 측정 주 모델별 답 렌더링 | ISR `export const revalidate = 3600` |
| `/api/genrank-live` (`src/app/api/genrank-live/route.ts`) | 같은 결과를 JSON으로 제공(키는 담지 않음). `source`(`live`/`fallback`)·`latency_ms`와 응답 헤더 `X-GenRank-Source`·`X-GenRank-Latency-Ms`로 출처를 밝힘 | ISR 3600 |
| `scripts/sync-genrank.ts` + `.github/workflows/weekly-genrank-sync.yml` | 매주 월요일 09:00(KST) 같은 API를 불러 저장본 `data/questions.raw.json` 갱신 → typecheck·test·build → 바뀌면 커밋(→ Vercel 자동 배포) | 주 1회 |

- 키 한도(분당 10회·하루 100회)를 아끼려고 질문 11개를 **한 번의 호출**로 받고, 페이지·API Route가 같은 URL 캐시를 함께 씁니다.
- **폴백**: 키가 없거나, 8초 안에 응답이 없거나, 401·429 등 오류이거나, 결과가 비면 저장본(`data/questions.raw.json`, 마지막으로 받은 API 응답 그대로)을 보여 주고, 화면 배지에 `실시간 조회` / `저장본 기준` / `오류 안내 · 저장본 기준` 중 하나와 이유를 표시합니다. 예외를 화면으로 던지지 않습니다(`tests/genrank-api.test.ts`).
- 키는 서버 환경변수 `GENRANK_API_KEY`(Vercel 환경변수, GitHub Actions Secrets)로만 받습니다. 소스·클라이언트 번들·응답 JSON에 들어가지 않습니다.
- 헤드라인 수치(231편·0편·95편·5편·2편)는 13주치 답을 모은 고정 연구 자료 `data/answers.json`에서 계산합니다. 실시간 호출은 그 위에 **최신 측정 주**를 덧붙입니다.

## 한눈에 보기

- **무엇을 하나요**: 출생연도·성별(과 체크 2개)을 고르면 2027년 국가건강검진을 ① 0원 ② 10% ③ 대상 아님으로 가르고, 병원 전화용 한 줄 질문과 `.ics` 일정을 만듭니다.
- **왜 만들었나요**: GenRank 건강검진 질문 11개의 AI 답 231편 중 2027년 내 검진 대상을 알려준 답은 0편이었습니다. 홈 첫 화면 차트가 이 수치를 막대로 보여 줍니다(건수를 센 방법은 `/methodology`).
- **나와 가족 비교**: `+ 부모님·배우자 함께 비교`로 두 사람의 2027년 결과를 나란히 보고, 출생연도·성별이 담긴 링크(`?a=1987f&b=1961f`)로 공유합니다. 링크에는 체크 2개가 담기지 않습니다.
- **가족 체크리스트**: 별명·출생연도·성별·올해 검진 완료 여부를 이 기기 브라우저(`localStorage`, `src/lib/family-store.ts`)에 저장하고, 다시 오면 목록에서 한 사람 또는 두 사람을 한 번에 불러와 비교합니다. 서버로 보내지 않습니다.
- **결과에서 바로 행동**: 결과 바로 아래 `검진 예약 잊지 않기 (.ics)`(휴대폰·PC 기본 캘린더, 1주 전 알림, 가족별 일정은 UID가 달라 서로 덮어쓰지 않음)와 `공단에 대상 조회 전화 1577-1000`(`tel:` 링크) 버튼이 있습니다. 시도별 검진기관 데이터에는 전화번호가 없어 기관 번호를 지어내지 않고 공단 고객센터로 연결합니다.
- **GenRank 연결**: 대비 차트 각 행·집계 카드·질문 행·발췌 카드·유료 항목 옆에 GenRank.com 원문 링크와 측정 주를 붙였습니다. 최신 측정 주·다음 재측정일·저장본 대비 변경 여부 배지가 홈과 질문 상세에 있습니다.

## 390px 모바일 화면과 반응형 구조

CSS는 Tailwind 없이 `src/app/globals.css` 하나이며 **390px 기본(모바일 우선) → `min-width` 미디어쿼리로 넓히는** 구조입니다.

| 영역 | 390px 기본 | 넓은 화면 |
|---|---|---|
| 입력 폼 `.form-grid` | 한 줄에 한 칸 | `@media (min-width: 680px)` 2열 |
| 결과 3분류 `.buckets-grid` | 세로 쌓기 | `@media (min-width: 780px)` 2열(대상 아님 칸은 전체 폭) |
| 결과 바로 실행 `.quick-actions` | 버튼 전체 폭(누르기 48px 이상) | `@media (min-width: 680px)` 한 줄 |
| 가족 체크리스트 `.family-row` | 이름·결과 위, 버튼 아래 | `@media (min-width: 680px)` 좌우 2열 |
| 첫 화면 대비 `.hero-versus` | `231편 vs 0편` 3칸 그리드(2rem) | 2.6rem |
| 집계 카드 `.metric-grid` | 2열 | `@media (min-width: 680px)` 4열 |

아래는 실서버(`https://genrank-checkup.vercel.app`, 커밋 `cf48196`)를 390×844(@2x)로 다시 찍은 캡처입니다. 4장 모두 가로 넘침이 없습니다(`scrollWidth` 390 = `clientWidth` 390, 촬영자 측정).

| 홈 첫 화면 (231편 대 0편 · 실시간 조회) | 판정 결과 · 가족 체크리스트 |
|---|---|
| ![홈 첫 화면: AI 답 231편 중 0편 대비와 GenRank 실시간 조회 표시](docs/screenshots/mobile-390-home.png) | ![1987년생 판정 결과와 우리 가족 2027년 검진 체크리스트](docs/screenshots/mobile-390-result.png) |
| **나와 가족 비교** | **시도별 검진기관 (인천)** |
| ![나와 가족의 2027년 0원·10% 비교와 비교 링크 복사](docs/screenshots/mobile-390-compare.png) | ![인천광역시 국가건강검진 지정기관 요약](docs/screenshots/mobile-390-region.png) |

## 1. 해결하려는 문제

GenRank에 수집된 건강검진 질문 11개·고유 AI 답 231편(`2026-09-27~2026-12-20`)을 살펴보면, AI 답변은 대부분 유명 병원 이름과 수십만 원대 종합검진 패키지를 안내하지만 정작 사용자의 **2027년 국가건강검진 대상 여부**를 알려준 답은 **0편**이었습니다.

- 국가·공단·일반검진이라는 말이 없는 답: **95편** (단어 검사)
- 출생연도 짝·홀수를 말한 답: **5편**
- 암검진 본인부담 10%를 말한 답: **2편**

그 결과 무료 또는 10% 본인부담으로 받을 수 있는 국가검진 대상자도 병원 전화 전에 무엇이 무료이고 무엇이 추가 자비인지 구분하지 못한 채 유료 패키지로 넘어가기 쉽습니다.

## 2. 사용 흐름

1. **홈 첫 화면(`/`)**: 오프닝 가림막 없이 바로 출생연도·성별·체크 2개(사무직이 아닌 직장가입자 / 간·폐암 고위험군)를 선택합니다.
2. **즉시 3분류 결과**: 누르는 즉시 2027년 기준 **① 돈 안 내는 것(0원)**, **② 10% 내는 것(하위 50%·의료급여 수급권자 0원 안내 포함)**, **③ 2027년에는 대상이 아닌 것(취소선으로 제외)**으로 갈라 보여줍니다.
3. **내 돈 낼 수 있는 것 목록**: AI 답 231편에서 자주 권했지만 국가검진 표에 없는 항목(수면내시경 진정비, 선별 대장내시경, 초음파, 뇌 MRI·MRA, 심장 CT, PET-CT 등)을 `data/answers.json` 단어 검사 개수와 함께 정리합니다.
4. **병원 전화용 한 줄 질문 + `.ics` 일정 저장**: 내 2027년 대상 항목에 맞춘 전화 질문 복사 버튼과, 브라우저에서 직접 생성하는 2027년 `.ics` 일정 저장을 제공합니다.
5. **가족 체크리스트**: 별명을 적고 저장하면 다음 방문 때 목록에서 바로 불러오고, 올해 검진을 마친 사람은 체크해 둡니다.
6. **개인정보 무수집**: DB, 로그인, 분석 도구가 없으며 입력한 출생연도·성별·조건은 서버로 전송하지 않습니다. 가족 목록은 이 기기 브라우저에만 남습니다. 주소(URL)에는 `비교 링크 복사하기`를 누를 때만 두 사람의 출생연도·성별이 담깁니다.

## 3. 페이지 구성 (약 48쪽, 정적/SSR + SEO)

- `/` : 홈 (2027년 판정기 + AI 답 231편 요약)
- `/questions`, `/questions/[slug]` (11쪽) : 질문별 AI 답 단어 검사 요약, 유료 추천 항목, 짧은 발췌, GenRank 원문 링크와 측정 주
- `/ages`, `/ages/[group]` (14쪽) : 20~80대 × 남·녀별 2027년 홀짝 기준과 연령별 추가 항목
- `/regions`, `/regions/[region]` (17쪽) : 전국 17개 시도별 검진기관 수(일반검진 포함), 시군구별 수, 기관명 검색 목록
- `/sources`, `/methodology` (2쪽) : 공식 출처·기준표, 조사 방법과 한계
- `/api/genrank-live` : GenRank 최신 측정 주 결과 JSON
- `/sitemap.xml`, `/robots.txt` + 각 페이지 고유 `title`·`description`·`canonical`·`openGraph`·`twitter`(`src/lib/site-config.ts` `pageMetadata()`, 동적 페이지는 `generateMetadata`)·JSON-LD

## 4. 데이터와 공식 근거

- **일반검진 항목·홀짝**: 질병관리청 국가건강정보포털 (`https://health.kdca.go.kr/healthinfo/biz/health/gnrlzHealthInfo/gnrlzHealthInfo/gnrlzHealthInfoView.do?cntnts_sn=6671`)
- **검진 주기**: 국민건강보험법 시행령 제25조 (`law.go.kr`)
- **암검진 본인부담**: 암검진 실시기준(보건복지부고시 제2025-220호) 제10·11조
- **암검진 나이·주기**: 국가암정보센터 (`cancer.go.kr`)
- **검진기관 목록**: 공공데이터포털 (`https://www.data.go.kr/data/15156506/fileData.do`, 2025-10-31 기준, `data/institutions.csv` CP949 원본)
- **AI 답변 데이터**: GenRank (`https://www.genrank.com`, `data/answers.json`, `data/questions.raw.json`, 측정 주 `2026-09-27~2026-12-20`)

## 5. 한계와 고지

- **2027년 기준 고지**: 2026년 12월에 확인한 현행 기준을 2027년에 적용한 것입니다. 2027년에 기준이 바뀔 수 있으니 국민건강보험공단 대상 조회로 확정하세요. 의료 조언이 아닙니다.
- **이상지질혈증(콜레스테롤)**: 대상 나이를 확정하지 못해 판정 표에 넣지 않았으며 “대상 여부는 공단 조회에서 확인”으로만 안내합니다.
- **단어 검사의 한계**: `data/answers.json`에서 코드로 계산한 질문별·유료 항목별 개수는 텍스트 키워드 일치 여부(단어 검사) 기준이며 문맥 해석을 대체하지 않습니다.
- **검진기관 데이터 범위**: `data/institutions.csv` 원본에 전화번호·주소·토요일 운영 여부가 없으므로 해당 정보는 제공하거나 추정하지 않습니다.

## 6. 실행 방법

```bash
npm install
npm run dev        # http://127.0.0.1:3218
npm run typecheck
npm test
npm run build      # 약 52쪽 정적 생성
```

환경변수
- `GENRANK_API_KEY`(서버 전용): 있으면 GenRank API를 실시간 조회하고, 없으면 저장본 기준으로 동작합니다. 키는 https://www.genrank.com/api-key 에서 발급합니다.
- `NEXT_PUBLIC_SITE_URL`(선택): 사이트맵·canonical 주소.

저장본 수동 갱신: `GENRANK_API_KEY=grk_… npm run sync:genrank`

## 7. GenRank 데이터 사용 방식

- 서버 렌더링(ISR)과 `/api/genrank-live`가 실행 중에 GenRank API를 호출합니다(맨 위 표, 1시간마다 갱신). 키 없음·시간 초과·오류·빈 결과일 때만 `data/questions.raw.json` 저장본으로 폴백하고, 응답의 `source`와 화면 배지(`LIVE · GenRank API` / `FALLBACK`)로 출처를 숨기지 않습니다.
- 헤드라인 집계는 13주치 고정 자료 `data/answers.json`(답 본문·질문 slug·측정 주)에서 계산합니다.
- 화면의 원문 링크는 질문 slug로 만듭니다: `https://www.genrank.com/ko-kr/q/{slug}` (`src/lib/answers-data.ts`).
- 홈·질문 11쪽·푸터에 GenRank 링크가 서버 렌더링 HTML 그대로 들어 있습니다.
- `data/answers.json`의 지난 주 답은 `GET /api/v2/questions/{slug}/results?language=ko&week=YYYY-MM-DD`로 2026-12-23에 모았습니다.

## 8. 안정성

- 검진기관 검색 결과가 비면 안내 문구와 `검색·필터 모두 지우기` 버튼이 나옵니다.
- 화면 오류는 `error.tsx`가 안내와 `다시 시도`·`홈으로` 버튼을 보여 주고, 느린 응답은 `loading.tsx`가 상태 문구로 알립니다.
- 위 동작은 `tests/stability.test.ts`가 소스 기준으로 확인합니다.

## 9. 공유 카드와 정기 점검

- **공유 카드**: `src/app/opengraph-image.tsx`, `src/app/twitter-image.tsx`가 빌드 때 1200×630 이미지를 만들어 전 페이지의 `og:image`·`twitter:image`로 씁니다. 별도 PNG 파일은 두지 않습니다.
- **주간 갱신**: `.github/workflows/weekly-genrank-sync.yml`이 매주 월요일 09:00(KST)에 GenRank API를 실제로 호출해 `data/questions.raw.json`을 갱신·검증(측정 주 형식, 답 1편 이상, 이전 주보다 오래되지 않음)하고 typecheck·test·build 후 바뀐 것이 있으면 커밋합니다. 저장소 Secrets에 `GENRANK_API_KEY`가 있어야 합니다. 13주치 연구 자료 `data/answers.json`은 헤드라인 수치를 고정하려고 자동으로 바꾸지 않습니다.

## 10. 검증 명령어

```bash
npm run typecheck
npm test
npm run build
```
