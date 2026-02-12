

# RedBot UpSkill — Full Implementation Plan

## Overview
An enterprise-level internal learning, task tracking, and employee skill development platform with 4 user modes (Junior Employee, Senior Employee, Intern, Admin), dark theme with red accents, glassmorphism effects, AI-powered chatbot, and real-time analytics.

**Tech Stack:** React + Vite, Tailwind CSS, Framer Motion, Supabase (PostgreSQL, Auth, Real-time, Edge Functions, Storage), Lovable AI for RedBot chatbot.

---

## Phase 1: Landing & Authentication

### Landing Page
- Animated "RedBot UpSkill" title with logo placeholder on a black-red gradient background
- Glassmorphism card with glowing red highlights
- Smooth Framer Motion entrance animations (fade, scale, slide)
- Two buttons: **Explore** and **About**

### About Page
- Company/platform information with animated sections
- Mission, vision, and feature overview

### Mode Selection Page (Explore)
- 4 animated cards with icons: Junior Employee, Senior Employee, Intern, Admin
- Hover glow effects, scaling animations, red accent borders
- Clicking a card navigates to the Login page for that mode

### Authentication System
- Login page with role pre-selected based on card choice
- JWT-based auth via Supabase with role-based access control
- Admin assigns credentials (email/password) to users
- Protected routes — users can only access their role's dashboard

---

## Phase 2: Employee Dashboards (Junior, Senior, Intern)

### Animated Sidebar (shared across 3 modes)
- Collapsible sidebar with slide animation
- Options: Home, Dashboard, TaskTrack, Courses, Projects, News, Notifications, Reminder, Support, Profile, Logout
- Active route highlighting, smooth open/close transitions

### Home Page
- Welcome message with user's name
- Motivational quotes (rotating)
- Summary cards: Tasks Completed, Course Progress %, Total Learning Time, Projects Submitted
- Animated card entrance effects

### Dashboard
- Real-time analytics pulled from all modules
- Task completion graphs (bar/pie charts via Recharts)
- Course progress bars
- Time spent learning charts
- Recent activity log
- All data auto-updates from database

---

## Phase 3: TaskTrack Module

- Display assigned tasks with deadlines, status, and progress percentage
- Time tracking — logs how much time spent on each task
- Productivity metrics calculation
- Progress visualization with charts
- Downloadable PDF performance reports
- Motivational popup on task completion: "YES! You completed successfully!"
- Activity logging — tracks all user interactions

---

## Phase 4: Courses Module

- Video lessons player (embedded video support)
- PDF learning materials viewer
- Integrated notes feature — write and save notes per course/topic to database
- Per-topic progress bar showing completion percentage
- Motivational popups during progression: "Keep going, keep learning!"
- Completion celebration popup
- Course data feeds into Dashboard summary
- Admin can upload courses and assign to specific roles

---

## Phase 5: Projects Module

- Structured project submission form: Title, Problem Statement, Technologies Used, Time Spent, Description, File Upload
- Multiple project entries per user
- Projects stored in database and displayed in card/table format
- Admin can view and approve projects

---

## Phase 6: News, Notifications & Support

### News Module
- Integration with a free News API
- Filtered to Machine Vision, Computer Vision, and company-related news
- Animated red-shadow news cards with modal detail view
- Glassmorphism card styling

### Notifications
- Real-time notifications via Supabase Realtime
- Task assignments, reminders, course updates, admin announcements
- Notification bell with unread count badge

### Support / Tickets
- Users create support tickets with issue description
- Tickets sent to Admin dashboard
- Status tracking: Open, In Progress, Resolved

---

## Phase 7: Reminder Module

- Set reminders for tasks with date/time
- Alarm sound notification when reminder triggers
- Snooze and mark-as-done options
- Modern reminder UI similar to popular reminder apps
- Red-themed card design

---

## Phase 8: RedBot AI Chatbot

- Floating chat icon in bottom-right corner on every page (all 4 modes)
- Popup message every 15 minutes: "How can I help you today?"
- Opens dark-themed chat modal with red highlights
- Powered by Lovable AI (Gemini model)
- Answers questions about skills, tasks, learning content, and general guidance
- Chat history saved to database
- Streaming responses for real-time feel

---

## Phase 9: Admin Dashboard

### Admin Sidebar
- Home, Master Dashboard, Users Management, Assign Tasks, Assign Courses, Analytics, Platform Usage, Tickets, Notifications, Logout

### Master Dashboard
- All employee progress statistics across all 3 modes
- Task completion rates, course completion %, learning hours
- Login history and platform usage analytics
- Role-based performance comparisons with charts

### User Management
- Add/remove users
- Assign roles (Junior, Senior, Intern)
- Click on user name → detailed performance report (time spent, productivity %, completed tasks, activity logs)

### Task & Course Assignment
- Assign tasks to specific users with deadlines
- Upload courses (video/PDF) and assign to roles
- Auto-notify users when new tasks/courses are assigned

### Ticket Management
- View all support tickets from employees
- Update ticket status (Open → In Progress → Resolved)

### Broadcast Notifications
- Send announcements to all users or specific roles

---

## Phase 10: Database & Polish

### Database Structure (Supabase/PostgreSQL)
- Tables: Users, Tasks, Courses, CourseProgress, Projects, Notes, Notifications, Reminders, Tickets, ActivityLogs, ChatHistory, NewsCache
- Row-level security policies for role-based access
- Real-time subscriptions for live updates

### Design & Polish
- Consistent dark theme (black + red shades) across all pages
- Glassmorphism effects on cards and modals
- Glowing red highlights and borders
- Smooth Framer Motion page transitions
- Responsive design for desktop use
- Professional corporate styling throughout

