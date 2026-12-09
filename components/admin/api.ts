'use client';

/** Small fetch wrapper for the admin API — throws with the server's error message. */
export async function api<T = unknown>(url: string, init?: { method?: string; body?: unknown }): Promise<T> {
  const res = await fetch(url, {
    method: init?.method ?? 'GET',
    headers: init?.body !== undefined ? { 'Content-Type': 'application/json' } : undefined,
    body: init?.body !== undefined ? JSON.stringify(init.body) : undefined,
    cache: 'no-store',
    credentials: 'same-origin',
  });
  if (res.status === 401) {
    window.location.reload(); // session expired → back to login
    throw new Error('Session expired');
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error((data as { error?: string }).error ?? `Request failed (${res.status})`);
  return data as T;
}

/** Uploads a file straight to Supabase Storage via a signed URL; returns its public URL + dimensions. */
export async function uploadFile(file: File, folder: 'gallery' | 'menu' | 'rooms' | 'hero') {
  const signed = await api<{ signedUrl: string; publicUrl: string }>('/api/admin/upload', {
    method: 'POST',
    body: { filename: file.name, contentType: file.type, size: file.size, folder },
  });
  const put = await fetch(signed.signedUrl, { method: 'PUT', headers: { 'Content-Type': file.type, 'x-upsert': 'false' }, body: file });
  if (!put.ok) throw new Error('Upload failed');
  let width: number | undefined;
  let height: number | undefined;
  if (file.type.startsWith('image/')) {
    const bmp = await createImageBitmap(file).catch(() => null);
    if (bmp) {
      width = bmp.width;
      height = bmp.height;
      bmp.close();
    }
  }
  return { url: signed.publicUrl, width, height };
}

export const inr = (n: number) => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(n);
