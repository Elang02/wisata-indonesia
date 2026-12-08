// Membuat data/hasil_simulasi_harga.csv untuk pax 1..40
import { readFileSync, writeFileSync } from "node:fs";
import { buildTourPackage, priceList } from "./builder.js";

const input = JSON.parse(readFileSync(new URL("../data/contoh_itinerary_bali_3h2m.json", import.meta.url)));
const pkg = buildTourPackage(input);
const rows = priceList(pkg, Array.from({ length: 40 }, (_, i) => i + 1));

const header = "pax,tier,diskon_pct,biaya_modal_per_pax,harga_per_pax,total_harga";
const lines = rows.map((r) => [r.pax, `${r.tier.min_pax}-${r.tier.max_pax}`, r.tier.discount_pct, r.cost_per_pax_before_margin, r.price_per_pax, r.total_price].join(","));
writeFileSync(new URL("../data/hasil_simulasi_harga.csv", import.meta.url), [header, ...lines].join("\n") + "\n");
console.log(`Tersimpan ${rows.length} baris ke data/hasil_simulasi_harga.csv`);
