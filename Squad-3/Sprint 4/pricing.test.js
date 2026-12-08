import test from "node:test";
import assert from "node:assert/strict";
import { calculatePrice, findTier, validateTiers, DEFAULT_PAX_TIERS } from "../src/pricing.js";

const itin = {
  days: [
    { day: 1, title: "Hari 1", activities: [
      { time: "09:00", name: "Tiket", cost: 100000, cost_type: "per_pax" },
      { time: "10:00", name: "Mobil", cost: 600000, cost_type: "per_group", capacity: 6 },
    ] },
  ],
};

test("findTier memilih tier sesuai jumlah pax", () => {
  assert.equal(findTier(1).discount_pct, 0);
  assert.equal(findTier(2).discount_pct, 0);
  assert.equal(findTier(3).discount_pct, 5);
  assert.equal(findTier(10).discount_pct, 10);
  assert.equal(findTier(11).discount_pct, 15);
  assert.equal(findTier(40).discount_pct, 20);
  assert.equal(findTier(41), null);
});

test("harga per pax menurun saat pax naik antar tier", () => {
  const p2 = calculatePrice({ itinerary: itin, pax: 2 });
  const p4 = calculatePrice({ itinerary: itin, pax: 4 });
  const p8 = calculatePrice({ itinerary: itin, pax: 8 });
  assert.ok(p2.price_per_pax > p4.price_per_pax);
  assert.ok(p4.price_per_pax > p8.price_per_pax || p8.tier.discount_pct > p4.tier.discount_pct);
});

test("hitungan manual 2 pax (tanpa diskon, margin 15%)", () => {
  // modal per pax = 100.000 + 600.000/2 = 400.000 ; margin 15% = 460.000
  const r = calculatePrice({ itinerary: itin, pax: 2, marginPct: 15 });
  assert.equal(r.cost_per_pax_before_margin, 400000);
  assert.equal(r.price_per_pax, 460000);
  assert.equal(r.total_price, 920000);
});

test("kapasitas mobil: 7 pax butuh 2 unit", () => {
  // modal per pax = 100.000 + 1.200.000/7 = 271.428,57 -> margin 15% , diskon 10% (tier 6-10)
  const r = calculatePrice({ itinerary: itin, pax: 7, marginPct: 15 });
  assert.equal(r.tier.discount_pct, 10);
  assert.equal(r.cost_per_pax_before_margin, 271429);
  assert.equal(r.price_per_pax, 281000);
});

test("pax tidak valid ditolak", () => {
  assert.throws(() => calculatePrice({ itinerary: itin, pax: 0 }), /pax harus/);
  assert.throws(() => calculatePrice({ itinerary: itin, pax: 2.5 }), /pax harus/);
  assert.throws(() => calculatePrice({ itinerary: itin, pax: 41 }), /di luar batas/);
});

test("validateTiers mendeteksi tumpang tindih & celah", () => {
  assert.deepEqual(validateTiers(DEFAULT_PAX_TIERS), []);
  assert.ok(validateTiers([{ min_pax: 1, max_pax: 5, discount_pct: 0 }, { min_pax: 4, max_pax: 9, discount_pct: 5 }]).length > 0);
  assert.ok(validateTiers([{ min_pax: 1, max_pax: 2, discount_pct: 0 }, { min_pax: 5, max_pax: 9, discount_pct: 5 }]).length > 0);
  assert.ok(validateTiers([{ min_pax: 2, max_pax: 5, discount_pct: 0 }]).length > 0);
});
