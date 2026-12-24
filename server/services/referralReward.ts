import { getSupabaseAdmin } from '../lib/supabaseAdmin';
import { logger } from '../lib/logger';
import { getPricingConfig } from './platformSettings';

/**
 * Payment-gated referral reward (default 0 / paused; Admin-configurable in USD units).
 * Strictly triggers only once after the referred user completes their first real payment
 * or paid profile activation, protected by an atomic pending -> rewarded guard.
 */
export function resolveReferralRewardAmount(
  configuredRewardUnits: number | null | undefined,
  storedPendingRewardUnits?: number | null
): number {
  const configured = Number(configuredRewardUnits);
  // If referrals are disabled in Admin (<= 0 or unset), NEVER pay out legacy pending rows.
  if (!Number.isFinite(configured) || configured <= 0) {
    return 0;
  }
  const stored = Number(storedPendingRewardUnits);
  if (Number.isFinite(stored) && stored > 0) {
    return Math.round(stored);
  }
  return Math.round(configured);
}

export async function rewardReferralIfEligible(refereeUserId: string): Promise<{
  rewarded: boolean;
  creditsAwarded?: number;
}> {
  const supabaseAdmin = getSupabaseAdmin();
  if (!supabaseAdmin) return { rewarded: false };

  try {
    // Check live Admin configuration first — when disabled (<= 0), never touch pending rows,
    // never execute zero-value ledger RPCs, and never send reward notifications.
    const pricing = await getPricingConfig();
    if (!Number.isFinite(pricing.referral_reward_credits) || pricing.referral_reward_credits <= 0) {
      return { rewarded: false, creditsAwarded: 0 };
    }

    const { data: pendingReferral } = await supabaseAdmin
      .from('referrals')
      .select('id, referrer_id, referee_id, status, reward_credits')
      .eq('referee_id', refereeUserId)
      .eq('status', 'pending')
      .maybeSingle();

    if (!pendingReferral) {
      return { rewarded: false };
    }

    const rewardAmount = resolveReferralRewardAmount(
      pricing.referral_reward_credits,
      pendingReferral.reward_credits
    );
    if (rewardAmount <= 0) {
      return { rewarded: false, creditsAwarded: 0 };
    }

    // Atomically flip status pending -> rewarded so concurrent webhooks cannot double-reward
    const { data: claimed, error: claimErr } = await supabaseAdmin
      .from('referrals')
      .update({
        status: 'rewarded',
        reward_credits: rewardAmount,
        rewarded_at: new Date().toISOString(),
      })
      .eq('id', pendingReferral.id)
      .eq('status', 'pending')
      .select('id, referrer_id, referee_id, reward_credits')
      .maybeSingle();

    if (claimErr || !claimed) {
      return { rewarded: false };
    }

    // Grant bonus balance units to both referrer & referee
    const [referrerGrant, refereeGrant] = await Promise.all([
      supabaseAdmin.rpc('grant_user_credits', {
        p_user_id: claimed.referrer_id,
        p_amount: rewardAmount,
        p_tx_type: 'referral_bonus',
        p_reference_id: claimed.id,
        p_description: 'Referral reward unlocked after friend completed first paid action',
      }),
      supabaseAdmin.rpc('grant_user_credits', {
        p_user_id: claimed.referee_id,
        p_amount: rewardAmount,
        p_tx_type: 'referral_bonus',
        p_reference_id: claimed.id,
        p_description: 'Welcome referral bonus unlocked after first paid action',
      }),
    ]);

    if (referrerGrant.error || refereeGrant.error) {
      logger.warn('[referralReward] Partial/failed referral credit grant', {
        referralId: claimed.id,
        referrerError: referrerGrant.error?.message || null,
        refereeError: refereeGrant.error?.message || null,
      });
    }

    // Notify referrer via lifecycle event bus (disabled by default until enabled in Admin)
    const { data: referrerUser } = await supabaseAdmin
      .from('users')
      .select('email, full_name')
      .eq('id', claimed.referrer_id)
      .maybeSingle();

    if (!referrerGrant.error) {
      const { emitLifecycleEvent } = await import('./notifications');
      void emitLifecycleEvent({
        eventKey: 'referral.reward.granted',
        userId: claimed.referrer_id,
        recipientEmail: referrerUser?.email || null,
        dedupeKey: `referral.reward.granted:${claimed.id}:${claimed.referrer_id}`,
        actionUrl: '/app/billing',
        vars: {
          userName: referrerUser?.full_name || 'Seeker',
          amountFormatted: `$${(rewardAmount / 1000).toFixed(2)}`,
          creditsAmount: rewardAmount.toLocaleString(),
          referenceId: claimed.id,
        },
        metadata: { referralId: claimed.id },
      });
    }

    return { rewarded: !referrerGrant.error && !refereeGrant.error, creditsAwarded: rewardAmount };
  } catch (err) {
    logger.warn('[referralReward] Non-fatal error checking referral reward', { error: err });
    return { rewarded: false };
  }
}
