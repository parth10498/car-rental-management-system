import 'package:flutter/material.dart';
import '../core/format.dart';
import '../core/theme.dart';
import '../models/models.dart';
import '../services/api_client.dart';
import '../widgets/fleet_image.dart';
import 'booking_screen.dart';

class CarDetailScreen extends StatefulWidget {
  final ApiClient api;
  final SiteSettings settings;
  final String slug;
  final int? initialTimeSlotId;

  const CarDetailScreen({
    super.key,
    required this.api,
    required this.settings,
    required this.slug,
    this.initialTimeSlotId,
  });

  @override
  State<CarDetailScreen> createState() => _CarDetailScreenState();
}

class _CarDetailScreenState extends State<CarDetailScreen> {
  final _couponCtrl = TextEditingController();
  Car? _car;
  bool _loading = true;
  String? _error;

  int _galleryIdx = 0;
  int? _occasionId;
  int? _timeSlotId;
  String _startDate = toYmd(DateTime.now().add(const Duration(days: 2)));
  String _endDate = toYmd(DateTime.now().add(const Duration(days: 3)));
  String _pickupTime = '10:00';
  String _appliedCoupon = '';

  Quote? _quote;
  bool _quoteLoading = false;
  String? _quoteError;

  @override
  void initState() {
    super.initState();
    _loadCar();
  }

  @override
  void dispose() {
    _couponCtrl.dispose();
    super.dispose();
  }

  Future<void> _loadCar() async {
    setState(() {
      _loading = true;
      _error = null;
    });
    try {
      final car = await widget.api.fetchCar(widget.slug);
      if (!mounted) return;
      final preferredOcc = car.occasions.firstOrNull?.id;
      int? preferredSlot = widget.initialTimeSlotId;
      if (preferredSlot == null && car.timeSlots.isNotEmpty) {
        preferredSlot = (car.timeSlots.where((s) => s.hours == 24).firstOrNull ?? car.timeSlots.first).timeSlotId;
      }
      setState(() {
        _car = car;
        _occasionId = preferredOcc;
        _timeSlotId = preferredSlot;
        final slot = car.timeSlots.where((s) => s.timeSlotId == preferredSlot).firstOrNull;
        if (slot != null) {
          _endDate = computeSlotWindow(_startDate, _pickupTime, slot.hours).endDate;
        }
        _loading = false;
      });
      await _fetchQuote();
    } catch (e) {
      if (!mounted) return;
      setState(() {
        _error = e.toString();
        _loading = false;
      });
    }
  }

  CarTimeSlot? get _activeSlot {
    final car = _car;
    if (car == null || _timeSlotId == null) return null;
    return car.timeSlots.where((s) => s.timeSlotId == _timeSlotId).firstOrNull;
  }

  Future<void> _fetchQuote() async {
    final car = _car;
    if (car == null) return;
    setState(() {
      _quoteLoading = true;
      _quoteError = null;
    });
    try {
      final q = await widget.api.calculateQuote(
        car.slug,
        startDate: _startDate,
        endDate: _endDate,
        occasionId: _occasionId,
        timeSlotId: _timeSlotId,
        pickupTime: _pickupTime,
        couponCode: _appliedCoupon.isNotEmpty ? _appliedCoupon : null,
      );
      if (!mounted) return;
      setState(() {
        _quote = q;
        _quoteLoading = false;
      });
    } catch (e) {
      if (!mounted) return;
      setState(() {
        _quote = null;
        _quoteError = e.toString();
        _quoteLoading = false;
      });
    }
  }

  Future<void> _pickDate({required bool isStart}) async {
    final now = DateTime.now();
    final initial = DateTime.tryParse(isStart ? _startDate : _endDate) ?? now.add(const Duration(days: 2));
    final first = isStart ? now : (DateTime.tryParse(_startDate) ?? now);
    final picked = await showDatePicker(
      context: context,
      initialDate: initial.isBefore(first) ? first : initial,
      firstDate: first,
      lastDate: now.add(const Duration(days: 365)),
    );
    if (picked == null) return;
    final ymd = toYmd(picked);
    setState(() {
      if (isStart) {
        _startDate = ymd;
        final slot = _activeSlot;
        if (slot != null) {
          _endDate = computeSlotWindow(_startDate, _pickupTime, slot.hours).endDate;
        } else if (_endDate.compareTo(_startDate) < 0) {
          _endDate = _startDate;
        }
      } else {
        _endDate = ymd;
      }
    });
    await _fetchQuote();
  }

  @override
  Widget build(BuildContext context) {
    final car = _car;

    return Scaffold(
      appBar: AppBar(title: Text(car?.name ?? 'Vehicle Details')),
      body: _loading
          ? const Center(child: CircularProgressIndicator(color: RdColors.primary))
          : _error != null || car == null
              ? Center(
                  child: Padding(
                    padding: const EdgeInsets.all(24),
                    child: Column(
                      mainAxisSize: MainAxisSize.min,
                      children: [
                        Text(_error ?? 'Vehicle not found.', textAlign: TextAlign.center),
                        const SizedBox(height: 12),
                        OutlinedButton(onPressed: _loadCar, child: const Text('Retry')),
                      ],
                    ),
                  ),
                )
              : _buildBody(car),
    );
  }

  Widget _buildBody(Car car) {
    final images = car.images;
    final slot = _activeSlot;
    final window = slot != null ? computeSlotWindow(_startDate, _pickupTime, slot.hours) : null;
    final hasDiscount = (double.tryParse(_quote?.discount ?? '0') ?? 0) > 0;
    final hasGst = (double.tryParse(_quote?.gstPercent ?? '0') ?? 0) > 0;

    return ListView(
      padding: const EdgeInsets.all(16),
      children: [
        // Gallery
        ClipRRect(
          borderRadius: BorderRadius.circular(12),
          child: images.isEmpty
              ? const FleetImage(url: '', alt: 'No photo available')
              : Column(
                  children: [
                    SizedBox(
                      height: 230,
                      child: PageView.builder(
                        itemCount: images.length,
                        onPageChanged: (i) => setState(() => _galleryIdx = i),
                        itemBuilder: (_, idx) => FleetImage(url: images[idx].url, alt: images[idx].altText),
                      ),
                    ),
                    if (images.length > 1)
                      Padding(
                        padding: const EdgeInsets.only(top: 8),
                        child: Row(
                          mainAxisAlignment: MainAxisAlignment.center,
                          children: List.generate(
                            images.length,
                            (idx) => Container(
                              width: idx == _galleryIdx ? 18 : 7,
                              height: 7,
                              margin: const EdgeInsets.symmetric(horizontal: 3),
                              decoration: BoxDecoration(
                                color: idx == _galleryIdx ? RdColors.primary : RdColors.border,
                                borderRadius: BorderRadius.circular(99),
                              ),
                            ),
                          ),
                        ),
                      ),
                  ],
                ),
        ),
        const SizedBox(height: 16),

        // Title & Specs Card
        Card(
          child: Padding(
            padding: const EdgeInsets.all(16),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                if (car.category != null)
                  Container(
                    padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 3),
                    decoration: BoxDecoration(
                      color: RdColors.secondarySoft.withValues(alpha: 0.5),
                      borderRadius: BorderRadius.circular(999),
                    ),
                    child: Text(
                      car.category!.name,
                      style: const TextStyle(fontSize: 11, fontWeight: FontWeight.w700, color: RdColors.secondary),
                    ),
                  ),
                const SizedBox(height: 8),
                Text(
                  car.name,
                  style: const TextStyle(fontSize: 22, fontWeight: FontWeight.w700, color: RdColors.ink),
                ),
                Text(
                  '${car.make} ${car.model}${car.year != null ? ' (${car.year})' : ''}',
                  style: const TextStyle(fontSize: 13, color: RdColors.muted),
                ),
                const SizedBox(height: 12),
                Wrap(
                  spacing: 14,
                  runSpacing: 8,
                  children: [
                    _spec(Icons.event_seat_outlined, '${car.seats} Seats'),
                    _spec(Icons.settings_outlined, car.transmission),
                    _spec(Icons.local_gas_station_outlined, car.fuelType),
                    if (car.color.isNotEmpty) _spec(Icons.palette_outlined, car.color),
                  ],
                ),
                if (car.description != null && car.description!.isNotEmpty) ...[
                  const SizedBox(height: 12),
                  Text(car.description!, style: const TextStyle(fontSize: 13, height: 1.45, color: RdColors.muted)),
                ],
                if (car.driverRequired) ...[
                  const SizedBox(height: 14),
                  Container(
                    padding: const EdgeInsets.all(12),
                    decoration: BoxDecoration(
                      color: RdColors.tertiarySoft,
                      borderRadius: BorderRadius.circular(10),
                      border: Border.all(color: RdColors.tertiaryBorder),
                    ),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        const Row(
                          children: [
                            Icon(Icons.verified_user_outlined, size: 18, color: RdColors.tertiary),
                            SizedBox(width: 6),
                            Expanded(
                              child: Text(
                                'With Dedicated Driver (Mandatory)',
                                style: TextStyle(fontWeight: FontWeight.w700, fontSize: 13, color: RdColors.tertiary),
                              ),
                            ),
                          ],
                        ),
                        if (car.driver != null) ...[
                          const SizedBox(height: 6),
                          Text(
                            '${car.driver!.name} · ${car.driver!.experienceYears} yrs exp${car.driver!.languages != null ? ' · ${car.driver!.languages}' : ''}',
                            style: const TextStyle(fontSize: 12, color: RdColors.ink),
                          ),
                        ],
                      ],
                    ),
                  ),
                ],
                if (car.amenities.isNotEmpty) ...[
                  const SizedBox(height: 14),
                  const Text(
                    'INCLUDED AMENITIES',
                    style: TextStyle(fontSize: 11, fontWeight: FontWeight.w700, color: RdColors.secondary),
                  ),
                  const SizedBox(height: 6),
                  Wrap(
                    spacing: 8,
                    runSpacing: 6,
                    children: car.amenities
                        .map(
                          (a) => Chip(
                            label: Text(a.name, style: const TextStyle(fontSize: 12)),
                            backgroundColor: RdColors.surfaceLow,
                            side: const BorderSide(color: RdColors.border),
                            visualDensity: VisualDensity.compact,
                          ),
                        )
                        .toList(),
                  ),
                ],
              ],
            ),
          ),
        ),
        const SizedBox(height: 16),

        // Booking Config & Live Quote Card
        Card(
          child: Padding(
            padding: const EdgeInsets.all(16),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                Row(
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  children: [
                    Text(
                      formatCurrency(_quote?.dailyRate ?? car.dailyRate),
                      style: const TextStyle(fontSize: 22, fontWeight: FontWeight.w700, color: RdColors.ink),
                    ),
                    Text(
                      slot != null ? '/ ${slot.name}' : '/ day',
                      style: const TextStyle(fontSize: 13, color: RdColors.muted),
                    ),
                  ],
                ),
                const SizedBox(height: 14),
                if (car.occasions.isNotEmpty) ...[
                  DropdownButtonFormField<int>(
                    initialValue: _occasionId,
                    decoration: const InputDecoration(labelText: 'Occasion'),
                    items: car.occasions
                        .map((o) => DropdownMenuItem<int>(value: o.id, child: Text(o.name)))
                        .toList(),
                    onChanged: (v) {
                      setState(() => _occasionId = v);
                      _fetchQuote();
                    },
                  ),
                  const SizedBox(height: 12),
                ],
                if (car.timeSlots.isNotEmpty) ...[
                  const Text('Time Slot Package', style: TextStyle(fontSize: 12, fontWeight: FontWeight.w600, color: RdColors.muted)),
                  const SizedBox(height: 6),
                  Wrap(
                    spacing: 8,
                    runSpacing: 8,
                    children: car.timeSlots.map((s) {
                      final active = _timeSlotId == s.timeSlotId;
                      return ChoiceChip(
                        selected: active,
                        selectedColor: RdColors.primarySoft,
                        label: Text('${s.name} · ${formatCurrency(s.effectiveRate)}', style: const TextStyle(fontSize: 12)),
                        onSelected: (_) {
                          setState(() {
                            _timeSlotId = s.timeSlotId;
                            _endDate = computeSlotWindow(_startDate, _pickupTime, s.hours).endDate;
                          });
                          _fetchQuote();
                        },
                      );
                    }).toList(),
                  ),
                  const SizedBox(height: 12),
                ],
                Row(
                  children: [
                    Expanded(
                      child: OutlinedButton.icon(
                        onPressed: () => _pickDate(isStart: true),
                        icon: const Icon(Icons.calendar_today_outlined, size: 15),
                        label: Text('From: ${formatReadableDate(_startDate)}', style: const TextStyle(fontSize: 12)),
                      ),
                    ),
                    const SizedBox(width: 8),
                    Expanded(
                      child: OutlinedButton.icon(
                        onPressed: slot != null ? null : () => _pickDate(isStart: false),
                        icon: const Icon(Icons.event_outlined, size: 15),
                        label: Text('To: ${formatReadableDate(_endDate)}', style: const TextStyle(fontSize: 12)),
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 12),
                DropdownButtonFormField<String>(
                  initialValue: _pickupTime,
                  decoration: const InputDecoration(labelText: 'Pickup Time'),
                  items: kPickupTimeOptions
                      .map((opt) => DropdownMenuItem(value: opt.value, child: Text(opt.label)))
                      .toList(),
                  onChanged: (v) {
                    if (v == null) return;
                    setState(() {
                      _pickupTime = v;
                      final currentSlot = _activeSlot;
                      if (currentSlot != null) {
                        _endDate = computeSlotWindow(_startDate, _pickupTime, currentSlot.hours).endDate;
                      }
                    });
                    _fetchQuote();
                  },
                ),
                if (window != null) ...[
                  const SizedBox(height: 6),
                  Text(
                    'Reserved window: ${formatTime12h(_pickupTime)} – ${formatTime12h(window.endTime)}${window.dayOffset > 0 ? ' (+${window.dayOffset}d)' : ''}',
                    style: const TextStyle(fontSize: 12, fontWeight: FontWeight.w600, color: RdColors.secondary),
                  ),
                ],
                const SizedBox(height: 14),
                Row(
                  children: [
                    Expanded(
                      child: TextField(
                        controller: _couponCtrl,
                        textCapitalization: TextCapitalization.characters,
                        decoration: const InputDecoration(
                          labelText: 'Promo / Coupon Code',
                          hintText: 'e.g. WEDDING10',
                        ),
                      ),
                    ),
                    const SizedBox(width: 8),
                    if (_appliedCoupon.isNotEmpty)
                      OutlinedButton(
                        onPressed: () {
                          setState(() {
                            _appliedCoupon = '';
                            _couponCtrl.clear();
                          });
                          _fetchQuote();
                        },
                        child: const Text('Remove'),
                      )
                    else
                      ElevatedButton(
                        style: ElevatedButton.styleFrom(backgroundColor: RdColors.secondary),
                        onPressed: () {
                          setState(() => _appliedCoupon = _couponCtrl.text.trim().toUpperCase());
                          _fetchQuote();
                        },
                        child: const Text('Apply'),
                      ),
                  ],
                ),
                if (_quote?.couponError != null) ...[
                  const SizedBox(height: 6),
                  Text(_quote!.couponError!, style: const TextStyle(fontSize: 12, color: RdColors.error)),
                ],
                const SizedBox(height: 14),
                if (_quoteLoading)
                  const Center(child: Padding(padding: EdgeInsets.all(12), child: CircularProgressIndicator(strokeWidth: 2)))
                else if (_quoteError != null)
                  Text(_quoteError!, style: const TextStyle(fontSize: 12, color: RdColors.error))
                else if (_quote != null)
                  Container(
                    padding: const EdgeInsets.all(12),
                    decoration: BoxDecoration(
                      color: RdColors.surfaceLow,
                      borderRadius: BorderRadius.circular(10),
                      border: Border.all(color: RdColors.border),
                    ),
                    child: Column(
                      children: [
                        _quoteRow('Subtotal', formatCurrency(_quote!.subtotal, _quote!.currency)),
                        if (hasDiscount)
                          _quoteRow(
                            'Discount${_quote!.couponCode != null ? ' (${_quote!.couponCode})' : ''}',
                            '-${formatCurrency(_quote!.discount, _quote!.currency)}',
                            color: RdColors.tertiary,
                          ),
                        if (hasGst)
                          _quoteRow(
                            'GST (${double.tryParse(_quote!.gstPercent)?.toStringAsFixed(0) ?? _quote!.gstPercent}%)',
                            '+${formatCurrency(_quote!.gstAmount, _quote!.currency)}',
                          ),
                        const Divider(height: 16, color: RdColors.border),
                        _quoteRow(
                          'Estimated Total',
                          formatCurrency(_quote!.total, _quote!.currency),
                          bold: true,
                          color: RdColors.primary,
                        ),
                        const SizedBox(height: 6),
                        Text(
                          _quote!.isAvailable
                              ? 'Time window currently appears open.'
                              : 'This window overlaps an existing booking or block.',
                          style: TextStyle(
                            fontSize: 12,
                            fontWeight: FontWeight.w600,
                            color: _quote!.isAvailable ? RdColors.tertiary : RdColors.error,
                          ),
                        ),
                      ],
                    ),
                  ),
                const SizedBox(height: 14),
                ElevatedButton(
                  onPressed: (_quote != null && !_quote!.isAvailable)
                      ? null
                      : () {
                          Navigator.push(
                            context,
                            MaterialPageRoute<void>(
                              builder: (_) => BookingScreen(
                                api: widget.api,
                                settings: widget.settings,
                                car: car,
                                initialOccasionId: _occasionId,
                                initialTimeSlotId: _timeSlotId,
                                initialStartDate: _startDate,
                                initialEndDate: _endDate,
                                initialPickupTime: _pickupTime,
                                initialCouponCode: (_quote?.couponError == null) ? _appliedCoupon : '',
                              ),
                            ),
                          );
                        },
                  child: const Text('Request Booking'),
                ),
              ],
            ),
          ),
        ),
        const SizedBox(height: 24),
      ],
    );
  }

  Widget _spec(IconData icon, String text) => Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          Icon(icon, size: 15, color: RdColors.secondary),
          const SizedBox(width: 4),
          Text(text, style: const TextStyle(fontSize: 12, color: RdColors.ink)),
        ],
      );

  Widget _quoteRow(String label, String value, {bool bold = false, Color? color}) => Padding(
        padding: const EdgeInsets.symmetric(vertical: 3),
        child: Row(
          mainAxisAlignment: MainAxisAlignment.spaceBetween,
          children: [
            Text(label, style: TextStyle(fontSize: bold ? 14 : 13, fontWeight: bold ? FontWeight.w700 : FontWeight.w400, color: RdColors.muted)),
            Text(value, style: TextStyle(fontSize: bold ? 15 : 13, fontWeight: bold ? FontWeight.w700 : FontWeight.w600, color: color ?? RdColors.ink)),
          ],
        ),
      );
}
