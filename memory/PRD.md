# Lakshya Defence Academy - PRD

## Original Problem Statement
Build a complete web application for "Lakshya Defence Academy" - a Defence & Police Pre-Recruitment Training Institute in Jalgaon, Maharashtra, India.

## Architecture
- **Backend**: FastAPI (Python) + MongoDB
- **Frontend**: React (CRA + Craco) + Tailwind CSS + Shadcn UI
- **Auth**: JWT (httpOnly cookies) + bcrypt
- **Database**: MongoDB

## What's Been Implemented

### Phase 1 (April 5, 2025)
- Auth module (JWT login/logout/refresh, admin seed)
- Config endpoint, Settings management
- Students CRUD with search/pagination/fee tracking
- Courses CRUD + public listing (10 seeded)
- Batches CRUD (6 seeded)
- Fee collection with receipts, defaulters, daily/monthly reports
- Attendance marking (batch toggle P/A/L)
- Alumni/Success Wall CRUD + public API
- Leads/CRM module
- Analytics dashboard with KPIs + charts
- Public Website: Home, Courses, About, Contact, Success Wall (English + Marathi)
- Admin Panel: Login, Dashboard + 9 management modules

### Phase 2 (April 5, 2025)
- Student Portal (login with mobile, dashboard, attendance, fees, results)
- Exam Engine (30 MCQ questions, 3 exams, auto-grading, negative marking)
- DPS/Daily Practice (sessions, submit answers, streak tracking, leaderboard)
- Student exam taking (timed, MCQ selection, auto-grade on submit)
- PDF receipt generation (downloadable)
- Admin Question Bank management
- Admin Exams management with results view
- Admin DPS management

## Test Credentials
- Admin: admin@lda.com / Admin@123
- Student: 9800000000 / 9800000000

## Prioritized Backlog
### P0: Razorpay payment integration, Online admission form
### P1: Cloudinary file uploads, SMS/WhatsApp (MSG91)
### P2: Push notifications, Timetable, Study materials, Dark mode
