import { createClient } from '@supabase/supabase-js';

function sanitizeEnvValue(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  return raw.trim().replace(/^['"]+|['"]+$/g, '').trim();
}

function isValidHttpUrl(value: string): boolean {
  if (!value) return false;
  try {
    const parsed = new URL(value);
    return (
      (parsed.protocol === 'https:' || parsed.protocol === 'http:') &&
      Boolean(parsed.hostname) &&
      parsed.hostname !== 'mock-portal-desempenho.supabase.co'
    );
  } catch {
    return false;
  }
}

const rawSupabaseUrl = sanitizeEnvValue(
  typeof import.meta !== 'undefined' ? import.meta.env?.VITE_SUPABASE_URL : ''
).replace(/\/+$/, '');
const supabaseAnonKey = sanitizeEnvValue(
  typeof import.meta !== 'undefined' ? import.meta.env?.VITE_SUPABASE_ANON_KEY : ''
);
const supabaseUrl = isValidHttpUrl(rawSupabaseUrl) ? rawSupabaseUrl : '';

export const isSupabaseConfigured = Boolean(
  supabaseUrl &&
    supabaseAnonKey &&
    !supabaseAnonKey.startsWith('MY_') &&
    supabaseAnonKey !== 'mock-anon-key'
);

type NetworkErrorListener = (error: unknown) => void;
type RequestSuccessListener = () => void;

const networkErrorListeners = new Set<NetworkErrorListener>();
const requestSuccessListeners = new Set<RequestSuccessListener>();

export function onSupabaseNetworkError(listener: NetworkErrorListener): () => void {
  networkErrorListeners.add(listener);
  return () => {
    networkErrorListeners.delete(listener);
  };
}

export function onSupabaseRequestSuccess(listener: RequestSuccessListener): () => void {
  requestSuccessListeners.add(listener);
  return () => {
    requestSuccessListeners.delete(listener);
  };
}

function notifyNetworkError(error: unknown) {
  networkErrorListeners.forEach((listener) => {
    try {
      listener(error);
    } catch {
      // ignore listener errors
    }
  });
}

function notifyRequestSuccess() {
  requestSuccessListeners.forEach((listener) => {
    try {
      listener();
    } catch {
      // ignore listener errors
    }
  });
}

export function isDatabaseConnectionError(error: unknown): boolean {
  if (!error) return false;
  if (error instanceof TypeError) return true;
  const msg =
    typeof error === 'string'
      ? error
      : typeof error === 'object' && error !== null && 'message' in error
      ? String((error as { message?: unknown }).message || '')
      : '';
  const details =
    typeof error === 'object' && error !== null && 'details' in error
      ? String((error as { details?: unknown }).details || '')
      : '';
  const code =
    typeof error === 'object' && error !== null && 'code' in error
      ? String((error as { code?: unknown }).code || '')
      : '';
  const combined = `${msg} ${details} ${code}`.toLowerCase();
  return (
    combined.includes('failed to fetch') ||
    combined.includes('networkerror') ||
    combined.includes('network request failed') ||
    combined.includes('load failed') ||
    combined.includes('fetch failed') ||
    combined.includes('err_internet_disconnected') ||
    combined.includes('err_name_not_resolved') ||
    combined.includes('econnrefused') ||
    combined.includes('enotfound') ||
    combined.includes('etimedout') ||
    combined.includes('pgrst000') ||
    combined.includes('service unavailable') ||
    combined.includes('bad gateway') ||
    combined.includes('gateway timeout') ||
    combined.includes('supabase indisponível')
  );
}

function createOfflineResponse(): Response {
  return new Response(
    JSON.stringify({
      message: 'Supabase indisponível (falha de conexão)',
      details: 'Service Unavailable',
      hint: 'Verifique a conexão com a internet ou se o projeto Supabase está ativo.',
      code: 'PGRST000',
    }),
    {
      status: 503,
      statusText: 'Service Unavailable',
      headers: { 'Content-Type': 'application/json' },
    }
  );
}

const monitoredFetch: typeof fetch = async (input, init) => {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    notifyNetworkError(new Error('Navegador sem conexão com a internet'));
    return createOfflineResponse();
  }

  try {
    const response = await fetch(input, init);
    if (response.status >= 500) {
      notifyNetworkError(
        new Error(`Supabase HTTP ${response.status} ${response.statusText || 'Server Error'}`)
      );
    } else if (isSupabaseConfigured) {
      notifyRequestSuccess();
    }
    return response;
  } catch (err) {
    notifyNetworkError(err);
    return createOfflineResponse();
  }
};

// Cliente Supabase conectado com fallback gracioso caso as credenciais não estejam definidas
export const supabase = isSupabaseConfigured
  ? createClient(supabaseUrl, supabaseAnonKey, {
      global: {
        fetch: monitoredFetch,
      },
    })
  : createClient('https://mock-portal-desempenho.supabase.co', 'mock-anon-key', {
      auth: { persistSession: false },
      global: {
        fetch: monitoredFetch,
      },
    });
