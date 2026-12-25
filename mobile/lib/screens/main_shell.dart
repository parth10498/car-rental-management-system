import 'package:flutter/material.dart';
import '../core/theme.dart';
import '../models/models.dart';
import '../services/api_client.dart';
import 'booking_screen.dart';
import 'car_detail_screen.dart';
import 'contact_screen.dart';
import 'fleet_screen.dart';
import 'home_screen.dart';

class MainShell extends StatefulWidget {
  final ApiClient api;

  const MainShell({super.key, required this.api});

  @override
  State<MainShell> createState() => _MainShellState();
}

class _MainShellState extends State<MainShell> {
  int _tabIndex = 0;
  SiteSettings _settings = SiteSettings.fallback();

  @override
  void initState() {
    super.initState();
    _loadSettings();
  }

  Future<void> _loadSettings() async {
    try {
      final s = await widget.api.fetchSiteSettings();
      if (!mounted) return;
      setState(() => _settings = s);
    } catch (_) {
      // Fallback defaults stay active until backend is reachable.
    }
  }

  void _openDetail(Car car, int? timeSlotId) {
    Navigator.push(
      context,
      MaterialPageRoute<void>(
        builder: (_) => CarDetailScreen(
          api: widget.api,
          settings: _settings,
          slug: car.slug,
          initialTimeSlotId: timeSlotId,
        ),
      ),
    );
  }

  void _openBooking(Car car, int? timeSlotId) {
    Navigator.push(
      context,
      MaterialPageRoute<void>(
        builder: (_) => BookingScreen(
          api: widget.api,
          settings: _settings,
          car: car,
          initialTimeSlotId: timeSlotId,
        ),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final titles = [_settings.businessName, 'Curated Fleet', 'Contact Concierge'];

    return Scaffold(
      appBar: AppBar(
        title: Row(
          children: [
            Container(
              width: 32,
              height: 32,
              decoration: BoxDecoration(
                color: RdColors.primary,
                borderRadius: BorderRadius.circular(6),
              ),
              child: const Icon(Icons.directions_car_filled, color: Colors.white, size: 18),
            ),
            const SizedBox(width: 10),
            Expanded(
              child: Text(
                titles[_tabIndex],
                overflow: TextOverflow.ellipsis,
                style: const TextStyle(fontSize: 18, fontWeight: FontWeight.w700, color: RdColors.ink),
              ),
            ),
          ],
        ),
      ),
      body: IndexedStack(
        index: _tabIndex,
        children: [
          HomeScreen(
            api: widget.api,
            settings: _settings,
            onBrowseAll: () => setState(() => _tabIndex = 1),
            onBrowseCategory: (_) => setState(() => _tabIndex = 1),
            onOpenDetail: _openDetail,
            onBookNow: _openBooking,
          ),
          FleetScreen(
            api: widget.api,
            onOpenDetail: _openDetail,
            onBookNow: _openBooking,
          ),
          ContactScreen(api: widget.api, settings: _settings),
        ],
      ),
      bottomNavigationBar: NavigationBar(
        selectedIndex: _tabIndex,
        onDestinationSelected: (idx) => setState(() => _tabIndex = idx),
        destinations: const [
          NavigationDestination(
            icon: Icon(Icons.home_outlined),
            selectedIcon: Icon(Icons.home),
            label: 'Home',
          ),
          NavigationDestination(
            icon: Icon(Icons.directions_car_outlined),
            selectedIcon: Icon(Icons.directions_car),
            label: 'Fleet',
          ),
          NavigationDestination(
            icon: Icon(Icons.support_agent_outlined),
            selectedIcon: Icon(Icons.support_agent),
            label: 'Contact',
          ),
        ],
      ),
    );
  }
}
