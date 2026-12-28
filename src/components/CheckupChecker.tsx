'use client';

import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { FamilyChecklist } from '@/components/FamilyChecklist';
import type { FamilyMember } from '@/lib/family-store';
import {
  MAX_BIRTH_YEAR,
  MIN_BIRTH_YEAR,
  NHIS_CALL_CENTER,
  buildIcsContent,
  buildPhoneScript,
  evaluateCheckup2027,
  type Sex,
} from '@/lib/checkup-rules';
import { buildShareQuery, parseShareQuery } from '@/lib/compare';
import type { PaidItemCount } from '@/lib/answers-data';
import { ItemEvidence, type EvidenceBundle } from '@/components/ItemEvidence';
import { AddonCostCalculator } from '@/components/AddonCostCalculator';
import type { HiraLiveReadiness } from '@/lib/hira-api';
import {
  ADDON_COST_CATALOG,
  DEFAULT_HIRA_TIER,
  DEFAULT_SELECTED_ADDON_IDS,
  calculateAddonCostSummary,
  type HiraTierKey,
} from '@/lib/hira-nonpayment';

const nameList = (items: { name: string }[]) =>
  items.map((item) => item.name).join(', ') || '없음';

interface CheckupCheckerProps {
  paidItemCounts: PaidItemCount[];
  totalAnswers: number;
  genrankUrl: string;
  weekRangeLabel: string;
  paidItemLinks: Record<string, string>;
  evidence: EvidenceBundle;
  hiraReadiness: HiraLiveReadiness;
  afterResults?: ReactNode;
}

const YEAR_PRESETS = [
  { year: 1987, label: '1987 (40세)' },
  { year: 1986, label: '1986 (41세)' },
  { year: 1977, label: '1977 (50세)' },
  { year: 1973, label: '1973 (54세)' },
  { year: 1961, label: '1961 (66세)' },
] as const;

const MONTHS_2027 = [
  { value: 2, label: '2027년 2월 (비수기 추천)' },
  { value: 3, label: '2027년 3월 (비수기 추천)' },
  { value: 4, label: '2027년 4월 (비수기 추천)' },
  { value: 5, label: '2027년 5월' },
  { value: 6, label: '2027년 6월' },
  { value: 7, label: '2027년 7월' },
  { value: 8, label: '2027년 8월' },
  { value: 9, label: '2027년 9월' },
  { value: 10, label: '2027년 10월 (혼잡 시작)' },
  { value: 11, label: '2027년 11월 (연말 혼잡)' },
  { value: 12, label: '2027년 12월 (마감 주의)' },
  { value: 1, label: '2027년 1월' },
] as const;

export function CheckupChecker({
  paidItemCounts,
  totalAnswers,
  genrankUrl,
  weekRangeLabel,
  paidItemLinks,
  evidence,
  hiraReadiness,
  afterResults,
}: CheckupCheckerProps) {
  const [birthYear, setBirthYear] = useState<number>(1977);
  const [birthYearText, setBirthYearText] = useState<string>('1977');
  const [sex, setSex] = useState<Sex>('female');
  const [isNonOfficeWorker, setIsNonOfficeWorker] = useState<boolean>(false);
  const [isHighRiskLiverOrLung, setIsHighRiskLiverOrLung] = useState<boolean>(false);
  const [revealed, setRevealed] = useState(true);
  const [icsMonth, setIcsMonth] = useState<number>(3);
  const [copyMessage, setCopyMessage] = useState<string>('');
  const [heroCopyMessage, setHeroCopyMessage] = useState<string>('');
  const [icsMessage, setIcsMessage] = useState<string>('');
  const phoneSectionRef = useRef<HTMLElement | null>(null);
  const [compareOn, setCompareOn] = useState(false);
  const [yearB, setYearB] = useState<number>(1961);
  const [yearBText, setYearBText] = useState<string>('1961');
  const [sexB, setSexB] = useState<Sex>('female');
  const [shareMessage, setShareMessage] = useState<string>('');
  const [hiraTier, setHiraTier] = useState<HiraTierKey>(DEFAULT_HIRA_TIER);
  const [selectedAddonIds, setSelectedAddonIds] = useState<Set<string>>(
    () => new Set(DEFAULT_SELECTED_ADDON_IDS)
  );

  const isYearValid =
    /^\d{4}$/.test(birthYearText) &&
    Number(birthYearText) >= MIN_BIRTH_YEAR &&
    Number(birthYearText) <= MAX_BIRTH_YEAR;

  const extraActiveCount = (isNonOfficeWorker ? 1 : 0) + (isHighRiskLiverOrLung ? 1 : 0);

  const input = useMemo(
    () => ({
      birthYear,
      sex,
      isNonOfficeWorker,
      isHighRiskLiverOrLung,
    }),
    [birthYear, sex, isNonOfficeWorker, isHighRiskLiverOrLung]
  );

  const evaluation = useMemo(() => evaluateCheckup2027(input), [input]);
  const evaluationB = useMemo(
    () =>
      evaluateCheckup2027({
        birthYear: yearB,
        sex: sexB,
        isNonOfficeWorker: false,
        isHighRiskLiverOrLung: false,
      }),
    [yearB, sexB]
  );
  const commonNames = useMemo(() => {
    const idsB = new Set(
      [...evaluationB.freeItems, ...evaluationB.copay10Items].map((item) => item.id)
    );
    return [...evaluation.freeItems, ...evaluation.copay10Items]
      .filter((item) => idsB.has(item.id))
      .map((item) => item.name);
  }, [evaluation, evaluationB]);
  const addonSummary = useMemo(
    () => calculateAddonCostSummary(selectedAddonIds, hiraTier),
    [selectedAddonIds, hiraTier]
  );
  const selectedAddonItems = useMemo(
    () => ADDON_COST_CATALOG.filter((item) => selectedAddonIds.has(item.id)),
    [selectedAddonIds]
  );
  const phoneScript = useMemo(
    () => buildPhoneScript(input, evaluation, addonSummary.phoneAddonLabels),
    [input, evaluation, addonSummary.phoneAddonLabels]
  );

  function handleToggleAddon(id: string) {
    setSelectedAddonIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
    setCopyMessage('');
    setHeroCopyMessage('');
  }

  function handleResetAddons() {
    setSelectedAddonIds(new Set());
    setCopyMessage('');
    setHeroCopyMessage('');
  }

  function scrollAndFocusSection(el: HTMLElement | null) {
    if (!el) return;
    el.scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth', block: 'start' });
    el.focus({ preventScroll: true });
  }

  function handleJumpToPhoneScript() {
    scrollAndFocusSection(phoneSectionRef.current);
  }

  function handleJumpToAddons() {
    scrollAndFocusSection(document.getElementById('addon-cost-section'));
  }

  const highlightedAddonIds = useMemo(() => {
    const set = new Set<string>();
    if (evaluation.copay10Items.some((i) => i.id === 'cancer-stomach')) {
      set.add('sleep-gastro');
    }
    if (evaluation.freeItems.some((i) => i.id === 'cancer-colorectal')) {
      set.add('colonoscopy-exam');
    }
    if (evaluation.copay10Items.some((i) => i.id === 'cancer-breast')) {
      set.add('us-breast');
    }
    if (!evaluation.copay10Items.some((i) => i.id === 'cancer-lung')) {
      set.add('low-dose-chest-ct-exam');
    }
    return set;
  }, [evaluation]);

  function applyYear(nextYear: number) {
    const clamped = Math.min(MAX_BIRTH_YEAR, Math.max(MIN_BIRTH_YEAR, nextYear));
    setBirthYear(clamped);
    setBirthYearText(String(clamped));
    setCopyMessage('');
    setHeroCopyMessage('');
  }

  function handleYearInputChange(raw: string) {
    const digitsOnly = raw.replace(/[^\d]/g, '').slice(0, 4);
    setBirthYearText(digitsOnly);
    if (digitsOnly.length === 4) {
      const parsed = Number(digitsOnly);
      if (parsed >= MIN_BIRTH_YEAR && parsed <= MAX_BIRTH_YEAR) {
        setBirthYear(parsed);
        setCopyMessage('');
        setHeroCopyMessage('');
      }
    }
  }

  function handleYearBlur() {
    if (!isYearValid) {
      setBirthYearText(String(birthYear));
    }
  }

  async function copyText(text: string): Promise<boolean> {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(text);
      } else {
        const ta = document.createElement('textarea');
        ta.value = text;
        ta.setAttribute('readonly', '');
        ta.style.position = 'fixed';
        ta.style.left = '-9999px';
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        document.body.removeChild(ta);
      }
      return true;
    } catch {
      return false;
    }
  }

  async function handleCopyScript() {
    const ok = await copyText(phoneScript);
    const addonNote =
      selectedAddonItems.length > 0 ? ` (추가 검사 ${selectedAddonItems.length}건 포함)` : '';
    setCopyMessage(
      ok
        ? `전화 질문을 복사했어요.${addonNote}`
        : '자동 복사가 막혀 있어요. 위 문장을 길게 눌러 복사해 주세요.'
    );
  }

  async function handleCopyScriptFromHero() {
    const ok = await copyText(phoneScript);
    const addonNote =
      selectedAddonItems.length > 0 ? ` (추가 검사 ${selectedAddonItems.length}건 포함)` : '';
    setHeroCopyMessage(
      ok
        ? `전화 질문을 복사했어요.${addonNote}`
        : '자동 복사가 막혀 있어요. 아래 전화 질문 보기에서 직접 복사해 주세요.'
    );
  }

  function handleYearBChange(raw: string) {
    const digitsOnly = raw.replace(/[^\d]/g, '').slice(0, 4);
    setYearBText(digitsOnly);
    const parsed = Number(digitsOnly);
    if (digitsOnly.length === 4 && parsed >= MIN_BIRTH_YEAR && parsed <= MAX_BIRTH_YEAR) {
      setYearB(parsed);
      setShareMessage('');
    }
  }

  async function handleShareCompare() {
    const url = `${window.location.origin}${window.location.pathname}${buildShareQuery(
      { birthYear, sex },
      { birthYear: yearB, sex: sexB }
    )}`;
    setShareMessage(
      (await copyText(url))
        ? '비교 링크를 복사했어요. 두 사람의 출생연도·성별이 담겨 있으니 믿는 분에게만 보내세요.'
        : `자동 복사가 막혀 있어요. 직접 복사해 주세요: ${url}`
    );
  }

  useEffect(() => {
    const { a, b } = parseShareQuery(window.location.search);
    if (!a || !b) return;
    setBirthYear(a.birthYear);
    setBirthYearText(String(a.birthYear));
    setSex(a.sex);
    setYearB(b.birthYear);
    setYearBText(String(b.birthYear));
    setSexB(b.sex);
    setCompareOn(true);
    setRevealed(true);
  }, []);

  function saveIcsFile(content: string, filename: string) {
    const blob = new Blob([content], { type: 'text/calendar;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  function handleDownloadIcs() {
    saveIcsFile(
      buildIcsContent(input, evaluation, icsMonth, '', addonSummary.phoneAddonLabels),
      `2027-checkup-${String(icsMonth).padStart(2, '0')}.ics`
    );
    setIcsMessage(
      `2027년 ${icsMonth}월 15일 일정 파일(.ics)을 받았어요. 파일을 열면 캘린더에 등록됩니다.`
    );
  }

  function handleFamilyIcs(member: FamilyMember) {
    const memberInput = {
      birthYear: member.birthYear,
      sex: member.sex,
      isNonOfficeWorker: false,
      isHighRiskLiverOrLung: false,
    };
    saveIcsFile(
      buildIcsContent(memberInput, evaluateCheckup2027(memberInput), icsMonth, member.nickname),
      `2027-checkup-${member.birthYear}${member.sex === 'female' ? 'f' : 'm'}.ics`
    );
  }

  function loadPerson(member: FamilyMember) {
    applyYear(member.birthYear);
    setSex(member.sex);
    setRevealed(true);
  }

  function loadPair(a: FamilyMember, b: FamilyMember) {
    loadPerson(a);
    setYearB(b.birthYear);
    setYearBText(String(b.birthYear));
    setSexB(b.sex);
    setCompareOn(true);
  }

  const eligibleTotal = evaluation.freeItems.length + evaluation.copay10Items.length;

  return (
    <section className="checkup-workspace" aria-label="2027년 검진 대상 판별기">
      {/* 1. 최소 입력 카드: 출생연도 4자리 + 성별 2개만 상시 노출 */}
      <div className="checker-form">
        <div className="form-grid">
          <div className="field-group">
            <div className="field-label-row">
              <label htmlFor="birth-year-input" className="field-label">
                출생연도
              </label>
              <span
                id="birth-year-hint"
                className={`age-pill${evaluation.isOddBirthYear ? '' : ' is-even'}`}
              >
                {isYearValid
                  ? `2027년 ${evaluation.age}세 · ${evaluation.isOddBirthYear ? '홀수년 대상' : '짝수년'}`
                  : `${MIN_BIRTH_YEAR}~${MAX_BIRTH_YEAR}`}
              </span>
            </div>
            <div className="year-row">
              <button
                type="button"
                className="year-step-btn"
                onClick={() => applyYear(birthYear - 1)}
                aria-label="출생연도 1년 줄이기"
              >
                −
              </button>
              <input
                id="birth-year-input"
                type="text"
                inputMode="numeric"
                pattern="[0-9]*"
                maxLength={4}
                className="year-input"
                value={birthYearText}
                onChange={(e) => handleYearInputChange(e.target.value)}
                onBlur={handleYearBlur}
                aria-describedby="birth-year-hint"
                aria-invalid={!isYearValid}
              />
              <button
                type="button"
                className="year-step-btn"
                onClick={() => applyYear(birthYear + 1)}
                aria-label="출생연도 1년 늘리기"
              >
                +
              </button>
            </div>
          </div>

          <fieldset className="sex-fieldset">
            <legend className="field-label">성별</legend>
            <div className="sex-options">
              <label className={`sex-option${sex === 'female' ? ' selected' : ''}`}>
                <input
                  type="radio"
                  name="sex"
                  value="female"
                  checked={sex === 'female'}
                  onChange={() => {
                    setSex('female');
                    setCopyMessage('');
                    setHeroCopyMessage('');
                  }}
                />
                여성
              </label>
              <label className={`sex-option${sex === 'male' ? ' selected' : ''}`}>
                <input
                  type="radio"
                  name="sex"
                  value="male"
                  checked={sex === 'male'}
                  onChange={() => {
                    setSex('male');
                    setCopyMessage('');
                    setHeroCopyMessage('');
                  }}
                />
                남성
              </label>
            </div>
          </fieldset>
        </div>

        {/* 빠른 선택·비사무직·고위험군은 필요할 때만 열기 */}
        <details className="form-extra-details">
          <summary className="form-extra-summary">
            <span>빠른 연도 · 비사무직·고위험군 조건</span>
            <span className="summary-right">
              {extraActiveCount > 0 ? `${extraActiveCount}개 적용` : '선택'}
              <span className="chev" aria-hidden="true" />
            </span>
          </summary>
          <div className="form-extra-body">
            <div className="preset-row" role="group" aria-label="출생연도 빠른 선택">
              {YEAR_PRESETS.map((preset) => (
                <button
                  key={preset.year}
                  type="button"
                  className="preset-chip"
                  aria-pressed={birthYear === preset.year}
                  onClick={() => applyYear(preset.year)}
                >
                  {preset.label}
                </button>
              ))}
            </div>
            <div className="checks-grid">
              <label
                htmlFor="check-non-office"
                className={`check-card${isNonOfficeWorker ? ' checked' : ''}`}
              >
                <input
                  id="check-non-office"
                  type="checkbox"
                  checked={isNonOfficeWorker}
                  onChange={(e) => setIsNonOfficeWorker(e.target.checked)}
                />
                <span>
                  <span className="check-title">비사무직 직장가입자</span>
                  <span className="check-desc">짝수년이어도 일반검진 매년 0원</span>
                </span>
              </label>

              <label
                htmlFor="check-high-risk"
                className={`check-card${isHighRiskLiverOrLung ? ' checked' : ''}`}
              >
                <input
                  id="check-high-risk"
                  type="checkbox"
                  checked={isHighRiskLiverOrLung}
                  onChange={(e) => setIsHighRiskLiverOrLung(e.target.checked)}
                />
                <span>
                  <span className="check-title">간·폐암 고위험군</span>
                  <span className="check-desc">간암(6개월)·폐암(54~74세 홀수년) 반영</span>
                </span>
              </label>
            </div>
          </div>
        </details>

        {!revealed && (
          <button
            type="button"
            className="btn-primary btn-full"
            style={{ marginTop: 14 }}
            onClick={() => setRevealed(true)}
          >
            2027년 내 검진 확인하기
          </button>
        )}
      </div>

      {revealed && (
        <>
          {/* 2. 첫 화면에 바로 보이는 핵심 결과 요약 카드 + 전화 질문 즉시 CTA */}
          <section className="result-hero-card" aria-label="2027년 검진 결과 요약">
            <div className="result-hero-meta">
              <span>
                {evaluation.birthYear}년생 {evaluation.sex === 'female' ? '여성' : '남성'} ({evaluation.age}세)
              </span>
              <span>2027년 국가건강검진</span>
            </div>
            <p className="result-hero-headline" aria-live="polite">
              {eligibleTotal > 0 ? (
                <>
                  <span className="accent-num">0원 {evaluation.freeItems.length}건</span> · 10%{' '}
                  {evaluation.copay10Items.length}건 대상
                </>
              ) : (
                '2027년 정기 대상 항목이 없어요'
              )}
            </p>
            <div className="kpi-trio">
              <a href="#bucket-free-heading" className="kpi-tile is-free">
                <span className="kpi-label">0원 무료</span>
                <span className="kpi-num">{evaluation.freeItems.length}건</span>
              </a>
              <a href="#bucket-copay-heading" className="kpi-tile is-copay">
                <span className="kpi-label">10% 부담</span>
                <span className="kpi-num">{evaluation.copay10Items.length}건</span>
              </a>
              <a href="#bucket-ineligible-heading" className="kpi-tile">
                <span className="kpi-label">올해 제외</span>
                <span className="kpi-num">{evaluation.notEligibleItems.length}건</span>
              </a>
            </div>

            <p className="field-hint next-action-hint">2026년 12월 확인 기준 · 최종 대상과 비용은 공단·병원 확인</p>
            <div className="hero-cta-row">
              <button
                type="button"
                className="btn-primary hero-cta-btn"
                onClick={handleCopyScriptFromHero}
              >
                전화 질문 바로 복사
              </button>
              <a
                href="#phone-action-section"
                className="btn-secondary hero-cta-btn"
                onClick={(e) => {
                  e.preventDefault();
                  handleJumpToPhoneScript();
                }}
              >
                전화 질문 보기 ({selectedAddonItems.length}건)
              </a>
            </div>
            {heroCopyMessage && (
              <p className="copy-feedback hero-copy-feedback" role="status" aria-live="polite">
                {heroCopyMessage}
              </p>
            )}
          </section>

          {/* 3. 항목별 3분류 카드 (제목 + 0원/10% 칩 + 1줄 요약 + 접이식 AI 대조) */}
          <div className="buckets-grid">
            {/* 0원 */}
            <article className="bucket bucket-free" aria-labelledby="bucket-free-heading">
              <div className="bucket-header">
                <div className="bucket-title-group">
                  <span className="bucket-icon" aria-hidden="true">
                    <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                      <path
                        d="M3.5 8.5L6.5 11.5L12.5 4.5"
                        stroke="currentColor"
                        strokeWidth="2.2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                  </span>
                  <h2 id="bucket-free-heading" className="bucket-title">
                    돈 안 내는 검진
                  </h2>
                </div>
                <span className="bucket-count">{evaluation.freeItems.length}건</span>
              </div>

              {evaluation.freeItems.length > 0 ? (
                <ul className="item-list">
                  {evaluation.freeItems.map((item) => (
                    <li key={item.id} className="item-card">
                      <div className="item-head">
                        <span className="item-name-wrap">
                          <span className="item-name">{item.name}</span>
                          <span className="cost-chip cost-chip-free">0원</span>
                        </span>
                        <span className="item-cycle">{item.cycleLabel}</span>
                      </div>
                      <p className="item-detail">{item.detail}</p>
                      <ItemEvidence
                        itemId={item.id}
                        itemName={item.name}
                        bucket="free"
                        age={evaluation.age}
                        bundle={evidence}
                      />
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="empty-note">2027년 0원 정기 검진 대상이 없어요.</p>
              )}

              {evaluation.generalEligible && (
                <details className="sub-details">
                  <summary>
                    <span>
                      일반검진 공통 11개
                      {evaluation.generalExtraItems.length > 0
                        ? ` · 추가 ${evaluation.generalExtraItems.length}개`
                        : ''}{' '}
                      보기
                    </span>
                    <span className="chev" aria-hidden="true" />
                  </summary>
                  <div className="common-tests-box">
                    <p className="common-tests-title">일반건강검진 공통 검사 (11개)</p>
                    <ul className="tag-list">
                      {evaluation.commonTests.map((testName) => (
                        <li key={testName} className="tag">
                          {testName}
                        </li>
                      ))}
                    </ul>
                  </div>

                  {evaluation.generalExtraItems.length > 0 && (
                    <div className="common-tests-box">
                      <p className="common-tests-title">
                        성·연령 추가 항목 ({evaluation.generalExtraItems.length}개)
                      </p>
                      <ul className="item-list">
                        {evaluation.generalExtraItems.map((extra) => (
                          <li key={extra.id} className="item-card">
                            <div className="item-head">
                              <span className="item-name">{extra.name}</span>
                              <span className="item-cycle">{extra.cycleLabel}</span>
                            </div>
                            <p className="item-detail">{extra.detail}</p>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  <p className="inline-note">{evaluation.dyslipidemiaNote}</p>
                </details>
              )}
            </article>

            {/* 10% */}
            <article className="bucket bucket-copay" aria-labelledby="bucket-copay-heading">
              <div className="bucket-header">
                <div className="bucket-title-group">
                  <span className="bucket-icon" aria-hidden="true">
                    <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                      <circle cx="8" cy="8" r="5.5" stroke="currentColor" strokeWidth="2" />
                    </svg>
                  </span>
                  <h2 id="bucket-copay-heading" className="bucket-title">
                    10% 본인부담 암검진
                  </h2>
                </div>
                <span className="bucket-count">{evaluation.copay10Items.length}건</span>
              </div>

              {evaluation.copay10Items.length > 0 ? (
                <ul className="item-list">
                  {evaluation.copay10Items.map((item) => (
                    <li key={item.id} className="item-card">
                      <div className="item-head">
                        <span className="item-name-wrap">
                          <span className="item-name">{item.name}</span>
                          <span className="cost-chip cost-chip-copay">10%</span>
                        </span>
                        <span className="item-cycle">{item.cycleLabel}</span>
                      </div>
                      <p className="item-detail">{item.detail}</p>
                      <ItemEvidence
                        itemId={item.id}
                        itemName={item.name}
                        bucket="copay10"
                        age={evaluation.age}
                        bundle={evidence}
                      />
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="empty-note">
                  2027년 10% 암검진 대상이 없어요. (위·유방암 40세↑ 홀수년, 간·폐암 고위험군)
                </p>
              )}

              <p className="inline-note">{evaluation.copayExemptionNote}</p>
            </article>

            {/* 올해 대상 아님 (접기 기본) */}
            <article
              className="bucket bucket-ineligible"
              aria-labelledby="bucket-ineligible-heading"
            >
              <details className="ineligible-details">
                <summary>
                  <span className="bucket-title-group">
                    <span className="bucket-icon" aria-hidden="true">
                      <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                        <path
                          d="M4 8H12"
                          stroke="currentColor"
                          strokeWidth="2.2"
                          strokeLinecap="round"
                        />
                      </svg>
                    </span>
                    <h2 id="bucket-ineligible-heading" className="bucket-title">
                      2027년 대상 아님
                    </h2>
                  </span>
                  <span className="summary-right">
                    <span className="bucket-count">{evaluation.notEligibleItems.length}건</span>
                    <span className="chev" aria-hidden="true" />
                  </span>
                </summary>

                {evaluation.notEligibleItems.length > 0 ? (
                  <ul className="item-list">
                    {evaluation.notEligibleItems.map((item) => (
                      <li key={item.id} className="item-card item-crossed">
                        <div className="item-head">
                          <span className="item-name-wrap">
                            <span className="item-name">{item.name}</span>
                            <span className="cost-chip cost-chip-off">제외</span>
                          </span>
                          <span className="item-cycle">{item.cycleLabel}</span>
                        </div>
                        <p className="item-reason">{item.reason}</p>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="empty-note" style={{ marginTop: 12 }}>
                    일반건강검진과 6대 암검진 모두 2027년 대상에 포함되었어요.
                  </p>
                )}
              </details>
            </article>
          </div>

          {/* 4. 심평원 비급여 API 연동 준비 × GenRank 추천 추가 검사 확인 질문 */}
          <AddonCostCalculator
            readiness={hiraReadiness}
            tier={hiraTier}
            onTierChange={setHiraTier}
            selectedIds={selectedAddonIds}
            onToggleItem={handleToggleAddon}
            onResetSelection={handleResetAddons}
            onJumpToPhoneScript={handleJumpToPhoneScript}
            summary={addonSummary}
            paidItemCounts={paidItemCounts}
            paidItemLinks={paidItemLinks}
            totalAnswers={totalAnswers}
            genrankUrl={genrankUrl}
            weekRangeLabel={weekRangeLabel}
            highlightedAddonIds={highlightedAddonIds}
          />

          {/* 5. 고시 판정 다음: AI 답 근거 막대 차트 */}
          {afterResults}

          {/* 6. 섹션별 단일 핵심 행동: 병원 전화 질문 복사 (선택된 추가 검사 1:1 반영) */}
          <section
            id="phone-action-section"
            ref={phoneSectionRef}
            tabIndex={-1}
            className="action-panel"
            aria-labelledby="phone-action-heading"
          >
            <h2 id="phone-action-heading">병원 예약 전화할 때 이렇게 물어보세요</h2>
            <p className="field-hint">
              지금 입력한 2027년 조건과 선택한 추가 검사({selectedAddonItems.length}건)가 아래 문장에
              1:1로 반영돼요. 브라우저 안에서만 만들어집니다.
            </p>

            <div className="script-addon-bar" aria-live="polite">
              <div className="script-addon-head">
                <span className="script-addon-label">
                  {selectedAddonItems.length > 0
                    ? `포함된 추가 검사 ${selectedAddonItems.length}건`
                    : '선택한 추가 검사 없음 (국가검진 기본 질문만 포함)'}
                </span>
                <a
                  href="#addon-cost-section"
                  className="addon-jump-link"
                  onClick={(e) => {
                    e.preventDefault();
                    handleJumpToAddons();
                  }}
                >
                  {selectedAddonItems.length > 0 ? '항목 변경 ↑' : '추가 검사 고르기 ↑'}
                </a>
              </div>
              {selectedAddonItems.length > 0 && (
                <ul className="script-addon-chips" aria-label="전화 질문에 포함된 추가 검사 목록">
                  {selectedAddonItems.map((item, idx) => (
                    <li key={item.id}>
                      <button
                        type="button"
                        className="script-addon-chip"
                        onClick={() => handleToggleAddon(item.id)}
                        aria-label={`${item.phoneLabel} 전화 질문에서 빼기`}
                      >
                        <span>
                          {idx + 1}. {item.phoneLabel}
                        </span>
                        <span className="script-addon-remove" aria-hidden="true">
                          ×
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="script-box" aria-live="polite">
              {phoneScript}
            </div>
            <button type="button" className="btn-primary btn-full" onClick={handleCopyScript}>
              전화 질문 복사하기
            </button>
            {copyMessage && (
              <p className="copy-feedback" role="status" aria-live="polite" style={{ margin: '10px 0 0' }}>
                {copyMessage}
              </p>
            )}
          </section>

          {/* 6. 2027년 캘린더 일정 저장 & 공단 전화 */}
          <section className="action-panel" aria-labelledby="schedule-action-heading">
            <h2 id="schedule-action-heading">2027년 검진 일정 알림 · 공단 확인</h2>
            <div className="action-row" style={{ marginTop: 10 }}>
              <label htmlFor="ics-month-select" className="skip-link">
                알림 받을 달
              </label>
              <select
                id="ics-month-select"
                className="month-select"
                value={icsMonth}
                onChange={(e) => {
                  setIcsMonth(Number(e.target.value));
                  setIcsMessage('');
                }}
              >
                {MONTHS_2027.map((m) => (
                  <option key={m.value} value={m.value}>
                    {m.label}
                  </option>
                ))}
              </select>
              <button type="button" className="btn-primary" onClick={handleDownloadIcs}>
                캘린더 저장 (.ics)
              </button>
            </div>
            {icsMessage && (
              <p className="copy-feedback" role="status" aria-live="polite" style={{ margin: '10px 0 0' }}>
                {icsMessage}
              </p>
            )}
            <div className="quick-actions" style={{ marginTop: 12, marginBottom: 0 }}>
              <a href={NHIS_CALL_CENTER.tel} className="btn-secondary">
                공단 대상 조회 전화 {NHIS_CALL_CENTER.display}
              </a>
            </div>
          </section>

          {/* 7. 가족 비교·체크리스트 (접이식, ?a=&b= 공유 링크면 자동 열림) */}
          <details className="family-details" open={compareOn || undefined}>
            <summary>
              <span className="bucket-title">가족 함께 비교 · 검진 체크리스트</span>
              <span className="summary-right">
                {compareOn ? '비교 중' : '열기'}
                <span className="chev" aria-hidden="true" />
              </span>
            </summary>
            <div className="family-details-body">
              <div>
                <button
                  type="button"
                  className="preset-chip"
                  aria-pressed={compareOn}
                  onClick={() => {
                    setCompareOn((on) => !on);
                    setShareMessage('');
                  }}
                >
                  {compareOn ? '가족 비교 끄기' : '+ 부모님·배우자 함께 비교'}
                </button>
              </div>

              {compareOn && (
                <div style={{ display: 'grid', gap: 12 }}>
                  <fieldset className="sex-fieldset">
                    <legend className="field-label">함께 볼 가족 (출생연도 · 성별)</legend>
                    <label htmlFor="birth-year-b" className="skip-link">
                      가족 출생연도
                    </label>
                    <div className="year-row" style={{ marginTop: 8 }}>
                      <button
                        type="button"
                        className="year-step-btn"
                        onClick={() => handleYearBChange(String(Math.max(MIN_BIRTH_YEAR, yearB - 1)))}
                        aria-label="가족 출생연도 1년 줄이기"
                      >
                        −
                      </button>
                      <input
                        id="birth-year-b"
                        type="text"
                        inputMode="numeric"
                        pattern="[0-9]*"
                        maxLength={4}
                        className="year-input"
                        value={yearBText}
                        onChange={(e) => handleYearBChange(e.target.value)}
                        aria-describedby="birth-year-b-hint"
                      />
                      <button
                        type="button"
                        className="year-step-btn"
                        onClick={() => handleYearBChange(String(Math.min(MAX_BIRTH_YEAR, yearB + 1)))}
                        aria-label="가족 출생연도 1년 늘리기"
                      >
                        +
                      </button>
                    </div>
                    <p id="birth-year-b-hint" className="field-hint" style={{ marginTop: 6 }}>
                      가족은 비사무직·고위험군 없이 기본 조건으로 계산해요.
                    </p>
                    <div className="sex-options">
                      <label className={`sex-option${sexB === 'female' ? ' selected' : ''}`}>
                        <input
                          type="radio"
                          name="sex-b"
                          value="female"
                          checked={sexB === 'female'}
                          onChange={() => setSexB('female')}
                        />
                        여성
                      </label>
                      <label className={`sex-option${sexB === 'male' ? ' selected' : ''}`}>
                        <input
                          type="radio"
                          name="sex-b"
                          value="male"
                          checked={sexB === 'male'}
                          onChange={() => setSexB('male')}
                        />
                        남성
                      </label>
                    </div>
                  </fieldset>

                  <div className="buckets-grid" style={{ marginBottom: 0 }}>
                    {[
                      { label: '나', ev: evaluation },
                      { label: '가족', ev: evaluationB },
                    ].map(({ label, ev }) => (
                      <div key={label} className="family-box">
                        <h3 className="family-title">
                          {label}: {ev.birthYear}년생 {ev.sex === 'female' ? '여성' : '남성'} ({ev.age}세)
                        </h3>
                        <p className="item-detail">
                          <strong>0원 {ev.freeItems.length}건</strong> · {nameList(ev.freeItems)}
                        </p>
                        <p className="item-detail">
                          <strong>10% {ev.copay10Items.length}건</strong> · {nameList(ev.copay10Items)}
                        </p>
                      </div>
                    ))}
                  </div>

                  <p className="inline-note" style={{ marginTop: 0 }}>
                    {commonNames.length > 0
                      ? `둘 다 2027년에 받을 수 있는 항목: ${commonNames.join(', ')}`
                      : '2027년에 둘 다 받을 수 있는 항목이 없어요.'}
                  </p>

                  <button type="button" className="btn-primary btn-full" onClick={handleShareCompare}>
                    비교 링크 복사하기
                  </button>
                  {shareMessage && (
                    <p className="copy-feedback" role="status" aria-live="polite" style={{ margin: 0 }}>
                      {shareMessage}
                    </p>
                  )}
                  <p className="field-hint">
                    링크에는 두 사람의 출생연도·성별만 담기며 비사무직·고위험군 체크는 담기지 않습니다.
                  </p>
                </div>
              )}

              <FamilyChecklist
                current={{ birthYear, sex }}
                onLoadOne={loadPerson}
                onLoadPair={loadPair}
                onDownloadIcs={handleFamilyIcs}
              />
            </div>
          </details>
        </>
      )}
    </section>
  );
}
