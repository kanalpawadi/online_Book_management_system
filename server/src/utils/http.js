export class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

/** Throw a 400 (or given status) if a Supabase call returned an error. */
export function check(error, status = 400) {
  if (!error) return;
  if (error.code === '23505') throw new HttpError(409, 'That record already exists');
  // Errors raised inside our SQL functions arrive as plain messages.
  throw new HttpError(status, error.message || 'Database error');
}

export function required(body, fields) {
  const missing = fields.filter((f) => body[f] === undefined || body[f] === null || String(body[f]).trim() === '');
  if (missing.length) throw new HttpError(400, `Missing required field(s): ${missing.join(', ')}`);
}

/** Strip characters that would break PostgREST `or()` filter syntax. */
export function cleanSearch(s = '') {
  return String(s).replace(/[,()*%\\]/g, ' ').trim().slice(0, 100);
}
