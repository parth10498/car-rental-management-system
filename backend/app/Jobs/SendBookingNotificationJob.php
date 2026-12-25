<?php

namespace App\Jobs;

use App\Mail\BookingStatusMail;
use App\Models\Booking;
use App\Services\SettingsService;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Bus\Dispatchable;
use Illuminate\Queue\InteractsWithQueue;
use Illuminate\Queue\SerializesModels;
use Illuminate\Support\Facades\Mail;

class SendBookingNotificationJob implements ShouldQueue
{
    use Dispatchable, InteractsWithQueue, Queueable, SerializesModels;

    public int $tries = 3;

    public int $backoff = 30;

    public function __construct(
        public readonly int $bookingId,
        public readonly string $eventType,
        public readonly ?string $reason = null,
    ) {}

    public function handle(SettingsService $settings): void
    {
        $booking = Booking::query()->with(['car', 'occasion'])->find($this->bookingId);
        if (! $booking) {
            return;
        }

        $publicSettings = $settings->publicSettings();

        if ($this->eventType === 'admin_new') {
            $adminEmail = $publicSettings['contact_email'] ?? config('mail.from.address');
            if ($adminEmail) {
                Mail::to($adminEmail)->send(new BookingStatusMail($booking, 'admin_new', $publicSettings, $this->reason));
            }

            return;
        }

        Mail::to($booking->email)->send(new BookingStatusMail($booking, $this->eventType, $publicSettings, $this->reason));
    }
}
