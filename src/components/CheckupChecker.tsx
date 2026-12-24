'use client';

import { useEffect, useMemo, useState, type ReactNode } from 'react';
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

const nameList = (items: { name: string }[]) =>
  items.map((item) => item.name).join(', ') || '없음';

interface CheckupCheckerProps {
  paidItemCounts: PaidItemCount[];
  totalAnswers: number;
  /** 홈이 아니라 가장 관련 깊은 질문의 원문 주소(유료 항목에 개수를 센 질문이 없으면 이 주소) */
  genrankUrl: string;
  weekRangeLabel: string;
  /** 유료 항목 key → 그 항목 답이 가장 많은 질문의 원문 주소 */
  paidItemLinks: Record<string, string>;
  /** 판정 카드 안에서 대조할 GenRank 실측(질문별 항목 통계) */
  evidence: EvidenceBundle;
  /** 판정 결과 바로 아래에 끼워 넣을 서버 렌더링 조각(막대 차트) */
  afterResults?: ReactNode;
}

const YEAR_PRESETS = [
  { year: 1987, label: '1987년생 (40세·홀)' },
  { year: 1986, label: '1986년생 (41세·짝)' },
  { year: 1977, label: '1977년생 (50세·홀)' },
  { year: 1973, label: '1973년생 (54세·홀)' },
  { year: 1961, label: '1961년생 (66세·홀)' },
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
  afterResults,
}: CheckupCheckerProps) {
  const [birthYear, setBirthYear] = useState<number>(1977);
  const [birthYearText, setBirthYearText] = useState<string>('1977');
  const [sex, setSex] = useState<Sex>('female');
  const [isNonOfficeWorker, setIsNonOfficeWorker] = useState<boolean>(false);
  const [isHighRiskLiverOrLung, setIsHighRiskLiverOrLung] = useState<boolean>(false);
  // 열자마자 기본 입력(1977년생 여성)의 결과와 GenRank 대조가 보이게 한다. 입력을 바꾸면 즉시 다시 계산된다.
  const [revealed, setRevealed] = useState(true);
  const [icsMonth, setIcsMonth] = useState<number>(3);
  const [copyMessage, setCopyMessage] = useState<string>('');
  const [icsMessage, setIcsMessage] = useState<string>('');
  const [compareOn, setCompareOn] = useState(false);
  const [yearB, setYearB] = useState<number>(1961);
  const [yearBText, setYearBText] = useState<string>('1961');
  const [sexB, setSexB] = useState<Sex>('female');
  const [shareMessage, setShareMessage] = useState<string>('');

  const isYearValid =
    /^\d{4}$/.test(birthYearText) &&
    Number(birthYearText) >= MIN_BIRTH_YEAR &&
    Number(birthYearText) <= MAX_BIRTH_YEAR;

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
  // 가족은 사무직 여부·고위험군을 묻지 않고 기본 조건으로 계산한다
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
  const phoneScript = useMemo(
    () => buildPhoneScript(input, evaluation),
    [input, evaluation]
  );

  const highlightedPaidKeys = useMemo(() => {
    const set = new Set<string>();
    if (evaluation.copay10Items.some((i) => i.id === 'cancer-stomach')) {
      set.add('sleep-endoscopy');
    }
    if (evaluation.freeItems.some((i) => i.id === 'cancer-colorectal')) {
      set.add('colonoscopy-screening');
    }
    if (evaluation.copay10Items.some((i) => i.id === 'cancer-breast')) {
      set.add('ultrasound');
    }
    if (!evaluation.copay10Items.some((i) => i.id === 'cancer-lung')) {
      set.add('low-dose-chest-ct');
    }
    return set;
  }, [evaluation]);

  function applyYear(nextYear: number) {
    const clamped = Math.min(MAX_BIRTH_YEAR, Math.max(MIN_BIRTH_YEAR, nextYear));
    setBirthYear(clamped);
    setBirthYearText(String(clamped));
    setCopyMessage('');
  }

  function handleYearInputChange(raw: string) {
    const digitsOnly = raw.replace(/[^\d]/g, '').slice(0, 4);
    setBirthYearText(digitsOnly);
    if (digitsOnly.length === 4) {
      const parsed = Number(digitsOnly);
      if (parsed >= MIN_BIRTH_YEAR && parsed <= MAX_BIRTH_YEAR) {
        setBirthYear(parsed);
        setCopyMessage('');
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
    setCopyMessage(
      (await copyText(phoneScript))
        ? '전화 질문을 복사했습니다.'
        : '자동 복사가 막혀 있습니다. 위 문장을 길게 눌러 복사해 주세요.'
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
        ? '비교 링크를 복사했습니다. 링크에 두 사람의 출생연도·성별이 들어 있으니 믿는 사람에게만 보내세요.'
        : `자동 복사가 막혀 있습니다. 직접 복사해 주세요: ${url}`
    );
  }

  // 공유 링크(?a=1987f&b=1961f)로 들어오면 두 사람 입력을 채우고 바로 결과를 보여 준다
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
      buildIcsContent(input, evaluation, icsMonth),
      `2027-checkup-${String(icsMonth).padStart(2, '0')}.ics`
    );
    setIcsMessage(
      `2027년 ${icsMonth}월 15일 일정 파일(.ics)을 받았습니다. 파일을 열면 휴대폰·PC 기본 캘린더에 등록됩니다(1주 전 알림).`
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

  return (
    <section aria-label="2027년 검진 대상 판별기">
      <div className="checker-form">
        <div className="form-grid">
          <div className="field-group">
            <label htmlFor="birth-year-input" className="field-label">
              출생연도 (4자리)
            </label>
            <div className="year-row">
              <button
                type="button"
                className="year-step-btn"
                onClick={() => applyYear(birthYear - 1)}
                aria-label="출생연도 1년 줄이기"
              >
                -1년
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
              />
              <button
                type="button"
                className="year-step-btn"
                onClick={() => applyYear(birthYear + 1)}
                aria-label="출생연도 1년 늘리기"
              >
                +1년
              </button>
            </div>
            <p id="birth-year-hint" className="field-hint">
              {isYearValid
                ? `2027년 연 나이 ${evaluation.age}세 · ${evaluation.isOddBirthYear ? '홀수년 출생 (2027년 정기 대상 해)' : '짝수년 출생 (2년 주기 항목은 2028년 대상)'}`
                : `${MIN_BIRTH_YEAR}~${MAX_BIRTH_YEAR} 사이 4자리 숫자를 입력하세요.`}
            </p>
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
                  onChange={() => setSex('female')}
                />
                여성
              </label>
              <label className={`sex-option${sex === 'male' ? ' selected' : ''}`}>
                <input
                  type="radio"
                  name="sex"
                  value="male"
                  checked={sex === 'male'}
                  onChange={() => setSex('male')}
                />
                남성
              </label>
            </div>
            <p className="field-hint" style={{ marginTop: 8 }}>
              유방암·자궁경부암·골밀도 항목을 가르는 기준입니다.
            </p>
          </fieldset>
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
              <span className="check-title">사무직이 아닌 직장가입자</span>
              <span className="check-desc">
                짝수년 출생이어도 일반건강검진은 매년(0원) 대상이 됩니다.
              </span>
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
              <span className="check-desc">
                간암(40세↑ 6개월마다) · 폐암(54~74세 홀수년 2년마다) 대상에 반영됩니다.
              </span>
            </span>
          </label>
        </div>
        <div style={{ marginTop: 16 }}>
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
          <fieldset className="sex-fieldset" style={{ marginTop: 12 }}>
            <legend className="field-label">함께 볼 가족</legend>
            <label htmlFor="birth-year-b" className="skip-link">
              가족 출생연도
            </label>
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
            <p id="birth-year-b-hint" className="field-hint">
              {MIN_BIRTH_YEAR}~{MAX_BIRTH_YEAR} 사이 4자리 출생연도. 가족은 사무직 여부·고위험군을
              묻지 않고 기본 조건으로 계산합니다.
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
        )}
        <FamilyChecklist
          current={{ birthYear, sex }}
          onLoadOne={loadPerson}
          onLoadPair={loadPair}
          onDownloadIcs={handleFamilyIcs}
        />
        {!revealed && (
          <button
            type="button"
            className="btn-primary"
            style={{ width: '100%', marginTop: 16 }}
            onClick={() => setRevealed(true)}
          >
            2027년 내 검진 가르기
          </button>
        )}
      </div>

      {revealed && (
        <>
      {/* Live summary strip */}
      <div className="status-bar" role="status" aria-live="polite">
        <span className="status-bar-main">
          {evaluation.birthYear}년생 ({evaluation.age}세 ·{' '}
          {evaluation.sex === 'female' ? '여성' : '남성'} ·{' '}
          {evaluation.isOddBirthYear ? '홀수년' : '짝수년'}) 2027년 결과
        </span>
        <span className="status-bar-counts">
          0원 {evaluation.freeItems.length}건 · 10% {evaluation.copay10Items.length}건 · 대상 아님{' '}
          {evaluation.notEligibleItems.length}건
        </span>
      </div>

      {compareOn && (
        <section
          className="panel"
          aria-labelledby="compare-heading"
          style={{ marginBottom: 16 }}
        >
          <h2 id="compare-heading">올해 같이 받을 것 · 나와 가족 비교</h2>
          <div className="buckets-grid">
            {[
              { label: '나', ev: evaluation },
              { label: '가족', ev: evaluationB },
            ].map(({ label, ev }) => (
              <article key={label} className="bucket">
                <div className="bucket-header">
                  <h3 className="bucket-title">
                    {label}: {ev.birthYear}년생 ({ev.age}세 ·{' '}
                    {ev.sex === 'female' ? '여성' : '남성'} ·{' '}
                    {ev.isOddBirthYear ? '홀수년' : '짝수년'})
                  </h3>
                </div>
                <p className="item-detail">
                  <strong>0원 {ev.freeItems.length}건</strong> {nameList(ev.freeItems)}
                </p>
                <p className="item-detail">
                  <strong>10% {ev.copay10Items.length}건</strong> {nameList(ev.copay10Items)}
                </p>
                <p className="item-reason">
                  2027년 대상 아님 {ev.notEligibleItems.length}건
                </p>
              </article>
            ))}
          </div>
          <p className="inline-note">
            {commonNames.length > 0
              ? `둘 다 2027년에 받을 수 있는 것: ${commonNames.join(', ')}`
              : '2027년에 둘 다 받을 수 있는 항목이 없습니다. 한 사람씩 확인해 주세요.'}
          </p>
          <div className="action-row">
            <button type="button" className="btn-primary" onClick={handleShareCompare}>
              비교 링크 복사하기
            </button>
            {shareMessage && (
              <span className="copy-feedback" role="status" aria-live="polite">
                {shareMessage}
              </span>
            )}
          </div>
          <p className="field-hint">
            링크에는 두 사람의 출생연도·성별만 담깁니다. 사무직 여부·고위험군 체크는 담기지 않아,
            받는 사람 화면에서는 꺼진 상태로 계산됩니다.
          </p>
        </section>
      )}

      {/* 3 Buckets */}
      <div className="buckets-grid">
        {/* Bucket 1: Free */}
        <article className="bucket bucket-free" aria-labelledby="bucket-free-heading">
          <div className="bucket-header">
            <h2 id="bucket-free-heading" className="bucket-title">
              ① 2027년 돈 안 내는 것 (0원)
            </h2>
            <span className="bucket-count">{evaluation.freeItems.length}건</span>
          </div>

          {evaluation.freeItems.length > 0 ? (
            <ul className="item-list">
              {evaluation.freeItems.map((item) => (
                <li key={item.id} className="item-card">
                  <div className="item-head">
                    <span className="item-name">{item.name}</span>
                    <span className="item-cycle">{item.cycleLabel}</span>
                  </div>
                  <p className="item-detail">{item.detail}</p>
                  <p className="item-reason">{item.reason}</p>
                  <ItemEvidence itemId={item.id} itemName={item.name} bucket="free" age={evaluation.age} bundle={evidence} />
                </li>
              ))}
            </ul>
          ) : (
            <p className="empty-note">
              2027년에 본인부담 0원으로 해당되는 정기 검진이 없습니다.
            </p>
          )}

          {evaluation.generalEligible && (
            <>
              <div className="common-tests-box">
                <p className="common-tests-title">일반건강검진 공통 검사 (11개 항목)</p>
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
                    일반건강검진 성·연령 추가 항목 ({evaluation.generalExtraItems.length}개)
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
            </>
          )}
        </article>

        {/* Bucket 2: 10% Copay */}
        <article className="bucket bucket-copay" aria-labelledby="bucket-copay-heading">
          <div className="bucket-header">
            <h2 id="bucket-copay-heading" className="bucket-title">
              ② 2027년 10% 내는 것 (암검진)
            </h2>
            <span className="bucket-count">{evaluation.copay10Items.length}건</span>
          </div>

          {evaluation.copay10Items.length > 0 ? (
            <ul className="item-list">
              {evaluation.copay10Items.map((item) => (
                <li key={item.id} className="item-card">
                  <div className="item-head">
                    <span className="item-name">{item.name}</span>
                    <span className="item-cycle">{item.cycleLabel}</span>
                  </div>
                  <p className="item-detail">{item.detail}</p>
                  <p className="item-reason">{item.reason}</p>
                  <ItemEvidence itemId={item.id} itemName={item.name} bucket="copay10" age={evaluation.age} bundle={evidence} />
                </li>
              ))}
            </ul>
          ) : (
            <p className="empty-note">
              2027년에 본인부담 10% 암검진 대상이 없습니다. (위암·유방암은 40세 이상 홀수년,
              간암은 40세 이상 고위험군, 폐암은 54~74세 고위험군 홀수년 대상)
            </p>
          )}

          <p className="inline-note">{evaluation.copayExemptionNote}</p>
        </article>

        {/* Bucket 3: Not Eligible (Crossed out) */}
        <article
          className="bucket bucket-ineligible"
          aria-labelledby="bucket-ineligible-heading"
        >
          <div className="bucket-header">
            <h2 id="bucket-ineligible-heading" className="bucket-title">
              ③ 2027년에는 대상이 아닌 것 (취소선으로 제외됨)
            </h2>
            <span className="bucket-count">{evaluation.notEligibleItems.length}건</span>
          </div>

          {evaluation.notEligibleItems.length > 0 ? (
            <ul className="item-list">
              {evaluation.notEligibleItems.map((item) => (
                <li key={item.id} className="item-card item-crossed">
                  <div className="item-head">
                    <span className="item-name">{item.name}</span>
                    <span className="item-cycle">{item.cycleLabel}</span>
                  </div>
                  <p className="item-reason">{item.reason}</p>
                </li>
              ))}
            </ul>
          ) : (
            <p className="empty-note">
              일반건강검진과 6대 암검진 모두 2027년 대상에 포함되었습니다.
            </p>
          )}
        </article>
      </div>

      {/* 입력 → 판정×GenRank 대조(위) → 막대 차트 → 일정·공단 전화 순서 */}
      {afterResults}

      <div className="quick-actions" aria-label="결과 바로 실행">
        <button type="button" className="btn-primary" onClick={handleDownloadIcs}>
          검진 예약 잊지 않기 (.ics · {icsMonth}월 15일)
        </button>
        <a href={NHIS_CALL_CENTER.tel} className="btn-secondary">
          공단에 대상 조회 전화 {NHIS_CALL_CENTER.display}
        </a>
        {icsMessage && (
          <span className="copy-feedback" role="status" aria-live="polite">
            {icsMessage}
          </span>
        )}
      </div>

      {/* Paid items recommended by AI answers */}
      <section className="paid-panel" aria-labelledby="paid-items-heading">
        <h2 id="paid-items-heading">
          AI 답이 권한 항목 중 국가검진 표에 없는 것 (내 돈 낼 수 있는 목록)
        </h2>
        <p className="lead">
          GenRank AI 답 {totalAnswers}편에서 자주 추천되었지만 국가건강검진 기본·암검진 표에
          없어 추가 비용이 생길 수 있는 항목입니다. (개수는{' '}
          <code>data/answers.json</code> 단어 검사 기준 · 측정 주 {weekRangeLabel} ·{' '}
          <a href={genrankUrl} target="_blank" rel="noopener noreferrer">
            GenRank.com 질문 원문 ↗
          </a>
          )
        </p>

        <div className="paid-grid">
          {paidItemCounts.map((item) => {
            const isHighlighted = highlightedPaidKeys.has(item.key);
            return (
              <div
                key={item.key}
                className={`paid-item${isHighlighted ? ' highlight' : ''}`}
              >
                <div className="paid-item-head">
                  <span className="paid-item-name">
                    {item.label}
                    {isHighlighted ? ' · 지금 확인' : ''}
                  </span>
                  <span className="paid-item-count">
                    {item.count}/{totalAnswers}편 (단어 검사) ·{' '}
                    <a href={paidItemLinks[item.key] ?? genrankUrl} target="_blank" rel="noopener noreferrer">
                      GenRank ↗
                    </a>
                  </span>
                </div>
                <p className="paid-item-why">{item.whyPaid}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Phone script + ICS download */}
      <section className="action-panel" aria-labelledby="phone-action-heading">
        <h2 id="phone-action-heading">병원 예약 전화용 한 줄 질문 · 2027년 일정 저장</h2>
        <p className="field-hint">
          아래 문장은 지금 고른 조건에 맞춰 브라우저에서만 만들어지며 어디에도 저장·전송되지
          않습니다.
        </p>

        <div className="script-box" aria-live="polite">
          {phoneScript}
        </div>

        <div className="action-row">
          <button type="button" className="btn-primary" onClick={handleCopyScript}>
            전화 질문 복사하기
          </button>
          <a href={NHIS_CALL_CENTER.tel} className="btn-secondary">
            {NHIS_CALL_CENTER.name} {NHIS_CALL_CENTER.display} 전화
          </a>
          {copyMessage && (
            <span className="copy-feedback" role="status" aria-live="polite">
              {copyMessage}
            </span>
          )}
        </div>

        <hr
          style={{
            border: 0,
            borderTop: '1px solid var(--border)',
            margin: '18px 0',
          }}
        />

        <div className="action-row">
          <label htmlFor="ics-month-select" className="field-label">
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
          <button type="button" className="btn-secondary" onClick={handleDownloadIcs}>
            2027년 일정 저장 (.ics)
          </button>
        </div>
      </section>
        </>
      )}

      {/* Required disclaimer */}
      <div className="disclaimer-box" role="note">
        <strong>고지:</strong> {evaluation.disclaimer}
      </div>
    </section>
  );
}
