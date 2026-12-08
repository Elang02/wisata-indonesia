(function (root, factory) {
  if (typeof module === "object" && module.exports) {
    module.exports = factory();
  } else {
    root.SpkEngine = factory();
  }
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";

  const CRITERIA = [
    { key: "C1", col: "base_price_per_night", label: "Tarif Kamar per Malam", type: "cost" },
    { key: "C2", col: "comfort_score", label: "Skor Kenyamanan", type: "benefit" },
    { key: "C3", col: "rating_avg", label: "Rating Wisatawan", type: "benefit" },
    { key: "C4", col: "distance_km", label: "Jarak ke Destinasi", type: "cost" },
    { key: "C5", col: "availability_score", label: "Ketersediaan Kamar", type: "benefit" },
  ];

  const PROFILES = {
    seimbang: {
      id: "seimbang",
      name: "Seimbang",
      description: "Keseimbangan tarif kamar, kenyamanan, rating, jarak, dan stok kamar.",
      weights: { C1: 0.25, C2: 0.25, C3: 0.20, C4: 0.15, C5: 0.15 },
    },
    hemat: {
      id: "hemat",
      name: "Hemat Budget",
      description: "Prioritas utama tarif kamar paling terjangkau.",
      weights: { C1: 0.45, C2: 0.15, C3: 0.15, C4: 0.15, C5: 0.10 },
    },
    kenyamanan: {
      id: "kenyamanan",
      name: "Kenyamanan & Glamping",
      description: "Prioritas kenyamanan kamar dan rating tinggi untuk upgrade pengalaman.",
      weights: { C1: 0.10, C2: 0.35, C3: 0.25, C4: 0.15, C5: 0.15 },
    },
  };

  function round4(val) {
    return Math.round(val * 10000) / 10000;
  }

  function normalizeWeights(rawWeights) {
    const keys = CRITERIA.map((c) => c.key);
    const cleaned = {};
    let sum = 0;
    for (const k of keys) {
      const n = Math.max(0, Number(rawWeights && rawWeights[k] !== undefined ? rawWeights[k] : 0));
      cleaned[k] = Number.isFinite(n) ? n : 0;
      sum += cleaned[k];
    }
    if (sum <= 0) {
      return { ...PROFILES.seimbang.weights };
    }
    const normalized = {};
    for (const k of keys) {
      normalized[k] = cleaned[k] / sum;
    }
    return normalized;
  }

  function assignRanks(items, scoreField) {
    const sorted = items.toSorted((a, b) => b[scoreField] - a[scoreField]);
    const rankMap = new Map();
    let currentRank = 1;
    for (let i = 0; i < sorted.length; i++) {
      if (i > 0 && sorted[i][scoreField] < sorted[i - 1][scoreField]) {
        currentRank = i + 1;
      }
      rankMap.set(sorted[i].option_id, currentRank);
    }
    return rankMap;
  }

  function recommendationLabel(rank, tier) {
    if (rank === 1) return "Rekomendasi Utama";
    if ((tier === "glamping_dome" || tier === "eco_villa") && rank <= 2) return "Upgrade Terfavorit";
    if (tier === "standard_homestay") return "Opsi Bawaan Hemat";
    return "Alternatif Layak";
  }

  function rankOptions(options, rawWeights) {
    const active = (options || []).filter((o) => o.is_active !== false);
    if (!active.length) return [];

    const weights = normalizeWeights(rawWeights || PROFILES.seimbang.weights);
    const n = active.length;

    // 1. SAW normalization
    const sawNorms = active.map(() => ({}));
    const sawScores = new Array(n).fill(0);

    // 2. TOPSIS vector normalization & weighted matrix
    const weightedMat = active.map(() => new Array(CRITERIA.length).fill(0));

    CRITERIA.forEach((c, colIdx) => {
      const vals = active.map((o) => Number(o[c.col]));
      const maxVal = Math.max(...vals);
      const minVal = Math.min(...vals);
      const vecDenom = Math.sqrt(vals.reduce((acc, v) => acc + v * v, 0));

      for (let i = 0; i < n; i++) {
        const v = vals[i];
        const sawR = c.type === "benefit" ? (maxVal > 0 ? v / maxVal : 0) : v > 0 ? minVal / v : 0;
        sawNorms[i][c.key] = round4(sawR);
        sawScores[i] += weights[c.key] * sawR;

        const vecR = vecDenom > 0 ? v / vecDenom : 0;
        weightedMat[i][colIdx] = vecR * weights[c.key];
      }
    });

    // TOPSIS ideal solutions A+ and A-
    const aPlus = CRITERIA.map((c, j) => {
      const colVals = weightedMat.map((row) => row[j]);
      return c.type === "benefit" ? Math.max(...colVals) : Math.min(...colVals);
    });
    const aMinus = CRITERIA.map((c, j) => {
      const colVals = weightedMat.map((row) => row[j]);
      return c.type === "benefit" ? Math.min(...colVals) : Math.max(...colVals);
    });

    const scored = active.map((opt, i) => {
      let sumPlus = 0;
      let sumMinus = 0;
      for (let j = 0; j < CRITERIA.length; j++) {
        sumPlus += Math.pow(weightedMat[i][j] - aPlus[j], 2);
        sumMinus += Math.pow(weightedMat[i][j] - aMinus[j], 2);
      }
      const dPlus = Math.sqrt(sumPlus);
      const dMinus = Math.sqrt(sumMinus);
      const topsis = dPlus + dMinus > 0 ? dMinus / (dPlus + dMinus) : 0;

      return {
        ...opt,
        saw_norm: sawNorms[i],
        saw_score: round4(sawScores[i]),
        topsis_d_plus: round4(dPlus),
        topsis_d_minus: round4(dMinus),
        topsis_score: round4(topsis),
      };
    });

    const sawRanks = assignRanks(scored, "saw_score");
    const topsisRanks = assignRanks(scored, "topsis_score");

    return scored
      .map((item) => {
        const sawRank = sawRanks.get(item.option_id) || 1;
        const topsisRank = topsisRanks.get(item.option_id) || 1;
        return {
          ...item,
          saw_rank: sawRank,
          topsis_rank: topsisRank,
          recommendation_label: recommendationLabel(sawRank, item.tier),
        };
      })
      .sort((a, b) => a.saw_rank - b.saw_rank || b.saw_score - a.saw_score);
  }

  function calculateBundlePricing(pkg, option, paxInput, tripType) {
    const pax = Math.max(pkg.min_pax || 1, Math.min(pkg.max_pax || 20, Number(paxInput) || 2));
    const nights = Math.max(1, (pkg.duration_days || 2) - 1);
    const roomsNeeded = Math.max(1, Math.ceil(pax / (option.capacity_pax || 2)));
    const availableStock = Number(option.available_stock || 0);
    const hasStock = availableStock >= roomsNeeded;

    const unitPackagePrice =
      tripType === "private_trip" ? Math.round(pkg.base_price * 1.15) : Number(pkg.base_price);
    const basePackageSubtotal = unitPackagePrice * pax;

    const paxDiscountRate = pax >= 10 ? 0.1 : pax >= 6 ? 0.05 : 0;
    const paxDiscount = Math.round(basePackageSubtotal * paxDiscountRate);

    const surchargePerNight = Number(option.upgrade_surcharge_per_night || 0);
    const upgradeSubtotal = surchargePerNight * roomsNeeded * nights;
    const upgradeBundleDiscount = !option.is_default && upgradeSubtotal > 0 ? Math.round(upgradeSubtotal * 0.05) : 0;

    const grandTotal = Math.max(0, basePackageSubtotal - paxDiscount + upgradeSubtotal - upgradeBundleDiscount);

    return {
      pax,
      trip_type: tripType || pkg.package_type,
      nights,
      rooms_needed: roomsNeeded,
      available_stock: availableStock,
      has_stock: hasStock,
      unit_package_price: unitPackagePrice,
      base_package_subtotal: basePackageSubtotal,
      pax_discount_rate: paxDiscountRate,
      pax_discount: paxDiscount,
      upgrade_surcharge_per_night: surchargePerNight,
      upgrade_subtotal: upgradeSubtotal,
      upgrade_bundle_discount: upgradeBundleDiscount,
      grand_total: grandTotal,
      per_pax_estimate: Math.round(grandTotal / pax),
    };
  }

  return {
    CRITERIA,
    PROFILES,
    normalizeWeights,
    rankOptions,
    calculateBundlePricing,
  };
});
