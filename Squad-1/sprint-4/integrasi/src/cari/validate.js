'use strict';

const DEFAULT_PAGE = 1;
const DEFAULT_LIMIT = 20;
const MAX_LIMIT = 50;
const MAX_PAGE = 100000;
const MAX_Q_LENGTH = 100;

function readInt(raw, name, { min, max, fallback }, errors) {
  if (raw === null || raw === '') return fallback;
  if (!/^\d+$/.test(raw)) {
    errors.push({ field: name, message: `${name} harus bilangan bulat` });
    return fallback;
  }
  const n = Number(raw);
  if (n < min || n > max) {
    errors.push({ field: name, message: `${name} harus ${min}-${max}` });
    return fallback;
  }
  return n;
}

function readBool(raw, name, errors) {
  if (raw === null || raw === '') return false;
  const v = raw.trim().toLowerCase();
  if (v === 'true' || v === '1') return true;
  if (v === 'false' || v === '0') return false;
  errors.push({ field: name, message: `${name} harus true atau false` });
  return false;
}

/**
 * Parameter: q (opsional, maks 100 huruf), page (default 1), limit (default 20, maks 50),
 * only_with_packages (default false).
 */
function parseSearchParams(searchParams) {
  const errors = [];

  let q = (searchParams.get('q') ?? '').trim();
  if (q.length > MAX_Q_LENGTH) {
    errors.push({ field: 'q', message: `q maksimal ${MAX_Q_LENGTH} karakter` });
    q = '';
  }

  const page = readInt(searchParams.get('page'), 'page', { min: 1, max: MAX_PAGE, fallback: DEFAULT_PAGE }, errors);
  const limit = readInt(searchParams.get('limit'), 'limit', { min: 1, max: MAX_LIMIT, fallback: DEFAULT_LIMIT }, errors);
  const onlyWithPackages = readBool(searchParams.get('only_with_packages'), 'only_with_packages', errors);

  if (errors.length > 0) return { ok: false, details: errors };
  return { ok: true, value: { q: q === '' ? null : q, page, limit, onlyWithPackages } };
}

module.exports = { parseSearchParams, DEFAULT_LIMIT, MAX_LIMIT, MAX_Q_LENGTH };
