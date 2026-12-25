class AppConfig {
  /// Override at build/run time with:
  /// `flutter run --dart-define=API_BASE_URL=https://your-domain.com`
  static const String _envBaseUrl = String.fromEnvironment('API_BASE_URL');

  /// Temporary Cloudflare tunnel URL used for testing when no --dart-define is supplied.
  /// Replace this with your permanent production HTTPS domain once deployed.
  static const String defaultTestingUrl =
      'https://mozilla-xbox-vote-agencies.trycloudflare.com';

  static String get apiOrigin {
    if (_envBaseUrl.isNotEmpty) {
      return _envBaseUrl.replaceAll(RegExp(r'/+$'), '');
    }
    return defaultTestingUrl;
  }

  static String get apiV1Base => '$apiOrigin/api/v1';

  static String resolveMediaUrl(String? pathOrUrl) {
    if (pathOrUrl == null || pathOrUrl.trim().isEmpty) return '';
    final trimmed = pathOrUrl.trim();
    if (trimmed.startsWith('http://') || trimmed.startsWith('https://')) {
      return trimmed;
    }
    if (trimmed.startsWith('/')) {
      return '$apiOrigin$trimmed';
    }
    return '$apiOrigin/$trimmed';
  }
}
