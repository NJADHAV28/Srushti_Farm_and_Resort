import 'server-only';
import { createClient } from '@supabase/supabase-js';
import { randomUUID } from 'node:crypto';
import { env } from '@/server/env';

/**
 * Admin uploads (gallery photos, menu photos, hero video) go to a public Supabase Storage bucket.
 * The browser uploads directly with a short-lived signed URL, so large videos never pass through
 * a Vercel function (which has a ~4.5 MB request-body limit).
 */
export function storageEnabled() {
  return Boolean(env.supabaseUrl && env.supabaseServiceKey);
}

function client() {
  return createClient(env.supabaseUrl, env.supabaseServiceKey, { auth: { persistSession: false } });
}

export async function createSignedUpload(folder: string, filename: string) {
  const ext = (filename.split('.').pop() || 'bin').toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 5);
  const path = `${folder}/${new Date().toISOString().slice(0, 10)}-${randomUUID().slice(0, 8)}.${ext}`;
  const { data, error } = await client().storage.from(env.supabaseBucket).createSignedUploadUrl(path);
  if (error || !data) throw new Error(error?.message ?? 'Could not create upload URL');
  const { data: pub } = client().storage.from(env.supabaseBucket).getPublicUrl(path);
  return { path, signedUrl: data.signedUrl, token: data.token, publicUrl: pub.publicUrl };
}

/** Deletes an object if the URL belongs to our bucket (local /media/ seed files are left alone). */
export async function deleteByPublicUrl(url: string) {
  if (!storageEnabled()) return;
  const marker = `/storage/v1/object/public/${env.supabaseBucket}/`;
  const i = url.indexOf(marker);
  if (i === -1) return;
  await client().storage.from(env.supabaseBucket).remove([url.slice(i + marker.length)]);
}
