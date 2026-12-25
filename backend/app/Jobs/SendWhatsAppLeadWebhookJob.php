<?php

namespace App\Jobs;

use App\Models\Booking;
use App\Services\SettingsService;
use App\Services\WhatsAppLeadWebhookService;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Bus\Dispatchable;
use Illuminate\Queue\InteractsWithQueue;
use Illuminate\Queue\SerializesModels;

class SendWhatsAppLeadWebhookJob implements ShouldQueue
{
    use Dispatchable, InteractsWithQueue, Queueable, SerializesModels;

    public int $tries = 3;

    public int $backoff = 30;

    public function __construct(
        public readonly int $bookingId,
    ) {}

    public function handle(SettingsService $settings, WhatsAppLeadWebhookService $webhook): void
    {
        $booking = Booking::query()
            ->with(['car.category', 'car.driver', 'occasion', 'timeSlot'])
            ->find($this->bookingId);

        if (! $booking) {
            return;
        }

        $webhook->dispatchBookingLead($booking, $settings->all());
    }
}
