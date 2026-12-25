import 'package:flutter/material.dart';
import 'package:url_launcher/url_launcher.dart';
import '../core/format.dart';
import '../core/theme.dart';
import '../models/models.dart';

class BookingSuccessScreen extends StatelessWidget {
  final PublicBookingConfirmation confirmation;
  final SiteSettings settings;

  const BookingSuccessScreen({
    super.key,
    required this.confirmation,
    required this.settings,
  });

  @override
  Widget build(BuildContext context) {
    final c = confirmation;
    final hasDiscount = (double.tryParse(c.discount) ?? 0) > 0;
    final hasGst = (double.tryParse(c.gstPercentSnapshot) ?? 0) > 0;

    return Scaffold(
      appBar: AppBar(title: const Text('Booking Request Received')),
      body: ListView(
        padding: const EdgeInsets.all(16),
        children: [
          Card(
            child: Padding(
              padding: const EdgeInsets.all(20),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  Row(
                    children: [
                      Container(
                        width: 44,
                        height: 44,
                        decoration: const BoxDecoration(
                          color: RdColors.tertiarySoft,
                          shape: BoxShape.circle,
                        ),
                        child: const Icon(Icons.check_circle_outline, color: RdColors.tertiary, size: 26),
                      ),
                      const SizedBox(width: 12),
                      const Expanded(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Text(
                              'Request Submitted!',
                              style: TextStyle(fontSize: 20, fontWeight: FontWeight.w700, color: RdColors.ink),
                            ),
                            Text(
                              'Pending verification by our concierge desk.',
                              style: TextStyle(fontSize: 12, color: RdColors.muted),
                            ),
                          ],
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(height: 18),
                  Container(
                    padding: const EdgeInsets.all(14),
                    decoration: BoxDecoration(
                      color: RdColors.surfaceLow,
                      borderRadius: BorderRadius.circular(10),
                      border: Border.all(color: RdColors.border),
                    ),
                    child: Column(
                      children: [
                        _row('Reference', c.reference, highlight: true),
                        if (c.carName != null) _row('Vehicle', c.carName!),
                        if (c.driverRequired)
                          _row('Driver', c.driverName != null ? '${c.driverName} (Included)' : 'Included (Mandatory)'),
                        if (c.timeSlotName != null) _row('Time Slot', c.timeSlotName!),
                        if (c.pickupTime != null)
                          _row(
                            'Trip Window',
                            '${formatTime12h(c.pickupTime)}${c.endTime != null ? ' – ${formatTime12h(c.endTime)}' : ''}',
                          ),
                        _row('Dates', '${formatReadableDate(c.startDate)} – ${formatReadableDate(c.endDate)}'),
                        if (c.pickupAddress != null && c.pickupAddress!.isNotEmpty)
                          _row('Pickup', c.pickupAddress!),
                        const Divider(height: 18, color: RdColors.border),
                        _row('Subtotal', formatCurrency(c.subtotal, c.currency)),
                        if (hasDiscount)
                          _row(
                            'Discount${c.couponCodeSnapshot != null ? ' (${c.couponCodeSnapshot})' : ''}',
                            '-${formatCurrency(c.discount, c.currency)}',
                            positive: true,
                          ),
                        if (hasGst)
                          _row(
                            'GST (${double.tryParse(c.gstPercentSnapshot)?.toStringAsFixed(0) ?? c.gstPercentSnapshot}%)',
                            '+${formatCurrency(c.gstAmount, c.currency)}',
                          ),
                        const Divider(height: 18, color: RdColors.border),
                        _row('Quoted Total', formatCurrency(c.total, c.currency), bold: true),
                      ],
                    ),
                  ),
                  const SizedBox(height: 16),
                  ElevatedButton.icon(
                    style: ElevatedButton.styleFrom(backgroundColor: RdColors.tertiary),
                    onPressed: () {
                      final uri = buildWhatsAppUri(
                        settings.whatsappNumber,
                        'Hello ${settings.businessName}, I just submitted booking request ${c.reference} for ${c.carName ?? 'a vehicle'}.',
                      );
                      launchUrl(uri, mode: LaunchMode.externalApplication);
                    },
                    icon: const Icon(Icons.chat_outlined, size: 18),
                    label: const Text('Message Concierge on WhatsApp'),
                  ),
                  const SizedBox(height: 10),
                  OutlinedButton(
                    onPressed: () => Navigator.of(context).popUntil((route) => route.isFirst),
                    child: const Text('Back to Home'),
                  ),
                ],
              ),
            ),
          ),
        ],
      ),
    );
  }

  Widget _row(String label, String value, {bool bold = false, bool highlight = false, bool positive = false}) {
    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 4),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(label, style: const TextStyle(fontSize: 13, color: RdColors.muted)),
          const SizedBox(width: 12),
          Expanded(
            child: Text(
              value,
              textAlign: TextAlign.right,
              style: TextStyle(
                fontSize: bold ? 15 : 13,
                fontWeight: bold || highlight || positive ? FontWeight.w700 : FontWeight.w500,
                color: highlight
                    ? RdColors.primary
                    : positive
                        ? RdColors.tertiary
                        : RdColors.ink,
              ),
            ),
          ),
        ],
      ),
    );
  }
}
