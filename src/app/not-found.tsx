import Link from 'next/link';

export default function NotFound() {
  return (
    <section className="panel">
      <h1>페이지를 찾을 수 없습니다</h1>
      <p className="lead" style={{ marginBottom: 16 }}>
        요청하신 주소가 없거나 변경되었습니다. 홈에서 2027년 국가건강검진 대상을 바로 확인해
        보세요.
      </p>
      <Link href="/" className="btn-primary">
        홈으로 돌아가기
      </Link>
    </section>
  );
}
