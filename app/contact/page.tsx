import StructuredData from '@/components/StructuredData'
import { pageMetadata, personId, siteUrl } from '@/lib/seo'

export const metadata = pageMetadata(
  'Contact Vaughn Robison',
  'Contact Vaughn Robison about film, design and live production.',
  '/contact',
)

export default function Contact() {
  return <StructuredData data={{
    '@context': 'https://schema.org', '@type': 'ContactPage',
    url: siteUrl + '/contact', name: 'Contact Vaughn Robison',
    mainEntity: { '@type': 'Person', '@id': personId, name: 'Vaughn Robison', email: 'info@vaughn-robison.com' },
  }} />
}
