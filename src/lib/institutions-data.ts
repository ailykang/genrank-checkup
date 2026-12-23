import fs from 'node:fs';
import path from 'node:path';

export interface RegionMeta {
  slug: string;
  name: string;
  shortName: string;
  aliases: readonly string[];
  codes: readonly string[];
}

export const REGIONS: readonly RegionMeta[] = [
  {
    slug: 'seoul',
    name: '서울특별시',
    shortName: '서울',
    aliases: ['서울특별시', '서울시', '서울'],
    codes: ['11'],
  },
  {
    slug: 'busan',
    name: '부산광역시',
    shortName: '부산',
    aliases: ['부산광역시', '부산시', '부산'],
    codes: ['26', '21'],
  },
  {
    slug: 'daegu',
    name: '대구광역시',
    shortName: '대구',
    aliases: ['대구광역시', '대구시', '대구'],
    codes: ['27', '22'],
  },
  {
    slug: 'incheon',
    name: '인천광역시',
    shortName: '인천',
    aliases: ['인천광역시', '인천시', '인천'],
    codes: ['28', '23'],
  },
  {
    slug: 'gwangju',
    name: '광주광역시',
    shortName: '광주',
    aliases: ['광주광역시', '광주시', '광주'],
    codes: ['29', '24'],
  },
  {
    slug: 'daejeon',
    name: '대전광역시',
    shortName: '대전',
    aliases: ['대전광역시', '대전시', '대전'],
    codes: ['30', '25'],
  },
  {
    slug: 'ulsan',
    name: '울산광역시',
    shortName: '울산',
    aliases: ['울산광역시', '울산시', '울산'],
    codes: ['31'],
  },
  {
    slug: 'sejong',
    name: '세종특별자치시',
    shortName: '세종',
    aliases: ['세종특별자치시', '세종자치시', '세종시', '세종'],
    codes: ['36', '29'],
  },
  {
    slug: 'gyeonggi',
    name: '경기도',
    shortName: '경기',
    aliases: ['경기도', '경기'],
    codes: ['41', '31'],
  },
  {
    slug: 'gangwon',
    name: '강원특별자치도',
    shortName: '강원',
    aliases: ['강원특별자치도', '강원도', '강원'],
    codes: ['51', '42', '32'],
  },
  {
    slug: 'chungbuk',
    name: '충청북도',
    shortName: '충북',
    aliases: ['충청북도', '충북'],
    codes: ['43', '33'],
  },
  {
    slug: 'chungnam',
    name: '충청남도',
    shortName: '충남',
    aliases: ['충청남도', '충남'],
    codes: ['44', '34'],
  },
  {
    slug: 'jeonbuk',
    name: '전북특별자치도',
    shortName: '전북',
    aliases: ['전북특별자치도', '전라북도', '전북'],
    codes: ['52', '45', '35'],
  },
  {
    slug: 'jeonnam',
    name: '전라남도',
    shortName: '전남',
    aliases: ['전라남도', '전남'],
    codes: ['46', '36'],
  },
  {
    slug: 'gyeongbuk',
    name: '경상북도',
    shortName: '경북',
    aliases: ['경상북도', '경북'],
    codes: ['47', '37'],
  },
  {
    slug: 'gyeongnam',
    name: '경상남도',
    shortName: '경남',
    aliases: ['경상남도', '경남'],
    codes: ['48', '38'],
  },
  {
    slug: 'jeju',
    name: '제주특별자치도',
    shortName: '제주',
    aliases: ['제주특별자치도', '제주도', '제주'],
    codes: ['50', '49', '39'],
  },
] as const;

const REGION_BY_SLUG = new Map<string, RegionMeta>(
  REGIONS.map((r) => [r.slug, r])
);

export interface SigunguStat {
  name: string;
  totalCount: number;
  generalCount: number;
}

export interface CompactInstitution {
  name: string;
  sigunguIndex: number;
  hasGeneral: boolean;
}

export interface RegionSummary {
  slug: string;
  name: string;
  shortName: string;
  totalCount: number;
  generalCount: number;
  hasGeneralData: boolean;
  sigunguStats: SigunguStat[];
  sigunguNames: string[];
  institutions: CompactInstitution[];
}

export interface InstitutionsDataset {
  totalInstitutions: number;
  totalGeneralInstitutions: number;
  hasGeneralData: boolean;
  regions: RegionSummary[];
  detectedHeaders: string[];
}

export function decodeCsvBuffer(buf: Buffer): string {
  // Strip UTF-8 BOM if present
  if (buf.length >= 3 && buf[0] === 0xef && buf[1] === 0xbb && buf[2] === 0xbf) {
    return buf.subarray(3).toString('utf8');
  }

  // Try strict UTF-8 first; if invalid UTF-8 bytes exist, decode as CP949 (WHATWG euc-kr)
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(buf);
  } catch {
    return new TextDecoder('euc-kr').decode(buf);
  }
}

export function parseCsvRows(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let inQuotes = false;

  for (let i = 0; i < text.length; i++) {
    const ch = text[i];

    if (inQuotes) {
      if (ch === '"') {
        if (text[i + 1] === '"') {
          cell += '"';
          i += 1;
        } else {
          inQuotes = false;
        }
      } else {
        cell += ch;
      }
      continue;
    }

    if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      row.push(cell.trim());
      cell = '';
    } else if (ch === '\r') {
      if (text[i + 1] === '\n') {
        i += 1;
      }
      row.push(cell.trim());
      if (row.some((c) => c.length > 0)) {
        rows.push(row);
      }
      row = [];
      cell = '';
    } else if (ch === '\n') {
      row.push(cell.trim());
      if (row.some((c) => c.length > 0)) {
        rows.push(row);
      }
      row = [];
      cell = '';
    } else {
      cell += ch;
    }
  }

  if (cell.length > 0 || row.length > 0) {
    row.push(cell.trim());
    if (row.some((c) => c.length > 0)) {
      rows.push(row);
    }
  }

  return rows;
}

export function matchRegionFromSidoText(raw: string): RegionMeta | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;

  // Exact or prefix match against aliases (longest first)
  for (const region of REGIONS) {
    for (const alias of region.aliases) {
      if (trimmed === alias || trimmed.startsWith(`${alias} `)) {
        return region;
      }
    }
  }

  // Fallback startsWith for short forms like "강원특별자치도" / "전북특별자치도"
  for (const region of REGIONS) {
    if (trimmed.startsWith(region.shortName)) {
      return region;
    }
  }

  return null;
}

function matchRegionFromCode(raw: string): RegionMeta | null {
  const code = raw.trim().slice(0, 2);
  if (!/^\d{2}$/.test(code)) return null;
  // Use standard administrative sido codes (11,26,27,28,29,30,31,36,41,42/51,43,44,45/52,46,47,48,49/50)
  const standardCodeMap: Record<string, string> = {
    '11': 'seoul',
    '26': 'busan',
    '27': 'daegu',
    '28': 'incheon',
    '29': 'gwangju',
    '30': 'daejeon',
    '31': 'ulsan',
    '36': 'sejong',
    '41': 'gyeonggi',
    '42': 'gangwon',
    '51': 'gangwon',
    '43': 'chungbuk',
    '44': 'chungnam',
    '45': 'jeonbuk',
    '52': 'jeonbuk',
    '46': 'jeonnam',
    '47': 'gyeongbuk',
    '48': 'gyeongnam',
    '49': 'jeju',
    '50': 'jeju',
  };
  const slug = standardCodeMap[code];
  return slug ? (REGION_BY_SLUG.get(slug) ?? null) : null;
}

function isTruthyGeneralFlag(value: string): boolean {
  const normalized = value.trim().toUpperCase();
  if (!normalized) return false;
  if (
    normalized === 'N' ||
    normalized === 'NO' ||
    normalized === '0' ||
    normalized === 'X' ||
    normalized === 'FALSE' ||
    normalized === '-' ||
    normalized === '미실시' ||
    normalized === '미지정' ||
    normalized === '해당없음' ||
    normalized === '없음' ||
    normalized === '무' ||
    normalized === '불가'
  ) {
    return false;
  }
  if (
    normalized === 'Y' ||
    normalized === 'YES' ||
    normalized === '1' ||
    normalized === 'O' ||
    normalized === '○' ||
    normalized === '●' ||
    normalized === 'TRUE' ||
    normalized === '실시' ||
    normalized === '지정' ||
    normalized === '해당' ||
    normalized === '가능' ||
    normalized === '유' ||
    normalized === '있음' ||
    normalized.includes('일반') ||
    // data.go.kr 원본은 지정된 검진을 '내원' / '출장' / '내원+출장'으로 적는다
    normalized.includes('내원') ||
    normalized.includes('출장')
  ) {
    return true;
  }
  // If numeric > 0
  const numeric = Number(normalized);
  if (!Number.isNaN(numeric) && numeric > 0) {
    return true;
  }
  return false;
}

function cleanSigunguName(rawSigungu: string, region: RegionMeta): string {
  let s = rawSigungu.trim();
  for (const alias of region.aliases) {
    if (s.startsWith(`${alias} `)) {
      s = s.slice(alias.length).trim();
      break;
    }
  }
  if (!s) {
    return region.slug === 'sejong' ? '세종특별자치시' : '기타';
  }
  return s;
}

interface DetectedColumns {
  sidoIdx: number;
  sidoCodeIdx: number;
  sigunguIdx: number;
  nameIdx: number;
  generalIdx: number;
  typeIdx: number;
  idIdx: number;
}

function detectColumns(headers: string[], sampleRows: string[][]): DetectedColumns {
  const findIdx = (re: RegExp, excludeRe?: RegExp): number =>
    headers.findIndex((h) => re.test(h) && (!excludeRe || !excludeRe.test(h)));

  let sidoIdx = findIdx(/시도|시·도|광역|sido/i, /시군구|코드|번호/);
  const sidoCodeIdx = findIdx(/시도.*코드|sido.*cd/i);
  let sigunguIdx = findIdx(/시군구|시·군·구|구군|군구|sigungu/i, /코드|번호/);
  let nameIdx = findIdx(
    /검진기관명|요양기관명|의료기관명|기관명|병원명|명칭|^검진기관$|^기관$|hmcNm/i,
    /종별|구분|코드|번호|유형|수/
  );
  const generalIdx = findIdx(
    /^일반$|일반\s*(건강)?\s*검진|일반\s*(여부|유무|지정|구분)|gnrl/i
  );
  const typeIdx = findIdx(/검진\s*(종별|유형|구분|종류|항목)|지정\s*(유형|구분)/i);
  const idIdx = findIdx(/기관\s*(기호|번호|코드)|요양기관기호|검진기관번호|hmcNo/i);

  const sample = sampleRows.slice(0, 60);

  if (sidoIdx === -1 && sample.length > 0) {
    let bestIdx = -1;
    let bestHits = 0;
    for (let col = 0; col < headers.length; col++) {
      let hits = 0;
      for (const r of sample) {
        if (matchRegionFromSidoText(r[col] ?? '')) hits += 1;
      }
      if (hits > bestHits && hits >= Math.max(3, Math.floor(sample.length * 0.4))) {
        bestHits = hits;
        bestIdx = col;
      }
    }
    sidoIdx = bestIdx;
  }

  if (sigunguIdx === -1 && sample.length > 0) {
    let bestIdx = -1;
    let bestHits = 0;
    for (let col = 0; col < headers.length; col++) {
      if (col === sidoIdx || col === nameIdx) continue;
      let hits = 0;
      for (const r of sample) {
        const val = (r[col] ?? '').trim();
        if (val && /[시군구]$/.test(val) && !matchRegionFromSidoText(val)) {
          hits += 1;
        }
      }
      if (hits > bestHits && hits >= Math.max(3, Math.floor(sample.length * 0.3))) {
        bestHits = hits;
        bestIdx = col;
      }
    }
    sigunguIdx = bestIdx;
  }

  if (nameIdx === -1 && sample.length > 0) {
    let bestIdx = -1;
    let bestHits = 0;
    for (let col = 0; col < headers.length; col++) {
      if (col === sidoIdx || col === sigunguIdx) continue;
      let hits = 0;
      for (const r of sample) {
        const val = (r[col] ?? '').trim();
        if (/병원|의원|치과|보건소|의료원|센터|한의원|재단/.test(val)) {
          hits += 1;
        }
      }
      if (hits > bestHits && hits >= Math.max(3, Math.floor(sample.length * 0.25))) {
        bestHits = hits;
        bestIdx = col;
      }
    }
    nameIdx = bestIdx;
  }

  return {
    sidoIdx,
    sidoCodeIdx,
    sigunguIdx,
    nameIdx,
    generalIdx,
    typeIdx,
    idIdx,
  };
}

export function parseInstitutionsCsvText(csvText: string): InstitutionsDataset {
  const rows = parseCsvRows(csvText);
  if (rows.length < 2) {
    return {
      totalInstitutions: 0,
      totalGeneralInstitutions: 0,
      hasGeneralData: false,
      regions: REGIONS.map((r) => ({
        slug: r.slug,
        name: r.name,
        shortName: r.shortName,
        totalCount: 0,
        generalCount: 0,
        hasGeneralData: false,
        sigunguStats: [],
        sigunguNames: [],
        institutions: [],
      })),
      detectedHeaders: rows[0] ?? [],
    };
  }

  const headers = rows[0];
  const dataRows = rows.slice(1);
  const cols = detectColumns(headers, dataRows);
  const hasGeneralData = cols.generalIdx !== -1 || cols.typeIdx !== -1;

  interface TempInst {
    name: string;
    sigungu: string;
    hasGeneral: boolean;
  }

  const regionBuckets = new Map<string, Map<string, TempInst>>();
  for (const r of REGIONS) {
    regionBuckets.set(r.slug, new Map());
  }

  let rowCounter = 0;
  for (const row of dataRows) {
    rowCounter += 1;
    const rawSido = cols.sidoIdx !== -1 ? (row[cols.sidoIdx] ?? '') : '';
    let region = matchRegionFromSidoText(rawSido);
    if (!region && cols.sidoCodeIdx !== -1) {
      region = matchRegionFromCode(row[cols.sidoCodeIdx] ?? '');
    }
    if (!region) {
      continue;
    }

    let rawSigungu = cols.sigunguIdx !== -1 ? (row[cols.sigunguIdx] ?? '') : '';
    if (!rawSigungu && rawSido.includes(' ')) {
      rawSigungu = rawSido;
    }
    const sigungu = cleanSigunguName(rawSigungu, region);

    const name = (cols.nameIdx !== -1 ? (row[cols.nameIdx] ?? '') : '').trim();
    if (!name) {
      continue;
    }

    let hasGeneral = false;
    if (cols.generalIdx !== -1) {
      hasGeneral = isTruthyGeneralFlag(row[cols.generalIdx] ?? '');
    } else if (cols.typeIdx !== -1) {
      hasGeneral = /일반/.test(row[cols.typeIdx] ?? '');
    }

    const bucket = regionBuckets.get(region.slug)!;
    const idVal = cols.idIdx !== -1 ? (row[cols.idIdx] ?? '').trim() : '';

    // Merge rows for the same institution if we have an explicit ID or long-format checkup type column
    const dedupKey = idVal
      ? `id:${idVal}`
      : cols.typeIdx !== -1
        ? `nm:${sigungu}|${name}`
        : `row:${rowCounter}`;

    const existing = bucket.get(dedupKey);
    if (existing) {
      existing.hasGeneral = existing.hasGeneral || hasGeneral;
    } else {
      bucket.set(dedupKey, { name, sigungu, hasGeneral });
    }
  }

  let totalInstitutions = 0;
  let totalGeneralInstitutions = 0;

  const regions: RegionSummary[] = REGIONS.map((r) => {
    const items = Array.from(regionBuckets.get(r.slug)?.values() ?? []);
    const sigunguMap = new Map<string, { total: number; general: number }>();

    for (const item of items) {
      const stat = sigunguMap.get(item.sigungu) ?? { total: 0, general: 0 };
      stat.total += 1;
      if (item.hasGeneral) stat.general += 1;
      sigunguMap.set(item.sigungu, stat);
    }

    const sigunguStats: SigunguStat[] = Array.from(sigunguMap.entries())
      .map(([name, s]) => ({
        name,
        totalCount: s.total,
        generalCount: s.general,
      }))
      .sort((a, b) => b.totalCount - a.totalCount || a.name.localeCompare(b.name, 'ko'));

    const sigunguNames = sigunguStats.map((s) => s.name);
    const sigunguIndexMap = new Map<string, number>(
      sigunguNames.map((n, idx) => [n, idx])
    );

    const institutions: CompactInstitution[] = items
      .sort(
        (a, b) =>
          a.sigungu.localeCompare(b.sigungu, 'ko') || a.name.localeCompare(b.name, 'ko')
      )
      .map((item) => ({
        name: item.name,
        sigunguIndex: sigunguIndexMap.get(item.sigungu) ?? 0,
        hasGeneral: item.hasGeneral,
      }));

    const regionTotal = institutions.length;
    const regionGeneral = institutions.filter((i) => i.hasGeneral).length;

    totalInstitutions += regionTotal;
    totalGeneralInstitutions += regionGeneral;

    return {
      slug: r.slug,
      name: r.name,
      shortName: r.shortName,
      totalCount: regionTotal,
      generalCount: regionGeneral,
      hasGeneralData,
      sigunguStats,
      sigunguNames,
      institutions,
    };
  });

  return {
    totalInstitutions,
    totalGeneralInstitutions,
    hasGeneralData,
    regions,
    detectedHeaders: headers,
  };
}

let cachedDataset: InstitutionsDataset | null = null;

export function loadInstitutionsDataset(csvFilePath?: string): InstitutionsDataset {
  if (!csvFilePath && cachedDataset) {
    return cachedDataset;
  }

  const targetPath =
    csvFilePath ?? path.join(process.cwd(), 'data', 'institutions.csv');
  const buf = fs.readFileSync(targetPath);
  const text = decodeCsvBuffer(buf);
  const dataset = parseInstitutionsCsvText(text);

  if (!csvFilePath) {
    cachedDataset = dataset;
  }
  return dataset;
}

export function findRegionSummary(slug: string): RegionSummary | undefined {
  return loadInstitutionsDataset().regions.find((r) => r.slug === slug);
}
