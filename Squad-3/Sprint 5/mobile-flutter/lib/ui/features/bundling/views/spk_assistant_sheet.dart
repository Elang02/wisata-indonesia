import 'package:flutter/services.dart';
import 'package:material_ui/material_ui.dart';

import '../../../../domain/models/homestay_bundle_model.dart';
import '../../../../domain/use_cases/spk_saw_use_case.dart';
import '../../../core/app_theme.dart';
import '../view_models/bundling_view_model.dart';

class SpkAssistantSheet extends StatefulWidget {
  const SpkAssistantSheet({super.key, required this.viewModel});

  final BundlingViewModel viewModel;

  @override
  State<SpkAssistantSheet> createState() => _SpkAssistantSheetState();
}

class _SpkAssistantSheetState extends State<SpkAssistantSheet> {
  bool _showWeights = false;
  bool _showMatrix = false;

  @override
  Widget build(BuildContext context) {
    return ListenableBuilder(
      listenable: widget.viewModel,
      builder: (context, _) {
        final vm = widget.viewModel;
        final palette = NusantaraColors.of(context);
        final ranked = vm.rankedOptions;
        final contributions = vm.criteriaContributions;
        final normWeights = vm.weights;
        final spearman = vm.spearmanCorrelation;
        final criteriaPalette = palette.criteriaPalette;

        return DraggableScrollableSheet(
          initialChildSize: 0.90,
          minChildSize: 0.55,
          maxChildSize: 0.96,
          expand: false,
          builder: (context, scrollController) {
            return Container(
              decoration: BoxDecoration(
                color: palette.surface,
                borderRadius: const BorderRadius.vertical(
                  top: Radius.circular(24),
                ),
              ),
              clipBehavior: Clip.antiAlias,
              child: Column(
                children: [
                  Container(
                    color: palette.accent,
                    child: Column(
                      children: [
                        const SizedBox(height: 10),
                        Container(
                          width: 36,
                          height: 4,
                          decoration: BoxDecoration(
                            color: const Color(0x4DFFFFFF),
                            borderRadius: BorderRadius.circular(999),
                          ),
                        ),
                        Padding(
                          padding: const EdgeInsets.fromLTRB(18, 10, 10, 12),
                          child: Row(
                            children: [
                              const Expanded(
                                child: Column(
                                  crossAxisAlignment: CrossAxisAlignment.start,
                                  children: [
                                    Text(
                                      'Asisten Rekomendasi SPK',
                                      style: TextStyle(
                                        fontSize: 18,
                                        fontWeight: FontWeight.w800,
                                        color: Colors.white,
                                      ),
                                    ),
                                    Text(
                                      'Perbandingan objektif metode SAW dan TOPSIS',
                                      style: TextStyle(
                                        fontSize: 12.5,
                                        color: Color(0xFFC2D4CC),
                                      ),
                                    ),
                                  ],
                                ),
                              ),
                              IconButton(
                                tooltip: 'Tutup',
                                constraints: const BoxConstraints(
                                  minWidth: 48,
                                  minHeight: 48,
                                ),
                                onPressed: () => Navigator.of(context).pop(),
                                icon: const Icon(
                                  Icons.close,
                                  color: Colors.white,
                                ),
                              ),
                            ],
                          ),
                        ),
                      ],
                    ),
                  ),
                  Expanded(
                    child: ListView(
                      controller: scrollController,
                      padding: const EdgeInsets.all(16),
                      children: [
                        Container(
                          padding: const EdgeInsets.all(14),
                          decoration: BoxDecoration(
                            color: palette.bg,
                            borderRadius: BorderRadius.circular(14),
                            border: Border.all(color: palette.border),
                          ),
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Wrap(
                                alignment: WrapAlignment.spaceBetween,
                                crossAxisAlignment: WrapCrossAlignment.center,
                                spacing: 8,
                                runSpacing: 4,
                                children: [
                                  Text(
                                    'Gaya Perjalanan',
                                    style: TextStyle(
                                      fontSize: 13.5,
                                      fontWeight: FontWeight.w700,
                                      color: palette.ink,
                                    ),
                                  ),
                                  TextButton.icon(
                                    style: TextButton.styleFrom(
                                      minimumSize: const Size(0, 48),
                                    ),
                                    onPressed: () {
                                      HapticFeedback.selectionClick();
                                      setState(
                                        () => _showWeights = !_showWeights,
                                      );
                                    },
                                    icon: Icon(
                                      _showWeights
                                          ? Icons.tune
                                          : Icons.tune_outlined,
                                      size: 16,
                                    ),
                                    label: Text(
                                      _showWeights
                                          ? 'Sembunyikan Bobot'
                                          : 'Atur Bobot Manual',
                                    ),
                                  ),
                                ],
                              ),
                              Wrap(
                                spacing: 8,
                                runSpacing: 6,
                                children: SpkPreferenceProfile.values.map((p) {
                                  final selected = vm.profile == p;
                                  return ChoiceChip(
                                    label: Text(p.label),
                                    selected: selected,
                                    selectedColor: palette.accent,
                                    checkmarkColor: Theme.of(context)
                                        .colorScheme
                                        .onPrimary,
                                    labelStyle: TextStyle(
                                      color: selected
                                          ? Theme.of(context)
                                                .colorScheme
                                                .onPrimary
                                          : palette.ink,
                                      fontSize: 12.5,
                                      fontWeight: FontWeight.w600,
                                    ),
                                    onSelected: (_) {
                                      HapticFeedback.selectionClick();
                                      vm.setSpkProfile(p);
                                    },
                                  );
                                }).toList(),
                              ),
                              if (_showWeights)
                                Column(
                                  crossAxisAlignment: CrossAxisAlignment.start,
                                  children: [
                                    const SizedBox(height: 10),
                                    Divider(height: 1, color: palette.border),
                                    const SizedBox(height: 10),
                                    Row(
                                      mainAxisAlignment:
                                          MainAxisAlignment.spaceBetween,
                                      children: [
                                        Expanded(
                                          child: Text(
                                            'Bobot Ternormalisasi (Total 100%)',
                                            style: TextStyle(
                                              fontSize: 12,
                                              color: palette.muted,
                                            ),
                                          ),
                                        ),
                                        const SizedBox(width: 8),
                                        TextButton(
                                          onPressed: () {
                                            HapticFeedback.lightImpact();
                                            vm.resetWeightsToProfile();
                                          },
                                          child: const Text('Reset'),
                                        ),
                                      ],
                                    ),
                                    ...SpkSawUseCase.criteriaMeta.asMap().entries.map((
                                      entry,
                                    ) {
                                      final idx = entry.key;
                                      final meta = entry.value;
                                      final key = meta['key']!;
                                      final val = normWeights[key] ?? 0.2;
                                      final color = criteriaPalette[idx];
                                      return Column(
                                        crossAxisAlignment:
                                            CrossAxisAlignment.start,
                                        children: [
                                          Row(
                                            children: [
                                              Container(
                                                width: 10,
                                                height: 10,
                                                decoration: BoxDecoration(
                                                  color: color,
                                                  shape: BoxShape.circle,
                                                ),
                                              ),
                                              const SizedBox(width: 6),
                                              Expanded(
                                                child: Text(
                                                  '$key · ${meta['label']} (${meta['type']})',
                                                  style: TextStyle(
                                                    fontSize: 12,
                                                    color: palette.ink,
                                                  ),
                                                ),
                                              ),
                                              Text(
                                                '${(val * 100).round()}%',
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
                                          Slider(
                                            value: val.clamp(0.05, 0.60),
                                            min: 0.05,
                                            max: 0.60,
                                            divisions: 11,
                                            onChanged: (v) =>
                                                vm.updateWeight(key, v),
                                          ),
                                        ],
                                      );
                                    }),
                                  ],
                                ),
                            ],
                          ),
                        ),
                        const SizedBox(height: 14),
                        Row(
                          mainAxisAlignment: MainAxisAlignment.spaceBetween,
                          children: [
                            Expanded(
                              child: Text(
                                'Hasil Peringkat',
                                style: TextStyle(
                                  fontSize: 15,
                                  fontWeight: FontWeight.w700,
                                  color: palette.ink,
                                ),
                              ),
                            ),
                            const SizedBox(width: 8),
                            Text(
                              'Spearman: ${spearman.toStringAsFixed(4)}',
                              style: TextStyle(
                                fontSize: 12,
                                color: palette.muted,
                                fontFeatures: const [
                                  FontFeature.tabularFigures(),
                                ],
                              ),
                            ),
                          ],
                        ),
                        const SizedBox(height: 6),
                        Wrap(
                          spacing: 10,
                          runSpacing: 4,
                          children:
                              const [
                                'C1 Harga',
                                'C2 Nyaman',
                                'C3 Rating',
                                'C4 Jarak',
                                'C5 Stok',
                              ].asMap().entries.map((entry) {
                                return Row(
                                  mainAxisSize: MainAxisSize.min,
                                  children: [
                                    Container(
                                      width: 8,
                                      height: 8,
                                      decoration: BoxDecoration(
                                        color: criteriaPalette[entry.key],
                                        shape: BoxShape.circle,
                                      ),
                                    ),
                                    const SizedBox(width: 4),
                                    Text(
                                      entry.value,
                                      style: TextStyle(
                                        fontSize: 11,
                                        color: palette.muted,
                                      ),
                                    ),
                                  ],
                                );
                              }).toList(),
                        ),
                        const SizedBox(height: 10),
                        ...ranked.map((item) {
                          final opt = item.option;
                          final isTop = item.sawRank == 1;
                          final shares =
                              contributions[opt.optionId] ??
                              const [0.0, 0.0, 0.0, 0.0, 0.0];
                          final priceLabel = opt.upgradeSurchargePerNight == 0
                              ? 'Termasuk paket'
                              : '+${formatRupiah(opt.upgradeSurchargePerNight)}/mlm';

                          return Container(
                            margin: const EdgeInsets.only(bottom: 10),
                            padding: const EdgeInsets.all(13),
                            decoration: BoxDecoration(
                              color: isTop
                                  ? palette.accentBg
                                  : palette.surfaceAlt,
                              borderRadius: BorderRadius.circular(14),
                              border: Border.all(
                                color: isTop
                                    ? palette.accentBorder
                                    : palette.border,
                              ),
                            ),
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                Row(
                                  mainAxisAlignment:
                                      MainAxisAlignment.spaceBetween,
                                  children: [
                                    Expanded(
                                      child: Text(
                                        '#${item.sawRank} ${opt.accommodationName}',
                                        style: TextStyle(
                                          fontWeight: FontWeight.w700,
                                          fontSize: 14.5,
                                          color: palette.ink,
                                        ),
                                      ),
                                    ),
                                    Text(
                                      'SAW ${item.sawScore.toStringAsFixed(4)}',
                                      style: TextStyle(
                                        fontWeight: FontWeight.w700,
                                        fontSize: 13,
                                        color: palette.ink,
                                        fontFeatures: const [
                                          FontFeature.tabularFigures(),
                                        ],
                                      ),
                                    ),
                                  ],
                                ),
                                const SizedBox(height: 2),
                                Text(
                                  '${opt.roomName} · ${opt.tier.label} · $priceLabel',
                                  style: TextStyle(
                                    fontSize: 12,
                                    color: palette.muted,
                                  ),
                                ),
                                const SizedBox(height: 8),
                                _CriteriaContributionBar(
                                  contributions: shares,
                                  paletteColors: criteriaPalette,
                                  trackColor: palette.surface,
                                ),
                                const SizedBox(height: 10),
                                Wrap(
                                  alignment: WrapAlignment.spaceBetween,
                                  crossAxisAlignment: WrapCrossAlignment.center,
                                  spacing: 8,
                                  runSpacing: 8,
                                  children: [
                                    Text(
                                      'TOPSIS ${item.topsisScore.toStringAsFixed(4)} (#${item.topsisRank})',
                                      style: TextStyle(
                                        fontSize: 12,
                                        color: palette.muted,
                                        fontFeatures: const [
                                          FontFeature.tabularFigures(),
                                        ],
                                      ),
                                    ),
                                    if (isTop)
                                      FilledButton(
                                        style: FilledButton.styleFrom(
                                          backgroundColor: palette.gold,
                                          foregroundColor: palette.ink,
                                          minimumSize: const Size(0, 48),
                                          padding: const EdgeInsets.symmetric(
                                            horizontal: 14,
                                          ),
                                        ),
                                        onPressed: () {
                                          HapticFeedback.lightImpact();
                                          vm.applySpkRecommendation(
                                            opt.optionId,
                                          );
                                          Navigator.of(context).pop();
                                        },
                                        child: const Text(
                                          'Pakai Rekomendasi Ini',
                                          style: TextStyle(
                                            fontSize: 12.5,
                                            fontWeight: FontWeight.w800,
                                          ),
                                        ),
                                      )
                                    else
                                      OutlinedButton(
                                        style: OutlinedButton.styleFrom(
                                          foregroundColor: palette.accent,
                                          side: BorderSide(
                                            color: palette.accentBorder,
                                          ),
                                          minimumSize: const Size(0, 44),
                                          padding: const EdgeInsets.symmetric(
                                            horizontal: 14,
                                          ),
                                        ),
                                        onPressed: () {
                                          HapticFeedback.lightImpact();
                                          vm.applySpkRecommendation(
                                            opt.optionId,
                                          );
                                          Navigator.of(context).pop();
                                        },
                                        child: const Text(
                                          'Pilih Opsi Ini',
                                          style: TextStyle(fontSize: 12.5),
                                        ),
                                      ),
                                  ],
                                ),
                              ],
                            ),
                          );
                        }),
                        const SizedBox(height: 6),
                        Align(
                          alignment: Alignment.centerLeft,
                          child: TextButton(
                            style: TextButton.styleFrom(
                              minimumSize: const Size(0, 48),
                            ),
                            onPressed: () {
                              HapticFeedback.selectionClick();
                              setState(() => _showMatrix = !_showMatrix);
                            },
                            child: Text(
                              _showMatrix
                                  ? 'Sembunyikan Matriks SAW & TOPSIS'
                                  : 'Tampilkan Matriks SAW & TOPSIS',
                            ),
                          ),
                        ),
                        if (_showMatrix)
                          SingleChildScrollView(
                            scrollDirection: Axis.horizontal,
                            child: DataTable(
                              columnSpacing: 14,
                              columns: const [
                                DataColumn(label: Text('Penginapan')),
                                DataColumn(label: Text('C1 Tarif')),
                                DataColumn(label: Text('C2 Nyaman')),
                                DataColumn(label: Text('C3 Rating')),
                                DataColumn(label: Text('C4 Jarak')),
                                DataColumn(label: Text('SAW')),
                                DataColumn(label: Text('TOPSIS')),
                              ],
                              rows: ranked.map((r) {
                                final o = r.option;
                                return DataRow(
                                  cells: [
                                    DataCell(Text(o.accommodationName)),
                                    DataCell(
                                      Text(formatRupiah(o.basePricePerNight)),
                                    ),
                                    DataCell(Text(o.comfortScore.toString())),
                                    DataCell(
                                      Text(o.ratingAvg.toStringAsFixed(2)),
                                    ),
                                    DataCell(Text('${o.distanceKm} km')),
                                    DataCell(
                                      Text(
                                        '${r.sawScore.toStringAsFixed(4)} (#${r.sawRank})',
                                      ),
                                    ),
                                    DataCell(
                                      Text(
                                        '${r.topsisScore.toStringAsFixed(4)} (#${r.topsisRank})',
                                      ),
                                    ),
                                  ],
                                );
                              }).toList(),
                            ),
                          ),
                      ],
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
}

class _CriteriaContributionBar extends StatelessWidget {
  const _CriteriaContributionBar({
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
        height: 8,
        width: double.infinity,
        color: trackColor,
        child: Row(
          children: [
            for (var i = 0; i < flexes.length; i++)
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
