<?php

namespace Database\Seeders;

use App\Models\Setting;
use Illuminate\Database\Seeder;

class SettingsSeeder extends Seeder
{
    public const DEFAULTS = [
        'business_name' => 'RoyalDrive Rentals',
        'business_tagline' => 'Curated Luxury & Occasion Vehicles',
        'contact_phone' => '+919712165616',
        'contact_email' => 'concierge@royaldriverentals.example',
        'whatsapp_number' => '+919712165616',
        'business_address' => 'Valod, Gujarat',
        'timezone' => 'Asia/Kolkata',
        'currency' => 'INR',
        'max_rental_days' => 30,
        'allow_international_phone' => false,
        'gst_percent' => 0,
        'whatsapp_lead_webhook_enabled' => false,
        'whatsapp_lead_webhook_url' => '',
        'whatsapp_lead_webhook_secret' => '',
        'hero_title' => 'Arrive Unforgettable for Every Celebration',
        'hero_subtitle' => 'Handpicked luxury sedans, vintage icons, and executive SUVs for weddings, engagements, birthdays, and corporate milestones.',
        'about_content' => 'RoyalDrive Rentals specializes in chauffeur-ready occasion vehicles across Gujarat and major Indian cities. Every vehicle is inspected, detailed, and scheduled with transparent pricing and dedicated concierge coordination.',
        'privacy_content' => 'We collect only the contact and itinerary details needed to process your booking request, coordinate vehicle dispatch, and maintain service records. We never sell personal data to third parties.',
        'terms_content' => 'Submitting a booking request does not confirm vehicle allocation until verified and confirmed by our dispatch desk. Rental days are billed on an inclusive calendar-day basis. Cancellations must be requested in advance with our support team.',
    ];

    public function run(): void
    {
        foreach (self::DEFAULTS as $key => $value) {
            Setting::query()->firstOrCreate(
                ['key' => $key],
                ['value' => $value]
            );
        }
    }
}
