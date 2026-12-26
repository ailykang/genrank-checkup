'use client';

import type { PaidItemCount } from '@/lib/answers-data';
import {
  ADDON_COST_CATALOG,
  HIRA_ESTIMATE_DISCLAIMER,
  HIRA_SNAPSHOT,
  formatKrw,
  getHiraPriceForItem,
  getReferenceOnlyPrice,
  type AddonCostItem,
  type AddonCostSummary,
  type HiraTierKey,
} from '@/lib/hira-nonpayment';

interface AddonCostCalculatorProps {
  tier: HiraTierKey;
  onTierChange: (tier: HiraTierKey) => void;
  selectedIds: ReadonlySet<string>;
  onToggleItem: (id: string) => void;
  onResetSelection: () => void;
  summary: AddonCostSummary;
  paidItemCounts: PaidItemCount[];
  paidItemLinks: Record<string, string>;
  totalAnswers: number;
  genrankUrl: string;
  weekRangeLabel: string;
  highlightedAddonIds: ReadonlySet<string>;
}

export function AddonCostCalculator({
  tier,
  onTierChange,
  selectedIds,
  onToggleItem,
  onResetSelection,
  summary,
  paidItemCounts,
  paidItemLinks,
  totalAnswers,
  genrankUrl,
  weekRangeLabel,
  highlightedAddonIds,
}: AddonCostCalculatorProps) {
  const countByPaidKey = new Map(paidItemCounts.map((p) => [p.key, p.count]));
  const featuredMatched = ADDON_COST_CATALOG.filter(
    (item) => item.status === 'matched' && item.featured
  );
  const extraMatched = ADDON_COST_CATALOG.filter(
    (item) => item.status === 'matched' && !item.featured
  );
  const excludedItems = ADDON_COST_CATALOG.filter((item) => item.status !== 'matched');
  const extraSelectedCount = extraMatched.filter((i) => selectedIds.has(i.id)).length;
  const excludedSelectedCount = excludedItems.filter((i) => selectedIds.has(i.id)).length;
  const matchedTotalCount = featuredMatched.length + extraMatched.length;

  function renderItemRow(item: AddonCostItem) {
    const checked = selectedIds.has(item.id);
    const price = getHiraPriceForItem(item, tier);
    const refOnly = getReferenceOnlyPrice(item, tier);
    const mentionCount = countByPaidKey.get(item.genrankPaidKey) ?? 0;
    const isHighlighted = highlightedAddonIds.has(item.id);
    const linkUrl = paidItemLinks[item.genrankPaidKey] ?? genrankUrl;
    const isExcluded = item.status !== 'matched';

    return (
      <div
        key={item.id}
        className={`addon-item${checked ? ' is-selected' : ''}${isExcluded ? ' is-excluded' : ''}${isHighlighted && !checked ? ' is-relevant' : ''}`}
      >
        <label className="addon-check-row" htmlFor={`addon-${item.id}`}>
          <input
            id={`addon-${item.id}`}
            type="checkbox"
            checked={checked}
            onChange={() => onToggleItem(item.id)}
          />
          <span className="addon-main">
            <span className="addon-head">
              <span className="addon-name">
                {item.label}
                {isHighlighted ? <span className="addon-tag-now">지금 확인</span> : null}
              </span>
              {price && price.median !== null ? (
                <span className="addon-price-med">중간값 {formatKrw(price.median)}</span>
              ) : (
                <span className="addon-price-excluded">
                  {item.status === 'mismatch' ? '항목 불일치 · 합산 제외' : '비공개 · 합산 제외'}
                </span>
              )}
            </span>

            {price && price.min !== null && price.max !== null ? (
              <span className="addon-range">
                {summary.tierLabel} 범위 {formatKrw(price.min)} ~ {formatKrw(price.max)} · 코드{' '}
                <code>{item.npayCd}</code>
              </span>
            ) : (
              <span className="addon-range">
                {item.mappingNote}
                {refOnly && refOnly.price.median !== null
                  ? ` (참고: 진정 관리료 Ⅲ ${refOnly.npayCd} ${summary.tierLabel} 중간값 ${formatKrw(refOnly.price.median)})`
                  : ''}
              </span>
            )}
          </span>
        </label>

        <div className="addon-meta-row">
          <span className="addon-why">{item.whyPaid}</span>
          <span className="addon-genrank">
            AI {mentionCount}/{totalAnswers}편 ·{' '}
            <a href={linkUrl} target="_blank" rel="noopener noreferrer">
              GenRank 원문 ↗
            </a>
          </span>
        </div>
      </div>
    );
  }

  return (
    <section className="addon-panel" aria-labelledby="addon-cost-heading">
      <div className="addon-panel-top">
        <div>
          <h2 id="addon-cost-heading">선택한 추가 검사 예상 자비</h2>
          <p className="field-hint">
            국가검진은 0원·10%이지만, AI 답 {totalAnswers}편에서 자주 권한 비급여 검사를 추가하면
            얼마가 드는지 건강보험심사평가원 2024년 공개 통계로 대조해요.
          </p>
        </div>
      </div>

      {/* 종별 전환 세그먼트 (원본 4개 종별 그대로, 임의 재계산 없음) */}
      <div className="tier-bar" role="group" aria-label="의료기관 종별 기준 선택">
        {HIRA_SNAPSHOT.tiers.map((t) => (
          <button
            key={t.key}
            type="button"
            className={`tier-btn${tier === t.key ? ' is-active' : ''}`}
            aria-pressed={tier === t.key}
            onClick={() => onTierChange(t.key)}
          >
            <span>{t.label}</span>
          </button>
        ))}
      </div>

      {/* 합산 요약 박스 */}
      <div className="addon-summary-box" role="status" aria-live="polite">
        <div className="addon-summary-head">
          <span className="addon-summary-label">
            {summary.tierLabel} 기준 (전국 {summary.tierInstitutionCount.toLocaleString('ko-KR')}곳
            · 2024년 공개)
          </span>
          {selectedIds.size > 0 && (
            <button type="button" className="addon-reset-btn" onClick={onResetSelection}>
              선택 초기화
            </button>
          )}
        </div>

        {summary.totalMedian !== null ? (
          <>
            <p className="addon-total-amount">
              <span className="addon-total-num">{formatKrw(summary.totalMedian)}</span>
              <span className="addon-total-sub">
                공개 매칭 {summary.selectedMatchedItems.length}건 중간값 합계
              </span>
            </p>
            {summary.totalMin !== null && summary.totalMax !== null && (
              <p className="addon-total-range">
                선택 항목 종별 최저~최고 합산 범위:{' '}
                <strong>
                  {formatKrw(summary.totalMin)} ~ {formatKrw(summary.totalMax)}
                </strong>
              </p>
            )}
          </>
        ) : (
          <p className="addon-total-empty">
            아래에서 고려 중인 추가 검사를 고르면 심평원 공개 중간값 합계가 표시돼요.
          </p>
        )}

        {summary.selectedExcludedItems.length > 0 && (
          <p className="addon-excluded-notice">
            공개 가격 미확인·항목 불일치{' '}
            <strong>{summary.selectedExcludedItems.length}건</strong>(
            {summary.selectedExcludedItems.map((i) => i.phoneLabel).join(', ')})은 0원으로 처리하지
            않고 합산에서 제외했습니다. 병원 전화 질문에는 자동으로 포함됩니다.
          </p>
        )}

        <p className="addon-disclaimer">{HIRA_ESTIMATE_DISCLAIMER}</p>
      </div>

      {/* 주요 공개 매칭 항목 5종 (바로 토글) */}
      <div className="addon-list">{featuredMatched.map(renderItemRow)}</div>

      {/* 나머지 공개 매칭 항목 5종 (접이식) */}
      <details className="sub-details addon-sub-details">
        <summary>
          <span>나머지 심평원 공개 매칭 검사 {extraMatched.length}종 더 보기</span>
          <span className="summary-right">
            {extraSelectedCount > 0 ? `${extraSelectedCount}건 선택` : '열기'}
            <span className="chev" aria-hidden="true" />
          </span>
        </summary>
        <div className="addon-list" style={{ marginTop: 10 }}>
          {extraMatched.map(renderItemRow)}
        </div>
      </details>

      {/* 공개 대상 아님 / 검사 종류 불일치 항목 5종 (접이식, 합산 제외 투명 공개) */}
      <details className="sub-details addon-sub-details">
        <summary>
          <span>공개 가격 미확인 · 합산 제외 항목 {excludedItems.length}종 보기</span>
          <span className="summary-right">
            {excludedSelectedCount > 0 ? `${excludedSelectedCount}건 전화 문의` : '합산 제외'}
            <span className="chev" aria-hidden="true" />
          </span>
        </summary>
        <p className="field-hint" style={{ marginTop: 8 }}>
          아래 항목은 HIRA 2024년 비급여 공개 623항목에 없거나 검사 종류가 달라(예: 검사비와
          진정비 구분) 0원 취급 및 합산에서 제외했습니다. 체크하면 병원 전화 질문 문구에만
          반영됩니다.
        </p>
        <div className="addon-list" style={{ marginTop: 10 }}>
          {excludedItems.map(renderItemRow)}
        </div>
      </details>

      {/* 출처 · 집계 기준 · 코드 근거 (접이식) */}
      <details className="sub-details addon-sub-details">
        <summary>
          <span>심평원 비급여 출처 · 집계 정의 · 항목 코드({matchedTotalCount}종) 근거</span>
          <span className="summary-right">
            근거 보기
            <span className="chev" aria-hidden="true" />
          </span>
        </summary>
        <div className="addon-source-box">
          <p className="evidence-line">
            <strong>공식 출처:</strong> {HIRA_SNAPSHOT.source.org}{' '}
            <a
              href={HIRA_SNAPSHOT.source.sourceUrl}
              target="_blank"
              rel="noopener noreferrer"
            >
              {HIRA_SNAPSHOT.source.title} ↗
            </a>{' '}
            ({HIRA_SNAPSHOT.source.approvalNo} · {HIRA_SNAPSHOT.source.notice})
          </p>
          <p className="evidence-line">
            <strong>기준 기간 · 범위:</strong> 보고기준 {HIRA_SNAPSHOT.source.reportPeriod}(공표{' '}
            {HIRA_SNAPSHOT.source.publishedDate}) · {HIRA_SNAPSHOT.source.scopeRegion}{' '}
            {HIRA_SNAPSHOT.source.scopeInstitutions}
          </p>
          <p className="evidence-line">
            <strong>집계 정의:</strong> 중간금액은 {HIRA_SNAPSHOT.source.definitions.median},
            최저·최고금액은 각 종별 제출 금액의 최소·최댓값입니다. (GenRank 단어 검사 측정 주{' '}
            {weekRangeLabel} ·{' '}
            <a href={genrankUrl} target="_blank" rel="noopener noreferrer">
              GenRank 원문 ↗
            </a>
            )
          </p>
          <p className="evidence-line" style={{ marginBottom: 0 }}>
            <strong>공공데이터포털 연계:</strong>{' '}
            <a
              href={HIRA_SNAPSHOT.source.openApiPortalUrl}
              target="_blank"
              rel="noopener noreferrer"
            >
              비급여진료비정보조회서비스 (data.go.kr/15001700) ↗
            </a>{' '}
            (현재 화면은 인증키 없는 공식 공개 통계표 스냅샷 사용)
          </p>
        </div>
      </details>
    </section>
  );
}
