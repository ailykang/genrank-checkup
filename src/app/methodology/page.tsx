import type { Metadata } from 'next';
import Link from 'next/link';
import {UiIcon} from '@/components/UiIcon';
import { GenrankSourceList } from '@/components/GenrankSourceList';
import { JsonLd } from '@/components/JsonLd';
import { loadAnswersDataset } from '@/lib/answers-data';
import {
  CONFIRMED_METRICS,
  DISCLAIMER_TEXT,
  DYSLIPIDEMIA_NOTE,
} from '@/lib/checkup-rules';
import { loadInstitutionsDataset } from '@/lib/institutions-data';
import { SITE_NAME, absoluteUrl, pageMetadata } from '@/lib/site-config';

export const metadata: Metadata = pageMetadata({
  title: '조사 방법과 한계 (GenRank 231편 단어 검사·개인정보 무수집)',
  description: 'GenRank 건강검진 AI 답 231편의 단어 검사 방식과 한계, 2027년 대상 판정 규칙, 개인정보 미저장 설계를 투명하게 공개합니다.',
  path: '/methodology',
});

export default function MethodologyPage() {
  const answersData = loadAnswersDataset();
  const institutionsData = loadInstitutionsDataset();

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'WebPage',
    name: '조사 방법과 한계',
    url: absoluteUrl('/methodology'),
    inLanguage: 'ko-KR',
    isPartOf: {
      '@type': 'WebSite',
      name: SITE_NAME,
      url: absoluteUrl('/'),
    },
  };

  return (
    <>
      <JsonLd data={jsonLd} />

      <nav className="breadcrumb" aria-label="현재 위치">
        <Link href="/">홈</Link>
        <span aria-hidden="true">/</span>
        <span>조사 방법</span>
      </nav>

      <header className="hero page-intro"><span className="page-intro-icon"><UiIcon name="book"/></span>
        <span className="eyebrow">투명한 계산 · 단어 검사 한계 공개</span>
        <h1>조사 방법과 한계</h1>
        <p className="lead">
          GenRank에서 수집한 AI 답 {CONFIRMED_METRICS.uniqueAnswerCount}편을 어떤 기준으로
          읽었는지, 그리고 이 서비스가 하지 않는 일을 명확히 적습니다.
        </p>
      </header>

      <nav className="panel method-toc" aria-label="조사 방법 목차"><h2>조사 과정</h2>{[['dataset-method-heading','수집한 AI 답변'],['word-scan-heading','표현 검사 방법'],['rules-method-heading','공단 검진 기준'],['hira-method-heading','비급여 가격 자료'],['privacy-heading','개인정보 보호']].map(([id,title],i)=><a key={id} href={'#'+id}><span>{i+1}</span><strong>{title}</strong><UiIcon name="chevron-right"/></a>)}</nav>
      <section className="panel" aria-labelledby="dataset-method-heading">
        <h2 id="dataset-method-heading">1. GenRank AI 답 데이터 범위</h2>
        <ul>
          <li>
            <strong>수집 범위:</strong> 건강검진 관련 질문 {CONFIRMED_METRICS.questionCount}개,
            고유 답 {CONFIRMED_METRICS.uniqueAnswerCount}편
          </li>
          <li>
            <strong>측정 주:</strong> {CONFIRMED_METRICS.weekRangeLabel} (저장본{' '}
            <code>data/answers.json</code>, <code>data/questions.raw.json</code> 사용, 외부 API
            호출 없음)
          </li>
          <li>
            <strong>핵심 관찰:</strong> {CONFIRMED_METRICS.headlineQuote}. 국가·공단·일반검진이라는
            말이 없는 답 {CONFIRMED_METRICS.withoutNationalCheckupCount}편(단어 검사), 출생연도
            짝·홀수를 말한 답 {CONFIRMED_METRICS.birthYearParityMentionCount}편, 암검진 본인부담
            10%를 말한 답 {CONFIRMED_METRICS.cancerCopayTenPercentCount}편입니다.
          </li>
        </ul>
        <GenrankSourceList rows={answersData.questions.map(q=>({...q,contribution:`국가검진 미언급 ${q.withoutNationalCheckup} · 홀짝 언급 ${q.withBirthYearParity} · 10% 언급 ${q.withCancerCopay10}`}))} label="역사적 저장본 집계의 질문별 원문"/>
      </section>

      <section className="panel" aria-label="대상 안내 판정 검증">
        <h2>2027 문자열 후보와 의미 판정의 차이</h2><p>본문 문자열 후보와 전체 의미 판정은 구분합니다. 6개 AI 검토자가 전체 본문을 분담해 읽고 원문 해시와 검토 기록을 대조합니다. 불명확한 사례를 제외하지 않고 별도로 표시합니다.</p><Link href="/#genrank-audit">질문 11개 및 후보 제외 근거 보기</Link>
      </section>
      <section className="panel" aria-labelledby="word-scan-heading">
        <h2 id="word-scan-heading">2. 단어 검사 방식과 한계</h2>
        <p className="lead" style={{ marginBottom: 12 }}>
          질문별 통계와 유료 추천 항목 개수는 <code>data/answers.json</code> 전체 본문을 코드로
          검사해 계산하며, 모든 화면에 <strong>“단어 검사”</strong>라고 표시합니다.
        </p>
        <ul>
          <li>
            <strong>국가·공단·일반검진 언급:</strong> 본문에 국가검진·국가건강검진·국가암검진·공단검진·일반검진·건강보험 검진
            등의 표현이 있는지를 검사합니다. (코드 계산 기준: 전체 {answersData.totalAnswers}편 중
            미언급 {answersData.withoutNationalCheckup}편)
          </li>
          <li>
            <strong>출생연도 홀짝 언급:</strong> “홀수 주 토요일 운영” 같은 병원 일정 표현을
            피하고, 출생연도·연도·년도와 결합된 짝수/홀수 표현만 검사합니다.
          </li>
          <li>
            <strong>암검진 본인부담 10%:</strong> 본인부담·자부담·암검진 주변에 10%가 함께 나오는
            경우를 검사합니다.
          </li>
          <li>
            <strong>한계:</strong> 단어 검사는 문맥의 뉘앙스나 부정문(“국가검진은 해당되지
            않습니다” 등)까지 완전하게 구분하지 못할 수 있습니다. 각 질문 페이지의 짧은 발췌와
            GenRank 원문 링크에서 직접 문맥을 확인할 수 있습니다.
          </li>
        </ul>
      </section>

      <section className="panel" aria-labelledby="rules-method-heading">
        <h2 id="rules-method-heading">3. 2027년 판정 규칙과 검진기관 데이터 한계</h2>
        <ul>
          <li>
            <strong>연 나이 계산:</strong> <code>2027 - 출생연도</code>를 사용하며 20세 이상(2007년
            이전 출생)부터 적용합니다.
          </li>
          <li>
            <strong>2027년 홀수년 기준:</strong> 2년 주기 항목(일반건강검진·위암·유방암·자궁경부암·폐암)은
            홀수년 출생자가 대상입니다. 비사무직 직장가입자의 일반건강검진, 50세 이상 대장암, 40세
            이상 고위험군 간암(6개월마다)은 홀짝과 무관합니다.
          </li>
          <li>
            <strong>확인하지 못한 항목:</strong> {DYSLIPIDEMIA_NOTE}. 확인되지 않은 대상 나이를
            임의로 표에 넣지 않았습니다.
          </li>
          <li>
            <strong>검진기관 목록:</strong> 공공데이터포털 CSV(2025-10-31 기준, CP949 인코딩)에서{' '}
            {institutionsData.totalInstitutions.toLocaleString('ko-KR')}곳을 불러왔습니다. 원본에
            없는 전화번호·주소·토요일 운영 여부는 제공하거나 추정하지 않습니다.
          </li>
        </ul>
      </section>

      <section className="panel" aria-labelledby="hira-method-heading">
        <h2 id="hira-method-heading">4. 건강보험심사평가원 비급여 진료비용 매핑과 한계</h2>
        <p>2026-12-28 기준 공식 시도별 Open API(getNonPaymentItemSidoCdList, stdDate=20261228) 응답 714건을 확인하고, 대상 코드 10종의 전국·인천 중간값 및 최저~최고 통계를 제공합니다. 개별 비용 추정 또는 지역값 합산은 하지 않습니다. <a href="https://www.data.go.kr/data/15001700/openapi.do">공식 API 출처</a></p>
        <ul>
          <li>
            <strong>공식 출처와 기준:</strong> 건강보험심사평가원 「2024년 비급여 진료비용 및
            제증명수수료 통계(표)」(국가승인통계 제354006호, 보건복지부 고시 제2023-274호 별표1,
            2024년 4~8월 보고 · 2024년 8월 공표, 전국 전체 병·의원 71,773개 기관) 원본 통계표에서
            종별(의원·병원·종합병원·상급종합병원) 최저·최고·평균·중간금액을 그대로 추출한 스냅샷(
            <code>data/hira-nonpayment-2024.json</code>)을 사용합니다.
          </li>
          <li>
            <strong>집계 정의:</strong> 중간금액은 항목별 전체 발생금액을 오름차순으로 나열했을
            때 한가운데(50%)에 위치하는 금액이며, 최저·최고금액은 해당 종별 의료기관이 제출한
            최소·최대 금액입니다. 서로 다른 종별을 임의로 가중평균하거나 추정하지 않습니다.
          </li>
          <li>
            <strong>합산 제외 원칙 (0원 취급 금지):</strong> 대장내시경 검사 자체 비용(공개 항목은
            진정 환자관리료 Ⅲ <code>EA0030000</code>뿐이며 검사비와 불일치), 관상동맥 CT·운동부하
            심전도, PET-CT, 저선량 흉부 CT, 일반 검진 종양표지자·암유전자 패널은 2024년 HIRA 공개
            623항목과 1:1 일치하지 않으므로 0원으로 취급하지 않고 예상 자비 합산에서 제외합니다.
          </li>
          <li>
            <strong>예시 추정 고지:</strong> 화면에 표시되는 합계는 사용자가 선택한 공개 매칭
            항목의 종별 중간금액 단순 합산 예시이며, 실제 병원 청구액·패키지 할인·진정 약제비·의학적
            필요 여부와 다릅니다.
          </li>
        </ul>
      </section>

      <section className="panel" aria-labelledby="privacy-heading">
        <h2 id="privacy-heading">5. 개인정보·기록을 남기지 않는 설계</h2>
        <ul>
          <li>데이터베이스, 로그인, 방문자 추적·분석 도구를 쓰지 않습니다.</li>
          <li>
            출생연도·성별·고위험군 체크 값은 브라우저 메모리에서만 계산되며 서버로 전송하지
            않습니다. 주소(URL)에는 &lsquo;비교 링크 복사하기&rsquo;를 눌렀을 때만 두 사람의
            출생연도·성별이 담기고, 고위험군 체크는 담기지 않습니다.
          </li>
          <li>
            <code>.ics</code> 캘린더 일정 파일도 서버를 거치지 않고 브라우저 안에서 직접 생성해
            내려받습니다. 검진일 리마인드의 예약일·시간·선택 결과 확인일은 브라우저 로컬 저장소에만 보존되고, 삭제할 수 있습니다. Google 캘린더 링크는 사용자가 직접 선택할 때 해당 일정 정보를 Google에 전달합니다. 직접 문자·DM·푸시를 발송하지 않습니다.
          </li>
        </ul>
      </section>

      <div className="disclaimer-box">{DISCLAIMER_TEXT}</div>

      <div className="action-row">
        <Link href="/" className="btn-primary">
          2027년 내 대상 확인하기
        </Link>
        <Link href="/sources" className="btn-secondary">
          공식 출처 보기
        </Link>
      </div>
    </>
  );
}
