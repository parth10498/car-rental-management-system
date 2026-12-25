import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:url_launcher/url_launcher.dart';
import '../core/format.dart';
import '../core/theme.dart';
import '../models/models.dart';
import '../services/api_client.dart';
import '../widgets/fleet_vehicle_card.dart';

class HomeScreen extends StatefulWidget {
  final ApiClient api;
  final SiteSettings settings;
  final VoidCallback onBrowseAll;
  final void Function(String? categorySlug) onBrowseCategory;
  final void Function(Car car, int? timeSlotId) onOpenDetail;
  final void Function(Car car, int? timeSlotId) onBookNow;

  const HomeScreen({
    super.key,
    required this.api,
    required this.settings,
    required this.onBrowseAll,
    required this.onBrowseCategory,
    required this.onOpenDetail,
    required this.onBookNow,
  });

  @override
  State<HomeScreen> createState() => _HomeScreenState();
}

class _HomeScreenState extends State<HomeScreen> {
  List<Category> _categories = [];
  List<Coupon> _coupons = [];
  List<Car> _cars = [];
  final Set<String> _selectedCategories = {};
  bool _loading = true;
  String? _error;

  @override
  void initState() {
    super.initState();
    _load();
  }

  Future<void> _load() async {
    setState(() {
      _loading = true;
      _error = null;
    });
    try {
      final results = await Future.wait([
        widget.api.fetchCategories(),
        widget.api.fetchCoupons(),
        widget.api.fetchCars(
          featured: _selectedCategories.isEmpty,
          categorySlugs: _selectedCategories.isEmpty ? null : _selectedCategories.toList(),
          perPage: 10,
        ),
      ]);
      if (!mounted) return;
      setState(() {
        _categories = (results[0] as List<Category>).where((c) => c.carsCount == null || c.carsCount! > 0).toList();
        _coupons = results[1] as List<Coupon>;
        _cars = results[2] as List<Car>;
        _loading = false;
      });
    } catch (e) {
      if (!mounted) return;
      setState(() {
        _error = e.toString();
        _loading = false;
      });
    }
  }

  Future<void> _toggleCategory(String slug) async {
    setState(() {
      if (_selectedCategories.contains(slug)) {
        _selectedCategories.remove(slug);
      } else {
        _selectedCategories.add(slug);
      }
    });
    try {
      final cars = await widget.api.fetchCars(
        featured: _selectedCategories.isEmpty,
        categorySlugs: _selectedCategories.isEmpty ? null : _selectedCategories.toList(),
        perPage: 10,
      );
      if (!mounted) return;
      setState(() => _cars = cars);
    } catch (e) {
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(e.toString())));
    }
  }

  Future<void> _openWhatsApp() async {
    final uri = buildWhatsAppUri(
      widget.settings.whatsappNumber,
      'Hello ${widget.settings.businessName}, I would like assistance booking a car for an upcoming event.',
    );
    await launchUrl(uri, mode: LaunchMode.externalApplication);
  }

  @override
  Widget build(BuildContext context) {
    return RefreshIndicator(
      color: RdColors.primary,
      onRefresh: _load,
      child: ListView(
        padding: const EdgeInsets.all(16),
        children: [
          // Editorial Hero Card
          Container(
            padding: const EdgeInsets.all(20),
            decoration: BoxDecoration(
              borderRadius: BorderRadius.circular(14),
              gradient: const LinearGradient(
                begin: Alignment.topLeft,
                end: Alignment.bottomRight,
                colors: [RdColors.dark, Color(0xFF2B1A16), RdColors.primary],
              ),
            ),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Container(
                  padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
                  decoration: BoxDecoration(
                    borderRadius: BorderRadius.circular(999),
                    border: Border.all(color: RdColors.darkAccent.withValues(alpha: 0.5)),
                    color: RdColors.darkAccent.withValues(alpha: 0.14),
                  ),
                  child: const Text(
                    'Weddings · Engagements · Corporate',
                    style: TextStyle(color: RdColors.darkAccent, fontSize: 11, fontWeight: FontWeight.w600),
                  ),
                ),
                const SizedBox(height: 14),
                Text(
                  widget.settings.heroTitle,
                  style: const TextStyle(
                    color: RdColors.background,
                    fontSize: 26,
                    height: 1.15,
                    fontWeight: FontWeight.w700,
                  ),
                ),
                const SizedBox(height: 8),
                Text(
                  widget.settings.heroSubtitle,
                  style: const TextStyle(color: Color(0xFFE4E2DE), fontSize: 13, height: 1.45),
                ),
                const SizedBox(height: 16),
                Wrap(
                  spacing: 10,
                  runSpacing: 10,
                  children: [
                    ElevatedButton.icon(
                      onPressed: widget.onBrowseAll,
                      icon: const Icon(Icons.directions_car_filled, size: 16),
                      label: const Text('Browse Fleet'),
                    ),
                    OutlinedButton.icon(
                      onPressed: _openWhatsApp,
                      style: OutlinedButton.styleFrom(
                        foregroundColor: Colors.white,
                        backgroundColor: RdColors.tertiary,
                        side: const BorderSide(color: RdColors.tertiary),
                      ),
                      icon: const Icon(Icons.chat_outlined, size: 16),
                      label: const Text('WhatsApp'),
                    ),
                  ],
                ),
              ],
            ),
          ),

          if (_coupons.isNotEmpty) ...[
            const SizedBox(height: 20),
            const Text(
              'ACTIVE OFFERS & COUPONS',
              style: TextStyle(fontSize: 11, fontWeight: FontWeight.w700, letterSpacing: 1.1, color: RdColors.secondary),
            ),
            const SizedBox(height: 8),
            SizedBox(
              height: 84,
              child: ListView.separated(
                scrollDirection: Axis.horizontal,
                itemCount: _coupons.length,
                separatorBuilder: (_, _) => const SizedBox(width: 10),
                itemBuilder: (context, idx) {
                  final c = _coupons[idx];
                  return InkWell(
                    borderRadius: BorderRadius.circular(10),
                    onTap: () {
                      Clipboard.setData(ClipboardData(text: c.code));
                      ScaffoldMessenger.of(context).showSnackBar(
                        SnackBar(content: Text('Copied coupon code ${c.code}')),
                      );
                    },
                    child: Container(
                      width: 220,
                      padding: const EdgeInsets.all(12),
                      decoration: BoxDecoration(
                        color: RdColors.card,
                        borderRadius: BorderRadius.circular(10),
                        border: Border.all(color: RdColors.accent.withValues(alpha: 0.6)),
                      ),
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        mainAxisAlignment: MainAxisAlignment.center,
                        children: [
                          Row(
                            children: [
                              Container(
                                padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 2),
                                decoration: BoxDecoration(
                                  color: RdColors.primarySoft,
                                  borderRadius: BorderRadius.circular(4),
                                ),
                                child: Text(
                                  c.code,
                                  style: const TextStyle(
                                    color: RdColors.primary,
                                    fontSize: 11,
                                    fontWeight: FontWeight.w700,
                                  ),
                                ),
                              ),
                              const Spacer(),
                              Text(
                                c.badgeLabel,
                                style: const TextStyle(
                                  color: RdColors.tertiary,
                                  fontSize: 11,
                                  fontWeight: FontWeight.w700,
                                ),
                              ),
                            ],
                          ),
                          const SizedBox(height: 6),
                          Text(
                            c.name,
                            maxLines: 1,
                            overflow: TextOverflow.ellipsis,
                            style: const TextStyle(fontSize: 13, fontWeight: FontWeight.w600, color: RdColors.ink),
                          ),
                        ],
                      ),
                    ),
                  );
                },
              ),
            ),
          ],

          const SizedBox(height: 22),
          Row(
            children: [
              const Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      'CURATED COLLECTION',
                      style: TextStyle(fontSize: 11, fontWeight: FontWeight.w700, letterSpacing: 1.1, color: RdColors.secondary),
                    ),
                    Text(
                      'Featured Fleet',
                      style: TextStyle(fontSize: 22, fontWeight: FontWeight.w700, color: RdColors.ink),
                    ),
                  ],
                ),
              ),
              TextButton(
                onPressed: widget.onBrowseAll,
                child: const Text('View all →', style: TextStyle(color: RdColors.primary, fontWeight: FontWeight.w600)),
              ),
            ],
          ),

          if (_categories.isNotEmpty) ...[
            const SizedBox(height: 8),
            SingleChildScrollView(
              scrollDirection: Axis.horizontal,
              child: Row(
                children: [
                  Padding(
                    padding: const EdgeInsets.only(right: 8),
                    child: FilterChip(
                      label: const Text('All Featured'),
                      selected: _selectedCategories.isEmpty,
                      onSelected: (_) {
                        setState(() => _selectedCategories.clear());
                        _load();
                      },
                      selectedColor: RdColors.primary,
                      checkmarkColor: Colors.white,
                      labelStyle: TextStyle(
                        color: _selectedCategories.isEmpty ? Colors.white : RdColors.ink,
                        fontWeight: FontWeight.w600,
                        fontSize: 12,
                      ),
                    ),
                  ),
                  ..._categories.map((cat) {
                    final selected = _selectedCategories.contains(cat.slug);
                    return Padding(
                      padding: const EdgeInsets.only(right: 8),
                      child: FilterChip(
                        label: Text(cat.carsCount != null ? '${cat.name} (${cat.carsCount})' : cat.name),
                        selected: selected,
                        onSelected: (_) => _toggleCategory(cat.slug),
                        selectedColor: RdColors.primary,
                        checkmarkColor: Colors.white,
                        labelStyle: TextStyle(
                          color: selected ? Colors.white : RdColors.ink,
                          fontWeight: FontWeight.w500,
                          fontSize: 12,
                        ),
                      ),
                    );
                  }),
                ],
              ),
            ),
          ],

          const SizedBox(height: 14),
          if (_loading)
            const Padding(
              padding: EdgeInsets.symmetric(vertical: 48),
              child: Center(child: CircularProgressIndicator(color: RdColors.primary)),
            )
          else if (_error != null)
            Card(
              child: Padding(
                padding: const EdgeInsets.all(20),
                child: Column(
                  children: [
                    const Icon(Icons.cloud_off_outlined, color: RdColors.error, size: 32),
                    const SizedBox(height: 8),
                    Text(_error!, textAlign: TextAlign.center, style: const TextStyle(color: RdColors.muted)),
                    const SizedBox(height: 12),
                    OutlinedButton(onPressed: _load, child: const Text('Retry')),
                  ],
                ),
              ),
            )
          else if (_cars.isEmpty)
            const Card(
              child: Padding(
                padding: EdgeInsets.all(24),
                child: Text(
                  'No vehicles found in this category yet.',
                  textAlign: TextAlign.center,
                  style: TextStyle(color: RdColors.muted),
                ),
              ),
            )
          else
            ..._cars.map(
              (car) => Padding(
                padding: const EdgeInsets.only(bottom: 14),
                child: FleetVehicleCard(
                  car: car,
                  onOpenDetail: widget.onOpenDetail,
                  onBookNow: widget.onBookNow,
                ),
              ),
            ),
          const SizedBox(height: 16),
        ],
      ),
    );
  }
}
