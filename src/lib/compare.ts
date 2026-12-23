import { MAX_BIRTH_YEAR, MIN_BIRTH_YEAR, type Sex } from './checkup-rules';

export interface PersonCode {
  birthYear: number;
  sex: Sex;
}

/** 공유 링크용 짧은 코드: 출생연도 4자리 + 성별(f 여성 / m 남성). 예: 1987f */
export function encodePerson(person: PersonCode): string {
  return `${person.birthYear}${person.sex === 'female' ? 'f' : 'm'}`;
}

export function decodePerson(code: string | null | undefined): PersonCode | null {
  const match = /^(\d{4})([fm])$/.exec(code ?? '');
  if (!match) return null;
  const birthYear = Number(match[1]);
  if (birthYear < MIN_BIRTH_YEAR || birthYear > MAX_BIRTH_YEAR) return null;
  return { birthYear, sex: match[2] === 'f' ? 'female' : 'male' };
}

export function buildShareQuery(a: PersonCode, b: PersonCode): string {
  return `?a=${encodePerson(a)}&b=${encodePerson(b)}`;
}

/** 둘 중 하나라도 잘못되면 둘 다 null로 돌려 화면이 반쪽 상태로 열리지 않게 한다. */
export function parseShareQuery(search: string): {
  a: PersonCode | null;
  b: PersonCode | null;
} {
  const params = new URLSearchParams(search);
  const a = decodePerson(params.get('a'));
  const b = decodePerson(params.get('b'));
  return a && b ? { a, b } : { a: null, b: null };
}
