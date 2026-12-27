import type { Metadata, Viewport } from 'next'
import Script from 'next/script'
import screen from '@/cinema/shell.generated.json'

const contactOnly = process.env.CONTACT_ONLY === 'true'

export const viewport: Viewport = { width: 'device-width', initialScale: 1, viewportFit: 'cover', themeColor: '#08090c' }

export const metadata: Metadata = {
  title: 'Vaughn Robison — Producer, Director, Creative Strategist',
  description:
    'Portfolio of Vaughn Robison — Producer, Director, and Creative Strategist behind In Whose Name, Pepsi x Just Don, Chance the Rapper Acid Rap Tour, Abel Paul George, and New Bible Belt.',
  icons: {
    icon: [
      { url: '/favicon-brown.ico', type: 'image/x-icon', sizes: '16x16 32x32 48x48 64x64 128x128 256x256' },
      { url: '/favicon-brown-32.png', type: 'image/png', sizes: '32x32' },
      { url: '/favicon-brown.svg', type: 'image/svg+xml', sizes: 'any' },
      { url: '/icon-brown.png', type: 'image/png', sizes: '512x512' },
    ],
    shortcut: '/favicon-brown.ico',
    apple: [{ url: '/apple-touch-icon-brown.png', sizes: '180x180', type: 'image/png' }],
  },
  alternates: { canonical: '/' },
  robots: { index: true, follow: true, googleBot: { index: true, follow: true, 'max-image-preview': 'large', 'max-snippet': -1, 'max-video-preview': -1 } },
  authors: [{ name: 'Vaughn Robison', url: 'https://vaughn-robison.com' }],
  creator: 'Vaughn Robison',
  verification: {
    google: 'lJKvgxb6wMjcqptOk5LKqH4A6FNCmvS2xR-PacC4Npk',
    other: { 'msvalidate.01': '1FAB2C0864A4FAE16F387C74CF29086A' },
  },
  metadataBase: new URL('https://vaughn-robison.com'),
  openGraph: {
    title: 'Vaughn Robison',
    description: 'Producer · Director · Creative Strategist',
    type: 'website',
    siteName: 'Vaughn Robison',
    locale: 'en_US',
    url: 'https://vaughn-robison.com',
    images: [
      {
        url: '/og-image-brown.png',
        width: 2400,
        height: 1260,
        alt: 'Vaughn Robison',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Vaughn Robison',
    description: 'Producer · Director · Creative Strategist',
    images: ['/og-image-brown.png'],
  },
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en">
      <head>
        {!contactOnly && <link rel="stylesheet" href={`/cinema-${screen.tag}.css`} />}
        <link rel="mask-icon" href="/favicon-brown.svg" color="#4A3226" />
      </head>
      <body className="dark" style={contactOnly ? { margin: 0, background: '#08090c' } : undefined} suppressHydrationWarning>
        {children}
        {!contactOnly && (
          <>
            <div id="portfolio" dangerouslySetInnerHTML={{ __html: screen.shell }} />
            <Script src={`/cinema-${screen.tag}.js`} strategy="afterInteractive" />
            <noscript><p>Enable JavaScript to browse the films. <a href="mailto:info@vaughn-robison.com">Email Vaughn Robison</a></p></noscript>
          </>
        )}
      </body>
    </html>
  )
}
