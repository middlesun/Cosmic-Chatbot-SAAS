import {
  escapeHtml,
  resolveConsultationTraditionLabel,
  sanitizeActionUrl,
  type NotificationDeliveryStatus,
} from '../../lib/notifications';

export type EmailSendOutcomeStatus = Extract<
  NotificationDeliveryStatus,
  'sent' | 'skipped_unconfigured' | 'failed_retryable' | 'failed_terminal'
>;

export interface SendEmailResult {
  sent: boolean;
  status: EmailSendOutcomeStatus;
  id?: string;
  httpStatus?: number;
  reason?: string;
  idempotencyKey?: string;
}

export interface EmailTransportRequest {
  from: string;
  to: string[];
  replyTo?: string;
  subject: string;
  html: string;
  text?: string;
  idempotencyKey?: string;
}

export type EmailTransportFn = (req: EmailTransportRequest) => Promise<SendEmailResult>;

let testEmailTransportOverride: EmailTransportFn | null = null;

/**
 * Offline test seam: allows verification suites to intercept outbound Resend HTTP calls
 * deterministically without touching the network or sending real emails.
 */
export function setEmailTransportForTest(fn: EmailTransportFn | null): void {
  testEmailTransportOverride = fn;
}

export const getDefaultFromEmail = (): string =>
  (process.env.RESEND_FROM_EMAIL || 'CosmicCouncil <concierge@cosmiccouncil.chat>').trim();

export function isResendConfigured(): boolean {
  return Boolean((process.env.RESEND_API_KEY || '').trim());
}

/**
 * Classifies a Resend HTTP status code into retryable vs terminal failure.
 */
export function classifyResendHttpStatus(status: number): 'failed_retryable' | 'failed_terminal' {
  if (status === 429 || status === 408 || status >= 500) return 'failed_retryable';
  return 'failed_terminal';
}

export async function sendResendEmail(params: {
  to: string;
  subject: string;
  html: string;
  text?: string;
  from?: string;
  replyTo?: string | null;
  idempotencyKey?: string;
}): Promise<SendEmailResult> {
  const from = (params.from || getDefaultFromEmail()).trim();
  const safeSubject = params.subject.replace(/[\r\n]+/g, ' ').trim();
  const replyToClean = typeof params.replyTo === 'string' && params.replyTo.trim()
    ? params.replyTo.trim()
    : undefined;
  const idempotencyKey =
    typeof params.idempotencyKey === 'string' && params.idempotencyKey.trim()
      ? params.idempotencyKey.trim().slice(0, 256)
      : undefined;

  // Test transport override takes precedence in offline tests (never sends real emails)
  if (testEmailTransportOverride) {
    return testEmailTransportOverride({
      from,
      to: [params.to],
      replyTo: replyToClean,
      subject: safeSubject,
      html: params.html,
      text: params.text,
      idempotencyKey,
    });
  }

  const apiKey = (process.env.RESEND_API_KEY || '').trim();
  if (!apiKey) {
    return {
      sent: false,
      status: 'skipped_unconfigured',
      reason: 'RESEND_API_KEY not configured',
      idempotencyKey,
    };
  }

  try {
    const headers: Record<string, string> = {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    };
    // Note: Resend's Idempotency-Key deduplicates identical retries within Resend's retention window;
    // it is NOT a substitute for our persistent DB ledger in notification_delivery_logs.
    if (idempotencyKey) {
      headers['Idempotency-Key'] = idempotencyKey;
    }

    const bodyPayload: Record<string, unknown> = {
      from,
      to: [params.to],
      subject: safeSubject,
      html: params.html,
    };
    if (params.text) {
      bodyPayload.text = params.text;
    }
    if (replyToClean) {
      bodyPayload.reply_to = replyToClean;
    }

    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers,
      body: JSON.stringify(bodyPayload),
    });

    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      const outcomeStatus = classifyResendHttpStatus(response.status);
      return {
        sent: false,
        status: outcomeStatus,
        httpStatus: response.status,
        reason: (data as { message?: string }).message || `Resend error (${response.status})`,
        idempotencyKey,
      };
    }

    return {
      sent: true,
      status: 'sent',
      httpStatus: response.status,
      id: (data as { id?: string }).id,
      idempotencyKey,
    };
  } catch (err) {
    return {
      sent: false,
      status: 'failed_retryable',
      reason: err instanceof Error ? err.message : 'Email transport failed',
      idempotencyKey,
    };
  }
}

export function wrapObservatoryLayout(
  title: string,
  bodyHtml: string,
  options?: {
    eyebrow?: string;
    ctaLabel?: string | null;
    ctaUrl?: string | null;
    footerText?: string;
  }
): string {
  const safeTitle = escapeHtml(title);
  const safeEyebrow = escapeHtml(options?.eyebrow || 'CosmicCouncil');
  const safeFooter = escapeHtml(
    options?.footerText || 'CosmicCouncil Observatory · Ancient Wisdom. Modern Intelligence.'
  );
  const safeCtaUrl = sanitizeActionUrl(options?.ctaUrl || null);
  const ctaBlock =
    safeCtaUrl && options?.ctaLabel
      ? `<p style="margin:26px 0 6px;">
           <a href="${escapeHtml(safeCtaUrl)}" style="display:inline-block;background:#4A453D;color:#FAF7F2;padding:12px 24px;border-radius:12px;text-decoration:none;font-size:14px;font-weight:700;letter-spacing:-0.01em;border:1px solid #38342E;">
             ${escapeHtml(options.ctaLabel)}
           </a>
         </p>`
      : '';

  return `<!DOCTYPE html>
<html lang="en">
  <body style="margin:0;padding:0;background-color:#FAF7F2;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,'Helvetica Neue',Arial,sans-serif;color:#3D3830;">
    <div style="background-color:#FAF7F2;padding:36px 16px;">
      <div style="max-width:580px;margin:0 auto;background-color:#FFFFFF;border:1px solid rgba(61,56,48,0.12);border-radius:20px;overflow:hidden;">
        <div style="background:linear-gradient(155deg,#25221E 0%,#2F2B26 100%);padding:26px 32px;color:#F4EFE6;border-bottom:2px solid #B8965A;">
          <p style="margin:0;font-size:11px;font-weight:600;letter-spacing:0.14em;text-transform:uppercase;color:#B8965A;">${safeEyebrow}</p>
          <h1 style="margin:10px 0 0;font-family:Georgia,'Times New Roman',serif;font-size:24px;font-weight:500;line-height:1.25;color:#F4EFE6;">${safeTitle}</h1>
        </div>
        <div style="padding:30px 32px;font-size:14.5px;line-height:1.72;color:#5C5449;">
          ${bodyHtml}
          ${ctaBlock}
        </div>
        <div style="padding:18px 32px;background-color:#F1ECE3;font-size:12px;line-height:1.5;color:#6E665B;border-top:1px solid rgba(61,56,48,0.08);">
          <div>${safeFooter}</div>
          <div style="margin-top:4px;color:#8B8275;">AI guidance software without human lived experience. Real-world safety, medical care, and legal obligations always come first.</div>
        </div>
      </div>
    </div>
  </body>
</html>`;
}

export async function sendWelcomeEmail(params: {
  to: string;
  name?: string | null;
  idempotencyKey?: string;
}): Promise<SendEmailResult> {
  const displayName = escapeHtml(params.name?.trim() || 'Seeker');
  const html = wrapObservatoryLayout(
    'Welcome to Your Observatory',
    `<p style="margin:0 0 14px;">Namaste ${displayName},</p>
     <p style="margin:0 0 14px;">Your private CosmicCouncil workspace is ready. Save up to 20 birth charts for free, activate Chart Intelligence whenever you choose, and explore grounded multi-system guidance at your own pace.</p>
     <p style="margin:18px 0 0;"><strong>Warm regards,</strong><br/>CosmicCouncil Concierge</p>`
  );
  return sendResendEmail({
    to: params.to,
    subject: 'Welcome to CosmicCouncil',
    html,
    idempotencyKey: params.idempotencyKey,
  });
}

export async function sendPaymentReceiptEmail(params: {
  to: string;
  name?: string | null;
  amountPaid: number;
  currency: string;
  creditsGranted: number;
  packageLabel: string;
  orderId: string;
  idempotencyKey?: string;
}): Promise<SendEmailResult> {
  const displayName = escapeHtml(params.name?.trim() || 'Seeker');
  const safePkg = escapeHtml(params.packageLabel);
  const safeCurrency = escapeHtml(params.currency);
  const safeOrderId = escapeHtml(params.orderId);
  const creditsText = Number(params.creditsGranted || 0).toLocaleString();
  const amountText = Number(params.amountPaid || 0).toLocaleString();

  const html = wrapObservatoryLayout(
    'Wallet Balance Confirmation',
    `<p style="margin:0 0 14px;">Namaste ${displayName},</p>
     <p style="margin:0 0 14px;">Thank you for adding funds to CosmicCouncil. Your balance has been updated immediately.</p>
     <div style="background:#F7F1E5;border:1px solid rgba(184,150,90,0.32);border-radius:14px;padding:16px 20px;margin:18px 0;font-size:13.5px;color:#3D3830;">
       <div style="margin-bottom:4px;"><strong>Item:</strong> ${safePkg}</div>
       <div style="margin-bottom:4px;"><strong>Credits Added:</strong> ${escapeHtml(creditsText)} Credits</div>
       <div style="margin-bottom:4px;"><strong>Amount Paid:</strong> ${safeCurrency} ${escapeHtml(amountText)}</div>
       <div><strong>Order Reference:</strong> ${safeOrderId}</div>
     </div>
     <p style="margin:0;">You can inspect your full balance and transaction ledger anytime inside the Billing &amp; Credits section.</p>`
  );
  return sendResendEmail({
    to: params.to,
    subject: `CosmicCouncil Receipt — ${creditsText} Credits Added`,
    html,
    idempotencyKey: params.idempotencyKey,
  });
}

export async function sendReferralBonusEmail(params: {
  to: string;
  name?: string | null;
  creditsAwarded: number;
  idempotencyKey?: string;
}): Promise<SendEmailResult> {
  const displayName = escapeHtml(params.name?.trim() || 'Seeker');
  const creditsText = Number(params.creditsAwarded || 0).toLocaleString();
  const html = wrapObservatoryLayout(
    'Referral Credits Unlocked',
    `<p style="margin:0 0 14px;">Namaste ${displayName},</p>
     <p style="margin:0 0 14px;">A friend you invited completed their first qualifying paid action. <strong>${escapeHtml(creditsText)} Credits</strong> have been credited to your account.</p>
     <p style="margin:0;">Thank you for sharing CosmicCouncil thoughtfully.</p>`
  );
  return sendResendEmail({
    to: params.to,
    subject: `You earned ${creditsText} Referral Credits`,
    html,
    idempotencyKey: params.idempotencyKey,
  });
}

/**
 * Consultation published email.
 * Never hardcodes "Vedic Deep Research Report" and always links directly to `/app/reports/:orderId`
 * when an `orderId` is provided.
 */
export async function sendReportReadyEmail(params: {
  to: string;
  name?: string | null;
  reportTitle: string;
  profileName: string;
  appUrl: string;
  orderId?: string | null;
  astrologyMode?: string | null;
  traditionLabel?: string | null;
  category?: string | null;
  idempotencyKey?: string;
}): Promise<SendEmailResult> {
  const displayName = escapeHtml(params.name?.trim() || 'Seeker');
  const safeTitle = escapeHtml(params.reportTitle);
  const safeProfile = escapeHtml(params.profileName);
  const tradition = resolveConsultationTraditionLabel({
    astrologyMode: params.astrologyMode,
    traditionLabel: params.traditionLabel,
    category: params.category,
  });
  const safeTradition = escapeHtml(tradition);

  const cleanOrigin = (params.appUrl || 'https://app.cosmiccouncil.chat').replace(/\/+$/, '');
  const orderPath = params.orderId
    ? `/app/reports/${encodeURIComponent(String(params.orderId).trim())}`
    : '/app/reports';
  const directUrl = sanitizeActionUrl(`${cleanOrigin}${orderPath}`) || `${cleanOrigin}/app/reports`;

  const html = wrapObservatoryLayout(
    'Your Consultation Is Ready',
    `<p style="margin:0 0 14px;">Namaste ${displayName},</p>
     <p style="margin:0 0 14px;">Your <strong>${safeTradition}</strong> consultation <strong>${safeTitle}</strong> for <strong>${safeProfile}</strong> is published and permanently saved in your library.</p>
     <p style="margin:0 0 8px;">Your complete reading, printable PDF dossier, and linked follow-up conversation are ready whenever you wish to revisit them.</p>`,
    {
      eyebrow: 'Instant Clarity · Published',
      ctaLabel: 'Open Your Consultation',
      ctaUrl: directUrl,
    }
  );
  const text = `Namaste ${params.name?.trim() || 'Seeker'}, your ${tradition} consultation "${params.reportTitle}" for ${params.profileName} is published and ready at ${directUrl}.`;

  return sendResendEmail({
    to: params.to,
    subject: `Your consultation is ready: ${params.reportTitle}`,
    html,
    text,
    idempotencyKey: params.idempotencyKey,
  });
}

/**
 * Consultation failed notification email.
 * STRICT RULE: Never claims credits were refunded unless `refundConfirmed === true`.
 */
export async function sendReportFailedRefundedEmail(params: {
  to: string;
  name?: string | null;
  reportTitle: string;
  profileName: string;
  appUrl: string;
  orderId?: string | null;
  astrologyMode?: string | null;
  traditionLabel?: string | null;
  category?: string | null;
  refundConfirmed: boolean;
  creditsRefunded?: number | null;
  reason?: string | null;
  idempotencyKey?: string;
}): Promise<SendEmailResult> {
  const displayName = escapeHtml(params.name?.trim() || 'Seeker');
  const safeTitle = escapeHtml(params.reportTitle);
  const safeProfile = escapeHtml(params.profileName);
  const tradition = resolveConsultationTraditionLabel({
    astrologyMode: params.astrologyMode,
    traditionLabel: params.traditionLabel,
    category: params.category,
  });
  const safeTradition = escapeHtml(tradition);

  const usdAmount =
    typeof params.creditsRefunded === 'number' && params.creditsRefunded > 0
      ? `$${(params.creditsRefunded / 1000).toFixed(2)}`
      : null;

  const refundStatusPlain = params.refundConfirmed
    ? usdAmount
      ? `${usdAmount} has been refunded to your CosmicCouncil wallet balance automatically.`
      : 'Your order balance has been refunded to your CosmicCouncil wallet automatically.'
    : 'A refund has not yet been confirmed. Our team is reviewing this order so your balance is handled accurately — please contact support if you need immediate assistance.';

  const safeRefundStatus = escapeHtml(refundStatusPlain);
  const safeOrderId = params.orderId ? escapeHtml(params.orderId) : null;
  const safeReason = params.reason ? escapeHtml(String(params.reason).slice(0, 320)) : null;

  const cleanOrigin = (params.appUrl || 'https://app.cosmiccouncil.chat').replace(/\/+$/, '');
  const orderPath = params.orderId
    ? `/app/reports/${encodeURIComponent(String(params.orderId).trim())}`
    : '/app/reports';
  const directUrl = sanitizeActionUrl(`${cleanOrigin}${orderPath}`) || `${cleanOrigin}/app/reports`;

  const html = wrapObservatoryLayout(
    params.refundConfirmed ? 'Consultation Update — Refund Confirmed' : 'Update on Your Consultation',
    `<p style="margin:0 0 14px;">Namaste ${displayName},</p>
     <p style="margin:0 0 14px;">We were unable to complete your <strong>${safeTradition}</strong> consultation <strong>${safeTitle}</strong> for <strong>${safeProfile}</strong>.</p>
     <div style="background:${params.refundConfirmed ? '#EEF5F0' : '#FBF2F0'};border:1px solid ${params.refundConfirmed ? 'rgba(45,106,79,0.28)' : 'rgba(122,62,54,0.28)'};border-radius:14px;padding:15px 18px;margin:18px 0;font-size:13.5px;color:#3D3830;">
       <div style="font-weight:700;margin-bottom:4px;color:${params.refundConfirmed ? '#2D6A4F' : '#7A3E36'};">Balance status</div>
       <div>${safeRefundStatus}</div>
       ${safeOrderId ? `<div style="margin-top:8px;font-size:12px;color:#6E665B;">Order reference: ${safeOrderId}</div>` : ''}
       ${safeReason ? `<div style="margin-top:4px;font-size:12px;color:#6E665B;">Detail: ${safeReason}</div>` : ''}
     </div>`,
    {
      eyebrow: 'Instant Clarity · Status Update',
      ctaLabel: 'View Order Details',
      ctaUrl: directUrl,
    }
  );
  const text = `Namaste ${params.name?.trim() || 'Seeker'}, we could not complete your ${tradition} consultation "${params.reportTitle}" for ${params.profileName}. Balance status: ${refundStatusPlain} ${params.orderId ? `Order reference: ${params.orderId}.` : ''} ${directUrl}`;

  return sendResendEmail({
    to: params.to,
    subject: `Update on your consultation: ${params.reportTitle}`,
    html,
    text,
    idempotencyKey: params.idempotencyKey,
  });
}

export async function sendClientInviteEmail(params: {
  to: string;
  name?: string | null;
  loginUrl: string;
  tempPassword?: string;
  idempotencyKey?: string;
}): Promise<SendEmailResult> {
  const displayName = escapeHtml(params.name?.trim() || 'Valued Client');
  const safeLoginUrl = sanitizeActionUrl(params.loginUrl);
  const html = wrapObservatoryLayout(
    'Your Private Observatory Account Is Ready',
    `<p style="margin:0 0 14px;">Namaste ${displayName},</p>
     <p style="margin:0 0 14px;">Your personal CosmicCouncil observatory account has been prepared with your consultation history and saved birth profile.</p>
     ${
       params.tempPassword
         ? `<div style="background:#F1ECE3;border-radius:14px;padding:16px 20px;margin:18px 0;font-size:13px;color:#3D3830;">
              <div><strong>Email:</strong> ${escapeHtml(params.to)}</div>
              <div><strong>Temporary Password:</strong> <code>${escapeHtml(params.tempPassword)}</code></div>
              <div style="margin-top:6px;font-size:12px;color:#5C5449;">You will be prompted to choose your own permanent password right after signing in.</div>
            </div>`
         : ''
     }`,
    {
      ctaLabel: safeLoginUrl ? 'Enter CosmicCouncil' : null,
      ctaUrl: safeLoginUrl,
    }
  );
  return sendResendEmail({
    to: params.to,
    subject: 'Your CosmicCouncil Observatory Invitation',
    html,
    idempotencyKey: params.idempotencyKey,
  });
}

export async function sendSupportInquiryEmail(params: {
  fromName: string;
  fromEmail: string;
  category: string;
  subject: string;
  message: string;
  userId: string;
  idempotencyKey?: string;
}): Promise<SendEmailResult> {
  const supportTarget =
    (process.env.SUPPORT_EMAIL || process.env.RESEND_SUPPORT_EMAIL || 'support@cosmiccouncil.chat').trim();
  const safeMsg = escapeHtml(params.message).replace(/\n/g, '<br/>');

  const html = wrapObservatoryLayout(
    `Support Request: ${params.category}`,
    `<div style="background:#F1ECE3;border-radius:14px;padding:14px 18px;margin-bottom:16px;font-size:13px;color:#3D3830;">
       <div><strong>From:</strong> ${escapeHtml(params.fromName)} (${escapeHtml(params.fromEmail)})</div>
       <div><strong>User ID:</strong> ${escapeHtml(params.userId)}</div>
       <div><strong>Topic:</strong> ${escapeHtml(params.category)}</div>
       <div><strong>Subject:</strong> ${escapeHtml(params.subject)}</div>
     </div>
     <div style="font-size:14px;line-height:1.65;color:#3D3830;">${safeMsg}</div>`
  );

  return sendResendEmail({
    to: supportTarget,
    replyTo: params.fromEmail,
    subject: `[Support · ${params.category}] ${params.subject}`,
    html,
    idempotencyKey: params.idempotencyKey,
  });
}

export async function sendSupportReplyEmail(params: {
  to: string;
  name?: string | null;
  subject: string;
  originalMessage?: string | null;
  replyText: string;
  idempotencyKey?: string;
}): Promise<SendEmailResult> {
  const displayName = escapeHtml(params.name?.trim() || 'Member');
  const safeReply = escapeHtml(params.replyText).replace(/\n/g, '<br/>');
  const safeOriginal = params.originalMessage
    ? escapeHtml(params.originalMessage.slice(0, 600)).replace(/\n/g, '<br/>')
    : '';

  const html = wrapObservatoryLayout(
    `Re: ${params.subject}`,
    `<p style="margin:0 0 14px;">Namaste ${displayName},</p>
     <div style="font-size:14px;line-height:1.7;color:#3D3830;">${safeReply}</div>
     ${
       safeOriginal
         ? `<div style="margin-top:22px;padding:14px 18px;background:#F1ECE3;border-radius:12px;font-size:12px;color:#5C5449;">
              <div style="font-weight:600;margin-bottom:6px;color:#6E665B;">Your earlier note:</div>
              <div>${safeOriginal}</div>
            </div>`
         : ''
     }
     <p style="margin-top:20px;">Warm regards,<br/><strong>CosmicCouncil Support</strong></p>`
  );

  return sendResendEmail({
    to: params.to,
    subject: `Re: ${params.subject}`,
    html,
    idempotencyKey: params.idempotencyKey,
  });
}
