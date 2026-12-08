import 'dart:math' as math;

import 'package:flutter/services.dart';
import 'package:material_ui/material_ui.dart';

import '../../../../domain/models/homestay_bundle_model.dart';
import '../../../../domain/use_cases/spk_saw_use_case.dart';
import '../../../core/app_theme.dart';
import '../view_models/bundling_view_model.dart';
import 'package_detail_screen.dart';
import 'saved_history_screen.dart';

class CatalogHomeScreen extends StatefulWidget {
  const CatalogHomeScreen({super.key, required this.viewModel});

  final BundlingViewModel viewModel;

  @override
  State<CatalogHomeScreen> createState() => _CatalogHomeScreenState();
}

class _CatalogHomeScreenState extends State<CatalogHomeScreen> {
  late final TextEditingController _searchCtrl;
  final SpkSawUseCase _calculator = const SpkSawUseCase();
  AccommodationTier _previewTier = AccommodationTier.standardHomestay;

  @override
  void initState() {
    super.initState();
    _searchCtrl = TextEditingController(text: widget.viewModel.searchQuery);
  }

  @override
  void dispose() {
    _searchCtrl.dispose();
    super.dispose();
  }

  String _shortTierLabel(AccommodationTier tier) {
    switch (tier) {
      case AccommodationTier.standardHomestay:
        return 'Standard';
      case AccommodationTier.deluxeHomestay:
        return 'Deluxe';
      case AccommodationTier.glampingDome:
        return 'Glamping';
      case AccommodationTier.ecoVilla:
        return 'Eco Villa';
    }
  }

  @override
  Widget build(BuildContext context) {
    return ListenableBuilder(
      listenable: widget.viewModel,
      builder: (context, _) {
        final palette = NusantaraColors.of(context);
        final packages = widget.viewModel.filteredPackages;
        final historyCount = widget.viewModel.savedBundles.length;

        return Scaffold(
          appBar: AppBar(
            backgroundColor: palette.accent,
            foregroundColor: Colors.white,
            titleSpacing: 16,
            title: Row(
              children: [
                Container(
                  width: 30,
                  height: 30,
                  decoration: BoxDecoration(
                    color: palette.gold,
                    borderRadius: BorderRadius.circular(8),
                  ),
                  child: Icon(
                    Icons.home_work_outlined,
                    color: palette.ink,
                    size: 18,
                  ),
                ),
                const SizedBox(width: 10),
                const Expanded(
                  child: Text(
                    'NusantaraGo',
                    overflow: TextOverflow.ellipsis,
                    style: TextStyle(
                      fontWeight: FontWeight.w800,
                      fontSize: 18,
                      letterSpacing: -0.2,
                      color: Colors.white,
                    ),
                  ),
                ),
              ],
            ),
            actions: [
              IconButton(
                tooltip: 'Riwayat Bundling',
                constraints: const BoxConstraints(minWidth: 48, minHeight: 48),
                onPressed: () {
                  HapticFeedback.selectionClick();
                  showSavedHistorySheet(context, widget.viewModel);
                },
                icon: Badge.count(
                  count: historyCount,
                  isLabelVisible: historyCount > 0,
                  backgroundColor: palette.gold,
                  textColor: palette.ink,
                  child: const Icon(
                    Icons.receipt_long_outlined,
                    color: Colors.white,
                  ),
                ),
              ),
              const SizedBox(width: 4),
            ],
          ),
          body: LayoutBuilder(
            builder: (context, constraints) {
              final isWide = constraints.maxWidth >= 700;
              final contentWidth = (constraints.maxWidth - 32).clamp(
                0.0,
                1040.0,
              );
              final cardWidth = ((contentWidth - 14) / 2).floorToDouble();

              return SingleChildScrollView(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.stretch,
                  children: [
                    // Masthead pencarian & pratinjau cepat kelas kamar
                    Container(
                      width: double.infinity,
                      color: palette.accent,
                      padding: const EdgeInsets.fromLTRB(16, 4, 16, 16),
                      child: Center(
                        child: ConstrainedBox(
                          constraints: const BoxConstraints(maxWidth: 1040),
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              TextField(
                                controller: _searchCtrl,
                                onChanged: widget.viewModel.setSearchQuery,
                                textInputAction: TextInputAction.search,
                                style: const TextStyle(
                                  color: Colors.white,
                                  fontSize: 14,
                                ),
                                cursorColor: palette.gold,
                                decoration: InputDecoration(
                                  hintText:
                                      'Cari paket atau penginapan lokal...',
                                  hintStyle: const TextStyle(
                                    fontSize: 13.5,
                                    color: Color(0xFFC2D4CC),
                                  ),
                                  prefixIcon: const Icon(
                                    Icons.search_rounded,
                                    size: 20,
                                    color: Color(0xFFC2D4CC),
                                  ),
                                  suffixIcon:
                                      widget.viewModel.searchQuery.isNotEmpty
                                      ? IconButton(
                                          tooltip: 'Hapus pencarian',
                                          constraints: const BoxConstraints(
                                            minWidth: 48,
                                            minHeight: 48,
                                          ),
                                          onPressed: () {
                                            _searchCtrl.clear();
                                            widget.viewModel.setSearchQuery('');
                                          },
                                          icon: const Icon(
                                            Icons.close_rounded,
                                            size: 20,
                                            color: Colors.white,
                                          ),
                                        )
                                      : null,
                                  filled: true,
                                  fillColor: palette.navy,
                                  isDense: true,
                                  contentPadding: const EdgeInsets.symmetric(
                                    horizontal: 14,
                                    vertical: 12,
                                  ),
                                  enabledBorder: OutlineInputBorder(
                                    borderRadius: BorderRadius.circular(999),
                                    borderSide: const BorderSide(
                                      color: Color(0x33FFFFFF),
                                    ),
                                  ),
                                  focusedBorder: OutlineInputBorder(
                                    borderRadius: BorderRadius.circular(999),
                                    borderSide: BorderSide(
                                      color: palette.gold,
                                      width: 1.6,
                                    ),
                                  ),
                                ),
                              ),
                              const SizedBox(height: 12),
                              const Text(
                                'Pratinjau kelas penginapan:',
                                style: TextStyle(
                                  fontSize: 11.5,
                                  fontWeight: FontWeight.w600,
                                  color: Color(0xFFC2D4CC),
                                ),
                              ),
                              const SizedBox(height: 6),
                              SingleChildScrollView(
                                scrollDirection: Axis.horizontal,
                                child: Row(
                                  children: AccommodationTier.values.map((t) {
                                    final selected = _previewTier == t;
                                    return Padding(
                                      padding: const EdgeInsets.only(right: 8),
                                      child: Material(
                                        color: selected
                                            ? palette.gold
                                            : palette.navy,
                                        borderRadius: BorderRadius.circular(
                                          999,
                                        ),
                                        child: InkWell(
                                          borderRadius: BorderRadius.circular(
                                            999,
                                          ),
                                          onTap: () {
                                            HapticFeedback.selectionClick();
                                            setState(() => _previewTier = t);
                                          },
                                          child: Container(
                                            constraints: const BoxConstraints(
                                              minHeight: 38,
                                            ),
                                            padding: const EdgeInsets.symmetric(
                                              horizontal: 14,
                                              vertical: 8,
                                            ),
                                            decoration: BoxDecoration(
                                              borderRadius:
                                                  BorderRadius.circular(999),
                                              border: Border.all(
                                                color: selected
                                                    ? palette.gold
                                                    : const Color(0x38FFFFFF),
                                              ),
                                            ),
                                            child: Center(
                                              child: Text(
                                                _shortTierLabel(t),
                                                style: TextStyle(
                                                  fontSize: 12.5,
                                                  fontWeight: selected
                                                      ? FontWeight.w800
                                                      : FontWeight.w600,
                                                  color: selected
                                                      ? palette.ink
                                                      : Colors.white,
                                                ),
                                              ),
                                            ),
                                          ),
                                        ),
                                      ),
                                    );
                                  }).toList(),
                                ),
                              ),
                            ],
                          ),
                        ),
                      ),
                    ),
                    Padding(
                      padding: const EdgeInsets.fromLTRB(16, 12, 16, 24),
                      child: Center(
                        child: ConstrainedBox(
                          constraints: const BoxConstraints(maxWidth: 1040),
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              SingleChildScrollView(
                                scrollDirection: Axis.horizontal,
                                child: Row(
                                  children: widget.viewModel.availableRegions
                                      .map((region) {
                                        final selected =
                                            widget.viewModel.regionFilter ==
                                            region;
                                        return Padding(
                                          padding: const EdgeInsets.only(
                                            right: 8,
                                          ),
                                          child: ChoiceChip(
                                            label: Text(
                                              region == 'Semua'
                                                  ? 'Semua Wilayah'
                                                  : region,
                                            ),
                                            selected: selected,
                                            selectedColor: palette.accent,
                                            checkmarkColor: Colors.white,
                                            labelStyle: TextStyle(
                                              color: selected
                                                  ? Colors.white
                                                  : palette.ink,
                                              fontWeight: FontWeight.w600,
                                              fontSize: 12.5,
                                            ),
                                            onSelected: (_) {
                                              HapticFeedback.selectionClick();
                                              widget.viewModel.setRegionFilter(
                                                region,
                                              );
                                            },
                                          ),
                                        );
                                      })
                                      .toList(),
                                ),
                              ),
                              const SizedBox(height: 12),
                              if (packages.isEmpty)
                                Container(
                                  width: double.infinity,
                                  padding: const EdgeInsets.all(20),
                                  decoration: BoxDecoration(
                                    color: palette.surface,
                                    borderRadius: BorderRadius.circular(14),
                                    border: Border.all(color: palette.border),
                                  ),
                                  child: Column(
                                    children: [
                                      Icon(
                                        Icons.travel_explore_outlined,
                                        size: 32,
                                        color: palette.muted,
                                      ),
                                      const SizedBox(height: 8),
                                      Text(
                                        'Tidak ada paket yang cocok.',
                                        style: TextStyle(
                                          fontSize: 14.5,
                                          fontWeight: FontWeight.w700,
                                          color: palette.ink,
                                        ),
                                      ),
                                      const SizedBox(height: 10),
                                      OutlinedButton(
                                        style: OutlinedButton.styleFrom(
                                          minimumSize: const Size(0, 48),
                                        ),
                                        onPressed: () {
                                          _searchCtrl.clear();
                                          widget.viewModel.setSearchQuery('');
                                          widget.viewModel.setRegionFilter(
                                            'Semua',
                                          );
                                        },
                                        child: const Text('Reset Filter'),
                                      ),
                                    ],
                                  ),
                                )
                              else if (isWide)
                                Wrap(
                                  spacing: 14,
                                  runSpacing: 14,
                                  children: packages
                                      .map(
                                        (pkg) => SizedBox(
                                          width: cardWidth,
                                          child: _CompactPackageCard(
                                            pkg: pkg,
                                            previewTier: _previewTier,
                                            calculator: _calculator,
                                            onTap: (optId) => _openPackage(
                                              context,
                                              pkg,
                                              optId,
                                            ),
                                          ),
                                        ),
                                      )
                                      .toList(),
                                )
                              else
                                Column(
                                  children: packages
                                      .map(
                                        (pkg) => Padding(
                                          padding: const EdgeInsets.only(
                                            bottom: 10,
                                          ),
                                          child: _CompactPackageCard(
                                            pkg: pkg,
                                            previewTier: _previewTier,
                                            calculator: _calculator,
                                            onTap: (optId) => _openPackage(
                                              context,
                                              pkg,
                                              optId,
                                            ),
                                          ),
                                        ),
                                      )
                                      .toList(),
                                ),
                            ],
                          ),
                        ),
                      ),
                    ),
                  ],
                ),
              );
            },
          ),
        );
      },
    );
  }

  void _openPackage(
    BuildContext context,
    TourPackageBundle pkg,
    String? optionId,
  ) {
    HapticFeedback.selectionClick();
    widget.viewModel.openPackage(pkg.packageId);
    if (optionId != null) {
      widget.viewModel.selectOption(optionId);
    }
    Navigator.of(context).push(
      MaterialPageRoute<void>(
        builder: (_) => PackageDetailScreen(viewModel: widget.viewModel),
      ),
    );
  }
}

class _CompactPackageCard extends StatelessWidget {
  const _CompactPackageCard({
    required this.pkg,
    required this.previewTier,
    required this.calculator,
    required this.onTap,
  });

  final TourPackageBundle pkg;
  final AccommodationTier previewTier;
  final SpkSawUseCase calculator;
  final ValueChanged<String?> onTap;

  @override
  Widget build(BuildContext context) {
    final palette = NusantaraColors.of(context);
    final activeOpts = pkg.options.where((o) => o.isActive).toList();
    final topRating = activeOpts.fold<double>(
      0.0,
      (mx, o) => math.max(mx, o.ratingAvg),
    );
    HomestayUpgradeOption? previewOpt;
    if (activeOpts.isNotEmpty) {
      previewOpt = activeOpts.firstWhere(
        (o) => o.tier == previewTier,
        orElse: () => activeOpts.firstWhere(
          (o) => o.isDefault,
          orElse: () => activeOpts.first,
        ),
      );
    }
    final summary = previewOpt == null
        ? null
        : calculator.calculateBundle(
            pkg: pkg,
            option: previewOpt,
            pax: math.max(2, pkg.minPax),
            isPrivateTrip: pkg.defaultPrivateTrip,
          );
    final tripNote = pkg.defaultPrivateTrip ? 'Private' : 'Open';

    return Card(
      clipBehavior: Clip.antiAlias,
      child: InkWell(
        onTap: () => onTap(previewOpt?.optionId),
        child: IntrinsicHeight(
          child: Row(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              SizedBox(
                width: 118,
                child: Stack(
                  fit: StackFit.expand,
                  children: [
                    Image.asset(pkg.imageAsset, fit: BoxFit.cover),
                    const DecoratedBox(
                      decoration: BoxDecoration(
                        gradient: LinearGradient(
                          begin: Alignment.topCenter,
                          end: Alignment.bottomCenter,
                          colors: [Colors.transparent, Color(0xB80B241D)],
                          stops: [0.45, 1.0],
                        ),
                      ),
                    ),
                    Positioned(
                      left: 8,
                      bottom: 8,
                      child: Container(
                        padding: const EdgeInsets.symmetric(
                          horizontal: 7,
                          vertical: 3,
                        ),
                        decoration: BoxDecoration(
                          color: const Color(0xDB0B241D),
                          borderRadius: BorderRadius.circular(6),
                        ),
                        child: Text(
                          '${pkg.durationDays}H${pkg.nights}M',
                          style: const TextStyle(
                            fontSize: 11,
                            fontWeight: FontWeight.w700,
                            color: Colors.white,
                          ),
                        ),
                      ),
                    ),
                  ],
                ),
              ),
              Expanded(
                child: Padding(
                  padding: const EdgeInsets.all(12),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Row(
                        children: [
                          Expanded(
                            child: Text(
                              pkg.region,
                              maxLines: 1,
                              overflow: TextOverflow.ellipsis,
                              style: TextStyle(
                                fontSize: 11.5,
                                fontWeight: FontWeight.w600,
                                color: palette.muted,
                              ),
                            ),
                          ),
                          if (topRating > 0) ...[
                            const SizedBox(width: 4),
                            Icon(
                              Icons.star_rounded,
                              size: 15,
                              color: palette.gold,
                            ),
                            Text(
                              topRating.toStringAsFixed(2),
                              style: TextStyle(
                                fontSize: 11.5,
                                fontWeight: FontWeight.w700,
                                color: palette.ink,
                                fontFeatures: const [
                                  FontFeature.tabularFigures(),
                                ],
                              ),
                            ),
                          ],
                        ],
                      ),
                      const SizedBox(height: 3),
                      Text(
                        pkg.title,
                        maxLines: 2,
                        overflow: TextOverflow.ellipsis,
                        style: TextStyle(
                          fontSize: 15,
                          fontWeight: FontWeight.w800,
                          height: 1.2,
                          color: palette.ink,
                        ),
                      ),
                      const SizedBox(height: 5),
                      if (previewOpt != null)
                        Text(
                          '${previewOpt.accommodationName} · ${previewOpt.tier.label}',
                          maxLines: 1,
                          overflow: TextOverflow.ellipsis,
                          style: TextStyle(
                            fontSize: 11.5,
                            color: palette.muted,
                          ),
                        ),
                      const SizedBox(height: 6),
                      Wrap(
                        spacing: 6,
                        runSpacing: 4,
                        children: [
                          _miniTag(
                            '${activeOpts.length} kamar · $tripNote',
                            palette.surfaceAlt,
                            palette.accent,
                          ),
                          if (previewOpt != null &&
                              previewOpt.upgradeSurchargePerNight > 0)
                            _miniTag(
                              'Potongan 5% upgrade kamar',
                              palette.savingsBg,
                              palette.savings,
                            ),
                        ],
                      ),
                      const Spacer(),
                      const SizedBox(height: 8),
                      Row(
                        mainAxisAlignment: MainAxisAlignment.spaceBetween,
                        children: [
                          Expanded(
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                Text.rich(
                                  TextSpan(
                                    children: [
                                      TextSpan(
                                        text: summary != null
                                            ? formatRupiah(summary.grandTotal)
                                            : formatRupiah(pkg.basePricePerPax),
                                        style: TextStyle(
                                          fontSize: 15,
                                          fontWeight: FontWeight.w800,
                                          color: palette.accent,
                                          fontFeatures: const [
                                            FontFeature.tabularFigures(),
                                          ],
                                        ),
                                      ),
                                      TextSpan(
                                        text: summary != null
                                            ? ' / ${summary.pax} pax'
                                            : '/pax',
                                        style: TextStyle(
                                          fontSize: 11.5,
                                          color: palette.muted,
                                        ),
                                      ),
                                    ],
                                  ),
                                  overflow: TextOverflow.ellipsis,
                                ),
                                Text(
                                  'Mulai ${formatRupiah(pkg.basePricePerPax)}/pax',
                                  style: TextStyle(
                                    fontSize: 11,
                                    color: palette.muted,
                                  ),
                                ),
                              ],
                            ),
                          ),
                          Container(
                            width: 30,
                            height: 30,
                            decoration: BoxDecoration(
                              color: palette.surfaceAlt,
                              borderRadius: BorderRadius.circular(8),
                            ),
                            child: Icon(
                              Icons.chevron_right_rounded,
                              color: palette.accent,
                              size: 20,
                            ),
                          ),
                        ],
                      ),
                    ],
                  ),
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }

  Widget _miniTag(String text, Color bg, Color fg) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 7, vertical: 2),
      decoration: BoxDecoration(
        color: bg,
        borderRadius: BorderRadius.circular(6),
      ),
      child: Text(
        text,
        style: TextStyle(
          fontSize: 10.5,
          fontWeight: FontWeight.w700,
          color: fg,
        ),
      ),
    );
  }
}
