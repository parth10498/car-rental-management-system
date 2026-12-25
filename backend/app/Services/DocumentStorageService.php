<?php

namespace App\Services;

use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\ValidationException;
use Symfony\Component\HttpFoundation\StreamedResponse;

class DocumentStorageService
{
    private const ALLOWED_IMAGE_MIMES = [
        'image/jpeg' => 'jpg',
        'image/png' => 'png',
        'image/webp' => 'webp',
    ];

    public function storePrivateDocument(
        UploadedFile $file,
        string $directory,
        string $fieldName,
        ?string $existingPath = null
    ): string {
        $bytes = file_get_contents($file->getRealPath());
        if ($bytes === false || $bytes === '') {
            throw ValidationException::withMessages([
                $fieldName => ['Unable to read the uploaded document file.'],
            ]);
        }

        $extension = $this->detectValidatedExtension($bytes, $file, $fieldName);
        $filename = bin2hex(random_bytes(16)).'.'.$extension;
        $path = trim($directory, '/').'/'.$filename;

        $disk = Storage::disk('local');
        $disk->put($path, $bytes);

        if ($existingPath && $existingPath !== $path && $disk->exists($existingPath)) {
            $disk->delete($existingPath);
        }

        return $path;
    }

    public function deleteIfExists(?string $path): void
    {
        if (! $path) {
            return;
        }
        $disk = Storage::disk('local');
        if ($disk->exists($path)) {
            $disk->delete($path);
        }
    }

    public function streamDocument(?string $path, string $downloadName): StreamedResponse
    {
        if (! $path || ! Storage::disk('local')->exists($path)) {
            abort(404, 'Document file not found.');
        }

        $ext = strtolower(pathinfo($path, PATHINFO_EXTENSION));
        $mime = match ($ext) {
            'png' => 'image/png',
            'webp' => 'image/webp',
            'pdf' => 'application/pdf',
            default => 'image/jpeg',
        };

        return Storage::disk('local')->response($path, "{$downloadName}.{$ext}", [
            'Content-Type' => $mime,
            'X-Content-Type-Options' => 'nosniff',
            'Cache-Control' => 'private, no-store, max-age=0',
        ]);
    }

    private function detectValidatedExtension(string $bytes, UploadedFile $file, string $fieldName): string
    {
        $imageInfo = @getimagesizefromstring($bytes);
        if (is_array($imageInfo)) {
            $mime = $imageInfo['mime'] ?? '';
            if (isset(self::ALLOWED_IMAGE_MIMES[$mime])) {
                return self::ALLOWED_IMAGE_MIMES[$mime];
            }
        }

        $reportedMime = (string) ($file->getMimeType() ?: $file->getClientMimeType());
        if ($reportedMime === 'application/pdf' && str_starts_with($bytes, '%PDF-')) {
            return 'pdf';
        }

        throw ValidationException::withMessages([
            $fieldName => ['Only valid JPEG, PNG, WebP images or PDF documents are accepted.'],
        ]);
    }
}
