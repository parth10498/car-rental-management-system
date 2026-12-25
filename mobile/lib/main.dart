import 'package:flutter/material.dart';
import 'core/theme.dart';
import 'screens/main_shell.dart';
import 'services/api_client.dart';

void main() {
  WidgetsFlutterBinding.ensureInitialized();
  runApp(RoyalDriveApp(api: ApiClient()));
}

class RoyalDriveApp extends StatelessWidget {
  final ApiClient api;

  const RoyalDriveApp({super.key, required this.api});

  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      title: 'RoyalDrive Rentals',
      debugShowCheckedModeBanner: false,
      theme: RoyalDriveTheme.light(),
      home: MainShell(api: api),
    );
  }
}
