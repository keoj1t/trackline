'use client';

import Link from 'next/link';
import { TrackWordmark } from '@/components/track-wordmark';
import { useAccount } from '@/lib/local/client';
import { useI18n } from '@/lib/i18n';

export default function HomePage() {
  const { t } = useI18n();
  const { user } = useAccount();
  return <main className="track-home">
    <section className="track-hero" aria-label={t('home.aria')}>
      <h1 className="track-hero-heading"><TrackWordmark /></h1>
      <p className="track-hero-description">{t('home.description')}</p>
      <div className="track-hero-actions"><Link className="track-primary" href={user?'/searches/new':'/auth?next=%2Fsearches%2Fnew'}>{t('home.start')}</Link>{!user&&<Link className="track-secondary" href="/auth">{t('home.register')}</Link>}</div>
    </section>
    <section className="track-features" aria-label="Trackline">{[['home.create','home.mark'],['home.join','home.participants'],['home.follow','home.progress']].map(([title,description])=><article key={title}><h2>{t(title)}</h2><p>{t(description)}</p></article>)}</section>
  </main>;
}
