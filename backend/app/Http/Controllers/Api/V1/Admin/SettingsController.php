<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\SettingsIndexRequest;
use App\Http\Requests\Admin\SettingsUpdateRequest;
use App\Http\Requests\Admin\SettingsWebhookTestRequest;
use App\Services\AuditLogService;
use App\Services\SettingsService;
use App\Services\WhatsAppLeadWebhookService;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;
use RuntimeException;

class SettingsController extends Controller
{
    public function __construct(
        private readonly SettingsService $settings,
        private readonly AuditLogService $auditLog,
        private readonly WhatsAppLeadWebhookService $webhook,
    ) {}

    public function index(SettingsIndexRequest $request): JsonResponse
    {
        return ApiResponse::success($this->settings->all(), 'Settings retrieved.');
    }

    public function update(SettingsUpdateRequest $request): JsonResponse
    {
        $validated = $request->validated();
        $updated = $this->settings->updateMany($validated);

        $this->auditLog->record($request->user()->id, 'settings.updated', 'settings', null, [
            'keys' => array_keys($validated),
        ]);

        return ApiResponse::success($updated, 'Settings updated successfully.');
    }

    public function testWebhook(SettingsWebhookTestRequest $request): JsonResponse
    {
        $validated = $request->validated();
        $allSettings = $this->settings->all();

        $url = trim((string) ($validated['url'] ?? ($allSettings['whatsapp_lead_webhook_url'] ?? '')));
        if ($url === '') {
            return ApiResponse::error(
                'Enter a valid Webhook URL before sending a test lead.',
                'WEBHOOK_URL_REQUIRED',
                ['url' => ['A webhook URL is required to send a test lead.']],
                422
            );
        }

        $secret = trim((string) ($validated['secret'] ?? ($allSettings['whatsapp_lead_webhook_secret'] ?? '')));

        try {
            $result = $this->webhook->sendTestLead($url, $secret, $allSettings, $request->user()->email);
        } catch (RuntimeException $e) {
            return ApiResponse::error(
                $e->getMessage(),
                'WEBHOOK_DELIVERY_FAILED',
                [],
                422
            );
        }

        $this->auditLog->record($request->user()->id, 'settings.webhook_tested', 'settings', null, [
            'http_status' => $result['status'],
        ]);

        return ApiResponse::success([
            'http_status' => $result['status'],
            'payload' => $result['payload'],
        ], 'Test WhatsApp booking lead delivered.');
    }
}
