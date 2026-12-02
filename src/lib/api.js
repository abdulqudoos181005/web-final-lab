export async function api(path, options = {}) {
  const headers = { ...(options.body ? { 'Content-Type': 'application/json' } : {}), ...options.headers };
  const response = await fetch(`/api/${path}`, {
    ...options,
    headers,
    credentials: 'include',
    body: options.body && typeof options.body !== 'string' ? JSON.stringify(options.body) : options.body,
  });
  let data;
  try {
    data = await response.json();
  } catch {
    throw new Error('The server returned an invalid response.');
  }
  if (!response.ok) throw new Error(apiErrorMessage(data.error || `Request failed (${response.status}).`));
  return data;
}

export function apiErrorMessage(error) {
  const message = error instanceof Error ? error.message : String(error || 'Request failed.');
  if (message === 'DATABASE_URL is not configured.') {
    return 'Database is not configured. Set DATABASE_URL in your local .env file or Vercel project settings, then check /api/health.';
  }
  if (message === 'JWT_SECRET must be configured with at least 24 characters.') {
    return 'Authentication is not configured. Set a random JWT_SECRET (at least 24 characters) in your local .env file and restart Vite. On Vercel, add it under Project Settings → Environment Variables and redeploy.';
  }
  return message;
}

export const money = (amount) => new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  maximumFractionDigits: 0,
}).format(Number(amount) || 0);
