import '../core/config.dart';

class SiteSettings {
  final String businessName;
  final String businessTagline;
  final String contactPhone;
  final String contactEmail;
  final String whatsappNumber;
  final String businessAddress;
  final String timezone;
  final String currency;
  final double gstPercent;
  final String heroTitle;
  final String heroSubtitle;
  final String? privacyContent;
  final String? termsContent;

  const SiteSettings({
    required this.businessName,
    required this.businessTagline,
    required this.contactPhone,
    required this.contactEmail,
    required this.whatsappNumber,
    required this.businessAddress,
    required this.timezone,
    required this.currency,
    required this.gstPercent,
    required this.heroTitle,
    required this.heroSubtitle,
    this.privacyContent,
    this.termsContent,
  });

  factory SiteSettings.fromJson(Map<String, dynamic> json) => SiteSettings(
        businessName: (json['business_name'] ?? 'RoyalDrive Rentals').toString(),
        businessTagline: (json['business_tagline'] ?? 'Curated Luxury & Occasion Vehicles').toString(),
        contactPhone: (json['contact_phone'] ?? '+919712165616').toString(),
        contactEmail: (json['contact_email'] ?? '').toString(),
        whatsappNumber: (json['whatsapp_number'] ?? '+919712165616').toString(),
        businessAddress: (json['business_address'] ?? '14 Dumas Road, Piplod, Surat, Gujarat 395007').toString(),
        timezone: (json['timezone'] ?? 'Asia/Kolkata').toString(),
        currency: (json['currency'] ?? 'INR').toString(),
        gstPercent: double.tryParse(json['gst_percent']?.toString() ?? '0') ?? 0,
        heroTitle: (json['hero_title'] ?? 'Arrive Unforgettable for Every Celebration').toString(),
        heroSubtitle: (json['hero_subtitle'] ?? 'Handpicked luxury sedans, vintage classics, and executive SUVs.').toString(),
        privacyContent: json['privacy_content']?.toString(),
        termsContent: json['terms_content']?.toString(),
      );

  factory SiteSettings.fallback() => const SiteSettings(
        businessName: 'RoyalDrive Rentals',
        businessTagline: 'Curated Luxury & Occasion Vehicles',
        contactPhone: '+919712165616',
        contactEmail: 'concierge@royaldriverentals.example',
        whatsappNumber: '+919712165616',
        businessAddress: '14 Dumas Road, Piplod, Surat, Gujarat 395007',
        timezone: 'Asia/Kolkata',
        currency: 'INR',
        gstPercent: 0,
        heroTitle: 'Arrive Unforgettable for Every Celebration',
        heroSubtitle: 'Handpicked luxury sedans, vintage classics, and executive SUVs for weddings and VIP events.',
      );
}

class Category {
  final int id;
  final String name;
  final String slug;
  final String? description;
  final int? carsCount;

  const Category({
    required this.id,
    required this.name,
    required this.slug,
    this.description,
    this.carsCount,
  });

  factory Category.fromJson(Map<String, dynamic> json) => Category(
        id: (json['id'] as num).toInt(),
        name: (json['name'] ?? '').toString(),
        slug: (json['slug'] ?? '').toString(),
        description: json['description']?.toString(),
        carsCount: (json['cars_count'] as num?)?.toInt(),
      );
}

class Occasion {
  final int id;
  final String name;
  final String slug;
  final String? description;

  const Occasion({
    required this.id,
    required this.name,
    required this.slug,
    this.description,
  });

  factory Occasion.fromJson(Map<String, dynamic> json) => Occasion(
        id: (json['id'] as num).toInt(),
        name: (json['name'] ?? '').toString(),
        slug: (json['slug'] ?? '').toString(),
        description: json['description']?.toString(),
      );
}

class Amenity {
  final int id;
  final String name;

  const Amenity({required this.id, required this.name});

  factory Amenity.fromJson(Map<String, dynamic> json) => Amenity(
        id: (json['id'] as num).toInt(),
        name: (json['name'] ?? '').toString(),
      );
}

class CarTimeSlot {
  final int timeSlotId;
  final String name;
  final int hours;
  final String effectiveRate;

  const CarTimeSlot({
    required this.timeSlotId,
    required this.name,
    required this.hours,
    required this.effectiveRate,
  });

  factory CarTimeSlot.fromJson(Map<String, dynamic> json) => CarTimeSlot(
        timeSlotId: (json['time_slot_id'] ?? json['id'] as num).toInt(),
        name: (json['name'] ?? '${json['hours'] ?? 24}h').toString(),
        hours: (json['hours'] as num?)?.toInt() ?? 24,
        effectiveRate: (json['effective_rate'] ?? json['rate'] ?? '0.00').toString(),
      );
}

class DriverInfo {
  final int id;
  final String name;
  final int experienceYears;
  final String? languages;

  const DriverInfo({
    required this.id,
    required this.name,
    required this.experienceYears,
    this.languages,
  });

  factory DriverInfo.fromJson(Map<String, dynamic> json) => DriverInfo(
        id: (json['id'] as num).toInt(),
        name: (json['name'] ?? '').toString(),
        experienceYears: (json['experience_years'] as num?)?.toInt() ?? 0,
        languages: json['languages']?.toString(),
      );
}

class CarImage {
  final int id;
  final String url;
  final String thumbnailUrl;
  final String altText;
  final bool isPrimary;

  const CarImage({
    required this.id,
    required this.url,
    required this.thumbnailUrl,
    required this.altText,
    required this.isPrimary,
  });

  factory CarImage.fromJson(Map<String, dynamic> json) {
    final fullUrl = AppConfig.resolveMediaUrl(json['url']?.toString());
    final thumbUrl = AppConfig.resolveMediaUrl(json['thumbnail_url']?.toString());
    return CarImage(
      id: (json['id'] as num).toInt(),
      url: fullUrl,
      thumbnailUrl: thumbUrl.isNotEmpty ? thumbUrl : fullUrl,
      altText: (json['alt_text'] ?? '').toString(),
      isPrimary: json['is_primary'] == true,
    );
  }
}

class Car {
  final int id;
  final String name;
  final String slug;
  final String make;
  final String model;
  final int? year;
  final int seats;
  final String transmission;
  final String fuelType;
  final String color;
  final String? description;
  final String dailyRate;
  final bool isFeatured;
  final bool driverRequired;
  final DriverInfo? driver;
  final Category? category;
  final List<CarImage> images;
  final List<Occasion> occasions;
  final List<Amenity> amenities;
  final List<CarTimeSlot> timeSlots;

  const Car({
    required this.id,
    required this.name,
    required this.slug,
    required this.make,
    required this.model,
    this.year,
    required this.seats,
    required this.transmission,
    required this.fuelType,
    required this.color,
    this.description,
    required this.dailyRate,
    required this.isFeatured,
    required this.driverRequired,
    this.driver,
    this.category,
    this.images = const [],
    this.occasions = const [],
    this.amenities = const [],
    this.timeSlots = const [],
  });

  CarImage? get primaryImage {
    if (images.isEmpty) return null;
    return images.firstWhere((img) => img.isPrimary, orElse: () => images.first);
  }

  factory Car.fromJson(Map<String, dynamic> json) => Car(
        id: (json['id'] as num).toInt(),
        name: (json['name'] ?? '').toString(),
        slug: (json['slug'] ?? '').toString(),
        make: (json['make'] ?? '').toString(),
        model: (json['model'] ?? '').toString(),
        year: (json['year'] as num?)?.toInt(),
        seats: (json['seats'] as num?)?.toInt() ?? 4,
        transmission: (json['transmission'] ?? 'automatic').toString(),
        fuelType: (json['fuel_type'] ?? 'petrol').toString(),
        color: (json['color'] ?? '').toString(),
        description: json['description']?.toString(),
        dailyRate: (json['daily_rate'] ?? '0.00').toString(),
        isFeatured: json['is_featured'] == true,
        driverRequired: json['driver_required'] == true,
        driver: json['driver'] is Map<String, dynamic>
            ? DriverInfo.fromJson(json['driver'] as Map<String, dynamic>)
            : null,
        category: json['category'] is Map<String, dynamic>
            ? Category.fromJson(json['category'] as Map<String, dynamic>)
            : null,
        images: (json['images'] as List<dynamic>? ?? [])
            .whereType<Map<String, dynamic>>()
            .map(CarImage.fromJson)
            .toList(),
        occasions: (json['occasions'] as List<dynamic>? ?? [])
            .whereType<Map<String, dynamic>>()
            .map(Occasion.fromJson)
            .toList(),
        amenities: (json['amenities'] as List<dynamic>? ?? [])
            .whereType<Map<String, dynamic>>()
            .map(Amenity.fromJson)
            .toList(),
        timeSlots: (json['time_slots'] as List<dynamic>? ?? [])
            .whereType<Map<String, dynamic>>()
            .map(CarTimeSlot.fromJson)
            .toList(),
      );
}

class Coupon {
  final int id;
  final String code;
  final String name;
  final String? description;
  final String discountType;
  final String discountValue;
  final String minSubtotal;
  final String? maxDiscount;

  const Coupon({
    required this.id,
    required this.code,
    required this.name,
    this.description,
    required this.discountType,
    required this.discountValue,
    required this.minSubtotal,
    this.maxDiscount,
  });

  String get badgeLabel =>
      discountType == 'percent' ? '${double.tryParse(discountValue)?.toStringAsFixed(0) ?? discountValue}% OFF' : '₹${double.tryParse(discountValue)?.toStringAsFixed(0) ?? discountValue} OFF';

  factory Coupon.fromJson(Map<String, dynamic> json) => Coupon(
        id: (json['id'] as num).toInt(),
        code: (json['code'] ?? '').toString(),
        name: (json['name'] ?? '').toString(),
        description: json['description']?.toString(),
        discountType: (json['discount_type'] ?? 'percent').toString(),
        discountValue: (json['discount_value'] ?? '0').toString(),
        minSubtotal: (json['min_subtotal'] ?? '0').toString(),
        maxDiscount: json['max_discount']?.toString(),
      );
}

class Quote {
  final int carId;
  final int? timeSlotId;
  final String? timeSlotName;
  final String startDate;
  final String endDate;
  final String? pickupTime;
  final String? endTime;
  final int rentalDays;
  final String dailyRate;
  final String subtotal;
  final String gstPercent;
  final String gstAmount;
  final String discount;
  final String? couponCode;
  final String? couponName;
  final String? couponError;
  final String total;
  final String currency;
  final bool isAvailable;

  const Quote({
    required this.carId,
    this.timeSlotId,
    this.timeSlotName,
    required this.startDate,
    required this.endDate,
    this.pickupTime,
    this.endTime,
    required this.rentalDays,
    required this.dailyRate,
    required this.subtotal,
    required this.gstPercent,
    required this.gstAmount,
    required this.discount,
    this.couponCode,
    this.couponName,
    this.couponError,
    required this.total,
    required this.currency,
    required this.isAvailable,
  });

  factory Quote.fromJson(Map<String, dynamic> json) => Quote(
        carId: (json['car_id'] as num?)?.toInt() ?? 0,
        timeSlotId: (json['time_slot_id'] as num?)?.toInt(),
        timeSlotName: json['time_slot_name']?.toString(),
        startDate: (json['start_date'] ?? '').toString(),
        endDate: (json['end_date'] ?? '').toString(),
        pickupTime: json['pickup_time']?.toString(),
        endTime: json['end_time']?.toString(),
        rentalDays: (json['rental_days'] as num?)?.toInt() ?? 1,
        dailyRate: (json['daily_rate'] ?? '0.00').toString(),
        subtotal: (json['subtotal'] ?? '0.00').toString(),
        gstPercent: (json['gst_percent'] ?? '0.00').toString(),
        gstAmount: (json['gst_amount'] ?? '0.00').toString(),
        discount: (json['discount'] ?? '0.00').toString(),
        couponCode: json['coupon_code']?.toString(),
        couponName: json['coupon_name']?.toString(),
        couponError: json['coupon_error']?.toString(),
        total: (json['total'] ?? '0.00').toString(),
        currency: (json['currency'] ?? 'INR').toString(),
        isAvailable: json['is_available'] != false,
      );
}

class PublicBookingConfirmation {
  final String reference;
  final String status;
  final String? carName;
  final bool driverRequired;
  final String? driverName;
  final String? timeSlotName;
  final String startDate;
  final String endDate;
  final String? pickupTime;
  final String? endTime;
  final String? pickupAddress;
  final int rentalDays;
  final String subtotal;
  final String discount;
  final String? couponCodeSnapshot;
  final String gstPercentSnapshot;
  final String gstAmount;
  final String total;
  final String currency;

  const PublicBookingConfirmation({
    required this.reference,
    required this.status,
    this.carName,
    required this.driverRequired,
    this.driverName,
    this.timeSlotName,
    required this.startDate,
    required this.endDate,
    this.pickupTime,
    this.endTime,
    this.pickupAddress,
    required this.rentalDays,
    required this.subtotal,
    required this.discount,
    this.couponCodeSnapshot,
    required this.gstPercentSnapshot,
    required this.gstAmount,
    required this.total,
    required this.currency,
  });

  factory PublicBookingConfirmation.fromJson(Map<String, dynamic> json) => PublicBookingConfirmation(
        reference: (json['reference'] ?? '').toString(),
        status: (json['status'] ?? 'pending').toString(),
        carName: json['car_name']?.toString(),
        driverRequired: json['driver_required'] == true,
        driverName: json['driver_name']?.toString(),
        timeSlotName: json['time_slot_name']?.toString(),
        startDate: (json['start_date'] ?? '').toString(),
        endDate: (json['end_date'] ?? '').toString(),
        pickupTime: json['pickup_time']?.toString(),
        endTime: json['end_time']?.toString(),
        pickupAddress: json['pickup_address']?.toString(),
        rentalDays: (json['rental_days'] as num?)?.toInt() ?? 1,
        subtotal: (json['subtotal'] ?? '0.00').toString(),
        discount: (json['discount'] ?? '0.00').toString(),
        couponCodeSnapshot: json['coupon_code_snapshot']?.toString(),
        gstPercentSnapshot: (json['gst_percent_snapshot'] ?? '0.00').toString(),
        gstAmount: (json['gst_amount'] ?? '0.00').toString(),
        total: (json['total'] ?? '0.00').toString(),
        currency: (json['currency'] ?? 'INR').toString(),
      );
}
