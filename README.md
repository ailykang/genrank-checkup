# 검진 예약 전화 전에 — AI 답변 검산

GenRank 실제 측정 답변에 소개된 검사명을 **내 공단 검진과 대조해 병원에 확인할 질문으로 바꾸는** 서비스입니다. 증상 진단, 병원 예약 대행, 실제 견적 자동 산정은 하지 않습니다.

**후처리 검증 (신규):** 동일 가격 좋은 종합검진 질문(2026-12-20) 6편에서 영수증·진료비 세부내역 발급, 결과지 수령방식, 보험청구의 정의된 어휘가 각각 0/6편 검출되었습니다. 보관 전체 231편에서도 각각 0/231, 6/231, 4/231편입니다. 이 빈도를 병원별 실제 서비스 제공 또는 답변의 전체 의미로 해석하지 않습니다. 공식 실손24 API 15140821 실제 64페이지(1,000행씩) 조회 결과 totalCount 63,007, 반환 63,007행, 고유 식별자 63,003개를 확인했습니다. 이름 후보 8곳 중 6곳을 공단 현행 주소로 조회한 뒤 이름·시구·도로명·건물번호 일치 및 openYn=Y 기록 4곳을 확인했습니다. 강남베드로병원은 공단 2649 / 실손24 2633 주소 불일치, 비에비스나무병원은 후보 미검출이라 2곳 모두 미확인입니다. openYn의 정확한 업무 의미는 공식 응답 값으로만 표시하며 실제 전자청구 가능성, 검진 보험금 지급, 편의는 보장하지 않습니다.

**실제 차이 예시 (저장본 2026-12-20):** 동일한 [가격 좋은 종합검진 질문 원문](https://www.genrank.com/ko-kr/q/health-screening-centers-offer-comprehensive-checkups-good-prices-ko)에서 Gemini 3.5 Flash-Lite는 사전 정의한 검사명 6개, GPT-6 Luna는 3개를 언급했습니다. Gemini 답에만 기본 혈액검사·대장내시경·뇌 MRI가 등장합니다. 차이에서 확인 질문을 얻고 공단 가능성, 추가 비용, 서류·결과·보험 청구 편의까지 직접 확인합니다. 추천 여부·의학적 필요·실제 비용의 차이는 아닙니다.

첫 화면에서 **전화할 질문 만들기** → 내 검진/가족 검진 선택 → 출생연도·성별 입력 → **예약 전 확인 질문 만들기** → 실제 답변 간 차이 + 다음 확인할 항목 → 전화 질문 복사 → 확인 상태 표시 → 기기에만 저장 및 재방문. 새 관측 주에는 기존 항목과 달라진 검사명을 확인하고 다시 질문할 수 있습니다.

**출처: GenRank.com**. 보관된 전체 본문 231편(11질문, 5주, 2026-09-27~12-20)은 별도 AI 검토 기록이며, 새로운 홈 답변의 67편 저장본/실시간 표본과 합산하지 않습니다. 231편 문맥 검토: 미충족 230·불명확 1·확인된 충족 0. 인간 독립 검토는 아닙니다. 최신 주·저장본 범위·개별 원문을 화면에서 구분합니다.


## 실행 재현 3단계

```bash
# 1단계: 저장소 복제 및 패키지 설치
git clone https://github.com/ailykang/genrank-checkup.git && cd genrank-checkup
npm install

# 2단계: 자동 검증 (테스트 · 타입체크 · 프로덕션 빌드)
npm test           # 단어 검사·판정 경계값·API 폴백·항목별 대조·공식 HIRA 지역 통계
npm run typecheck  # TypeScript 정적 검사
npm run build      # 98개 빌드 경로 및 OG 이미지 생성 검증

# 3단계: 로컬 실행 (환경변수 없이도 저장본으로 폴백 동작)
echo "GENRANK_API_KEY=grk_..." > .env.local   # 선택: https://www.genrank.com/api-key 발급 (미설정 시 FALLBACK)
# 선택: 별도 승인된 HIRA 환경 파일로 python scripts/sync-hira-regional.py PATH_TO_ENV_FILE
npm run dev        # http://127.0.0.1:3218
```

## 사용한 GenRank.com API

| 경로 | 쓰는 곳 | 갱신 |
|---|---|---|
| `GET /api/v2/questions/results?slugs=<질문 11개>&language=ko` (`Authorization: Bearer $GENRANK_API_KEY`) | `src/lib/genrank-api.ts` `fetchGenrankLive()` → 홈 판정 카드의 GenRank 실측 대조, 최신 측정 주, `/questions/[slug]`, `/api/genrank-live` | ISR 1시간. 키 없음·8초 초과·오류·빈 결과면 저장본 `data/questions.raw.json`으로 폴백하고 배지 `LIVE · GenRank API` / `저장본 · 실시간 미연결/오류/응답 없음`으로 원인을 구분 표시 (기계 상태 fallback 유지) |
| `GET /api/v2/questions/{slug}/results?language=ko&week=YYYY-MM-DD` | `scripts/sync-genrank.ts`, 지난 13주 답 수집 → `data/answers.json` | 매주 월요일 09:00(KST) GitHub Actions |

키는 서버 환경변수로만 받으며 소스·클라이언트 번들·응답 JSON에 들어가지 않습니다.

[이전 제작 단계의 로컬 첫 화면 (역사적 증거)](docs/screenshots/design-first-390.png) · 최신 운영 캡처는 아래에서 확인하세요.

## 실제 서비스 시연 · 2026-12-30 운영 검증

**[실제 운영 시연 영상 (YouTube)](https://youtu.be/NytPuCZKx0w)** · 사용자 제공 시연 링크

**[공개 서비스 바로 가기](https://genrank-checkup.vercel.app/)** · [GenRank API 실제 응답](https://genrank-checkup.vercel.app/api/genrank-live) · [실제 API 확인 기록](docs/live-resubmit-api-proof-20261230.json) · [브라우저 검수 결과](docs/live-resubmit-browser-report-20261230.json)

AI 답변을 읽고 끝나는 것이 아니라, **검진 대상과 비용의 근거 확인 → 병원에 물어볼 질문 → 예약 날짜 등록과 준비 일정**으로 이어지도록 전 화면을 개선했습니다. 모바일 실제 이용을 기준으로 검진 대상 선택, 입력·수정, 버튼 아이콘과 타이포그래피 계층을 일관되게 구성했습니다.

### 모바일 실제 서비스 캡처 (390×844)

| 첫 화면 · 검진 질문 시작 | 내 검진 대상과 확인 질문 |
| --- | --- |
| ![공개 운영 첫 화면](docs/screenshots/live-20261230-resubmit/390-01-home.png) | ![공개 운영 전화 질문 결과](docs/screenshots/live-20261230-resubmit/390-03-phone-questions.png) |
| 검사명·GenRank 원문 대조 | 검진일 등록 · 다음 행동 |
| ![GenRank 답변 근거](docs/screenshots/live-20261230-resubmit/390-04-ai-evidence.png) | ![검진 일정 등록 상태](docs/screenshots/live-20261230-resubmit/390-06-reminder-registered.png) |
| D-5·D-3·D-1 단계별 준비 | 실제 231편 역사적 검토 근거 |
| ![단계별 준비 일정](docs/screenshots/live-20261230-resubmit/390-07-reminder-stages.png) | ![검토 범위 및 표본](docs/screenshots/live-20261230-resubmit/390-08-data-evidence.png) |

**서브페이지 실제 운영 캡처:** [질문별 분석](docs/screenshots/live-20261230-resubmit/390-09-questions.png) · [인천 검진기관](docs/screenshots/live-20261230-resubmit/390-10-incheon.png) · [연령별 검진](docs/screenshots/live-20261230-resubmit/390-11-ages.png)
**데스크톱 1440px:** [첫 화면](docs/screenshots/live-20261230-resubmit/1440-01-home.png) · [질문 결과](docs/screenshots/live-20261230-resubmit/1440-03-phone-questions.png) · [준비 일정](docs/screenshots/live-20261230-resubmit/1440-07-reminder-stages.png)

- 2026-12-30 공개 API HTTP 200, source=live, 최신 관측 주 2026-12-27, 실제 응답 67편 (여러 관측 주가 포함되며 전체 231편 역사적 자료와 별개).
- 실제 공개 사이트 390×844와 1440×900에서 홈·핵심 입력/복사·검진 리마인드·질문/연령/기관 페이지 확인, 수평 넘침 0px, 브라우저 오류 0건. 달력 파일 5개 이벤트·알람 포함 확인. 캡처와 시연은 합성 정보(1977년생 여성, 예시 예약일)만 사용.
- 캡처는 실제 공개 UI를 조작한 결과이며 목업이 아닙니다. 구체적 검진 대상은 공단에서 확정하고, 비용·일정은 병원 또는 캘린더에서 직접 확인합니다. 직접 문자/DM/푸시 발송 또는 실제 의료기관 예약 대행은 하지 않습니다.
## 2026-12-30 전 페이지 접근성 및 시각 개선

- 내 검진과 가족 검진 선택, 빈 기본 입력, 아이콘과 문자 라벨, 결과와 수정 화면 분리.
- 홈 하단 비용 정보, 실제 231편 역사적 데이터의 그래프, 주요 메뉴, 푸터를 같은 체계로 구성.
- 8개 서브 템플릿(질문/질문 상세, 연령/연령 상세, 기관/기관 상세, 출처, 조사 방법)에 동일 폰트·여백·버튼·탐색 구조를 적용. 질문 검색은 실제 보관된 답변에 등장한 검사명에서 추출하고, 기관 검색은 기존 원본 자료를 사용합니다.
- 로컬 320/390/1440px 8개 유형 및 홈에서 실제 페이지 응답, 수평 넘침 0, 질문/기관 검색, 전화 질문 복사를 확인했습니다. 현재 공개 운영의 실제 API는 위 2026-12-30 검증 기록에서 확인할 수 있습니다.

![8개 서브페이지의 실제 390px 로컬 검수 화면](docs/screenshots/site-after-montage.png)

![홈 하단 근거 그래프](docs/screenshots/site-after-home-evidence.png)

![홈 하단 탐색 메뉴](docs/screenshots/site-after-home-explore.png)

## 이전 제작 단계의 로컬 검수 화면 (역사적 증거)

| 예약 전에 확인하기 · 390×844 | 확인 질문 결과 · 390×844 |
|---|---|
| ![실제 첫 화면과 GenRank 출처](docs/screenshots/design-first-390.png) | ![실제 검사명 차이와 다음 전화 질문](docs/screenshots/design-result-390.png) |

- 첫 화면의 GenRank 측정 질문·모델·주차를 그대로 표시하며, 답변별 원문 확인 가능.
- 전화 확인 상태와 후처리 확인 표시를 사용자가 직접 선택하고 기기에만 저장/삭제합니다. 직접 입력한 견적 금액은 저장하지 않습니다. 보험 청구 가능 여부·병원 후처리 편의는 미확인입니다.
- 로컬 검증: 80/80 회귀 테스트, TypeScript 통과, 98/98 빌드. Chrome 360×800·390×844·1440×900, CTA 50~54px·첫 입력 및 결과 복사 모두 첫 화면 내·가로 넘침 0px·JS 오류 0·질문 클립보드 및 전화·후처리 저장/복원/삭제 통과; 질문 상세 11개 모두 원문·관측 근거 확인 ([실측 기록](docs/design-browser-report.json)).
- [후처리 근거 목록 실제 화면](docs/screenshots/design-evidence-390.png)에서 숫자 카드 대신 읽기 쉬운 목록으로 표현하고, [PC 입력 화면](docs/screenshots/design-first-1440.png)에서는 넓은 분할 구조를 사용합니다.
- [후처리 비교 실제 화면](docs/screenshots/aftercare-compare-390.png)에는 공단 기관명·주소 검증 후보 6곳 및 실손24 공식 데이터 조회 당시 기록를 표시합니다. 미확인=미참여 아님. 자료는 서버 운영자가 승인된 데이터포털 서비스키를 사용하여 공식 페이지 호출을 갱신하고, 대조 대상 행만 저장하도록 설계했습니다. 방문자가 외부 API를 호출하지 않으며 서비스키는 브라우저·저장소에 포함되지 않습니다.
- [운영 사이트](https://genrank-checkup.vercel.app)와 [GenRank API 상태](https://genrank-checkup.vercel.app/api/genrank-live)를 분리해 확인합니다. 로컬에 키가 없을 때는 저장본으로 폴백하며, 실제 운영 조회 상태는 화면 및 API의 LIVE/저장본 라벨로 표시합니다.

**검증 상태:** 231편 자동 시간 표현 스크리닝 및 6개 AI 검토자의 전수 본문 검토. 미충족 230편, 불명확 1편, 확인된 충족 0편. 불명확 1편(기록 #30)의 향후 대장암 검진 연령 변경 권고는 시행 연도 미상으로 유지. 실제 관측 주별 표본 수는 2026-09-27 3편, 10-25 80편, 11-29 64편, 12-13 36편, 12-20 48편입니다. 판정은 독립 인간 검수가 아니며 절대적인 0을 단정하지 않습니다. 검토 기록에는 해시·질문·측정주·검토자·판정 사유만 보존합니다. 로컬 빌드는 키 없는 FALLBACK 저장본, 공식 API 연결은 런타임 환경 설정에 따라 별도 표시합니다.

## 한눈에 보기

- **판정**: 출생연도·성별(과 체크 2개)로 2027년 국가건강검진을 ① 0원 ② 10% ③ 대상 아님으로 가르고, 병원 전화용 한 줄 질문과 `.ics` 일정을 만듭니다.
- **공식 심평원 지역 통계 검증 완료**: 2026-12-28 시도별 API `getNonPaymentItemSidoCdList` (`stdDate=20261228`) HTTP 200/resultCode 00, 714건 전체 응답 중 검사 코드 10종 매칭. 전국·인천 중간값(최저~최고) 통계 비교. 개별 예상 비용·합계는 표시하지 않으며, 미확인/종류 불일치는 병원 문의로 유지합니다. 공식 검증 스냅샷 `data/hira-regional-verified.json` 및 재현 스크립트 `scripts/sync-hira-regional.py`. 종별·타 지역 통계는 미확인.
- **고시 × GenRank 결합**: 판정 카드(일반검진·위·대장·유방·자궁경부·간·폐)마다 그 검사를 다룬 GenRank 질문(예: 위·대장 → "수면 내시경 잘하는 센터", 유방·자궁경부 → "여성 건강검진", 60세 이상은 "부모님 모시고 가기 좋은 센터" 추가)의 **최신 측정 주 답**에서 ‘그 검사를 권한 답 / 국가검진·10%를 말한 답 / 누락 / 센터 TOP 3’를 세어 같은 카드 안에 보여 줍니다(`src/lib/item-evidence.ts`, 단어 검사). 센터 이름·원문 질문 링크·측정 주가 함께 나옵니다.
- **왜 만들었나요**: GenRank 건강검진 질문 11개의 AI 답 231편 전수 본문 AI 검토에서 기준 미충족 230편, 불명확 1편, 확인된 충족 0편입니다(검토 기준 및 한계 `/methodology`).
- **나와 가족 비교**: `+ 부모님·배우자 함께 비교`로 두 사람의 2027년 결과를 나란히 보고, 출생연도·성별이 담긴 링크(`?a=1987f&b=1961f`)로 공유합니다. 링크에는 체크 2개가 담기지 않습니다.
- **가족 체크리스트**: 별명·출생연도·성별·올해 검진 완료 여부를 이 기기 브라우저(`localStorage`, `src/lib/family-store.ts`)에 저장하고 서버로 보내지 않습니다.
- **결과에서 바로 행동**: `검진 예약 잊지 않기 (.ics)`(1주 전 알림, 가족별 UID 분리)와 `공단에 대상 조회 전화 1577-1000`(`tel:`). 검진기관 데이터에 전화번호가 없어 기관 번호를 지어내지 않고 공단으로 연결합니다.
- **GenRank 연결**: 모든 출처 링크는 홈이 아니라 해당 질문의 원문(`https://www.genrank.com/ko-kr/q/{slug}`)이고 측정 주를 함께 적습니다.

## 반응형 구조 (390px 기본 → min-width로 확장)

CSS는 Tailwind 없이 기본 `src/app/globals.css`와 전 페이지 공통 디자인 체계 `src/app/site-system.css`로 구성합니다.

| 영역 | 390px 기본 | 넓은 화면 |
|---|---|---|
| 입력 폼 `.form-grid` | 출생연도·성별 2열 | `min-width: 680px` 2열 |
| 결과 3분류 `.buckets-grid` | 세로 쌓기 | `min-width: 780px` 2열 |
| 결과 바로 실행 `.quick-actions` | 버튼 전체 폭(48px 이상) | `min-width: 680px` 한 줄 |
| 판정 카드 실측 대조 `.evidence` | 카드 안 세로 쌓기, 긴 질문명은 줄바꿈 | 같음 |
| 집계 카드 `.metric-grid` | 2열 | `min-width: 680px` 4열 |

## 1. 해결하려는 문제

GenRank에 수집된 건강검진 질문 11개·고유 AI 답 231편(`2026-09-27~2026-12-20`)을 살펴보면, AI 답변은 대부분 유명 병원 이름과 수십만 원대 종합검진 패키지를 안내하지만 사용자의 **2027년 국가건강검진 대상 여부**에 관한 엄격한 세 요소 기준으로 전수 검토했습니다. 확인된 충족 사례 0편, 기준 미충족 230편, 불명확 1편입니다.

- 국가·공단·일반검진이라는 말이 없는 답: **95편** (단어 검사)
- 출생연도 짝·홀수를 말한 답: **5편**
- 암검진 본인부담 10%를 말한 답: **2편**

이 관찰에서 출발해, 병원 예약 전에 무료·본인부담·추가 자비 항목을 구분하지 못할 수 있다는 문제를 해결하려 합니다. 실제 예약 실패율·비용 절감 효과는 측정하지 않았습니다.

## 2. 사용 흐름 (보조 검진 대상 탐색)

1. **홈 하단 “전체 국가검진 대상·근거·기관 검색 보기”**: 펼친 뒤 출생연도·성별·체크 2개(사무직이 아닌 직장가입자 / 간·폐암 고위험군)를 고릅니다.
2. **즉시 3분류 결과**: 열자마자 기본 입력의 결과가 나오고, 입력을 바꾸면 즉시 다시 계산됩니다. 2027년 기준 **① 돈 안 내는 것(0원)**, **② 10% 내는 것**, **③ 2027년에는 대상이 아닌 것(취소선)**으로 갈라 보여 주며, ①②의 항목 카드마다 GenRank 실측 대조가 붙습니다.
3. **막대 차트**: 판정 결과 바로 아래에서 231편과 2027 문자열 후보 및 3개 단어 검사 수치를 막대로 보여 줍니다.
4. **내 돈 낼 수 있는 것 목록**: AI 답에서 자주 권했지만 국가검진 표에 없는 항목(수면내시경 진정비, 선별 대장내시경, 초음파, 뇌 MRI·MRA, 심장 CT, PET-CT 등)을 `data/answers.json` 단어 검사 개수와 함께 정리합니다.
5. **병원 전화용 한 줄 질문 + `.ics` 일정 저장**, **가족 체크리스트**.
6. **개인정보 무수집**: DB, 로그인, 분석 도구가 없으며 입력한 출생연도·성별·조건은 서버로 전송하지 않습니다. 주소(URL)에는 `비교 링크 복사하기`를 누를 때만 두 사람의 출생연도·성별이 담깁니다.

## 3. 페이지 구성 (약 55쪽, 정적/SSR + SEO)

- `/` : 홈 (실제 GenRank 답변 검산 → 전화 질문/후처리 확인 → 기기 저장; 보조 상세 접힘)
- `/questions`, `/questions/[slug]` (11쪽) : 질문별 AI 답 단어 검사 요약, 유료 추천 항목, 짧은 발췌, GenRank 원문 링크와 측정 주
- `/ages`, `/ages/[group]` (14쪽) : 20~80대 × 남·녀별 2027년 홀짝 기준과 연령별 추가 항목
- `/regions`, `/regions/[region]` (17쪽) : 전국 17개 시도별 검진기관 수, 시군구별 수, 기관명 검색 목록
- `/sources`, `/methodology` (2쪽) : 공식 출처·기준표, 조사 방법과 한계
- `/api/genrank-live` : GenRank 최신 측정 주 결과 JSON(키 미포함, `source`·`latency_ms`와 `X-GenRank-*` 헤더)
- `/sitemap.xml`, `/robots.txt`
- **검색 노출**: 페이지마다 고유 `title`·`description`·`canonical`·`openGraph`·`twitter`·JSON-LD(`pageMetadata()`, 동적 페이지는 `generateMetadata`). `/questions/[slug]`·`/regions/[region]`·`/ages/[group]` 42쪽은 각자의 `opengraph-image.tsx`(1200×630, 빌드된 경로마다 다른 제목·숫자)가 `og:image`·`twitter:image`로 서버 렌더링 HTML에 들어갑니다.

## 4. 데이터와 공식 근거

- **일반검진 항목·홀짝**: 질병관리청 국가건강정보포털 (`https://health.kdca.go.kr/healthinfo/biz/health/gnrlzHealthInfo/gnrlzHealthInfo/gnrlzHealthInfoView.do?cntnts_sn=6671`)
- **검진 주기**: 국민건강보험법 시행령 제25조 (`law.go.kr`)
- **암검진 본인부담**: 암검진 실시기준(보건복지부고시 제2025-220호) 제10·11조
- **암검진 나이·주기**: 국가암정보센터 (`cancer.go.kr`)
- **검진기관 목록**: 공공데이터포털 (`https://www.data.go.kr/data/15156506/fileData.do`, 2025-10-31 기준, `data/institutions.csv` CP949 원본)
- **비급여 진료비용 통계**: 건강보험심사평가원 「2024년 비급여 진료비용 및 제증명수수료 통계(표)」 (`https://repository.hira.or.kr/handle/2019.oak/3423`, 국가승인통계 제354006호, 보건복지부 고시 제2023-274호, 2024년 4~8월 보고·2024년 8월 공표, 전국 71,773개 병·의원, `data/hira-nonpayment-2024.json` 스냅샷 · 공공데이터포털 API 안내 `https://www.data.go.kr/data/15001700/openapi.do`)
- **AI 답변 데이터**: GenRank (`data/answers.json`, `data/questions.raw.json`, 측정 주 `2026-09-27~2026-12-20`)

## 5. 한계와 고지

- **2027년 기준 고지**: 2026년 12월에 확인한 현행 기준을 2027년에 적용한 것입니다. 기준이 바뀔 수 있으니 국민건강보험공단 대상 조회로 확정하세요. 의료 조언이 아닙니다.
- **이상지질혈증(콜레스테롤)**: 대상 나이를 확정하지 못해 판정 표에 넣지 않았으며 “대상 여부는 공단 조회에서 확인”으로만 안내합니다.
- **단어 검사의 한계**: 질문별·항목별 개수와 센터 TOP 3는 텍스트 키워드 일치(단어 검사) 기준이며 문맥 해석을 대체하지 않습니다. 센터 이름은 답 본문의 "…병원/…검진센터" 표현에서 일반 명사를 뺀 것입니다.
- **판정×대조의 범위**: 대조는 "이 검사를 다룬 GenRank 질문의 최신 측정 주 답"이며 사용자 개별 질문에 대한 AI 답이 아닙니다.
- **검진기관 데이터 범위**: `data/institutions.csv` 원본에 전화번호·주소·토요일 운영 여부가 없으므로 제공하거나 추정하지 않습니다.

## 6. 환경변수

- `GENRANK_API_KEY`(서버 전용): 있으면 GenRank API를 실시간 조회하고, 없으면 저장본 기준으로 동작합니다.
- `HIRA_API_KEY`(또는 `DATA_GO_KR_SERVICE_KEY`, 서버 전용 · 선택): 공공데이터포털 `15001700` 무료 인증키는 서버에서만 사용합니다. 검증된 스냅샷은 키 없이 사용할 수 있습니다. 갱신은 `python scripts/sync-hira-regional.py PATH_TO_ENV_FILE`로 수행합니다. 검증되지 않은 값은 노출하지 않습니다.
- `NEXT_PUBLIC_SITE_URL`(선택): 사이트맵·canonical 주소.
- 저장본 수동 갱신: `GENRANK_API_KEY=grk_… npm run sync:genrank`

## 7. GenRank 데이터 사용 방식

- 서버 렌더링(ISR)과 `/api/genrank-live`가 실행 중에 GenRank API를 호출합니다(1시간마다 갱신). 한 번의 호출로 질문 11개를 받아 키 한도(분당 10회·하루 100회)를 아낍니다.
- 질문별 답 본문에서 판정 항목별 통계(`itemStats`)를 만들어 홈 판정 카드에 그대로 넘깁니다. 서버가 만든 수치, 짧은 관련 문장, 추출 검사명 및 센터 이름만 브라우저로 전달하며 답 전문은 보내지 않습니다.
- 헤드라인 집계(231편·2027 문자열 후보·95편·5편·2편)는 5개 실제 관측 주의 고정 자료 `data/answers.json`에서 계산합니다. 실시간 호출은 그 위에 최신 측정 주를 덧붙입니다.
- 원문 링크는 질문 slug로 만듭니다: `https://www.genrank.com/ko-kr/q/{slug}` (`src/lib/answers-data.ts`). 집계 수치에는 모든 질문별 분모·관측 주·원문·기여 건수를 연결합니다.

## 8. 안정성

- 검진기관 검색 결과가 비면 안내 문구와 `검색·필터 모두 지우기` 버튼이 나옵니다.
- 화면 오류는 `error.tsx`가 안내와 `다시 시도`·`홈으로` 버튼을 보여 주고, 루트 정적 HTML은 별도 로딩 경계 없이 실제 내용을 바로 렌더링하며 오류 화면은 재시도 기능을 제공합니다.
- GenRank API 오류·429·시간 초과·빈 결과는 예외 없이 저장본으로 폴백합니다(`tests/genrank-api.test.ts`).

## 9. 공유 카드와 정기 점검

- **공유 카드**: 루트 `opengraph-image.tsx`·`twitter-image.tsx`와 질문·시도·연령 상세 3종의 `opengraph-image.tsx`가 빌드 때 1200×630 이미지를 미리 만듭니다(상세 42장은 `generateStaticParams`로 정적 생성 — 요청 때 만들면 서버리스 함수에 글꼴 파일이 없어 운영에서 500이 났습니다). 별도 PNG 파일은 두지 않습니다.
- **주간 갱신**: `.github/workflows/weekly-genrank-sync.yml`이 매주 월요일 09:00(KST)에 GenRank API를 호출해 `data/questions.raw.json`을 갱신·검증하고 typecheck·test·build 후 바뀐 것이 있으면 커밋합니다. 저장소 Secrets에 `GENRANK_API_KEY`가 필요합니다.

### Receipt-first core workflow (deployed; earlier local evidence retained above)
- Data source / core flow: current GenRank runtime bulk answer -> src/lib/receipt.ts literal line extraction -> ReceiptReview with selected model/date/source state. This identifies mentioned examination names, not medical recommendations.
- Data insight: public-rule comparison highlights questions to ask; historical 231 semantic ledger retained in full evidence details.
- Originality / UX: one receipt-style primary action, editable local profile, optional item amount entry and HIRA regional median (not a bill).
- Revisit: explicitly saved browser-only same question + model ID item comparison across weeks; no automatic medical or price conclusion.
- Aftercare: institution-name candidates from actual answer; user checks document issue, test result/inquiry and insurance administration. No verified hospital-specific convenience claim; official Silson24 link only.
- Accessibility: large buttons and controls, simple Korean, keyboard native controls, full evidence expandable; same core flow deployed and checked on the public service.

### 예약 날짜 리마인드
메인 및 메뉴에서 검진일 등록으로 접근합니다. 예약일/선택 시간/결과 확인일을 이 기기에만 저장하고 D-5·D-3·D-1·당일·선택 검진후 일정과 각각의 준비 확인 질문을 표시합니다. 남은 일정은 개별 VEVENT 및 VALARM이 있는 .ics로 내보낼 수 있으며, Google 캘린더에 각 일정을 추가하기 위한 링크도 제공합니다. 파일 가져오기/알림 허용/위젯 설정은 캘린더 앱에서 사용자 직접 수행; 모바일 Google Calendar 일괄 가져오기는 지원하지 않으므로 PC 가져오기 안내. 캘린더에 이미 가져온 일정 변경/삭제는 해당 캘린더에서 직접 해야 합니다. 의료기관 준비 지침을 대신하지 않습니다. 개인 정보를 별도로 수집하지 않으며 결과표 사진 및 직접 문자/DM/푸시 기능은 구현하지 않습니다.
각 단계에서 오늘 또는 다음 할 일을 먼저 노출하고 전화 질문 생성, 검사 검색, 비용 근거 및 검진 후 확인질문으로 복귀합니다. 해당 의료기관 안내를 우선하며 임의 금식/복약 지침을 만들지 않습니다.
