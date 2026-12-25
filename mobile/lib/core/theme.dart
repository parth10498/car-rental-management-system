import 'package:flutter/material.dart';

/// Stitch "Editorial Luxury" color palette matching the web frontend.
class RdColors {
  static const Color background = Color(0xFFFBF9F5);
  static const Color surfaceLow = Color(0xFFF5F3EF);
  static const Color surfaceMid = Color(0xFFEFEEEA);
  static const Color card = Color(0xFFFFFFFF);

  static const Color primary = Color(0xFF6E2517);
  static const Color primaryHover = Color(0xFF8C3B2B);
  static const Color primarySoft = Color(0xFFF8DCD7);

  static const Color secondary = Color(0xFF7C5730);
  static const Color secondarySoft = Color(0xFFFDCB9B);
  static const Color accent = Color(0xFFA67C52);

  static const Color tertiary = Color(0xFF004541);
  static const Color tertiarySoft = Color(0xFFE6F2F0);
  static const Color tertiaryBorder = Color(0xFFBBDCD8);

  static const Color ink = Color(0xFF1B1C1A);
  static const Color muted = Color(0xFF55423F);
  static const Color outline = Color(0xFF88726E);
  static const Color border = Color(0xFFDBC1BC);

  static const Color dark = Color(0xFF131412);
  static const Color darkAccent = Color(0xFFEEBD8E);

  static const Color error = Color(0xFFBA1A1A);
  static const Color errorSoft = Color(0xFFFFDAD6);
}

class RoyalDriveTheme {
  static ThemeData light() {
    final base = ThemeData.light(useMaterial3: true);
    return base.copyWith(
      scaffoldBackgroundColor: RdColors.background,
      colorScheme: const ColorScheme.light(
        primary: RdColors.primary,
        onPrimary: Colors.white,
        secondary: RdColors.secondary,
        onSecondary: Colors.white,
        tertiary: RdColors.tertiary,
        onTertiary: Colors.white,
        surface: RdColors.card,
        onSurface: RdColors.ink,
        error: RdColors.error,
        onError: Colors.white,
        outline: RdColors.border,
      ),
      appBarTheme: const AppBarTheme(
        backgroundColor: RdColors.card,
        foregroundColor: RdColors.ink,
        elevation: 0,
        scrolledUnderElevation: 1,
        surfaceTintColor: Colors.transparent,
        centerTitle: false,
        shape: Border(bottom: BorderSide(color: RdColors.border, width: 1)),
      ),
      cardTheme: CardThemeData(
        color: RdColors.card,
        elevation: 0,
        margin: EdgeInsets.zero,
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(12),
          side: const BorderSide(color: RdColors.border),
        ),
      ),
      inputDecorationTheme: InputDecorationTheme(
        filled: true,
        fillColor: RdColors.background,
        contentPadding: const EdgeInsets.symmetric(horizontal: 14, vertical: 12),
        border: OutlineInputBorder(
          borderRadius: BorderRadius.circular(6),
          borderSide: const BorderSide(color: RdColors.border),
        ),
        enabledBorder: OutlineInputBorder(
          borderRadius: BorderRadius.circular(6),
          borderSide: const BorderSide(color: RdColors.border),
        ),
        focusedBorder: OutlineInputBorder(
          borderRadius: BorderRadius.circular(6),
          borderSide: const BorderSide(color: RdColors.primary, width: 1.5),
        ),
        errorBorder: OutlineInputBorder(
          borderRadius: BorderRadius.circular(6),
          borderSide: const BorderSide(color: RdColors.error),
        ),
        labelStyle: const TextStyle(color: RdColors.muted, fontSize: 13),
        hintStyle: const TextStyle(color: RdColors.outline, fontSize: 13),
      ),
      elevatedButtonTheme: ElevatedButtonThemeData(
        style: ElevatedButton.styleFrom(
          backgroundColor: RdColors.primary,
          foregroundColor: Colors.white,
          elevation: 0,
          padding: const EdgeInsets.symmetric(horizontal: 18, vertical: 14),
          shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(6)),
          textStyle: const TextStyle(fontSize: 14, fontWeight: FontWeight.w600),
        ),
      ),
      outlinedButtonTheme: OutlinedButtonThemeData(
        style: OutlinedButton.styleFrom(
          foregroundColor: RdColors.ink,
          side: const BorderSide(color: RdColors.border),
          padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 12),
          shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(6)),
          textStyle: const TextStyle(fontSize: 14, fontWeight: FontWeight.w600),
        ),
      ),
      navigationBarTheme: NavigationBarThemeData(
        backgroundColor: RdColors.card,
        indicatorColor: RdColors.primarySoft,
        surfaceTintColor: Colors.transparent,
        labelTextStyle: WidgetStateProperty.resolveWith((states) {
          final selected = states.contains(WidgetState.selected);
          return TextStyle(
            fontSize: 12,
            fontWeight: selected ? FontWeight.w700 : FontWeight.w500,
            color: selected ? RdColors.primary : RdColors.muted,
          );
        }),
        iconTheme: WidgetStateProperty.resolveWith((states) {
          final selected = states.contains(WidgetState.selected);
          return IconThemeData(color: selected ? RdColors.primary : RdColors.muted);
        }),
      ),
    );
  }
}
