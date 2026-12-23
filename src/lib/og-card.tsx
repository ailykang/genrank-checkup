import fs from 'node:fs/promises';
import path from 'node:path';
import { ImageResponse } from 'next/og';
import { CONFIRMED_METRICS as M } from '@/lib/checkup-rules';

async function loadFont(file: string) {
  try {
    return await fs.readFile(
      path.join(process.cwd(), 'node_modules', 'pretendard', 'dist', 'public', 'static', file)
    );
  } catch {
    return null; // 글꼴을 못 읽어도 빌드는 통과시킨다. 이때 한글이 깨져 보일 수 있다.
  }
}

// 1200×630 공유 카드. 파일을 따로 두지 않고 빌드 때 만든다.
export async function renderOgCard() {
  const [bold, extra] = await Promise.all([
    loadFont('Pretendard-Bold.otf'),
    loadFont('Pretendard-ExtraBold.otf'),
  ]);
  const fonts = [
    ...(bold ? [{ name: 'Pretendard', data: bold, weight: 700 as const, style: 'normal' as const }] : []),
    ...(extra ? [{ name: 'Pretendard', data: extra, weight: 800 as const, style: 'normal' as const }] : []),
  ];

  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          background: '#142b34',
          color: '#ffffff',
          padding: '56px 72px',
          fontFamily: 'Pretendard',
        }}
      >
        <div style={{ display: 'flex', fontSize: 34, fontWeight: 700, color: '#bcd3cc' }}>
          검진 예약 전화 전에 · 2027년 국가건강검진
        </div>

        <div style={{ display: 'flex', flexDirection: 'column' }}>
          <div style={{ display: 'flex', fontSize: 52, fontWeight: 700 }}>
            AI 답 {M.uniqueAnswerCount}편 중
          </div>
          <div style={{ display: 'flex', fontSize: 46, fontWeight: 700, color: '#e6efec' }}>
            2027년 내 검진 대상을 알려준 답은
          </div>
          <div
            style={{
              display: 'flex',
              fontSize: 240,
              lineHeight: 1,
              fontWeight: 800,
              color: '#ff7a66',
            }}
          >
            {M.toldMy2027EligibilityCount}편
          </div>
        </div>

        <div style={{ display: 'flex', fontSize: 32, fontWeight: 700, color: '#bcd3cc' }}>
          출생연도·성별로 0원 · 10% · 대상 아님 바로 확인 | GenRank.com 실데이터
        </div>
      </div>
    ),
    { width: 1200, height: 630, fonts }
  );
}
