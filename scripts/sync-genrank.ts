/**
 * 주간 동기화: GenRank API에서 질문 11개의 최신 측정 주 결과를 받아 저장본(data/questions.raw.json)을 갱신한다.
 * 실행: GENRANK_API_KEY=grk_… npm run sync:genrank
 * 받은 결과가 비었거나 형식이 맞지 않으면 파일을 건드리지 않고 실패(exit 1)한다.
 */
import fs from 'node:fs';
import path from 'node:path';
import {
  buildBulkUrl,
  snapshotSlugs,
  summarizeBulkResults,
  type BulkResultsResponse,
} from '../src/lib/genrank-api';

const file = path.join(process.cwd(), 'data', 'questions.raw.json');

async function main() {
  const key = process.env.GENRANK_API_KEY?.trim();
  if (!key) throw new Error('GENRANK_API_KEY가 없습니다. 저장소 Secrets에 등록해 주세요.');

  const current = JSON.parse(fs.readFileSync(file, 'utf8')) as BulkResultsResponse;
  const slugs = snapshotSlugs(current);
  const response = await fetch(buildBulkUrl(slugs), {
    headers: { Authorization: `Bearer ${key}`, Accept: 'application/json' },
    signal: AbortSignal.timeout(30000),
  });
  if (!response.ok) throw new Error(`GenRank API 응답 오류: HTTP ${response.status}`);

  const body = (await response.json()) as BulkResultsResponse;
  const before = summarizeBulkResults(current);
  const after = summarizeBulkResults(body);
  const answers = after.questions.reduce((n, q) => n + q.answers.length, 0);

  if (!/^\d{4}-\d{2}-\d{2}$/.test(after.latestWeek) || answers === 0) {
    throw new Error(`검증 실패: 측정 주 "${after.latestWeek}", 답 ${answers}편. 저장본을 바꾸지 않습니다.`);
  }
  if (after.latestWeek < before.latestWeek) {
    throw new Error(`검증 실패: 받은 측정 주 ${after.latestWeek}가 저장본 ${before.latestWeek}보다 오래됐습니다.`);
  }
  if (body.missing?.length) console.warn(`GenRank에 없는 질문: ${body.missing.join(', ')}`);

  fs.writeFileSync(file, JSON.stringify(body));
  console.log(
    `GenRank 저장본 갱신: 측정 주 ${before.latestWeek} → ${after.latestWeek}, 질문 ${after.questions.length}개, 답 ${answers}편`
  );
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
