# Personal Wealth OS — Backup & Disaster Recovery Guide

Financial history must be preserved independently of any single hosting provider. Never rely exclusively on Neon or Render.

---

## 1. Automated Encrypted Backup Script

The project provides an independent database export script: `backend/scripts/backup-db.ts` (or shell equivalent `pg_dump`).

### How it works:
1. Connects to PostgreSQL directly via `pg_dump`.
2. Generates a compressed SQL dump.
3. Encrypts the archive using **AES-256-GCM** with a master backup passphrase.
4. Generates a SHA-256 integrity checksum.
5. Emits the timestamped encrypted backup file `wealth_os_backup_YYYY-MM-DD.enc`.

---

## 2. Running a Manual Backup

From your local machine or trusted server:

```bash
# Set your master backup encryption passphrase
export BACKUP_PASSPHRASE="your-super-secret-backup-passphrase"
export DATABASE_URL="postgresql://user:pass@host/neondb?sslmode=require"

# Execute encrypted backup
npx tsx backend/src/scripts/backup-db.ts
```

The encrypted file will be saved in `./backups/` and can be safely archived to Google Drive, Proton Drive, or an external offline USB drive.

---

## 3. Disaster Recovery / Database Restoration

If the database is dropped or corrupted:

1. Provision a fresh PostgreSQL database instance (on Neon, Supabase, or local PostgreSQL).
2. Decrypt the backup file using the master passphrase:
   ```bash
   npx tsx backend/src/scripts/restore-db.ts --file ./backups/wealth_os_backup_2026-11-09.enc
   ```
3. Run Prisma migration check to ensure schema synchronization:
   ```bash
   npx prisma migrate status
   ```
4. Start the application and verify financial invariant totals.
