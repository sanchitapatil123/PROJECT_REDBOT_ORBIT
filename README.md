# RedBot Orbit HRMS

A professional, enterprise-grade Employee Management System (HRMS) built with the MERN stack + MySQL.

## 🚀 Quick Start

### 1. Prerequisites
- **Node.js**: (v18+ recommended)
- **MySQL**: Ensure MySQL is running on your system.

### 2. Database Setup
The application uses MySQL for core data and structure.
1. Create a database named `redbot_orbit` (or let the setup script do it).
2. Configure your credentials in `backend/.env`.
3. Initialize the database:
   ```bash
   cd backend
   node setup_db.js
   ```

### 3. Start the Backend
Open a new terminal:
```bash
cd backend
npm install
npm run dev
```
The backend will run on [http://localhost:5000](http://localhost:5000)

### 4. Start the Frontend
Open another terminal:
```bash
cd frontend
npm install
npm run dev
```
The frontend will run on [http://localhost:8080](http://localhost:8080)

## 🛠️ Tech Stack
- **Frontend**: React, Vite, TypeScript, Tailwind CSS, Lucide React, Framer Motion.
- **Backend**: Node.js, Express, MySQL (mysql2), Socket.io (Real-time).
- **Database**: MySQL (Principal Data), Supabase (Auth/Cloud Storage).

## 🔑 Default Credentials
- **Admin**: `admin@redbot.com` / `admin123`
- **Employee**: Can be created via Admin panel.

---

Created with ❤️ by RedBot Innovations.
