import 'package:flutter/material.dart';
import 'package:webview_flutter/webview_flutter.dart';
import 'package:flutter_local_notifications/flutter_local_notifications.dart';
import 'package:timezone/timezone.dart' as tz;
import 'package:timezone/data/latest_all.dart' as tzdata;

void main() async {
  WidgetsFlutterBinding.ensureInitialized();
  tzdata.initializeTimeZones();
  tz.setLocalLocation(tz.getLocation('Asia/Riyadh'));
  runApp(const AliCloudApp());
}

class AliCloudApp extends StatelessWidget {
  const AliCloudApp({super.key});

  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      title: 'Ali Cloud',
      debugShowCheckedModeBanner: false,
      theme: ThemeData(
        brightness: Brightness.dark,
        colorSchemeSeed: const Color(0xFF2563EB),
        useMaterial3: true,
      ),
      home: const MainShell(),
    );
  }
}

final FlutterLocalNotificationsPlugin fln = FlutterLocalNotificationsPlugin();

class MainShell extends StatefulWidget {
  const MainShell({super.key});
  @override
  State<MainShell> createState() => _MainShellState();
}

class _MainShellState extends State<MainShell> {
  int index = 0;

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      body: SafeArea(
        child: IndexedStack(
          index: index,
          children: const [
            PlanWebView(),
            NotificationsDemo(),
          ],
        ),
      ),
      bottomNavigationBar: NavigationBar(
        selectedIndex: index,
        onDestinationSelected: (v) => setState(() => index = v),
        destinations: const [
          NavigationDestination(icon: Icon(Icons.dashboard_rounded), label: 'الخطة'),
          NavigationDestination(icon: Icon(Icons.notifications_active_rounded), label: 'الإشعارات'),
        ],
      ),
    );
  }
}

class PlanWebView extends StatefulWidget {
  const PlanWebView({super.key});
  @override
  State<PlanWebView> createState() => _PlanWebViewState();
}

class _PlanWebViewState extends State<PlanWebView> {
  late final WebViewController controller;

  @override
  void initState() {
    super.initState();
    controller = WebViewController()
      ..setJavaScriptMode(JavaScriptMode.unrestricted)
      ..setBackgroundColor(const Color(0xFF0B1220))
      ..loadFlutterAsset('assets/pwa/index.html');
  }

  @override
  Widget build(BuildContext context) => WebViewWidget(controller: controller);
}

class NotificationsDemo extends StatefulWidget {
  const NotificationsDemo({super.key});

  @override
  State<NotificationsDemo> createState() => _NotificationsDemoState();
}

class _NotificationsDemoState extends State<NotificationsDemo> {
  bool ready = false;

  @override
  void initState() {
    super.initState();
    _init();
  }

  Future<void> _init() async {
    const androidInit = AndroidInitializationSettings('@mipmap/ic_launcher');
    const initSettings = InitializationSettings(android: androidInit);
    await fln.initialize(initSettings);

    const channel = AndroidNotificationChannel(
      'ali_cloud_high',
      'Ali Cloud Reminders',
      description: 'Vibration + light sound',
      importance: Importance.high,
      playSound: true,
      enableVibration: true,
    );
    final androidPlugin = fln.resolvePlatformSpecificImplementation<AndroidFlutterLocalNotificationsPlugin>();
    await androidPlugin?.createNotificationChannel(channel);

    setState(() => ready = true);
  }

  Future<void> _testNow() async {
    const details = NotificationDetails(
      android: AndroidNotificationDetails(
        'ali_cloud_high',
        'Ali Cloud Reminders',
        channelDescription: 'Vibration + light sound',
        importance: Importance.high,
        priority: Priority.high,
        playSound: true,
        enableVibration: true,
      ),
    );
    await fln.show(999, 'Ali Cloud', 'تنبيه تجريبي (اهتزاز + صوت خفيف).', details);
  }

  @override
  Widget build(BuildContext context) {
    if (!ready) return const Center(child: CircularProgressIndicator());
    return Padding(
      padding: const EdgeInsets.all(16),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          const Text('الإشعارات', style: TextStyle(fontSize: 20, fontWeight: FontWeight.w800)),
          const SizedBox(height: 10),
          const Text('هذا تبويب اختبار للتأكد أن المشروع يبني ويشتغل على Flutter الحديث بدون خطأ v1 embedding.'),
          const SizedBox(height: 16),
          FilledButton.icon(
            onPressed: _testNow,
            icon: const Icon(Icons.notifications_active),
            label: const Text('اختبار تنبيه الآن'),
          ),
          const SizedBox(height: 16),
          const Text(
            'بعد ما تضيف ملفات خطتك إلى assets/pwa/ وتحدث pubspec، '
            'التطبيق سيعرضها في تبويب "الخطة".',
          ),
        ],
      ),
    );
  }
}
