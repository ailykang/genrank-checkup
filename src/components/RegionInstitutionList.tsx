'use client';

import { useMemo, useState } from 'react';
import {UiIcon} from './UiIcon';
import type { CompactInstitution } from '@/lib/institutions-data';

interface RegionInstitutionListProps {
  regionName: string;
  sigunguNames: string[];
  institutions: CompactInstitution[];
  hasGeneralData: boolean;
}

const PAGE_SIZE = 50;

export function RegionInstitutionList({
  regionName,
  sigunguNames,
  institutions,
  hasGeneralData,
}: RegionInstitutionListProps) {
  const [selectedSigungu, setSelectedSigungu] = useState<string>('all');
  const [query, setQuery] = useState<string>('');
  const [onlyGeneral, setOnlyGeneral] = useState<boolean>(false);
  const [visibleCount, setVisibleCount] = useState<number>(PAGE_SIZE);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const targetIdx =
      selectedSigungu === 'all' ? -1 : sigunguNames.indexOf(selectedSigungu);

    return institutions.filter((inst) => {
      if (targetIdx !== -1 && inst.sigunguIndex !== targetIdx) return false;
      if (onlyGeneral && !inst.hasGeneral) return false;
      if (q && !inst.name.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [institutions, sigunguNames, selectedSigungu, query, onlyGeneral]);

  const shown = filtered.slice(0, visibleCount);
  const remaining = filtered.length - shown.length;

  return (
    <div>
      <div className="filter-row">
        <label htmlFor="sigungu-filter" className="filter-label">
          <UiIcon name="map-pin"/>시군구 선택
        </label>
        <select
          id="sigungu-filter"
          className="filter-select"
          value={selectedSigungu}
          onChange={(e) => {
            setSelectedSigungu(e.target.value);
            setVisibleCount(PAGE_SIZE);
          }}
        >
          <option value="all">{regionName} 전체 시군구</option>
          {sigunguNames.map((name) => (
            <option key={name} value={name}>
              {name}
            </option>
          ))}
        </select>

        <label htmlFor="inst-search" className="filter-label">
          <UiIcon name="search"/>기관명 검색
        </label>
        <input
          id="inst-search"
          type="search"
          className="filter-input"
          placeholder="기관명 검색 (예: 내과, 병원, 보건소)"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setVisibleCount(PAGE_SIZE);
          }}
        />

        {hasGeneralData && (
          <label
            htmlFor="general-only-check"
            className="check-card"
            style={{ minHeight: 46, padding: '8px 12px' }}
          >
            <input
              id="general-only-check"
              type="checkbox"
              checked={onlyGeneral}
              onChange={(e) => {
                setOnlyGeneral(e.target.checked);
                setVisibleCount(PAGE_SIZE);
              }}
            />
            <span className="check-title" style={{ fontSize: '0.9rem' }}>
              일반검진 기관만
            </span>
          </label>
        )}
      </div>

      <p className="field-hint" style={{ marginBottom: 12 }}>
        표시 중: {shown.length.toLocaleString('ko-KR')}곳 / 조건 일치{' '}
        {filtered.length.toLocaleString('ko-KR')}곳
      </p>

      {shown.length > 0 ? (
        <ul className="inst-list">
          {shown.map((inst, idx) => (
            <li key={`${inst.sigunguIndex}-${inst.name}-${idx}`} className="inst-row">
              <span className="inst-name"><UiIcon name="hospital"/>{inst.name}</span>
              <span className="inst-sub">
                {sigunguNames[inst.sigunguIndex] ?? ''}
                {hasGeneralData && inst.hasGeneral ? ' · 일반검진' : ''}
              </span>
            </li>
          ))}
        </ul>
      ) : (
        <div role="status">
          <p className="empty-note">
            조건에 맞는 검진기관이 없습니다. 검색어나 시군구를 바꿔 다시 찾아 보세요.
          </p>
          <div className="action-row">
            <button
              type="button"
              className="btn-secondary"
              onClick={() => {
                setQuery('');
                setSelectedSigungu('all');
                setOnlyGeneral(false);
                setVisibleCount(PAGE_SIZE);
              }}
            >
              검색·필터 모두 지우기
            </button>
          </div>
        </div>
      )}

      {remaining > 0 && (
        <div className="action-row" style={{ marginTop: 14 }}>
          <button
            type="button"
            className="btn-secondary"
            onClick={() => setVisibleCount((c) => c + 100)}
          >
            100곳 더 보기 (남은 기관 {remaining.toLocaleString('ko-KR')}곳)
          </button>
          <button
            type="button"
            className="btn-secondary"
            onClick={() => setVisibleCount(filtered.length)}
          >
            전체 보기
          </button>
        </div>
      )}
    </div>
  );
}
