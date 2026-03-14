# 📦 CoreInventory v2 — Full Stack Inventory Management System

A **hackathon-ready**, production-grade Inventory Management System with Authentication, Role-based Access, OTP Password Reset, Real-time Stock Management, Analytics Dashboard, and a professional ERP-style UI.

---

## 🚀 Tech Stack

| Layer    | Technology |
|----------|-----------|
| Frontend | React 18, React Router v6, Recharts |
| Styling  | Custom CSS (CSS Variables, Light/Dark themes) |
| Backend  | Node.js, Express.js, JWT Auth |
| Database | MySQL 8.x |
| Auth     | bcryptjs + JSON Web Tokens |
| Uploads  | Multer (local storage) |

---

## 👥 Two User Roles

| Role | Access |
|------|--------|
| **Inventory Manager** | Full access — products, operations, warehouses, analytics |
| **Warehouse Staff** | Operations — receipts, deliveries, transfers, adjustments |

**Demo Accounts** (click "Demo Accounts" on login page):
- Manager: `manager@core.com` / `password`
- Staff: `staff@core.com` / `password`

> **Note:** The seed data uses a bcrypt hash of `'password'`. If login fails, run this SQL to reset:
> ```sql
> UPDATE users SET password = '$2b$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi' WHERE email IN ('manager@core.com','staff@core.com');
> ```

---

## 📁 Project Structure

```
coreinventory/
├── backend/
│   ├── controllers/         # Business logic (auth, products, receipts…)
│   ├── middleware/          # JWT auth, Multer upload
│   ├── routes/              # Express route definitions
│   ├── uploads/             # Product images stored here
│   ├── db.js                # MySQL connection pool
│   ├── server.js            # Express entry point
│   └── .env                 # Environment config
├── frontend/
│   └── src/
│       ├── components/      # Sidebar, Topbar, UI components
│       ├── context/         # AuthContext, ThemeContext
│       ├── pages/           # All page components
│       ├── services/        # Axios API layer
│       └── styles/          # Global CSS + theme variables
└── database/
    └── schema.sql           # Full DB schema + seed data
```

---

## ⚙️ Setup — Step by Step

### Step 1 — MySQL Database

Open **MySQL Workbench**, paste `database/schema.sql` into the query editor and click ⚡ Execute.

This creates:
- `coreinventory` database
- 8 tables: users, products, warehouses, receipts, deliveries, transfers, adjustments, activity_log
- Sample data with 2 users + 8 products + operations

### Step 2 — Configure Backend

Edit `backend/.env`:
```env
PORT=5000
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=your_mysql_password_here
DB_NAME=coreinventory
JWT_SECRET=coreinventory_super_secret_key_2024
JWT_EXPIRES=7d
```
If MySQL has no password, leave `DB_PASSWORD=` blank.

### Step 3 — Run Backend

Open a terminal in VS Code:
```bash
cd backend
npm install
npm start
```

Expected output:
```
🚀 CoreInventory API → http://localhost:5000
✅ MySQL connected successfully
```

### Step 4 — Run Frontend

Open a **second terminal**:
```bash
cd frontend
npm install
npm start
```

Browser opens at **http://localhost:3000** ✅

---

## ✨ Features Checklist

### Authentication
- [x] Sign Up with name, email, password, role selection
- [x] Login with email + password
- [x] OTP-based password reset (6-digit OTP)
- [x] JWT token stored in localStorage
- [x] Protected routes — redirect to login if not authenticated
- [x] Auto-redirect to dashboard after login

### Dashboard
- [x] KPI cards — Total Products, Low Stock, Out of Stock, Receipts, Deliveries, Transfers
- [x] Area chart — 7-day stock movement (Receipts vs Deliveries)
- [x] Pie chart — Stock distribution by category
- [x] Low stock alerts table
- [x] Real-time activity feed with user attribution
- [x] Welcome banner with personalized greeting

### Products
- [x] Create / Edit / Delete products
- [x] Image upload with preview (stored in /uploads)
- [x] SKU management (unique enforcement)
- [x] Category filter + search
- [x] Stock level bar with color indicator
- [x] Low Stock / Out of Stock badges
- [x] Pagination (8 per page)
- [x] Export to CSV

### Receipts (Incoming Stock)
- [x] Record stock received from suppliers
- [x] Stock auto-increases after confirmation
- [x] Track supplier, unit cost, total value
- [x] Summary cards + pagination + CSV export

### Deliveries (Outgoing Stock)
- [x] Record deliveries to customers
- [x] Stock validation (prevents over-delivery)
- [x] Track customer, unit price, revenue
- [x] Available stock preview in form

### Internal Transfers
- [x] Move stock between 8 warehouse locations
- [x] Visual from→to display in table
- [x] Total stock unchanged (location moves only)

### Stock Adjustments
- [x] Fix discrepancies between recorded and physical count
- [x] Live diff preview before confirming
- [x] Reason tracking (6 categories)
- [x] Increase/decrease badge

### Move History
- [x] Unified ledger of ALL stock movements
- [x] Filter by type (Receipts / Deliveries / Transfers / Adjustments)
- [x] Timeline view with quantity indicators
- [x] Pagination + CSV export

### Warehouses
- [x] Add / Remove warehouse locations
- [x] Cards with location and capacity info
- [x] Used in internal transfers

### Profile
- [x] View account info (name, email, role, join date)
- [x] Role-based permission display
- [x] Full access vs limited access view

### UI/UX
- [x] Dark / Light theme toggle (persistent)
- [x] Professional ERP-style sidebar navigation
- [x] Low stock badge counter on sidebar
- [x] Sticky topbar with search, export, theme toggle
- [x] Smooth animations (fade-in, slide-up)
- [x] Responsive design
- [x] Empty states for all pages
- [x] Loading spinners

---

## 🔌 API Endpoints

### Auth
```
POST /api/auth/signup          Register new user
POST /api/auth/login           Login
POST /api/auth/forgot-password Generate OTP
POST /api/auth/verify-otp      Reset password with OTP
GET  /api/auth/profile         Get current user (JWT required)
```

### Products
```
GET    /api/products            List all (search, category filters)
GET    /api/products/categories List unique categories
GET    /api/products/:id        Get single product
POST   /api/products            Create (with image upload)
PUT    /api/products/:id        Update
DELETE /api/products/:id        Delete
```

### Operations (all support GET + POST)
```
/api/receipts
/api/deliveries
/api/transfers
/api/adjustments
```

### Other
```
GET /api/dashboard             Full analytics data
GET /api/warehouses            List warehouses
POST /api/warehouses           Create warehouse
DELETE /api/warehouses/:id     Delete warehouse
```

---

## 💡 Inventory Logic

| Operation   | Stock Effect         |
|-------------|---------------------|
| Receipt     | stock += quantity    |
| Delivery    | stock -= quantity    |
| Transfer    | unchanged (location) |
| Adjustment  | stock = new_quantity |

All write operations use **MySQL transactions** for data integrity.

---

## 🐛 Troubleshooting

| Problem | Fix |
|---------|-----|
| Login fails with demo accounts | Run the SQL password reset command above |
| `ECONNREFUSED` error | Make sure MySQL is running |
| Images not loading | Make sure backend is running on port 5000 |
| `ER_ACCESS_DENIED` | Check `DB_PASSWORD` in `backend/.env` |
| Port 3000 already in use | React will ask to use 3001 — press Y |
| Token expired | Log out and log back in |

---

Built for hackathon — CoreInventory v2.0 🚀
