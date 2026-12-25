<?php

namespace App\Services;

use App\Models\Booking;
use Illuminate\Http\Client\ConnectionException;
use Illuminate\Support\Facades\Http;
use RuntimeException;

class WhatsAppLeadWebhookService
{
    /**
     * Dispatch a booking lead payload to the configured webhook URL when enabled.
     */
    public function dispatchBookingLead(Booking $booking, array $settings): bool
    {
        $enabled = (bool) ($settings['whatsapp_lead_webhook_enabled'] ?? false);
        $url = trim((string) ($settings['whatsapp_lead_webhook_url'] ?? ''));

        if (! $enabled || $url === '') {
            return false;
        }

        $secret = trim((string) ($settings['whatsapp_lead_webhook_secret'] ?? ''));
        $payload = $this->buildBookingPayload($booking, $settings);

        $this->sendPayload($url, $secret, $payload);

        return true;
    }

    /**
     * Send a synthetic sample booking lead payload for Admin Settings verification.
     *
     * @return array{status: int, payload: array<string, mixed>}
     */
    public function sendTestLead(string $url, string $secret, array $settings, string $triggeredBy): array
    {
        $payload = $this->buildSamplePayload($settings, $triggeredBy);
        $status = $this->sendPayload(trim($url), trim($secret), $payload);

        return [
            'status' => $status,
            'payload' => $payload,
        ];
    }

    /**
     * @return array<string, mixed>
     */
    public function buildBookingPayload(Booking $booking, array $settings): array
    {
        $car = $booking->car;
        $driver = $car?->driver;
        $currency = (string) ($booking->currency ?: ($settings['currency'] ?? 'INR'));

        $leadData = [
            'id' => $booking->id,
            'reference' => $booking->reference,
            'status' => $booking->status?->value ?? (string) $booking->status,
            'customer_name' => $booking->customer_name,
            'customer_phone' => $booking->phone,
            'customer_email' => $booking->email,
            'car_name' => $car?->name ?? 'Vehicle',
            'category' => $car?->category?->name,
            'occasion' => $booking->occasion?->name,
            'driver_mode' => $car?->driver_required ? 'With Driver' : 'Self Drive',
            'driver_name' => $driver?->name,
            'driver_phone' => $driver?->phone,
            'time_slot' => $booking->slot_name_snapshot ?: ($booking->timeSlot?->name),
            'slot_hours' => $booking->slot_hours_snapshot,
            'start_date' => $booking->start_date?->format('Y-m-d'),
            'end_date' => $booking->end_date?->format('Y-m-d'),
            'pickup_time' => $booking->pickup_time,
            'end_time' => $booking->end_time,
            'pickup_address' => $booking->pickup_address,
            'pickup_map_url' => $booking->pickup_map_url,
            'notes' => $booking->notes,
            'subtotal' => (string) $booking->subtotal,
            'gst_percent' => (string) ($booking->gst_percent_snapshot ?? '0.00'),
            'gst_amount' => (string) ($booking->gst_amount ?? '0.00'),
            'total' => (string) $booking->total,
            'currency' => $currency,
            'created_at' => $booking->created_at?->toIso8601String(),
        ];

        return [
            'event' => 'booking.lead.created',
            'is_test' => false,
            'sent_at' => now('UTC')->toIso8601String(),
            'business_name' => (string) ($settings['business_name'] ?? 'RoyalDrive Rentals'),
            'admin_whatsapp_number' => (string) ($settings['whatsapp_number'] ?? ''),
            'booking' => $leadData,
            'whatsapp_message' => $this->formatWhatsAppMessage($leadData, (string) ($settings['business_name'] ?? 'RoyalDrive Rentals')),
        ];
    }

    /**
     * @return array<string, mixed>
     */
    public function buildSamplePayload(array $settings, string $triggeredBy): array
    {
        $currency = (string) ($settings['currency'] ?? 'INR');
        $gstPercent = number_format((float) ($settings['gst_percent'] ?? 0), 2, '.', '');
        $subtotal = 15000.00;
        $gstAmount = round($subtotal * ((float) $gstPercent / 100), 2);
        $total = $subtotal + $gstAmount;

        $leadData = [
            'id' => 0,
            'reference' => 'CB-TESTLEAD01',
            'status' => 'pending',
            'customer_name' => 'Aarav Patel (Test Lead)',
            'customer_phone' => '+919712165616',
            'customer_email' => 'test-lead@example.com',
            'car_name' => 'Mercedes-Benz S-Class',
            'category' => 'Luxury Sedan',
            'occasion' => 'Wedding',
            'driver_mode' => 'With Driver',
            'driver_name' => 'Ramesh Chauhan',
            'driver_phone' => '+919825099887',
            'time_slot' => '12 Hours',
            'slot_hours' => 12,
            'start_date' => now()->addDays(2)->format('Y-m-d'),
            'end_date' => now()->addDays(2)->format('Y-m-d'),
            'pickup_time' => '10:00',
            'end_time' => '22:00',
            'pickup_address' => '14 Dumas Road, Piplod, Surat, Gujarat 395007',
            'pickup_map_url' => 'https://maps.google.com/?q=21.1591,72.7758',
            'notes' => "Sample webhook test triggered by {$triggeredBy}",
            'subtotal' => number_format($subtotal, 2, '.', ''),
            'gst_percent' => $gstPercent,
            'gst_amount' => number_format($gstAmount, 2, '.', ''),
            'total' => number_format($total, 2, '.', ''),
            'currency' => $currency,
            'created_at' => now('UTC')->toIso8601String(),
        ];

        return [
            'event' => 'booking.lead.test',
            'is_test' => true,
            'sent_at' => now('UTC')->toIso8601String(),
            'business_name' => (string) ($settings['business_name'] ?? 'RoyalDrive Rentals'),
            'admin_whatsapp_number' => (string) ($settings['whatsapp_number'] ?? ''),
            'booking' => $leadData,
            'whatsapp_message' => $this->formatWhatsAppMessage($leadData, (string) ($settings['business_name'] ?? 'RoyalDrive Rentals'), true),
        ];
    }

    /**
     * Format a ready-to-forward plain-text WhatsApp lead alert for Make/n8n/Zapier/custom gateways.
     *
     * @param  array<string, mixed>  $lead
     */
    private function formatWhatsAppMessage(array $lead, string $businessName, bool $isTest = false): string
    {
        $prefix = $isTest ? "[TEST LEAD] {$businessName}" : "New Booking Lead — {$businessName}";
        $schedule = $lead['start_date'] === $lead['end_date']
            ? (string) $lead['start_date']
            : "{$lead['start_date']} to {$lead['end_date']}";

        if (! empty($lead['pickup_time'])) {
            $window = ! empty($lead['end_time']) ? "{$lead['pickup_time']} - {$lead['end_time']}" : (string) $lead['pickup_time'];
            $schedule .= " ({$window})";
        }

        $lines = [
            $prefix,
            "Ref: {$lead['reference']}",
            "Customer: {$lead['customer_name']} ({$lead['customer_phone']})",
            "Vehicle: {$lead['car_name']} [{$lead['driver_mode']}]",
            "Schedule: {$schedule}",
        ];

        if (! empty($lead['time_slot'])) {
            $lines[] = "Slot: {$lead['time_slot']}";
        }

        if (! empty($lead['occasion'])) {
            $lines[] = "Occasion: {$lead['occasion']}";
        }

        if (! empty($lead['pickup_address'])) {
            $lines[] = "Pickup: {$lead['pickup_address']}";
        }

        if (! empty($lead['pickup_map_url'])) {
            $lines[] = "Map: {$lead['pickup_map_url']}";
        }

        $lines[] = "Total: {$lead['currency']} {$lead['total']} (incl. {$lead['gst_percent']}% GST)";

        return implode("\n", $lines);
    }

    /**
     * @param  array<string, mixed>  $payload
     */
    private function sendPayload(string $url, string $secret, array $payload): int
    {
        $encoded = json_encode($payload, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE);
        if ($encoded === false) {
            throw new RuntimeException('Failed to serialize WhatsApp lead webhook payload.');
        }

        $headers = [
            'Content-Type' => 'application/json',
            'Accept' => 'application/json',
            'User-Agent' => 'RoyalDrive-LeadWebhook/1.0',
        ];

        if ($secret !== '') {
            $headers['X-Webhook-Secret'] = $secret;
            $headers['X-Webhook-Signature'] = 'sha256='.hash_hmac('sha256', $encoded, $secret);
        }

        try {
            $response = Http::timeout(10)
                ->withHeaders($headers)
                ->withBody($encoded, 'application/json')
                ->post($url);
        } catch (ConnectionException $e) {
            throw new RuntimeException('Could not reach webhook URL: '.$e->getMessage(), 0, $e);
        }

        if ($response->failed()) {
            throw new RuntimeException(
                sprintf('Webhook endpoint responded with HTTP %d.', $response->status())
            );
        }

        return $response->status();
    }
}
