#!/usr/bin/env node
/**
 * Converts the raw photos / video from the owner's Google Drive folder into web-ready assets.
 *
 *   npm run media:process -- --src ./media-source            (photos + video)
 *   npm run media:process -- --src ./media-source --only photos
 *   FFMPEG_PATH="C:/tools/ffmpeg.exe" npm run media:process -- --src ./media-source --only video
 *   FFMPEG_PATH=… npm run media:process -- --only video --video "C:/Users/me/Downloads/IMG_2275.MOV" --start 8 --duration 24
 * HDR (HLG / PQ) phone footage is detected and tone-mapped to SDR automatically. Needs ffmpeg 5+ with zscale.
 *
 * Photos  → public/media/photos/<category>/<slug>.webp   (max 1920px, q80) + lib/media-manifest.json (blur placeholders)
 *           public/og.jpg                                 (1200×630 Open Graph image)
 * Video   → public/media/video/hero-1080.mp4  (H.264, ~5–8 MB, no audio, faststart)
 *           public/media/video/hero-1080.webm (VP9, falls back to VP8 on old ffmpeg builds)
 *           public/media/video/hero-720.mp4   (lighter file for phones)
 *           public/media/video/hero-poster.webp
 */
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import { fileURLToPath } from 'node:url';

const args = process.argv.slice(2);
const arg = (name, fallback) => {
  const i = args.indexOf(`--${name}`);
  return i >= 0 ? args[i + 1] : fallback;
};
const SRC = path.resolve(arg('src', './media-source'));
const ONLY = arg('only', 'all');
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.join(ROOT, 'public', 'media');
const FFMPEG = process.env.FFMPEG_PATH || 'ffmpeg';

// Source file → category/slug. Categories were chosen by looking at each photo.
const PHOTOS = {
  'IMG-20260929-WA0048.jpg': ['exterior', 'srushti-entrance'],
  'IMG-20260929-WA0058.jpg': ['rooms', 'garden-view-bedroom'],
  'IMG-20260929-WA0062.jpg': ['rooms', 'orchard-bedroom'],
  'IMG-20260929-WA0065.jpg': ['rooms', 'family-hall'],
  'IMG-20260929-WA0088.jpg': ['pool', 'swimming-pool'],
  'IMG-20260929-WA0052.jpg': ['dining', 'jhula-pavilion'],
  'IMG-20260929-WA0053.jpg': ['dining', 'party-pavilion'],
  'IMG-20260929-WA0067.jpg': ['lawn', 'garden-cottages'],
  'IMG-20260929-WA0082.jpg': ['lawn', 'pavilion-garden'],
};

async function processPhotos() {
  const manifest = {};
  for (const [file, [category, slug]] of Object.entries(PHOTOS)) {
    const input = path.join(SRC, file);
    if (!fs.existsSync(input)) {
      console.warn(`  ! missing ${file} — skipped`);
      continue;
    }
    const dir = path.join(OUT, 'photos', category);
    fs.mkdirSync(dir, { recursive: true });
    const out = path.join(dir, `${slug}.webp`);
    const img = sharp(input).rotate(); // respect EXIF orientation
    const meta = await img.metadata();
    await img
      .clone()
      .resize({ width: 1920, height: 1920, fit: 'inside', withoutEnlargement: true })
      .modulate({ saturation: 1.04 })
      .webp({ quality: 80, effort: 5 })
      .toFile(out);
    const blur = await sharp(input).rotate().resize(16, 12, { fit: 'inside' }).webp({ quality: 40 }).toBuffer();
    const url = `/media/photos/${category}/${slug}.webp`;
    manifest[url] = {
      width: meta.width,
      height: meta.height,
      blurDataURL: `data:image/webp;base64,${blur.toString('base64')}`,
    };
    console.log(`  ✓ ${file} → ${url} (${(fs.statSync(out).size / 1024).toFixed(0)} KB)`);
  }
  fs.writeFileSync(path.join(ROOT, 'lib', 'media-manifest.json'), JSON.stringify(manifest, null, 2));

  // Open Graph image from the entrance photo
  const og = path.join(SRC, 'IMG-20260929-WA0048.jpg');
  if (fs.existsSync(og)) {
    await sharp(og).rotate().resize(1200, 630, { fit: 'cover', position: 'attention' }).jpeg({ quality: 82, mozjpeg: true }).toFile(path.join(ROOT, 'public', 'og.jpg'));
    console.log('  ✓ public/og.jpg');
  }
}

function ff(argsList, label) {
  console.log(`  … ${label}`);
  const r = spawnSync(FFMPEG, ['-hide_banner', '-y', ...argsList], { stdio: ['ignore', 'inherit', 'pipe'], encoding: 'utf8' });
  if (r.status !== 0) {
    console.error(r.stderr?.split('\n').slice(-15).join('\n'));
    return false;
  }
  return true;
}

function probe(input) {
  const r = spawnSync(FFMPEG, ['-hide_banner', '-i', input], { encoding: 'utf8' });
  const text = r.stderr || '';
  const dur = /Duration: (\d+):(\d+):([\d.]+)/.exec(text);
  const vline = (/Stream #\S+.*Video: .*/.exec(text) || [''])[0];
  const dim = /\b(\d{3,5})x(\d{3,5})\b/.exec(vline);
  const rot = /rotate\s*:\s*(-?\d+)/.exec(text) || /rotation of (-?[\d.]+)/.exec(text);
  let w = dim ? +dim[1] : 1920;
  let h = dim ? +dim[2] : 1080;
  if (rot && Math.abs(+rot[1]) % 180 === 90) [w, h] = [h, w];
  return {
    duration: dur ? +dur[1] * 3600 + +dur[2] * 60 + +dur[3] : 20,
    width: w,
    height: h,
    codec: (/Video: (\w+)/.exec(vline) || [])[1],
    // iPhones record HDR (HLG) or Dolby Vision/PQ in BT.2020 — must be tone-mapped to SDR for the web.
    hdr: /arib-std-b67|smpte2084|bt2020/.test(vline) ? (/smpte2084/.test(vline) ? 'smpte2084' : 'arib-std-b67') : null,
  };
}

function processVideo() {
  // --video <file> processes one specific file; otherwise the best landscape video in --src is used.
  const single = arg('video', null);
  let input;
  let info;
  if (single) {
    input = path.resolve(single);
    info = probe(input);
  } else {
    const candidates = fs.readdirSync(SRC).filter((f) => /\.(mov|mp4|m4v|mkv)$/i.test(f));
    if (!candidates.length) {
      console.warn('  ! no video found in source folder');
      return;
    }
    const ranked = candidates
      .map((f) => ({ f, ...probe(path.join(SRC, f)) }))
      .sort((a, b) => b.width / b.height - a.width / a.height || b.duration - a.duration);
    input = path.join(SRC, ranked[0].f);
    info = ranked[0];
  }
  console.log(`  using ${path.basename(input)}: ${info.width}x${info.height}, ${info.duration.toFixed(1)}s, codec=${info.codec}${info.hdr ? `, HDR ${info.hdr} → tone-mapped to SDR` : ''}`);

  const dir = path.join(OUT, 'video');
  fs.mkdirSync(dir, { recursive: true });
  const start = Number(arg('start', info.duration > 26 ? 1 : 0));
  const clip = Math.min(info.duration - start, Number(arg('duration', 24))); // hero loops — ~24s keeps files small
  const kbps = (mb) => Math.min(4500, Math.floor((mb * 8 * 1024) / clip));
  const portrait = info.height > info.width;

  // HDR → SDR (BT.709) tone-mapping; without it HDR phone footage looks grey and washed out.
  const tonemap = info.hdr
    ? `zscale=tin=${info.hdr}:min=bt2020nc:pin=bt2020:t=linear:npl=100,format=gbrpf32le,zscale=p=bt709,tonemap=hable:desat=0,zscale=t=bt709:m=bt709:r=tv,format=yuv420p,`
    : '';
  // Landscape output: crop portrait sources to 16:9 from the centre.
  const scale1080 = tonemap + (portrait ? 'crop=iw:iw*9/16,scale=1920:-2' : "scale='min(1920,iw)':-2:flags=lanczos");
  const scale720 = tonemap + (portrait ? 'scale=-2:1280' : "scale='min(1280,iw)':-2:flags=lanczos");
  const common = ['-ss', String(start), '-t', String(clip), '-i', input, '-an', '-sn', '-dn', '-map_metadata', '-1'];
  const sdrTags = ['-pix_fmt', 'yuv420p', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-colorspace', 'bt709'];

  ff([...common, '-vf', `${scale1080},fps=30`, '-c:v', 'libx264', '-preset', 'slow', '-profile:v', 'high', ...sdrTags,
    '-b:v', `${kbps(6.5)}k`, '-maxrate', `${kbps(8)}k`, '-bufsize', `${kbps(8) * 2}k`, '-movflags', '+faststart',
    path.join(dir, 'hero-1080.mp4')], 'hero-1080.mp4 (H.264)');

  const vp9 = ff([...common, '-vf', `${scale1080},fps=30`, '-c:v', 'libvpx-vp9', ...sdrTags, '-b:v', `${kbps(5.5)}k`,
    '-deadline', 'good', '-cpu-used', '2', '-row-mt', '1', path.join(dir, 'hero-1080.webm')], 'hero-1080.webm (VP9)');
  if (!vp9) {
    ff([...common, '-vf', `${scale1080},fps=30`, '-c:v', 'libvpx', '-pix_fmt', 'yuv420p', '-b:v', `${kbps(6.5)}k`, '-quality', 'good',
      '-cpu-used', '1', path.join(dir, 'hero-1080.webm')], 'hero-1080.webm (VP8 fallback)');
  }

  ff([...common, '-vf', `${scale720},fps=30`, '-c:v', 'libx264', '-preset', 'slow', '-profile:v', 'main', ...sdrTags,
    '-b:v', `${kbps(3.2)}k`, '-maxrate', `${kbps(4)}k`, '-bufsize', `${kbps(4) * 2}k`, '-movflags', '+faststart',
    path.join(dir, 'hero-720.mp4')], 'hero-720.mp4 (mobile)');

  const posterPng = path.join(dir, 'poster.tmp.png');
  if (ff(['-ss', String(start + 0.5), '-i', input, '-frames:v', '1', '-vf', scale1080, posterPng], 'poster frame')) {
    sharp(posterPng)
      .webp({ quality: 72 })
      .toFile(path.join(dir, 'hero-poster.webp'))
      .then(() => fs.rmSync(posterPng))
      .then(() => {
        for (const f of fs.readdirSync(dir)) console.log(`  ✓ video/${f} ${(fs.statSync(path.join(dir, f)).size / 1048576).toFixed(2)} MB`);
      });
  }
}

console.log(`Source: ${SRC}`);
if (ONLY === 'all' || ONLY === 'photos') await processPhotos();
if (ONLY === 'all' || ONLY === 'video') processVideo();
