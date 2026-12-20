# THUG THEEM Business Manager

Private owner dashboard for stock, customers, orders and expenses.

## Setup
1. Create a Supabase project and run the SQL schema already prepared in Supabase SQL Editor.
2. In Supabase, open Project Settings → API Keys. Copy the **Project URL** and the **Publishable key** (starts with `sb_publishable_`).
3. In your hosting provider, add:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   Use the Project URL and Publishable key respectively. Never put a Supabase secret/service-role key in this app.
4. Install dependencies with `npm install`, then run `npm run dev`.

## Important
- Sign-in uses the owner account created in Supabase Authentication.
- Row Level Security must remain enabled on all tables.
- This starter includes product, customer, order and expense entry plus dashboard totals.
- WhatsApp alerts, barcode camera scanning, scheduled reports and automatic stock deduction are not yet implemented.
