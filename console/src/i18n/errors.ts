import { ApiError } from '../composables/useApi';

type TranslateFn = (key: string) => string;

/**
 * Translates backend API / WhatsApp protocol error messages (always emitted in English
 * by the Rust server for machine-readable consistency) into the active UI locale.
 */
export function translateApiError(
  err: unknown,
  t: TranslateFn,
  fallbackKey = 'errors.generic',
): string {
  const status = err instanceof ApiError ? err.status : undefined;
  const raw = err instanceof Error ? err.message : typeof err === 'string' ? err : '';
  const msg = raw.trim().toLowerCase();

  if (status === 401 || msg === 'unauthorized') {
    return t('login.helpErr');
  }

  if (
    msg.includes('failed to fetch') ||
    msg.includes('networkerror') ||
    msg.includes('network error') ||
    msg.includes('load failed')
  ) {
    return t('errors.network');
  }

  if (msg.includes('session is already connected') || msg.includes('already connected')) {
    return t('errors.alreadyConnected');
  }

  if (msg.includes('code already outstanding') || msg.includes('already outstanding')) {
    return t('errors.pairCodeAlreadyActive');
  }

  if (
    msg.includes('pair code') &&
    (msg.includes('bad-request') ||
      msg.includes('bad request') ||
      msg.includes('400') ||
      msg.includes('rate') ||
      msg.includes('throttl') ||
      status === 429)
  ) {
    return t('errors.pairCodeRateLimited');
  }

  if (
    msg.includes('client is not connected') ||
    msg.includes('session is not connected') ||
    msg.includes('session not connected') ||
    msg.includes('wait_for_socket') ||
    msg.includes('timed out waiting for socket') ||
    (msg.includes('timeout') && msg.includes('socket'))
  ) {
    return t('errors.notConnected');
  }

  if (msg.includes('pair code') || msg.includes('pair_with_code')) {
    return t('errors.pairCodeFailed');
  }

  if (msg.includes('phone_number') || msg.includes('invalid phone') || msg.includes('invalid recipient')) {
    return t('errors.invalidPhone');
  }

  if (msg.includes('session not found')) {
    return t('errors.sessionNotFound');
  }

  if (msg.includes('disconnect/logout the session before deleting')) {
    return t('errors.logoutBeforeDelete');
  }

  if (msg.includes('account_restricted') || msg.includes('temporary_ban') || msg.includes('temporarily restricted')) {
    return t('errors.accountRestricted');
  }

  if (msg.includes('device_removed') || msg.includes('logged out')) {
    return t('errors.sessionLoggedOut');
  }

  if (msg.includes('client_outdated') || msg.includes('outdated')) {
    return t('errors.clientOutdated');
  }

  if (msg.includes('pair_failed') || msg.includes('pair error')) {
    return t('errors.pairFailed');
  }

  if (status === 429 || msg.includes('rate limit')) {
    return t('errors.rateLimited');
  }

  return t(fallbackKey);
}
