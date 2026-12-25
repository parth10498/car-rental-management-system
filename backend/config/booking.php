<?php

return [
    'timezone' => env('BUSINESS_TIMEZONE', 'Asia/Kolkata'),
    'currency' => env('BUSINESS_CURRENCY', 'INR'),
    'max_rental_days' => (int) env('BOOKING_MAX_DAYS', 30),
    'max_advance_days' => (int) env('BOOKING_MAX_ADVANCE_DAYS', 365),
    'media_disk' => env('MEDIA_DISK', 'public'),
    'max_images_per_car' => (int) env('CAR_MAX_IMAGES', 8),
    'max_image_kb' => (int) env('CAR_IMAGE_MAX_KB', 5120),
    'allow_international_phone' => (bool) env('ALLOW_INTERNATIONAL_PHONE', false),
    'completion_requires_end_date_reached' => (bool) env('BOOKING_COMPLETION_REQUIRES_END_DATE', true),
    'deadlock_retry_attempts' => 3,
];
