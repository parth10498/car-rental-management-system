import 'dart:convert';
import 'package:http/http.dart' as http;
import 'package:http_parser/http_parser.dart';
import 'package:image_picker/image_picker.dart';
import 'package:mime/mime.dart';
import '../core/config.dart';
import '../models/models.dart';

class ApiException implements Exception {
  final String message;
  final String? code;
  final int statusCode;
  final Map<String, List<String>> errors;

  const ApiException({
    required this.message,
    this.code,
    required this.statusCode,
    this.errors = const {},
  });

  String get firstDetail {
    for (final list in errors.values) {
      if (list.isNotEmpty) return list.first;
    }
    return message;
  }

  @override
  String toString() => firstDetail;
}

class ApiClient {
  final http.Client _http;
  final String baseUrl;

  ApiClient({http.Client? httpClient, String? baseUrl})
      : _http = httpClient ?? http.Client(),
        baseUrl = baseUrl ?? AppConfig.apiV1Base;

  Map<String, String> get _jsonHeaders => const {
        'Accept': 'application/json',
        'Content-Type': 'application/json',
      };

  Uri _uri(String path, [Map<String, String>? query]) {
    final cleanPath = path.startsWith('/') ? path : '/$path';
    return Uri.parse('$baseUrl$cleanPath').replace(queryParameters: query?.isEmpty == true ? null : query);
  }

  dynamic _decode(http.Response res) {
    Map<String, dynamic> body = {};
    if (res.body.isNotEmpty) {
      final decoded = jsonDecode(res.body);
      if (decoded is Map<String, dynamic>) {
        body = decoded;
      }
    }

    if (res.statusCode >= 200 && res.statusCode < 300) {
      return body['data'];
    }

    final parsedErrors = <String, List<String>>{};
    if (body['errors'] is Map) {
      (body['errors'] as Map).forEach((k, v) {
        if (v is List) {
          parsedErrors[k.toString()] = v.map((e) => e.toString()).toList();
        }
      });
    }

    throw ApiException(
      message: (body['message'] ?? 'Request failed (${res.statusCode})').toString(),
      code: body['code']?.toString(),
      statusCode: res.statusCode,
      errors: parsedErrors,
    );
  }

  Future<SiteSettings> fetchSiteSettings() async {
    final res = await _http.get(_uri('/site-settings'), headers: const {'Accept': 'application/json'});
    final data = _decode(res);
    if (data is Map<String, dynamic>) return SiteSettings.fromJson(data);
    return SiteSettings.fallback();
  }

  Future<List<Category>> fetchCategories() async {
    final res = await _http.get(_uri('/categories'), headers: const {'Accept': 'application/json'});
    final data = _decode(res) as List<dynamic>? ?? [];
    return data.whereType<Map<String, dynamic>>().map(Category.fromJson).toList();
  }

  Future<List<Occasion>> fetchOccasions() async {
    final res = await _http.get(_uri('/occasions'), headers: const {'Accept': 'application/json'});
    final data = _decode(res) as List<dynamic>? ?? [];
    return data.whereType<Map<String, dynamic>>().map(Occasion.fromJson).toList();
  }

  Future<List<Coupon>> fetchCoupons() async {
    final res = await _http.get(_uri('/coupons'), headers: const {'Accept': 'application/json'});
    final data = _decode(res) as List<dynamic>? ?? [];
    return data.whereType<Map<String, dynamic>>().map(Coupon.fromJson).toList();
  }

  Future<List<Car>> fetchCars({
    String? query,
    List<String>? categorySlugs,
    String? occasionSlug,
    int? minSeats,
    String? startDate,
    String? endDate,
    bool featured = false,
    int perPage = 20,
  }) async {
    final params = <String, String>{'per_page': '$perPage'};
    if (query != null && query.trim().isNotEmpty) params['q'] = query.trim();
    if (categorySlugs != null && categorySlugs.isNotEmpty) {
      params['category'] = categorySlugs.join(',');
    }
    if (occasionSlug != null && occasionSlug.isNotEmpty) params['occasion'] = occasionSlug;
    if (minSeats != null && minSeats > 0) params['seats'] = '$minSeats';
    if (startDate != null && endDate != null && startDate.isNotEmpty && endDate.isNotEmpty) {
      params['start_date'] = startDate;
      params['end_date'] = endDate;
    }
    if (featured) params['featured'] = '1';

    final res = await _http.get(_uri('/cars', params), headers: const {'Accept': 'application/json'});
    final data = _decode(res) as List<dynamic>? ?? [];
    return data.whereType<Map<String, dynamic>>().map(Car.fromJson).toList();
  }

  Future<Car> fetchCar(String slug) async {
    final res = await _http.get(_uri('/cars/${Uri.encodeComponent(slug)}'), headers: const {'Accept': 'application/json'});
    final data = _decode(res) as Map<String, dynamic>;
    return Car.fromJson(data);
  }

  Future<Quote> calculateQuote(
    String slug, {
    required String startDate,
    required String endDate,
    int? occasionId,
    int? timeSlotId,
    String? pickupTime,
    String? couponCode,
  }) async {
    final payload = <String, dynamic>{
      'start_date': startDate,
      'end_date': endDate,
      'occasion_id': occasionId,
      'time_slot_id': timeSlotId,
      'pickup_time': pickupTime,
      'coupon_code': (couponCode != null && couponCode.trim().isNotEmpty) ? couponCode.trim().toUpperCase() : null,
    };

    final res = await _http.post(
      _uri('/cars/${Uri.encodeComponent(slug)}/quote'),
      headers: _jsonHeaders,
      body: jsonEncode(payload),
    );
    final data = _decode(res) as Map<String, dynamic>;
    return Quote.fromJson(data);
  }

  Future<PublicBookingConfirmation> submitBooking({
    required String idempotencyKey,
    required int carId,
    required int occasionId,
    int? timeSlotId,
    required String startDate,
    required String endDate,
    String? pickupTime,
    String? couponCode,
    required String customerName,
    required String email,
    required String phone,
    required String pickupAddress,
    String? pickupMapUrl,
    String? dropoffAddress,
    String? notes,
    String? acceptedTotal,
    XFile? aadhaarFile,
    XFile? licenseFile,
  }) async {
    final request = http.MultipartRequest('POST', _uri('/bookings'));
    request.headers['Accept'] = 'application/json';
    request.headers['Idempotency-Key'] = idempotencyKey;

    request.fields['car_id'] = '$carId';
    request.fields['occasion_id'] = '$occasionId';
    if (timeSlotId != null) request.fields['time_slot_id'] = '$timeSlotId';
    request.fields['start_date'] = startDate;
    request.fields['end_date'] = endDate;
    if (pickupTime != null && pickupTime.isNotEmpty) request.fields['pickup_time'] = pickupTime;
    if (couponCode != null && couponCode.trim().isNotEmpty) {
      request.fields['coupon_code'] = couponCode.trim().toUpperCase();
    }
    request.fields['customer_name'] = customerName.trim();
    request.fields['email'] = email.trim().toLowerCase();
    request.fields['phone'] = phone.trim();
    request.fields['pickup_address'] = pickupAddress.trim();
    if (pickupMapUrl != null && pickupMapUrl.trim().isNotEmpty) {
      request.fields['pickup_map_url'] = pickupMapUrl.trim();
    }
    if (dropoffAddress != null && dropoffAddress.trim().isNotEmpty) {
      request.fields['dropoff_address'] = dropoffAddress.trim();
    }
    if (notes != null && notes.trim().isNotEmpty) {
      request.fields['notes'] = notes.trim();
    }
    if (acceptedTotal != null && acceptedTotal.isNotEmpty) {
      request.fields['accepted_total'] = acceptedTotal;
    }
    request.fields['accept_terms'] = '1';

    Future<void> attachFile(String field, XFile file) async {
      final bytes = await file.readAsBytes();
      final mime = file.mimeType ?? lookupMimeType(file.name, headerBytes: bytes) ?? 'image/jpeg';
      final parts = mime.split('/');
      request.files.add(http.MultipartFile.fromBytes(
        field,
        bytes,
        filename: file.name,
        contentType: MediaType(parts.first, parts.length > 1 ? parts[1] : 'jpeg'),
      ));
    }

    if (aadhaarFile != null) await attachFile('aadhaar_document', aadhaarFile);
    if (licenseFile != null) await attachFile('driving_license_document', licenseFile);

    final streamed = await _http.send(request);
    final res = await http.Response.fromStream(streamed);
    final data = _decode(res) as Map<String, dynamic>;
    return PublicBookingConfirmation.fromJson(data);
  }

  Future<void> submitEnquiry({
    required String name,
    required String email,
    String? phone,
    required String message,
  }) async {
    final res = await _http.post(
      _uri('/enquiries'),
      headers: _jsonHeaders,
      body: jsonEncode({
        'name': name.trim(),
        'email': email.trim(),
        'phone': (phone != null && phone.trim().isNotEmpty) ? phone.trim() : null,
        'message': message.trim(),
      }),
    );
    _decode(res);
  }
}
