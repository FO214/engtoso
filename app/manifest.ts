import { MetadataRoute } from 'next'

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'EngtoSo - English to Somali Translator',
    short_name: 'EngtoSo',
    description: 'Live translation between English and Somali with speech recognition',
    start_url: '/',
    display: 'standalone',
    background_color: '#fafaf9',
    theme_color: '#78716c',
    orientation: 'portrait',
    icons: [
      {
        src: '/translator.png',
        sizes: 'any',
        type: 'image/png',
        purpose: 'any',
      },
      {
        src: '/apple-touch-icon.png',
        sizes: '180x180',
        type: 'image/png',
      },
    ],
  }
}

