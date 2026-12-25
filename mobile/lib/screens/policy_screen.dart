import 'package:flutter/material.dart';
import '../core/theme.dart';
import '../models/models.dart';

enum PolicyKind { privacy, terms }

class PolicyScreen extends StatelessWidget {
  final PolicyKind kind;
  final SiteSettings settings;

  const PolicyScreen({
    super.key,
    required this.kind,
    required this.settings,
  });

  static const _defaultPrivacy =
      'We collect only the contact and booking itinerary details required to evaluate and fulfill your car rental request. '
      'KYC documents (Driving License / Aadhaar) uploaded during booking are used solely for verification by our dispatch desk '
      'and are not shared with third parties.';

  static const _defaultTerms =
      'Booking requests remain pending until confirmed by our dispatch desk. No online payment is collected when submitting '
      'a request. Rental days are calculated inclusively per calendar date, and overnight time slots automatically extend '
      'into the next day for the reserved window. For self-drive vehicles, a valid Driving License must be provided.';

  @override
  Widget build(BuildContext context) {
    final isPrivacy = kind == PolicyKind.privacy;
    final title = isPrivacy ? 'Privacy Policy' : 'Terms & Conditions';
    final raw = isPrivacy ? settings.privacyContent : settings.termsContent;
    final content = (raw != null && raw.trim().isNotEmpty)
        ? raw.trim()
        : (isPrivacy ? _defaultPrivacy : _defaultTerms);

    return Scaffold(
      appBar: AppBar(title: Text(title)),
      body: ListView(
        padding: const EdgeInsets.all(16),
        children: [
          Text(
            settings.businessName.toUpperCase(),
            style: const TextStyle(
              fontSize: 11,
              fontWeight: FontWeight.w700,
              letterSpacing: 1.1,
              color: RdColors.secondary,
            ),
          ),
          const SizedBox(height: 4),
          Text(
            title,
            style: const TextStyle(
              fontSize: 26,
              fontWeight: FontWeight.w700,
              color: RdColors.ink,
            ),
          ),
          const SizedBox(height: 14),
          Card(
            child: Padding(
              padding: const EdgeInsets.all(18),
              child: Text(
                content,
                style: const TextStyle(
                  fontSize: 14,
                  height: 1.6,
                  color: RdColors.ink,
                ),
              ),
            ),
          ),
          const SizedBox(height: 16),
          Text(
            'For questions, contact ${settings.contactPhone} · ${settings.businessAddress}',
            style: const TextStyle(fontSize: 12, color: RdColors.muted),
          ),
        ],
      ),
    );
  }
}
