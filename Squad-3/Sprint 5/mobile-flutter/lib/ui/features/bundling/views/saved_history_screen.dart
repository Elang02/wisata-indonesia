import 'package:flutter/services.dart';
import 'package:material_ui/material_ui.dart';

import '../../../../domain/models/homestay_bundle_model.dart';
import '../../../core/app_theme.dart';
import '../view_models/bundling_view_model.dart';
import 'package_detail_screen.dart';

Future<void> showSavedHistorySheet(
  BuildContext context,
  BundlingViewModel viewModel,
) {
  return showModalBottomSheet<void>(
    context: context,
    isScrollControlled: true,
    showDragHandle: false,
    backgroundColor: Colors.transparent,
    builder: (_) => _SavedHistorySheet(viewModel: viewModel),
  );
}

class _SavedHistorySheet extends StatefulWidget {
  const _SavedHistorySheet({required this.viewModel});

  final BundlingViewModel viewModel;

  @override
  State<_SavedHistorySheet> createState() => _SavedHistorySheetState();
}

class _SavedHistorySheetState extends State<_SavedHistorySheet> {
  final Set<String> _expandedCodes = {};
  SavedBundleRecord? _recentlyDeleted;

  @override
  Widget build(BuildContext context) {
    return ListenableBuilder(
      listenable: widget.viewModel,
      builder: (context, _) {
        final palette = NusantaraColors.of(context);
        final history = widget.viewModel.savedBundles;

        return DraggableScrollableSheet(
          initialChildSize: 0.72,
          minChildSize: 0.45,
          maxChildSize: 0.92,
          expand: false,
          builder: (context, scrollController) {
            return Container(
              decoration: BoxDecoration(
                color: palette.surface,
                borderRadius: const BorderRadius.vertical(
                  top: Radius.circular(20),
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
                              Expanded(
                                child: Column(
                                  crossAxisAlignment: CrossAxisAlignment.start,
                                  children: [
                                    const Text(
                                      'Riwayat Bundling',
                                      style: TextStyle(
                                        fontSize: 17,
                                        fontWeight: FontWeight.w800,
                                        color: Colors.white,
                                      ),
                                    ),
                                    Text(
                                      '${history.length} transaksi tersimpan',
                                      style: const TextStyle(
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
                  if (_recentlyDeleted != null)
                    Container(
                      margin: const EdgeInsets.fromLTRB(16, 12, 16, 0),
                      padding: const EdgeInsets.fromLTRB(12, 8, 6, 8),
                      decoration: BoxDecoration(
                        color: palette.navy,
                        borderRadius: BorderRadius.circular(12),
                      ),
                      child: Row(
                        children: [
                          Expanded(
                            child: Text(
                              'Riwayat ${_recentlyDeleted!.bookingCode} dihapus.',
                              style: const TextStyle(
                                color: Colors.white,
                                fontSize: 13,
                                fontWeight: FontWeight.w500,
                              ),
                            ),
                          ),
                          TextButton(
                            onPressed: () {
                              final deleted = _recentlyDeleted;
                              if (deleted == null) return;
                              HapticFeedback.lightImpact();
                              widget.viewModel.restoreSavedBundle(deleted);
                              setState(() => _recentlyDeleted = null);
                            },
                            child: Text(
                              'Urungkan',
                              style: TextStyle(
                                color: palette.gold,
                                fontWeight: FontWeight.w800,
                              ),
                            ),
                          ),
                          IconButton(
                            tooltip: 'Tutup notifikasi',
                            onPressed: () {
                              setState(() => _recentlyDeleted = null);
                            },
                            icon: const Icon(
                              Icons.close,
                              size: 18,
                              color: Colors.white70,
                            ),
                          ),
                        ],
                      ),
                    ),
                  Expanded(
                    child: history.isEmpty
                        ? Center(
                            child: Padding(
                              padding: const EdgeInsets.all(24),
                              child: Column(
                                mainAxisSize: MainAxisSize.min,
                                children: [
                                  Icon(
                                    Icons.receipt_long_outlined,
                                    size: 36,
                                    color: palette.muted,
                                  ),
                                  const SizedBox(height: 10),
                                  Text(
                                    'Belum ada bundling tersimpan',
                                    style: TextStyle(
                                      fontSize: 15,
                                      fontWeight: FontWeight.w700,
                                      color: palette.ink,
                                    ),
                                  ),
                                  const SizedBox(height: 4),
                                  Text(
                                    'Pilih paket wisata dan kamar penginapan untuk menyimpannya di sini.',
                                    textAlign: TextAlign.center,
                                    style: TextStyle(
                                      fontSize: 13,
                                      color: palette.muted,
                                    ),
                                  ),
                                ],
                              ),
                            ),
                          )
                        : ListView.builder(
                            controller: scrollController,
                            padding: const EdgeInsets.all(16),
                            itemCount: history.length,
                            itemBuilder: (context, index) {
                              final item = history[index];
                              final isExpanded = _expandedCodes.contains(
                                item.bookingCode,
                              );
                              return Padding(
                                padding: const EdgeInsets.only(bottom: 10),
                                child: Dismissible(
                                  key: ValueKey<String>(item.bookingCode),
                                  direction: DismissDirection.horizontal,
                                  onDismissed: (_) =>
                                      _deleteWithUndo(context, item),
                                  background: Container(
                                    alignment: Alignment.centerLeft,
                                    padding: const EdgeInsets.symmetric(
                                      horizontal: 18,
                                    ),
                                    decoration: BoxDecoration(
                                      color: Theme.of(context)
                                          .colorScheme
                                          .error,
                                      borderRadius: BorderRadius.circular(14),
                                    ),
                                    child: const Icon(
                                      Icons.delete_outline,
                                      color: Colors.white,
                                    ),
                                  ),
                                  secondaryBackground: Container(
                                    alignment: Alignment.centerRight,
                                    padding: const EdgeInsets.symmetric(
                                      horizontal: 18,
                                    ),
                                    decoration: BoxDecoration(
                                      color: Theme.of(context)
                                          .colorScheme
                                          .error,
                                      borderRadius: BorderRadius.circular(14),
                                    ),
                                    child: const Icon(
                                      Icons.delete_outline,
                                      color: Colors.white,
                                    ),
                                  ),
                                  child: _SavedBundleCard(
                                    record: item,
                                    isExpanded: isExpanded,
                                    onToggleExpand: () {
                                      HapticFeedback.selectionClick();
                                      setState(() {
                                        if (isExpanded) {
                                          _expandedCodes.remove(
                                            item.bookingCode,
                                          );
                                        } else {
                                          _expandedCodes.add(item.bookingCode);
                                        }
                                      });
                                    },
                                    onDelete: () =>
                                        _deleteWithUndo(context, item),
                                    onOpenPackage: () =>
                                        _reopenPackage(context, item),
                                  ),
                                ),
                              );
                            },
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

  void _deleteWithUndo(BuildContext context, SavedBundleRecord record) {
    HapticFeedback.lightImpact();
    widget.viewModel.deleteSavedBundle(record.bookingCode);
    setState(() {
      _expandedCodes.remove(record.bookingCode);
      _recentlyDeleted = record;
    });
  }

  void _reopenPackage(BuildContext context, SavedBundleRecord record) {
    widget.viewModel.openPackage(record.packageId);
    widget.viewModel.selectOption(record.optionId);
    widget.viewModel.setDepartureDate(record.departureDate);
    Navigator.of(context).pop();
    Navigator.of(context).push(
      MaterialPageRoute<void>(
        builder: (_) => PackageDetailScreen(viewModel: widget.viewModel),
      ),
    );
  }
}

class _SavedBundleCard extends StatelessWidget {
  const _SavedBundleCard({
    required this.record,
    required this.isExpanded,
    required this.onToggleExpand,
    required this.onDelete,
    required this.onOpenPackage,
  });

  final SavedBundleRecord record;
  final bool isExpanded;
  final VoidCallback onToggleExpand;
  final VoidCallback onDelete;
  final VoidCallback onOpenPackage;

  @override
  Widget build(BuildContext context) {
    final palette = NusantaraColors.of(context);

    return Card(
      clipBehavior: Clip.antiAlias,
      child: InkWell(
        onTap: onToggleExpand,
        child: Padding(
          padding: const EdgeInsets.all(13),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Row(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Container(
                          padding: const EdgeInsets.symmetric(
                            horizontal: 8,
                            vertical: 3,
                          ),
                          decoration: BoxDecoration(
                            color: palette.savingsBg,
                            borderRadius: BorderRadius.circular(6),
                          ),
                          child: Text(
                            record.bookingCode,
                            style: TextStyle(
                              fontSize: 11.5,
                              fontWeight: FontWeight.w700,
                              color: palette.savings,
                              fontFeatures: const [
                                FontFeature.tabularFigures(),
                              ],
                            ),
                          ),
                        ),
                        const SizedBox(height: 5),
                        Text(
                          record.packageTitle,
                          style: TextStyle(
                            fontSize: 15,
                            fontWeight: FontWeight.w700,
                            color: palette.ink,
                          ),
                        ),
                        Text(
                          '${record.accommodationName} (${record.roomName})',
                          style: TextStyle(
                            fontSize: 12.5,
                            color: palette.muted,
                          ),
                        ),
                      ],
                    ),
                  ),
                  const SizedBox(width: 8),
                  Column(
                    crossAxisAlignment: CrossAxisAlignment.end,
                    children: [
                      Text(
                        formatRupiah(record.grandTotal),
                        style: TextStyle(
                          fontSize: 14.5,
                          fontWeight: FontWeight.w800,
                          color: palette.accent,
                          fontFeatures: const [FontFeature.tabularFigures()],
                        ),
                      ),
                      const SizedBox(height: 4),
                      Icon(
                        isExpanded
                            ? Icons.keyboard_arrow_up
                            : Icons.keyboard_arrow_down,
                        color: palette.muted,
                        size: 20,
                      ),
                    ],
                  ),
                ],
              ),
              if (isExpanded)
                Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    const SizedBox(height: 10),
                    Divider(height: 1, color: palette.border),
                    const SizedBox(height: 10),
                    Wrap(
                      spacing: 12,
                      runSpacing: 6,
                      children: [
                        _metaChip(
                          Icons.calendar_today_outlined,
                          formatDateId(record.departureDate),
                          palette,
                        ),
                        _metaChip(
                          Icons.group_outlined,
                          '${record.pax} pax',
                          palette,
                        ),
                        _metaChip(
                          Icons.bed_outlined,
                          '${record.roomsNeeded} kamar',
                          palette,
                        ),
                      ],
                    ),
                    const SizedBox(height: 10),
                    Row(
                      children: [
                        Expanded(
                          child: OutlinedButton.icon(
                            style: OutlinedButton.styleFrom(
                              minimumSize: const Size(0, 48),
                            ),
                            onPressed: onOpenPackage,
                            icon: const Icon(
                              Icons.open_in_new_rounded,
                              size: 16,
                            ),
                            label: const Text('Buka Paket Ini'),
                          ),
                        ),
                        const SizedBox(width: 8),
                        IconButton.outlined(
                          tooltip: 'Hapus riwayat',
                          constraints: const BoxConstraints(
                            minWidth: 48,
                            minHeight: 48,
                          ),
                          onPressed: onDelete,
                          icon: Icon(
                            Icons.delete_outline,
                            color: Theme.of(context).colorScheme.error,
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
    );
  }

  Widget _metaChip(IconData icon, String label, NusantaraColors palette) {
    return Row(
      mainAxisSize: MainAxisSize.min,
      children: [
        Icon(icon, size: 14, color: palette.muted),
        const SizedBox(width: 4),
        Text(label, style: TextStyle(fontSize: 12, color: palette.ink)),
      ],
    );
  }
}
