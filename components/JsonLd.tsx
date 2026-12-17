/**
 * Structured data for search and AI answer engines:
 * Organization, LocalBusiness (Kochi, Kerala), MobileApplication and FAQPage.
 * Built from the English copy, so it always matches what is on the page.
 */
import en from '@/i18n/en.json';
import { SITE, whatsappLink } from '@/lib/config';

export function JsonLd() {
  const org = { '@id': `${SITE.url}/#org` };
  const graph = [
    {
      '@type': 'Organization',
      ...org,
      name: SITE.name,
      url: SITE.url,
      logo: `${SITE.url}/brand/wobz-logo.svg`,
      email: SITE.email,
      sameAs: [SITE.instagramUrl],
    },
    {
      '@type': 'LocalBusiness',
      '@id': `${SITE.url}/#business`,
      name: SITE.name,
      description: en.whatIs.body,
      url: SITE.url,
      image: `${SITE.url}/og.png`,
      parentOrganization: org,
      address: { '@type': 'PostalAddress', addressLocality: 'Kochi', addressRegion: 'Kerala', addressCountry: 'IN' },
      areaServed: [
        { '@type': 'City', name: 'Kochi' },
        { '@type': 'AdministrativeArea', name: 'Kerala' },
      ],
      contactPoint: { '@type': 'ContactPoint', contactType: 'customer service', url: whatsappLink(), areaServed: 'IN', availableLanguage: ['en', 'ml'] },
      // Add telephone, openingHours and priceRange once they are final.
    },
    {
      '@type': 'MobileApplication',
      name: SITE.name,
      operatingSystem: 'Android',
      applicationCategory: 'TravelApplication',
      description: 'Book a driver to drive your own car in Kochi, Kerala.',
      publisher: org,
      offers: { '@type': 'Offer', price: '0', priceCurrency: 'INR' },
      ...(SITE.playStoreUrl ? { downloadUrl: SITE.playStoreUrl } : {}),
    },
    {
      '@type': 'FAQPage',
      mainEntity: en.faq.items.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })),
    },
  ];

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify({ '@context': 'https://schema.org', '@graph': graph }).replace(/</g, '\\u003c') }}
    />
  );
}
