import type { MetadataRoute } from 'next'

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'Fandi Bank',
    short_name: 'Fandi Bank',
    description: 'El banco privado entre amigos en Bogotá.',
    start_url: '/dashboard',
    display: 'standalone',
    background_color: '#0B0911',
    theme_color: '#0B0911',
    orientation: 'portrait-primary',
    icons: [
      {
        src: '/logo.png',
        sizes: '192x192',
        type: 'image/png',
      },
      {
        src: '/logo.png',
        sizes: '512x512',
        type: 'image/png',
      },
    ],
  }
}
