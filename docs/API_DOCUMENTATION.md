# Personal Wealth OS — REST API Documentation (v1)

Base URL: `/api/v1`

---

## 1. Authentication Endpoints

### 1.1 POST `/auth/login`
Authenticates the single master administrator and establishes an HTTP-only secure cookie session.

- **Rate Limit**: 10 attempts per 15 minutes per IP.
- **Request Body**:
  ```json
  {
    "email": "user@example.com",
    "password": "SecurePassword123"
  }
  ```
- **Success Response (200 OK)**:
  ```json
  {
    "success": true,
    "message": "Login successful",
    "data": {
      "user": {
        "id": "uuid-v4",
        "email": "user@example.com",
        "name": "Wealth Owner"
      },
      "token": "64-char-hex-session-token"
    }
  }
  ```
- **Cookie**: Sets `wealth_os_session` HTTP-only, Secure (production), SameSite=Lax/Strict cookie.

---

### 1.2 POST `/auth/logout`
Terminates the session and destroys the active session cookie.

---

### 1.3 GET `/auth/me`
Retrieves current authenticated session details.

---

### 1.4 POST `/auth/change-password`
Re-hashes password with Argon2id and invalidates all existing sessions.

---

## 2. Bank & Cash Account Endpoints

### 2.1 GET `/accounts`
Returns all registered accounts with calculated ledger balances.

---

### 2.2 POST `/accounts`
Creates a new account and posts opening balance ledger entries if opening balance > 0.

---

### 2.3 GET `/accounts/:id`
Retrieves single account details with recent transactions and ledger sum.

---

### 2.4 GET `/accounts/:id/reconcile`
Verifies that all ledger entries for the account are balanced (Debits === Credits) and flags any imbalances.

---

### 2.5 PATCH `/accounts/:id`
Updates account nickname, notes, last four digits, or status.

---

### 2.6 POST `/accounts/:id/deactivate`
Transitions account status to `INACTIVE`.

---

### 2.7 POST `/accounts/:id/close`
Transitions account status to `CLOSED`.

---

## 3. Financial Transactions Endpoints (Phase 2)

### 3.1 GET `/transactions`
Lists transactions with filters and pagination.

- **Query Parameters**:
  - `page` (default 1)
  - `limit` (default 20, max 100)
  - `accountId` (UUID)
  - `categoryId` (UUID)
  - `type` (`EXPENSE`, `INCOME`, `INTERNAL_TRANSFER`, `REFUND`, `ADJUSTMENT`)
  - `direction` (`DEBIT`, `CREDIT`)
  - `startDate`, `endDate` (ISO dates)
  - `search` (matches description, merchant, or reference number)
- **Success Response (200 OK)**:
  ```json
  {
    "success": true,
    "data": {
      "items": [
        {
          "id": "uuid",
          "accountNickname": "Primary Salary",
          "bankName": "HDFC Bank",
          "amountPaise": "125000",
          "amountFormatted": "₹1,250.00",
          "direction": "CREDIT",
          "type": "EXPENSE",
          "description": "Swiggy food order",
          "merchant": "Swiggy",
          "categoryName": "Food & Dining",
          "paymentMethod": "UPI",
          "referenceNumber": "UPI/33214/SWIGGY",
          "isReversal": false,
          "transactionDate": "2026-11-09T10:00:00.000Z"
        }
      ],
      "pagination": {
        "totalCount": 42,
        "page": 1,
        "limit": 20,
        "totalPages": 3,
        "hasMore": true
      }
    }
  }
  ```

---

### 3.2 POST `/transactions`
Records a transaction and immediately posts balancing double-entry ledger entries.

- **Duplicate Prevention**: Rejects duplicate references and same-day identical account/amount/direction collisions.
- **Request Body**:
  ```json
  {
    "accountId": "uuid-account",
    "amount": "1250.00",
    "direction": "CREDIT",
    "type": "EXPENSE",
    "description": "Swiggy food order",
    "merchant": "Swiggy",
    "categoryId": "uuid-category",
    "paymentMethod": "UPI",
    "referenceNumber": "UPI/33214/SWIGGY",
    "transactionDate": "2026-11-09"
  }
  ```
- **Success Response (201 Created)**

---

### 3.3 GET `/transactions/:id`
Retrieves a transaction with its full balanced ledger entries.

---

### 3.4 PATCH `/transactions/:id`
Updates descriptive metadata (description, merchant, category, notes, status). Financial amounts are immutable to preserve audit integrity.

---

### 3.5 POST `/transactions/:id/reverse`
Controlled audit reversal. Financial transactions are never silently deleted.

- **Request Body**:
  ```json
  {
    "reason": "Duplicate transaction reported by bank"
  }
  ```
- **Action**: Posts opposite balanced ledger entries, marks original as reversed, and records audit trail.

---

## 4. Internal Transfers Endpoints (Phase 2)

### 4.1 POST `/transfers`
Executes an atomic transfer between two accounts (e.g. HDFC -> SBI, or Bank -> Cash wallet).

- **Double-Entry Invariant**: Total net worth is completely unchanged! Does not count as income or expense.
- **Request Body**:
  ```json
  {
    "sourceAccountId": "uuid-hdfc",
    "destinationAccountId": "uuid-sbi",
    "amount": "50000.00",
    "fee": "0.00",
    "transferDate": "2026-11-09",
    "referenceNumber": "IMPS2026110901",
    "notes": "Monthly emergency fund allocation"
  }
  ```
- **Success Response (201 Created)**

---

### 4.2 GET `/transfers`
Lists all executed internal transfers with source and destination details.

---

## 5. Category Management Endpoints (Phase 2)

- `GET /categories` - List all user categories (optionally filtered by `?type=EXPENSE|INCOME`).
- `POST /categories` - Create custom category with icon and hex color.
- `PATCH /categories/:id` - Update category name, color, or icon.
- `DELETE /categories/:id` - Delete category (protected against deleting categories with active transactions).

---

## 6. Financial Dashboard Endpoints

### 6.1 GET `/dashboard/overview`
Aggregates real-time financial metrics across all accounts, investments, liabilities, and monthly cash flow.
