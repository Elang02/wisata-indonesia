// Builder: merakit paket wisata dari input wizard menjadi objek siap simpan (INSERT ke Postgres).
import { validateItinerary } from "./itinerary.js";
import { DEFAULT_PAX_TIERS, validateTiers, calculatePrice } from "./pricing.js";

function slugify(s) {
  return s.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
}

export function buildTourPackage(input) {
  const errors = [];
  const { title, destination, duration_days, itinerary, margin_pct = 15 } = input || {};
  const tiers = input?.pax_tiers ?? DEFAULT_PAX_TIERS;

  if (!title) errors.push("title wajib diisi");
  if (!destination) errors.push("destination wajib diisi");
  if (!Number.isInteger(duration_days) || duration_days < 1) errors.push("duration_days harus bilangan bulat >= 1");
  if (typeof margin_pct !== "number" || margin_pct < 0 || margin_pct > 100) errors.push("margin_pct harus 0-100");

  errors.push(...validateItinerary(itinerary, duration_days));
  errors.push(...validateTiers(tiers));

  if (errors.length) {
    const err = new Error("Input paket tidak valid");
    err.details = errors;
    throw err;
  }

  return {
    slug: slugify(`${title}-${duration_days}h`),
    title,
    destination,
    duration_days,
    margin_pct,
    itinerary,
    pax_tiers: tiers,
    status: "draft",
  };
}

// Membuat daftar harga untuk beberapa jumlah pax sekaligus (untuk tabel harga di UI).
export function priceList(pkg, paxList) {
  return paxList.map((pax) =>
    calculatePrice({ itinerary: pkg.itinerary, pax, marginPct: pkg.margin_pct, tiers: pkg.pax_tiers })
  );
}
