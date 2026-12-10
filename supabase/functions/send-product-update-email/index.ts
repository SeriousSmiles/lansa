import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.49.4';
import { Resend } from 'npm:resend@4.0.0';
import { esc, FROM, link, p as para, renderEmail } from '../_shared/emailLayout.ts';
import { cleanName } from '../_shared/emailPeople.ts';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

const DASHBOARD_URL = 'https://lansa.online/dashboard';

const CATEGORY_CONFIG: Record<string, { label: string; color: string; emoji: string }> = {
  feature: { label: 'New Feature', color: '#2563eb', emoji: '✨' },
  improvement: { label: 'Improvement', color: '#059669', emoji: '⚡' },
  bugfix: { label: 'Bug Fix', color: '#d97706', emoji: '🔧' },
  announcement: { label: 'Announcement', color: '#7c3aed', emoji: '📣' },
};

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    // Auth check
    const authHeader = req.headers.get('Authorization');
    if (!authHeader?.startsWith('Bearer ')) {
      return jsonResponse({ error: 'Unauthorized' }, 401);
    }

    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabaseAnonKey = Deno.env.get('SUPABASE_ANON_KEY')!;
    const resendApiKey = Deno.env.get('RESEND_API_KEY')!;

    // Verify admin
    const token = authHeader.replace('Bearer ', '');
    const userClient = createClient(supabaseUrl, supabaseAnonKey, {
      global: { headers: { Authorization: authHeader } },
    });

    const { data: claimsData, error: claimsError } = await userClient.auth.getClaims(token);
    if (claimsError || !claimsData?.claims) {
      return jsonResponse({ error: 'Unauthorized' }, 401);
    }

    const userId = claimsData.claims.sub;
    const serviceClient = createClient(supabaseUrl, supabaseServiceKey);

    const { data: roleData } = await serviceClient
      .from('user_roles')
      .select('role')
      .eq('user_id', userId)
      .eq('role', 'admin')
      .maybeSingle();

    if (!roleData) {
      return jsonResponse({ error: 'Admin access required' }, 403);
    }

    const { update_id } = await req.json();
    if (!update_id) {
      return jsonResponse({ error: 'update_id is required' }, 400);
    }

    // Fetch the product update
    const { data: update, error: updateError } = await serviceClient
      .from('product_updates')
      .select('*')
      .eq('id', update_id)
      .single();

    if (updateError || !update) {
      return jsonResponse({ error: 'Product update not found' }, 404);
    }

    // Fetch all users with emails
    const { data: users, error: usersError } = await serviceClient
      .from('user_profiles')
      .select('user_id, name, email')
      .not('email', 'is', null)
      .neq('email', '');

    if (usersError) throw usersError;
    if (!users?.length) return jsonResponse({ sent: 0, failed: 0 });

    const resend = new Resend(resendApiKey);
    const catConfig = CATEGORY_CONFIG[update.category] || { label: update.category, color: '#1A1F71', emoji: '📋' };
    const ctaUrl = update.link_url || DASHBOARD_URL;

    console.log(`[send-product-update-email] Sending update "${update.title}" to ${users.length} users`);

    let sent = 0;
    let failed = 0;

    // Send in batches of 10 to avoid rate limits
    const batchSize = 10;
    for (let i = 0; i < users.length; i += batchSize) {
      const batch = users.slice(i, i + batchSize);
      await Promise.all(batch.map(async (user) => {
        if (!user.email) { failed++; return; }

        const html = buildProductUpdateEmail({
          userName: cleanName(user.name)?.split(' ')[0] || 'there',
          title: update.title,
          description: update.description,
          category: catConfig.label,
          categoryColor: catConfig.color,
          categoryEmoji: catConfig.emoji,
          version: update.version,
          ctaUrl,
          imageUrl: update.image_url,
        });

        const subject = `${catConfig.label}: ${update.title}`.replace(/\s+/g, ' ').trim();

        try {
          const { error: sendError } = await resend.emails.send({
            from: FROM,
            to: [user.email],
            subject,
            html,
          });

          if (sendError) {
            console.error(`Failed for ${user.email}:`, sendError);
            failed++;
          } else {
            sent++;
          }
        } catch (e) {
          console.error(`Exception for ${user.email}:`, e);
          failed++;
        }
      }));
    }

    console.log(`[send-product-update-email] Done. Sent: ${sent}, Failed: ${failed}`);
    return jsonResponse({ sent, failed });

  } catch (error: any) {
    console.error('[send-product-update-email] Error:', error);
    return jsonResponse({ error: error.message }, 500);
  }
});

function jsonResponse(body: object, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  });
}

interface ProductUpdateEmailParams {
  userName: string;
  title: string;
  description: string;
  category: string;
  categoryColor: string;
  categoryEmoji: string;
  version?: string | null;
  ctaUrl: string;
  imageUrl?: string | null;
}

function buildProductUpdateEmail(p: ProductUpdateEmailParams): string {
  const image = /^https:\/\//i.test(p.imageUrl || '')
    ? `<img src="${esc(p.imageUrl)}" alt="${esc(p.title)}" width="528" style="display:block;width:100%;height:auto;border:0;border-radius:14px;margin:4px 0 20px">`
    : '';
  return renderEmail({
    preheader: String(p.description || '').replace(/\s+/g, ' ').slice(0, 110),
    banner: 'news',
    eyebrow: `${p.category}${p.version ? ` · v${p.version}` : ''}`,
    title: p.title,
    body: para(`Hi ${esc(p.userName)},`) + para(esc(p.description).replace(/\n/g, '<br>')) + image,
    cta: { label: "See what's new", url: link(p.ctaUrl) },
    footer: 'You are receiving this because you have a Lansa account.',
  });
}
