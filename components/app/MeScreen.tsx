'use client';

import Link from 'next/link';
import Icon from '@/components/ui/Icon';
import Portrait from '@/components/ui/Portrait';
import ConnectFrame, { type ConnectApi } from '@/components/app/ConnectFrame';
import { useFeedback } from '@/components/app/Feedback';
import { DIRECTIONS } from '@/lib/design/directions';
import { useUiPrefs, type UiPrefs } from '@/lib/design/prefs';
import { displayName } from '@/lib/sampleFamily';
import * as A from '@/lib/social/store';

export default function MeScreen() {
  return <ConnectFrame active="profile">{(api) => <Me {...api} />}</ConnectFrame>;
}

const NOTIF_LABELS: Record<keyof A.NotificationPrefs, string> = {
  comments: 'Comments on my posts', reactions: 'Reactions to my posts', mentions: 'When someone mentions or tags me',
  messages: 'New messages', birthdays: 'Birthday and anniversary reminders', weeklyQuestion: 'Weekly family question',
};

function Me({ state, run, me, people }: ConnectApi) {
  const { prefs, set } = useUiPrefs();
  const fb = useFeedback();
  const meP = people[me];
  const notif = { ...A.DEFAULT_NOTIFICATION_PREFS, ...state.notificationPrefs[me] };
  const blocked = state.blocks.filter(([a]) => a === me).map(([, b]) => b);
  const muted = state.mutes[me] ?? [];
  const toggle = (k: keyof UiPrefs, label: string, hint?: string) => (
    <label className="app-switch">
      <span><strong>{label}</strong>{hint && <div className="ui-subtle">{hint}</div>}</span>
      <input type="checkbox" checked={!!prefs[k]} onChange={(e) => set({ [k]: e.target.checked })} />
    </label>
  );
  return (
    <div className="ui-stack" style={{ maxWidth: 820 }}>
      <section className="ui-card ui-row" style={{ padding: 20, gap: 16, flexWrap: 'wrap' }}>
        <Portrait person={meP} size={72} />
        <div style={{ flex: 1, minWidth: 200 }}>
          <h1 className="ui-display" style={{ fontSize: '2em' }}>{meP.name}</h1>
          <p className="ui-muted">{meP.profession} · {meP.city}, {meP.country}</p>
        </div>
        <Link href={`/family/${me}`} className="ui-btn ui-btn-ghost">View my profile</Link>
      </section>

      <section className="ui-card ui-stack" style={{ padding: 20 }} aria-labelledby="look">
        <h2 id="look" className="ui-display" style={{ fontSize: '1.5em' }}>Look and feel</h2>
        <div className="app-grid" role="radiogroup" aria-label="Design">
          {DIRECTIONS.map((d) => (
            <button key={d.id} role="radio" aria-checked={prefs.direction === d.id} className="app-tile" onClick={() => set({ direction: d.id })}
              style={prefs.direction === d.id ? { borderColor: 'var(--primary)', borderWidth: 2 } : undefined}>
              <span className="ui" data-direction={d.id} data-mode="light" style={{ display: 'flex', gap: 4, minHeight: 0, background: 'transparent' }} aria-hidden="true">
                {d.swatches.slice(0, 4).map((c) => <span key={c.token} style={{ width: 22, height: 22, borderRadius: 11, background: `var(${c.token})`, border: '1px solid rgba(0,0,0,.12)' }} />)}
              </span>
              <strong>{d.name}{prefs.direction === d.id && ' ✓'}</strong>
              <span className="ui-subtle">{d.oneLiner}</span>
            </button>
          ))}
        </div>
        <label className="app-field" style={{ maxWidth: 280 }}><span>Appearance</span>
          <select className="ui-input" value={prefs.mode} onChange={(e) => set({ mode: e.target.value as UiPrefs['mode'] })}>
            <option value="auto">Automatic</option><option value="light">Light</option><option value="dark">Dark</option>
          </select>
        </label>
        {toggle('largeText', 'Larger text', 'Makes all text about 20% bigger.')}
        {toggle('highContrast', 'High contrast', 'Stronger text and borders.')}
        {toggle('reducedMotion', 'Reduce motion', 'Turns off animations such as page turns.')}
        {toggle('lowBandwidth', 'Save data', 'For slow connections. (Applies to photos once media hosting is connected.)')}
      </section>

      <section className="ui-card ui-stack" style={{ padding: 20 }} aria-labelledby="notif">
        <h2 id="notif" className="ui-display" style={{ fontSize: '1.5em' }}>Notifications</h2>
        <p className="ui-subtle">Choose what you hear about. In this demo, preferences are saved but no notifications are sent.</p>
        {(Object.keys(NOTIF_LABELS) as (keyof A.NotificationPrefs)[]).map((k) => (
          <label key={k} className="app-switch"><strong>{NOTIF_LABELS[k]}</strong>
            <input type="checkbox" checked={notif[k]} onChange={(e) => fb.report(run((s) => A.setNotificationPrefs(s, me, { [k]: e.target.checked })))} />
          </label>
        ))}
      </section>

      <section className="ui-card ui-stack" style={{ padding: 20 }} aria-labelledby="privacy">
        <h2 id="privacy" className="ui-display" style={{ fontSize: '1.5em' }}>Privacy and people</h2>
        <p className="ui-subtle">You never have to interact with anyone you don’t want to. Muted people don’t know they’re muted; blocked people aren’t told either.</p>
        <h3>Muted</h3>
        {muted.length === 0 ? <p className="ui-muted">Nobody.</p> : muted.map((id) => (
          <div key={id} className="ui-row" style={{ justifyContent: 'space-between' }}><span className="ui-row" style={{ gap: 8 }}><Portrait person={people[id]} size={32} />{displayName(people[id])}</span>
            <button className="ui-btn ui-btn-ghost ui-btn-sm" onClick={() => fb.report(run((s) => A.unmute(s, me, id)), 'Unmuted.')}>Unmute</button></div>
        ))}
        <h3>Blocked</h3>
        {blocked.length === 0 ? <p className="ui-muted">Nobody.</p> : blocked.map((id) => (
          <div key={id} className="ui-row" style={{ justifyContent: 'space-between' }}><span className="ui-row" style={{ gap: 8 }}><Portrait person={people[id]} size={32} />{displayName(people[id])}</span>
            <button className="ui-btn ui-btn-ghost ui-btn-sm" onClick={() => fb.report(run((s) => A.unblock(s, me, id)), 'Unblocked.')}>Unblock</button></div>
        ))}
      </section>

      <section className="ui-card ui-stack" style={{ padding: 20 }} aria-labelledby="more">
        <h2 id="more" className="ui-display" style={{ fontSize: '1.5em' }}>More</h2>
        <Link className="app-person" href="/settings"><Icon name="settings" />Account, language, export and deletion</Link>
      </section>
      {fb.node}
    </div>
  );
}
