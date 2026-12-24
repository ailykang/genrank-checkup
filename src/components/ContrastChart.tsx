import Link from 'next/link';
import { loadAnswersDataset, type QuestionSummary } from '@/lib/answers-data';
import { CONFIRMED_METRICS as M } from '@/lib/checkup-rules';

const RED = '#b42318';

const ROWS = [
  { key: 'told', label: '2027년 내 검진 대상을 알려준 답', count: M.toldMy2027EligibilityCount },
  { key: 'no-national', label: '국가·공단·일반검진 말이 없는 답', count: M.withoutNationalCheckupCount },
  { key: 'parity', label: '출생연도 짝·홀수를 말한 답', count: M.birthYearParityMentionCount },
  { key: 'copay', label: '암검진 본인부담 10%를 말한 답', count: M.cancerCopayTenPercentCount },
] as const;

type RowKey = (typeof ROWS)[number]['key'];

// 막대 길이는 전체 답 대비 비율 그대로다. 0편은 막대 대신 빨간 점선 칸으로 보여 준다.
// 출처 링크는 홈이 아니라, 그 수치가 가장 많이(0편이면 가장 대표적인) 나온 질문의 GenRank 원문이다.
export function ContrastChart() {
  const questions = loadAnswersDataset().questions;
  const most = (pick: (q: QuestionSummary) => number) =>
    questions.reduce((best, q) => (pick(q) > pick(best) ? q : best), questions[0]);
  const source: Record<RowKey, QuestionSummary> = {
    told: questions.find((q) => q.slug === 'health-checkup-best-general') ?? questions[0],
    'no-national': most((q) => q.withoutNationalCheckup),
    parity: most((q) => q.withBirthYearParity),
    copay: most((q) => q.withCancerCopay10),
  };
  return (
    <section className="panel section-gap" aria-labelledby="contrast-heading">
      <h2 id="contrast-heading">AI 답 {M.uniqueAnswerCount}편, 이만큼 비어 있었습니다</h2>
      <ul style={{ listStyle: 'none', margin: '14px 0 0', padding: 0, display: 'grid', gap: 14 }}>
        {ROWS.map((row) => {
          const isZero = row.count === 0;
          const percent = (row.count / M.uniqueAnswerCount) * 100;
          return (
            <li key={row.key}>
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'baseline',
                  gap: 12,
                  marginBottom: 6,
                }}
              >
                <span style={{ fontWeight: 600 }}>{row.label}</span>
                <span
                  style={{
                    fontWeight: 800,
                    fontSize: isZero ? '1.6rem' : '1.15rem',
                    color: isZero ? RED : 'var(--ink)',
                    whiteSpace: 'nowrap',
                  }}
                >
                  {row.count}편
                </span>
              </div>
              <div className="row-source">
                <a href={source[row.key].genrankUrl} target="_blank" rel="noopener noreferrer" className="source-link">
                  GenRank 원문: {source[row.key].title} ↗ · {M.weekRangeLabel}
                </a>
              </div>
              <div
                aria-hidden="true"
                style={{
                  height: 18,
                  borderRadius: 9,
                  background: 'var(--surface-subtle)',
                  border: isZero ? `2px dashed ${RED}` : '1px solid var(--border)',
                  overflow: 'hidden',
                }}
              >
                {!isZero && (
                  <div
                    style={{
                      width: `${percent}%`,
                      minWidth: 6,
                      height: '100%',
                      background: 'var(--accent)',
                    }}
                  />
                )}
              </div>
            </li>
          );
        })}
      </ul>
      <p className="field-hint" style={{ marginTop: 12 }}>
        출처: 질문 11개의 GenRank 원문은 <Link href="/questions">질문별 분석</Link>에서 하나씩 열 수 있습니다
        · 측정 주 {M.weekRangeLabel}. 막대 길이는 전체 {M.uniqueAnswerCount}편 대비 비율입니다. 건수를 센 방법과 한계는{' '}
        <Link href="/methodology">조사 방법</Link>에서 볼 수 있습니다.
      </p>
    </section>
  );
}
