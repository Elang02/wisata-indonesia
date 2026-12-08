import 'package:flutter/services.dart';
import 'package:material_ui/material_ui.dart';

import '../../../../domain/models/homestay_bundle_model.dart';
import '../../../core/app_theme.dart';
import '../view_models/bundling_view_model.dart';

class AgencyPortalScreen extends StatefulWidget {
  const AgencyPortalScreen({super.key, required this.viewModel});

  final BundlingViewModel viewModel;

  @override
  State<AgencyPortalScreen> createState() => _AgencyPortalScreenState();
}

class _AgencyPortalScreenState extends State<AgencyPortalScreen> {
  late String _packageId;

  @override
  void initState() {
    super.initState();
    _packageId = widget.viewModel.allPackages.first.packageId;
  }

  @override
  Widget build(BuildContext context) {
    return ListenableBuilder(
      listenable: widget.viewModel,
      builder: (context, _) {
        final vm = widget.viewModel;
        final palette = NusantaraColors.of(context);
        final pkg = vm.allPackages.firstWhere(
          (p) => p.packageId == _packageId,
          orElse: () => vm.allPackages.first,
        );
        final rankedList = vm.rankedForPackage(pkg.packageId);
        final rankedMap = {for (final r in rankedList) r.option.optionId: r};
        final activeOpts = pkg.options.where((o) => o.isActive).toList();
        final totalStock = activeOpts.fold<int>(
          0,
          (sum, o) => sum + o.availableStock,
        );
        final avgRating = activeOpts.isEmpty
            ? 0.0
            : activeOpts.fold<double>(0.0, (s, o) => s + o.ratingAvg) /
                  activeOpts.length;
        final topRanked = rankedList.isNotEmpty ? rankedList.first : null;

        return Scaffold(
          appBar: AppBar(
            backgroundColor: palette.accent,
            foregroundColor: Colors.white,
            titleSpacing: 16,
            title: const Text(
              'Portal Agen Tur',
              style: TextStyle(
                fontSize: 18,
                fontWeight: FontWeight.w800,
                color: Colors.white,
              ),
            ),
            actions: [
              TextButton(
                style: TextButton.styleFrom(
                  foregroundColor: palette.gold,
                  minimumSize: const Size(0, 48),
                ),
                onPressed: () {
                  HapticFeedback.lightImpact();
                  vm.resetAgencyData();
                  ScaffoldMessenger.of(context).showSnackBar(
                    const SnackBar(
                      content: Text('Data penginapan dikembalikan ke awal.'),
                    ),
                  );
                },
                child: const Text(
                  'Reset Data',
                  style: TextStyle(fontWeight: FontWeight.w700),
                ),
              ),
            ],
          ),
          floatingActionButton: FloatingActionButton.extended(
            backgroundColor: palette.gold,
            foregroundColor: palette.ink,
            onPressed: () {
              HapticFeedback.selectionClick();
              _openAddOptionSheet(context, pkg);
            },
            icon: const Icon(Icons.add),
            label: const Text(
              'Tambah Opsi',
              style: TextStyle(fontWeight: FontWeight.w800),
            ),
          ),
          body: ListView(
            padding: const EdgeInsets.fromLTRB(16, 16, 16, 108),
            children: [
              DropdownButtonFormField<String>(
                initialValue: pkg.packageId,
                isExpanded: true,
                decoration: InputDecoration(
                  labelText: 'Pilih Paket Wisata',
                  border: const OutlineInputBorder(),
                  filled: true,
                  fillColor: palette.surface,
                ),
                items: vm.allPackages
                    .map(
                      (p) => DropdownMenuItem<String>(
                        value: p.packageId,
                        child: Text(p.title, overflow: TextOverflow.ellipsis),
                      ),
                    )
                    .toList(),
                onChanged: (v) {
                  if (v != null) {
                    HapticFeedback.selectionClick();
                    setState(() => _packageId = v);
                  }
                },
              ),
              const SizedBox(height: 12),
              IntrinsicHeight(
                child: Row(
                  crossAxisAlignment: CrossAxisAlignment.stretch,
                  children: [
                    Expanded(
                      child: _kpiTile(
                        palette: palette,
                        label: 'Opsi Aktif',
                        value: '${activeOpts.length} / ${pkg.options.length}',
                        subtitle: 'Di katalog paket',
                      ),
                    ),
                    const SizedBox(width: 10),
                    Expanded(
                      child: _kpiTile(
                        palette: palette,
                        label: 'Total Stok',
                        value: '$totalStock kmr',
                        subtitle: 'Siap dibundling',
                      ),
                    ),
                  ],
                ),
              ),
              const SizedBox(height: 10),
              IntrinsicHeight(
                child: Row(
                  crossAxisAlignment: CrossAxisAlignment.stretch,
                  children: [
                    Expanded(
                      child: _kpiTile(
                        palette: palette,
                        label: 'Juara SPK #1',
                        value: topRanked?.option.accommodationName ?? '-',
                        subtitle: topRanked != null
                            ? 'SAW ${topRanked.sawScore.toStringAsFixed(4)}'
                            : 'Tidak ada aktif',
                        highlight: true,
                      ),
                    ),
                    const SizedBox(width: 10),
                    Expanded(
                      child: _kpiTile(
                        palette: palette,
                        label: 'Rata-rata Rating',
                        value: '${avgRating.toStringAsFixed(2)} / 5.0',
                        subtitle: pkg.region,
                      ),
                    ),
                  ],
                ),
              ),
              const SizedBox(height: 16),
              ...pkg.options.map((opt) {
                final spk = rankedMap[opt.optionId];
                return Card(
                  margin: const EdgeInsets.only(bottom: 12),
                  child: Padding(
                    padding: const EdgeInsets.all(14),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Row(
                          children: [
                            Expanded(
                              child: Column(
                                crossAxisAlignment: CrossAxisAlignment.start,
                                children: [
                                  Text(
                                    opt.accommodationName,
                                    style: TextStyle(
                                      fontSize: 15.5,
                                      fontWeight: FontWeight.w700,
                                      color: palette.ink,
                                    ),
                                  ),
                                  Text(
                                    '${opt.roomName} · ${opt.tier.label}',
                                    style: TextStyle(
                                      fontSize: 12.5,
                                      color: palette.muted,
                                    ),
                                  ),
                                ],
                              ),
                            ),
                            Switch(
                              value: opt.isActive,
                              onChanged: (val) {
                                HapticFeedback.selectionClick();
                                vm.toggleOptionActive(
                                  pkg.packageId,
                                  opt.optionId,
                                  val,
                                );
                              },
                            ),
                          ],
                        ),
                        const SizedBox(height: 10),
                        Wrap(
                          spacing: 12,
                          runSpacing: 6,
                          crossAxisAlignment: WrapCrossAlignment.center,
                          children: [
                            Container(
                              padding: const EdgeInsets.symmetric(
                                horizontal: 9,
                                vertical: 4,
                              ),
                              decoration: BoxDecoration(
                                color: palette.accentBg,
                                borderRadius: BorderRadius.circular(8),
                              ),
                              child: Text(
                                opt.isActive && spk != null
                                    ? 'SAW: ${spk.sawScore.toStringAsFixed(4)} (#${spk.sawRank})'
                                    : 'Nonaktif',
                                style: TextStyle(
                                  fontSize: 12.5,
                                  fontWeight: FontWeight.w700,
                                  color: palette.accent,
                                  fontFeatures: const [
                                    FontFeature.tabularFigures(),
                                  ],
                                ),
                              ),
                            ),
                            Text(
                              'Surcharge: ${formatRupiah(opt.upgradeSurchargePerNight)}/mlm',
                              style: TextStyle(
                                fontSize: 13,
                                color: palette.ink,
                                fontFeatures: const [
                                  FontFeature.tabularFigures(),
                                ],
                              ),
                            ),
                          ],
                        ),
                        const SizedBox(height: 12),
                        Divider(height: 1, color: palette.border),
                        const SizedBox(height: 10),
                        Wrap(
                          alignment: WrapAlignment.spaceBetween,
                          crossAxisAlignment: WrapCrossAlignment.center,
                          spacing: 10,
                          runSpacing: 8,
                          children: [
                            Row(
                              mainAxisSize: MainAxisSize.min,
                              children: [
                                Text(
                                  'Stok:',
                                  style: TextStyle(
                                    fontSize: 13,
                                    color: palette.muted,
                                  ),
                                ),
                                const SizedBox(width: 8),
                                IconButton.outlined(
                                  tooltip:
                                      'Kurangi stok ${opt.accommodationName}',
                                  constraints: const BoxConstraints(
                                    minWidth: 48,
                                    minHeight: 48,
                                  ),
                                  onPressed: opt.availableStock > 0
                                      ? () {
                                          HapticFeedback.lightImpact();
                                          vm.updateOptionPricingAndStock(
                                            packageId: pkg.packageId,
                                            optionId: opt.optionId,
                                            surchargePerNight:
                                                opt.upgradeSurchargePerNight,
                                            availableStock:
                                                opt.availableStock - 1,
                                          );
                                        }
                                      : null,
                                  icon: const Icon(Icons.remove, size: 18),
                                ),
                                Padding(
                                  padding: const EdgeInsets.symmetric(
                                    horizontal: 10,
                                  ),
                                  child: Text(
                                    '${opt.availableStock} kmr',
                                    style: TextStyle(
                                      fontSize: 13,
                                      fontWeight: FontWeight.w700,
                                      color: palette.ink,
                                      fontFeatures: const [
                                        FontFeature.tabularFigures(),
                                      ],
                                    ),
                                  ),
                                ),
                                IconButton.outlined(
                                  tooltip:
                                      'Tambah stok ${opt.accommodationName}',
                                  constraints: const BoxConstraints(
                                    minWidth: 48,
                                    minHeight: 48,
                                  ),
                                  onPressed: opt.availableStock < 20
                                      ? () {
                                          HapticFeedback.lightImpact();
                                          vm.updateOptionPricingAndStock(
                                            packageId: pkg.packageId,
                                            optionId: opt.optionId,
                                            surchargePerNight:
                                                opt.upgradeSurchargePerNight,
                                            availableStock:
                                                opt.availableStock + 1,
                                          );
                                        }
                                      : null,
                                  icon: const Icon(Icons.add, size: 18),
                                ),
                              ],
                            ),
                            OutlinedButton.icon(
                              style: OutlinedButton.styleFrom(
                                minimumSize: const Size(0, 48),
                              ),
                              onPressed: () {
                                HapticFeedback.selectionClick();
                                _openEditRateSheet(context, pkg, opt);
                              },
                              icon: const Icon(Icons.tune_outlined, size: 17),
                              label: const Text('Atur Tarif'),
                            ),
                          ],
                        ),
                      ],
                    ),
                  ),
                );
              }),
            ],
          ),
        );
      },
    );
  }

  void _openEditRateSheet(
    BuildContext context,
    TourPackageBundle pkg,
    HomestayUpgradeOption opt,
  ) {
    final palette = NusantaraColors.of(context);
    var draftSurcharge = opt.upgradeSurchargePerNight.toDouble().clamp(
      0.0,
      1500000.0,
    );

    showModalBottomSheet<void>(
      context: context,
      isScrollControlled: true,
      builder: (ctx) {
        return StatefulBuilder(
          builder: (ctx, setModalState) {
            final rounded = ((draftSurcharge / 25000).round() * 25000);
            return Padding(
              padding: EdgeInsets.fromLTRB(
                16,
                6,
                16,
                MediaQuery.of(ctx).viewInsets.bottom + 24,
              ),
              child: Column(
                mainAxisSize: MainAxisSize.min,
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  Text(
                    'Atur Surcharge · ${opt.accommodationName}',
                    style: TextStyle(
                      fontSize: 17,
                      fontWeight: FontWeight.w700,
                      color: palette.ink,
                    ),
                  ),
                  const SizedBox(height: 4),
                  Text(
                    'Perubahan tarif langsung menghitung ulang peringkat SAW paket ini.',
                    style: TextStyle(fontSize: 12.5, color: palette.muted),
                  ),
                  const SizedBox(height: 16),
                  Text(
                    formatRupiah(rounded),
                    textAlign: TextAlign.center,
                    style: TextStyle(
                      fontSize: 22,
                      fontWeight: FontWeight.w800,
                      color: palette.accent,
                      fontFeatures: const [FontFeature.tabularFigures()],
                    ),
                  ),
                  Slider(
                    value: rounded.toDouble(),
                    min: 0,
                    max: 1500000,
                    divisions: 60,
                    onChanged: (v) => setModalState(() => draftSurcharge = v),
                  ),
                  const SizedBox(height: 12),
                  FilledButton(
                    style: FilledButton.styleFrom(
                      backgroundColor: palette.gold,
                      foregroundColor: palette.ink,
                      minimumSize: const Size(0, 48),
                    ),
                    onPressed: () {
                      HapticFeedback.lightImpact();
                      widget.viewModel.updateOptionPricingAndStock(
                        packageId: pkg.packageId,
                        optionId: opt.optionId,
                        surchargePerNight: rounded,
                        availableStock: opt.availableStock,
                      );
                      Navigator.of(ctx).pop();
                    },
                    child: const Text(
                      'Terapkan Tarif Baru',
                      style: TextStyle(fontWeight: FontWeight.w800),
                    ),
                  ),
                ],
              ),
            );
          },
        );
      },
    );
  }

  void _openAddOptionSheet(BuildContext context, TourPackageBundle pkg) {
    final palette = NusantaraColors.of(context);
    final accCtrl = TextEditingController();
    final roomCtrl = TextEditingController();
    final surchargeCtrl = TextEditingController(text: '350000');
    final stockCtrl = TextEditingController(text: '4');
    var tier = AccommodationTier.glampingDome;

    showModalBottomSheet<void>(
      context: context,
      isScrollControlled: true,
      builder: (ctx) {
        return StatefulBuilder(
          builder: (ctx, setModalState) {
            return Padding(
              padding: EdgeInsets.fromLTRB(
                16,
                8,
                16,
                MediaQuery.of(ctx).viewInsets.bottom + 20,
              ),
              child: SingleChildScrollView(
                child: Column(
                  mainAxisSize: MainAxisSize.min,
                  crossAxisAlignment: CrossAxisAlignment.stretch,
                  children: [
                    Text(
                      'Tambah Opsi Penginapan Lokal',
                      style: TextStyle(
                        fontSize: 17,
                        fontWeight: FontWeight.w700,
                        color: palette.ink,
                      ),
                    ),
                    const SizedBox(height: 12),
                    TextField(
                      controller: accCtrl,
                      decoration: const InputDecoration(
                        labelText: 'Nama Penginapan',
                        border: OutlineInputBorder(),
                      ),
                    ),
                    const SizedBox(height: 10),
                    TextField(
                      controller: roomCtrl,
                      decoration: const InputDecoration(
                        labelText: 'Nama Tipe Kamar',
                        border: OutlineInputBorder(),
                      ),
                    ),
                    const SizedBox(height: 10),
                    DropdownButtonFormField<AccommodationTier>(
                      initialValue: tier,
                      isExpanded: true,
                      decoration: const InputDecoration(
                        labelText: 'Tier Penginapan',
                        border: OutlineInputBorder(),
                      ),
                      items: AccommodationTier.values
                          .map(
                            (t) => DropdownMenuItem<AccommodationTier>(
                              value: t,
                              child: Text(t.label),
                            ),
                          )
                          .toList(),
                      onChanged: (v) {
                        if (v != null) setModalState(() => tier = v);
                      },
                    ),
                    const SizedBox(height: 10),
                    Row(
                      children: [
                        Expanded(
                          child: TextField(
                            controller: surchargeCtrl,
                            keyboardType: TextInputType.number,
                            decoration: const InputDecoration(
                              labelText: 'Surcharge/Malam',
                              border: OutlineInputBorder(),
                            ),
                          ),
                        ),
                        const SizedBox(width: 10),
                        Expanded(
                          child: TextField(
                            controller: stockCtrl,
                            keyboardType: TextInputType.number,
                            decoration: const InputDecoration(
                              labelText: 'Stok Kamar',
                              border: OutlineInputBorder(),
                            ),
                          ),
                        ),
                      ],
                    ),
                    const SizedBox(height: 14),
                    FilledButton(
                      style: FilledButton.styleFrom(
                        backgroundColor: palette.gold,
                        foregroundColor: palette.ink,
                        minimumSize: const Size(0, 48),
                      ),
                      onPressed: () {
                        if (accCtrl.text.trim().isEmpty ||
                            roomCtrl.text.trim().isEmpty) {
                          return;
                        }
                        HapticFeedback.lightImpact();
                        widget.viewModel.addNewOption(
                          packageId: pkg.packageId,
                          accommodationName: accCtrl.text.trim(),
                          roomName: roomCtrl.text.trim(),
                          tier: tier,
                          surchargePerNight:
                              int.tryParse(surchargeCtrl.text.trim()) ?? 350000,
                          capacityPax: 2,
                          availableStock:
                              int.tryParse(stockCtrl.text.trim()) ?? 4,
                          comfortScore: 8.8,
                          ratingAvg: 4.75,
                          distanceKm: 0.8,
                          facilities: const [
                            'WiFi',
                            'Sarapan Lokal',
                            'Air Hangat',
                          ],
                        );
                        Navigator.of(ctx).pop();
                      },
                      child: const Text(
                        'Simpan ke Paket',
                        style: TextStyle(fontWeight: FontWeight.w800),
                      ),
                    ),
                  ],
                ),
              ),
            );
          },
        );
      },
    );
  }

  Widget _kpiTile({
    required NusantaraColors palette,
    required String label,
    required String value,
    required String subtitle,
    bool highlight = false,
  }) {
    return Container(
      padding: const EdgeInsets.all(12),
      decoration: BoxDecoration(
        color: highlight ? palette.accent : palette.surface,
        borderRadius: BorderRadius.circular(12),
        border: Border.all(color: highlight ? palette.accent : palette.border),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        mainAxisAlignment: MainAxisAlignment.spaceBetween,
        children: [
          Text(
            label,
            style: TextStyle(
              fontSize: 11.5,
              fontWeight: FontWeight.w600,
              color: highlight ? const Color(0xFFC2D4CC) : palette.muted,
            ),
          ),
          const SizedBox(height: 4),
          Text(
            value,
            maxLines: 2,
            overflow: TextOverflow.ellipsis,
            style: TextStyle(
              fontSize: 15.5,
              fontWeight: FontWeight.w800,
              height: 1.2,
              color: highlight ? palette.gold : palette.ink,
              fontFeatures: const [FontFeature.tabularFigures()],
            ),
          ),
          const SizedBox(height: 3),
          Text(
            subtitle,
            maxLines: 1,
            overflow: TextOverflow.ellipsis,
            style: TextStyle(
              fontSize: 11,
              color: highlight ? Colors.white : palette.muted,
            ),
          ),
        ],
      ),
    );
  }
}
