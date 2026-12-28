import 'server-only';
import { realEnv, siteUrl } from '@/lib/placeholder';

/**
 * Server-only environment access. Never import this file from a client component.
 * Template placeholders from .env.example are treated as "not configured", so a freshly
 * copied .env.local runs the site in demo mode instead of crashing on fake credentials.
 */
export const env = {
  databaseUrl: realEnv(process.env.DATABASE_URL),
  siteUrl: siteUrl(),

  adminUsername: realEnv(process.env.ADMIN_USERNAME),
  adminPassword: realEnv(process.env.ADMIN_PASSWORD),
  // "\$" is how a $ is written in .env files; accept it from any source (Cloudflare secrets, hPanel…).
  adminPasswordHash: realEnv(process.env.ADMIN_PASSWORD_HASH).replace(/\\\$/g, '$').replace(/^'(.*)'$/, '$1'),
  jwtSecret: realEnv(process.env.JWT_SECRET),

  upiId: realEnv(process.env.UPI_ID),
  upiPayeeName: realEnv(process.env.UPI_PAYEE_NAME) || 'Srushti Farm',

  resendApiKey: realEnv(process.env.RESEND_API_KEY),
  emailFrom: realEnv(process.env.EMAIL_FROM) || 'Srushti Farm & Resort <onboarding@resend.dev>',
  ownerEmail: realEnv(process.env.OWNER_NOTIFY_EMAIL),

  // Owner booking alerts on WhatsApp (see server/whatsapp.ts)
  ownerWhatsapp: realEnv(process.env.OWNER_WHATSAPP_NUMBER),
  whatsappProvider: realEnv(process.env.WHATSAPP_PROVIDER).toLowerCase(),
  callmebotApiKey: realEnv(process.env.CALLMEBOT_API_KEY),
  waCloudToken: realEnv(process.env.WHATSAPP_CLOUD_TOKEN),
  waPhoneNumberId: realEnv(process.env.WHATSAPP_PHONE_NUMBER_ID),
  waTemplateName: realEnv(process.env.WHATSAPP_TEMPLATE_NAME),
  waTemplateLang: realEnv(process.env.WHATSAPP_TEMPLATE_LANG) || 'en',
  // Endpoint overrides (testing only — default to the real services)
  callmebotEndpoint: realEnv(process.env.CALLMEBOT_ENDPOINT) || 'https://api.callmebot.com/whatsapp.php',
  resendEndpoint: realEnv(process.env.RESEND_ENDPOINT) || 'https://api.resend.com/emails',

  // Only the address: Supabase also shows it with /rest/v1/ behind it, which breaks photo uploads.
  supabaseUrl: realEnv(process.env.NEXT_PUBLIC_SUPABASE_URL).replace(/^(https?:\/\/[^/]+).*$/, '$1'),
  supabaseServiceKey: realEnv(process.env.SUPABASE_SERVICE_ROLE_KEY),
  supabaseBucket: realEnv(process.env.SUPABASE_STORAGE_BUCKET) || 'media',

  holdMinutes: Number(realEnv(process.env.BOOKING_HOLD_MINUTES) || 20),
};

export const isProd = process.env.NODE_ENV === 'production';
