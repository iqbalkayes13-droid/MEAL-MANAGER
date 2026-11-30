# Mess & Meal Management Web Application
**Design Theme:** Golden Summer Fields | **Timezone:** `Asia/Dhaka` (UTC+6) | **Capacity:** 1 to 15 Members

A production-ready, real-time web application built for a student hostel mess in Bangladesh. Works instantly with zero setup using browser storage + `BroadcastChannel` real-time sync across tabs, and optionally connects to Firebase (Firestore + Firebase Auth) by simply supplying `.env` credentials.

---

## 🌾 Design System: "Golden Summer Fields"
- **Primary Brand / Active Nav / Header:** Sage Olive `#CCD5AE` with `#283618` dark forest ink text
- **Secondary Accent / Table Headers:** Pale Meadow Green `#E9EDC9`
- **App Canvas:** Soft Cream Ivory `#FEFAE0`
- **Cards, Modals & Inputs:** Warm Sand Beige `#FAEDCD`
- **CTA / Highlights / Warnings:** Warm Caramel Tan `#D4A373`
- **Positive Status (Meal ON, Paid, Surplus):** Deep Sage Green `#4A6B3B` with white text
- **Negative Status (Meal OFF, Due, Locked):** Terracotta Rust `#BC4749` with white text
- **Typography:** *Plus Jakarta Sans* + *Noto Sans Bengali* with `font-variant-numeric: tabular-nums` for all numbers.

---

## 🚀 Quick Start (Zero Setup)

### 1. Requirements
- Node.js (v18+) and npm installed.

### 2. Run the App
Open PowerShell or your terminal and execute:
```powershell
# Navigate to the project directory
cd "C:\Users\DFIT\.gemini\antigravity\scratch\mess-manager"

# Install dependencies
npm install

# Start development server
npm run dev
```
Open your browser at the local Vite URL displayed (typically `http://localhost:5173`).

---

## 🔑 Demo Logins (Pre-Seeded)

### Admin Accounts
| Admin ID | Password | Display Name | Note |
| :--- | :--- | :--- | :--- |
| `admin` | `admin123` | Manager 1 | Primary Manager (Admin tab login) |
| `nafis` | `nafis123` | Nafis | Co-Manager & Member |

### Member Accounts (14 Pre-Seeded Members)
- All 14 members share the default password: **`member123`**
- On the Login screen, click the **Member** tab to see **One-Tap Quick Demo Login chips** for instant access:
  - `elham` (Elham Hossain, CSE) — Full paid
  - `mahin` (Mahin, THM) — Full paid
  - `rockybul` (Rockybul Islam, EEE) — Full paid
  - `shakib` (Shakib Hasan, BBA) — Full paid
  - `showdho` (Showdho, CSE) — Full paid
  - `rahul` (Rahul, THM) — Full paid
  - `rafi` (Rafi, BBA) — **On Long Leave** demo (Meals 0/0)
  - `jobayer` (Jobayer, CSE) — Full paid
  - `mahbub` (Mahbub, EEE) — **Meal OFF (Due Lock)** demo
  - `nobin` (Nobin, BBA) — Partially paid (2,000 / 3,000)
  - `leon` (Leon, CSE) — Full paid
  - `kayes` (Kayes, THM) — Full paid
  - `nafis` (Nafis, EEE) — Full paid
  - `sifat` (Sifat, CSE) — Unpaid demo

---

## ⚡ Core Modules & Business Rules

1. **6:00 AM Dhaka Cutoff & Auto-ON**:
   - Meals for date `D` lock at `06:00:00 Asia/Dhaka` on date `D`.
   - Before 6:00 AM, members can toggle Morning and Lunch (0, 0.5 up to 5).
   - At 6:00 AM, controls lock with a live countdown ticking to the next cutoff.
   - Any active member with no preference set automatically receives `Morning=1, Lunch=1` (`source: "auto"`).
   - Members with `Due Lock` or `Long Leave` resolve to `0/0`.
   - Admins can override any meal at any time; changes are recorded in the audit trail.
2. **Split Deposit Collection (Default 80% / 20%)**:
   - 3,000 BDT deposit splits into **2,400 BDT Meal Fund** and **600 BDT Fixed Fund**.
   - Admin can also specify manual splits.
3. **4th-of-Month Deadline Rule**:
   - After the 4th of the month (Dhaka time), members with outstanding dues are highlighted in Terracotta Rust.
   - Admins have a one-click `Force Meal OFF` toggle per member and a bulk `Force OFF all unpaid` action.
   - When a deposit clears a member's dues, admin is prompted with a confirmation dialog to re-enable them.
4. **Categorized Expenses**:
   - **1. Daily Meal Bazaar (মিল বাজার):** Included in the Live Meal Rate.
   - **2. Fixed / Utility Bills:** Cook salary (tracks paid & payable) & electricity. Excluded from meal rate.
   - **3. Next-Month Advance Bazaar (অগ্রিম):** Excluded from this month's meal rate; carried forward on month close as opening credit.
   - **4. External Receivables:** Tracked separately; excluded from Cash-in-Hand until marked received.
5. **Real-Time Calculation Engine**:
   $$\text{Live Meal Rate} = \frac{\text{Total Meal Bazaar}}{\text{Total Consumed Meals}}$$
   $$\text{Net Balance} = \text{Meal Fund Paid} - (\text{Total Meals} \times \text{Live Meal Rate})$$
   $$\text{Exact Cash-in-Hand} = \text{Total Cash Collected} - \text{Total Cash Spent}$$
6. **Bilingual Plain-Text Reports**:
   - **Kitchen Update:** One-click copy for cook with morning/lunch counts and OFF list.
   - **Messenger/WhatsApp Report:** Formatted with emojis, financial summary, meal rates, member balances, and due alerts.

---

## 🕒 Dev-Only "Time Travel" Panel
In development mode (`npm run dev`), a **"Dev Time"** button appears in the bottom navigation bar:
- Jump to **Tomorrow 05:59:50 AM** to test meal editing before cutoff.
- Jump to **Tomorrow 06:00:00 AM** to watch controls lock and Auto-ON activate without page reload.
- Jump to the **5th of the month** to test overdue highlighting and bulk Due Lock.
- Click **Reset Real** to restore real-time wall clock.

---

## 🔥 Firebase Setup — Go Live with Real Users (Step-by-Step for Beginners)

This section replaces the local demo data with a real Firebase backend.  
**Time needed:** ~10 minutes. **Cost:** Free (Firebase Spark plan).

---

### Step 1 — Enable Firebase Authentication

1. Open [Firebase Console](https://console.firebase.google.com/) → select your project (`meal-manager-cdff5`).
2. Click **Authentication** in the left sidebar → **Get started**.
3. Click the **Sign-in method** tab → find **Email/Password** → click it → toggle **Enable** → click **Save**.

---

### Step 2 — Enable Firestore Database

1. In the Firebase Console, click **Firestore Database** → **Create database**.
2. Choose **Start in production mode** (the app's `firestore.rules` file has the correct rules).
3. Select region **asia-south1** (Mumbai — closest to Bangladesh) → click **Enable**.

---

### Step 3 — Deploy Firestore Security Rules

> These rules enforce that members can only edit their own meals, and only before the 6 AM Dhaka cutoff.  
> Admins have full write access.

Install Firebase CLI and deploy:
```powershell
# Install Firebase CLI globally (one-time)
npm install -g firebase-tools

# Log in to Firebase
firebase login

# In the project folder, deploy only Firestore rules
cd "C:\Users\DFIT\.gemini\antigravity\scratch\mess-manager"
firebase deploy --only firestore:rules --project meal-manager-cdff5
```

---

### Step 4 — Fill Your `.env` File

Your `.env` file already has the correct values. Double-check it looks like this:
```ini
VITE_FIREBASE_API_KEY=AIzaSyAlzENHLJ2YHjMjN1HRpy5VSUkSQk94AOo
VITE_FIREBASE_AUTH_DOMAIN=meal-manager-cdff5.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=meal-manager-cdff5
VITE_FIREBASE_STORAGE_BUCKET=meal-manager-cdff5.firebasestorage.app
VITE_FIREBASE_MESSAGING_SENDER_ID=253016834996
VITE_FIREBASE_APP_ID=1:253016834996:web:1f1976cb83b2618329a8e1
```
> **Security:** `.env` is in `.gitignore` — it will never be committed to git.

---

### Step 5 — Create the First Admin Account

When you open the app for the first time in Firebase mode, it **automatically redirects** to a one-time setup page at `/setup`.

1. Run the app:
   ```powershell
   npm run dev
   ```
2. Open `http://localhost:5173` in your browser.
3. The app shows **"First-Time Setup"** — fill in:
   - **Your Name** (e.g., Nafis)
   - **Email Address** (e.g., `nafis@example.com`)
   - **Password** (at least 6 characters)
   - **Confirm Password**
4. Click **Create Admin Account**.
5. The app creates your Firebase Auth account, writes the admin record in Firestore, and logs you in automatically.
6. The setup page never appears again — it's a one-time event.

> **This is the only admin account initially.** You can add a second admin from Settings later.

---

### Step 6 — Add Members (from Admin Dashboard)

After logging in as admin:
1. Go to **Funds & Members** (the wallet icon in the nav).
2. Click **+ Add Member**.
3. Fill in: Name, Room, Dept, Phone, **Email** (member's login email), **Password** (they'll use this to log in).
4. Click **Add Member** — this creates their Firebase Auth account without logging you out.
5. Share their email and password with them securely (e.g., via WhatsApp).

---

### Step 7 — Deploy to Vercel (Production)

1. Push your code to GitHub (make sure `.env` is NOT committed — it's in `.gitignore`).
2. Go to [vercel.com](https://vercel.com) → **New Project** → import your GitHub repo.
3. In **Environment Variables**, add all 6 `VITE_FIREBASE_*` variables.
4. Click **Deploy**.
5. After deployment, visit your Vercel URL — it will show the `/setup` page if no admin exists yet.
6. After creating the first admin on the live URL, it's ready for all 15 users.

> The included `vercel.json` already configures all routes to point to `index.html` so React Router works correctly on page refresh.

---

## 🔐 Admin Credential Security Notes

| Mode | Storage | Security |
|:-----|:--------|:---------|
| **Local (demo)** | `localStorage` with SHA-256 hash | Demo only — not for real users |
| **Firebase** | Firebase Auth (bcrypt-managed) | Production-safe |

In Firebase mode, passwords are managed entirely by Firebase Authentication — not stored in Firestore.

---

## 🧪 Running Automated Unit Tests
To run the automated Vitest test suite covering cutoff times, Auto-ON logic, calculations, and month-close carry-forward:
```powershell
npm test
```

## 📦 Deployment Instructions

### Deploy to Vercel
1. Install Vercel CLI: `npm i -g vercel`
2. Run: `vercel`
3. Add environment variables in Vercel settings if using Firebase.

### Deploy to Firebase Hosting
```powershell
npm install -g firebase-tools
firebase login
firebase init hosting
# Set public directory to "dist" and configure as single-page app (y)
npm run build
firebase deploy
```
