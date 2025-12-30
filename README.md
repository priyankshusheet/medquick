# 🏥 HealTether – Modern Medicine Delivery Web Application

[![Netlify Deploy](https://img.shields.io/badge/Live-Demo-blue?logo=netlify)](https://healtether.netlify.app)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](./LICENSE)
[![React](https://img.shields.io/badge/Built%20With-React-blue.svg?logo=react)](https://reactjs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-Enabled-blue.svg?logo=typescript)](https://www.typescriptlang.org/)

HealTether is a **futuristic, full-stack medicine delivery platform** combining **pharmacy logistics** with **engaging UI/UX** and **gamified user experience**. Built for modern users, HealTether delivers both functionality and visual flair, complete with DNA-themed animations, glowing elements, and secure backend operations.

---

## 🔐 Login Credentials

### Admin Login
- **Email**: `admin1@gmail.com`
- **Password**: `admin@123`
- Access via the **Admin** tab on the login page (`/auth`)

### Customer Login
- Sign up with any email via the **Sign Up** tab
- Or login with existing credentials via the **Login** tab

---

## 🔍 Live Demo

🌐 [View the App](https://healtether.netlify.app)

---

## 🧪 Tech Stack

### 💻 Frontend
- **React 18**
- **TypeScript**
- **Vite**
- **Tailwind CSS**
- **Framer Motion**
- **Shadcn/UI**

### 🔐 Backend & Database
- **Supabase (Auth + DB)**
- **PostgreSQL**
- **Row Level Security (RLS)**
- **Edge Functions**

### 📦 Additional Libraries
- **React Router DOM**
- **React Hook Form**
- **React Query (TanStack)**
- **Lucide React**
- **Stripe Payments**

---

## ✨ Features

### 🔐 Authentication
- Email/password login and **magic link** login
- **Admin panel** with encrypted password login
- **Role-based access** and protected routes
- Session persistence with auto-refresh

### 🏥 Medicine Ordering System
- Upload prescriptions
- Manage multiple addresses
- Real-time order tracking: `Pending → Approved → Delivered`
- Complete order history
- **Stripe payment integration**

### 👨‍⚕️ Admin Dashboard
- View and manage orders
- Update statuses: Approve, Reject, Deliver
- **Inventory Management**: Track medicines, batches, stock levels
- **Billing System**: Fast billing with GST calculation
- **Reports**: Daily sales, stock value, profit/loss
- **Alerts**: Low stock, expiry notifications

### 🏥 HMIS Integration
- Automatic syncing of doctor prescriptions
- One-click billing from prescriptions
- Real-time medicine availability checking
- Auto-filled patient details
- Bill attachment to patient records

### 📸 OCR Prescription
- Upload prescription images
- Extract medicine names via Google Vision
- Auto-populate billing items

### 🎮 Gamification System
- Earn XP, level up with actions
- Achievements and milestone tracking
- XP progress bars and badges

### 🎨 UI/UX Design
- **DNA particle animations**
- **Glowing text effects**
- Fully **responsive** and **mobile-friendly**
- Smooth transitions and micro-interactions
- Dark mode with accent themes

---

## 🏥 HMIS Sync Integration Guide

### Overview

The HMIS (Hospital Management Information System) integration allows automatic syncing of doctor prescriptions from connected hospital systems.

### Setup Instructions

#### 1. Configure HMIS API Endpoint

Navigate to **Admin Dashboard → HMIS Integration** and configure:

```json
{
  "endpoint": "https://your-hospital-hmis.com/api/v1",
  "apiKey": "your-hmis-api-key",
  "hospitalId": "HOSP-001"
}
```

#### 2. Required API Endpoints

Your HMIS system should expose:

##### GET /prescriptions
Returns pending prescriptions:
```json
{
  "prescriptions": [
    {
      "hmis_id": "HMIS-2024-001",
      "patient_id": "PAT-001",
      "patient_name": "John Doe",
      "patient_phone": "9876543210",
      "doctor_name": "Dr. Smith",
      "medicines": [
        {
          "name": "Paracetamol 500mg",
          "dosage": "500mg",
          "frequency": "Twice daily",
          "quantity": 10
        }
      ]
    }
  ]
}
```

##### POST /prescriptions/{hmis_id}/bill
Attaches pharmacy bill to patient record:
```json
{
  "bill_id": "BILL-20241222-0001",
  "total_amount": 224.00,
  "billed_at": "2024-12-22T11:00:00Z"
}
```

#### 3. Sync Process

1. **Automatic Sync**: Every 30 seconds when HMIS page is open
2. **Manual Sync**: Click "Sync Now" button
3. **Real-time Updates**: Doctor edits/cancellations reflect immediately

#### 4. Medicine Availability

The system checks each medicine against inventory:
- ✅ **Available**: In stock with sufficient quantity
- ⚠️ **Low Stock**: Less than 10 units
- ❌ **Out of Stock**: Not available

#### 5. One-Click Billing

From any synced prescription:
1. Click "Create Bill"
2. Patient details auto-fill
3. Medicines with prices from inventory
4. Complete with payment method

### Environment Variables

```
HMIS_API_URL=https://your-hmis-api.com
HMIS_API_KEY=your-api-key
```

---

## 🗂 Project Structure

```
src/
├── components/         # Reusable UI components
├── contexts/          # React contexts (Auth, Order, Location)
├── pages/             # Page components
│   ├── AdminDashboard.tsx    # Admin overview
│   ├── BillingPage.tsx       # Fast billing
│   ├── HMISPage.tsx          # HMIS integration
│   ├── InventoryPage.tsx     # Stock management
│   ├── OCRPrescriptionPage.tsx # Prescription scanning
│   └── ReportsPage.tsx       # Analytics & reports
└── integrations/      # Supabase client & types

supabase/
├── functions/         # Edge functions
│   ├── create-payment/      # Stripe checkout
│   ├── ocr-prescription/    # Google Vision OCR
│   └── sync-hmis/          # HMIS sync logic
└── migrations/        # Database migrations
```

---

## 🚀 Getting Started

```bash
# Clone the repo
git clone https://github.com/rhythm298/medquick.git

# Navigate into the project directory
cd medquick

# Install dependencies
npm install

# Start development server
npm run dev
