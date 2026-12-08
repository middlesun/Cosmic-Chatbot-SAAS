import { createClient, type SupabaseClient } from '@supabase/supabase-js';

let cachedAdmin: SupabaseClient | null = null;
let cachedSignature = '';
let testAdminOverride: SupabaseClient | null = null;

const readSupabaseServerConfig = () => {
  const supabaseUrl = (process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || '').trim();
  const serviceRoleKey = (process.env.SUPABASE_SERVICE_ROLE_KEY || '').trim();
  return { supabaseUrl, serviceRoleKey };
};

/**
 * Shared Supabase admin client factory used by both the server runtime and offline CLI scripts
 * (`backfillSnapshots.ts`, `runPreparationWorker.ts`).
 *
 * Strips the default `Authorization: Bearer <key>` header when using Supabase opaque secret keys
 * (`sb_secret_*`), which must only be transmitted via the `apikey` header.
 */
export const createSupabaseAdminClient = (
  supabaseUrl: string,
  serviceRoleKey: string
): SupabaseClient => {
  const normalizedUrl = supabaseUrl.trim();
  const normalizedKey = serviceRoleKey.trim();
  const isOpaqueSecretKey = normalizedKey.startsWith('sb_secret_');
  return createClient(normalizedUrl, normalizedKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
    ...(isOpaqueSecretKey
      ? {
          global: {
            fetch: (input, init) => {
              const headers = new Headers(init?.headers);
              if (headers.get('Authorization') === `Bearer ${normalizedKey}`) {
                headers.delete('Authorization');
              }
              return fetch(input, { ...init, headers });
            },
          },
        }
      : {}),
  });
};

export const setSupabaseAdminOverrideForTest = (client: SupabaseClient | null): void => {
  testAdminOverride = client;
};

export const isSupabaseServerConfigured = (): boolean => {
  if (testAdminOverride) return true;
  const { supabaseUrl, serviceRoleKey } = readSupabaseServerConfig();
  return Boolean(supabaseUrl && serviceRoleKey);
};

export const getSupabaseAdmin = (): SupabaseClient | null => {
  if (testAdminOverride) {
    return testAdminOverride;
  }
  const { supabaseUrl, serviceRoleKey } = readSupabaseServerConfig();
  if (!supabaseUrl || !serviceRoleKey) {
    return null;
  }
  const signature = `${supabaseUrl}::${serviceRoleKey}`;
  if (!cachedAdmin || cachedSignature !== signature) {
    cachedAdmin = createSupabaseAdminClient(supabaseUrl, serviceRoleKey);
    cachedSignature = signature;
  }
  return cachedAdmin;
};
