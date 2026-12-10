# Emails
- Every email renders through `_shared/emailLayout.renderEmail` (logo, painted banner, confetti, pill button); add a new email as a template that calls it, never as its own HTML, so the design lives once.
- Email images are hosted JPG/PNG on the lansa.online asset CDN (pointers in src/assets/email, URLs in `BANNERS`); never use data: URIs or SVG, which Gmail drops.
- People named in emails come from `_shared/emailPeople` (employers by company name, whitespace trimmed, null instead of blank); a template must change its wording when the name is null.
- `send-chat-email` accepts only `notification_id`, reads recipient and content with the service role and claims `notifications.emailed_at`; never take a recipient or text from the request, because the endpoint is reachable with the public key.
- Who gets an email is decided in `send-chat-email/notificationAudience` (tested in src/lib/email/emailRules.test.js); a notification with `metadata.skip_email` stays in-app only, used for the side that did the accepting.
- Database triggers name people with `notification_display_name`, which app roles cannot execute; reuse it instead of reading `user_profiles.name`, which is blank for many employers.
- Progress emails (send-segment-email, broadcast-segment-emails) read the account type from `user_answers.user_type` and skip types other than job seeker and employer.
- The "new look" newsletter content lives once in `_shared/newLookContent.ts` (plain data, no imports) and feeds both `newLookEmail` and the /whats-new page; every update needs at least one audience.
- Broadcasts to all members go through an admin-only function that claims each recipient in `broadcast_email_log` (campaign + user) before sending in Resend batches, so a retry never emails anyone twice; keep the HTML under 100 KB or Gmail clips it.
