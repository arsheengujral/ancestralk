'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useFlow, type ChapterResult } from '@/components/FlowProvider';
import { useUser } from '@/lib/useUser';
import { getFamilyContext, saveMember } from '@/lib/familyStore';
import { isDemo } from '@/lib/demo';
import { LANGUAGES, REGIONS, englishName } from '@/lib/languages';
import { QUESTIONS, QUICK_QUESTIONS, SOCIAL_LINKS, MILESTONE_TYPES } from '@/lib/questions';
import { regionPlaceholder, regionDemoText, regionKnownSuggestions } from '@/lib/regionExamples';
import VoiceRecorder from '@/components/VoiceRecorder';
import VoicePlayback from '@/components/VoicePlayback';
import SaveCeremony from '@/components/SaveCeremony';

// The structured onboarding: named stages the user moves through, with a clear
// progress indicator (#15). 'gen' is a transient loading state, not a stage.
const STEPS = [
  { id: 'family', title: 'Family & Relationships', short: 'Family' },
  { id: 'basics', title: 'Basic Information', short: 'Basics' },
  { id: 'story', title: 'Life Story', short: 'Story' },
  { id: 'quick', title: 'Questionnaire & Memories', short: 'Memories' },
  { id: 'photos', title: 'Photos', short: 'Photos' },
  { id: 'videos', title: 'Videos', short: 'Videos' },
  { id: 'audio', title: 'Audio Recordings', short: 'Audio' },
  { id: 'letters', title: 'Letters & Messages', short: 'Letters' },
  { id: 'documents', title: 'Documents (optional)', short: 'Docs' },
  { id: 'social', title: 'Social Media', short: 'Social' },
  { id: 'tree', title: 'Family Tree', short: 'Tree' },
  { id: 'timeline', title: 'Timeline & Major Life Events', short: 'Timeline' },
  { id: 'review', title: 'Review & Publish', short: 'Review' },
] as const;
type StepId = (typeof STEPS)[number]['id'];
type Step = StepId | 'gen';
const STEP_IDS = STEPS.map((s) => s.id) as StepId[];

const WHO_OPTIONS = [
  { v: 'myself', icon: 'ti-user', t: 'Myself', s: 'Record my own story for my family' },
  { v: 'mother', icon: 'ti-heart', t: 'Mother', s: 'Your mother' },
  { v: 'father', icon: 'ti-heart', t: 'Father', s: 'Your father' },
  { v: 'sister', icon: 'ti-users', t: 'Sister', s: 'Your sister' },
  { v: 'brother', icon: 'ti-users', t: 'Brother', s: 'Your brother' },
  { v: 'grandparent', icon: 'ti-star', t: 'A grandparent', s: 'Before the stories are lost' },
  { v: 'spouse', icon: 'ti-heart-handshake', t: 'Spouse or partner', s: 'Your husband, wife, or partner' },
  { v: 'child', icon: 'ti-baby-carriage', t: 'A child', s: 'Your son or daughter' },
  { v: 'aunt_uncle', icon: 'ti-users-group', t: 'Aunt or uncle', s: "A parent's sibling" },
  { v: 'cousin', icon: 'ti-friends', t: 'A cousin', s: 'Extended family' },
  { v: 'someone', icon: 'ti-user-plus', t: 'Someone else', s: 'Any family member' },
];

// A pronoun set to tailor question wording to the person being remembered.
function pronounFor(who: string): { subj: string; poss: string; obj: string } {
  if (who === 'mother' || who === 'sister') return { subj: 'she', poss: 'her', obj: 'her' };
  if (who === 'father' || who === 'brother') return { subj: 'he', poss: 'his', obj: 'him' };
  if (who === 'myself') return { subj: 'you', poss: 'your', obj: 'you' };
  return { subj: 'they', poss: 'their', obj: 'them' };
}

// Swap the generic they/their/them in a question label for the right pronoun
// given who this chapter is for — "What did they mainly do?" becomes "What
// did she mainly do?" for a mother, "What did you mainly do?" for yourself.
function tailorLabel(label: string, who: string, id: string): string {
  if (id === 'oneword' && who === 'myself') return 'In one word, how would you describe yourself?';
  const p = pronounFor(who);
  return label
    .replace(/\bthey\b/g, p.subj)
    .replace(/\btheir\b/g, p.poss)
    .replace(/\bthem\b/g, p.obj)
    .replace(/^./, (c) => c.toUpperCase());
}


const Q1_FOLLOWUPS = {
  bake: ['How did they learn to bake?', 'Was there a recipe never written down?', 'Who taught them?'],
  teach: ['Which subject? Which school?', 'A student who stayed with them?', 'What did education mean to them?'],
  farm: ['What did they grow?', 'Was the land inherited or earned?', 'What did the seasons mean?'],
  def: ['What did a typical day look like?', 'A moment their work was truly seen?', 'What sacrifice did it quietly require?'],
};

// Simulated transcription demo text per field (degraded mode).
const DEMO = {
  known: 'She was known for her patience and making everyone feel at home',
  q1: 'She worked as a nurse for thirty-five years. She was proudest of the night shifts nobody else wanted, and the patients who remembered her name decades later.',
  q2: 'She believed kindness costs nothing and is worth everything. She said it almost every day.',
  q3: 'Sunday mornings. The smell of bread in her kitchen. She hummed the same three songs and the whole house felt safe.',
  q4: 'That she carried a great deal quietly and never let it show. She wanted everyone else to be okay first.',
};

/** Labeled progress rail so users always know where they are and what's next. */
function Stepper({ current, onJump }: { current: StepId; onJump: (id: StepId) => void }) {
  const idx = STEP_IDS.indexOf(current);
  return (
    <div style={{ background: 'var(--w)', borderBottom: '1px solid var(--paper3)', padding: '12px 16px' }}>
      <div style={{ maxWidth: 620, margin: '0 auto' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 8 }}>
          <div className="fey" style={{ margin: 0 }}>
            STEP {idx + 1} OF {STEPS.length}
          </div>
          <div style={{ fontSize: 12, color: 'var(--ink3)' }}>{STEPS[idx].title}</div>
        </div>
        {/* progress bar */}
        <div style={{ height: 4, background: 'var(--paper3)', borderRadius: 2, overflow: 'hidden' }}>
          <div style={{ width: `${((idx + 1) / STEPS.length) * 100}%`, height: '100%', background: 'var(--g)', transition: 'width .3s' }} />
        </div>
        {/* clickable stage chips (jump back to any completed/visited stage) */}
        <div style={{ display: 'flex', gap: 6, overflowX: 'auto', marginTop: 10, paddingBottom: 2 }}>
          {STEPS.map((s, i) => {
            const done = i < idx;
            const active = i === idx;
            return (
              <button
                key={s.id}
                onClick={() => onJump(s.id)}
                title={s.title}
                style={{
                  flexShrink: 0, fontSize: 11, padding: '4px 10px', borderRadius: 20, cursor: 'pointer',
                  fontFamily: 'inherit', whiteSpace: 'nowrap',
                  border: `1px solid ${active ? 'var(--g)' : 'var(--paper3)'}`,
                  background: active ? 'var(--g5)' : done ? 'var(--paper2)' : 'transparent',
                  color: active ? 'var(--g3)' : done ? 'var(--ink2)' : 'var(--ink4)',
                  fontWeight: active ? 500 : 400,
                }}
              >
                {done && <i className="ti ti-check" style={{ fontSize: 9, marginRight: 3 }} />}
                {s.short}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

// Stages whose content lives in a dedicated tool page. The flow links out (state
// is preserved so users resume where they left off) and can also skip.
const HUB_STEPS: StepId[] = ['photos', 'videos', 'audio', 'letters', 'documents', 'tree'];
const HUB_CONTENT: Record<string, { icon: string; title: string; body: string; cta?: string; href?: string; optional?: boolean }> = {
  photos: {
    icon: 'ti-photo', title: 'Photos',
    body: 'Add family photos — scan old prints or upload from your phone. Faces are recognised and linked to the right person.',
    cta: 'Open the photo album', href: '/album',
  },
  videos: {
    icon: 'ti-video', title: 'Videos',
    body: 'Record a short video on your phone and upload it, with guided prompts about their life. Later, a person’s videos can be merged into one biography video.',
    cta: 'Open videos', href: '/album?tab=video',
  },
  audio: {
    icon: 'ti-microphone', title: 'Audio recordings',
    body: 'You can speak the answer to any question in the earlier steps — the tap-to-record button is on every question, and the original audio is saved. Prefer a calm, one-question-at-a-time mode?',
    cta: 'Try voice-only mode', href: '/elderly',
  },
  letters: {
    icon: 'ti-mail', title: 'Letters & messages for the future',
    body: 'Write a sealed letter that opens on a future date or moment — a grandchild’s 18th birthday, a wedding day. Encrypted until then.',
    cta: 'Write a future message', href: '/future',
  },
  documents: {
    icon: 'ti-file-text', title: 'Important documents',
    body: 'Attach documents worth keeping — certificates, letters, records. This section is optional and coming soon.',
    optional: true,
  },
  tree: {
    icon: 'ti-git-fork', title: 'Family tree',
    body: 'Build the tree step by step — parents, siblings, grandparents, and beyond — so everyone connects.',
    cta: 'Open the tree builder', href: '/tree/build',
  },
};

function HubStep({
  step, onNext, onBack, router,
}: {
  step: StepId;
  onNext: () => void;
  onBack: () => void;
  router: ReturnType<typeof useRouter>;
}) {
  const c = HUB_CONTENT[step];
  return (
    <div className="fw">
      <div className="ftit serif">{c.title}</div>
      <div className="fsub">{c.body}</div>
      <div className="tout" style={{ padding: 28, textAlign: 'center' }}>
        <div className="fi-icon" style={{ margin: '0 auto 12px', width: 48, height: 48, fontSize: 22 }}>
          <i className={`ti ${c.icon}`} />
        </div>
        {c.href && c.cta && (
          <button className="bp" onClick={() => router.push(c.href!)}>
            {c.cta} →
          </button>
        )}
        <div style={{ fontSize: 11, color: 'var(--ink4)', marginTop: 12 }}>
          {c.optional ? 'Optional — you can skip this.' : 'You can do this now, or skip and come back any time — your progress is saved.'}
        </div>
      </div>
      <div className="brow">
        <button className="bb" onClick={onBack}>Back</button>
        <button className="bp" onClick={onNext}>{c.optional ? 'Skip' : 'Continue'}</button>
      </div>
    </div>
  );
}

const STEP_KEY = 'ank-begin-step';

export default function BeginPage() {
  const router = useRouter();
  const { state, ini, set, reset } = useFlow();
  const { user, configured, loading } = useUser();
  const [step, setStepRaw] = useState<Step>('family');
  const [saving, setSaving] = useState(false);
  const [chapterTab, setChapterTab] = useState<'w' | 'r' | 't'>('w');
  const [genMsg, setGenMsg] = useState('Reading their story…');

  // Move through the ordered stages by index.
  function goNext() {
    const i = STEP_IDS.indexOf(step as StepId);
    if (i >= 0 && i < STEP_IDS.length - 1) setStep(STEP_IDS[i + 1]);
  }
  function goBack() {
    const i = STEP_IDS.indexOf(step as StepId);
    if (i > 0) setStep(STEP_IDS[i - 1]);
  }

  // Persist the current step so navigating away (e.g. to sign in) and back
  // resumes exactly where you were — no re-asking, no lost answers (Bug 1).
  function setStep(s: Step) {
    setStepRaw(s);
    try {
      // 'gen' is transient — never resume into the loading screen.
      sessionStorage.setItem(STEP_KEY, s === 'gen' ? 'story' : s);
    } catch {
      /* ignore */
    }
  }

  useEffect(() => {
    try {
      const saved = sessionStorage.getItem(STEP_KEY) as StepId | null;
      // Only resume into a stage that still exists (old builds used different ids).
      if (saved && STEP_IDS.includes(saved)) setStepRaw(saved);
    } catch {
      /* ignore */
    }
  }, []);

  // Require an account before starting, so every answer is saved and can be
  // continued later (Bug 6). Middleware also enforces this server-side.
  useEffect(() => {
    if (!loading && configured && !user) router.replace('/auth?next=/begin');
  }, [loading, configured, user, router]);

  const hasVoice = Object.keys(state.recs).length > 0;

  // ── Contextual suggestions ────────────────────────────────────────────────
  const knownSugVisible = state.known.trim().length >= 3;
  const q1Lower = state.q1.toLowerCase();
  const q1SugVisible = q1Lower.length >= 8;
  const q1Set =
    q1Lower.includes('bak') || q1Lower.includes('cook') || q1Lower.includes('bread')
      ? Q1_FOLLOWUPS.bake
      : q1Lower.includes('teach') || q1Lower.includes('school')
        ? Q1_FOLLOWUPS.teach
        : q1Lower.includes('farm') || q1Lower.includes('land')
          ? Q1_FOLLOWUPS.farm
          : Q1_FOLLOWUPS.def;

  function appendKnown(text: string) {
    const c = state.known.trim();
    set('known', c ? `${c}${c.endsWith('.') ? ' ' : '. '}${text}` : text);
  }
  function appendQ1(text: string) {
    set('q1', state.q1 + (state.q1.trim() ? '\n' : '') + text);
  }

  // ── New questionnaire helpers ─────────────────────────────────────────────
  function setAnswer(id: string, value: string) {
    set('answers', { ...state.answers, [id]: value });
  }
  function toggleChoice(id: string, option: string, multi: boolean) {
    const current = (state.answers[id] ?? '').split('|').filter(Boolean);
    let next: string[];
    if (multi) {
      next = current.includes(option) ? current.filter((o) => o !== option) : [...current, option];
    } else {
      next = current.includes(option) ? [] : [option];
    }
    setAnswer(id, next.join('|'));
  }
  const isChosen = (id: string, option: string) =>
    (state.answers[id] ?? '').split('|').includes(option);

  // ── Timeline milestone form ───────────────────────────────────────────────
  const [ms, setMs] = useState<{ type: string; year: string; detail: string }>({
    type: MILESTONE_TYPES[0], year: '', detail: '',
  });
  function addMilestone() {
    if (!ms.year.trim() && !ms.detail.trim()) return;
    set('milestones', [...state.milestones, ms].sort((a, b) => Number(a.year) - Number(b.year)));
    setMs({ type: MILESTONE_TYPES[0], year: '', detail: '' });
  }
  function removeMilestone(i: number) {
    set('milestones', state.milestones.filter((_, j) => j !== i));
  }

  // ── Photo upload (mock: data URL) ─────────────────────────────────────────
  const [faceMsg, setFaceMsg] = useState('');
  function onPhoto(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      const url = ev.target?.result as string;
      set('photo', url);
      setTimeout(() => {
        const n = state.name.trim();
        setFaceMsg(n ? `Face recognised — linked to ${n}` : 'Face detected — add a name to link');
      }, 1000);
    };
    reader.readAsDataURL(file);
  }

  // ── Generate the chapter ──────────────────────────────────────────────────
  async function generate() {
    setStep('gen');
    const cycle = ['Reading their story…', 'Gathering the fragments…', 'Writing their chapter…'];
    let i = 0;
    const ticker = setInterval(() => {
      i = (i + 1) % cycle.length;
      setGenMsg(cycle[i]);
    }, 1900);

    try {
      const res = await fetch('/api/story/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: state.name, year: state.year, town: state.town, known: state.known,
          answers: state.answers, milestones: state.milestones,
          who: state.who, language: state.language || 'en', version: 'full',
        }),
      });
      const data = await res.json();
      if (!res.ok || !Array.isArray(data?.bodyParagraphs)) {
        // Never trust an error body (e.g. {error:"..."}) as a finished chapter —
        // that shape is missing tags/timeline and crashes the chapter view.
        set('chapter', {
          bodyParagraphs: [data?.error || 'Could not write the chapter right now. Please try again.'],
          tags: [], quote: '', timeline: [],
        });
      } else {
        set('chapter', data as ChapterResult);
      }
    } catch {
      set('chapter', {
        bodyParagraphs: ['Could not connect — check your internet and try again.'],
        tags: [], quote: '', timeline: [],
      });
    } finally {
      clearInterval(ticker);
      setStep('review');
    }
  }

  const ch = state.chapter;
  const firstName = (state.name || 'this person').split(' ')[0];

  const suggested = REGIONS.find((r) => r.id === state.region)?.suggests ?? ['en'];

  // ── Refine the chapter: fix grammar, translate, or change tone (AI writing) ─
  const [polishBusy, setPolishBusy] = useState('');
  const [polishPreview, setPolishPreview] = useState<string | null>(null);
  async function polishChapter(mode: 'fix' | 'translate' | 'rewrite', tone?: string) {
    if (!ch) return;
    setPolishBusy(tone || mode);
    setPolishPreview(null);
    try {
      const res = await fetch('/api/text/polish', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: ch.bodyParagraphs.join('\n\n'),
          mode,
          tone,
          targetLanguage: mode === 'translate' ? 'English' : englishName(state.language || 'en'),
        }),
      });
      const data = await res.json();
      setPolishPreview(data.text || '');
    } catch {
      setPolishPreview(null);
    } finally {
      setPolishBusy('');
    }
  }
  function approvePolish() {
    if (polishPreview && ch) {
      set('chapter', { ...ch, bodyParagraphs: polishPreview.split(/\n\n+/).filter(Boolean) });
    }
    setPolishPreview(null);
  }

  async function requestSave() {
    // Account required to save and protect private family data (must-have #4) —
    // except in demo mode, which persists to the in-browser sample store.
    if (!isDemo() && configured && !user) {
      router.push('/auth?next=/begin');
      return;
    }
    setSaving(true); // start the ceremony immediately
    // Persist in the background while the ceremony plays (real DB, or demo store).
    if (isDemo() || (configured && user)) {
      try {
        const ctx = await getFamilyContext();
        if (ctx) {
          const memberId = await saveMember(state, ctx.familyId);
          if (memberId) sessionStorage.setItem('ank-last-member', memberId);
        }
      } catch (err) {
        console.error('Saving to the archive failed:', err);
      }
    }
  }

  return (
    <div>
      {/* ── STEP 0: REGION + LANGUAGE ───────────────────────────────────── */}
      {step === 'family' && (
        <>
          <Stepper current="family" onJump={(id) => setStep(id)} />
          <div className="fw">
            <div
              className="tout"
              style={{ padding: 14, marginBottom: 18, display: 'flex', alignItems: 'center', gap: 12, cursor: 'pointer' }}
              onClick={() => router.push('/assistant')}
            >
              <div className="fi-icon" style={{ margin: 0, width: 38, height: 38, fontSize: 18 }}>
                <i className="ti ti-sparkles" />
              </div>
              <div style={{ flex: 1 }}>
                <div style={{ fontSize: 14, fontWeight: 500 }}>Prefer to just talk?</div>
                <div style={{ fontSize: 12, color: 'var(--ink3)' }}>
                  Chat with the AI assistant and it fills the profile for you.
                </div>
              </div>
              <i className="ti ti-arrow-right" style={{ color: 'var(--g3)' }} />
            </div>

            <div className="ftit serif">Who are you starting with?</div>
            <div className="fsub">
              Add every family member over time. Start with whoever matters most right now.
            </div>
            <div className="who-grid">
              {WHO_OPTIONS.map((o) => (
                <div
                  key={o.v}
                  className={`wo${state.who === o.v ? ' sel' : ''}`}
                  onClick={() => set('who', o.v)}
                >
                  <div className="wo-c">
                    <i className="ti ti-check" style={{ fontSize: 9 }} />
                  </div>
                  <div className="wo-ic">
                    <i className={`ti ${o.icon}`} />
                  </div>
                  <div className="wo-t">{o.t}</div>
                  <div className="wo-s">{o.s}</div>
                </div>
              ))}
            </div>

            <div className="slbl">Where is your family from?</div>
            <div className="fsub" style={{ marginBottom: 12 }}>
              We&apos;ll suggest the languages spoken there — but every language stays open to you.
            </div>
            <div className="who-grid" style={{ gridTemplateColumns: 'repeat(2, 1fr)' }}>
              {REGIONS.map((r) => (
                <div
                  key={r.id}
                  className={`wo${state.region === r.id ? ' sel' : ''}`}
                  onClick={() => {
                    set('region', r.id);
                    set('language', r.suggests[0]);
                  }}
                >
                  <div className="wo-c">
                    <i className="ti ti-check" style={{ fontSize: 9 }} />
                  </div>
                  <div className="wo-ic" style={{ fontSize: 24 }}>{r.flag}</div>
                  <div className="wo-t">{r.label}</div>
                </div>
              ))}
            </div>

            {state.region && (
              <div className="field" style={{ marginTop: 14 }}>
                <label className="fl">Suggested for you</label>
                <div className="sug-c" style={{ marginBottom: 12 }}>
                  {suggested.map((code) => {
                    const lang = LANGUAGES.find((l) => l.code === code);
                    if (!lang) return null;
                    return (
                      <button
                        key={code}
                        className="schip"
                        style={state.language === code ? { borderColor: 'var(--g)', color: 'var(--g3)', fontWeight: 500 } : undefined}
                        onClick={() => set('language', code)}
                      >
                        {lang.native}
                      </button>
                    );
                  })}
                </div>
                <label className="fl">All languages</label>
                <select className="fi2" value={state.language} onChange={(e) => set('language', e.target.value)}>
                  {LANGUAGES.map((l) => (
                    <option key={l.code} value={l.code}>
                      {l.native} — {l.english}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div
              className="ibox"
              style={{ background: 'var(--paper2)', borderColor: 'var(--paper3)', color: 'var(--ink3)' }}
            >
              <i className="ti ti-accessible" /> Filling this for an elderly person? Try{' '}
              <b style={{ cursor: 'pointer', color: 'var(--g3)' }} onClick={() => router.push('/elderly')}>
                &nbsp;Voice-only mode&nbsp;
              </b>{' '}
              — large text, one question at a time, just speaking.
            </div>
            <div className="brow">
              <button className="bb" onClick={() => router.push('/archive')}>Cancel</button>
              <button className="bp" disabled={!state.who || !state.region} onClick={goNext}>
                Continue
              </button>
            </div>
          </div>
        </>
      )}

      {/* ── STEP 2: BASICS ──────────────────────────────────────────────── */}
      {step === 'basics' && (
        <>
          <Stepper current="basics" onJump={(id) => setStep(id)} />
          <div className="fw">
            <div className="ftit serif">Tell us about them</div>
            <div className="fsub">
              Everything can be edited any time. Nothing is final until you want it to be.
            </div>
            <div className="field">
              <label className="fl">Full name</label>
              <input
                className="fi2"
                placeholder={regionPlaceholder(state.region, 'name', 'e.g. Margaret Ellis')}
                value={state.name}
                onChange={(e) => set('name', e.target.value)}
              />
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
              <div className="field">
                <label className="fl">Birth year</label>
                <input
                  className="fi2"
                  placeholder="e.g. 1942"
                  value={state.year}
                  onChange={(e) => set('year', e.target.value)}
                />
              </div>
              <div className="field">
                <label className="fl">Where they grew up</label>
                <input
                  className="fi2"
                  placeholder={regionPlaceholder(state.region, 'town', 'e.g. Bristol, Nairobi…')}
                  value={state.town}
                  onChange={(e) => set('town', e.target.value)}
                />
              </div>
            </div>
            <div className="field">
              <label className="fl">
                Relationship status{' '}
                <span style={{ textTransform: 'none', letterSpacing: 0, color: 'var(--ink4)' }}>(optional)</span>
              </label>
              <select
                className="fi2"
                value={state.relationshipStatus}
                onChange={(e) => set('relationshipStatus', e.target.value)}
              >
                <option value="">Prefer not to say</option>
                <option>Single</option>
                <option>In a relationship</option>
                <option>Married</option>
                <option>Divorced</option>
                <option>Widowed</option>
              </select>
            </div>
            <div className="field">
              <label className="fl">Known for in your family</label>
              <div className="vrow">
                <input
                  className="fi2"
                  placeholder="Best cook, always had a story…"
                  style={{ flex: 1 }}
                  value={state.known}
                  onChange={(e) => set('known', e.target.value)}
                />
              </div>
              <VoiceRecorder
                captureAudio
                language={state.language}
                id="known"
                label="Speak"
                iconOnly
                demoText={DEMO.known}
                onTranscript={(txt) => set('known', txt)}
              />
              {knownSugVisible && (
                <div className="sug show">
                  <div className="sug-l">
                    <i className="ti ti-sparkles" style={{ fontSize: 12 }} /> Examples — tap to add
                  </div>
                  <div className="sug-c">
                    {regionKnownSuggestions(state.region).map((s) => (
                      <button className="schip" key={s} onClick={() => appendKnown(s)}>
                        {s}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
            <div className="field">
              <label className="fl">
                Photo{' '}
                <span style={{ fontSize: 10, color: 'var(--ink4)', textTransform: 'none', letterSpacing: 0 }}>
                  (optional)
                </span>
              </label>
              <label className="pdrop" htmlFor="pup" style={{ display: 'block' }}>
                {state.photo ? (
                  <img
                    src={state.photo}
                    alt=""
                    style={{ width: 76, height: 76, borderRadius: '50%', objectFit: 'cover', border: '2px solid var(--g2)' }}
                  />
                ) : (
                  <>
                    <div style={{ fontSize: 26, color: 'var(--paper3)', marginBottom: 6 }}>
                      <i className="ti ti-camera" />
                    </div>
                    <div style={{ fontSize: 12, color: 'var(--ink3)', fontWeight: 300 }}>
                      Tap to add a photo — faces are recognised and linked
                    </div>
                  </>
                )}
              </label>
              <input type="file" id="pup" accept="image/*" onChange={onPhoto} />
              {faceMsg && (
                <div className="frec show">
                  <i className="ti ti-face-id" /> <span>{faceMsg}</span>
                </div>
              )}
            </div>
            <div className="enote">
              <i className="ti ti-pencil" style={{ color: 'var(--g)' }} /> Edit any field any time
              from the archive.
            </div>
            <div className="brow">
              <button className="bb" onClick={goBack}>
                Back
              </button>
              <button className="bp" disabled={state.name.trim().length < 2} onClick={goNext}>
                Continue
              </button>
            </div>
          </div>
        </>
      )}

      {/* ── STEP 3: STORY ───────────────────────────────────────────────── */}
      {step === 'story' && (
        <>
          <Stepper current="story" onJump={(id) => setStep(id)} />
          <div className="fw">
            <div className="ftit serif">Their life story</div>
            <div className="fsub">
              Tap an answer — or type your own. Each one takes seconds, and together they become their
              story.
            </div>

            {QUESTIONS.map((q) => (
              <div className="field" key={q.id}>
                <label className="fl">
                  {tailorLabel(q.label, state.who, q.id)}
                  {q.hint && (
                    <span style={{ textTransform: 'none', letterSpacing: 0, color: 'var(--ink4)' }}>
                      {' '}· {q.hint}
                    </span>
                  )}
                </label>

                {q.type === 'choice' ? (
                  <>
                    <div className="sug-c" style={{ marginBottom: 8 }}>
                      {q.options!.map((opt) => (
                        <button
                          key={opt}
                          className="schip"
                          onClick={() => toggleChoice(q.id, opt, Boolean(q.multi))}
                          style={
                            isChosen(q.id, opt)
                              ? { borderColor: 'var(--g)', background: 'var(--g5)', color: 'var(--g3)', fontWeight: 500 }
                              : undefined
                          }
                        >
                          {isChosen(q.id, opt) && <i className="ti ti-check" style={{ fontSize: 10, marginRight: 4 }} />}
                          {opt}
                        </button>
                      ))}
                    </div>
                    <input
                      className="fi2"
                      placeholder="…or type your own"
                      defaultValue={
                        (state.answers[q.id] ?? '')
                          .split('|')
                          .filter((v) => !q.options!.includes(v))
                          .join(', ')
                      }
                      onBlur={(e) => {
                        const own = e.target.value.trim();
                        const chosen = (state.answers[q.id] ?? '').split('|').filter((v) => q.options!.includes(v));
                        setAnswer(q.id, [...chosen, ...(own ? [own] : [])].join('|'));
                      }}
                    />
                  </>
                ) : (
                  <>
                    {q.voice && (
                      <VoiceRecorder
                        captureAudio
                        language={state.language}
                        id={q.id}
                        label="Speak your answer"
                        demoText={regionDemoText(state.region, q.id, DEMO.q1)}
                        onTranscript={(txt) => setAnswer(q.id, txt)}
                      />
                    )}
                    <textarea
                      className="fta"
                      rows={3}
                      placeholder={regionPlaceholder(state.region, q.id, q.placeholder)}
                      value={state.answers[q.id] ?? ''}
                      onChange={(e) => setAnswer(q.id, e.target.value)}
                    />
                  </>
                )}
              </div>
            ))}

            <div className="brow" style={{ marginTop: 20 }}>
              <button className="bb" onClick={goBack}>Back</button>
              <button className="bp" onClick={goNext}>Continue</button>
            </div>
          </div>
        </>
      )}

      {/* ── STEP 4: QUESTIONNAIRE & MEMORIES (quick favourites) ─────────────── */}
      {step === 'quick' && (
        <>
          <Stepper current="quick" onJump={(id) => setStep(id)} />
          <div className="fw">
            <div className="ftit serif">Questionnaire &amp; memories</div>
            <div className="fsub">
              Little details that make a profile feel like <em>them</em>. All optional — answer any
              that fit.
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 10, marginBottom: 20 }}>
              {QUICK_QUESTIONS.map((q) => (
                <div key={q.id}>
                  <label className="fl" style={{ marginBottom: 4 }}>{q.label}</label>
                  <input
                    className="fi2"
                    placeholder={q.placeholder}
                    value={state.answers[q.id] ?? ''}
                    onChange={(e) => setAnswer(q.id, e.target.value)}
                  />
                </div>
              ))}
            </div>
            <div className="brow">
              <button className="bb" onClick={goBack}>Back</button>
              <button className="bp" onClick={goNext}>Continue</button>
            </div>
          </div>
        </>
      )}

      {/* ── STEPS 5–8, 11: media & tools that live in dedicated pages ───────── */}
      {HUB_STEPS.includes(step as StepId) && (
        <>
          <Stepper current={step as StepId} onJump={(id) => setStep(id)} />
          <HubStep step={step as StepId} onNext={goNext} onBack={goBack} router={router} />
        </>
      )}

      {/* ── STEP 10: SOCIAL MEDIA ──────────────────────────────────────────── */}
      {step === 'social' && (
        <>
          <Stepper current="social" onJump={(id) => setStep(id)} />
          <div className="fw">
            <div className="ftit serif">Social &amp; web links</div>
            <div className="fsub">
              Add profiles or a website so family can find and remember them online. All optional.
            </div>
            <div style={{ display: 'grid', gap: 8 }}>
              {SOCIAL_LINKS.map((s) => (
                <div key={s.id} style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <div className="fi-icon" style={{ margin: 0, width: 34, height: 34, flexShrink: 0 }}>
                    <i className={`ti ${s.icon}`} />
                  </div>
                  <input
                    className="fi2"
                    style={{ flex: 1 }}
                    placeholder={`${s.label} — ${s.placeholder}`}
                    value={state.socials[s.id] ?? ''}
                    onChange={(e) => set('socials', { ...state.socials, [s.id]: e.target.value })}
                  />
                </div>
              ))}
            </div>
            <div className="brow" style={{ marginTop: 20 }}>
              <button className="bb" onClick={goBack}>Back</button>
              <button className="bp" onClick={goNext}>Continue</button>
            </div>
          </div>
        </>
      )}

      {/* ── STEP 12: TIMELINE & MAJOR LIFE EVENTS ──────────────────────────── */}
      {step === 'timeline' && (
        <>
          <Stepper current="timeline" onJump={(id) => setStep(id)} />
          <div className="fw">
            <div className="ftit serif">Timeline &amp; major life events</div>
            <div className="fsub">
              Add the moments that mattered — birth, school, marriage, career, awards, and more.
            </div>
            {state.milestones.length > 0 && (
              <div className="tl" style={{ marginBottom: 12 }}>
                {state.milestones.map((m, i) => (
                  <div className="tli" key={i}>
                    <div className="tly">{m.year || '—'}</div>
                    <div className="tlt">
                      {m.type}
                      {m.detail ? ` · ${m.detail}` : ''}
                      <button
                        className="bb"
                        style={{ padding: '2px 8px', fontSize: 10, marginLeft: 8 }}
                        onClick={() => removeMilestone(i)}
                      >
                        remove
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
            <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 70px', gap: 8 }}>
              <select className="fi2" value={ms.type} onChange={(e) => setMs({ ...ms, type: e.target.value })}>
                {MILESTONE_TYPES.map((t) => (
                  <option key={t}>{t}</option>
                ))}
              </select>
              <input className="fi2" placeholder="Year" value={ms.year} onChange={(e) => setMs({ ...ms, year: e.target.value })} />
            </div>
            <input
              className="fi2"
              style={{ marginTop: 8 }}
              placeholder="A detail (optional) — e.g. married in Delhi"
              value={ms.detail}
              onChange={(e) => setMs({ ...ms, detail: e.target.value })}
            />
            <button className="bb" style={{ marginTop: 8 }} onClick={addMilestone}>
              + Add milestone
            </button>
            <div className="brow" style={{ marginTop: 20 }}>
              <button className="bb" onClick={goBack}>Back</button>
              <button className="bp" onClick={goNext}>Continue to review</button>
            </div>
          </div>
        </>
      )}

      {/* ── GENERATING ──────────────────────────────────────────────────── */}
      {step === 'gen' && (
        <div className="fw" style={{ textAlign: 'center', paddingTop: 90 }}>
          <div
            style={{
              width: 50, height: 50, border: '2px solid var(--paper3)', borderTopColor: 'var(--g)',
              borderRadius: '50%', animation: 'spin 1s linear infinite', margin: '0 auto 26px',
            }}
          />
          <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>
          <div className="serif" style={{ fontSize: 30, marginBottom: 8 }}>
            {genMsg}
          </div>
          <div style={{ fontSize: 13, color: 'var(--ink3)', fontWeight: 300 }}>
            The beginning of something permanent
          </div>
        </div>
      )}

      {/* ── STEP 4: CHAPTER ─────────────────────────────────────────────── */}
      {step === 'review' && !ch && (
        <>
          <Stepper current="review" onJump={(id) => setStep(id)} />
          <div className="fw" style={{ textAlign: 'center' }}>
            <div className="ftit serif">Review &amp; publish</div>
            <div className="fsub">
              That&apos;s everything. Generate {firstName}&apos;s chapter from what you shared — you can
              refine and edit it before saving.
            </div>
            <div className="tout" style={{ padding: 24 }}>
              <div style={{ fontSize: 13, color: 'var(--ink3)', marginBottom: 4 }}>Ready to write</div>
              <div className="serif" style={{ fontSize: 22, marginBottom: 12 }}>{state.name || 'This person'}</div>
              <button className="bp" onClick={generate}>Write their chapter ✦</button>
            </div>
            <div className="brow">
              <button className="bb" onClick={goBack}>Back</button>
            </div>
          </div>
        </>
      )}

      {step === 'review' && ch && (
        <>
          <Stepper current="review" onJump={(id) => setStep(id)} />
          <div className="fw" style={{ maxWidth: 620 }}>
            <div className="ftit serif">{firstName}&apos;s chapter</div>
            <div className="fsub">Read both versions. Edit anything. Then save it forever.</div>

            <div className="swrap" style={{ marginBottom: 14 }}>
              <div className="shead">
                <div className="sav">
                  {state.photo ? <img src={state.photo} alt="" /> : ini}
                </div>
                <div>
                  <div className="sname">{state.name}</div>
                  <div className="smeta">
                    {state.year ? `b. ${state.year}` : ''}
                    {state.town ? `${state.year ? ' · ' : ''}${state.town}` : ''}
                  </div>
                </div>
              </div>

              {hasVoice && (
                <VoicePlayback variant="dark" label={`${state.name}'s voice`} bars={20} />
              )}

              <div className="stabs">
                <button className={`stab${chapterTab === 'w' ? ' on' : ''}`} onClick={() => setChapterTab('w')}>
                  Written chapter
                </button>
                <button className={`stab${chapterTab === 'r' ? ' on' : ''}`} onClick={() => setChapterTab('r')}>
                  Your words
                </button>
                <button className={`stab${chapterTab === 't' ? ' on' : ''}`} onClick={() => setChapterTab('t')}>
                  Timeline
                </button>
              </div>

              {chapterTab === 'w' && (
                <>
                  <div className="sbody">
                    {ch.bodyParagraphs.map((p, i) => (
                      <p key={i}>{p}</p>
                    ))}
                    {ch.quote && <div className="squote">{ch.quote}</div>}
                  </div>
                  {ch.tags.length > 0 && (
                    <div className="stags">
                      {ch.tags.map((tg) => (
                        <span className="stag" key={tg}>
                          {tg}
                        </span>
                      ))}
                    </div>
                  )}
                </>
              )}

              {chapterTab === 'r' && (
                <div className="sraw">
                  {[
                    ...QUESTIONS.map((q) => {
                      const v = (state.answers[q.id] ?? '').split('|').filter(Boolean).join(', ');
                      return v ? `${tailorLabel(q.label, state.who, q.id)}\n${v}` : '';
                    }),
                    ...QUICK_QUESTIONS.map((q) => {
                      const v = (state.answers[q.id] ?? '').trim();
                      return v ? `${q.label}: ${v}` : '';
                    }),
                  ]
                    .filter(Boolean)
                    .join('\n\n') || 'Your own words appear here.'}
                </div>
              )}

              {chapterTab === 't' && (
                <div style={{ padding: 20 }}>
                  <div className="tl">
                    {ch.timeline.length > 0 ? (
                      ch.timeline.map((e, i) => (
                        <div className="tli" key={i}>
                          <div className="tly">{e.year}</div>
                          <div className="tlt">{e.title}</div>
                        </div>
                      ))
                    ) : (
                      <div style={{ fontSize: 12, color: 'var(--ink4)' }}>
                        Add life events in the story step to build the timeline.
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Refine: fix grammar, translate to English, or change the tone. */}
            <div className="tout" style={{ padding: 14, marginBottom: 14 }}>
              <div className="slbl" style={{ marginTop: 0 }}>Refine this chapter</div>
              <div className="sug-c" style={{ marginBottom: 10 }}>
                <button className="schip" onClick={() => polishChapter('fix')} disabled={!!polishBusy}>
                  Fix grammar
                </button>
                <button className="schip" onClick={() => polishChapter('translate')} disabled={!!polishBusy}>
                  Translate to English
                </button>
              </div>
              <div className="fl">Change the tone</div>
              <div className="sug-c">
                {(['formal', 'emotional', 'storytelling', 'humorous', 'concise'] as const).map((t) => (
                  <button
                    key={t}
                    className="schip"
                    onClick={() => polishChapter('rewrite', t)}
                    disabled={!!polishBusy}
                  >
                    {t[0].toUpperCase() + t.slice(1)}
                  </button>
                ))}
              </div>
              {polishBusy && <div className="vstat" style={{ marginTop: 8 }}>Rewriting…</div>}
              {polishPreview && (
                <div className="sug show" style={{ display: 'block', marginTop: 10 }}>
                  <div className="sug-l">
                    <i className="ti ti-sparkles" style={{ fontSize: 12 }} /> Preview — nothing changes
                    until you approve
                  </div>
                  <div className="sbody" style={{ padding: 0, fontSize: 14 }}>
                    {polishPreview.split(/\n\n+/).map((p, i) => (
                      <p key={i}>{p}</p>
                    ))}
                  </div>
                  <div style={{ display: 'flex', gap: 8, marginTop: 8 }}>
                    <button className="ibtn" onClick={approvePolish}>
                      Use this ✓
                    </button>
                    <button className="bb" style={{ padding: '8px 14px', fontSize: 12 }} onClick={() => setPolishPreview(null)}>
                      Discard
                    </button>
                  </div>
                </div>
              )}
            </div>

            <div className="enote" style={{ marginBottom: 14 }}>
              <i className="ti ti-pencil" style={{ color: 'var(--g)' }} /> The chapter can be edited
              any time. Never changed without your permission.
            </div>
            <div
              className="ibox"
              style={{ cursor: 'pointer' }}
              onClick={() => router.push('/profile')}
            >
              <i className="ti ti-layout-grid" /> See six versions of {firstName}&apos;s story — a
              short bio, the full chapter, a premium emotional version, a timeline, a children&apos;s
              version, and a first-person legacy letter. →
            </div>
            <div className="brow">
              <button className="bb" onClick={() => setStep('story')}>
                Edit answers
              </button>
              <button className="bp" onClick={requestSave}>
                Save to archive forever ✦
              </button>
            </div>
          </div>
        </>
      )}

      <SaveCeremony
        open={saving}
        onClose={() => {
          // Clear the flow so the next member starts fresh (no leftover answers).
          reset();
          try {
            sessionStorage.removeItem(STEP_KEY);
          } catch {
            /* ignore */
          }
          router.push('/archive');
        }}
      />
    </div>
  );
}
