'use client';

import { useEffect, useState } from 'react';
import { evaluateCheckup2027, type Sex } from '@/lib/checkup-rules';
import {
  FAMILY_STORAGE_KEY,
  MAX_FAMILY_MEMBERS,
  MAX_NICKNAME_LENGTH,
  parseFamily,
  removeMember,
  serializeFamily,
  toggleDone,
  upsertMember,
  type FamilyMember,
} from '@/lib/family-store';

interface FamilyChecklistProps {
  current: { birthYear: number; sex: Sex };
  onLoadOne: (member: FamilyMember) => void;
  onLoadPair: (a: FamilyMember, b: FamilyMember) => void;
  onDownloadIcs: (member: FamilyMember) => void;
}

/** 가족·본인 체크리스트. 이 기기 브라우저(localStorage)에만 저장하고 서버로 보내지 않는다. */
export function FamilyChecklist({ current, onLoadOne, onLoadPair, onDownloadIcs }: FamilyChecklistProps) {
  const [members, setMembers] = useState<FamilyMember[]>([]);
  const [nickname, setNickname] = useState('');
  const [message, setMessage] = useState('');
  const [storageOk, setStorageOk] = useState(true);

  useEffect(() => {
    try {
      setMembers(parseFamily(window.localStorage.getItem(FAMILY_STORAGE_KEY)));
    } catch {
      setStorageOk(false);
    }
  }, []);

  function save(next: FamilyMember[], note: string) {
    setMembers(next);
    try {
      window.localStorage.setItem(FAMILY_STORAGE_KEY, serializeFamily(next));
      setMessage(note);
    } catch {
      setStorageOk(false);
      setMessage('이 브라우저에서는 저장할 수 없어요(사생활 보호 모드 등).');
    }
  }

  function handleAdd() {
    const name = nickname.trim() || '나';
    const isUpdate = members.some((m) => m.nickname === name);
    if (!isUpdate && members.length >= MAX_FAMILY_MEMBERS) {
      setMessage(`최대 ${MAX_FAMILY_MEMBERS}명까지 저장해요. 한 명을 지운 뒤 다시 저장해 주세요.`);
      return;
    }
    save(
      upsertMember(members, { nickname: name, birthYear: current.birthYear, sex: current.sex, done: false }),
      `${name}(${current.birthYear}년생) ${isUpdate ? '수정' : '저장'}했어요.`
    );
    setNickname('');
  }

  const doneCount = members.filter((m) => m.done).length;

  return (
    <section className="family-box" aria-labelledby="family-heading">
      <div className="live-head">
        <h3 id="family-heading" className="family-title">
          가족 2027년 검진 체크리스트
        </h3>
        {members.length > 0 && (
          <span className="badge badge-ok">
            완료 {doneCount}/{members.length}명
          </span>
        )}
      </div>

      <div className="family-add">
        <label htmlFor="family-nickname" className="field-label">
          별명 (예: 엄마, 나)
        </label>
        <input
          id="family-nickname"
          type="text"
          className="text-input"
          maxLength={MAX_NICKNAME_LENGTH}
          value={nickname}
          placeholder="나"
          onChange={(e) => setNickname(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') handleAdd();
          }}
        />
        <button type="button" className="btn-secondary" onClick={handleAdd} disabled={!storageOk}>
          {current.birthYear}년생 {current.sex === 'female' ? '여' : '남'} 저장
        </button>
      </div>

      {members.length > 0 ? (
        <>
          <ul className="family-list">
            {members.map((m) => {
              const ev = evaluateCheckup2027({
                birthYear: m.birthYear,
                sex: m.sex,
                isNonOfficeWorker: false,
                isHighRiskLiverOrLung: false,
              });
              return (
                <li key={m.id} className={`family-row${m.done ? ' is-done' : ''}`}>
                  <label className="family-check">
                    <input
                      type="checkbox"
                      checked={m.done}
                      onChange={() =>
                        save(
                          toggleDone(members, m.id),
                          `${m.nickname} 검진 ${m.done ? '미완료로' : '완료로'} 표시했어요.`
                        )
                      }
                    />
                    <span>
                      <strong>{m.nickname}</strong> {m.birthYear}년생 {m.sex === 'female' ? '여' : '남'} · 0원{' '}
                      {ev.freeItems.length}건 · 10% {ev.copay10Items.length}건
                    </span>
                  </label>
                  <span className="family-actions">
                    <button type="button" className="link-btn" onClick={() => onLoadOne(m)}>
                      불러오기
                    </button>
                    <button type="button" className="link-btn" onClick={() => onDownloadIcs(m)}>
                      일정(.ics)
                    </button>
                    <button
                      type="button"
                      className="link-btn"
                      aria-label={`${m.nickname} 지우기`}
                      onClick={() => save(removeMember(members, m.id), `${m.nickname} 삭제했어요.`)}
                    >
                      지우기
                    </button>
                  </span>
                </li>
              );
            })}
          </ul>
          {members.length >= 2 && (
            <button type="button" className="btn-primary btn-full" onClick={() => onLoadPair(members[0], members[1])}>
              {members[0].nickname}·{members[1].nickname} 비교하기
            </button>
          )}
        </>
      ) : (
        <p className="field-hint">
          저장한 사람이 없어요. 별명을 적고 저장하면 다음에 바로 불러올 수 있어요.
        </p>
      )}

      {message && (
        <p className="copy-feedback" role="status" aria-live="polite" style={{ marginTop: 8 }}>
          {message}
        </p>
      )}
      <p className="field-hint" style={{ marginTop: 6 }}>
        이 기기 브라우저에만 저장되며 서버로 보내지 않아요.
      </p>
    </section>
  );
}
