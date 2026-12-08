import 'dart:math' as math;

import '../models/homestay_bundle_model.dart';

/// Use case SPK SAW + TOPSIS, korelasi Spearman, dan kalkulasi bundling.
/// Rumus identik dengan `spk/hitung_spk_bundling.py` dan `web-app/spk-engine.js`.
class SpkSawUseCase {
  const SpkSawUseCase();

  static const List<Map<String, String>> criteriaMeta = [
    {'key': 'C1', 'label': 'Tarif Kamar / Malam', 'type': 'cost'},
    {'key': 'C2', 'label': 'Skor Kenyamanan', 'type': 'benefit'},
    {'key': 'C3', 'label': 'Rating Wisatawan', 'type': 'benefit'},
    {'key': 'C4', 'label': 'Jarak ke Destinasi', 'type': 'cost'},
    {'key': 'C5', 'label': 'Ketersediaan Kamar', 'type': 'benefit'},
  ];

  double _round4(double v) => (v * 10000).roundToDouble() / 10000;

  Map<String, double> normalizeWeights(Map<String, double> rawWeights) {
    final keys = ['C1', 'C2', 'C3', 'C4', 'C5'];
    var sum = 0.0;
    final cleaned = <String, double>{};
    for (final k in keys) {
      final v = math.max(0.0, rawWeights[k] ?? 0.0);
      cleaned[k] = v;
      sum += v;
    }
    if (sum <= 0) {
      return Map<String, double>.from(SpkPreferenceProfile.seimbang.weights);
    }
    return cleaned.map((k, v) => MapEntry(k, v / sum));
  }

  List<RankedHomestayOption> rankOptions(
    List<HomestayUpgradeOption> options,
    Map<String, double> rawWeights,
  ) {
    final active = options.where((o) => o.isActive).toList();
    if (active.isEmpty) return [];

    final w = normalizeWeights(rawWeights);
    final prices = active.map((o) => o.basePricePerNight.toDouble()).toList();
    final comforts = active.map((o) => o.comfortScore).toList();
    final ratings = active.map((o) => o.ratingAvg).toList();
    final distances = active.map((o) => o.distanceKm).toList();
    final stocks = active.map((o) => o.availabilityScore).toList();

    final minPrice = prices.reduce(math.min);
    final maxComfort = comforts.reduce(math.max);
    final maxRating = ratings.reduce(math.max);
    final minDist = distances.reduce(math.min);
    final maxStock = stocks.reduce(math.max);

    final denomPrice = math.sqrt(prices.fold<double>(0, (s, v) => s + v * v));
    final denomComfort = math.sqrt(
      comforts.fold<double>(0, (s, v) => s + v * v),
    );
    final denomRating = math.sqrt(ratings.fold<double>(0, (s, v) => s + v * v));
    final denomDist = math.sqrt(distances.fold<double>(0, (s, v) => s + v * v));
    final denomStock = math.sqrt(stocks.fold<double>(0, (s, v) => s + v * v));

    final weightedRows = <List<double>>[];
    final sawScores = <double>[];

    for (var i = 0; i < active.length; i++) {
      final saw =
          (w['C1']! * (prices[i] > 0 ? minPrice / prices[i] : 0)) +
          (w['C2']! * (maxComfort > 0 ? comforts[i] / maxComfort : 0)) +
          (w['C3']! * (maxRating > 0 ? ratings[i] / maxRating : 0)) +
          (w['C4']! * (distances[i] > 0 ? minDist / distances[i] : 0)) +
          (w['C5']! * (maxStock > 0 ? stocks[i] / maxStock : 0));
      sawScores.add(_round4(saw));

      weightedRows.add([
        denomPrice > 0 ? (prices[i] / denomPrice) * w['C1']! : 0,
        denomComfort > 0 ? (comforts[i] / denomComfort) * w['C2']! : 0,
        denomRating > 0 ? (ratings[i] / denomRating) * w['C3']! : 0,
        denomDist > 0 ? (distances[i] / denomDist) * w['C4']! : 0,
        denomStock > 0 ? (stocks[i] / denomStock) * w['C5']! : 0,
      ]);
    }

    final aPlus = [
      weightedRows.map((r) => r[0]).reduce(math.min),
      weightedRows.map((r) => r[1]).reduce(math.max),
      weightedRows.map((r) => r[2]).reduce(math.max),
      weightedRows.map((r) => r[3]).reduce(math.min),
      weightedRows.map((r) => r[4]).reduce(math.max),
    ];
    final aMinus = [
      weightedRows.map((r) => r[0]).reduce(math.max),
      weightedRows.map((r) => r[1]).reduce(math.min),
      weightedRows.map((r) => r[2]).reduce(math.min),
      weightedRows.map((r) => r[3]).reduce(math.max),
      weightedRows.map((r) => r[4]).reduce(math.min),
    ];

    final topsisScores = <double>[];
    for (var i = 0; i < active.length; i++) {
      var sp = 0.0;
      var sm = 0.0;
      for (var j = 0; j < 5; j++) {
        sp += math.pow(weightedRows[i][j] - aPlus[j], 2).toDouble();
        sm += math.pow(weightedRows[i][j] - aMinus[j], 2).toDouble();
      }
      final dp = math.sqrt(sp);
      final dm = math.sqrt(sm);
      topsisScores.add(dp + dm > 0 ? _round4(dm / (dp + dm)) : 0);
    }

    final sawOrder = List.generate(active.length, (i) => i)
      ..sort((a, b) => sawScores[b].compareTo(sawScores[a]));
    final topsisOrder = List.generate(active.length, (i) => i)
      ..sort((a, b) => topsisScores[b].compareTo(topsisScores[a]));

    final sawRankMap = _assignRanks(sawOrder, sawScores);
    final topsisRankMap = _assignRanks(topsisOrder, topsisScores);

    return sawOrder.map((idx) {
      final opt = active[idx];
      final sRank = sawRankMap[idx]!;
      final label = sRank == 1
          ? 'Rekomendasi Utama'
          : ((opt.tier == AccommodationTier.glampingDome ||
                    opt.tier == AccommodationTier.ecoVilla) &&
                sRank <= 2)
          ? 'Upgrade Terfavorit'
          : opt.tier == AccommodationTier.standardHomestay
          ? 'Opsi Bawaan Hemat'
          : 'Alternatif Layak';

      return RankedHomestayOption(
        option: opt,
        sawScore: sawScores[idx],
        topsisScore: topsisScores[idx],
        sawRank: sRank,
        topsisRank: topsisRankMap[idx]!,
        recommendationLabel: label,
      );
    }).toList();
  }

  /// Menghitung kontribusi tertimbang C1..C5 per opsi untuk visualisasi bar SPK.
  Map<String, List<double>> computeCriteriaContributions(
    List<HomestayUpgradeOption> options,
    Map<String, double> rawWeights,
  ) {
    final active = options.where((o) => o.isActive).toList();
    if (active.isEmpty) return {};

    final w = normalizeWeights(rawWeights);
    final prices = active.map((o) => o.basePricePerNight.toDouble()).toList();
    final comforts = active.map((o) => o.comfortScore).toList();
    final ratings = active.map((o) => o.ratingAvg).toList();
    final distances = active.map((o) => o.distanceKm).toList();
    final stocks = active.map((o) => o.availabilityScore).toList();

    final minPrice = prices.reduce(math.min);
    final maxComfort = comforts.reduce(math.max);
    final maxRating = ratings.reduce(math.max);
    final minDist = distances.reduce(math.min);
    final maxStock = stocks.reduce(math.max);

    final map = <String, List<double>>{};
    for (var i = 0; i < active.length; i++) {
      map[active[i].optionId] = [
        w['C1']! * (prices[i] > 0 ? minPrice / prices[i] : 0),
        w['C2']! * (maxComfort > 0 ? comforts[i] / maxComfort : 0),
        w['C3']! * (maxRating > 0 ? ratings[i] / maxRating : 0),
        w['C4']! * (distances[i] > 0 ? minDist / distances[i] : 0),
        w['C5']! * (maxStock > 0 ? stocks[i] / maxStock : 0),
      ];
    }
    return map;
  }

  Map<int, int> _assignRanks(List<int> order, List<double> scores) {
    final ranks = <int, int>{};
    var currentRank = 1;
    for (var i = 0; i < order.length; i++) {
      if (i > 0 && scores[order[i]] < scores[order[i - 1]]) {
        currentRank = i + 1;
      }
      ranks[order[i]] = currentRank;
    }
    return ranks;
  }

  double computeSpearman(List<RankedHomestayOption> ranked) {
    final n = ranked.length;
    if (n < 2) return 1.0;
    final d2 = ranked.fold<double>(
      0,
      (sum, item) => sum + math.pow(item.sawRank - item.topsisRank, 2),
    );
    return _round4(1.0 - (6.0 * d2) / (n * (n * n - 1)));
  }

  BundlePriceSummary calculateBundle({
    required TourPackageBundle pkg,
    required HomestayUpgradeOption option,
    required int pax,
    bool isPrivateTrip = false,
  }) {
    final safePax = pax.clamp(pkg.minPax, pkg.maxPax);
    final nights = pkg.nights;
    final roomsNeeded = math.max(1, (safePax / option.capacityPax).ceil());
    final hasStock = option.availableStock >= roomsNeeded;

    final unitPrice = isPrivateTrip
        ? (pkg.basePricePerPax * 1.15).round()
        : pkg.basePricePerPax;
    final baseSubtotal = unitPrice * safePax;

    final paxRate = safePax >= 10
        ? 0.10
        : safePax >= 6
        ? 0.05
        : 0.0;
    final paxDiscount = (baseSubtotal * paxRate).round();

    final upgradeSubtotal =
        option.upgradeSurchargePerNight * roomsNeeded * nights;
    final upgradeBundleDiscount = (!option.isDefault && upgradeSubtotal > 0)
        ? (upgradeSubtotal * 0.05).round()
        : 0;

    final total = math.max(
      0,
      baseSubtotal - paxDiscount + upgradeSubtotal - upgradeBundleDiscount,
    );

    return BundlePriceSummary(
      pax: safePax,
      isPrivateTrip: isPrivateTrip,
      nights: nights,
      roomsNeeded: roomsNeeded,
      hasStock: hasStock,
      unitPackagePrice: unitPrice,
      basePackageSubtotal: baseSubtotal,
      paxDiscountRate: paxRate,
      paxDiscount: paxDiscount,
      upgradeSubtotal: upgradeSubtotal,
      upgradeBundleDiscount: upgradeBundleDiscount,
      grandTotal: total,
    );
  }
}
