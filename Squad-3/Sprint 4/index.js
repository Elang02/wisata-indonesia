// Demo: node src/index.js
import { readFileSync } from "node:fs";
import { buildTourPackage } from "./builder.js";
import { calculatePrice } from "./pricing.js";

const input = JSON.parse(readFileSync(new URL("../data/contoh_itinerary_bali_3h2m.json", import.meta.url)));
const pkg = buildTourPackage(input);
console.log("Paket dibuat:", pkg.slug, `(status: ${pkg.status})`);

for (const pax of [2, 4, 8, 15, 25]) {
  const r = calculatePrice({ itinerary: pkg.itinerary, pax, marginPct: pkg.margin_pct, tiers: pkg.pax_tiers });
  console.log(`pax ${String(pax).padStart(2)} | tier ${r.tier.min_pax}-${r.tier.max_pax} (-${r.tier.discount_pct}%) | per pax Rp${r.price_per_pax.toLocaleString("id-ID")} | total Rp${r.total_price.toLocaleString("id-ID")}`);
}
