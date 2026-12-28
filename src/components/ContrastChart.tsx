import Link from 'next/link';
import { loadEligibilityAudit } from '@/lib/eligibility-audit';
import { loadSemanticReview } from '@/lib/semantic-review';
import { loadAnswersDataset, type QuestionSummary } from '@/lib/answers-data';
import { CONFIRMED_METRICS as M } from '@/lib/checkup-rules';

const RED = '#c92a2a';

const ROWS = [
  { key: 'no-national', label: '국가·공단·일반검진 말이 없는 답', count: M.withoutNationalCheckupCount },
  { key: 'parity', label: '출생연도 짝·홀수를 말한 답', count: M.birthYearParityMentionCount },
  { key: 'copay', label: '암검진 본인부담 10%를 말한 답', count: M.cancerCopayTenPercentCount },
] as const;

type RowKey = (typeof ROWS)[number]['key'];

// 막대 길이는 전체 답 대비 비율 그대로다. 0편은 막대 대신 빨간 점선 칸으로 보여 준다.
export function ContrastChart() {
  const questions = loadAnswersDataset().questions;
  const audit = loadEligibilityAudit();
  const semantic=loadSemanticReview();
  const most = (pick: (q: QuestionSummary) => number) =>
    questions.reduce((best, q) => (pick(q) > pick(best) ? q : best), questions[0]);
  const source: Record<RowKey, QuestionSummary> = {
    'no-national': most((q) => q.withoutNationalCheckup),
    parity: most((q) => q.withBirthYearParity),
    copay: most((q) => q.withCancerCopay10),
  };
  return (
    <section className="panel section-gap" aria-labelledby="contrast-heading">
      <h2 id="contrast-heading">AI 답 {M.uniqueAnswerCount}편, 이만큼 빠져 있었어요</h2>
      <div className="hero-versus" aria-label="AI 답과 내 검진 대상 안내 비교">
        <div>
          <span className="versus-num">{M.uniqueAnswerCount}편</span>
          <span className="versus-label">GenRank AI 답</span>
        </div>
        <span className="versus-vs" aria-hidden="true">
          vs
        </span>
        <div>
          <span className="versus-num versus-zero">{audit.candidates.length}편</span>
          <span className="versus-label">2027 문자열 후보</span>
        </div>
      </div>

      <p className="field-hint">{semantic ? `전체 본문 AI 검토: 미충족 ${semantic.counts.NOT}편 · 불명확 ${semantic.counts.AMBIGUOUS}편 · 확인된 충족 ${semantic.counts.QUALIFIES}편.` : "전체 답변의 대상 안내 의미 판정은 검증 중입니다."} <a href="#genrank-audit">검증 근거 보기</a></p>
      <ul style={{ listStyle: 'none', margin: '16px 0 0', padding: 0, display: 'grid', gap: 14 }}>
        {ROWS.map((row) => {
          const isZero = Number(row.count) === 0;
          const percent = (row.count / M.uniqueAnswerCount) * 100;
          return (
            <li key={row.key}>
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'baseline',
                  gap: 10,
                  marginBottom: 6,
                }}
              >
                <span style={{ fontWeight: 600, fontSize: '0.9rem' }}>{row.label}</span>
                <span
                  style={{
                    fontWeight: 800,
                    fontSize: isZero ? '1.35rem' : '1.05rem',
                    color: isZero ? RED : 'var(--ink)',
                    whiteSpace: 'nowrap',
                  }}
                >
                  {row.count}편
                </span>
              </div>
              <div
                aria-hidden="true"
                style={{
                  height: 12,
                  borderRadius: 999,
                  background: 'var(--surface-subtle)',
                  border: isZero ? `2px dashed ${RED}` : '1px solid var(--border)',
                  overflow: 'hidden',
                }}
              >
                {!isZero && (
                  <div
                    style={{
                      width: `${percent}%`,
                      minWidth: 8,
                      height: '100%',
                      borderRadius: 999,
                      background: 'var(--accent)',
                    }}
                  />
                )}
              </div>
              <div className="row-source">
                <a
                  href={source[row.key].genrankUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="source-link"
                >
                  원문: {source[row.key].title} ↗
                </a>
              </div>
            </li>
          );
        })}
      </ul>

      <p className="field-hint" style={{ marginTop: 12 }}>
        측정 주 {M.weekRangeLabel} · <Link href="/questions">질문 11개 전체 보기</Link> ·{' '}
        <Link href="/methodology">조사 방법</Link>
      </p>
    </section>
  );
}
