'use client';

import Link from 'next/link';
import Icon from '@/components/ui/Icon';
import SitePhoto from '@/components/site/SitePhoto';
import { BookShot, ChatShot, HeroShot, VoiceShot } from '@/components/site/ProductShots';
import SiteHeader from '@/components/site/SiteHeader';
import SiteFooter from '@/components/site/SiteFooter';
import UiRoot from '@/components/app/UiRoot';
import { BRAND } from '@/lib/brand';
import { enterDemo } from '@/lib/demo';

const openDemo = () => { enterDemo(); window.location.href = '/feed'; };

const SHOTS = { together: <ChatShot />, celebrate: <BookShot />, voices: <VoiceShot /> };

const SECTIONS = [
  {
    slot: 'together' as const,
    eyebrow: 'Stay close',
    title: 'A private home for your whole family.',
    text: 'Share news, photos and voice notes with the people who matter — not the whole internet. Chat one-to-one or in groups like “Cousins” or “Nanihaal”.',
    points: ['Only your family can see your family space', 'Share with everyone, a group, or just a few people', 'Mute or block anyone, any time'],
  },
  {
    slot: 'celebrate' as const,
    eyebrow: 'Celebrate them now',
    title: 'Tell them what they mean to you — while they’re here.',
    text: 'Gather messages, photos and voice notes from the whole family and turn them into a beautiful digital book for Mummy’s birthday, Papa’s retirement or Dadi’s 88th.',
    points: ['Relatives contribute from a simple link', 'Delivered instantly, online', 'Appreciation books are coming next'],
  },
  {
    slot: 'voices' as const,
    eyebrow: 'Keep every voice',
    title: 'Their stories, in their own words.',
    text: 'Record Nani’s recipes, Dada’s jokes and the advice you’ll want one day. We keep the original recording and transcript in the language it was spoken.',
    points: ['Hindi, English and many Indian languages', 'Originals are never overwritten', 'Know exactly how everyone is related — Chacha, Mausi, Bhabhi'],
  },
];

const PROMISES = [
  { icon: 'lock', title: 'Private by default', text: 'Every family space is separate. No strangers, no public profiles.' },
  { icon: 'ban', title: 'No ads', text: 'We earn from plans and keepsakes, never from your attention.' },
  { icon: 'archive', title: 'Yours to keep', text: 'Download everything, any time — even if you stop paying.' },
  { icon: 'shield', title: 'Not for AI training', text: 'Your memories are never used to train AI models without your permission.' },
];

export default function HomePage() {
  return (
    <UiRoot>
      <div className="site">
        <SiteHeader onDemo={openDemo} />
        <main id="main">
          <section className="site-hero site-wrap">
            <div className="site-hero-copy">
              <p className="site-eyebrow">{BRAND.descriptor}</p>
              <h1 className="site-h1">{BRAND.tagline}</h1>
              <p className="site-lede">{BRAND.positioning}</p>
              <div className="site-ctas">
                <Link href="/auth" className="ui-btn ui-btn-primary ui-btn-lg">Start your family space</Link>
                <button className="ui-btn ui-btn-ghost ui-btn-lg" onClick={openDemo}>See a sample family</button>
              </div>
              <p className="site-note">Free to start · Made for Indian families, wherever they live</p>
            </div>
            <SitePhoto slot="hero" className="site-hero-photo" priority fallback={<HeroShot />} />
          </section>

          <section id="how" className="site-wrap site-sections">
            {SECTIONS.map((s, i) => (
              <article key={s.slot} className={`site-feature${i % 2 ? ' flip' : ''}`}>
                <SitePhoto slot={s.slot} className="site-feature-photo" fallback={SHOTS[s.slot]} />
                <div className="site-feature-copy">
                  <p className="site-eyebrow">{s.eyebrow}</p>
                  <h2 className="site-h2">{s.title}</h2>
                  <p className="site-text">{s.text}</p>
                  <ul className="site-points">
                    {s.points.map((p) => <li key={p}><Icon name="check" size={18} />{p}</li>)}
                  </ul>
                </div>
              </article>
            ))}
          </section>

          <section className="site-band">
            <div className="site-wrap">
              <h2 className="site-h2" style={{ maxWidth: 640 }}>Built to be trusted with your family’s most personal moments.</h2>
              <div className="site-promises">
                {PROMISES.map((p) => (
                  <div key={p.title}>
                    <Icon name={p.icon} size={22} />
                    <h3>{p.title}</h3>
                    <p>{p.text}</p>
                  </div>
                ))}
              </div>
            </div>
          </section>

          <section id="pricing" className="site-wrap site-pricing">
            <p className="site-eyebrow">Plans</p>
            <h2 className="site-h2">Start free. Upgrade when your family grows.</h2>
            <div className="site-plans">
              <div className="site-plan">
                <h3>Free</h3>
                <p className="site-price">₹0</p>
                <ul><li>Private family space</li><li>Family feed and messages</li><li>Family tree</li><li>Starter storage</li></ul>
                <Link href="/auth" className="ui-btn ui-btn-primary">Start free</Link>
              </div>
              <div className="site-plan">
                <h3>Family</h3>
                <p className="site-price">₹1,999<span> / year</span></p>
                <ul><li>More profiles and storage</li><li>Life-story credits</li><li>Digital books</li><li>Letters to the future</li></ul>
                <span className="site-soon">Coming soon</span>
              </div>
              <div className="site-plan">
                <h3>Heritage</h3>
                <p className="site-price">₹4,999<span> / year</span></p>
                <ul><li>Extended family</li><li>Most storage</li><li>Voice and video interviews</li><li>Premium keepsakes</li></ul>
                <span className="site-soon">Coming soon</span>
              </div>
            </div>
            <p className="site-note">Paid plan prices are indicative and may change before launch.</p>
          </section>

          <section className="site-wrap site-final">
            <h2 className="site-h1" style={{ fontSize: 'clamp(2rem, 5vw, 3.4rem)' }}>Start with one story.</h2>
            <p className="site-lede">Invite one relative this week. Your family will take it from there.</p>
            <div className="site-ctas" style={{ justifyContent: 'center' }}>
              <Link href="/auth" className="ui-btn ui-btn-primary ui-btn-lg">Start your family space</Link>
            </div>
          </section>
        </main>
        <SiteFooter />
      </div>
    </UiRoot>
  );
}
