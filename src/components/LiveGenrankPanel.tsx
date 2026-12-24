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

  return (
    <section className="panel section-gap live-panel" aria-labelledby={`live-heading-${slug ?? 'all'}`}>
      <div className="live-head">
        <h2 id={`live-heading-${slug ?? 'all'}`}>
          {question ? '이 질문의 GenRank 최신 측정 주 답' : 'GenRank 최신 측정 주 확인'}
        </h2>
        <span className={BADGE_CLASS[data.status]} role="status">
          {data.statusLabel}
        </span>
      </div>

      <ul className="live-weeks">
        <li>
          최신 측정 주 <strong>{question?.weekStart || data.latestWeek}</strong>
        </li>
        <li>
          다음 재측정 <strong>{data.nextWeek}</strong>(일요일 시작)
        </li>
        <li>
          <span className={changed ? 'badge badge-ok' : 'badge'}>
            {changed ? '새 측정 주 반영됨' : '지난 저장본과 같은 주'}
          </span>
        </li>
      </ul>
      {data.message && <p className="field-hint">{data.message}</p>}

      {question ? (
        <>
          <ul className="live-answers">
            {question.answers.map((answer, idx) => (
              <li key={`${answer.modelName}-${idx}`} className="excerpt-card">
                <div className="excerpt-meta">
                  <span className="badge">{answer.modelName}</span>
                  <span className="badge">측정 주 {question.weekStart}</span>
                  <span className={`badge ${answer.hasNationalCheckup ? 'badge-ok' : 'badge-warn'}`}>
                    {answer.hasNationalCheckup ? '국가검진 언급' : '국가검진 말 없음'}
                  </span>
                </div>
                <p className="excerpt-text">{answer.excerpt}</p>
                <a href={question.genrankUrl} target="_blank" rel="noopener noreferrer" className="source-link">
                  GenRank.com 원문 ↗
                </a>
              </li>
            ))}
          </ul>
          {question.answers.length === 0 && (
            <p className="empty-note">이번 측정 주에 이 질문의 답이 없습니다.</p>
          )}
        </>
      ) : (
        <p className="lead live-total">
          이번 측정 주 AI 답 <strong>{data.totals.answers}편</strong> 중 국가·공단·일반검진을 말한 답{' '}
          <strong>{data.totals.withNationalCheckup}편</strong>, 출생연도 짝·홀수{' '}
          <strong>{data.totals.withBirthYearParity}편</strong>, 암검진 10%{' '}
          <strong>{data.totals.withCancerCopay10}편</strong> (단어 검사).
        </p>
      )}

      <p className="field-hint">
        호출: <code>{data.endpoint}</code> · 1시간마다 갱신 · 출처 <strong>{data.source}</strong>
        {data.source === 'live' && <> · 응답 {data.latencyMs}ms</>} ·{' '}
        <a href="/api/genrank-live">JSON 보기</a> ·{' '}
        <a
          href={question?.genrankUrl ?? data.questions[0]?.genrankUrl ?? 'https://www.genrank.com'}
          target="_blank"
          rel="noopener noreferrer"
        >
          GenRank.com 질문 원문 ↗
        </a>
      </p>
    </section>
  );
}
