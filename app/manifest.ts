import type { MetadataRoute } from 'next';

/** 홈 화면에 추가했을 때의 이름, 아이콘, 여는 방식. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: '/',
    name: '쉬운 길',
    short_name: '쉬운 길',
    description: '초보운전자가 처음 가는 길에서 어디가 어려운지 미리 보여드립니다.',
    lang: 'ko',
    start_url: '/',
    display: 'standalone',
    background_color: '#f7f8f4',
    theme_color: '#f7f8f4',
    icons: [
      { src: '/app-192.png', sizes: '192x192', type: 'image/png' },
      { src: '/app-512.png', sizes: '512x512', type: 'image/png' },
      { src: '/app-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
  };
}
