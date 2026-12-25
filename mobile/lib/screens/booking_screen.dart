import 'package:flutter/gestures.dart';
import 'package:flutter/material.dart';
import 'package:image_picker/image_picker.dart';
import 'package:uuid/uuid.dart';
import '../core/format.dart';
import '../core/theme.dart';
import '../models/models.dart';
import '../services/api_client.dart';
import 'booking_success_screen.dart';
import 'policy_screen.dart';

class BookingScreen extends StatefulWidget {
  final ApiClient api;
  final SiteSettings settings;
  final Car car;
  final int? initialOccasionId;
  final int? initialTimeSlotId;
  final String? initialStartDate;
  final String? initialEndDate;
  final String? initialPickupTime;
  final String? initialCouponCode;

  const BookingScreen({
    super.key,
    required this.api,
    required this.settings,
    required this.car,
    this.initialOccasionId,
    this.initialTimeSlotId,
    this.initialStartDate,
    this.initialEndDate,
    this.initialPickupTime,
    this.initialCouponCode,
  });

  @override
  State<BookingScreen> createState() => _BookingScreenState();
}

class _BookingScreenState extends State<BookingScreen> {
  final _formKey = GlobalKey<FormState>();
  final _picker = ImagePicker();
  final _idempotencyKey = const Uuid().v4();

  final _nameCtrl = TextEditingController();
  final _emailCtrl = TextEditingController();
  final _phoneCtrl = TextEditingController();
  final _pickupCtrl = TextEditingController();
  final _mapUrlCtrl = TextEditingController();
  final _dropoffCtrl = TextEditingController();
  final _notesCtrl = TextEditingController();
  late final TextEditingController _couponCtrl;

  late int? _occasionId;
  late int? _timeSlotId;
  late String _startDate;
  late String _endDate;
  late String _pickupTime;
  late String _appliedCoupon;

  XFile? _aadhaarFile;
  XFile? _licenseFile;
  bool _acceptTerms = false;
  bool _submitting = false;
  Quote? _quote;
  String? _serverError;

  @override
  void initState() {
    super.initState();
    _occasionId = widget.initialOccasionId ?? widget.car.occasions.firstOrNull?.id;
    _timeSlotId = widget.initialTimeSlotId ?? widget.car.timeSlots.firstOrNull?.timeSlotId;
    _startDate = widget.initialStartDate ?? toYmd(DateTime.now().add(const Duration(days: 2)));
    _endDate = widget.initialEndDate ?? toYmd(DateTime.now().add(const Duration(days: 3)));
    _pickupTime = widget.initialPickupTime ?? '10:00';
    _appliedCoupon = (widget.initialCouponCode ?? '').toUpperCase();
    _couponCtrl = TextEditingController(text: _appliedCoupon);
    _refreshQuote();
  }

  @override
  void dispose() {
    _nameCtrl.dispose();
    _emailCtrl.dispose();
    _phoneCtrl.dispose();
    _pickupCtrl.dispose();
    _mapUrlCtrl.dispose();
    _dropoffCtrl.dispose();
    _notesCtrl.dispose();
    _couponCtrl.dispose();
    super.dispose();
  }

  Future<void> _refreshQuote() async {
    try {
      final q = await widget.api.calculateQuote(
        widget.car.slug,
        startDate: _startDate,
        endDate: _endDate,
        occasionId: _occasionId,
        timeSlotId: _timeSlotId,
        pickupTime: _pickupTime,
        couponCode: _appliedCoupon.isNotEmpty ? _appliedCoupon : null,
      );
      if (!mounted) return;
      setState(() => _quote = q);
    } catch (_) {}
  }

  Future<void> _pickDocument({required bool isLicense}) async {
    final file = await _picker.pickImage(source: ImageSource.gallery, imageQuality: 85);
    if (file == null) return;
    setState(() {
      if (isLicense) {
        _licenseFile = file;
      } else {
        _aadhaarFile = file;
      }
    });
  }

  Future<void> _submit() async {
    setState(() => _serverError = null);
    if (!(_formKey.currentState?.validate() ?? false)) return;
    if (_occasionId == null) {
      setState(() => _serverError = 'Please select an occasion.');
      return;
    }
    if (!widget.car.driverRequired && _licenseFile == null) {
      setState(() => _serverError = 'Driving License photo is required for self-drive vehicles.');
      return;
    }
    if (!_acceptTerms) {
      setState(() => _serverError = 'Please accept the booking terms and privacy policy.');
      return;
    }

    setState(() => _submitting = true);
    try {
      final confirmation = await widget.api.submitBooking(
        idempotencyKey: _idempotencyKey,
        carId: widget.car.id,
        occasionId: _occasionId!,
        timeSlotId: _timeSlotId,
        startDate: _startDate,
        endDate: _endDate,
        pickupTime: _pickupTime,
        couponCode: (_quote?.couponError == null && _appliedCoupon.isNotEmpty) ? _appliedCoupon : null,
        customerName: _nameCtrl.text,
        email: _emailCtrl.text,
        phone: _phoneCtrl.text,
        pickupAddress: _pickupCtrl.text,
        pickupMapUrl: _mapUrlCtrl.text,
        dropoffAddress: _dropoffCtrl.text,
        notes: _notesCtrl.text,
        acceptedTotal: _quote?.total,
        aadhaarFile: _aadhaarFile,
        licenseFile: _licenseFile,
      );
      if (!mounted) return;
      Navigator.pushReplacement(
        context,
        MaterialPageRoute<void>(
          builder: (_) => BookingSuccessScreen(confirmation: confirmation, settings: widget.settings),
        ),
      );
    } catch (e) {
      if (!mounted) return;
      setState(() => _serverError = e.toString());
    } finally {
      if (mounted) setState(() => _submitting = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final car = widget.car;
    final hasDiscount = (double.tryParse(_quote?.discount ?? '0') ?? 0) > 0;
    final hasGst = (double.tryParse(_quote?.gstPercent ?? '0') ?? 0) > 0;

    return Scaffold(
      appBar: AppBar(title: Text('Book ${car.name}')),
      body: Form(
        key: _formKey,
        child: ListView(
          padding: const EdgeInsets.all(16),
          children: [
            if (_serverError != null)
              Container(
                margin: const EdgeInsets.only(bottom: 14),
                padding: const EdgeInsets.all(12),
                decoration: BoxDecoration(
                  color: RdColors.errorSoft,
                  borderRadius: BorderRadius.circular(8),
                  border: Border.all(color: RdColors.error.withValues(alpha: 0.4)),
                ),
                child: Text(_serverError!, style: const TextStyle(color: RdColors.error, fontSize: 13)),
              ),

            // Quote Summary
            if (_quote != null)
              Card(
                child: Padding(
                  padding: const EdgeInsets.all(14),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.stretch,
                    children: [
                      Text(car.name, style: const TextStyle(fontSize: 16, fontWeight: FontWeight.w700, color: RdColors.ink)),
                      Text(
                        '${formatReadableDate(_startDate)} – ${formatReadableDate(_endDate)} · ${formatTime12h(_pickupTime)}',
                        style: const TextStyle(fontSize: 12, color: RdColors.muted),
                      ),
                      const Divider(height: 16, color: RdColors.border),
                      _sumRow('Subtotal', formatCurrency(_quote!.subtotal, _quote!.currency)),
                      if (hasDiscount)
                        _sumRow(
                          'Discount (${_quote!.couponCode ?? ''})',
                          '-${formatCurrency(_quote!.discount, _quote!.currency)}',
                          color: RdColors.tertiary,
                        ),
                      if (hasGst)
                        _sumRow(
                          'GST (${double.tryParse(_quote!.gstPercent)?.toStringAsFixed(0) ?? _quote!.gstPercent}%)',
                          '+${formatCurrency(_quote!.gstAmount, _quote!.currency)}',
                        ),
                      const SizedBox(height: 4),
                      _sumRow('Total', formatCurrency(_quote!.total, _quote!.currency), bold: true, color: RdColors.primary),
                    ],
                  ),
                ),
              ),
            const SizedBox(height: 14),

            // Guest Details
            Card(
              child: Padding(
                padding: const EdgeInsets.all(16),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.stretch,
                  children: [
                    const Text('Customer Details', style: TextStyle(fontSize: 16, fontWeight: FontWeight.w700, color: RdColors.ink)),
                    const SizedBox(height: 12),
                    TextFormField(
                      controller: _nameCtrl,
                      decoration: const InputDecoration(labelText: 'Full Name *'),
                      validator: (v) => (v == null || v.trim().length < 2) ? 'Enter your full name' : null,
                    ),
                    const SizedBox(height: 12),
                    TextFormField(
                      controller: _emailCtrl,
                      keyboardType: TextInputType.emailAddress,
                      decoration: const InputDecoration(labelText: 'Email Address *'),
                      validator: (v) => (v == null || !v.contains('@')) ? 'Enter a valid email' : null,
                    ),
                    const SizedBox(height: 12),
                    TextFormField(
                      controller: _phoneCtrl,
                      keyboardType: TextInputType.phone,
                      decoration: const InputDecoration(labelText: 'Mobile Number (+91) *', hintText: '9876543210'),
                      validator: (v) {
                        final digits = (v ?? '').replaceAll(RegExp(r'\D'), '');
                        return digits.length < 10 ? 'Enter a valid 10-digit Indian mobile number' : null;
                      },
                    ),
                    const SizedBox(height: 12),
                    TextFormField(
                      controller: _pickupCtrl,
                      maxLines: 2,
                      decoration: const InputDecoration(labelText: 'Pickup Address / Venue *'),
                      validator: (v) => (v == null || v.trim().length < 5) ? 'Enter pickup location (min 5 chars)' : null,
                    ),
                    const SizedBox(height: 12),
                    TextFormField(
                      controller: _mapUrlCtrl,
                      decoration: const InputDecoration(labelText: 'Google Maps Link (optional)'),
                    ),
                    const SizedBox(height: 12),
                    TextFormField(
                      controller: _dropoffCtrl,
                      decoration: const InputDecoration(labelText: 'Drop-off Location (optional)'),
                    ),
                    const SizedBox(height: 12),
                    TextFormField(
                      controller: _notesCtrl,
                      maxLines: 2,
                      decoration: const InputDecoration(labelText: 'Notes / Special Requests (optional)'),
                    ),
                    const SizedBox(height: 14),
                    Row(
                      children: [
                        Expanded(
                          child: TextField(
                            controller: _couponCtrl,
                            textCapitalization: TextCapitalization.characters,
                            decoration: const InputDecoration(labelText: 'Coupon Code (optional)'),
                          ),
                        ),
                        const SizedBox(width: 8),
                        ElevatedButton(
                          style: ElevatedButton.styleFrom(backgroundColor: RdColors.secondary),
                          onPressed: () {
                            setState(() => _appliedCoupon = _couponCtrl.text.trim().toUpperCase());
                            _refreshQuote();
                          },
                          child: const Text('Apply'),
                        ),
                      ],
                    ),
                  ],
                ),
              ),
            ),
            const SizedBox(height: 14),

            // KYC Document Upload
            Card(
              child: Padding(
                padding: const EdgeInsets.all(16),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.stretch,
                  children: [
                    const Text('Verification Documents (KYC)', style: TextStyle(fontSize: 16, fontWeight: FontWeight.w700, color: RdColors.ink)),
                    const SizedBox(height: 4),
                    Text(
                      car.driverRequired
                          ? 'Optional for chauffeur-driven bookings (stored privately).'
                          : 'Driving License image is required for self-drive bookings.',
                      style: const TextStyle(fontSize: 12, color: RdColors.muted),
                    ),
                    const SizedBox(height: 12),
                    OutlinedButton.icon(
                      onPressed: () => _pickDocument(isLicense: true),
                      icon: const Icon(Icons.upload_file_outlined, size: 18),
                      label: Text(_licenseFile != null
                          ? 'DL: ${_licenseFile!.name}'
                          : (car.driverRequired ? 'Upload Driving License (optional)' : 'Upload Driving License *')),
                    ),
                    const SizedBox(height: 8),
                    OutlinedButton.icon(
                      onPressed: () => _pickDocument(isLicense: false),
                      icon: const Icon(Icons.badge_outlined, size: 18),
                      label: Text(_aadhaarFile != null ? 'Aadhaar: ${_aadhaarFile!.name}' : 'Upload Aadhaar Card (optional)'),
                    ),
                  ],
                ),
              ),
            ),
            const SizedBox(height: 14),

            CheckboxListTile(
              value: _acceptTerms,
              activeColor: RdColors.primary,
              controlAffinity: ListTileControlAffinity.leading,
              title: Text.rich(
                TextSpan(
                  style: const TextStyle(fontSize: 12, color: RdColors.ink),
                  children: [
                    const TextSpan(text: 'I accept the '),
                    TextSpan(
                      text: 'booking terms',
                      style: const TextStyle(
                        color: RdColors.primary,
                        fontWeight: FontWeight.w600,
                        decoration: TextDecoration.underline,
                      ),
                      recognizer: TapGestureRecognizer()
                        ..onTap = () => Navigator.push(
                              context,
                              MaterialPageRoute(
                                builder: (_) => PolicyScreen(
                                  kind: PolicyKind.terms,
                                  settings: widget.settings,
                                ),
                              ),
                            ),
                    ),
                    const TextSpan(text: ' and '),
                    TextSpan(
                      text: 'privacy policy',
                      style: const TextStyle(
                        color: RdColors.primary,
                        fontWeight: FontWeight.w600,
                        decoration: TextDecoration.underline,
                      ),
                      recognizer: TapGestureRecognizer()
                        ..onTap = () => Navigator.push(
                              context,
                              MaterialPageRoute(
                                builder: (_) => PolicyScreen(
                                  kind: PolicyKind.privacy,
                                  settings: widget.settings,
                                ),
                              ),
                            ),
                    ),
                    const TextSpan(text: '. No online payment is taken now.'),
                  ],
                ),
              ),
              onChanged: (v) => setState(() => _acceptTerms = v == true),
            ),
            const SizedBox(height: 10),
            ElevatedButton(
              onPressed: _submitting ? null : _submit,
              child: Text(_submitting ? 'Submitting Booking Request...' : 'Submit Booking Request'),
            ),
            const SizedBox(height: 24),
          ],
        ),
      ),
    );
  }

  Widget _sumRow(String label, String value, {bool bold = false, Color? color}) => Padding(
        padding: const EdgeInsets.symmetric(vertical: 2),
        child: Row(
          mainAxisAlignment: MainAxisAlignment.spaceBetween,
          children: [
            Text(label, style: TextStyle(fontSize: 13, fontWeight: bold ? FontWeight.w700 : FontWeight.w400, color: RdColors.muted)),
            Text(value, style: TextStyle(fontSize: bold ? 15 : 13, fontWeight: bold ? FontWeight.w700 : FontWeight.w600, color: color ?? RdColors.ink)),
          ],
        ),
      );
}
