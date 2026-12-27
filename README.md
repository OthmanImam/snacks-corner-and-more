# Snacks Corner and More

A warm, mobile-friendly snack ordering web app for **Snacks Corner and More** — *Tasty snacks, good vibes, always!*

Customers can browse the menu, build a box, and place orders via WhatsApp. Staff can manage orders, menu items, and settings through built-in **Admin** and **Chief Chef** panels.

## Features

### Customer
- Browse menu items by category (Small bites, Cold drinks, and any categories you add)
- View item prices (₦), availability, and sample ingredients/allergen info
- Add items to a cart ("Your box"), adjust quantities, and see total
- Place an order via WhatsApp with prefilled order details
- Add order notes (allergies / special requests)
- Send bulk/service requests directly to the Chief Chef on WhatsApp
- Track orders placed from the same device ("My Orders")
- Banner message for promos (e.g. party pack notice)

### Admin
- Sign in to the staff dashboard (demo password: `admin123`)
- View and filter orders; update order status
- Add, edit, and delete menu items (name, category, emoji, price, availability, ingredients)
- Manage settings:
  - Shop WhatsApp number (for customer orders)
  - Chief Chef WhatsApp number (for bulk/service requests)
  - Banner message
  - Shop name and tagline
  - Admin/Chef passwords
- View the automated Kitchen Assistant

### Chief Chef
- Sign in to the staff dashboard (demo password: `chef123`)
- View incoming orders and update status (`Pending` → `Preparing` → `Ready` → `Delivered` / `Cancelled`)
- View the automated Kitchen Assistant:
  - active order counts
  - prep checklist (aggregated from pending/preparing orders)
  - allergy/note alerts

## Tech Stack

- [Next.js 14](https://nextjs.org/) (App Router)
- React 18
- Plain CSS (`app/globals.css`)
- Browser `localStorage` for demo persistence (no backend yet)

## Project Structure

```text
app/
  globals.css    # Global styles
  layout.js      # Root layout + metadata/fonts
  page.js        # Main client app (menu, cart, staff panels)
next.config.mjs
package.json
```

## Getting Started

### Prerequisites
- Node.js 20+ (recommended: latest LTS)

### Install and run

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

### Production build

```bash
npm run build
npm start
```

### Deploy to Render

1. In the [Render Dashboard](https://dashboard.render.com/), choose **New > Blueprint**.
2. Connect `OthmanImam/snacks-corner-and-more` and deploy the `render.yaml` blueprint.
3. Render builds the Next.js app and serves it as a web service. No environment variables are required.

The app currently stores its data in browser `localStorage`, so menu changes and orders are not shared across browsers or devices.

## Usage

1. **Set WhatsApp numbers (important):** go to **Staff > Admin > Settings** and set:
   - WhatsApp number for orders (international format, no `+`, e.g. `2348012345678`)
   - Chief Chef WhatsApp number for bulk/service requests
2. **Place a test order:** add items to the box, enter name/phone, and click **Place order on WhatsApp**.
3. **Manage orders:** sign in as Admin or Chief Chef under **Staff** and update order statuses.
4. **Update menu:** Admin can add/edit/delete items and ingredients in **Menu management**.

## Demo Staff Credentials

| Role | Password |
|---|---|
| Admin | `admin123` |
| Chief Chef | `chef123` |

> Change these in **Admin > Settings** after first run. Current auth is demo-only (client-side).

## Data & Persistence

This demo stores data in browser `localStorage`:

- `scam_v1` — settings, menu items, and orders
- `scam_device_v1` — device ID used for "My Orders"
- `scam_session_v1` — staff session (sessionStorage)

**Note:** Because data is local to the browser/device, orders placed on one device will not appear on another device yet.

## Default Menu (Sample)

- Puff-puff (10 pieces) — ₦1,000
- Meat pie — ₦1,200
- Sausage roll — ₦700
- Samosa (4 pieces) — ₦1,500
- Small chops pack — ₦3,500
- Zobo — ₦800
- Chapman — ₦2,000

## Next Improvements

- Deploy to Vercel
- Add a real backend/database (shared orders/menu across devices)
- Add real role-based authentication
- Add order notifications for staff
- Add product photos and custom domain

## License

Private project (all rights reserved unless updated).
