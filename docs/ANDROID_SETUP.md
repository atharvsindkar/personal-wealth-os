# Personal Wealth OS — Android Transaction Collector (Phase 3 Spec)

## 1. Role & Objective

The native Android application is a transaction collector that detects supported Indian bank SMS alerts and UPI application notifications (Google Pay, PhonePe, Paytm, BHIM, Cred, etc.) and synchronizes them to the central PostgreSQL database.

---

## 2. Technical Stack

- **Language**: Kotlin 2.x
- **UI Toolkit**: Jetpack Compose + Material 3 (Minimalist, dark/light aesthetic matching web)
- **Local Persistence**: Room Database (Offline transaction queue)
- **Background Synchronization**: WorkManager with exponential backoff & network constraints
- **Networking**: Retrofit 2 + OkHttp 4 + Moshi
- **Security**: Android Keystore, EncryptedSharedPreferences, BiometricPrompt (Fingerprint/Face unlock)
- **Distribution**: Private APK release (direct sideload / ADB installation)

---

## 3. Privacy & Security Safeguards

- Parsing happens **locally on-device**. Raw full SMS bodies are never uploaded to the cloud or logged.
- Only financial notifications matching known bank signatures and UPI formats are parsed. Personal chats, OTPs, UPI PINs, and non-financial notifications are immediately ignored.
- Biometric lock protects the mobile app interface.
- Sync engine is idempotent: duplicate detection hashes prevent re-recording identical notifications.
