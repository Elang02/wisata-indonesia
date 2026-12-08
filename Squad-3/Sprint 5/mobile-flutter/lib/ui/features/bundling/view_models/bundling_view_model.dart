import 'package:material_ui/material_ui.dart';
import 'package:nusantarago_bundling/data/repositories/package_bundle_repository.dart';
import 'package:nusantarago_bundling/domain/models/homestay_bundle_model.dart';
import 'package:nusantarago_bundling/domain/use_cases/spk_saw_use_case.dart';

enum StaySortOrder { defaultTier, lowestPrice, highestRating, spkScore }

class BundlingViewModel extends ChangeNotifier {
  BundlingViewModel({
    required PackageBundleRepository repository,
    SpkSawUseCase spkUseCase = const SpkSawUseCase(),
    // ignore: prefer_initializing_formals
  }) : _repository = repository,
       // ignore: prefer_initializing_formals
       _spkUseCase = spkUseCase {
    final pkgs = _repository.getPackages();
    if (pkgs.isNotEmpty) {
      _selectedPackageId = pkgs.first.packageId;
      _pax = pkgs.first.minPax;
      _isPrivateTrip = pkgs.first.defaultPrivateTrip;
    }
  }

  final PackageBundleRepository _repository;
  final SpkSawUseCase _spkUseCase;

  String _regionFilter = 'Semua';
  String _searchQuery = '';
  String _selectedPackageId = '';
  String _selectedOptionId = '';
  bool _isPrivateTrip = false;
  int _pax = 2;
  String _departureDate = '2026-12-15';
  StaySortOrder _sortOrder = StaySortOrder.defaultTier;
  SpkPreferenceProfile _profile = SpkPreferenceProfile.seimbang;
  Map<String, double> _weights = Map<String, double>.from(
    SpkPreferenceProfile.seimbang.weights,
  );
  bool _spkApplied = false;

  String get regionFilter => _regionFilter;
  String get searchQuery => _searchQuery;
  String get selectedPackageId => _selectedPackageId;
  bool get isPrivateTrip => _isPrivateTrip;
  int get pax => _pax;
  String get departureDate => _departureDate;
  StaySortOrder get sortOrder => _sortOrder;
  SpkPreferenceProfile get profile => _profile;
  Map<String, double> get weights => _spkUseCase.normalizeWeights(_weights);
  bool get spkApplied => _spkApplied;

  List<TourPackageBundle> get allPackages => _repository.getPackages();

  List<String> get availableRegions => [
    'Semua',
    ...{for (final p in allPackages) p.provinceGroup},
  ];

  List<TourPackageBundle> get filteredPackages {
    final q = _searchQuery.trim().toLowerCase();
    return allPackages.where((p) {
      final matchesRegion =
          _regionFilter == 'Semua' || p.provinceGroup == _regionFilter;
      if (!matchesRegion) return false;
      if (q.isEmpty) return true;
      final matchesText =
          p.title.toLowerCase().contains(q) ||
          p.region.toLowerCase().contains(q) ||
          p.tagline.toLowerCase().contains(q) ||
          p.options.any(
            (o) =>
                o.accommodationName.toLowerCase().contains(q) ||
                o.roomName.toLowerCase().contains(q),
          );
      return matchesText;
    }).toList();
  }

  Map<String, List<double>> get criteriaContributions {
    return _spkUseCase.computeCriteriaContributions(
      activePackage.options,
      _weights,
    );
  }

  TourPackageBundle get activePackage {
    return allPackages.firstWhere(
      (p) => p.packageId == _selectedPackageId,
      orElse: () => allPackages.first,
    );
  }

  List<SavedBundleRecord> get savedBundles => _repository.getSavedBundles();

  List<RankedHomestayOption> get rankedOptions {
    return _spkUseCase.rankOptions(activePackage.options, _weights);
  }

  double get spearmanCorrelation => _spkUseCase.computeSpearman(rankedOptions);

  List<RankedHomestayOption> get displayedOptions {
    final list = List<RankedHomestayOption>.from(rankedOptions);
    switch (_sortOrder) {
      case StaySortOrder.lowestPrice:
        list.sort(
          (a, b) => a.option.upgradeSurchargePerNight.compareTo(
            b.option.upgradeSurchargePerNight,
          ),
        );
      case StaySortOrder.highestRating:
        list.sort((a, b) => b.option.ratingAvg.compareTo(a.option.ratingAvg));
      case StaySortOrder.spkScore:
        break;
      case StaySortOrder.defaultTier:
        list.sort((a, b) => a.option.tier.index.compareTo(b.option.tier.index));
    }
    return list;
  }

  RankedHomestayOption? get selectedRankedOption {
    final list = displayedOptions;
    if (list.isEmpty) return null;
    for (final item in list) {
      if (item.option.optionId == _selectedOptionId) return item;
    }
    final def = list.firstWhere(
      (item) => item.option.isDefault,
      orElse: () => list.first,
    );
    _selectedOptionId = def.option.optionId;
    return def;
  }

  BundlePriceSummary? get priceSummary {
    final selected = selectedRankedOption;
    if (selected == null) return null;
    return _spkUseCase.calculateBundle(
      pkg: activePackage,
      option: selected.option,
      pax: _pax,
      isPrivateTrip: _isPrivateTrip,
    );
  }

  void setRegionFilter(String region) {
    _regionFilter = region;
    notifyListeners();
  }

  void setSearchQuery(String query) {
    _searchQuery = query;
    notifyListeners();
  }

  void openPackage(String packageId) {
    _selectedPackageId = packageId;
    final pkg = activePackage;
    _isPrivateTrip = pkg.defaultPrivateTrip;
    _pax = _pax.clamp(pkg.minPax, pkg.maxPax);
    _selectedOptionId = '';
    _spkApplied = false;
    notifyListeners();
  }

  void setTripType({required bool privateTrip}) {
    _isPrivateTrip = privateTrip;
    notifyListeners();
  }

  void setDepartureDate(String date) {
    _departureDate = date;
    notifyListeners();
  }

  void incrementPax() {
    if (_pax < activePackage.maxPax) {
      _pax++;
      notifyListeners();
    }
  }

  void decrementPax() {
    if (_pax > activePackage.minPax) {
      _pax--;
      notifyListeners();
    }
  }

  void setSortOrder(StaySortOrder order) {
    _sortOrder = order;
    notifyListeners();
  }

  void selectOption(String optionId) {
    _selectedOptionId = optionId;
    notifyListeners();
  }

  void setSpkProfile(SpkPreferenceProfile profile) {
    _profile = profile;
    _weights = Map<String, double>.from(profile.weights);
    notifyListeners();
  }

  void updateWeight(String key, double value) {
    _weights[key] = value;
    notifyListeners();
  }

  void resetWeightsToProfile() {
    _weights = Map<String, double>.from(_profile.weights);
    notifyListeners();
  }

  void applySpkRecommendation(String optionId) {
    _selectedOptionId = optionId;
    _spkApplied = true;
    _sortOrder = StaySortOrder.spkScore;
    notifyListeners();
  }

  SavedBundleRecord? saveCurrentBundle() {
    final selected = selectedRankedOption;
    final summary = priceSummary;
    if (selected == null || summary == null || !summary.hasStock) return null;

    final code =
        'NG-M5-${DateTime.now().millisecondsSinceEpoch.toRadixString(36).toUpperCase().substring(2)}';
    final record = SavedBundleRecord(
      bookingCode: code,
      packageId: activePackage.packageId,
      packageTitle: activePackage.title,
      optionId: selected.option.optionId,
      accommodationName: selected.option.accommodationName,
      roomName: selected.option.roomName,
      departureDate: _departureDate,
      pax: summary.pax,
      roomsNeeded: summary.roomsNeeded,
      grandTotal: summary.grandTotal,
    );
    _repository.saveBundle(record);
    notifyListeners();
    return record;
  }

  void deleteSavedBundle(String bookingCode) {
    _repository.deleteBundle(bookingCode);
    notifyListeners();
  }

  void restoreSavedBundle(SavedBundleRecord record) {
    _repository.saveBundle(record);
    notifyListeners();
  }

  // Portal Agen Tur operations
  List<RankedHomestayOption> rankedForPackage(String packageId) {
    final pkg = allPackages.firstWhere(
      (p) => p.packageId == packageId,
      orElse: () => allPackages.first,
    );
    return _spkUseCase.rankOptions(
      pkg.options,
      SpkPreferenceProfile.seimbang.weights,
    );
  }

  void toggleOptionActive(String packageId, String optionId, bool isActive) {
    _repository.updateOption(
      packageId: packageId,
      optionId: optionId,
      isActive: isActive,
    );
    notifyListeners();
  }

  void updateOptionPricingAndStock({
    required String packageId,
    required String optionId,
    required int surchargePerNight,
    required int availableStock,
  }) {
    _repository.updateOption(
      packageId: packageId,
      optionId: optionId,
      surchargePerNight: surchargePerNight,
      availableStock: availableStock,
    );
    notifyListeners();
  }

  void addNewOption({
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
    _repository.addOption(
      packageId: packageId,
      accommodationName: accommodationName,
      roomName: roomName,
      tier: tier,
      surchargePerNight: surchargePerNight,
      capacityPax: capacityPax,
      availableStock: availableStock,
      comfortScore: comfortScore,
      ratingAvg: ratingAvg,
      distanceKm: distanceKm,
      facilities: facilities,
    );
    notifyListeners();
  }

  void resetAgencyData() {
    _repository.resetAll();
    _selectedOptionId = '';
    _spkApplied = false;
    notifyListeners();
  }
}
