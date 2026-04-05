# Lakshya Defence Academy - PRD

## Original Problem Statement
Build a complete web application for "Lakshya Defence Academy" - a Defence & Police Pre-Recruitment Training Institute in Jalgaon, Maharashtra, India. Two applications sharing one backend: Admin Panel + Public Website.

## Architecture
- **Backend**: FastAPI (Python) + MongoDB
- **Frontend**: React (CRA + Craco) + Tailwind CSS + Shadcn UI
- **Auth**: JWT (httpOnly cookies) + bcrypt
- **Database**: MongoDB (single DB: test_database)

## User Personas
- **Super Admin**: Full system access (admin@lda.com)
- **Admin/Teacher/Accountant**: Role-based access
- **Public Visitors**: View courses, submit inquiries
- **Students**: (Portal planned for Phase 2)

## Core Requirements (Static)
1. Admin panel with dashboard, student/course/batch/fee/attendance management
2. Public website with home, courses, about, contact, success wall
3. JWT auth with role-based access control
4. Seed data (30 students, 10 courses, 6 batches, 10 alumni, 5 leads)
5. English + Marathi bilingual public website

## What's Been Implemented (Phase 1) - April 2025
- [x] Auth module (login, me, logout, refresh, admin seed)
- [x] Config endpoint
- [x] Students CRUD with search/pagination
- [x] Courses CRUD + public listing
- [x] Batches CRUD
- [x] Fees collection, defaulters, daily/monthly reports
- [x] Attendance marking (batch-based, toggle P/A/L)
- [x] Alumni/Success Wall CRUD + public endpoint
- [x] Leads/CRM module
- [x] Analytics dashboard with KPIs
- [x] Settings management
- [x] Public Website: Home, Courses, About, Contact, Success Wall
- [x] Admin Panel: Login, Dashboard, Students, Courses, Batches, Fees, Attendance, Alumni, Leads, Settings

## Prioritized Backlog

### P0 (Next Phase)
- Student Portal (login, view attendance/results/fees)
- Exam Engine (question bank, online exams, auto-grading)
- DPS/Quiz (daily practice sessions, leaderboard)
- Teachers management with salary

### P1
- Razorpay payment integration
- PDF receipt generation
- Cloudinary file uploads (student photos, documents)
- Online admission multi-step form

### P2
- SMS/WhatsApp notifications (MSG91)
- Email notifications
- Timetable/Schedule module
- Study materials module
- Push notifications (Firebase)
- Dark mode toggle
- QR-based attendance

## Next Tasks
1. Build Student Portal
2. Implement Exam Engine
3. Add Razorpay integration
4. PDF receipt generation
5. File upload to Cloudinary
