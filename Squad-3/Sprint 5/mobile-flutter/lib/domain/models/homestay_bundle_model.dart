import 'package:flutter/foundation.dart';

/// Tier penginapan lokal pada modul bundling Squad 3 (Issue #23).
enum AccommodationTier {
  standardHomestay('standard_homestay', 'Standard Homestay'),
  deluxeHomestay('deluxe_homestay', 'Deluxe Homestay'),
  glampingDome('glamping_dome', 'Glamping Dome'),
  ecoVilla('eco_villa', 'Eco Villa');

  final String key;
  final String label;
  const AccommodationTier(this.key, this.label);
}

/// Profil bobot SPK preferensi wisatawan (C1..C5).
enum SpkPreferenceProfile {
  seimbang(
    'Seimbang',
    'Keseimbangan tarif, kenyamanan, rating, jarak, dan stok kamar.',
    {'C1': 0.25, 'C2': 0.25, 'C3': 0.20, 'C4': 0.15, 'C5': 0.15},
  ),
  hemat('Hemat Budget', 'Prioritas utama tarif kamar paling terjangkau.', {
    'C1': 0.45,
    'C2': 0.15,
    'C3': 0.15,
    'C4': 0.15,
    'C5': 0.10,
  }),
  kenyamanan(
    'Kenyamanan & Glamping',
    'Prioritas kenyamanan kamar dan rating tinggi untuk upgrade.',
    {'C1': 0.10, 'C2': 0.35, 'C3': 0.25, 'C4': 0.15, 'C5': 0.15},
  );

  final String label;
  final String description;
  final Map<String, double> weights;
  const SpkPreferenceProfile(this.label, this.description, this.weights);
}

@immutable
class TourItineraryItem {
  final int day;
  final String time;
  final String activity;

  const TourItineraryItem({
    required this.day,
    required this.time,
    required this.activity,
  });
}

@immutable
class HomestayUpgradeOption {
  final String optionId;
  final String accommodationName;
  final String roomName;
  final AccommodationTier tier;
  final bool isDefault;
  final bool isActive;
  final int capacityPax;
  final int availableStock;
  final int basePricePerNight;
  final int upgradeSurchargePerNight;
  final double comfortScore;
  final double ratingAvg;
  final double distanceKm;
  final double availabilityScore;
  final List<String> facilities;

  const HomestayUpgradeOption({
    required this.optionId,
    required this.accommodationName,
    required this.roomName,
    required this.tier,
    required this.isDefault,
    this.isActive = true,
    required this.capacityPax,
    required this.availableStock,
    required this.basePricePerNight,
    required this.upgradeSurchargePerNight,
    required this.comfortScore,
    required this.ratingAvg,
    required this.distanceKm,
    required this.availabilityScore,
    required this.facilities,
  });

  HomestayUpgradeOption copyWith({
    bool? isActive,
    int? availableStock,
    int? basePricePerNight,
    int? upgradeSurchargePerNight,
    double? availabilityScore,
  }) {
    return HomestayUpgradeOption(
      optionId: optionId,
      accommodationName: accommodationName,
      roomName: roomName,
      tier: tier,
      isDefault: isDefault,
      isActive: isActive ?? this.isActive,
      capacityPax: capacityPax,
      availableStock: availableStock ?? this.availableStock,
      basePricePerNight: basePricePerNight ?? this.basePricePerNight,
      upgradeSurchargePerNight:
          upgradeSurchargePerNight ?? this.upgradeSurchargePerNight,
      comfortScore: comfortScore,
      ratingAvg: ratingAvg,
      distanceKm: distanceKm,
      availabilityScore: availabilityScore ?? this.availabilityScore,
      facilities: facilities,
    );
  }
}

@immutable
class TourPackageBundle {
  final String packageId;
  final String title;
  final String region;
  final String provinceGroup;
  final String tagline;
  final String imageAsset;
  final String cancellationPolicy;
  final bool defaultPrivateTrip;
  final int durationDays;
  final int minPax;
  final int maxPax;
  final int basePricePerPax;
  final List<String> highlights;
  final List<TourItineraryItem> itinerary;
  final List<HomestayUpgradeOption> options;

  const TourPackageBundle({
    required this.packageId,
    required this.title,
    required this.region,
    required this.provinceGroup,
    required this.tagline,
    required this.imageAsset,
    required this.cancellationPolicy,
    this.defaultPrivateTrip = false,
    required this.durationDays,
    required this.minPax,
    required this.maxPax,
    required this.basePricePerPax,
    required this.highlights,
    required this.itinerary,
    required this.options,
  });

  int get nights => durationDays > 1 ? durationDays - 1 : 1;

  TourPackageBundle copyWith({List<HomestayUpgradeOption>? options}) {
    return TourPackageBundle(
      packageId: packageId,
      title: title,
      region: region,
      provinceGroup: provinceGroup,
      tagline: tagline,
      imageAsset: imageAsset,
      cancellationPolicy: cancellationPolicy,
      defaultPrivateTrip: defaultPrivateTrip,
      durationDays: durationDays,
      minPax: minPax,
      maxPax: maxPax,
      basePricePerPax: basePricePerPax,
      highlights: highlights,
      itinerary: itinerary,
      options: options ?? this.options,
    );
  }
}

@immutable
class RankedHomestayOption {
  final HomestayUpgradeOption option;
  final double sawScore;
  final double topsisScore;
  final int sawRank;
  final int topsisRank;
  final String recommendationLabel;

  const RankedHomestayOption({
    required this.option,
    required this.sawScore,
    required this.topsisScore,
    required this.sawRank,
    required this.topsisRank,
    required this.recommendationLabel,
  });
}

@immutable
class BundlePriceSummary {
  final int pax;
  final bool isPrivateTrip;
  final int nights;
  final int roomsNeeded;
  final bool hasStock;
  final int unitPackagePrice;
  final int basePackageSubtotal;
  final double paxDiscountRate;
  final int paxDiscount;
  final int upgradeSubtotal;
  final int upgradeBundleDiscount;
  final int grandTotal;

  const BundlePriceSummary({
    required this.pax,
    required this.isPrivateTrip,
    required this.nights,
    required this.roomsNeeded,
    required this.hasStock,
    required this.unitPackagePrice,
    required this.basePackageSubtotal,
    required this.paxDiscountRate,
    required this.paxDiscount,
    required this.upgradeSubtotal,
    required this.upgradeBundleDiscount,
    required this.grandTotal,
  });

  int get perPaxEstimate => pax > 0 ? (grandTotal / pax).round() : grandTotal;
}

@immutable
class SavedBundleRecord {
  final String bookingCode;
  final String packageId;
  final String packageTitle;
  final String optionId;
  final String accommodationName;
  final String roomName;
  final String departureDate;
  final int pax;
  final int roomsNeeded;
  final int grandTotal;

  const SavedBundleRecord({
    required this.bookingCode,
    required this.packageId,
    required this.packageTitle,
    required this.optionId,
    required this.accommodationName,
    required this.roomName,
    required this.departureDate,
    required this.pax,
    required this.roomsNeeded,
    required this.grandTotal,
  });
}
