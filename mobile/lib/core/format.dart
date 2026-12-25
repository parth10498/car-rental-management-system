import 'package:intl/intl.dart';

String formatCurrency(Object? amount, [String currency = 'INR']) {
  final value = double.tryParse(amount?.toString() ?? '0') ?? 0;
  final symbol = currency.toUpperCase() == 'INR' ? '₹' : '$currency ';
  final formatter = NumberFormat('#,##,##0.##', 'en_IN');
  return '$symbol${formatter.format(value)}';
}

String toYmd(DateTime date) {
  final y = date.year.toString().padLeft(4, '0');
  final m = date.month.toString().padLeft(2, '0');
  final d = date.day.toString().padLeft(2, '0');
  return '$y-$m-$d';
}

String formatReadableDate(String? ymd) {
  if (ymd == null || ymd.isEmpty) return '—';
  final parsed = DateTime.tryParse(ymd);
  if (parsed == null) return ymd;
  return DateFormat('d MMM yyyy').format(parsed);
}

String formatTime12h(String? hhmm) {
  if (hhmm == null || hhmm.isEmpty) return '';
  final parts = hhmm.split(':');
  if (parts.length < 2) return hhmm;
  final hour = int.tryParse(parts[0]) ?? 0;
  final minute = int.tryParse(parts[1]) ?? 0;
  final suffix = hour >= 12 ? 'PM' : 'AM';
  final h12 = hour % 12 == 0 ? 12 : hour % 12;
  return '$h12:${minute.toString().padLeft(2, '0')} $suffix';
}

class SlotWindowResult {
  final String endDate;
  final String endTime;
  final int dayOffset;

  const SlotWindowResult({
    required this.endDate,
    required this.endTime,
    required this.dayOffset,
  });
}

/// Computes end date/time cleanly for overnight time slots (e.g. 23:30 + 12h -> next day 11:30).
SlotWindowResult computeSlotWindow(String startDateYmd, String pickupTimeHhMm, int hours) {
  final dateParts = startDateYmd.split('-');
  final timeParts = pickupTimeHhMm.split(':');
  final year = int.tryParse(dateParts.elementAtOrNull(0) ?? '') ?? DateTime.now().year;
  final month = int.tryParse(dateParts.elementAtOrNull(1) ?? '') ?? DateTime.now().month;
  final day = int.tryParse(dateParts.elementAtOrNull(2) ?? '') ?? DateTime.now().day;
  final hour = int.tryParse(timeParts.elementAtOrNull(0) ?? '') ?? 10;
  final minute = int.tryParse(timeParts.elementAtOrNull(1) ?? '') ?? 0;

  final start = DateTime(year, month, day, hour, minute);
  final end = start.add(Duration(hours: hours));
  final startDateOnly = DateTime(start.year, start.month, start.day);
  final endDateOnly = DateTime(end.year, end.month, end.day);
  final offset = endDateOnly.difference(startDateOnly).inDays;

  final endTime = '${end.hour.toString().padLeft(2, '0')}:${end.minute.toString().padLeft(2, '0')}';
  return SlotWindowResult(
    endDate: toYmd(end),
    endTime: endTime,
    dayOffset: offset < 0 ? 0 : offset,
  );
}

Uri buildWhatsAppUri(String phone, String message) {
  var digits = phone.replaceAll(RegExp(r'\D'), '');
  if (digits.length == 10) {
    digits = '91$digits';
  }
  return Uri.parse('https://wa.me/$digits?text=${Uri.encodeComponent(message)}');
}

const List<({String value, String label})> kPickupTimeOptions = [
  (value: '06:00', label: '6:00 AM'),
  (value: '07:00', label: '7:00 AM'),
  (value: '08:00', label: '8:00 AM'),
  (value: '09:00', label: '9:00 AM'),
  (value: '10:00', label: '10:00 AM'),
  (value: '11:00', label: '11:00 AM'),
  (value: '12:00', label: '12:00 PM'),
  (value: '13:00', label: '1:00 PM'),
  (value: '14:00', label: '2:00 PM'),
  (value: '15:00', label: '3:00 PM'),
  (value: '16:00', label: '4:00 PM'),
  (value: '17:00', label: '5:00 PM'),
  (value: '18:00', label: '6:00 PM'),
  (value: '19:00', label: '7:00 PM'),
  (value: '20:00', label: '8:00 PM'),
  (value: '21:00', label: '9:00 PM'),
  (value: '22:00', label: '10:00 PM'),
  (value: '23:00', label: '11:00 PM'),
  (value: '23:30', label: '11:30 PM'),
];
