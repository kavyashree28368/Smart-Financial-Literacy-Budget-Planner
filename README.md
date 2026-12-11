# Smart Financial Literacy and Budget Planner

> **Learn. Save. Spend Smart.**

A full-stack personal finance, budgeting, smart grocery, product expiry tracking, and financial literacy web application built with **React + TypeScript + Tailwind CSS + Recharts + Node.js + Express** and **Supabase PostgreSQL** (with zero-config persistent local storage fallback).

## Key Features
- **Home & Onboarding**: Rupee-note-and-pencil logo, **Smart** button with **Common People** and **Students** profiles, JWT authentication, and one-click Student Demo login (`student@smartbudget.in` / `student123`).
- **Smart Goal Setting**: Emergency Fund, Laptop Savings (₹45,000 target, ₹12,000 saved), Higher Education, and custom goals with dynamic progress bars and achievement badges.
- **Expense Tracking**: Manual entry, simulated Bank/Card sync feed, and Receipt Scanner (OCR with required user confirmation), auto-categorization, search/filters, and overspending alerts.
- **Smart Budget Planner**: Fixed vs. Variable categories with interactive sliders and automatic recommendations.
- **Smart Grocery Planner**: Daily/weekly/monthly list generator, demo prices in ₹, GST/delivery/discount calculation, affordable alternatives, and shop price comparison.
- **Product Expiry Checker**: Manual + simulated OCR label scanning with mandatory confirmation; classifies into `EXPIRED`, `EXPIRING SOON`, `SAFE`, and `UNKNOWN` (never marks missing/unconfirmed dates as safe).
- **Grocery Bill Generator**: Digital invoices with Preview, Generate, Download PDF, Print, and Share.
- **Financial Wellbeing Hub**: Score out of 100 with breakdown, Savings Coach suggestions, AI Financial Assistant (live OpenAI API if configured, otherwise clearly labelled contextual simulated assistant), next-month spending prediction, subscriptions, and bill reminders.
- **Financial Literacy & Analytics**: Articles, investing videos, financial awareness, interactive quizzes, challenges, weekly/monthly/yearly Recharts visualizations, PDF & CSV exports, and Light/Dark mode.

## Running Locally
1. Install dependencies:
   ```bash
   npm install && npm --prefix server install && npm --prefix client install
   ```
2. (Optional) Configure `server/.env` from `server/.env.example` with `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` (run `supabase/schema.sql` in Supabase SQL Editor), and `OPENAI_API_KEY`.
3. Start both backend (`:5000`) and frontend (`:5173`):
   ```bash
   npm run dev
   ```
