# Ali Cloud — إصلاح جذري (Android v2 embedding)

هذا المشروع **لا يحتوي Android v1 embedding إطلاقًا**.
- MainActivity يستخدم: io.flutter.embedding.android.FlutterActivity ✅
- AndroidManifest يحتوي: flutterEmbedding=2 ✅
- اسم التطبيق ثابت: Ali Cloud ✅
- جاهز لبناء APK/AAB ✅

## بناء على ويندوز
1) ثبّت Flutter + Android Studio مرة واحدة (لو جاهز تخطَّ).
2) داخل مجلد المشروع شغّل:
```bash
flutter doctor
flutter pub get
flutter pub run flutter_launcher_icons
flutter build apk --release
flutter build appbundle --release
```

## الأيقونة
ضع أيقونتك (PNG 1024x1024) بدل الملف:
assets/app_icon.png
ثم نفّذ:
flutter pub run flutter_launcher_icons

## إدخال واجهة خطتك (PWA)
انسخ ملفات الخطة السابقة إلى:
assets/pwa/
واجعل الملف الرئيسي اسمه:
index.html
ثم شغّل:
flutter pub get
