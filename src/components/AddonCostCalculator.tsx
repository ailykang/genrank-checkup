'use client';

import type { PaidItemCount } from '@/lib/answers-data';
import type { HiraLiveReadiness } from '@/lib/hira-api';
import {
  ADDON_COST_CATALOG,
  HIRA_ESTIMATE_DISCLAIMER,
  HIRA_SNAPSHOT,
  formatKrw,
  getHiraPriceForItem,
  type AddonCostItem,
  type AddonCostSummary,
  type HiraTierKey,
} from '@/lib/hira-nonpayment';

interface AddonCostCalculatorProps {
  readiness: HiraLiveReadiness;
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
  readiness,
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
  const showPrices = readiness.allowPriceDisplay;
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
    const price = showPrices ? getHiraPriceForItem(item, tier) : null;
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
              {showPrices && price && price.median !== null ? (
                <span className="addon-price-med">중간값 {formatKrw(price.median)}</span>
              ) : isExcluded ? (
                <span className="addon-price-excluded">
                  {item.status === 'mismatch' ? '항목 불일치 · 합산 제외' : '비공개 · 합산 제외'}
                </span>
              ) : (
                <span className="addon-price-excluded">병원 비용 확인</span>
              )}
            </span>

            {showPrices && price && price.min !== null && price.max !== null ? (
              <span className="addon-range">
                {summary.tierLabel} 범위 {formatKrw(price.min)} ~ {formatKrw(price.max)} · 코드{' '}
                <code>{item.npayCd}</code>
              </span>
            ) : !isExcluded && item.npayCd ? (
              <span className="addon-range">
                심평원 비급여 코드 <code>{item.npayCd}</code> 연동 준비 · 최신 공식 수치 검증 전
                금액 미표시
              </span>
            ) : (
              <span className="addon-range">{item.mappingNote}</span>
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
          <h2 id="addon-cost-heading">
            {showPrices ? '선택한 추가 검사 예상 자비' : '선택한 추가 검사 비용 확인 질문'}
          </h2>
          <p className="field-hint">
            국가검진은 0원·10%이지만, AI 답 {totalAnswers}편에서 자주 권한 추가 검사는 별도 비급여
            자비가 듭니다. 받을 항목을 고르면 아래 병원 전화 질문에 바로 들어갑니다.
          </p>
        </div>
      </div>

      {/* 최신 공식 API 검증 완료 시에만 종별 가격 전환 바 노출 */}
      {showPrices && (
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
      )}

      {/* 요약 박스: 최신 API 검증 전에는 미검증 비용 숫자 생략 */}
      <div className="addon-summary-box" role="status" aria-live="polite">
        <div className="addon-summary-head">
          <span className="addon-summary-label">
            {showPrices
              ? `${summary.tierLabel} 기준 (전국 ${summary.tierInstitutionCount.toLocaleString('ko-KR')}곳 · 최신 공식 검증)`
              : readiness.statusLabel}
          </span>
          {selectedIds.size > 0 && (
            <button type="button" className="addon-reset-btn" onClick={onResetSelection}>
              선택 초기화
            </button>
          )}
        </div>

        {showPrices ? (
          summary.totalMedian !== null ? (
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
          )
        ) : (
          <>
            <p className="addon-total-empty" style={{ marginTop: 8, marginBottom: 4 }}>
              {selectedIds.size > 0
                ? `병원에 비용 확인할 추가 검사 ${selectedIds.size}건이 전화 질문에 담겼어요.`
                : '고려 중인 추가 검사를 고르면 병원 예약 전화 질문에 바로 담겨요.'}
            </p>
            <p className="addon-disclaimer" style={{ marginTop: 4 }}>
              최신 심평원 비급여 Open API(data.go.kr/15001700) 키 연동·검증 전이므로 미검증 비용
              숫자는 생략했습니다. 실제 비용과 의학적 필요 여부는 예약 병원에서 직접 확인하세요.
            </p>
          </>
        )}

        {showPrices && summary.selectedExcludedItems.length > 0 && (
          <p className="addon-excluded-notice">
            공개 가격 미확인·항목 불일치{' '}
            <strong>{summary.selectedExcludedItems.length}건</strong>(
            {summary.selectedExcludedItems.map((i) => i.phoneLabel).join(', ')})은 0원으로 처리하지
            않고 합산에서 제외했습니다. 병원 전화 질문에는 자동으로 포함됩니다.
          </p>
        )}

        {showPrices && <p className="addon-disclaimer">{HIRA_ESTIMATE_DISCLAIMER}</p>}
      </div>

      {/* 주요 항목 5종 (바로 토글) */}
      <div className="addon-list">{featuredMatched.map(renderItemRow)}</div>

      {/* 나머지 심평원 코드 매핑 항목 5종 (접이식) */}
      <details className="sub-details addon-sub-details">
        <summary>
          <span>추가 검사 항목 {extraMatched.length}종 더 보기</span>
          <span className="summary-right">
            {extraSelectedCount > 0 ? `${extraSelectedCount}건 선택` : '열기'}
            <span className="chev" aria-hidden="true" />
          </span>
        </summary>
        <div className="addon-list" style={{ marginTop: 10 }}>
          {extraMatched.map(renderItemRow)}
        </div>
      </details>

      {/* 공개 대상 아님 / 검사 종류 불일치 항목 5종 (접이식) */}
      <details className="sub-details addon-sub-details">
        <summary>
          <span>비급여 공개 대상 아님 · 항목 불일치 {excludedItems.length}종 보기</span>
          <span className="summary-right">
            {excludedSelectedCount > 0 ? `${excludedSelectedCount}건 전화 문의` : '합산 제외'}
            <span className="chev" aria-hidden="true" />
          </span>
        </summary>
        <p className="field-hint" style={{ marginTop: 8 }}>
          아래 항목은 심평원 비급여 공개 대상에 없거나 검사 종류가 달라(예: 대장내시경 검사비와
          진정비 구분) 금액 합산에서 제외됩니다. 체크하면 병원 전화 질문 문구에 포함됩니다.
        </p>
        <div className="addon-list" style={{ marginTop: 10 }}>
          {excludedItems.map(renderItemRow)}
        </div>
      </details>

      {/* 출처 · API 연동 준비 근거 (접이식) */}
      <details className="sub-details addon-sub-details">
        <summary>
          <span>심평원 비급여 API 연동 준비 · 항목 코드({matchedTotalCount}종) 근거</span>
          <span className="summary-right">
            근거 보기
            <span className="chev" aria-hidden="true" />
          </span>
        </summary>
        <div className="addon-source-box">
          <p className="evidence-line">
            <strong>공식 연동 대상:</strong> 건강보험심사평가원{' '}
            <a href={readiness.portalUrl} target="_blank" rel="noopener noreferrer">
              비급여진료비정보조회서비스 (data.go.kr/15001700) ↗
            </a>{' '}
            · 엔드포인트 <code>{readiness.endpointBase}</code>
          </p>
          <p className="evidence-line">
            <strong>미검증 수치 비노출 원칙:</strong> 서버 환경변수 <code>HIRA_API_KEY</code> 발급
            및 최신 공식 응답 검증 전에는 비용 숫자를 화면에 표시하지 않습니다. (코드 매핑 검증
            기준:{' '}
            <a
              href={HIRA_SNAPSHOT.source.sourceUrl}
              target="_blank"
              rel="noopener noreferrer"
            >
              HIRA {HIRA_SNAPSHOT.source.approvalNo} ↗
            </a>
            )
          </p>
          <p className="evidence-line" style={{ marginBottom: 0 }}>
            <strong>GenRank 단어 검사:</strong> 측정 주 {weekRangeLabel} ·{' '}
            <a href={genrankUrl} target="_blank" rel="noopener noreferrer">
              GenRank 원문 ↗
            </a>
          </p>
        </div>
      </details>
    </section>
  );
}
