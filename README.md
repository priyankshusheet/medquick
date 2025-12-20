# 🚑 MedQuick – Modern Medicine Delivery Web Application

[![Vercel Deploy](https://img.shields.io/badge/Live-Demo-blue?logo=vercel)](medquick-zeta.vercel.app)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](./LICENSE)
[![React](https://img.shields.io/badge/Built%20With-React-blue.svg?logo=react)](https://reactjs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-Enabled-blue.svg?logo=typescript)](https://www.typescriptlang.org/)

MedQuick is a **futuristic, full-stack medicine delivery platform** combining **pharmacy logistics** with **engaging UI/UX** and **gamified user experience**. Built for modern users, MedQuick delivers both functionality and visual flair, complete with DNA-themed animations, glowing elements, and secure backend operations.

---

## 🔍 Live Demo

🌐 [View the App](medquick-zeta.vercel.app)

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

### 📦 Additional Libraries
- **React Router DOM**
- **React Hook Form**
- **React Query (TanStack)**
- **Lucide React**
- **BCrypt.js**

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

### 👨‍⚕️ Admin Dashboard
- View and manage orders
- Update statuses: Approve, Reject, Deliver
- Fully protected admin routes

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

## 📱 User Experience Highlights

- Secure routing
- Form validation with custom error handling
- Themed loading animations
- Toast notifications for real-time feedback

---

## 💡 Skills Demonstrated

### Frontend
- Advanced React patterns (Context API, Custom Hooks, HOCs)
- Type safety with TypeScript
- Animation using Framer Motion
- Mobile-first responsive design

### Backend & Security
- Supabase Auth + Realtime DB
- PostgreSQL with relational schema and foreign keys
- Row Level Security (RLS)
- Encrypted admin access using `bcrypt.js`

### Architecture & Organization
- Component-based file structure
- Global state via Context Providers
- Custom hook patterns for reusability

---

## 🗂 Project Structure

### 📁 Project Structure

- `public/` – Static assets like favicon, placeholder image, and robots.txt

- `src/`
  - `components/` – Component groups organized by domain
    - `address/` – Address-related components (`AddressForm`, `SavedAddresses`)
    - `auth/` – Authentication helpers like `ProtectedRoute`
    - `layout/` – Layout-related components like `AppHeader`, `AppLayout`
    - `orders/` – Order display and detail views
    - `prescription/` – Components for uploading prescriptions
    - `ui/` – Atomic UI elements (Button, Accordion, Toast, Modal, etc.)
    - Reusable animated components like `GlowingText`, `XPProgressBar`, `ParticlesBackground`, etc.
  - `contexts/` – Global context providers (`AuthContext`, `OrderContext`, `LocationContext`)
  - `hooks/` – Custom hooks (`useToast`, `useMobile`)
  - `integrations/supabase/` – Supabase client and types
  - `lib/` – Utility functions (`utils.ts`)
  - `pages/` – Route-based views (`Dashboard`, `PlaceOrder`, `OrdersList`, etc.)
  - `styles/` – Global styles and theming (`globals.css`, `theme.ts`)

- `supabase/` – Supabase-specific configurations and `config.toml`

- `App.tsx` / `main.tsx` – Root component and app bootstrap
- `index.html` – HTML entry point for Vite
- `vite.config.ts` – Vite configuration
- `tailwind.config.ts` / `postcss.config.js` – TailwindCSS & PostCSS setup
- `tsconfig.*.json` – TypeScript configurations
- `package.json` / `bun.lockb` / `package-lock.json` – Dependency management
- `.gitignore` / `eslint.config.js` – Git and linting configs
- `LICENSE` / `README.md` – Licensing and documentation

---

## 📸 Screenshots

> _Add screenshots or replace this section with image embeds._

---

## 🚀 Getting Started

```bash
# Clone the repo
git clone https://github.com/priyankshusheet/medquick.git

# Navigate into the project directory
cd medquick

# Install dependencies
npm install

# Start development server
npm run dev
