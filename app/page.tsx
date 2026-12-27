import { profileUrls } from '@/lib/seo'
import styles from './holding.module.css'

const identity = {
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'Person',
      '@id': 'https://vaughn-robison.com/#person',
      name: 'Vaughn Robison',
      url: 'https://vaughn-robison.com/',
      jobTitle: ['Producer', 'Director', 'Creative Strategist'],
      email: 'info@vaughn-robison.com',
      sameAs: profileUrls,
    },
    {
      '@type': 'WebSite',
      '@id': 'https://vaughn-robison.com/#website',
      url: 'https://vaughn-robison.com/',
      name: 'Vaughn Robison',
      publisher: { '@id': 'https://vaughn-robison.com/#person' },
    },
    {
      '@type': 'WebPage',
      '@id': 'https://vaughn-robison.com/#webpage',
      url: 'https://vaughn-robison.com/',
      name: 'Vaughn Robison — Producer, Director, Creative Strategist',
      about: { '@id': 'https://vaughn-robison.com/#person' },
      isPartOf: { '@id': 'https://vaughn-robison.com/#website' },
    },
  ],
}

export default function Page() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(identity).replace(/</g, '\\u003c') }} />
      {process.env.CONTACT_ONLY === 'true' && (
        <main className={styles.holding}>
          <div className={styles.marks}>
            <img className={styles.monogram} src="/vr-monogram-vector.svg" alt="Vaughn Robison" width="180" height="180" />
            <img className={styles.nativity} src="/nativity-traced.webp" alt="The Nativity" width="730" height="710" />
          </div>
          <a href="mailto:info@vaughn-robison.com"><span>Contact</span></a>
        </main>
      )}
    </>
  )
}
