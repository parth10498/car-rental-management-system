import 'package:flutter/material.dart';
import '../core/format.dart';
import '../core/theme.dart';
import '../models/models.dart';
import 'fleet_image.dart';

class FleetVehicleCard extends StatefulWidget {
  final Car car;
  final void Function(Car car, int? timeSlotId) onOpenDetail;
  final void Function(Car car, int? timeSlotId) onBookNow;

  const FleetVehicleCard({
    super.key,
    required this.car,
    required this.onOpenDetail,
    required this.onBookNow,
  });

  @override
  State<FleetVehicleCard> createState() => _FleetVehicleCardState();
}

class _FleetVehicleCardState extends State<FleetVehicleCard> {
  int? _selectedSlotId;

  @override
  Widget build(BuildContext context) {
    final car = widget.car;
    final activeSlot = _selectedSlotId == null
        ? null
        : car.timeSlots.where((s) => s.timeSlotId == _selectedSlotId).firstOrNull;
    final price = activeSlot?.effectiveRate ?? car.dailyRate;
    final unit = activeSlot != null ? activeSlot.name : 'per day';
    final imageUrl = car.primaryImage?.thumbnailUrl ?? '';

    return Card(
      clipBehavior: Clip.antiAlias,
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          InkWell(
            onTap: () => widget.onOpenDetail(car, _selectedSlotId),
            child: Stack(
              children: [
                FleetImage(url: imageUrl, alt: car.name),
                if (car.isFeatured)
                  Positioned(
                    top: 10,
                    left: 10,
                    child: Container(
                      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
                      decoration: BoxDecoration(
                        color: RdColors.secondary,
                        borderRadius: BorderRadius.circular(999),
                      ),
                      child: const Text(
                        'Featured',
                        style: TextStyle(color: Colors.white, fontSize: 11, fontWeight: FontWeight.w600),
                      ),
                    ),
                  ),
                if (car.driverRequired)
                  Positioned(
                    top: 10,
                    right: 10,
                    child: Container(
                      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
                      decoration: BoxDecoration(
                        color: RdColors.tertiary,
                        borderRadius: BorderRadius.circular(999),
                      ),
                      child: const Row(
                        mainAxisSize: MainAxisSize.min,
                        children: [
                          Icon(Icons.verified_user_outlined, size: 12, color: Color(0xFF8DD6CE)),
                          SizedBox(width: 4),
                          Text(
                            'With Driver',
                            style: TextStyle(color: Colors.white, fontSize: 11, fontWeight: FontWeight.w600),
                          ),
                        ],
                      ),
                    ),
                  ),
                if (car.category != null)
                  Positioned(
                    bottom: 10,
                    left: 10,
                    child: Container(
                      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
                      decoration: BoxDecoration(
                        color: RdColors.dark.withValues(alpha: 0.85),
                        borderRadius: BorderRadius.circular(999),
                      ),
                      child: Text(
                        car.category!.name,
                        style: const TextStyle(color: RdColors.background, fontSize: 11, fontWeight: FontWeight.w500),
                      ),
                    ),
                  ),
              ],
            ),
          ),
          Padding(
            padding: const EdgeInsets.all(14),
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
                          Text(
                            car.name,
                            style: const TextStyle(
                              fontSize: 17,
                              fontWeight: FontWeight.w700,
                              color: RdColors.ink,
                            ),
                          ),
                          const SizedBox(height: 2),
                          Text(
                            '${car.make} ${car.model}${car.year != null ? ' · ${car.year}' : ''}',
                            style: const TextStyle(fontSize: 12, color: RdColors.muted),
                          ),
                        ],
                      ),
                    ),
                    const SizedBox(width: 10),
                    Column(
                      crossAxisAlignment: CrossAxisAlignment.end,
                      children: [
                        Text(
                          formatCurrency(price),
                          style: const TextStyle(
                            fontSize: 16,
                            fontWeight: FontWeight.w700,
                            color: RdColors.primary,
                            fontFeatures: [FontFeature.tabularFigures()],
                          ),
                        ),
                        Text(unit, style: const TextStyle(fontSize: 11, color: RdColors.muted)),
                      ],
                    ),
                  ],
                ),
                const SizedBox(height: 10),
                Wrap(
                  spacing: 12,
                  runSpacing: 6,
                  children: [
                    _SpecPill(icon: Icons.event_seat_outlined, label: '${car.seats} seats'),
                    _SpecPill(icon: Icons.settings_outlined, label: _cap(car.transmission)),
                    _SpecPill(icon: Icons.local_gas_station_outlined, label: _cap(car.fuelType)),
                  ],
                ),
                if (car.driverRequired) ...[
                  const SizedBox(height: 10),
                  Container(
                    padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 6),
                    decoration: BoxDecoration(
                      color: RdColors.tertiarySoft,
                      borderRadius: BorderRadius.circular(6),
                      border: Border.all(color: RdColors.tertiaryBorder),
                    ),
                    child: Row(
                      children: [
                        const Icon(Icons.badge_outlined, size: 14, color: RdColors.tertiary),
                        const SizedBox(width: 6),
                        const Text(
                          'Driver mandatory',
                          style: TextStyle(fontSize: 12, fontWeight: FontWeight.w600, color: RdColors.tertiary),
                        ),
                        if (car.driver != null) ...[
                          const Spacer(),
                          Flexible(
                            child: Text(
                              car.driver!.name,
                              overflow: TextOverflow.ellipsis,
                              style: const TextStyle(fontSize: 12, fontWeight: FontWeight.w600, color: RdColors.ink),
                            ),
                          ),
                        ],
                      ],
                    ),
                  ),
                ],
                if (car.timeSlots.isNotEmpty) ...[
                  const SizedBox(height: 10),
                  Wrap(
                    spacing: 6,
                    runSpacing: 6,
                    crossAxisAlignment: WrapCrossAlignment.center,
                    children: [
                      const Icon(Icons.schedule, size: 14, color: RdColors.secondary),
                      const Text(
                        'Slots:',
                        style: TextStyle(fontSize: 12, fontWeight: FontWeight.w500, color: RdColors.muted),
                      ),
                      ...car.timeSlots.map((slot) {
                        final selected = _selectedSlotId == slot.timeSlotId;
                        return InkWell(
                          borderRadius: BorderRadius.circular(999),
                          onTap: () => setState(() {
                            _selectedSlotId = selected ? null : slot.timeSlotId;
                          }),
                          child: Container(
                            padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
                            decoration: BoxDecoration(
                              color: selected ? RdColors.primary : RdColors.surfaceLow,
                              borderRadius: BorderRadius.circular(999),
                              border: Border.all(color: selected ? RdColors.primary : RdColors.border),
                            ),
                            child: Text(
                              '${slot.hours}h',
                              style: TextStyle(
                                fontSize: 11,
                                fontWeight: FontWeight.w600,
                                color: selected ? Colors.white : RdColors.ink,
                              ),
                            ),
                          ),
                        );
                      }),
                    ],
                  ),
                ],
                const SizedBox(height: 12),
                const Divider(height: 1, color: RdColors.surfaceMid),
                const SizedBox(height: 12),
                Row(
                  children: [
                    Expanded(
                      child: OutlinedButton(
                        onPressed: () => widget.onOpenDetail(car, _selectedSlotId),
                        child: const Text('View Details'),
                      ),
                    ),
                    const SizedBox(width: 10),
                    Expanded(
                      child: ElevatedButton(
                        onPressed: () => widget.onBookNow(car, _selectedSlotId),
                        child: const Text('Book Now'),
                      ),
                    ),
                  ],
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }

  static String _cap(String v) => v.isEmpty ? v : '${v[0].toUpperCase()}${v.substring(1)}';
}

class _SpecPill extends StatelessWidget {
  final IconData icon;
  final String label;

  const _SpecPill({required this.icon, required this.label});

  @override
  Widget build(BuildContext context) {
    return Row(
      mainAxisSize: MainAxisSize.min,
      children: [
        Icon(icon, size: 14, color: RdColors.secondary),
        const SizedBox(width: 4),
        Text(label, style: const TextStyle(fontSize: 12, color: RdColors.muted)),
      ],
    );
  }
}
