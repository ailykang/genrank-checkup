import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  MAX_FAMILY_MEMBERS,
  parseFamily,
  removeMember,
  serializeFamily,
  toggleDone,
  upsertMember,
} from '../src/lib/family-store';

describe('가족 체크리스트 저장 (localStorage 문자열)', () => {
  it('저장 → 다시 읽기가 같은 값을 돌려준다', () => {
    let list = upsertMember([], { nickname: ' 엄마 ', birthYear: 1961, sex: 'female', done: false, id: 'a' });
    list = upsertMember(list, { nickname: '나', birthYear: 1987, sex: 'male', done: false, id: 'b' });
    list = toggleDone(list, 'a');
    const restored = parseFamily(serializeFamily(list));
    assert.deepEqual(restored, [
      { id: 'a', nickname: '엄마', birthYear: 1961, sex: 'female', done: true },
      { id: 'b', nickname: '나', birthYear: 1987, sex: 'male', done: false },
    ]);
    assert.deepEqual(removeMember(restored, 'a').map((m) => m.id), ['b']);
  });

  it('같은 별명은 덮어쓰고, 잘못된 출생연도는 저장하지 않는다', () => {
    const list = upsertMember([], { nickname: '아빠', birthYear: 1958, sex: 'male', done: true, id: 'x' });
    const updated = upsertMember(list, { nickname: '아빠', birthYear: 1959, sex: 'male', done: false });
    assert.equal(updated.length, 1);
    assert.equal(updated[0].id, 'x');
    assert.equal(updated[0].birthYear, 1959);
    assert.equal(upsertMember(list, { nickname: '삼촌', birthYear: 3000, sex: 'male', done: false }), list);
  });

  it('깨진 값·손댄 항목은 버리고 최대 인원까지만 읽는다', () => {
    assert.deepEqual(parseFamily('{not json'), []);
    assert.deepEqual(parseFamily('{"a":1}'), []);
    assert.deepEqual(parseFamily(null), []);
    const mixed = JSON.stringify([
      { id: '1', nickname: '나', birthYear: 1987, sex: 'female', done: 'yes' },
      { id: '2', nickname: '', birthYear: 1987, sex: 'female' },
      { id: '3', nickname: '해커', birthYear: '1987', sex: 'female' },
      { id: '4', nickname: '동생', birthYear: 1995, sex: 'other' },
    ]);
    assert.deepEqual(parseFamily(mixed), [{ id: '1', nickname: '나', birthYear: 1987, sex: 'female', done: false }]);
    const many = Array.from({ length: 20 }, (_, i) => ({ id: String(i), nickname: `p${i}`, birthYear: 1980, sex: 'male' }));
    assert.equal(parseFamily(JSON.stringify(many)).length, MAX_FAMILY_MEMBERS);
  });
});
