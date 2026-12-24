import {
  combineEvidence,
  evidenceSlugs,
  isEvidenceItemId,
  type EvidenceItemId,
  type ItemStat,
} from '@/lib/item-evidence-shared';

/** 서버가 GenRank API(또는 저장본) 응답에서 만든 질문별 통계. 판정 카드가 그대로 읽는다. */
export interface EvidenceBundle {
  source: 'live' | 'fallback';
  statusLabel: string;
  questions: Record<
    string,
    { title: string; url: string; weekStart: string; stats: Partial<Record<EvidenceItemId, ItemStat>> }
  >;
}

interface ItemEvidenceProps {
  itemId: string;
  itemName: string;
  bucket: 'free' | 'copay10';
  age: number;
  bundle: EvidenceBundle;
}

/** 고시 판정 항목 카드 안에서 바로 보이는 "이 검사에 대해 AI 답은 뭐라고 했나" 실측 대조. */
export function ItemEvidence({ itemId, itemName, bucket, age, bundle }: ItemEvidenceProps) {
  if (!isEvidenceItemId(itemId)) return null;
  const statsBySlug = Object.fromEntries(Object.entries(bundle.questions).map(([slug, q]) => [slug, q.stats]));
  const evidence = combineEvidence(itemId, evidenceSlugs(itemId, age), statsBySlug);
  if (!evidence) return null;

  const weeks = [...new Set(evidence.slugs.map((s) => bundle.questions[s].weekStart))].sort();
  const key = bucket === 'copay10' ? evidence.copay10 : evidence.national;
  // "위암 검진" → "위암 검사", "일반건강검진" → 그대로("검진 검사"가 겹치지 않게)
  const examName = itemName.endsWith(' 검진') ? `${itemName.slice(0, -3)} 검사` : itemName.endsWith('검진') ? itemName : `${itemName} 검사`;
  const last = examName.charCodeAt(examName.length - 1);
  const exam = `${examName}${last >= 0xac00 && last <= 0xd7a3 && (last - 0xac00) % 28 !== 0 ? '을' : '를'}`; // 받침 있으면 을
  const keyLabel = bucket === 'copay10' ? '본인부담 10%' : '국가검진(0원)';

  return (
    <div className="evidence" role="group" aria-label={`${itemName} GenRank 실측 대조`}>
      <p className="evidence-head">
        <span className={`badge ${bundle.source === 'live' ? 'badge-ok' : 'badge-warn'}`}>{bundle.statusLabel}</span>
        <span>GenRank 실측 · 측정 주 {weeks.join(', ')}</span>
      </p>
      {evidence.exam === 0 ? (
        <p className="evidence-line">
          AI 답 <strong>{evidence.answers}편</strong>은 {exam} 한 번도 말하지 않았습니다.
        </p>
      ) : (
        <p className="evidence-line">
          AI 답 <strong>{evidence.answers}편</strong> 중 <strong>{evidence.exam}편</strong>이 {exam} 권했지만,{' '}
          {keyLabel}를 말한 답은 <strong className="evidence-gap">{key}편뿐</strong>입니다(누락{' '}
          {evidence.exam - key}편).
        </p>
      )}
      {evidence.topCenters.length > 0 && (
        <p className="evidence-line">
          언급된 검진센터 TOP {evidence.topCenters.length}:{' '}
          {evidence.topCenters.map((c) => `${c.name} ${c.count}편`).join(' · ')}
        </p>
      )}
      <p className="evidence-links">
        {evidence.slugs.map((slug) => (
          <a key={slug} href={bundle.questions[slug].url} target="_blank" rel="noopener noreferrer" className="source-link">
            원문: {bundle.questions[slug].title} ↗
          </a>
        ))}
      </p>
    </div>
  );
}
