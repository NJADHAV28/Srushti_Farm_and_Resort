import 'server-only';
import { env } from '@/server/env';

/**
 * Sends a WhatsApp message to the OWNER (booking alerts). Two providers:
 *
 *  • CallMeBot (free, simplest — only messages YOUR OWN number):
 *      1. Save the bot number from https://www.callmebot.com/blog/free-api-whatsapp-messages/
 *         (currently +34 644 45 70 57 — it can change) in your phone as "CallMeBot".
 *      2. Send it the WhatsApp message:  I allow callmebot to send me messages
 *      3. It replies with your API key → put it in CALLMEBOT_API_KEY.
 *
 *  • WhatsApp Cloud API (Meta, official): WHATSAPP_CLOUD_TOKEN + WHATSAPP_PHONE_NUMBER_ID, and an
 *    approved template (WHATSAPP_TEMPLATE_NAME) whose body has one variable {{1}}. Without a template
 *    a plain text message is sent, which Meta only delivers inside a 24-hour chat window.
 *
 * Never throws — returns { ok, error } so a failed alert can never break a booking.
 */
export type SendResult = { ok: boolean; skipped?: boolean; provider?: string; error?: string };

export function whatsappProvider(): 'callmebot' | 'meta' | null {
  const p = env.whatsappProvider;
  if (p === 'callmebot' && env.callmebotApiKey) return 'callmebot';
  if (p === 'meta' && env.waCloudToken && env.waPhoneNumberId) return 'meta';
  if (!p) {
    if (env.callmebotApiKey) return 'callmebot';
    if (env.waCloudToken && env.waPhoneNumberId) return 'meta';
  }
  return null;
}

/** "+91 98765 43210" → "919876543210" */
export function waDigits(number: string): string {
  const d = number.replace(/\D/g, '');
  return d.length === 10 ? `91${d}` : d;
}

export async function sendWhatsApp(to: string, text: string): Promise<SendResult> {
  const provider = whatsappProvider();
  const number = waDigits(to);
  if (!provider) return { ok: false, skipped: true, error: 'WhatsApp alerts are not set up (no CALLMEBOT_API_KEY or WhatsApp Cloud API keys)' };
  if (number.length < 11) return { ok: false, skipped: true, provider, error: 'No valid WhatsApp number to send alerts to' };

  try {
    if (provider === 'callmebot') {
      const url = new URL(env.callmebotEndpoint);
      url.searchParams.set('phone', `+${number}`);
      url.searchParams.set('text', text.slice(0, 3500));
      url.searchParams.set('apikey', env.callmebotApiKey);
      const res = await fetch(url, { signal: AbortSignal.timeout(15_000), cache: 'no-store' });
      const body = await res.text();
      // CallMeBot answers 200 with an HTML page; errors contain "ERROR" / "APIKey is invalid".
      if (!res.ok || /error|invalid|not authorized/i.test(body.replace(/<[^>]+>/g, ' ').slice(0, 2000))) {
        return { ok: false, provider, error: `CallMeBot: ${res.status} ${body.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 160)}` };
      }
      return { ok: true, provider };
    }

    // Meta WhatsApp Cloud API
    const payload = env.waTemplateName
      ? {
          messaging_product: 'whatsapp',
          to: number,
          type: 'template',
          template: {
            name: env.waTemplateName,
            language: { code: env.waTemplateLang || 'en' },
            components: [
              {
                type: 'body',
                // Template variables may not contain new lines / tabs / 4+ spaces.
                parameters: [{ type: 'text', text: text.replace(/\s*\n+\s*/g, ' · ').replace(/\s{2,}/g, ' ').slice(0, 1000) }],
              },
            ],
          },
        }
      : { messaging_product: 'whatsapp', to: number, type: 'text', text: { preview_url: false, body: text.slice(0, 4000) } };
    const res = await fetch(`https://graph.facebook.com/v21.0/${env.waPhoneNumberId}/messages`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${env.waCloudToken}`, 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(15_000),
      cache: 'no-store',
    });
    if (!res.ok) return { ok: false, provider, error: `WhatsApp Cloud API: ${res.status} ${(await res.text()).slice(0, 200)}` };
    return { ok: true, provider };
  } catch (err) {
    return { ok: false, provider, error: (err as Error).message };
  }
}
