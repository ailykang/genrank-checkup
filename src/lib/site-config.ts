export const SITE_NAME = '검진 예약 전화 전에';
export const SITE_URL =
  process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/+$/, '') ||
  'https://genrank-checkup.vercel.app';

export function absoluteUrl(pathname: string): string {
  const clean = pathname.startsWith('/') ? pathname : `/${pathname}`;
  return `${SITE_URL}${clean}`;
}

interface PageMetaInput {
  title: string;
  description: string;
  path: string;
  /** 레이아웃의 "%s | 사이트명" 틀을 쓰지 않을 때 */
  absoluteTitle?: boolean;
  /** true 면 og:image·twitter:image 를 직접 넣지 않는다 — 같은 경로의 opengraph-image.tsx 가 페이지마다 고유 이미지를 붙인다 */
  ownImage?: boolean;
}

/** 페이지마다 고유 title·description·canonical·openGraph·twitter를 한 번에 만든다. og:image는 app/opengraph-image 경로를 가리킨다. */
export function pageMetadata({ title, description, path, absoluteTitle = false, ownImage = false }: PageMetaInput) {
  const fullTitle = absoluteTitle ? title : `${title} | ${SITE_NAME}`;
  return {
    title: absoluteTitle ? { absolute: title } : title,
    description,
    alternates: { canonical: path },
    openGraph: {
      type: 'website' as const,
      locale: 'ko_KR',
      siteName: SITE_NAME,
      url: absoluteUrl(path),
      title: fullTitle,
      description,
      // 페이지에서 openGraph를 정하면 루트 opengraph-image가 상속되지 않아 직접 넣는다(고유 이미지가 없는 페이지만)
      ...(ownImage ? {} : { images: [{ url: '/opengraph-image', width: 1200, height: 630, alt: fullTitle }] }),
    },
    twitter: {
      card: 'summary_large_image' as const,
      title: fullTitle,
      description,
      ...(ownImage ? {} : { images: ['/twitter-image'] }),
    },
  };
}
