<?php

namespace App\Mail;

use App\Models\Booking;
use Illuminate\Bus\Queueable;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Queue\SerializesModels;

class BookingStatusMail extends Mailable
{
    use Queueable, SerializesModels;

    public function __construct(
        public readonly Booking $booking,
        public readonly string $eventType,
        public readonly array $businessSettings,
        public readonly ?string $reason = null,
    ) {}

    public function envelope(): Envelope
    {
        $brand = $this->businessSettings['business_name'] ?? config('app.name');
        $ref = $this->booking->reference;

        $subject = match ($this->eventType) {
            'submitted' => "[{$brand}] Booking Request Received — {$ref}",
            'confirmed' => "[{$brand}] Booking Confirmed — {$ref}",
            'rejected' => "[{$brand}] Booking Request Update — {$ref}",
            'cancelled' => "[{$brand}] Booking Cancelled — {$ref}",
            'admin_new' => "[{$brand}] New Booking Request {$ref}",
            default => "[{$brand}] Booking Notification — {$ref}",
        };

        return new Envelope(subject: $subject);
    }

    public function content(): Content
    {
        return new Content(
            view: 'emails.booking-status',
        );
    }
}
