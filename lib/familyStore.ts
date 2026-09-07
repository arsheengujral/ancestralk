'use client';

import { createClient } from '@/lib/supabase/client';
import type { FlowState, ChapterResult } from '@/components/FlowProvider';
import type { TraditionItem } from '@/lib/traditions';
import type { MapPlace, PlaceType } from '@/lib/mapPlaces';
import type { ImportPreview } from '@/lib/importParsers';
import { takeAllAudio } from '@/lib/voiceBuffer';
import { isDemo, demo, DEMO_FAMILY_ID, DEMO_PROFILE_ID } from '@/lib/demo';

/**
 * Client-side data layer connecting the screens to Supabase. When the user is
 * signed in and Supabase is configured, these persist to / read from the real
 * database (subject to RLS). When not, callers fall back to the in-browser
 * sessionStorage behaviour, so the app keeps working without an account.
 */

export interface FamilyContext {
  familyId: string;
  profileId: string;
}

export interface SavedMember {
  id: string;
  full_name: string | null;
  birth_year: string | null;
  hometown: string | null;
  known_for?: string | null;
  relationship_status?: string | null;
  relationship: string | null;
  social_links?: Record<string, string> | null;
  photo_url: string | null;
  role: string;
  is_admin: boolean;
}

/** Drop blank social links so we never store empty strings. */
function cleanSocials(socials: Record<string, string>): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [k, v] of Object.entries(socials ?? {})) {
    const trimmed = (v ?? '').trim();
    if (trimmed) out[k] = trimmed;
  }
  return out;
}

/** Shape of stories.raw_answers as written by saveMember. */
export interface StoredRawAnswers {
  answers?: Record<string, string>;
  milestones?: { type: string; year: string; detail: string }[];
  known?: string;
}

export interface SavedStory {
  written_version: string | null;
  raw_answers: StoredRawAnswers | null;
  tags: string[] | null;
  portrait_quote: string | null;
  language: string | null;
  versions: Record<string, ChapterResult> | null;
}

/** True when there's an active session AND Supabase is configured. */
export async function isDbActive(): Promise<boolean> {
  if (isDemo()) return true;
  const supabase = createClient();
  if (!supabase) return false;
  const { data } = await supabase.auth.getUser();
  return Boolean(data.user);
}

/** Ensure the user has a family + owner profile; returns their ids. */
export async function getFamilyContext(): Promise<FamilyContext | null> {
  if (isDemo()) return { familyId: DEMO_FAMILY_ID, profileId: DEMO_PROFILE_ID };
  const res = await fetch('/api/family/ensure', { method: 'POST' });
  if (!res.ok) return null;
  const data = await res.json();
  if (!data.familyId) return null;
  return { familyId: data.familyId, profileId: data.profileId };
}

/**
 * Persist a recorded family member: their profile, the generated chapter (as the
 * "full" version), their raw answers, and any timeline events. Returns the new
 * profile id, or null on failure.
 */
export async function saveMember(state: FlowState, familyId: string): Promise<string | null> {
  if (isDemo()) return demo.saveMember(state);
  const supabase = createClient();
  if (!supabase) return null;

  // Upload the avatar (a data URL captured in the flow) to private storage.
  let photoPath: string | null = null;
  if (state.photo && state.photo.startsWith('data:')) {
    try {
      const blob = await dataUrlToBlob(state.photo);
      photoPath = await uploadMedia('photos', familyId, blob, extFromType(blob.type));
    } catch (err) {
      console.error('saveMember: avatar upload failed', err);
    }
  }

  const { data: profile, error: profErr } = await supabase
    .from('profiles')
    .insert({
      family_id: familyId,
      full_name: state.name || 'A family member',
      birth_year: state.year || null,
      hometown: state.town || null,
      known_for: state.known || null,
      relationship_status: state.relationshipStatus || null,
      relationship: state.who || null,
      social_links: cleanSocials(state.socials),
      photo_url: photoPath,
      role: 'contributor',
    })
    .select('id')
    .single();
  if (profErr || !profile) {
    console.error('saveMember: profile insert failed', profErr);
    return null;
  }

  const chapter = state.chapter;
  const { error: storyErr } = await supabase.from('stories').insert({
    family_id: familyId,
    profile_id: profile.id,
    written_version: chapter?.bodyParagraphs.join('\n\n') ?? null,
    raw_answers: { answers: state.answers, milestones: state.milestones, known: state.known },
    tags: chapter?.tags ?? [],
    portrait_quote: chapter?.quote ?? null,
    language: state.language || 'en',
    versions: chapter ? { full: chapter } : {},
  });
  if (storyErr) console.error('saveMember: story insert failed', storyErr);

  if (chapter?.timeline?.length) {
    const events = chapter.timeline.map((e, i) => ({
      family_id: familyId,
      profile_id: profile.id,
      year: e.year,
      title: e.title,
      sort_order: i,
    }));
    const { error: tlErr } = await supabase.from('timeline_events').insert(events);
    if (tlErr) console.error('saveMember: timeline insert failed', tlErr);
  }

  // Upload any REAL voice recordings captured during onboarding (lib/voiceBuffer).
  const transcripts: Record<string, string> = { known: state.known, ...state.answers };
  for (const [qid, blob] of takeAllAudio()) {
    const path = await uploadMedia('voice-recordings', familyId, blob, extFromType(blob.type));
    if (path) {
      await supabase.from('voice_recordings').insert({
        family_id: familyId,
        profile_id: profile.id,
        question_id: qid,
        storage_path: path,
        transcript: transcripts[qid] ?? null,
        language: state.language || 'en',
      });
    }
  }

  return profile.id;
}

/** Turn a stored photo path into a signed URL (leaves http(s) URLs untouched). */
async function resolvePhoto(photoUrl: string | null): Promise<string | null> {
  if (!photoUrl) return null;
  if (photoUrl.startsWith('http')) return photoUrl;
  return (await signedUrl('photos', photoUrl)) ?? null;
}

/** All members of the user's family, newest first. */
export async function loadMembers(): Promise<SavedMember[]> {
  if (isDemo()) return demo.members();
  const supabase = createClient();
  if (!supabase) return [];
  const { data, error } = await supabase
    .from('profiles')
    .select('id, full_name, birth_year, hometown, relationship, photo_url, role, is_admin')
    .order('created_at', { ascending: true });
  if (error) {
    console.error('loadMembers failed', error);
    return [];
  }
  const members = (data ?? []) as SavedMember[];
  for (const m of members) m.photo_url = await resolvePhoto(m.photo_url);
  return members;
}

/** A member plus their most recent story (with the six versions). */
export async function loadMemberWithStory(
  profileId: string,
): Promise<{ member: SavedMember; story: SavedStory | null } | null> {
  if (isDemo()) return demo.memberStory(profileId);
  const supabase = createClient();
  if (!supabase) return null;
  const { data: member } = await supabase
    .from('profiles')
    .select('id, full_name, birth_year, hometown, known_for, relationship_status, relationship, social_links, photo_url, role, is_admin')
    .eq('id', profileId)
    .maybeSingle();
  if (!member) return null;
  (member as SavedMember).photo_url = await resolvePhoto((member as SavedMember).photo_url);
  const { data: story } = await supabase
    .from('stories')
    .select('written_version, raw_answers, tags, portrait_quote, language, versions')
    .eq('profile_id', profileId)
    .order('updated_at', { ascending: false })
    .limit(1)
    .maybeSingle();
  return { member: member as SavedMember, story: (story as SavedStory) ?? null };
}

/** Save / update one biography version on a member's story (Set E persistence). */
export async function saveVersion(
  profileId: string,
  familyId: string,
  versionId: string,
  content: ChapterResult,
): Promise<void> {
  const supabase = createClient();
  if (!supabase) return;
  const { data: story } = await supabase
    .from('stories')
    .select('id, versions')
    .eq('profile_id', profileId)
    .order('updated_at', { ascending: false })
    .limit(1)
    .maybeSingle();

  const merged = { ...(story?.versions ?? {}), [versionId]: content };
  if (story?.id) {
    await supabase.from('stories').update({ versions: merged }).eq('id', story.id);
  } else {
    await supabase.from('stories').insert({ family_id: familyId, profile_id: profileId, versions: merged });
  }
}

// ════════════════════════════════════════════════════════════════════════════
// Full persistence for the remaining screens. Each loader/saver uses the browser
// client under RLS; callers fall back to sessionStorage when not signed in.
// ════════════════════════════════════════════════════════════════════════════

function sb() {
  return createClient();
}

async function dataUrlToBlob(dataUrl: string): Promise<Blob> {
  return (await fetch(dataUrl)).blob();
}

function extFromType(type: string): string {
  if (type.includes('png')) return 'png';
  if (type.includes('webp')) return 'webp';
  if (type.includes('gif')) return 'gif';
  if (type.includes('mp4')) return 'mp4';
  if (type.includes('webm')) return 'webm';
  if (type.includes('quicktime') || type.includes('mov')) return 'mov';
  if (type.includes('wav')) return 'wav';
  if (type.includes('mpeg') || type.includes('mp3')) return 'mp3';
  return 'jpg';
}

// Per-bucket MIME allow-lists + size caps (AUDIT M3). The stored content-type is
// always one of these — a client-supplied type like text/html is refused, so a
// signed URL can never serve active content into the family origin.
const MEDIA_RULES: Record<
  'photos' | 'videos' | 'voice-recordings',
  { types: RegExp; maxBytes: number }
> = {
  photos: { types: /^image\/(jpeg|png|webp|gif|heic|heif)$/, maxBytes: 15 * 1024 * 1024 },
  videos: { types: /^video\/(mp4|webm|quicktime)$/, maxBytes: 200 * 1024 * 1024 },
  'voice-recordings': { types: /^audio\/(webm|ogg|mp4|mpeg|wav|x-m4a|aac)(;.*)?$/, maxBytes: 25 * 1024 * 1024 },
};

/**
 * Upload a Blob/File to a private, family-scoped path; returns the storage path.
 * Enforces the bucket's MIME allow-list and size cap; refuses anything else.
 */
export async function uploadMedia(
  bucket: 'photos' | 'videos' | 'voice-recordings',
  familyId: string,
  body: Blob,
  ext: string,
): Promise<string | null> {
  const supabase = sb();
  if (!supabase) return null;

  const rules = MEDIA_RULES[bucket];
  const type = (body.type || '').toLowerCase();
  if (!rules.types.test(type)) {
    console.error(`uploadMedia: refused type "${type}" for bucket ${bucket}`);
    return null;
  }
  if (body.size === 0 || body.size > rules.maxBytes) {
    console.error(`uploadMedia: refused size ${body.size} for bucket ${bucket}`);
    return null;
  }

  const id = (globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.round(Math.random() * 1e9)}`);
  const path = `${familyId}/${id}.${ext}`;
  const { error } = await supabase.storage.from(bucket).upload(path, body, { contentType: type, upsert: false });
  if (error) {
    console.error('uploadMedia failed', error);
    return null;
  }
  return path;
}

/** Short-lived signed URL for a private object. */
export async function signedUrl(bucket: 'photos' | 'videos' | 'voice-recordings', path: string, ttl = 3600): Promise<string | null> {
  const supabase = sb();
  if (!supabase) return null;
  const { data } = await supabase.storage.from(bucket).createSignedUrl(path, ttl);
  return data?.signedUrl ?? null;
}

export interface LoadedVoiceRecording {
  questionId: string;
  transcript: string | null;
  url: string | null;
}

/** A member's saved voice recordings (original audio + transcript), for playback/download. */
export async function loadVoiceRecordings(profileId: string): Promise<LoadedVoiceRecording[]> {
  if (isDemo()) return [];
  const supabase = sb();
  if (!supabase) return [];
  const { data } = await supabase
    .from('voice_recordings')
    .select('question_id, transcript, storage_path')
    .eq('profile_id', profileId);
  const rows = data ?? [];
  return Promise.all(
    rows.map(async (r) => ({
      questionId: r.question_id as string,
      transcript: r.transcript as string | null,
      url: await signedUrl('voice-recordings', r.storage_path as string),
    })),
  );
}

// ── Photos ───────────────────────────────────────────────────────────────────
export interface LoadedPhoto { id: string; url: string; caption: string | null; decade: string | null; source: string }

export async function addPhoto(familyId: string, file: File, caption?: string): Promise<LoadedPhoto | null> {
  const supabase = sb();
  if (!supabase) return null;
  const path = await uploadMedia('photos', familyId, file, extFromType(file.type));
  if (!path) return null;
  const { data, error } = await supabase
    .from('photos')
    .insert({ family_id: familyId, storage_path: path, caption: caption ?? null, source: 'manual' })
    .select('id, storage_path, caption, decade, source')
    .single();
  if (error || !data) return null;
  const url = (await signedUrl('photos', data.storage_path)) ?? '';
  return { id: data.id, url, caption: data.caption, decade: data.decade, source: data.source };
}

export async function loadPhotos(): Promise<LoadedPhoto[]> {
  if (isDemo()) return demo.photos();
  const supabase = sb();
  if (!supabase) return [];
  const { data } = await supabase.from('photos').select('id, storage_path, caption, decade, source').order('created_at', { ascending: false });
  const rows = data ?? [];
  const out: LoadedPhoto[] = [];
  for (const r of rows) {
    const url = r.storage_path ? (await signedUrl('photos', r.storage_path)) ?? '' : '';
    out.push({ id: r.id, url, caption: r.caption, decade: r.decade, source: r.source });
  }
  return out;
}

// ── Videos ───────────────────────────────────────────────────────────────────
export interface LoadedVideo { id: string; url: string; caption: string | null }

export async function addVideo(familyId: string, file: File, caption?: string): Promise<LoadedVideo | null> {
  const supabase = sb();
  if (!supabase) return null;
  const path = await uploadMedia('videos', familyId, file, extFromType(file.type));
  if (!path) return null;
  const { data, error } = await supabase
    .from('videos')
    .insert({ family_id: familyId, storage_path: path, caption: caption ?? null })
    .select('id, storage_path, caption')
    .single();
  if (error || !data) return null;
  const url = (await signedUrl('videos', data.storage_path)) ?? '';
  return { id: data.id, url, caption: data.caption };
}

export async function loadVideos(): Promise<LoadedVideo[]> {
  if (isDemo()) return [];
  const supabase = sb();
  if (!supabase) return [];
  const { data } = await supabase.from('videos').select('id, storage_path, caption').order('created_at', { ascending: false });
  const out: LoadedVideo[] = [];
  for (const r of data ?? []) {
    const url = r.storage_path ? (await signedUrl('videos', r.storage_path)) ?? '' : '';
    out.push({ id: r.id, url, caption: r.caption });
  }
  return out;
}

// ── Family name ──────────────────────────────────────────────────────────────
/** The family's chosen display name, or null if never set (no invented default). */
export async function loadFamilyName(): Promise<string | null> {
  if (isDemo()) return demo.familyName();
  const supabase = sb();
  if (!supabase) return null;
  const { data } = await supabase.from('families').select('name').limit(1).maybeSingle();
  return data?.name ?? null;
}

export async function saveFamilyName(name: string): Promise<void> {
  if (isDemo()) return demo.saveFamilyName(name);
  const supabase = sb();
  if (!supabase) return;
  const { data: fam } = await supabase.from('families').select('id').limit(1).maybeSingle();
  if (fam?.id) await supabase.from('families').update({ name: name.trim() || null }).eq('id', fam.id);
}

// ── Album design (Set A) ─────────────────────────────────────────────────────
export async function loadDesign(): Promise<string | null> {
  const supabase = sb();
  if (!supabase) return null;
  const { data } = await supabase.from('families').select('album_design').limit(1).maybeSingle();
  return data?.album_design ?? null;
}

export async function saveDesign(designId: string): Promise<void> {
  const supabase = sb();
  if (!supabase) return;
  const { data: fam } = await supabase.from('families').select('id').limit(1).maybeSingle();
  if (fam?.id) await supabase.from('families').update({ album_design: designId }).eq('id', fam.id);
}

// ── Traditions / values (Set F) ──────────────────────────────────────────────
export async function loadTraditions(): Promise<TraditionItem[]> {
  const supabase = sb();
  if (!supabase) return [];
  const { data } = await supabase
    .from('traditions')
    .select('id, type, title, body, author_name, tags, details')
    .order('created_at', { ascending: true });
  return (data ?? []).map((r) => ({
    id: r.id,
    type: r.type,
    title: r.title ?? '',
    body: r.body ?? '',
    author: r.author_name ?? 'Unattributed',
    tags: r.tags ?? [],
    ingredients: r.details?.ingredients,
    method: r.details?.method,
    occasion: r.details?.occasion,
  })) as TraditionItem[];
}

export async function addTradition(familyId: string, item: TraditionItem): Promise<string | null> {
  const supabase = sb();
  if (!supabase) return null;
  const { data, error } = await supabase
    .from('traditions')
    .insert({
      family_id: familyId,
      type: item.type,
      title: item.title,
      body: item.body,
      author_name: item.author,
      tags: item.tags,
      details: { ingredients: item.ingredients ?? null, method: item.method ?? null, occasion: item.occasion ?? null },
    })
    .select('id')
    .single();
  if (error) console.error('addTradition failed', error);
  return data?.id ?? null;
}

export async function removeTradition(id: string): Promise<void> {
  const supabase = sb();
  if (!supabase) return;
  await supabase.from('traditions').delete().eq('id', id);
}

// ── Map places (Set H) ───────────────────────────────────────────────────────
export async function loadPlaces(): Promise<MapPlace[]> {
  const supabase = sb();
  if (!supabase) return [];
  const { data } = await supabase
    .from('map_places')
    .select('id, lat, lng, place_name, type, year, story, photo_path')
    .order('year', { ascending: true });
  return (data ?? []).map((r) => ({
    id: r.id, lat: r.lat, lng: r.lng, placeName: r.place_name ?? '',
    type: r.type as PlaceType, year: r.year ?? '', story: r.story ?? '', photoPath: r.photo_path ?? undefined,
  }));
}

export async function addPlace(familyId: string, place: Omit<MapPlace, 'id'>): Promise<string | null> {
  const supabase = sb();
  if (!supabase) return null;
  const { data, error } = await supabase
    .from('map_places')
    .insert({ family_id: familyId, lat: place.lat, lng: place.lng, place_name: place.placeName, type: place.type, year: place.year, story: place.story })
    .select('id')
    .single();
  if (error) console.error('addPlace failed', error);
  return data?.id ?? null;
}

// ── Business (Set I) — one row per family ─────────────────────────────────────
export interface BusinessRecord {
  name: string; founder: string; foundedYear: string; founderStory: string;
  timeline: { year: string; title: string; note?: string }[];
  values: string[];
  decisions: { title: string; thinking: string; by: string }[];
  lessons: string[];
}

export async function loadBusiness(): Promise<BusinessRecord | null> {
  const supabase = sb();
  if (!supabase) return null;
  const { data } = await supabase
    .from('businesses')
    .select('name, founder_name, founded_year, story, timeline, values, decisions, lessons')
    .order('created_at', { ascending: true })
    .limit(1)
    .maybeSingle();
  if (!data) return null;
  return {
    name: data.name ?? '', founder: data.founder_name ?? '', foundedYear: data.founded_year ?? '',
    founderStory: data.story ?? '', timeline: data.timeline ?? [], values: data.values ?? [],
    decisions: data.decisions ?? [], lessons: data.lessons ?? [],
  };
}

export async function saveBusiness(familyId: string, b: BusinessRecord): Promise<void> {
  const supabase = sb();
  if (!supabase) return;
  const row = {
    family_id: familyId, name: b.name, founder_name: b.founder, founded_year: b.foundedYear,
    story: b.founderStory, timeline: b.timeline, values: b.values, decisions: b.decisions, lessons: b.lessons,
  };
  const { data: existing } = await supabase.from('businesses').select('id').limit(1).maybeSingle();
  if (existing?.id) await supabase.from('businesses').update(row).eq('id', existing.id);
  else await supabase.from('businesses').insert(row);
}

// ── Future messages (metadata list — never the sealed content) ───────────────
export interface FutureMessageRow { id: string; recipient_description: string | null; unlock_condition: string | null; unlock_date: string | null }

export async function loadFutureMessages(): Promise<FutureMessageRow[]> {
  if (isDemo()) return demo.futureMessages();
  const supabase = sb();
  if (!supabase) return [];
  const { data } = await supabase
    .from('future_messages')
    .select('id, recipient_description, unlock_condition, unlock_date')
    .order('created_at', { ascending: false });
  return (data ?? []) as FutureMessageRow[];
}

// ── Invites (Set: collaborate) ───────────────────────────────────────────────
export interface InviteRow { id: string; contact: string | null; status: string }

export async function loadInvites(): Promise<InviteRow[]> {
  const supabase = sb();
  if (!supabase) return [];
  const { data } = await supabase.from('invites').select('id, contact, status').order('created_at', { ascending: false });
  return (data ?? []) as InviteRow[];
}

export async function addInvite(familyId: string, contact: string): Promise<string | null> {
  const supabase = sb();
  if (!supabase) return null;
  const { data, error } = await supabase.from('invites').insert({ family_id: familyId, contact, status: 'pending' }).select('id').single();
  if (error) console.error('addInvite failed', error);
  return data?.id ?? null;
}

// ── Legacy plan (Set B) ──────────────────────────────────────────────────────
export interface LegacyRow { mode: string; successorNames: string[]; transferDate: string; inactivityMonths: number }

export async function loadLegacy(): Promise<LegacyRow | null> {
  const supabase = sb();
  if (!supabase) return null;
  const { data } = await supabase
    .from('families')
    .select('inheritance_mode, successor_names, transfer_date, inactivity_months')
    .limit(1)
    .maybeSingle();
  if (!data) return null;
  return {
    mode: data.inheritance_mode ?? 'multi_generation',
    successorNames: data.successor_names ?? [],
    transferDate: data.transfer_date ?? '',
    inactivityMonths: data.inactivity_months ?? 12,
  };
}

export async function saveLegacy(cfg: LegacyRow): Promise<void> {
  const supabase = sb();
  if (!supabase) return;
  const { data: fam } = await supabase.from('families').select('id').limit(1).maybeSingle();
  if (!fam?.id) return;
  await supabase.from('families').update({
    inheritance_mode: cfg.mode,
    successor_names: cfg.successorNames,
    transfer_date: cfg.transferDate || null,
    inactivity_months: cfg.inactivityMonths,
  }).eq('id', fam.id);
}

// ── Social / professional import (Set C) — persist a confirmed preview ────────
export async function commitImport(
  familyId: string,
  profileId: string,
  preview: ImportPreview,
): Promise<void> {
  const supabase = sb();
  if (!supabase) return;

  // Photos + memory notes → photo records (caption-only; no binary in an export
  // preview). Imported events → the owner's timeline. Provenance kept via source.
  const photoRows = [
    ...preview.photos.map((p) => ({
      family_id: familyId,
      caption: p.caption || null,
      decade: p.timestamp ? `${new Date(p.timestamp).getFullYear()}` : null,
      source: dbSource(p.source),
    })),
    ...preview.memories.map((m) => ({ family_id: familyId, caption: m.text, source: dbSource(m.source) })),
  ];
  if (photoRows.length) {
    const { error } = await supabase.from('photos').insert(photoRows);
    if (error) console.error('commitImport: photos failed', error);
  }

  if (preview.events.length) {
    const { error } = await supabase.from('timeline_events').insert(
      preview.events.map((e) => ({
        family_id: familyId,
        profile_id: profileId,
        year: e.year,
        title: e.title,
        source: dbSource(e.source),
      })),
    );
    if (error) console.error('commitImport: events failed', error);
  }
}

// photos.source / timeline_events.source have a DB CHECK constraint; map any
// value outside it (e.g. the 'generic' import) to 'manual' so inserts succeed.
const ALLOWED_SOURCES = new Set(['manual', 'instagram', 'facebook', 'linkedin', 'google']);
function dbSource(s: string | undefined): string {
  return s && ALLOWED_SOURCES.has(s) ? s : 'manual';
}

// ── Contributions & testimonials (collaboration with approval) ────────────────
export interface Contribution {
  id: string;
  profile_id: string | null;
  author_name: string | null;
  kind: 'testimonial' | 'memory' | 'story';
  body: string | null;
  status: 'pending' | 'approved' | 'rejected';
  created_at: string;
}

/** Add a testimonial/memory about a member (starts as pending for approval). */
export async function addContribution(
  familyId: string,
  input: { profileId?: string | null; authorName?: string; kind?: Contribution['kind']; body: string },
): Promise<string | null> {
  if (isDemo()) {
    demo.addContribution(input.profileId ?? '', input.authorName ?? 'You', input.body);
    return 'demo-contribution';
  }
  const supabase = sb();
  if (!supabase) return null;
  const { data: auth } = await supabase.auth.getUser();
  const { data, error } = await supabase
    .from('contributions')
    .insert({
      family_id: familyId,
      profile_id: input.profileId ?? null,
      author_name: input.authorName ?? null,
      author_user: auth.user?.id ?? null,
      kind: input.kind ?? 'testimonial',
      body: input.body,
      status: 'pending',
    })
    .select('id')
    .single();
  if (error) console.error('addContribution failed', error);
  return data?.id ?? null;
}

/** All contributions for the family, optionally filtered by status or profile. */
export async function loadContributions(opts?: {
  status?: Contribution['status'];
  profileId?: string;
}): Promise<Contribution[]> {
  if (isDemo()) return demo.contributions(opts);
  const supabase = sb();
  if (!supabase) return [];
  let q = supabase
    .from('contributions')
    .select('id, profile_id, author_name, kind, body, status, created_at')
    .order('created_at', { ascending: false });
  if (opts?.status) q = q.eq('status', opts.status);
  if (opts?.profileId) q = q.eq('profile_id', opts.profileId);
  const { data } = await q;
  return (data ?? []) as Contribution[];
}

/** Owner action: approve / reject a contribution. */
export async function setContributionStatus(id: string, status: Contribution['status']): Promise<void> {
  if (isDemo()) return demo.setContributionStatus(id, status);
  const supabase = sb();
  if (!supabase) return;
  await supabase.from('contributions').update({ status }).eq('id', id);
}

/** Owner action: edit a contribution's text before publishing. */
export async function updateContribution(id: string, body: string): Promise<void> {
  const supabase = sb();
  if (!supabase) return;
  await supabase.from('contributions').update({ body }).eq('id', id);
}

// ── Quick add a relative (step-by-step family-tree builder) ───────────────────
export async function quickAddMember(
  familyId: string,
  opts: { name: string; relationship: string; birthYear?: string; photo?: File | null },
): Promise<string | null> {
  if (isDemo()) return demo.addMember(opts.name, opts.relationship);
  const supabase = sb();
  if (!supabase) return null;
  let photoPath: string | null = null;
  if (opts.photo) {
    photoPath = await uploadMedia('photos', familyId, opts.photo, extFromType(opts.photo.type));
  }
  const { data, error } = await supabase
    .from('profiles')
    .insert({
      family_id: familyId,
      full_name: opts.name,
      relationship: opts.relationship,
      birth_year: opts.birthYear || null,
      photo_url: photoPath,
      role: 'contributor',
    })
    .select('id')
    .single();
  if (error) console.error('quickAddMember failed', error);
  return data?.id ?? null;
}

// ── Edit / delete a family member (accounts: manage saved data) ───────────────
export async function updateMember(
  profileId: string,
  fields: { full_name?: string; birth_year?: string; hometown?: string; known_for?: string },
): Promise<void> {
  if (isDemo()) return demo.updateMember(profileId, fields);
  const supabase = sb();
  if (!supabase) return;
  await supabase.from('profiles').update(fields).eq('id', profileId);
}

export async function deleteMember(profileId: string): Promise<void> {
  if (isDemo()) return demo.deleteMember(profileId);
  const supabase = sb();
  if (!supabase) return;
  // Cascades remove the member's stories, timeline, media rows (FK on delete cascade).
  await supabase.from('profiles').delete().eq('id', profileId);
}

// ── My own profile (role) + admin management ─────────────────────────────────
export async function getMyProfile(): Promise<{ id: string; role: string; is_admin: boolean } | null> {
  if (isDemo()) return { id: DEMO_PROFILE_ID, role: 'owner', is_admin: true };
  const supabase = sb();
  if (!supabase) return null;
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return null;
  const { data } = await supabase
    .from('profiles')
    .select('id, role, is_admin')
    .eq('user_id', auth.user.id)
    .maybeSingle();
  return data ?? null;
}

/**
 * Promote/demote a member as an admin (keeper). Supports multiple admins.
 * role/is_admin are client-locked by RLS (migration 0005), so this goes through
 * an authorized server route that verifies the caller is an owner/keeper.
 * Returns true on success.
 */
export async function setMemberAdmin(profileId: string, makeAdmin: boolean): Promise<boolean> {
  const res = await fetch('/api/member/admin', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ profileId, makeAdmin }),
  });
  return res.ok;
}
