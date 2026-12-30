import { GenrankSourceList } from './GenrankSourceList';
import type { GenrankLiveData } from '@/lib/genrank-api';

interface LiveGenrankPanelProps {
  data: GenrankLiveData;
  /** 주면 그 질문의 최신 주 답만 보여 준다(질문 상세). */
  slug?: string;
}

const BADGE_CLASS = {
  live: 'badge badge-ok',
  'snapshot-no-key': 'badge',
  'snapshot-error': 'badge badge-warn',
  'snapshot-empty': 'badge badge-warn',
} as const;

/** 서버에서 GenRank API 결과(또는 폴백 저장본)를 그대로 렌더링한다. */
export function LiveGenrankPanel({ data, slug }: LiveGenrankPanelProps) {
  const question = slug ? data.questions.find((q) => q.slug === slug) : undefined;
  const changed = data.latestWeek > data.snapshotWeek;
  const weeks=[...new Set(data.questions.map(q=>q.weekStart).filter(Boolean))].sort();
  const latestCount=data.questions.filter(q=>q.weekStart===data.latestWeek).reduce((n,q)=>n+q.answers.length,0);

  return (
    <section id={slug?"live-question-"+slug:"live-answer-sources"} className="panel section-gap live-panel" aria-labelledby={`live-heading-${slug ?? 'all'}`}>
      <div className="live-head">
        <h2 id={`live-heading-${slug ?? 'all'}`} style={{ marginBottom: 0 }}>
          {data.source === 'live' ? (question ? '최신 측정 주 AI 답' : 'GenRank 최신 실측 현황') : (question ? '저장된 측정 주 AI 답' : 'GenRank 저장본 분석 현황')}
        </h2>
        <span className={BADGE_CLASS[data.status]} role="status">
          {data.statusLabel}
        </span>
      </div>

      <ul className="live-weeks">
        <li>
          {slug ? "해당 질문 측정 주" : "최신 관측 주"} <strong>{question?.weekStart || (slug ? "없음" : data.latestWeek)}</strong>
        </li>
        <li>
          다음 측정 주(예정) <strong>{data.nextWeek}</strong>
        </li>
        {changed && (
          <li>
            <span className="badge badge-ok">새 측정 주 반영됨</span>
          </li>
        )}
      </ul>

      {question ? (
        <>
          <ul className="live-answers">
            {question.answers.map((answer, idx) => (
              <li key={`${answer.modelName}-${idx}`} className="excerpt-card">
                <div className="excerpt-meta">
                  <span className="badge">{answer.modelName}</span>
                  <span className={`badge ${answer.hasNationalCheckup ? 'badge-ok' : 'badge-warn'}`}>
                    {answer.hasNationalCheckup ? '국가검진 언급' : '국가검진 말 없음'}
                  </span>
                </div>
                <p className="excerpt-text">{answer.excerpt}</p>
                <a
                  href={question.genrankUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="source-link"
                >
                  {question.weekStart} · {answer.measuredAt ? "측정 시각 "+answer.measuredAt+" · " : ""}GenRank.com 원문 ↗
                </a>
              </li>
            ))}
          </ul>
          {question.answers.length === 0 && (
            <p className="empty-note">이번 측정 주에 이 질문의 답이 없습니다.</p>
          )}
        </>
      ) : slug ? (<p className="empty-note">이 질문의 현재 API/저장본 관측 답변이 없습니다. 다른 질문의 수치를 대신 표시하지 않습니다.</p>) : (
        <><p className="lead live-total">
          {data.source === "live" ? "API 관측" : "저장된 관측"} AI 답 <strong>{data.totals.answers}편</strong> 중 국가검진 언급{' '}
          <strong>{data.totals.withNationalCheckup}편</strong> · 홀짝{' '}
          <strong>{data.totals.withBirthYearParity}편</strong> · 암검진 10%{' '}
          <strong>{data.totals.withCancerCopay10}편</strong>
        </p><p className="field-hint">{weeks[0]}~{weeks.at(-1)} · 최근 주 {data.latestWeek}: {latestCount}편 · 이전 주 포함</p><GenrankSourceList rows={data.questions.map(q=>({slug:q.slug,title:q.title,genrankUrl:q.genrankUrl,weeks:[q.weekStart],totalAnswers:q.answers.length,contribution:`국가검진 언급 ${q.withNationalCheckup} · 홀짝 언급 ${q.withBirthYearParity} · 10% 언급 ${q.withCancerCopay10}`}))} label={`이 ${data.totals.answers}편의 모든 질문별 원문·측정 주`}/></>
      )}

      <details className="sub-details">
        <summary>
          <span>API 연동·출처 세부 정보 보기</span>
          <span className="chev" aria-hidden="true" />
        </summary>
        <div style={{ paddingTop: 8 }}>
          {data.message && (
            <p className="field-hint" style={{ marginBottom: 6 }}>
              {data.message}
            </p>
          )}
          <p className="field-hint">
            호출: <code>{data.endpoint}</code> · 1시간 갱신 · 출처 <strong>{data.source}</strong>
            {data.source === 'live' && <> · 응답 {data.latencyMs}ms</>} ·{' '}
            <a href="/api/genrank-live">JSON 보기</a> ·{' '}
            <a
              href={question?.genrankUrl ?? 'https://www.genrank.com'}
              target="_blank"
              rel="noopener noreferrer"
            >
              {question ? "GenRank.com 질문 원문 ↗" : "GenRank.com ↗ (개별 원문은 위 목록)"}
            </a>
          </p>
        </div>
      </details>
    </section>
  );
}
