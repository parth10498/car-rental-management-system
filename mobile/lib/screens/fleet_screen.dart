import 'package:flutter/material.dart';
import '../core/theme.dart';
import '../models/models.dart';
import '../services/api_client.dart';
import '../widgets/fleet_vehicle_card.dart';

class FleetScreen extends StatefulWidget {
  final ApiClient api;
  final void Function(Car car, int? timeSlotId) onOpenDetail;
  final void Function(Car car, int? timeSlotId) onBookNow;

  const FleetScreen({
    super.key,
    required this.api,
    required this.onOpenDetail,
    required this.onBookNow,
  });

  @override
  State<FleetScreen> createState() => _FleetScreenState();
}

class _FleetScreenState extends State<FleetScreen> {
  final _searchCtrl = TextEditingController();
  List<Category> _categories = [];
  List<Occasion> _occasions = [];
  List<Car> _cars = [];
  final Set<String> _selectedCategories = {};
  String? _selectedOccasion;
  int? _minSeats;
  bool _loading = true;
  String? _error;

  @override
  void initState() {
    super.initState();
    _initLoad();
  }

  @override
  void dispose() {
    _searchCtrl.dispose();
    super.dispose();
  }

  Future<void> _initLoad() async {
    setState(() {
      _loading = true;
      _error = null;
    });
    try {
      final results = await Future.wait([
        widget.api.fetchCategories(),
        widget.api.fetchOccasions(),
        widget.api.fetchCars(perPage: 24),
      ]);
      if (!mounted) return;
      setState(() {
        _categories = (results[0] as List<Category>).where((c) => c.carsCount == null || c.carsCount! > 0).toList();
        _occasions = results[1] as List<Occasion>;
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

  Future<void> _applyFilters() async {
    setState(() {
      _loading = true;
      _error = null;
    });
    try {
      final cars = await widget.api.fetchCars(
        query: _searchCtrl.text,
        categorySlugs: _selectedCategories.isEmpty ? null : _selectedCategories.toList(),
        occasionSlug: _selectedOccasion,
        minSeats: _minSeats,
        perPage: 24,
      );
      if (!mounted) return;
      setState(() {
        _cars = cars;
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

  void _openCategorySheet() {
    showModalBottomSheet<void>(
      context: context,
      backgroundColor: RdColors.card,
      shape: const RoundedRectangleBorder(
        borderRadius: BorderRadius.vertical(top: Radius.circular(18)),
      ),
      builder: (sheetCtx) {
        return StatefulBuilder(
          builder: (context, setSheetState) {
            return SafeArea(
              child: Padding(
                padding: const EdgeInsets.all(16),
                child: Column(
                  mainAxisSize: MainAxisSize.min,
                  crossAxisAlignment: CrossAxisAlignment.stretch,
                  children: [
                    const Text(
                      'Select Vehicle Categories',
                      style: TextStyle(fontSize: 17, fontWeight: FontWeight.w700, color: RdColors.ink),
                    ),
                    const SizedBox(height: 8),
                    Flexible(
                      child: ListView(
                        shrinkWrap: true,
                        children: _categories.map((cat) {
                          final checked = _selectedCategories.contains(cat.slug);
                          return CheckboxListTile(
                            value: checked,
                            activeColor: RdColors.primary,
                            title: Text(cat.name),
                            secondary: cat.carsCount != null ? Text('${cat.carsCount}') : null,
                            onChanged: (v) {
                              setSheetState(() {
                                if (v == true) {
                                  _selectedCategories.add(cat.slug);
                                } else {
                                  _selectedCategories.remove(cat.slug);
                                }
                              });
                              setState(() {});
                            },
                          );
                        }).toList(),
                      ),
                    ),
                    const SizedBox(height: 8),
                    Row(
                      children: [
                        TextButton(
                          onPressed: () {
                            setSheetState(() => _selectedCategories.clear());
                            setState(() {});
                          },
                          child: const Text('Clear all'),
                        ),
                        const Spacer(),
                        ElevatedButton(
                          onPressed: () {
                            Navigator.pop(sheetCtx);
                            _applyFilters();
                          },
                          child: const Text('Apply'),
                        ),
                      ],
                    ),
                  ],
                ),
              ),
            );
          },
        );
      },
    );
  }

  void _resetAll() {
    setState(() {
      _searchCtrl.clear();
      _selectedCategories.clear();
      _selectedOccasion = null;
      _minSeats = null;
    });
    _applyFilters();
  }

  @override
  Widget build(BuildContext context) {
    final categoryLabel = _selectedCategories.isEmpty
        ? 'All Categories'
        : '${_selectedCategories.length} selected';

    return Column(
      children: [
        Container(
          color: RdColors.card,
          padding: const EdgeInsets.fromLTRB(16, 12, 16, 12),
          child: Column(
            children: [
              Row(
                children: [
                  Expanded(
                    child: TextField(
                      controller: _searchCtrl,
                      textInputAction: TextInputAction.search,
                      onSubmitted: (_) => _applyFilters(),
                      decoration: InputDecoration(
                        hintText: 'Search Rolls-Royce, S-Class...',
                        prefixIcon: const Icon(Icons.search, size: 20, color: RdColors.outline),
                        suffixIcon: _searchCtrl.text.isNotEmpty
                            ? IconButton(
                                icon: const Icon(Icons.clear, size: 18),
                                onPressed: () {
                                  _searchCtrl.clear();
                                  _applyFilters();
                                },
                              )
                            : null,
                      ),
                    ),
                  ),
                  const SizedBox(width: 8),
                  OutlinedButton.icon(
                    onPressed: _openCategorySheet,
                    icon: const Icon(Icons.filter_list, size: 18),
                    label: Text(categoryLabel, style: const TextStyle(fontSize: 12)),
                  ),
                ],
              ),
              const SizedBox(height: 10),
              Row(
                children: [
                  Expanded(
                    child: DropdownButtonFormField<String?>(
                      initialValue: _selectedOccasion,
                      isExpanded: true,
                      decoration: const InputDecoration(
                        labelText: 'Occasion',
                        contentPadding: EdgeInsets.symmetric(horizontal: 10, vertical: 8),
                      ),
                      items: [
                        const DropdownMenuItem<String?>(value: null, child: Text('All Occasions')),
                        ..._occasions.map(
                          (o) => DropdownMenuItem<String?>(value: o.slug, child: Text(o.name, overflow: TextOverflow.ellipsis)),
                        ),
                      ],
                      onChanged: (v) {
                        setState(() => _selectedOccasion = v);
                        _applyFilters();
                      },
                    ),
                  ),
                  const SizedBox(width: 10),
                  SizedBox(
                    width: 112,
                    child: DropdownButtonFormField<int?>(
                      initialValue: _minSeats,
                      decoration: const InputDecoration(
                        labelText: 'Seats',
                        contentPadding: EdgeInsets.symmetric(horizontal: 10, vertical: 8),
                      ),
                      items: const [
                        DropdownMenuItem<int?>(value: null, child: Text('Any')),
                        DropdownMenuItem<int?>(value: 2, child: Text('2+')),
                        DropdownMenuItem<int?>(value: 4, child: Text('4+')),
                        DropdownMenuItem<int?>(value: 5, child: Text('5+')),
                      ],
                      onChanged: (v) {
                        setState(() => _minSeats = v);
                        _applyFilters();
                      },
                    ),
                  ),
                  IconButton(
                    tooltip: 'Reset filters',
                    onPressed: _resetAll,
                    icon: const Icon(Icons.restart_alt, color: RdColors.muted),
                  ),
                ],
              ),
            ],
          ),
        ),
        const Divider(height: 1, color: RdColors.border),
        Expanded(
          child: RefreshIndicator(
            color: RdColors.primary,
            onRefresh: _applyFilters,
            child: _loading
                ? const Center(child: CircularProgressIndicator(color: RdColors.primary))
                : _error != null
                    ? ListView(
                        padding: const EdgeInsets.all(24),
                        children: [
                          Text(_error!, textAlign: TextAlign.center, style: const TextStyle(color: RdColors.error)),
                          const SizedBox(height: 12),
                          OutlinedButton(onPressed: _applyFilters, child: const Text('Retry')),
                        ],
                      )
                    : _cars.isEmpty
                        ? ListView(
                            padding: const EdgeInsets.all(24),
                            children: [
                              const Icon(Icons.search_off, size: 40, color: RdColors.outline),
                              const SizedBox(height: 10),
                              const Text(
                                'No matching vehicles found.',
                                textAlign: TextAlign.center,
                                style: TextStyle(fontWeight: FontWeight.w600, color: RdColors.ink),
                              ),
                              const SizedBox(height: 10),
                              Center(
                                child: ElevatedButton(onPressed: _resetAll, child: const Text('Clear Filters')),
                              ),
                            ],
                          )
                        : ListView.separated(
                            padding: const EdgeInsets.all(16),
                            itemCount: _cars.length,
                            separatorBuilder: (_, _) => const SizedBox(height: 14),
                            itemBuilder: (context, idx) => FleetVehicleCard(
                              car: _cars[idx],
                              onOpenDetail: widget.onOpenDetail,
                              onBookNow: widget.onBookNow,
                            ),
                          ),
          ),
        ),
      ],
    );
  }
}
