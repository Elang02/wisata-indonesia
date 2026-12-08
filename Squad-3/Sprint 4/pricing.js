// Dynamic Pax Tiering: harga per orang turun saat jumlah peserta (pax) naik.

export const DEFAULT_PAX_TIERS = [
  { min_pax: 1, max_pax: 2, discount_pct: 0 },
  { min_pax: 3, max_pax: 5, discount_pct: 5 },
  { min_pax: 6, max_pax: 10, discount_pct: 10 },
  { min_pax: 11, max_pax: 20, discount_pct: 15 },
  { min_pax: 21, max_pax: 40, discount_pct: 20 },
];

export const ROUND_TO = 1000; // pembulatan harga per pax ke atas (Rupiah)

export function validateTiers(tiers) {
  const errors = [];
  if (!Array.isArray(tiers) || tiers.length === 0) return ["pax tier tidak boleh kosong"];

  const sorted = [...tiers].sort((a, b) => a.min_pax - b.min_pax);
  sorted.forEach((t, i) => {
    if (!Number.isInteger(t.min_pax) || !Number.isInteger(t.max_pax) || t.min_pax < 1 || t.max_pax < t.min_pax) {
      errors.push(`tier ke-${i + 1}: rentang pax tidak valid (${t.min_pax}-${t.max_pax})`);
    }
    if (typeof t.discount_pct !== "number" || t.discount_pct < 0 || t.discount_pct >= 100) {
      errors.push(`tier ke-${i + 1}: discount_pct harus 0 s/d <100`);
    }
    if (i > 0) {
      const prev = sorted[i - 1];
      if (t.min_pax <= prev.max_pax) errors.push(`tier ke-${i + 1}: rentang tumpang tindih dengan tier sebelumnya`);
      if (t.min_pax !== prev.max_pax + 1) errors.push(`tier ke-${i + 1}: ada celah pax setelah ${prev.max_pax}`);
    }
  });
  if (sorted[0].min_pax !== 1) errors.push("tier pertama harus mulai dari 1 pax");
  return errors;
}

export function findTier(pax, tiers = DEFAULT_PAX_TIERS) {
  return tiers.find((t) => pax >= t.min_pax && pax <= t.max_pax) || null;
}

// Menjumlahkan biaya itinerary untuk `pax` orang.
// - per_pax   : biaya per orang
// - per_group : biaya per unit (mis. 1 mobil). Jika ada `capacity`, unit bertambah
//               sesuai ceil(pax / capacity), contoh mobil maks 6 orang -> 7 orang butuh 2 mobil.
export function sumItineraryCost(itinerary, pax) {
  let perPax = 0;
  let groupTotal = 0;
  for (const day of itinerary.days) {
    for (const a of day.activities) {
      if (a.cost_type === "per_pax") perPax += a.cost;
      else {
        const units = a.capacity ? Math.ceil(pax / a.capacity) : 1;
        groupTotal += a.cost * units;
      }
    }
  }
  return { perPax, groupTotal };
}

export function calculatePrice({ itinerary, pax, marginPct = 15, tiers = DEFAULT_PAX_TIERS }) {
  if (!Number.isInteger(pax) || pax < 1) throw new Error("pax harus bilangan bulat >= 1");

  const tierErrors = validateTiers(tiers);
  if (tierErrors.length) throw new Error("pax tier tidak valid: " + tierErrors.join("; "));

  const tier = findTier(pax, tiers);
  if (!tier) {
    const max = Math.max(...tiers.map((t) => t.max_pax));
    throw new Error(`pax ${pax} di luar batas paket (maksimal ${max} orang)`);
  }

  const { perPax, groupTotal } = sumItineraryCost(itinerary, pax);
  const costPerPax = perPax + groupTotal / pax;                 // biaya modal per orang
  const withMargin = costPerPax * (1 + marginPct / 100);      // + margin
  const afterDiscount = withMargin * (1 - tier.discount_pct / 100);
  const pricePerPax = Math.ceil(afterDiscount / ROUND_TO) * ROUND_TO;

  return {
    pax,
    tier: { min_pax: tier.min_pax, max_pax: tier.max_pax, discount_pct: tier.discount_pct },
    cost_per_pax_before_margin: Math.round(costPerPax),
    margin_pct: marginPct,
    price_per_pax: pricePerPax,
    total_price: pricePerPax * pax,
  };
}
