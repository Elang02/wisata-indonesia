import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { buildTourPackage, priceList } from "../src/builder.js";
import { validateItinerary } from "../src/itinerary.js";

const sample = () => JSON.parse(readFileSync(new URL("../data/contoh_itinerary_bali_3h2m.json", import.meta.url)));

test("contoh itinerary Bali valid & berstatus draft", () => {
  const pkg = buildTourPackage(sample());
  assert.equal(pkg.status, "draft");
  assert.equal(pkg.slug, "bali-escape-3-hari-2-malam-3h");
  assert.equal(pkg.itinerary.days.length, 3);
});

test("itinerary kosong ditolak", () => {
  assert.ok(validateItinerary({ days: [] }).length > 0);
  assert.ok(validateItinerary(null).length > 0);
});

test("jumlah hari tidak cocok dengan duration_days ditolak", () => {
  const s = sample();
  s.duration_days = 5;
  assert.throws(() => buildTourPackage(s), (e) => e.details.some((d) => d.includes("duration_days")));
});

test("jam tidak urut & format salah terdeteksi", () => {
  const s = sample();
  s.itinerary.days[0].activities[1].time = "08:00";
  s.itinerary.days[0].activities[2].time = "25:99";
  const errs = validateItinerary(s.itinerary, 3);
  assert.ok(errs.some((e) => e.includes("urut naik")));
  assert.ok(errs.some((e) => e.includes("HH:MM")));
});

test("cost_type tidak dikenal ditolak", () => {
  const s = sample();
  s.itinerary.days[0].activities[0].cost_type = "per_kepala";
  assert.throws(() => buildTourPackage(s), (e) => e.details.some((d) => d.includes("cost_type")));
});

test("priceList: total harga naik seiring pax", () => {
  const pkg = buildTourPackage(sample());
  const list = priceList(pkg, [2, 6, 12, 25]);
  for (let i = 1; i < list.length; i++) assert.ok(list[i].total_price > list[i - 1].total_price);
  assert.ok(list[3].price_per_pax < list[0].price_per_pax);
});
