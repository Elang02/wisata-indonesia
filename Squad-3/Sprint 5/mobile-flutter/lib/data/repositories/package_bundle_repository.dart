import '../../domain/models/homestay_bundle_model.dart';

/// Repository sumber tunggal data paket wisata, opsi homestay, dan riwayat bundling.
class PackageBundleRepository {
  PackageBundleRepository() : _packages = _buildSeedPackages();

  List<TourPackageBundle> _packages;
  final List<SavedBundleRecord> _savedBundles = [];

  static String imageForTier(AccommodationTier tier) {
    return switch (tier) {
      AccommodationTier.standardHomestay =>
        'assets/img/photo-f59466255-960.jpg',
      AccommodationTier.deluxeHomestay => 'assets/img/photo-f99550429-960.jpg',
      AccommodationTier.glampingDome => 'assets/img/photo-f61916291-960.jpg',
      AccommodationTier.ecoVilla => 'assets/img/photo-f198122810-960.jpg',
    };
  }

  List<TourPackageBundle> getPackages() => List.unmodifiable(_packages);

  List<SavedBundleRecord> getSavedBundles() => List.unmodifiable(_savedBundles);

  void saveBundle(SavedBundleRecord record) {
    _savedBundles.removeWhere((b) => b.bookingCode == record.bookingCode);
    _savedBundles.insert(0, record);
  }

  void deleteBundle(String bookingCode) {
    _savedBundles.removeWhere((b) => b.bookingCode == bookingCode);
  }

  void updateOption({
    required String packageId,
    required String optionId,
    bool? isActive,
    int? surchargePerNight,
    int? availableStock,
  }) {
    _packages = _packages.map((pkg) {
      if (pkg.packageId != packageId) return pkg;
      final nextOpts = pkg.options.map((opt) {
        if (opt.optionId != optionId) return opt;
        var nextBase = opt.basePricePerNight;
        final nextSurcharge = surchargePerNight ?? opt.upgradeSurchargePerNight;
        if (surchargePerNight != null) {
          final diff = surchargePerNight - opt.upgradeSurchargePerNight;
          nextBase = (opt.basePricePerNight + diff).clamp(100000, 10000000);
        }
        final nextStock = availableStock ?? opt.availableStock;
        final nextAvailScore = availableStock != null
            ? (availableStock + 2.0).clamp(2.0, 10.0)
            : opt.availabilityScore;

        return opt.copyWith(
          isActive: isActive,
          upgradeSurchargePerNight: nextSurcharge,
          basePricePerNight: nextBase,
          availableStock: nextStock,
          availabilityScore: nextAvailScore,
        );
      }).toList();
      return pkg.copyWith(options: nextOpts);
    }).toList();
  }

  void addOption({
    required String packageId,
    required String accommodationName,
    required String roomName,
    required AccommodationTier tier,
    required int surchargePerNight,
    required int capacityPax,
    required int availableStock,
    required double comfortScore,
    required double ratingAvg,
    required double distanceKm,
    required List<String> facilities,
  }) {
    _packages = _packages.map((pkg) {
      if (pkg.packageId != packageId) return pkg;
      final defaultOpt = pkg.options.firstWhere(
        (o) => o.isDefault,
        orElse: () => pkg.options.first,
      );
      final newOpt = HomestayUpgradeOption(
        optionId: 'opt-mob-${DateTime.now().microsecondsSinceEpoch}',
        accommodationName: accommodationName,
        roomName: roomName,
        tier: tier,
        isDefault: false,
        isActive: true,
        capacityPax: capacityPax,
        availableStock: availableStock,
        basePricePerNight: defaultOpt.basePricePerNight + surchargePerNight,
        upgradeSurchargePerNight: surchargePerNight,
        comfortScore: comfortScore,
        ratingAvg: ratingAvg,
        distanceKm: distanceKm,
        availabilityScore: (availableStock + 2.0).clamp(2.0, 10.0),
        facilities: facilities,
      );
      return pkg.copyWith(options: [...pkg.options, newOpt]);
    }).toList();
  }

  void resetAll() {
    _packages = _buildSeedPackages();
  }

  static List<TourPackageBundle> _buildSeedPackages() {
    return [
      const TourPackageBundle(
        packageId: '77777777-7777-4777-8777-777777777777',
        title: 'Ijen Midnight Trip 2D1N',
        region: 'Banyuwangi, Jawa Timur',
        provinceGroup: 'Jawa Timur',
        tagline: 'Pendakian dini hari menuju fenomena blue fire Kawah Ijen dengan jeep dan pemandu lokal.',
        imageAsset: 'assets/img/photo-f42026461-960.jpg',
        cancellationPolicy: 'Pembatalan H-3 potong 50%',
        durationDays: 2,
        minPax: 2,
        maxPax: 12,
        basePricePerPax: 850000,
        highlights: [
          'Jeep 4x4 antar-jemput menuju Pos Paltuding',
          'Tiket masuk Taman Wisata Alam Kawah Ijen',
          '1 malam penginapan lokal di Kecamatan Licin',
        ],
        itinerary: [
          TourItineraryItem(
            day: 1,
            time: '19:00',
            activity: 'Check-in penginapan di Licin & makan malam',
          ),
          TourItineraryItem(
            day: 1,
            time: '23:00',
            activity: 'Penjemputan jeep menuju Pos Paltuding',
          ),
          TourItineraryItem(
            day: 2,
            time: '02:00',
            activity: 'Trekking kawah, blue fire & matahari terbit',
          ),
          TourItineraryItem(
            day: 2,
            time: '09:30',
            activity: 'Sarapan di homestay dan pengantaran kembali',
          ),
        ],
        options: [
          HomestayUpgradeOption(
            optionId: 'opt-ijen-1',
            accommodationName: 'Homestay Ijen View',
            roomName: 'Kamar Double',
            tier: AccommodationTier.standardHomestay,
            isDefault: true,
            capacityPax: 2,
            availableStock: 5,
            basePricePerNight: 350000,
            upgradeSurchargePerNight: 0,
            comfortScore: 6.5,
            ratingAvg: 4.3,
            distanceKm: 1.8,
            availabilityScore: 7.0,
            facilities: ['WiFi', 'Sarapan Lokal', 'Air Hangat'],
          ),
          HomestayUpgradeOption(
            optionId: 'opt-ijen-2',
            accommodationName: 'Banyuanyar Heritage Homestay',
            roomName: 'Kamar Keluarga',
            tier: AccommodationTier.deluxeHomestay,
            isDefault: false,
            capacityPax: 3,
            availableStock: 6,
            basePricePerNight: 520000,
            upgradeSurchargePerNight: 170000,
            comfortScore: 7.8,
            ratingAvg: 4.6,
            distanceKm: 1.4,
            availabilityScore: 8.0,
            facilities: [
              'WiFi',
              'Sarapan Lokal',
              'Air Hangat',
              'Teras Kopi',
              'Parkir Luas',
            ],
          ),
          HomestayUpgradeOption(
            optionId: 'opt-ijen-3',
            accommodationName: 'Ijen Crater Glamping Camp',
            roomName: 'Dome Tenda Panorama',
            tier: AccommodationTier.glampingDome,
            isDefault: false,
            capacityPax: 2,
            availableStock: 4,
            basePricePerNight: 780000,
            upgradeSurchargePerNight: 430000,
            comfortScore: 9.1,
            ratingAvg: 4.8,
            distanceKm: 0.9,
            availabilityScore: 6.5,
            facilities: [
              'WiFi',
              'Sarapan Hangat',
              'Dek Api Unggun',
              'Selimut Termal',
            ],
          ),
          HomestayUpgradeOption(
            optionId: 'opt-ijen-4',
            accommodationName: 'Licin Bamboo Eco Villa',
            roomName: 'Villa Privat Kayu',
            tier: AccommodationTier.ecoVilla,
            isDefault: false,
            capacityPax: 4,
            availableStock: 2,
            basePricePerNight: 1050000,
            upgradeSurchargePerNight: 700000,
            comfortScore: 9.4,
            ratingAvg: 4.9,
            distanceKm: 2.6,
            availabilityScore: 4.5,
            facilities: [
              'WiFi',
              'Sarapan Privat',
              'Bathtub Air Hangat',
              'Dapur Mini',
            ],
          ),
        ],
      ),
      const TourPackageBundle(
        packageId: '77777777-7777-4777-8777-777777777702',
        title: 'Ubud Cultural & Rice Terrace 3D2N',
        region: 'Gianyar, Bali',
        provinceGroup: 'Bali',
        tagline: 'Menginap di tepi subak Tegallalang dengan kelas budaya desa, bersepeda pagi, dan kuliner Bali.',
        imageAsset: 'assets/img/photo-f147560727-960.jpg',
        cancellationPolicy:
            'Pembatalan H-5 pengembalian penuh 100%, H-2 potong 50%',
        defaultPrivateTrip: true,
        durationDays: 3,
        minPax: 2,
        maxPax: 10,
        basePricePerPax: 1450000,
        highlights: [
          'Tur jalan kaki terasering subak Tegallalang',
          'Lokakarya membatik & makan siang masakan desa',
          '2 malam menginap di homestay atau glamping lokal Ubud',
        ],
        itinerary: [
          TourItineraryItem(
            day: 1,
            time: '10:00',
            activity: 'Penyambutan di Ubud & jelajah terasering Tegallalang',
          ),
          TourItineraryItem(
            day: 2,
            time: '08:00',
            activity: 'Kelas membatik, kuliner desa & bersepeda subak',
          ),
          TourItineraryItem(
            day: 3,
            time: '09:00',
            activity: 'Kunjungan Pasar Seni Ubud & pengantaran pulang',
          ),
        ],
        options: [
          HomestayUpgradeOption(
            optionId: 'opt-ubud-1',
            accommodationName: 'Pondok Dewi Tegallalang',
            roomName: 'Kamar Taman',
            tier: AccommodationTier.standardHomestay,
            isDefault: true,
            capacityPax: 2,
            availableStock: 7,
            basePricePerNight: 400000,
            upgradeSurchargePerNight: 0,
            comfortScore: 6.8,
            ratingAvg: 4.4,
            distanceKm: 1.5,
            availabilityScore: 8.5,
            facilities: ['WiFi', 'Sarapan Bali', 'Kipas & AC', 'Teras Taman'],
          ),
          HomestayUpgradeOption(
            optionId: 'opt-ubud-2',
            accommodationName: 'Sawah Asri Homestay',
            roomName: 'Suite Balkon',
            tier: AccommodationTier.deluxeHomestay,
            isDefault: false,
            capacityPax: 2,
            availableStock: 5,
            basePricePerNight: 600000,
            upgradeSurchargePerNight: 200000,
            comfortScore: 8.0,
            ratingAvg: 4.7,
            distanceKm: 1.1,
            availabilityScore: 7.5,
            facilities: ['WiFi', 'Sarapan Organik', 'AC', 'Balkon Sawah'],
          ),
          HomestayUpgradeOption(
            optionId: 'opt-ubud-3',
            accommodationName: 'Ayung Riverside Glamping',
            roomName: 'Tent Deck Sungai',
            tier: AccommodationTier.glampingDome,
            isDefault: false,
            capacityPax: 2,
            availableStock: 3,
            basePricePerNight: 920000,
            upgradeSurchargePerNight: 520000,
            comfortScore: 9.2,
            ratingAvg: 4.85,
            distanceKm: 0.7,
            availabilityScore: 6.0,
            facilities: [
              'WiFi',
              'Sarapan Terapung',
              'AC',
              'Dek Sungai',
              'Yoga Pagi',
            ],
          ),
          HomestayUpgradeOption(
            optionId: 'opt-ubud-4',
            accommodationName: 'Tegallalang Canopy Eco Villa',
            roomName: 'Villa Kolam Pribadi',
            tier: AccommodationTier.ecoVilla,
            isDefault: false,
            capacityPax: 4,
            availableStock: 2,
            basePricePerNight: 1280000,
            upgradeSurchargePerNight: 880000,
            comfortScore: 9.6,
            ratingAvg: 4.95,
            distanceKm: 1.9,
            availabilityScore: 4.0,
            facilities: [
              'WiFi',
              'Private Pool',
              'Sarapan Privat',
              'Bathtub Batu',
            ],
          ),
        ],
      ),
      const TourPackageBundle(
        packageId: '77777777-7777-4777-8777-777777777703',
        title: 'Dieng Highland Sunrise 2D1N',
        region: 'Wonosobo, Jawa Tengah',
        provinceGroup: 'Jawa Tengah',
        tagline: 'Menikmati golden sunrise Bukit Sikunir, Telaga Warna, dan kehangatan homestay dataran tinggi.',
        imageAsset: 'assets/img/photo-f170793931-960.jpg',
        cancellationPolicy: 'Pembatalan H-3 potong 50%',
        durationDays: 2,
        minPax: 2,
        maxPax: 15,
        basePricePerPax: 720000,
        highlights: [
          'Tiket Kompleks Candi Arjuna, Kawah Sikidang & Telaga Warna',
          'Pendakian pagi Golden Sunrise Bukit Sikunir',
          '1 malam akomodasi hangat dengan pilihan kabin glamping',
        ],
        itinerary: [
          TourItineraryItem(
            day: 1,
            time: '13:00',
            activity: 'Eksplorasi Telaga Warna & Candi Arjuna',
          ),
          TourItineraryItem(
            day: 1,
            time: '18:30',
            activity: 'Check-in penginapan di Dieng Kulon',
          ),
          TourItineraryItem(
            day: 2,
            time: '04:30',
            activity: 'Sunrise Bukit Sikunir & Kawah Sikidang',
          ),
          TourItineraryItem(
            day: 2,
            time: '11:00',
            activity: 'Belanja oleh-oleh carica & pulang',
          ),
        ],
        options: [
          HomestayUpgradeOption(
            optionId: 'opt-dieng-1',
            accommodationName: 'Homestay Sikunir Warga',
            roomName: 'Kamar Standar Hangat',
            tier: AccommodationTier.standardHomestay,
            isDefault: true,
            capacityPax: 2,
            availableStock: 8,
            basePricePerNight: 280000,
            upgradeSurchargePerNight: 0,
            comfortScore: 6.2,
            ratingAvg: 4.2,
            distanceKm: 1.2,
            availabilityScore: 9.0,
            facilities: [
              'WiFi',
              'Air Hangat',
              'Teh Purwaceng',
              'Selimut Tebal',
            ],
          ),
          HomestayUpgradeOption(
            optionId: 'opt-dieng-2',
            accommodationName: 'Arjuna Heritage Homestay',
            roomName: 'Kamar Pemanas Air',
            tier: AccommodationTier.deluxeHomestay,
            isDefault: false,
            capacityPax: 2,
            availableStock: 6,
            basePricePerNight: 440000,
            upgradeSurchargePerNight: 160000,
            comfortScore: 7.9,
            ratingAvg: 4.6,
            distanceKm: 0.9,
            availabilityScore: 8.0,
            facilities: [
              'WiFi',
              'Sarapan Hangat',
              'Water Heater',
              'Pemanas Ruangan',
            ],
          ),
          HomestayUpgradeOption(
            optionId: 'opt-dieng-3',
            accommodationName: 'Dieng Cloud Glamping',
            roomName: 'Cabin Kaca Kabut',
            tier: AccommodationTier.glampingDome,
            isDefault: false,
            capacityPax: 2,
            availableStock: 4,
            basePricePerNight: 690000,
            upgradeSurchargePerNight: 410000,
            comfortScore: 9.0,
            ratingAvg: 4.8,
            distanceKm: 0.6,
            availabilityScore: 6.5,
            facilities: [
              'WiFi',
              'Sarapan & Kopi Dieng',
              'Kabin Termal',
              'Dek Sunrise',
            ],
          ),
          HomestayUpgradeOption(
            optionId: 'opt-dieng-4',
            accommodationName: 'Telaga Warna Pine Villa',
            roomName: 'Villa Keluarga',
            tier: AccommodationTier.ecoVilla,
            isDefault: false,
            capacityPax: 4,
            availableStock: 3,
            basePricePerNight: 940000,
            upgradeSurchargePerNight: 660000,
            comfortScore: 9.3,
            ratingAvg: 4.85,
            distanceKm: 1.6,
            availabilityScore: 5.0,
            facilities: [
              'WiFi',
              'Sarapan Keluarga',
              'Perapian',
              'Dapur Lengkap',
            ],
          ),
        ],
      ),
    ];
  }
}
