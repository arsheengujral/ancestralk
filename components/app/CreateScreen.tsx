'use client';

import Link from 'next/link';
import Icon from '@/components/ui/Icon';
import ConnectFrame from '@/components/app/ConnectFrame';

/**
 * Create hub (spec §4): one place for everything a family member can make.
 * `status` is honest: "ready" links to a working screen; "earlier design"
 * opens a working screen that hasn't been moved to the new design yet;
 * "next" is on the roadmap and is not clickable.
 */
const ITEMS: { id: string; title: string; text: string; icon: string; href?: string; status: 'ready' | 'earlier' | 'next' }[] = [
  { id: 'post', title: 'Share with the family', text: 'Text, photos, a poll or a 24-hour update.', icon: 'image', href: '/feed', status: 'ready' },
  { id: 'message', title: 'Start a conversation', text: 'A private chat or a group like “Cousins”.', icon: 'message', href: '/messages', status: 'ready' },
  { id: 'story', title: 'Tell a life story', text: 'Quick questions, speak naturally, or the detailed journey.', icon: 'book', href: '/begin', status: 'earlier' },
  { id: 'memory', title: 'Add memories and photos', text: 'Upload, caption and tell the story behind a photo.', icon: 'archive', href: '/album', status: 'earlier' },
  { id: 'future', title: 'Write to the future', text: 'Letters that open on a date you choose.', icon: 'clock', href: '/future', status: 'earlier' },
  { id: 'recipe', title: 'Save a family recipe', text: 'Ingredients, method and the story behind it.', icon: 'quote', href: '/values', status: 'earlier' },
  { id: 'invite', title: 'Invite a relative', text: 'Secure, expiring invitations to your family space.', icon: 'users', href: '/collaborate', status: 'earlier' },
  { id: 'celebrate', title: 'Celebrate someone', text: 'Collect messages from everyone into an appreciation book.', icon: 'gift', status: 'next' },
  { id: 'book', title: 'Make a digital book', text: 'Turn stories and posts into an interactive book.', icon: 'sparkle', status: 'next' },
];

export default function CreateScreen() {
  return (
    <ConnectFrame active="create">
      {() => (
        <div className="ui-stack">
          <div className="app-page-head"><div><div className="ui-eyebrow">Create</div><h1 className="ui-display">What would you like to make?</h1></div></div>
          <div className="app-grid">
            {ITEMS.map((it) => {
              const body = (
                <>
                  <span className="app-tile-icon"><Icon name={it.icon} size={22} /></span>
                  <strong>{it.title}</strong>
                  <span className="ui-muted">{it.text}</span>
                  {it.status === 'earlier' && <span className="ui-subtle">Opens in the earlier design</span>}
                  {it.status === 'next' && <span className="ui-chip ui-chip-outline" style={{ alignSelf: 'flex-start' }}>Coming next</span>}
                </>
              );
              return it.href ? (
                <Link key={it.id} id={it.id} href={it.href} className="app-tile">{body}</Link>
              ) : (
                <div key={it.id} id={it.id} className="app-tile" aria-disabled="true" style={{ cursor: 'default', opacity: 0.8 }}>{body}</div>
              );
            })}
          </div>
          <p className="ui-subtle">You can see a preview of the appreciation book in the <Link href="/preview?s=book">design preview</Link>.</p>
        </div>
      )}
    </ConnectFrame>
  );
}
