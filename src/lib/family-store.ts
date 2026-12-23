import { MAX_BIRTH_YEAR, MIN_BIRTH_YEAR, type Sex } from './checkup-rules';

/** 브라우저 localStorage 키. 서버로 보내지 않는다. */
export const FAMILY_STORAGE_KEY = 'genrank-checkup:family:v1';
export const MAX_FAMILY_MEMBERS = 8;
export const MAX_NICKNAME_LENGTH = 12;

export interface FamilyMember {
  id: string;
  nickname: string;
  birthYear: number;
  sex: Sex;
  /** 올해(2027년) 검진을 마쳤는지 */
  done: boolean;
}

function isValidYear(value: unknown): value is number {
  return Number.isInteger(value) && (value as number) >= MIN_BIRTH_YEAR && (value as number) <= MAX_BIRTH_YEAR;
}

export function cleanNickname(raw: string): string {
  return raw.replace(/\s+/g, ' ').trim().slice(0, MAX_NICKNAME_LENGTH);
}

/** 저장된 문자열을 읽는다. 깨졌거나 손댄 값은 버리고, 남은 정상 항목만 돌려준다. */
export function parseFamily(raw: string | null | undefined): FamilyMember[] {
  if (!raw) return [];
  let data: unknown;
  try {
    data = JSON.parse(raw);
  } catch {
    return [];
  }
  if (!Array.isArray(data)) return [];
  const members: FamilyMember[] = [];
  for (const item of data) {
    if (!item || typeof item !== 'object') continue;
    const m = item as Record<string, unknown>;
    const nickname = typeof m.nickname === 'string' ? cleanNickname(m.nickname) : '';
    if (
      typeof m.id !== 'string' ||
      !nickname ||
      !isValidYear(m.birthYear) ||
      (m.sex !== 'female' && m.sex !== 'male')
    ) {
      continue;
    }
    members.push({ id: m.id, nickname, birthYear: m.birthYear, sex: m.sex, done: m.done === true });
    if (members.length >= MAX_FAMILY_MEMBERS) break;
  }
  return members;
}

export function serializeFamily(members: FamilyMember[]): string {
  return JSON.stringify(members.slice(0, MAX_FAMILY_MEMBERS));
}

/** 같은 별명이면 덮어쓰고, 아니면 끝에 붙인다. 가득 차면 그대로 둔다. */
export function upsertMember(
  members: FamilyMember[],
  input: Omit<FamilyMember, 'id'> & { id?: string }
): FamilyMember[] {
  const nickname = cleanNickname(input.nickname);
  if (!nickname || !isValidYear(input.birthYear)) return members;
  const existing = members.find((m) => m.nickname === nickname);
  if (existing) {
    return members.map((m) => (m.id === existing.id ? { ...m, ...input, id: m.id, nickname } : m));
  }
  if (members.length >= MAX_FAMILY_MEMBERS) return members;
  const id = input.id ?? `${Date.now().toString(36)}-${members.length}`;
  return [...members, { ...input, id, nickname }];
}

export function toggleDone(members: FamilyMember[], id: string): FamilyMember[] {
  return members.map((m) => (m.id === id ? { ...m, done: !m.done } : m));
}

export function removeMember(members: FamilyMember[], id: string): FamilyMember[] {
  return members.filter((m) => m.id !== id);
}
