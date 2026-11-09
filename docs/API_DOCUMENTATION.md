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

- **Success Response (200 OK)**:
  ```json
  {
    "success": true,
    "message": "Logged out successfully"
  }
  ```

---

### 1.3 GET `/auth/me`
Retrieves current authenticated session details.

- **Headers**: Cookie `wealth_os_session` or `Authorization: Bearer <token>`
- **Success Response (200 OK)**:
  ```json
  {
    "success": true,
    "data": {
      "user": {
        "id": "uuid-v4",
        "email": "user@example.com",
        "name": "Wealth Owner"
      }
    }
  }
  ```

---

### 1.4 POST `/auth/change-password`
Re-hashes password with Argon2id and invalidates all existing sessions.

- **Request Body**:
  ```json
  {
    "currentPassword": "OldPassword123",
    "newPassword": "NewStrongPassword456"
  }
  ```
- **Success Response (200 OK)**:
  ```json
  {
    "success": true,
    "message": "Password changed successfully. Please log in with your new password."
  }
  ```

---

## 2. Bank & Cash Account Endpoints

### 2.1 GET `/accounts`
Returns all registered accounts with calculated ledger balances.

- **Success Response (200 OK)**:
  ```json
  {
    "success": true,
    "data": [
      {
        "id": "uuid",
        "bankName": "HDFC Bank",
        "accountNickname": "Primary Salary",
        "lastFourDigits": "4421",
        "accountType": "SAVINGS",
        "openingBalancePaise": "5000000",
        "openingBalanceFormatted": "₹50,000.00",
        "currentBalancePaise": "7500000",
        "currentBalanceFormatted": "₹75,000.00",
        "totalDebitsPaise": "3500000",
        "totalCreditsPaise": "1000000",
        "currency": "INR",
        "status": "ACTIVE",
        "notes": "Main salary checking account",
        "createdAt": "2026-11-09T10:00:00.000Z"
      }
    ]
  }
  ```

---

### 2.2 POST `/accounts`
Creates a new account and posts opening ledger entries if opening balance > 0.

- **Request Body**:
  ```json
  {
    "bankName": "State Bank of India",
    "accountNickname": "Emergency Reserve",
    "lastFourDigits": "1234",
    "accountType": "SAVINGS",
    "openingBalance": "100000.00",
    "notes": "Liquid emergency buffer"
  }
  ```
- **Success Response (201 Created)**

---

### 2.3 GET `/accounts/:id`
Retrieves single account details with recent transactions and ledger sum.

---

### 2.4 PATCH `/accounts/:id`
Updates account nickname, notes, last four digits, or status.

---

### 2.5 POST `/accounts/:id/deactivate`
Transitions account status to `INACTIVE`.

---

### 2.6 POST `/accounts/:id/close`
Transitions account status to `CLOSED`.

---

## 3. Financial Dashboard Endpoints

### 3.1 GET `/dashboard/overview`
Aggregates real-time financial metrics across all accounts, investments, liabilities, and monthly cash flow.

- **Success Response (200 OK)**:
  ```json
  {
    "success": true,
    "data": {
      "netWorth": {
        "paise": "150000000",
        "formatted": "₹15,00,000.00"
      },
      "totalAssets": {
        "paise": "180000000",
        "formatted": "₹18,00,000.00",
        "breakdown": {
          "bankBalance": "₹8,00,000.00",
          "cashBalance": "₹25,000.00",
          "investments": "₹6,00,000.00",
          "fixedDeposits": "₹2,50,000.00",
          "otherAssets": "₹1,25,000.00"
        }
      },
      "totalLiabilities": {
        "paise": "30000000",
        "formatted": "₹3,00,000.00",
        "breakdown": {
          "loans": "₹2,80,000.00",
          "creditCards": "₹20,000.00"
        }
      },
      "cashFlow": {
        "monthName": "November 2026",
        "incomeFormatted": "₹1,20,000.00",
        "expenseFormatted": "₹45,000.00",
        "savingsFormatted": "₹75,000.00",
        "savingsRatePercentage": 62.5
      },
      "accounts": [...],
      "recentTransactions": [...]
    }
  }
  ```
