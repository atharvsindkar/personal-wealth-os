# Personal Wealth OS — Android Transaction Collector Guide

## 1. Role & Objective

The native Android application automatically detects supported Indian bank SMS transaction alerts and UPI application notifications (Google Pay, PhonePe, Paytm, BHIM, Cred) and synchronizes them to the central PostgreSQL database.

---

## 2. Technical Stack & Architecture

- **Language**: Kotlin 2.1.0
- **UI Toolkit**: Jetpack Compose + Material 3 (Minimalist, dark/light theme aligned with the web dashboard)
- **Local Persistence**: Room Database (`transaction_queue` table with deduplication hashing)
- **Synchronization Engine**: WorkManager with network constraints and exponential backoff retry
- **Networking**: Retrofit 2 + OkHttp 4 + Moshi
- **Security**: Android Keystore, EncryptedSharedPreferences, Biometric app lock
- **Distribution**: Private APK release (direct sideload / ADB installation)

---

## 3. Directory Structure

```
android/
├── app/
│   ├── build.gradle.kts
│   ├── proguard-rules.pro
│   └── src/
│       ├── main/
│       │   ├── AndroidManifest.xml
│       │   └── java/com/personalwealthos/app/
│       │       ├── WealthOsApp.kt                # Application entrypoint & periodic WorkManager sync
│       │       ├── model/
│       │       │   └── ParsedTransaction.kt      # Domain models
│       │       ├── data/
│       │       │   ├── local/
│       │       │   │   ├── TransactionEntity.kt  # Room Entity
│       │       │   │   ├── TransactionDao.kt     # Room DAO
│       │       │   │   └── AppDatabase.kt        # Room Database
│       │       │   └── remote/
│       │       │       └── WealthOsApiService.kt # Retrofit REST service
│       │       ├── parser/
│       │       │   └── TransactionParserEngine.kt# Modular Bank & UPI parser engine
│       │       ├── service/
│       │       │   ├── SmsBroadcastReceiver.kt   # Bank SMS receiver
│       │       │   ├── FinancialNotificationListener.kt # NotificationListenerService
│       │       │   └── TransactionSyncWorker.kt  # Background synchronization worker
│       │       └── ui/
│       │           ├── theme/                    # Theme, Color, Type
│       │           ├── screens/                  # HomeScreen, QueueScreen, PermissionsScreen, SettingsScreen
│       │           └── MainActivity.kt           # Jetpack Compose Host
│       └── test/
│           └── java/com/personalwealthos/app/parser/
│               └── TransactionParserEngineTest.kt# 9 Comprehensive unit tests for all bank parsers
├── build.gradle.kts
├── settings.gradle.kts
└── gradle.properties
```

---

## 4. Privacy & Security Safeguards

- **Local Parsing Only**: Parsing is executed on-device using offline regular expressions. Raw SMS inboxes are never uploaded to any remote server.
- **Zero Interception of Credentials**: OTPs, passwords, and UPI PINs are strictly ignored and never stored.
- **Deduplication Hashing**: Every transaction is assigned a SHA-256 hash derived from the bank, account last 4, amount paise, reference number, and time bucket to prevent duplicate entries between SMS and notifications.
- **Offline Resilience**: When internet is unavailable or the Render backend is sleeping, transactions are queued locally in Room and synced automatically when network connectivity resumes.

---

## 5. Building & Installing the Private APK

### 5.1 Build Release / Debug APK
Open the `android/` directory in Android Studio, or execute using Gradle:
```bash
cd android
./gradlew assembleDebug
```
The output APK is generated at:
```
android/app/build/outputs/apk/debug/app-debug.apk
```

### 5.2 Direct Sideload via ADB
Connect your Android phone via USB debugging:
```bash
adb install android/app/build/outputs/apk/debug/app-debug.apk
```

### 5.3 On-Device Setup Steps
1. Launch **Wealth OS** on your phone.
2. In **Settings**, enter your Render backend server URL (e.g., `https://wealth-os-backend.onrender.com/`).
3. In **Permissions Setup**, enable:
   - **Notification Listener Access** (allows intercepting GPay, PhonePe, Paytm alerts).
   - **SMS Permission** (allows intercepting bank transaction alerts).
4. Tap **Sync Now** or let WorkManager sync automatically in the background.
