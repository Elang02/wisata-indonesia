import 'package:flutter/services.dart';
import 'package:material_ui/material_ui.dart';

import '../../../../data/repositories/package_bundle_repository.dart';
import '../../../../domain/models/homestay_bundle_model.dart';
import '../../../core/app_theme.dart';
import '../view_models/bundling_view_model.dart';
import 'saved_history_screen.dart';
import 'spk_assistant_sheet.dart';

class PackageDetailScreen extends StatefulWidget {
  const PackageDetailScreen({super.key, required this.viewModel});

  final BundlingViewModel viewModel;

  @override
  State<PackageDetailScreen> createState() => _PackageDetailScreenState();
}

class _PackageDetailScreenState extends State<PackageDetailScreen> {
  @override
  Widget build(BuildContext context) {
    return ListenableBuilder(
      listenable: widget.viewModel,
      builder: (context, _) {
        final vm = widget.viewModel;
        final palette = NusantaraColors.of(context);
        final pkg = vm.activePackage;
        final options = vm.displayedOptions;
        final selected = vm.selectedRankedOption;
        final summary = vm.priceSummary;

        return Scaffold(
          body: CustomScrollView(
            slivers: [
              SliverAppBar(
                expandedHeight: 185,
                pinned: true,
                stretch: true,
                backgroundColor: palette.accent,
                foregroundColor: Colors.white,
                systemOverlayStyle: SystemUiOverlayStyle.light,
                leading: Padding(
                  padding: const EdgeInsets.all(6),
                  child: CircleAvatar(
                    backgroundColor: const Color(0x990B241D),
                    child: IconButton(
                      tooltip: 'Back',
                      onPressed: () => Navigator.of(context).maybePop(),
                      icon: const Icon(Icons.arrow_back, color: Colors.white),
                    ),
                  ),
                ),
                actions: [
                  TextButton.icon(
                    style: TextButton.styleFrom(
                      foregroundColor: Colors.white,
                      minimumSize: const Size(0, 48),
                    ),
                    onPressed: () {
                      HapticFeedback.selectionClick();
                      _openPackageInfoSheet(context, pkg);
                    },
                    icon: const Icon(Icons.schedule_outlined, size: 18),
                    label: const Text(
                      'Jadwal',
                      style: TextStyle(fontWeight: FontWeight.w700),
                    ),
                  ),
                  const SizedBox(width: 6),
                ],
                flexibleSpace: LayoutBuilder(
                  builder: (context, constraints) {
                    final topPad = MediaQuery.paddingOf(context).top;
                    final minH = kToolbarHeight + topPad;
                    final maxH = 185.0 + topPad;
                    final t = ((maxH - constraints.maxHeight) / (maxH - minH))
                        .clamp(0.0, 1.0);
                    final isCollapsed = t > 0.72;

                    return FlexibleSpaceBar(
                      titlePadding: const EdgeInsetsDirectional.fromSTEB(
                        56,
                        0,
                        96,
                        15,
                      ),
                      title: isCollapsed
                          ? Text(
                              pkg.title,
                              maxLines: 1,
                              overflow: TextOverflow.ellipsis,
                              style: const TextStyle(
                                fontSize: 15.5,
                                fontWeight: FontWeight.w700,
                                color: Colors.white,
                              ),
                            )
                          : const SizedBox.shrink(),
                      background: Stack(
                        fit: StackFit.expand,
                        children: [
                          Image.asset(
                            pkg.imageAsset,
                            fit: BoxFit.cover,
                            width: double.infinity,
                          ),
                          const DecoratedBox(
                            decoration: BoxDecoration(
                              gradient: LinearGradient(
                                begin: Alignment.topCenter,
                                end: Alignment.bottomCenter,
                                colors: [
                                  Color(0x990B241D),
                                  Color(0x22000000),
                                  Color(0xE00B241D),
                                ],
                                stops: [0.0, 0.4, 1.0],
                              ),
                            ),
                          ),
                          Positioned(
                            left: 16,
                            right: 16,
                            bottom: 14,
                            child: IgnorePointer(
                              child: Opacity(
                                opacity: (1.0 - t * 1.4).clamp(0.0, 1.0),
                                child: Column(
                                  crossAxisAlignment: CrossAxisAlignment.start,
                                  mainAxisSize: MainAxisSize.min,
                                  children: [
                                    Text(
                                      '${pkg.region} · ${pkg.durationDays}H${pkg.nights}M',
                                      style: const TextStyle(
                                        fontSize: 12,
                                        fontWeight: FontWeight.w600,
                                        color: Color(0xFFE2E8F0),
                                      ),
                                    ),
                                    const SizedBox(height: 2),
                                    Text(
                                      pkg.title,
                                      maxLines: 2,
                                      overflow: TextOverflow.ellipsis,
                                      style: const TextStyle(
                                        fontSize: 18,
                                        fontWeight: FontWeight.w700,
                                        height: 1.2,
                                        color: Colors.white,
                                      ),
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
              ),
              SliverToBoxAdapter(
                child: Padding(
                  padding: const EdgeInsets.fromLTRB(16, 12, 16, 28),
                  child: Center(
                    child: ConstrainedBox(
                      constraints: const BoxConstraints(maxWidth: 920),
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          SingleChildScrollView(
                            scrollDirection: Axis.horizontal,
                            child: Row(
                              children: [
                                _QuickConfigPill(
                                  icon: Icons.calendar_today_outlined,
                                  label: formatDateShort(vm.departureDate),
                                  onTap: () => _pickDepartureDate(context),
                                ),
                                const SizedBox(width: 6),
                                _QuickConfigPill(
                                  icon: Icons.group_outlined,
                                  label: '${vm.pax} Pax',
                                  badge: vm.pax >= 10
                                      ? '-10%'
                                      : vm.pax >= 6
                                      ? '-5%'
                                      : null,
                                  onTap: () => _openPaxSheet(context, pkg),
                                ),
                                const SizedBox(width: 6),
                                _QuickConfigPill(
                                  icon: vm.isPrivateTrip
                                      ? Icons.lock_outline
                                      : Icons.groups_2_outlined,
                                  label: vm.isPrivateTrip
                                      ? 'Private (+15%)'
                                      : 'Open Trip',
                                  highlighted: vm.isPrivateTrip,
                                  onTap: () {
                                    HapticFeedback.selectionClick();
                                    vm.setTripType(
                                      privateTrip: !vm.isPrivateTrip,
                                    );
                                  },
                                ),
                              ],
                            ),
                          ),
                          const SizedBox(height: 10),
                          _PaxDiscountMeterCard(
                            pax: vm.pax,
                            onInfoTap: () => _openDiscountRulesSheet(context),
                          ),
                          const SizedBox(height: 14),
                          Wrap(
                            alignment: WrapAlignment.spaceBetween,
                            crossAxisAlignment: WrapCrossAlignment.center,
                            spacing: 10,
                            runSpacing: 8,
                            children: [
                              Text(
                                'Pilihan Penginapan (${options.length})',
                                style: TextStyle(
                                  fontSize: 17,
                                  fontWeight: FontWeight.w800,
                                  color: palette.ink,
                                ),
                              ),
                              FilledButton.icon(
                                style: FilledButton.styleFrom(
                                  backgroundColor: palette.gold,
                                  foregroundColor: palette.ink,
                                  minimumSize: const Size(0, 48),
                                ),
                                onPressed: () {
                                  HapticFeedback.selectionClick();
                                  _openSpkAssistant(context);
                                },
                                icon: const Icon(Icons.tune, size: 17),
                                label: const Text(
                                  'Asisten SPK',
                                  style: TextStyle(fontWeight: FontWeight.w800),
                                ),
                              ),
                            ],
                          ),
                          const SizedBox(height: 10),
                          SingleChildScrollView(
                            scrollDirection: Axis.horizontal,
                            child: Row(
                              children: StaySortOrder.values.map((order) {
                                final active = vm.sortOrder == order;
                                return Padding(
                                  padding: const EdgeInsets.only(right: 8),
                                  child: ChoiceChip(
                                    label: Text(_sortLabel(order)),
                                    selected: active,
                                    showCheckmark: false,
                                    selectedColor: palette.accentBg,
                                    side: BorderSide(
                                      color: active
                                          ? palette.accent
                                          : palette.border,
                                    ),
                                    labelStyle: TextStyle(
                                      fontSize: 12.5,
                                      fontWeight: FontWeight.w600,
                                      color: active
                                          ? palette.accent
                                          : palette.muted,
                                    ),
                                    onSelected: (_) {
                                      HapticFeedback.selectionClick();
                                      vm.setSortOrder(order);
                                    },
                                  ),
                                );
                              }).toList(),
                            ),
                          ),
                          if (vm.spkApplied) ...[
                            const SizedBox(height: 10),
                            Container(
                              width: double.infinity,
                              padding: const EdgeInsets.symmetric(
                                horizontal: 12,
                                vertical: 9,
                              ),
                              decoration: BoxDecoration(
                                color: palette.savingsBg,
                                borderRadius: BorderRadius.circular(10),
                              ),
                              child: Row(
                                children: [
                                  Icon(
                                    Icons.verified_outlined,
                                    size: 17,
                                    color: palette.savings,
                                  ),
                                  const SizedBox(width: 8),
                                  Expanded(
                                    child: Text(
                                      'Rekomendasi Asisten SPK aktif (Profil ${vm.profile.label}, SAW & TOPSIS).',
                                      style: TextStyle(
                                        fontSize: 12.5,
                                        fontWeight: FontWeight.w600,
                                        color: palette.savings,
                                      ),
                                    ),
                                  ),
                                ],
                              ),
                            ),
                          ],
                          const SizedBox(height: 12),
                          ...options.map((ranked) {
                            final opt = ranked.option;
                            final isSelected =
                                selected?.option.optionId == opt.optionId;
                            final optRoomsNeeded = (vm.pax / opt.capacityPax)
                                .ceil();
                            final enoughStock =
                                opt.availableStock >= optRoomsNeeded;
                            final showSpkBadge =
                                vm.spkApplied && ranked.sawRank == 1;

                            return Padding(
                              padding: const EdgeInsets.only(bottom: 10),
                              child: _CompactStayCard(
                                ranked: ranked,
                                nights: pkg.nights,
                                roomsNeeded: optRoomsNeeded,
                                enoughStock: enoughStock,
                                isSelected: isSelected,
                                showSpkBadge: showSpkBadge,
                                contributions:
                                    vm.criteriaContributions[opt.optionId],
                                onTap: () {
                                  HapticFeedback.selectionClick();
                                  vm.selectOption(opt.optionId);
                                },
                                onCompare: !isSelected && selected != null
                                    ? () {
                                        HapticFeedback.selectionClick();
                                        _openCompareSheet(
                                          context,
                                          selected,
                                          ranked,
                                        );
                                      }
                                    : null,
                              ),
                            );
                          }),
                          if (summary != null && selected != null) ...[
                            const SizedBox(height: 8),
                            _PriceBreakdownCard(
                              summary: summary,
                              option: selected.option,
                            ),
                          ],
                        ],
                      ),
                    ),
                  ),
                ),
              ),
            ],
          ),
          bottomNavigationBar: summary == null || selected == null
              ? null
              : Container(
                  padding: const EdgeInsets.fromLTRB(16, 10, 16, 12),
                  decoration: BoxDecoration(
                    color: palette.accent,
                    border: const Border(
                      top: BorderSide(color: Color(0x26FFFFFF)),
                    ),
                  ),
                  child: SafeArea(
                    top: false,
                    child: Builder(
                      builder: (context) {
                        final isLargeText =
                            MediaQuery.textScalerOf(context).scale(14) >= 17;
                        final summaryTap = InkWell(
                          borderRadius: BorderRadius.circular(10),
                          onTap: () => _openPriceSheet(
                            context,
                            summary,
                            selected.option,
                          ),
                          child: ConstrainedBox(
                            constraints: const BoxConstraints(minHeight: 48),
                            child: Column(
                              mainAxisSize: MainAxisSize.min,
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                Row(
                                  mainAxisSize: MainAxisSize.min,
                                  children: [
                                    Flexible(
                                      child: Text(
                                        '${summary.roomsNeeded} kmr · ${summary.nights} mlm',
                                        overflow: TextOverflow.ellipsis,
                                        style: const TextStyle(
                                          fontSize: 12,
                                          color: Color(0xFFC2D4CC),
                                        ),
                                      ),
                                    ),
                                    const SizedBox(width: 4),
                                    Icon(
                                      Icons.keyboard_arrow_up,
                                      size: 16,
                                      color: palette.gold,
                                    ),
                                    Text(
                                      'Rincian',
                                      style: TextStyle(
                                        fontSize: 11.5,
                                        fontWeight: FontWeight.w700,
                                        color: palette.gold,
                                      ),
                                    ),
                                  ],
                                ),
                                Text(
                                  formatRupiah(summary.grandTotal),
                                  style: TextStyle(
                                    fontSize: 18,
                                    fontWeight: FontWeight.w800,
                                    color: palette.gold,
                                    fontFeatures: const [
                                      FontFeature.tabularFigures(),
                                    ],
                                  ),
                                ),
                                if (summary.paxDiscount +
                                        summary.upgradeBundleDiscount >
                                    0)
                                  Text(
                                    'Hemat ${formatRupiah(summary.paxDiscount + summary.upgradeBundleDiscount)}',
                                    style: const TextStyle(
                                      fontSize: 11.5,
                                      fontWeight: FontWeight.w700,
                                      color: Color(0xFFA7F3D0),
                                    ),
                                  ),
                              ],
                            ),
                          ),
                        );
                        final saveBtn = FilledButton(
                          style: FilledButton.styleFrom(
                            backgroundColor: palette.gold,
                            foregroundColor: palette.ink,
                            disabledBackgroundColor: const Color(0x38FFFFFF),
                            disabledForegroundColor: const Color(0x88FFFFFF),
                            minimumSize: const Size(0, 48),
                            padding: const EdgeInsets.symmetric(
                              horizontal: 18,
                              vertical: 12,
                            ),
                          ),
                          onPressed: summary.hasStock
                              ? () => _saveBundle(context)
                              : null,
                          child: const Text(
                            'Simpan Bundling',
                            style: TextStyle(fontWeight: FontWeight.w800),
                          ),
                        );

                        if (isLargeText) {
                          return Column(
                            mainAxisSize: MainAxisSize.min,
                            crossAxisAlignment: CrossAxisAlignment.stretch,
                            children: [
                              summaryTap,
                              const SizedBox(height: 8),
                              saveBtn,
                            ],
                          );
                        }

                        return Row(
                          children: [
                            Expanded(child: summaryTap),
                            const SizedBox(width: 10),
                            saveBtn,
                          ],
                        );
                      },
                    ),
                  ),
                ),
        );
      },
    );
  }

  String _sortLabel(StaySortOrder order) {
    return switch (order) {
      StaySortOrder.defaultTier => 'Tier',
      StaySortOrder.lowestPrice => 'Termurah',
      StaySortOrder.highestRating => 'Rating',
      StaySortOrder.spkScore => 'Skor SPK',
    };
  }

  Future<void> _pickDepartureDate(BuildContext context) async {
    HapticFeedback.selectionClick();
    final parsed =
        DateTime.tryParse(widget.viewModel.departureDate) ??
        DateTime(2026, 12, 15);
    final picked = await showDatePicker(
      context: context,
      initialDate: parsed,
      firstDate: DateTime(2026, 1, 1),
      lastDate: DateTime(2027, 12, 31),
    );
    if (picked == null || !mounted) return;
    final iso =
        '${picked.year.toString().padLeft(4, '0')}-${picked.month.toString().padLeft(2, '0')}-${picked.day.toString().padLeft(2, '0')}';
    widget.viewModel.setDepartureDate(iso);
  }

  void _openPaxSheet(BuildContext context, TourPackageBundle pkg) {
    HapticFeedback.selectionClick();
    showModalBottomSheet<void>(
      context: context,
      builder: (ctx) {
        return ListenableBuilder(
          listenable: widget.viewModel,
          builder: (ctx, _) {
            final vm = widget.viewModel;
            final palette = NusantaraColors.of(ctx);
            return Padding(
              padding: const EdgeInsets.fromLTRB(16, 4, 16, 24),
              child: Column(
                mainAxisSize: MainAxisSize.min,
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  Text(
                    'Atur Jumlah Peserta',
                    style: TextStyle(
                      fontSize: 17,
                      fontWeight: FontWeight.w700,
                      color: palette.ink,
                    ),
                  ),
                  const SizedBox(height: 6),
                  Text(
                    vm.pax >= 10
                        ? 'Diskon rombongan 10% aktif untuk ${vm.pax} peserta.'
                        : vm.pax >= 6
                        ? 'Diskon rombongan 5% aktif untuk ${vm.pax} peserta (min. 10 pax untuk 10%).'
                        : 'Min ${pkg.minPax}, maks ${pkg.maxPax} pax (+${6 - vm.pax} pax untuk diskon 5%).',
                    style: TextStyle(
                      fontSize: 13,
                      fontWeight: vm.pax >= 6
                          ? FontWeight.w700
                          : FontWeight.w400,
                      color: vm.pax >= 6 ? palette.savings : palette.muted,
                    ),
                  ),
                  const SizedBox(height: 16),
                  Row(
                    mainAxisAlignment: MainAxisAlignment.center,
                    children: [
                      IconButton.outlined(
                        tooltip: 'Kurangi peserta',
                        constraints: const BoxConstraints(
                          minWidth: 48,
                          minHeight: 48,
                        ),
                        onPressed: vm.pax > pkg.minPax
                            ? () {
                                HapticFeedback.lightImpact();
                                vm.decrementPax();
                              }
                            : null,
                        icon: const Icon(Icons.remove),
                      ),
                      Padding(
                        padding: const EdgeInsets.symmetric(horizontal: 24),
                        child: Text(
                          '${vm.pax} pax',
                          style: TextStyle(
                            fontSize: 20,
                            fontWeight: FontWeight.w800,
                            color: palette.ink,
                            fontFeatures: const [FontFeature.tabularFigures()],
                          ),
                        ),
                      ),
                      IconButton.outlined(
                        tooltip: 'Tambah peserta',
                        constraints: const BoxConstraints(
                          minWidth: 48,
                          minHeight: 48,
                        ),
                        onPressed: vm.pax < pkg.maxPax
                            ? () {
                                HapticFeedback.lightImpact();
                                vm.incrementPax();
                              }
                            : null,
                        icon: const Icon(Icons.add),
                      ),
                    ],
                  ),
                  const SizedBox(height: 16),
                  FilledButton(
                    style: FilledButton.styleFrom(
                      backgroundColor: palette.accent,
                      foregroundColor: Colors.white,
                      minimumSize: const Size(0, 48),
                    ),
                    onPressed: () => Navigator.of(ctx).pop(),
                    child: const Text('Selesai'),
                  ),
                ],
              ),
            );
          },
        );
      },
    );
  }

  void _openPackageInfoSheet(BuildContext context, TourPackageBundle pkg) {
    final palette = NusantaraColors.of(context);
    showModalBottomSheet<void>(
      context: context,
      isScrollControlled: true,
      builder: (ctx) {
        return DraggableScrollableSheet(
          initialChildSize: 0.65,
          minChildSize: 0.4,
          maxChildSize: 0.9,
          expand: false,
          builder: (ctx, scrollCtrl) {
            return ListView(
              controller: scrollCtrl,
              padding: const EdgeInsets.fromLTRB(16, 4, 16, 24),
              children: [
                Text(
                  pkg.title,
                  style: TextStyle(
                    fontSize: 17,
                    fontWeight: FontWeight.w700,
                    color: palette.ink,
                  ),
                ),
                const SizedBox(height: 4),
                Text(
                  '${pkg.region} · ${pkg.durationDays}H${pkg.nights}M · ${pkg.cancellationPolicy}',
                  style: TextStyle(fontSize: 12.5, color: palette.muted),
                ),
                const SizedBox(height: 12),
                ...pkg.highlights.map(
                  (h) => Padding(
                    padding: const EdgeInsets.only(bottom: 5),
                    child: Row(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Icon(
                          Icons.check_circle_outline,
                          size: 16,
                          color: palette.savings,
                        ),
                        const SizedBox(width: 8),
                        Expanded(
                          child: Text(
                            h,
                            style: TextStyle(fontSize: 13, color: palette.ink),
                          ),
                        ),
                      ],
                    ),
                  ),
                ),
                const SizedBox(height: 12),
                Divider(height: 1, color: palette.border),
                const SizedBox(height: 12),
                Text(
                  'Jadwal Perjalanan',
                  style: TextStyle(
                    fontSize: 15,
                    fontWeight: FontWeight.w700,
                    color: palette.ink,
                  ),
                ),
                const SizedBox(height: 8),
                ...pkg.itinerary.map(
                  (it) => Padding(
                    padding: const EdgeInsets.only(bottom: 8),
                    child: Row(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Container(
                          padding: const EdgeInsets.symmetric(
                            horizontal: 7,
                            vertical: 2,
                          ),
                          decoration: BoxDecoration(
                            color: palette.accentBg,
                            borderRadius: BorderRadius.circular(6),
                          ),
                          child: Text(
                            'H${it.day} ${it.time}',
                            style: TextStyle(
                              fontSize: 11.5,
                              fontWeight: FontWeight.w700,
                              color: palette.accent,
                              fontFeatures: const [
                                FontFeature.tabularFigures(),
                              ],
                            ),
                          ),
                        ),
                        const SizedBox(width: 10),
                        Expanded(
                          child: Text(
                            it.activity,
                            style: TextStyle(fontSize: 13, color: palette.ink),
                          ),
                        ),
                      ],
                    ),
                  ),
                ),
              ],
            );
          },
        );
      },
    );
  }

  void _openSpkAssistant(BuildContext context) {
    showModalBottomSheet<void>(
      context: context,
      isScrollControlled: true,
      showDragHandle: false,
      backgroundColor: Colors.transparent,
      builder: (_) => SpkAssistantSheet(viewModel: widget.viewModel),
    );
  }

  void _openPriceSheet(
    BuildContext context,
    BundlePriceSummary summary,
    HomestayUpgradeOption option,
  ) {
    HapticFeedback.selectionClick();
    showModalBottomSheet<void>(
      context: context,
      builder: (ctx) {
        return Padding(
          padding: const EdgeInsets.fromLTRB(16, 4, 16, 24),
          child: SingleChildScrollView(
            child: _PriceBreakdownCard(
              summary: summary,
              option: option,
              embedded: true,
            ),
          ),
        );
      },
    );
  }

  void _openDiscountRulesSheet(BuildContext context) {
    final palette = NusantaraColors.of(context);
    showModalBottomSheet<void>(
      context: context,
      isScrollControlled: true,
      builder: (ctx) {
        return SingleChildScrollView(
          padding: const EdgeInsets.fromLTRB(16, 4, 16, 24),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              Text(
                'Aturan Potongan Bundling',
                style: TextStyle(
                  fontSize: 17,
                  fontWeight: FontWeight.w800,
                  color: palette.ink,
                ),
              ),
              const SizedBox(height: 10),
              _ruleRow(
                palette,
                'Diskon Rombongan 5%',
                'Otomatis memotong 5% biaya paket wisata untuk 6 hingga 9 peserta.',
              ),
              const SizedBox(height: 8),
              _ruleRow(
                palette,
                'Diskon Rombongan 10%',
                'Otomatis memotong 10% biaya paket wisata untuk 10 peserta atau lebih.',
              ),
              const SizedBox(height: 8),
              _ruleRow(
                palette,
                'Potongan 5% Biaya Upgrade Kamar',
                'Otomatis memotong 5% dari total biaya upgrade kamar Deluxe, Glamping, atau Eco Villa.',
              ),
              const SizedBox(height: 14),
              FilledButton(
                style: FilledButton.styleFrom(
                  backgroundColor: palette.accent,
                  foregroundColor: Colors.white,
                  minimumSize: const Size(0, 48),
                ),
                onPressed: () => Navigator.of(ctx).pop(),
                child: const Text('Mengerti'),
              ),
            ],
          ),
        );
      },
    );
  }

  Widget _ruleRow(NusantaraColors palette, String title, String subtitle) {
    return Container(
      padding: const EdgeInsets.all(11),
      decoration: BoxDecoration(
        color: palette.surfaceAlt,
        borderRadius: BorderRadius.circular(10),
        border: Border.all(color: palette.border),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(
            title,
            style: TextStyle(
              fontSize: 13.5,
              fontWeight: FontWeight.w700,
              color: palette.accent,
            ),
          ),
          const SizedBox(height: 2),
          Text(
            subtitle,
            style: TextStyle(fontSize: 12.5, color: palette.muted),
          ),
        ],
      ),
    );
  }

  void _openCompareSheet(
    BuildContext context,
    RankedHomestayOption current,
    RankedHomestayOption candidate,
  ) {
    final palette = NusantaraColors.of(context);
    showModalBottomSheet<void>(
      context: context,
      isScrollControlled: true,
      builder: (ctx) {
        final curOpt = current.option;
        final canOpt = candidate.option;
        return Padding(
          padding: const EdgeInsets.fromLTRB(16, 4, 16, 24),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              Text(
                'Bandingkan Penginapan',
                style: TextStyle(
                  fontSize: 17,
                  fontWeight: FontWeight.w700,
                  color: palette.ink,
                ),
              ),
              const SizedBox(height: 12),
              Row(
                children: [
                  const Expanded(flex: 2, child: SizedBox.shrink()),
                  Expanded(
                    flex: 3,
                    child: Text(
                      curOpt.accommodationName,
                      style: TextStyle(
                        fontSize: 13,
                        fontWeight: FontWeight.w700,
                        color: palette.ink,
                      ),
                    ),
                  ),
                  const SizedBox(width: 8),
                  Expanded(
                    flex: 3,
                    child: Text(
                      canOpt.accommodationName,
                      style: TextStyle(
                        fontSize: 13,
                        fontWeight: FontWeight.w700,
                        color: palette.accent,
                      ),
                    ),
                  ),
                ],
              ),
              Divider(height: 16, color: palette.border),
              _compareRow(
                'Upgrade/mlm',
                curOpt.upgradeSurchargePerNight == 0
                    ? 'Termasuk'
                    : '+${formatRupiah(curOpt.upgradeSurchargePerNight)}',
                canOpt.upgradeSurchargePerNight == 0
                    ? 'Termasuk'
                    : '+${formatRupiah(canOpt.upgradeSurchargePerNight)}',
                palette,
              ),
              _compareRow(
                'Kenyamanan',
                '${curOpt.comfortScore}/10',
                '${canOpt.comfortScore}/10',
                palette,
              ),
              _compareRow(
                'Rating',
                curOpt.ratingAvg.toStringAsFixed(2),
                canOpt.ratingAvg.toStringAsFixed(2),
                palette,
              ),
              _compareRow(
                'Jarak',
                '${curOpt.distanceKm.toStringAsFixed(1)} km',
                '${canOpt.distanceKm.toStringAsFixed(1)} km',
                palette,
              ),
              _compareRow(
                'Stok',
                '${curOpt.availableStock} kmr',
                '${canOpt.availableStock} kmr',
                palette,
              ),
              _compareRow(
                'Skor SAW',
                current.sawScore.toStringAsFixed(4),
                candidate.sawScore.toStringAsFixed(4),
                palette,
              ),
              const SizedBox(height: 14),
              FilledButton(
                style: FilledButton.styleFrom(
                  backgroundColor: palette.accent,
                  foregroundColor: Colors.white,
                  minimumSize: const Size(0, 48),
                ),
                onPressed: () {
                  HapticFeedback.lightImpact();
                  widget.viewModel.selectOption(canOpt.optionId);
                  Navigator.of(ctx).pop();
                },
                child: Text('Pilih ${canOpt.accommodationName}'),
              ),
            ],
          ),
        );
      },
    );
  }

  Widget _compareRow(
    String label,
    String leftVal,
    String rightVal,
    NusantaraColors palette,
  ) {
    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 6),
      child: Row(
        children: [
          Expanded(
            flex: 2,
            child: Text(
              label,
              style: TextStyle(fontSize: 12.5, color: palette.muted),
            ),
          ),
          Expanded(
            flex: 3,
            child: Text(
              leftVal,
              style: TextStyle(
                fontSize: 13,
                fontWeight: FontWeight.w600,
                color: palette.ink,
                fontFeatures: const [FontFeature.tabularFigures()],
              ),
            ),
          ),
          const SizedBox(width: 8),
          Expanded(
            flex: 3,
            child: Text(
              rightVal,
              style: TextStyle(
                fontSize: 13,
                fontWeight: FontWeight.w700,
                color: palette.ink,
                fontFeatures: const [FontFeature.tabularFigures()],
              ),
            ),
          ),
        ],
      ),
    );
  }

  void _saveBundle(BuildContext context) {
    HapticFeedback.mediumImpact();
    final record = widget.viewModel.saveCurrentBundle();
    if (record == null) return;
    final messenger = ScaffoldMessenger.of(context);
    messenger.clearSnackBars();
    messenger.showSnackBar(
      SnackBar(
        duration: const Duration(seconds: 3),
        content: Text(
          'Bundling tersimpan (${record.bookingCode}): ${record.accommodationName}, Total ${formatRupiah(record.grandTotal)}',
        ),
        action: SnackBarAction(
          label: 'Lihat Riwayat',
          onPressed: () => showSavedHistorySheet(context, widget.viewModel),
        ),
      ),
    );
  }
}

class _QuickConfigPill extends StatelessWidget {
  const _QuickConfigPill({
    required this.icon,
    required this.label,
    required this.onTap,
    this.badge,
    this.highlighted = false,
  });

  final IconData icon;
  final String label;
  final VoidCallback onTap;
  final String? badge;
  final bool highlighted;

  @override
  Widget build(BuildContext context) {
    final palette = NusantaraColors.of(context);
    return Material(
      color: highlighted ? palette.accentBg : palette.surface,
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(10),
        side: BorderSide(color: highlighted ? palette.accent : palette.border),
      ),
      child: InkWell(
        borderRadius: BorderRadius.circular(10),
        onTap: onTap,
        child: ConstrainedBox(
          constraints: const BoxConstraints(minHeight: 48),
          child: Padding(
            padding: const EdgeInsets.symmetric(horizontal: 9, vertical: 8),
            child: Row(
              mainAxisSize: MainAxisSize.min,
              children: [
                Icon(
                  icon,
                  size: 15,
                  color: highlighted ? palette.accent : palette.muted,
                ),
                const SizedBox(width: 4),
                Text(
                  label,
                  style: TextStyle(
                    fontSize: 12.5,
                    fontWeight: FontWeight.w700,
                    color: highlighted ? palette.accent : palette.ink,
                  ),
                ),
                if (badge != null) ...[
                  const SizedBox(width: 5),
                  Container(
                    padding: const EdgeInsets.symmetric(
                      horizontal: 5,
                      vertical: 2,
                    ),
                    decoration: BoxDecoration(
                      color: palette.savingsBg,
                      borderRadius: BorderRadius.circular(6),
                    ),
                    child: Text(
                      badge!,
                      style: TextStyle(
                        fontSize: 10,
                        fontWeight: FontWeight.w700,
                        color: palette.savings,
                      ),
                    ),
                  ),
                ],
                const SizedBox(width: 2),
                Icon(
                  Icons.arrow_drop_down,
                  size: 16,
                  color: highlighted ? palette.accent : palette.muted,
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}

class _CompactStayCard extends StatelessWidget {
  const _CompactStayCard({
    required this.ranked,
    required this.nights,
    required this.roomsNeeded,
    required this.enoughStock,
    required this.isSelected,
    required this.showSpkBadge,
    required this.onTap,
    this.contributions,
    this.onCompare,
  });

  final RankedHomestayOption ranked;
  final int nights;
  final int roomsNeeded;
  final bool enoughStock;
  final bool isSelected;
  final bool showSpkBadge;
  final VoidCallback onTap;
  final List<double>? contributions;
  final VoidCallback? onCompare;

  @override
  Widget build(BuildContext context) {
    final palette = NusantaraColors.of(context);
    final opt = ranked.option;
    final priceText = opt.upgradeSurchargePerNight == 0
        ? 'Termasuk paket'
        : '+${formatRupiah(opt.upgradeSurchargePerNight)}/mlm';
    final lowStock = enoughStock && opt.availableStock <= 3;

    return Container(
      decoration: BoxDecoration(
        color: isSelected ? palette.selectedBg : palette.surface,
        borderRadius: BorderRadius.circular(14),
        border: Border.all(
          color: isSelected ? palette.selectedBorder : palette.border,
          width: isSelected ? 1.8 : 1,
        ),
      ),
      clipBehavior: Clip.antiAlias,
      child: Material(
        color: Colors.transparent,
        child: InkWell(
          onTap: onTap,
          child: IntrinsicHeight(
            child: Row(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                SizedBox(
                  width: 104,
                  child: Image.asset(
                    PackageBundleRepository.imageForTier(opt.tier),
                    fit: BoxFit.cover,
                  ),
                ),
                Expanded(
                  child: Padding(
                    padding: const EdgeInsets.all(11),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Row(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Expanded(
                              child: Wrap(
                                spacing: 5,
                                runSpacing: 4,
                                children: [
                                  _tagPill(
                                    opt.tier.label,
                                    palette.surfaceAlt,
                                    palette.muted,
                                  ),
                                  if (!opt.isDefault &&
                                      opt.upgradeSurchargePerNight > 0)
                                    _tagPill(
                                      'Potongan upgrade 5%',
                                      palette.savingsBg,
                                      palette.savings,
                                    ),
                                  if (showSpkBadge)
                                    _tagPill(
                                      'SPK #1 · ${ranked.sawScore.toStringAsFixed(4)}',
                                      palette.accentBg,
                                      palette.accent,
                                    ),
                                ],
                              ),
                            ),
                            const SizedBox(width: 6),
                            Row(
                              mainAxisSize: MainAxisSize.min,
                              children: [
                                Icon(
                                  Icons.star_rounded,
                                  size: 15,
                                  color: palette.gold,
                                ),
                                Text(
                                  opt.ratingAvg.toStringAsFixed(2),
                                  style: TextStyle(
                                    fontSize: 12,
                                    fontWeight: FontWeight.w700,
                                    color: palette.ink,
                                    fontFeatures: const [
                                      FontFeature.tabularFigures(),
                                    ],
                                  ),
                                ),
                              ],
                            ),
                          ],
                        ),
                        const SizedBox(height: 4),
                        Text(
                          opt.accommodationName,
                          maxLines: 1,
                          overflow: TextOverflow.ellipsis,
                          style: TextStyle(
                            fontSize: 15,
                            fontWeight: FontWeight.w700,
                            color: palette.ink,
                          ),
                        ),
                        const SizedBox(height: 2),
                        Text(
                          '${opt.roomName} · ${opt.distanceKm.toStringAsFixed(1)} km · ${enoughStock ? (lowStock ? 'Sisa ${opt.availableStock} kmr' : 'Stok ${opt.availableStock}') : 'Stok kurang (${opt.availableStock}/$roomsNeeded)'}',
                          style: TextStyle(
                            fontSize: 12,
                            color: !enoughStock
                                ? Theme.of(context).colorScheme.error
                                : lowStock
                                ? palette.amber
                                : palette.muted,
                            fontWeight: lowStock || !enoughStock
                                ? FontWeight.w600
                                : FontWeight.w400,
                          ),
                        ),
                        const SizedBox(height: 3),
                        Text(
                          opt.facilities.join(' · '),
                          maxLines: 1,
                          overflow: TextOverflow.ellipsis,
                          style: TextStyle(
                            fontSize: 11.5,
                            color: palette.muted,
                          ),
                        ),
                        if (contributions != null &&
                            contributions!.isNotEmpty) ...[
                          const SizedBox(height: 6),
                          _StayMiniScoreBar(
                            contributions: contributions!,
                            paletteColors: palette.criteriaPalette,
                            trackColor: palette.surfaceAlt,
                          ),
                        ],
                        const SizedBox(height: 8),
                        Divider(height: 1, color: palette.border),
                        const SizedBox(height: 8),
                        Wrap(
                          alignment: WrapAlignment.spaceBetween,
                          crossAxisAlignment: WrapCrossAlignment.center,
                          spacing: 8,
                          runSpacing: 6,
                          children: [
                            Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                Text(
                                  priceText,
                                  style: TextStyle(
                                    fontWeight: FontWeight.w800,
                                    fontSize: 14,
                                    color: palette.ink,
                                    fontFeatures: const [
                                      FontFeature.tabularFigures(),
                                    ],
                                  ),
                                ),
                                Text(
                                  '$roomsNeeded kmr x $nights mlm',
                                  style: TextStyle(
                                    fontSize: 11,
                                    color: palette.muted,
                                  ),
                                ),
                              ],
                            ),
                            Row(
                              mainAxisSize: MainAxisSize.min,
                              children: [
                                if (onCompare != null) ...[
                                  TextButton(
                                    style: TextButton.styleFrom(
                                      minimumSize: const Size(0, 36),
                                      tapTargetSize:
                                          MaterialTapTargetSize.padded,
                                      padding: const EdgeInsets.symmetric(
                                        horizontal: 8,
                                        vertical: 4,
                                      ),
                                    ),
                                    onPressed: onCompare,
                                    child: Text(
                                      'Banding',
                                      style: TextStyle(
                                        fontSize: 12,
                                        fontWeight: FontWeight.w600,
                                        color: palette.muted,
                                      ),
                                    ),
                                  ),
                                  const SizedBox(width: 4),
                                ],
                                Container(
                                  padding: const EdgeInsets.symmetric(
                                    horizontal: 11,
                                    vertical: 6,
                                  ),
                                  decoration: BoxDecoration(
                                    color: isSelected
                                        ? palette.accent
                                        : palette.accentBg,
                                    borderRadius: BorderRadius.circular(999),
                                  ),
                                  child: Text(
                                    isSelected ? '✓ Dipilih' : 'Pilih',
                                    style: TextStyle(
                                      fontWeight: FontWeight.w700,
                                      fontSize: 12,
                                      color: isSelected
                                          ? Colors.white
                                          : palette.accent,
                                    ),
                                  ),
                                ),
                              ],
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
      ),
    );
  }

  Widget _tagPill(String label, Color bg, Color fg) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 7, vertical: 2),
      decoration: BoxDecoration(
        color: bg,
        borderRadius: BorderRadius.circular(6),
      ),
      child: Text(
        label,
        style: TextStyle(
          fontSize: 10.5,
          fontWeight: FontWeight.w700,
          color: fg,
        ),
      ),
    );
  }
}

class _PriceBreakdownCard extends StatelessWidget {
  const _PriceBreakdownCard({
    required this.summary,
    required this.option,
    this.embedded = false,
  });

  final BundlePriceSummary summary;
  final HomestayUpgradeOption option;
  final bool embedded;

  @override
  Widget build(BuildContext context) {
    final palette = NusantaraColors.of(context);
    final content = Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      mainAxisSize: MainAxisSize.min,
      children: [
        Text(
          'Rincian Biaya Bundling',
          style: TextStyle(
            fontSize: 15.5,
            fontWeight: FontWeight.w700,
            color: palette.ink,
          ),
        ),
        const SizedBox(height: 10),
        _line(
          'Paket (${summary.pax} pax x ${formatRupiah(summary.unitPackagePrice)})',
          formatRupiah(summary.basePackageSubtotal),
          palette: palette,
        ),
        if (summary.paxDiscount > 0)
          _line(
            'Diskon Rombongan (${(summary.paxDiscountRate * 100).round()}%)',
            formatRupiah(-summary.paxDiscount),
            palette: palette,
            isSavings: true,
          ),
        _line(
          'Upgrade ${option.accommodationName} (${summary.roomsNeeded} kmr x ${summary.nights} mlm)',
          formatRupiah(summary.upgradeSubtotal),
          palette: palette,
        ),
        if (summary.upgradeBundleDiscount > 0)
          _line(
            'Potongan 5% biaya upgrade kamar',
            formatRupiah(-summary.upgradeBundleDiscount),
            palette: palette,
            isSavings: true,
          ),
        Divider(height: 18, color: palette.border),
        Row(
          mainAxisAlignment: MainAxisAlignment.spaceBetween,
          children: [
            Expanded(
              child: Text(
                'Estimasi (${formatRupiah(summary.perPaxEstimate)}/pax)',
                style: TextStyle(fontSize: 12.5, color: palette.muted),
              ),
            ),
            const SizedBox(width: 8),
            Text(
              formatRupiah(summary.grandTotal),
              style: TextStyle(
                fontSize: 17,
                fontWeight: FontWeight.w800,
                color: palette.accent,
                fontFeatures: const [FontFeature.tabularFigures()],
              ),
            ),
          ],
        ),
      ],
    );

    if (embedded) {
      return content;
    }

    return Container(
      decoration: BoxDecoration(
        color: palette.surface,
        borderRadius: BorderRadius.circular(14),
        border: Border.all(color: palette.border),
      ),
      clipBehavior: Clip.antiAlias,
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Container(
            padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 11),
            color: palette.accent,
            child: Row(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: [
                const Expanded(
                  child: Text(
                    'Ringkasan Boarding Bundling',
                    style: TextStyle(
                      fontSize: 13.5,
                      fontWeight: FontWeight.w800,
                      color: Colors.white,
                    ),
                  ),
                ),
                Container(
                  padding: const EdgeInsets.symmetric(
                    horizontal: 8,
                    vertical: 3,
                  ),
                  decoration: BoxDecoration(
                    color: palette.gold,
                    borderRadius: BorderRadius.circular(6),
                  ),
                  child: Text(
                    option.tier.label,
                    style: TextStyle(
                      fontSize: 11,
                      fontWeight: FontWeight.w800,
                      color: palette.ink,
                    ),
                  ),
                ),
              ],
            ),
          ),
          Padding(padding: const EdgeInsets.all(14), child: content),
        ],
      ),
    );
  }

  Widget _line(
    String label,
    String val, {
    required NusantaraColors palette,
    bool isSavings = false,
  }) {
    return Padding(
      padding: const EdgeInsets.only(bottom: 5),
      child: Row(
        mainAxisAlignment: MainAxisAlignment.spaceBetween,
        children: [
          Expanded(
            child: Text(
              label,
              style: TextStyle(
                fontSize: 13,
                color: isSavings ? palette.savings : palette.muted,
              ),
            ),
          ),
          Text(
            val,
            style: TextStyle(
              fontSize: 13,
              fontWeight: FontWeight.w600,
              color: isSavings ? palette.savings : palette.ink,
              fontFeatures: const [FontFeature.tabularFigures()],
            ),
          ),
        ],
      ),
    );
  }
}

class _PaxDiscountMeterCard extends StatelessWidget {
  const _PaxDiscountMeterCard({required this.pax, required this.onInfoTap});

  final int pax;
  final VoidCallback onInfoTap;

  @override
  Widget build(BuildContext context) {
    final palette = NusantaraColors.of(context);
    final progress = (pax / 10).clamp(0.0, 1.0);
    final fillColor = pax >= 10
        ? palette.gold
        : pax >= 6
        ? palette.savings
        : palette.accent;
    final message = pax >= 10
        ? 'Diskon rombongan maksimal 10% aktif.'
        : pax >= 6
        ? 'Diskon 5% aktif! +${10 - pax} pax untuk 10%.'
        : 'Tambah ${6 - pax} pax lagi untuk diskon 5%.';

    return Container(
      padding: const EdgeInsets.fromLTRB(12, 9, 8, 9),
      decoration: BoxDecoration(
        color: palette.surface,
        borderRadius: BorderRadius.circular(12),
        border: Border.all(color: palette.border),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          ClipRRect(
            borderRadius: BorderRadius.circular(999),
            child: LinearProgressIndicator(
              value: progress,
              minHeight: 6,
              backgroundColor: palette.surfaceAlt,
              valueColor: AlwaysStoppedAnimation<Color>(fillColor),
            ),
          ),
          const SizedBox(height: 6),
          Row(
            children: [
              Expanded(
                child: Text(
                  message,
                  style: TextStyle(
                    fontSize: 12,
                    fontWeight: FontWeight.w600,
                    color: palette.ink,
                  ),
                ),
              ),
              TextButton(
                style: TextButton.styleFrom(
                  foregroundColor: palette.accent,
                  minimumSize: const Size(0, 36),
                  tapTargetSize: MaterialTapTargetSize.padded,
                  padding: const EdgeInsets.symmetric(horizontal: 10),
                ),
                onPressed: onInfoTap,
                child: const Text(
                  'Aturan Diskon',
                  style: TextStyle(fontSize: 12, fontWeight: FontWeight.w700),
                ),
              ),
            ],
          ),
        ],
      ),
    );
  }
}

class _StayMiniScoreBar extends StatelessWidget {
  const _StayMiniScoreBar({
    required this.contributions,
    required this.paletteColors,
    required this.trackColor,
  });

  final List<double> contributions;
  final List<Color> paletteColors;
  final Color trackColor;

  @override
  Widget build(BuildContext context) {
    final flexes = contributions
        .map((c) => (c.clamp(0.0, 1.0) * 1000).round())
        .toList();
    final usedFlex = flexes.fold<int>(0, (a, b) => a + b);
    final remFlex = (1000 - usedFlex).clamp(0, 1000);

    return ClipRRect(
      borderRadius: BorderRadius.circular(999),
      child: Container(
        height: 5,
        width: double.infinity,
        color: trackColor,
        child: Row(
          children: [
            for (var i = 0; i < flexes.length && i < paletteColors.length; i++)
              if (flexes[i] > 0)
                Expanded(
                  flex: flexes[i],
                  child: Container(color: paletteColors[i]),
                ),
            if (remFlex > 0) Spacer(flex: remFlex),
          ],
        ),
      ),
    );
  }
}
