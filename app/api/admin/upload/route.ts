import { createSignedUpload, storageEnabled } from '@/server/storage';
import { uploadRequestSchema } from '@/lib/validation';
import { handler, HttpError, json, parseBody, requireAdmin } from '@/server/api';

/**
 * POST { filename, contentType, size, folder } → a one-time signed URL the browser uploads to
 * directly (Supabase Storage). Returns the public URL to save with the gallery/menu/hero record.
 */
export const POST = handler(async (req: Request) => {
  await requireAdmin();
  if (!storageEnabled()) throw new HttpError(503, 'Uploads need NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY');
  const body = await parseBody(req, uploadRequestSchema);
  const isVideo = body.contentType.startsWith('video/');
  if (isVideo && body.folder !== 'hero') throw new HttpError(422, 'Videos can only be uploaded as the hero video');
  if (!isVideo && body.size > 15 * 1024 * 1024) throw new HttpError(422, 'Images must be under 15 MB');
  if (isVideo && body.size > 50 * 1024 * 1024) throw new HttpError(422, 'Compress the video to under 50 MB first (see README → Media)');
  return json(await createSignedUpload(body.folder, body.filename));
});
