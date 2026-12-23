'use client';

export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  return (
    <div role="alert" className="panel">
      <h1>화면을 불러오지 못했습니다</h1>
      <p>
        일시적인 오류일 수 있습니다. 아래 버튼으로 다시 시도해 주세요. 계속되면 홈에서 다시
        시작해 주세요.
      </p>
      <div className="action-row">
        <button type="button" className="btn-primary" onClick={() => reset()}>
          다시 시도
        </button>
        <a href="/" className="btn-secondary">
          홈으로
        </a>
      </div>
    </div>
  );
}
