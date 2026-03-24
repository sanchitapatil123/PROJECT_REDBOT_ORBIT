import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider } from "@/hooks/useAuth";
import Welcome from "./pages/Welcome";
import Landing from "./pages/Landing";
import About from "./pages/About";
import Onboarding from "./pages/Onboarding";
import Events from "./pages/Events";
import Solutions from "./pages/Solutions";
import Movements from "./pages/Movements";
import Login from "./pages/Login";
import NotFound from "./pages/NotFound";
import ProtectedRoute from "./components/ProtectedRoute";
import DashboardLayout from "./components/DashboardLayout";
import HomePage from "./pages/dashboard/HomePage";
import DashboardPage from "./pages/dashboard/DashboardPage";
import TasksPage from "./pages/dashboard/TasksPage";
import CoursesPage from "./pages/dashboard/CoursesPage";
import NewsPage from "./pages/dashboard/NewsPage";
import CalendarPage from "./pages/dashboard/CalendarPage";
import NotificationsPage from "./pages/dashboard/NotificationsPage";
import RemindersPage from "./pages/dashboard/RemindersPage";
import ProfilePage from "./pages/dashboard/ProfilePage";
import ChatBotPage from "./pages/dashboard/ChatBotPage";
import AttendancePage from "./pages/dashboard/AttendancePage";
import SettingsPage from "./pages/dashboard/SettingsPage";
import SupportPage from "./pages/dashboard/SupportPage";
import AdminDashboard from "./pages/admin/AdminDashboard";
import UsersManagement from "./pages/admin/UsersManagement";
import AssignTasks from "./pages/admin/AssignTasks";
import AssignCourses from "./pages/admin/AssignCourses";

const queryClient = new QueryClient();

const EmployeeRoutes = ({ allowedRoles }: { allowedRoles: string[] }) => (
  <ProtectedRoute allowedRoles={allowedRoles}>
    <DashboardLayout />
  </ProtectedRoute>
);

const App = () => (
  <QueryClientProvider client={queryClient}>
    <AuthProvider>
      <TooltipProvider>
        <Toaster />
        <Sonner />
        <BrowserRouter>
          <Routes>
            <Route path="/" element={<Welcome />} />
            <Route path="/landing" element={<Landing />} />
            <Route path="/about" element={<About />} />
            <Route path="/onboarding" element={<Onboarding />} />
            <Route path="/events" element={<Events />} />
            <Route path="/solutions" element={<Solutions />} />
            <Route path="/movements" element={<Movements />} />
            <Route path="/login" element={<Login />} />

            <Route path="/explore" element={<Navigate to="/onboarding" replace />} />

            {/* Employee routes (junior, senior, intern) */}
            {["junior", "senior", "intern"].map((role) => (
              <Route key={role} path={`/${role}`} element={<EmployeeRoutes allowedRoles={[role]} />}>
                <Route index element={<Navigate to="home" replace />} />
                <Route path="home" element={<HomePage />} />
                <Route path="dashboard" element={<DashboardPage />} />
                <Route path="tasks" element={<TasksPage />} />
                <Route path="courses" element={<CoursesPage />} />
                <Route path="news" element={<NewsPage />} />
                <Route path="calendar" element={<CalendarPage />} />
                <Route path="notifications" element={<NotificationsPage />} />
                <Route path="reminders" element={<RemindersPage />} />
                <Route path="profile" element={<ProfilePage />} />
                <Route path="chatbot" element={<ChatBotPage />} />
                <Route path="attendance" element={<AttendancePage />} />
                <Route path="settings" element={<SettingsPage />} />
              </Route>
            ))}

            {/* Admin routes */}
            <Route path="/admin" element={<EmployeeRoutes allowedRoles={["admin"]} />}>
              <Route index element={<Navigate to="home" replace />} />
              <Route path="home" element={<HomePage />} />
              <Route path="dashboard" element={<AdminDashboard />} />
              <Route path="employees" element={<UsersManagement />} />
              <Route path="assign-tasks" element={<AssignTasks />} />
              <Route path="assign-courses" element={<AssignCourses />} />
              <Route path="reminders" element={<RemindersPage />} />
              <Route path="notifications" element={<NotificationsPage />} />
              <Route path="chatbot" element={<ChatBotPage />} />
              <Route path="calendar" element={<CalendarPage />} />
              <Route path="attendance" element={<AttendancePage />} />
              <Route path="settings" element={<SettingsPage />} />
              <Route path="profile" element={<ProfilePage />} />
            </Route>

            <Route path="*" element={<NotFound />} />
          </Routes>
        </BrowserRouter>
      </TooltipProvider>
    </AuthProvider>
  </QueryClientProvider>
);

export default App;
