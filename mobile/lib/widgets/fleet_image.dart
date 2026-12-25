import 'dart:ui';
import 'package:flutter/material.dart';
import '../core/theme.dart';

/// Displays any vehicle image regardless of aspect ratio without cropping or stretching,
/// framed with a soft blurred ambient backdrop matching the Stitch Editorial Luxury theme.
class FleetImage extends StatelessWidget {
  final String url;
  final String alt;
  final double aspectRatio;

  const FleetImage({
    super.key,
    required this.url,
    required this.alt,
    this.aspectRatio = 16 / 10,
  });

  @override
  Widget build(BuildContext context) {
    return AspectRatio(
      aspectRatio: aspectRatio,
      child: ColoredBox(
        color: RdColors.surfaceLow,
        child: url.isEmpty
            ? const Center(
                child: Column(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    Icon(Icons.directions_car_outlined, size: 36, color: RdColors.outline),
                    SizedBox(height: 6),
                    Text('No photo available', style: TextStyle(fontSize: 12, color: RdColors.muted)),
                  ],
                ),
              )
            : ClipRect(
                child: Stack(
                  fit: StackFit.expand,
                  children: [
                    ImageFiltered(
                      imageFilter: ImageFilter.blur(sigmaX: 16, sigmaY: 16),
                      child: Opacity(
                        opacity: 0.30,
                        child: Transform.scale(
                          scale: 1.15,
                          child: Image.network(
                            url,
                            fit: BoxFit.cover,
                            errorBuilder: (_, _, _) => const SizedBox.shrink(),
                          ),
                        ),
                      ),
                    ),
                    Image.network(
                      url,
                      fit: BoxFit.contain,
                      semanticLabel: alt,
                      errorBuilder: (_, _, _) => const Center(
                        child: Icon(Icons.broken_image_outlined, size: 32, color: RdColors.outline),
                      ),
                      loadingBuilder: (context, child, progress) {
                        if (progress == null) return child;
                        return const Center(
                          child: SizedBox(
                            width: 24,
                            height: 24,
                            child: CircularProgressIndicator(strokeWidth: 2, color: RdColors.secondary),
                          ),
                        );
                      },
                    ),
                  ],
                ),
              ),
      ),
    );
  }
}
