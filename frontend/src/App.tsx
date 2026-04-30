import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider } from "@/hooks/useAuth";
import { ThemeProvider } from "@/components/ThemeProvider";
import { SpeedInsights } from "@vercel/speed-insights/react";
import Welcome from "./pages/Welcome";
import Landing from "./pages/Landing";
import About from "./pages/modules/About";
import Onboarding from "./pages/Onboarding";
import Events from "./pages/modules/Events";
import Solutions from "./pages/Solutions";
import Movements from "./pages/modules/Movements";
import Login from "./pages/Login";
import NotFound from "./pages/NotFound";
import ProtectedRoute from "./components/ProtectedRoute";
import DashboardLayout from "./components/DashboardLayout";
import HomePage from "./pages/dashboard/HomePage";
import DashboardPage from "./pages/dashboard/DashboardPage";
import TasksPage from "./pages/dashboard/TasksPage";
import UpskillPage from "./pages/modules/UpskillPage";
import NewsPage from "./pages/dashboard/NewsPage";
import CalendarPage from "./pages/dashboard/CalendarPage";
import NotificationsPage from "./pages/dashboard/NotificationsPage";
import RemindersPage from "./pages/dashboard/RemindersPage";
import ProfilePage from "./pages/dashboard/ProfilePage";
import ChatBotPage from "./pages/dashboard/ChatBotPage";
import AttendancePage from "./pages/dashboard/AttendancePage";
import SettingsPage from "./pages/dashboard/SettingsPage";
import AdminDashboard from "./pages/admin/AdminDashboard";
import UsersManagement from "./pages/admin/UsersManagement";
import AssignTasks from "./pages/admin/AssignTasks";
import AssignCourses from "./pages/admin/AssignCourses";
import HRPortalPage from "./pages/admin/HRPortalPage";
import ChatPage from "./pages/collaboration/ChatPage";
import TeamsPage from "./pages/collaboration/TeamsPage";
import ProjectsPage from "./pages/collaboration/ProjectsPage";
import CoursesPage from "./pages/dashboard/CoursesPage";
import EventsPage from "./pages/dashboard/EventsPage";
import ApprovalsPage from "./pages/dashboard/ApprovalsPage";

const queryClient = new QueryClient();

const EmployeeRoutes = ({ allowedRoles }: { allowedRoles: string[] }) => (
  <ProtectedRoute allowedRoles={allowedRoles}>
    <DashboardLayout />
  </ProtectedRoute>
);

const App = () => (
  <QueryClientProvider client={queryClient}>
    <ThemeProvider attribute="class" defaultTheme="system" enableSystem>
      <AuthProvider>
        <TooltipProvider>
          <Toaster />
          <Sonner />
          <BrowserRouter>
            <Routes>
              <Route path="/" element={<Welcome />} />
              <Route path="/about-hub" element={<About />} />
              <Route path="/movements-hub" element={<Movements />} />
              <Route path="/events-hub" element={<Events />} />
              <Route path="/upskill-hub" element={<UpskillPage />} />
              <Route path="/welcome" element={<Welcome />} />
              <Route path="/onboarding" element={<Onboarding />} />
              <Route path="/login" element={<Login />} />

              {/* Admin Routes */}
              <Route path="/admin" element={<ProtectedRoute allowedRoles={['admin']}><DashboardLayout /></ProtectedRoute>}>
                <Route path="home" element={<HomePage />} />
                <Route path="portal" element={<HRPortalPage />} />
                <Route path="dashboard" element={<AdminDashboard />} />
                <Route path="employees" element={<UsersManagement />} />
                <Route path="chat" element={<ChatPage />} />
                <Route path="teams" element={<TeamsPage />} />
                <Route path="projects" element={<ProjectsPage />} />
                <Route path="assign-tasks" element={<AssignTasks />} />
                <Route path="assign-courses" element={<AssignCourses />} />
                <Route path="news" element={<NewsPage />} />
                <Route path="calendar" element={<CalendarPage />} />
                <Route path="attendance" element={<AttendancePage />} />
                <Route path="notifications" element={<NotificationsPage />} />
                <Route path="reminders" element={<RemindersPage />} />
                <Route path="chatbot" element={<ChatBotPage />} />
                <Route path="profile" element={<ProfilePage />} />
                <Route path="settings" element={<SettingsPage />} />
                <Route path="events" element={<EventsPage />} />
                <Route path="approvals" element={<ApprovalsPage />} />
                <Route path="tasks" element={<TasksPage />} />
                <Route path="upskill" element={<UpskillPage />} />
                <Route path="about" element={<About />} />
                <Route path="movements" element={<Movements />} />
              </Route>

              {/* Team Leader Routes */}
              <Route path="/team_leader" element={<ProtectedRoute allowedRoles={['team_leader']}><DashboardLayout /></ProtectedRoute>}>
                <Route path="home" element={<HomePage />} />
                <Route path="dashboard" element={<AdminDashboard />} />
                <Route path="chat" element={<ChatPage />} />
                <Route path="teams" element={<TeamsPage />} />
                <Route path="projects" element={<ProjectsPage />} />
                <Route path="assign-tasks" element={<AssignTasks />} />
                <Route path="assign-courses" element={<AssignCourses />} />
                <Route path="news" element={<NewsPage />} />
                <Route path="calendar" element={<CalendarPage />} />
                <Route path="attendance" element={<AttendancePage />} />
                <Route path="notifications" element={<NotificationsPage />} />
                <Route path="profile" element={<ProfilePage />} />
                <Route path="settings" element={<SettingsPage />} />
                <Route path="events" element={<EventsPage />} />
                <Route path="approvals" element={<ApprovalsPage />} />
                <Route path="tasks" element={<TasksPage />} />
                <Route path="upskill" element={<UpskillPage />} />
                <Route path="about" element={<About />} />
                <Route path="movements" element={<Movements />} />
              </Route>

              {/* Employee Routes (Senior, Junior, Intern) */}
              <Route path="/senior" element={<ProtectedRoute allowedRoles={['senior']}><DashboardLayout /></ProtectedRoute>}>
                <Route path="home" element={<HomePage />} />
                <Route path="dashboard" element={<DashboardPage />} />
                <Route path="chat" element={<ChatPage />} />
                <Route path="teams" element={<TeamsPage />} />
                <Route path="projects" element={<ProjectsPage />} />
                <Route path="tasks" element={<TasksPage />} />
                <Route path="assign-courses" element={<CoursesPage />} />
                <Route path="news" element={<NewsPage />} />
                <Route path="calendar" element={<CalendarPage />} />
                <Route path="notifications" element={<NotificationsPage />} />
                <Route path="reminders" element={<RemindersPage />} />
                <Route path="chatbot" element={<ChatBotPage />} />
                <Route path="attendance" element={<AttendancePage />} />
                <Route path="profile" element={<ProfilePage />} />
                <Route path="settings" element={<SettingsPage />} />
                <Route path="events" element={<EventsPage />} />
                <Route path="upskill" element={<UpskillPage />} />
                <Route path="about" element={<About />} />
                <Route path="movements" element={<Movements />} />
              </Route>

              <Route path="/junior" element={<ProtectedRoute allowedRoles={['junior']}><DashboardLayout /></ProtectedRoute>}>
                <Route path="home" element={<HomePage />} />
                <Route path="dashboard" element={<DashboardPage />} />
                <Route path="chat" element={<ChatPage />} />
                <Route path="teams" element={<TeamsPage />} />
                <Route path="projects" element={<ProjectsPage />} />
                <Route path="tasks" element={<TasksPage />} />
                <Route path="assign-courses" element={<CoursesPage />} />
                <Route path="news" element={<NewsPage />} />
                <Route path="calendar" element={<CalendarPage />} />
                <Route path="notifications" element={<NotificationsPage />} />
                <Route path="reminders" element={<RemindersPage />} />
                <Route path="chatbot" element={<ChatBotPage />} />
                <Route path="attendance" element={<AttendancePage />} />
                <Route path="profile" element={<ProfilePage />} />
                <Route path="settings" element={<SettingsPage />} />
                <Route path="events" element={<EventsPage />} />
                <Route path="upskill" element={<UpskillPage />} />
                <Route path="about" element={<About />} />
                <Route path="movements" element={<Movements />} />
              </Route>

              <Route path="/intern" element={<ProtectedRoute allowedRoles={['intern']}><DashboardLayout /></ProtectedRoute>}>
                <Route path="home" element={<HomePage />} />
                <Route path="dashboard" element={<DashboardPage />} />
                <Route path="chat" element={<ChatPage />} />
                <Route path="teams" element={<TeamsPage />} />
                <Route path="projects" element={<ProjectsPage />} />
                <Route path="tasks" element={<TasksPage />} />
                <Route path="assign-courses" element={<CoursesPage />} />
                <Route path="news" element={<NewsPage />} />
                <Route path="calendar" element={<CalendarPage />} />
                <Route path="notifications" element={<NotificationsPage />} />
                <Route path="reminders" element={<RemindersPage />} />
                <Route path="chatbot" element={<ChatBotPage />} />
                <Route path="attendance" element={<AttendancePage />} />
                <Route path="profile" element={<ProfilePage />} />
                <Route path="settings" element={<SettingsPage />} />
                <Route path="events" element={<EventsPage />} />
                <Route path="upskill" element={<UpskillPage />} />
                <Route path="about" element={<About />} />
                <Route path="movements" element={<Movements />} />
              </Route>

              <Route path="*" element={<NotFound />} />
            </Routes>
          </BrowserRouter>
          <SpeedInsights />
        </TooltipProvider>
      </AuthProvider>
    </ThemeProvider>
  </QueryClientProvider>
);

export default App;
