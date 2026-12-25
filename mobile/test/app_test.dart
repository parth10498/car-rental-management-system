import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:royaldrive_mobile/core/format.dart';
import 'package:royaldrive_mobile/core/theme.dart';
import 'package:royaldrive_mobile/models/models.dart';
import 'package:royaldrive_mobile/screens/policy_screen.dart';
import 'package:royaldrive_mobile/widgets/fleet_vehicle_card.dart';

void main() {
  group('Format & slot helpers', () {
    test('formats INR currency properly', () {
      expect(formatCurrency('15000.00'), '₹15,000');
      expect(formatCurrency('24500.50'), '₹24,500.5');
    });

    test('builds WhatsApp URI with Indian country code', () {
      final uri = buildWhatsAppUri('9712165616', 'Hello RoyalDrive');
      expect(uri.toString(), 'https://wa.me/919712165616?text=Hello%20RoyalDrive');
    });

    test('computes overnight slot window onto next day', () {
      final result = computeSlotWindow('2026-12-26', '23:30', 12);
      expect(result.endDate, '2026-12-27');
      expect(result.endTime, '11:30');
      expect(result.dayOffset, 1);
    });
  });

  group('Model parsing', () {
    test('parses Car and Quote with driver, slots, coupon, and GST fields', () {
      final car = Car.fromJson({
        'id': 1,
        'name': 'Mercedes-Benz S-Class',
        'slug': 'mercedes-s-class',
        'make': 'Mercedes-Benz',
        'model': 'S450',
        'year': 2025,
        'seats': 4,
        'transmission': 'automatic',
        'fuel_type': 'hybrid',
        'color': 'Obsidian Black',
        'daily_rate': '24000.00',
        'is_featured': true,
        'driver_required': true,
        'driver': {'id': 7, 'name': 'Ramesh Chauhan', 'experience_years': 12},
        'time_slots': [
          {'time_slot_id': 1, 'name': '3 Hours', 'hours': 3, 'effective_rate': '7500.00'},
          {'time_slot_id': 2, 'name': '12 Hours', 'hours': 12, 'effective_rate': '15000.00'},
        ],
      });

      expect(car.driverRequired, isTrue);
      expect(car.driver?.name, 'Ramesh Chauhan');
      expect(car.timeSlots.length, 2);

      final quote = Quote.fromJson({
        'car_id': 1,
        'start_date': '2026-12-28',
        'end_date': '2026-12-28',
        'rental_days': 1,
        'daily_rate': '15000.00',
        'subtotal': '15000.00',
        'discount': '1500.00',
        'coupon_code': 'ROYAL10',
        'gst_percent': '18.00',
        'gst_amount': '2430.00',
        'total': '15930.00',
        'currency': 'INR',
        'is_available': true,
      });

      expect(quote.couponCode, 'ROYAL10');
      expect(quote.discount, '1500.00');
      expect(quote.total, '15930.00');
    });
  });

  group('FleetVehicleCard', () {
    testWidgets('updates displayed price when tapping time slot chip', (tester) async {
      final car = Car(
        id: 1,
        name: 'BMW 7 Series',
        slug: 'bmw-7-series',
        make: 'BMW',
        model: '740i',
        year: 2026,
        seats: 4,
        transmission: 'automatic',
        fuelType: 'petrol',
        color: 'Black',
        dailyRate: '20000.00',
        isFeatured: true,
        driverRequired: true,
        driver: const DriverInfo(id: 2, name: 'Vikram Solanki', experienceYears: 10),
        timeSlots: const [
          CarTimeSlot(timeSlotId: 10, name: '3 Hours', hours: 3, effectiveRate: '6500.00'),
          CarTimeSlot(timeSlotId: 11, name: '12 Hours', hours: 12, effectiveRate: '12500.00'),
        ],
      );

      int? tappedSlot;
      await tester.pumpWidget(
        MaterialApp(
          theme: RoyalDriveTheme.light(),
          home: Scaffold(
            body: SingleChildScrollView(
              child: FleetVehicleCard(
                car: car,
                onOpenDetail: (_, slotId) => tappedSlot = slotId,
                onBookNow: (_, slotId) => tappedSlot = slotId,
              ),
            ),
          ),
        ),
      );

      expect(find.text('₹20,000'), findsOneWidget);
      expect(find.text('Driver mandatory'), findsOneWidget);

      await tester.ensureVisible(find.text('3h'));
      await tester.tap(find.text('3h'));
      await tester.pumpAndSettle();
      expect(find.text('₹6,500'), findsOneWidget);

      await tester.ensureVisible(find.text('Book Now'));
      await tester.tap(find.text('Book Now'));
      expect(tappedSlot, 10);
    });
  });

  group('PolicyScreen', () {
    testWidgets('renders Privacy Policy and Terms & Conditions content', (tester) async {
      final settings = SiteSettings.fromJson({
        'business_name': 'RoyalDrive Rentals',
        'privacy_content': 'Custom privacy policy copy.',
        'terms_content': 'Custom terms copy.',
      });

      await tester.pumpWidget(
        MaterialApp(
          theme: RoyalDriveTheme.light(),
          home: PolicyScreen(kind: PolicyKind.privacy, settings: settings),
        ),
      );
      expect(find.text('Privacy Policy'), findsWidgets);
      expect(find.text('Custom privacy policy copy.'), findsOneWidget);

      await tester.pumpWidget(
        MaterialApp(
          theme: RoyalDriveTheme.light(),
          home: PolicyScreen(kind: PolicyKind.terms, settings: settings),
        ),
      );
      expect(find.text('Terms & Conditions'), findsWidgets);
      expect(find.text('Custom terms copy.'), findsOneWidget);
    });
  });
}
