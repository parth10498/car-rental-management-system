<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <title>Booking Notification</title>
</head>
<body style="font-family: Arial, sans-serif; color: #1c1917; line-height: 1.6; max-width: 600px; margin: 0 auto; padding: 24px;">
    <h2 style="margin-bottom: 8px; color: #1c1917;">
        {{ $businessSettings['business_name'] ?? 'RoyalDrive Rentals' }}
    </h2>

    @if ($eventType === 'submitted')
        <p>Hello {{ $booking->customer_name }},</p>
        <p>Thank you for submitting your booking request. Please note that your request is currently <strong>pending review</strong> and is not yet confirmed.</p>
    @elseif ($eventType === 'confirmed')
        <p>Hello {{ $booking->customer_name }},</p>
        <p>Great news! Your booking <strong>{{ $booking->reference }}</strong> has been <strong>confirmed</strong>.</p>
    @elseif ($eventType === 'rejected')
        <p>Hello {{ $booking->customer_name }},</p>
        <p>We regret to inform you that booking request <strong>{{ $booking->reference }}</strong> could not be confirmed.</p>
    @elseif ($eventType === 'cancelled')
        <p>Hello {{ $booking->customer_name }},</p>
        <p>Your booking <strong>{{ $booking->reference }}</strong> has been <strong>cancelled</strong>.</p>
    @elseif ($eventType === 'admin_new')
        <p>A new guest booking request has arrived and requires admin review.</p>
    @endif

    <table style="width: 100%; border-collapse: collapse; margin: 16px 0; background: #fafaf9; border: 1px solid #e7e5e4;">
        <tr>
            <td style="padding: 8px 12px; font-weight: bold;">Reference</td>
            <td style="padding: 8px 12px;">{{ $booking->reference }}</td>
        </tr>
        <tr>
            <td style="padding: 8px 12px; font-weight: bold;">Vehicle</td>
            <td style="padding: 8px 12px;">{{ $booking->car?->name }}</td>
        </tr>
        <tr>
            <td style="padding: 8px 12px; font-weight: bold;">Dates (Inclusive)</td>
            <td style="padding: 8px 12px;">{{ $booking->start_date?->format('Y-m-d') }} to {{ $booking->end_date?->format('Y-m-d') }} ({{ $booking->rental_days }} day(s))</td>
        </tr>
        <tr>
            <td style="padding: 8px 12px; font-weight: bold;">Estimated Total</td>
            <td style="padding: 8px 12px;">{{ $booking->currency }} {{ $booking->total }}</td>
        </tr>
        <tr>
            <td style="padding: 8px 12px; font-weight: bold;">Status</td>
            <td style="padding: 8px 12px; text-transform: uppercase;">{{ $booking->status->value }}</td>
        </tr>
        @if ($reason)
            <tr>
                <td style="padding: 8px 12px; font-weight: bold;">Note / Reason</td>
                <td style="padding: 8px 12px;">{{ $reason }}</td>
            </tr>
        @endif
    </table>

    <p style="font-size: 14px; color: #57534e;">
        Need assistance? Contact us at
        <strong>{{ $businessSettings['contact_phone'] ?? '' }}</strong> or
        <strong>{{ $businessSettings['contact_email'] ?? '' }}</strong>.
    </p>
</body>
</html>
