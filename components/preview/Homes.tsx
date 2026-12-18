'use client';

import Icon from '@/components/ui/Icon';
import Portrait from '@/components/ui/Portrait';
import Scene from '@/components/ui/Scene';
import { BRAND } from '@/lib/brand';
import { SAMPLE_PEOPLE, samplePerson } from '@/lib/sampleFamily';

type Go = (screen: 'feed' | 'profile' | 'tree' | 'book') => void;
const P = (id: string) => samplePerson(id)!;

const PILLARS = [
  { icon: 'users', title: 'Stay close', text: 'A private family feed and messages — no strangers, no ads, no algorithms deciding who you see.' },
  { icon: 'gift', title: 'Celebrate them now', text: 'Collect what everyone loves about Dadi into a book she can read today — not someday.' },
  { icon: 'book', title: 'Keep every story', text: 'Voices, recipes, photos and life stories, kept in their own words for the grandchildren.' },
];

function TopBar({ go, variant }: { go: Go; variant: string }) {
  return (
    <header className={`hm-top hm-top-${variant}`}>
      <span className="ui-display hm-logo">{BRAND.name}</span>
      <nav className="hm-links" aria-label="Site">
        <a href="#how">How it works</a><a href="#celebrate">Celebrate</a>
      </nav>
      <button className="ui-btn ui-btn-primary" onClick={() => go('feed')}>Open the Sharma demo</button>
    </header>
  );
}

function Steps() {
  return (
    <section id="how" className="hm-steps">
      {[
        ['1', 'Start your family space', 'Add a few people — or let the conversational guide help. Five minutes is enough.'],
        ['2', 'Invite your relatives', 'A secure link for each person. They join, claim their own profile, and you’re connected.'],
        ['3', 'Share, celebrate, remember', 'Post the everyday moments. Turn the best into books, videos and gifts.'],
      ].map(([n, t, d]) => (
        <div key={n} className="hm-step"><span className="hm-step-n ui-display">{n}</span><h3>{t}</h3><p className="ui-muted">{d}</p></div>
      ))}
    </section>
  );
}

export function HomeAangan({ go }: { go: Go }) {
  return (
    <div className="hm hm-aangan">
      <TopBar go={go} variant="aangan" />
      <section className="hm-hero">
        <div className="hm-copy">
          <div className="ui-eyebrow">A private home for your family</div>
          <h1 className="ui-display hm-h1">No one in your family should ever be <em>forgotten.</em></h1>
          <p className="hm-lede">{BRAND.positioning}</p>
          <div className="ui-row" style={{ flexWrap: 'wrap' }}>
            <button className="ui-btn ui-btn-primary ui-btn-lg" onClick={() => go('feed')}>Start your family space</button>
            <button className="ui-btn ui-btn-ghost ui-btn-lg" onClick={() => go('book')}><Icon name="gift" size={18} />Celebrate someone</button>
          </div>
          <p className="ui-subtle" style={{ marginTop: 14 }}>Free to start · Private by default · Made in India for families everywhere</p>
        </div>
        <div className="hm-mosaic" aria-hidden>
          <div className="hm-tile hm-t1"><Scene kind="chai" rounded={false} /></div>
          <div className="hm-tile hm-t2"><Portrait person={P('kamala')} size={220} /></div>
          <div className="hm-tile hm-t3"><Scene kind="kite" rounded={false} /></div>
          <div className="hm-float ui-card hm-f1"><span className="ui-chip ui-chip-accent">Your Dadi</span><strong>Kamala, 88</strong><span className="ui-subtle">11 memories added this week</span></div>
          <div className="hm-float ui-card hm-f2"><Icon name="mic" size={18} /><span>“Pehle aam ko dhoop mein…”</span></div>
        </div>
      </section>
      <section className="hm-pillars">
        {PILLARS.map((p) => (
          <div key={p.title} className="hm-pillar"><span className="hm-pillar-icon"><Icon name={p.icon} size={22} /></span><h3 className="ui-display">{p.title}</h3><p className="ui-muted">{p.text}</p></div>
        ))}
      </section>
      <Steps />
      <section id="celebrate" className="hm-feature">
        <div className="hm-feature-art"><Scene kind="kitchen" rounded={false} /></div>
        <div>
          <div className="ui-eyebrow">The flagship gift</div>
          <h2 className="ui-display" style={{ fontSize: '2.4em' }}>“Dadi at 88” — written by eleven people who love her.</h2>
          <p className="ui-muted" style={{ margin: '12px 0 18px' }}>Invite family to add a memory, a photo or a voice note. We turn it into an interactive book with her own voice inside — delivered on her birthday.</p>
          <button className="ui-btn ui-btn-primary" onClick={() => go('book')}>Preview the book <Icon name="right" size={16} /></button>
        </div>
      </section>
      <p className="hm-note ui-subtle">Illustrations stand in for licensed lifestyle photography in this preview.</p>
    </div>
  );
}

export function HomeUtsav({ go }: { go: Go }) {
  const faces = ['kamala', 'priya', 'rohan', 'anaya', 'anil', 'meera'];
  return (
    <div className="hm hm-utsav">
      <TopBar go={go} variant="utsav" />
      <section className="hm-hero hm-hero-center">
        <div className="hm-stickers" aria-hidden>
          {faces.map((id, i) => (
            <div key={id} className={`hm-sticker hm-s${i}`} style={{ ['--rot' as string]: `${[-8, 6, -4, 10, -10, 5][i]}deg` }}>
              <Portrait person={P(id)} size={i % 2 ? 84 : 104} />
            </div>
          ))}
          <div className="hm-bubble hm-b1">🌟 So proud, Rohan!</div>
          <div className="hm-bubble hm-b2">🪔 Blessings from Dadi</div>
          <div className="hm-bubble hm-b3">🎂 Mummy’s birthday Sunday</div>
        </div>
        <div className="hm-copy hm-copy-center">
          <h1 className="ui-display hm-h1">No one in your family should ever be forgotten.</h1>
          <p className="hm-lede">{BRAND.positioning}</p>
          <div className="ui-row" style={{ justifyContent: 'center', flexWrap: 'wrap' }}>
            <button className="ui-btn ui-btn-primary ui-btn-lg" onClick={() => go('feed')}>Start your family space <Icon name="right" size={18} /></button>
            <button className="ui-btn ui-btn-accent ui-btn-lg" onClick={() => go('book')}>🎁 Make a group gift</button>
          </div>
        </div>
      </section>
      <section className="hm-blocks">
        {PILLARS.map((p, i) => (
          <div key={p.title} className={`hm-block hm-block-${i}`}><Icon name={p.icon} size={30} /><h3 className="ui-display">{p.title}</h3><p>{p.text}</p></div>
        ))}
      </section>
      <section id="celebrate" className="hm-occasions">
        <h2 className="ui-display" style={{ fontSize: '2.6em', textAlign: 'center' }}>Something to celebrate? Always.</h2>
        <div className="hm-occ-row">
          {['🎂 Birthdays', '💍 Weddings', '🎓 Graduation', '🌸 Mother’s Day', '👔 Retirement', '💞 50 years of us', '🙏 Just because'].map((o) => (
            <span key={o} className="hm-occ">{o}</span>
          ))}
        </div>
      </section>
      <Steps />
      <p className="hm-note ui-subtle">Illustrations stand in for licensed lifestyle photography in this preview.</p>
    </div>
  );
}

export function HomeNoor({ go }: { go: Go }) {
  return (
    <div className="hm hm-noor">
      <TopBar go={go} variant="noor" />
      <section className="hm-hero hm-cinema">
        <div className="hm-cinema-bg" aria-hidden><Scene kind="diya" rounded={false} /></div>
        <div className="hm-copy">
          <h1 className="ui-display hm-h1">No one in your family should ever be <em>forgotten.</em></h1>
          <p className="hm-lede">{BRAND.positioning}</p>
          <div className="ui-row" style={{ flexWrap: 'wrap' }}>
            <button className="ui-btn ui-btn-accent ui-btn-lg" onClick={() => go('feed')}>Begin your family space</button>
            <button className="ui-btn ui-btn-ghost ui-btn-lg" onClick={() => go('tree')}><Icon name="tree" size={18} />See a living family tree</button>
          </div>
        </div>
      </section>
      <section className="hm-gallery" aria-label="Moments from the Sharma family (illustrated)">
        {(['wedding', 'kitchen', 'city', 'beach', 'graduation'] as const).map((k, i) => (
          <figure key={k} className="hm-frame"><Scene kind={k} rounded={false} /><figcaption className="ui-subtle">{['Kavita’s wedding, 1988', 'Achaar summers', 'Priya in London', 'Meera’s Kochi', 'Rohan graduates'][i]}</figcaption></figure>
        ))}
      </section>
      <section className="hm-voices">
        <div>
          <div className="ui-eyebrow">Voices we love</div>
          <h2 className="ui-display" style={{ fontSize: '2.6em' }}>Their real voice. Their own words. Kept for the grandchildren.</h2>
        </div>
        <div className="hm-wave ui-card">
          <div className="ui-row"><Portrait person={P('kamala')} size={56} /><div><strong>Kamala Devi Sharma</strong><div className="ui-subtle">Blessing for Anaya · Hindi · 0:38</div></div></div>
          <div className="hm-wavebars" aria-hidden>{Array.from({ length: 48 }, (_, i) => <span key={i} style={{ height: `${20 + Math.abs(Math.sin(i * 1.7)) * 60}%` }} />)}</div>
          <p className="ui-muted" style={{ fontFamily: 'var(--font-display)', fontSize: '1.2em' }}>“Khoob padhna, khoob hansna, aur Dadi ko roz phone karna.”</p>
        </div>
      </section>
      <section className="hm-pillars">
        {PILLARS.map((p) => (<div key={p.title} className="hm-pillar"><h3 className="ui-display">{p.title}</h3><p className="ui-muted">{p.text}</p></div>))}
      </section>
      <p className="hm-note ui-subtle">Illustrations stand in for licensed lifestyle photography in this preview. {SAMPLE_PEOPLE.length} fictional family members.</p>
    </div>
  );
}
