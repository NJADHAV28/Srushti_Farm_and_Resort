import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'Srushti Farm & Resort',
    short_name: 'Srushti',
    start_url: '/',
    display: 'standalone',
    background_color: '#fff8f5',
    theme_color: '#351016',
    icons: [
      { src: '/icon.png', sizes: '256x256', type: 'image/png' },
      { src: '/apple-icon.png', sizes: '180x180', type: 'image/png' },
    ],
  };
}
