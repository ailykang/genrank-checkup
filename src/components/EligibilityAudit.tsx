import Link from 'next/link';
import { loadEligibilityAudit } from '@/lib/eligibility-audit';
import { loadTemporalScreen, TEMPORAL_SCREEN_RULE } from '@/lib/temporal-screen';
import {loadSemanticReview} from '@/lib/semantic-review';

export function EligibilityAudit() {
  const audit=loadEligibilityAudit();
  const screen=loadTemporalScreen();
  const temporal=screen.filter(r=>r.temporal);
  const semantic=loadSemanticReview();
  return <section id="genrank-audit" style={{scrollMarginTop:76}} className="panel section-gap" aria-labelledby="audit-title">
    <h2 id="audit-title">AI 답 {audit.answerCount}편, 검진 대상 안내를 어떻게 검토했나요?</h2>
    <p className="field-hint">질문 {audit.questions.length}개 · 실제 관측 {audit.observedWeeks.length}주 · 고유 본문 {audit.distinctTextCount}편</p>
    <p><strong>‘2027’ 문자열 후보 {audit.candidates.length}편 중 {audit.reviewedCount}편 문맥 확인.</strong> {semantic ? "6개 AI 검토자가 전체 본문을 분담해 읽었습니다." : "전체 본문 검토 기록의 유효성을 확인하지 못했습니다."}</p>
    <p className="field-hint">전체 {screen.length}편 자동 스크리닝 · 넓은 시간 표현 후보 {temporal.length}편 문맥 확인 · 지도 URL 제외 {screen.filter(r=>r.urlLiteral).length}편. 전수 의미 판정과 다릅니다.</p>
    {semantic && <section aria-label="전체 의미 판정"><p><strong>기준 미충족 {semantic.counts.NOT}편 · 불명확 {semantic.counts.AMBIGUOUS}편 · 확인된 기준 충족 {semantic.counts.QUALIFIES}편</strong></p><p className="field-hint">불명확한 1편: 향후 대장암 검진 연령 변경 권고를 소개하지만 시행 연도 미상. 따라서 절대적인 0편으로 단정하지 않습니다. AI 검토이며 독립 인간 검수는 아닙니다.</p></section>}
    <details className="family-details">
      <summary><span className="bucket-title">질문별 검증 근거 {audit.questions.length}개 펼치기</span><span className="summary-right">보기 <span className="chev" aria-hidden="true"/></span></summary>
      <div className="family-details-body">
        <h3>실제 관측 주별 답변 수</h3>
        <ul>{audit.observedWeeks.map(w=><li key={w.week}>{w.week} · {w.n}편</li>)}</ul>
        <h3>질문별 분모와 2027 문자열 후보</h3>
        <ol className="excerpt-list" style={{paddingLeft:20}}>
          {audit.questions.map(q=><li key={q.slug} className="excerpt-card">
            <Link href={'/questions/'+q.slug}>{q.title}</Link>
            <p>{q.totalAnswers}편 중 문자열 후보 {q.candidateCount}편 · 검토 {q.reviewedCount}편</p>
            <p className="field-hint">관측 주: {q.weeks.join(', ')}</p>
            <a href={q.genrankUrl} target="_blank" rel="noopener noreferrer" className="source-link">GenRank 원문 ↗</a>
          </li>)}
        </ol>
        <h3>문자열 후보의 검토 결과</h3>
        <ul>{audit.candidates.map(c=><li key={c.hash}><strong>{c.code}</strong> · {c.reason} ({c.week}) · <a href={'https://www.genrank.com/ko-kr/q/'+c.slug} target="_blank" rel="noopener noreferrer">원문 ↗</a></li>)}</ul>
        <h3>넓은 시간 표현 후보 문맥 검토</h3><ul>{temporal.map(r=><li key={r.hash}>{r.classification} · {r.reason} · {r.week} · <a href={"https://www.genrank.com/ko-kr/q/"+r.slug}>원문 ↗</a></li>)}</ul>
        <p className="field-hint">자동 스크리닝 규칙 {TEMPORAL_SCREEN_RULE}: URL 제거 후 2027, 내년, 다음 해, 홀짝 출생연도 등을 검사. 연도·국가검진·개인 조건은 독립 단어 검사이며 의미적 결합을 보장하지 않습니다.</p>
        {semantic && <details><summary>전체 의미 검토 {semantic.rows.length}편 기록 (원문 미포함)</summary><p className="field-hint">기준: 2027년 명시 또는 상대 연도·공단검진 맥락·개인 대상 조건 동시 충족. 각 검토자의 분담 결과를 원본 해시로 대조했습니다.</p><ul>{semantic.rows.map(r=><li key={r.hash}><code>{r.hash.slice(0,12)}</code> · {r.reviewer} · {r.classification} · {r.reason}</li>)}</ul></details>}
        <details><summary>전체 231편 스크리닝 기록 (원문 미포함)</summary><ul>{screen.map(r=><li key={r.hash}><code>{r.hash.slice(0,12)}</code> · {r.week} · {r.classification} · {r.reason}</li>)}</ul></details>
        <h3>검사 규칙과 한계</h3>
        <p>저장본 본문에 2027 문자열이 있는지 검사하고, 후보 텍스트·질문·날짜가 검토 기록과 정확히 일치하는 경우만 제외 이유를 표시합니다. 국가검진 대상 안내는 명시적인 해당 연도, 국가검진 맥락, 개인 적용 조건을 함께 확인해야 합니다. 문자열 미검출이 의미상 안내 부재를 입증하지는 않습니다.</p>
        <p className="field-hint">규칙 {audit.ruleVersion} · 저장본 SHA-256 {audit.snapshotSha256.slice(0,12)}… · 실시간 최신 주와 별개인 고정 자료</p>
        <Link href="/methodology">조사 방법과 한계 →</Link>
      </div>
    </details>
  </section>;
}
