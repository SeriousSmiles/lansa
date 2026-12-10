// Public newsletter opt-out. No sign-in: the signed token names the one address it may opt out.
// GET only looks (so link scanners change nothing); POST opts out, from the /unsubscribe page or an inbox's one-click button.
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.49.4';
import { corsHeaders } from 'npm:@supabase/supabase-js@2/cors';
import {
  applyUnsubscribe, checkUnsubscribe, maskEmail, UNSUBSCRIBE_SCOPE, type SuppressionStore,
} from '../_shared/newsletterUnsubscribe.ts';

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } });

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  if (req.method !== 'GET' && req.method !== 'POST') return json({ status: 'invalid' }, 405);
  try {
    let token: unknown = new URL(req.url).searchParams.get('token');
    if (!token && req.method === 'POST' && (req.headers.get('content-type') || '').includes('application/json')) {
      const body = await req.json().catch(() => null);
      token = body && typeof body === 'object' ? (body as Record<string, unknown>).token : null;
    }
    const db = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
    const store: SuppressionStore = {
      async has(email) {
        const { data, error } = await db.from('email_suppressions').select('email').eq('email', email).eq('scope', UNSUBSCRIBE_SCOPE).maybeSingle();
        if (error) throw error;
        return !!data;
      },
      async add(email) {
        const { error } = await db.from('email_suppressions')
          .upsert({ email, scope: UNSUBSCRIBE_SCOPE, source: 'unsubscribe_link' }, { onConflict: 'email,scope', ignoreDuplicates: true });
        if (error) throw error;
      },
    };
    const secret = Deno.env.get('EMAIL_UNSUBSCRIBE_SECRET');
    const result = req.method === 'GET' ? await checkUnsubscribe(token, secret, store) : await applyUnsubscribe(token, secret, store);
    if (result.status === 'invalid') return json({ status: 'invalid' }, 400);
    return json({ status: result.status, email: maskEmail(result.email) });
  } catch (error) {
    console.error('[newsletter-unsubscribe]', error);
    return json({ status: 'error' }, 500);
  }
});
