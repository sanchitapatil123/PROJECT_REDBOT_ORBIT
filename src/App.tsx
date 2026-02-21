import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider } from "@/hooks/useAuth";
import Landing from "./pages/Landing";
import About from "./pages/About";
import Explore from "./pages/Explore";
import Events from "./pages/Events";
import Solutions from "./pages/Solutions";
import Login from "./pages/Login";
import NotFound from "./pages/NotFound";
import ProtectedRoute from "./components/ProtectedRoute";
import DashboardLayout from "./components/DashboardLayout";
import HomePage from "./pages/dashboard/HomePage";
import DashboardPage from "./pages/dashboard/DashboardPage";
import TasksPage from "./pages/dashboard/TasksPage";
import CoursesPage from "./pages/dashboard/CoursesPage";
import ProjectsPage from "./pages/dashboard/ProjectsPage";
import NewsPage from "./pages/dashboard/NewsPage";
import NotificationsPage from "./pages/dashboard/NotificationsPage";
import RemindersPage from "./pages/dashboard/RemindersPage";
import SupportPage from "./pages/dashboard/SupportPage";
import ProfilePage from "./pages/dashboard/ProfilePage";
import AdminDashboard from "./pages/admin/AdminDashboard";
import UsersManagement from "./pages/admin/UsersManagement";
import AssignTasks from "./pages/admin/AssignTasks";
import AssignCourses from "./pages/admin/AssignCourses";
import AdminAnalytics from "./pages/admin/AdminAnalytics";
import PlatformUsage from "./pages/admin/PlatformUsage";
import AdminTickets from "./pages/admin/AdminTickets";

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
            <Route path="/" element={<Landing />} />
            <Route path="/about" element={<About />} />
            <Route path="/explore" element={<Explore />} />
            <Route path="/events" element={<Events />} />
            <Route path="/solutions" element={<Solutions />} />
            <Route path="/login" element={<Login />} />

            {/* Employee routes (junior, senior, intern share same pages) */}
            {["junior", "senior", "intern"].map((role) => (
              <Route key={role} path={`/${role}`} element={<EmployeeRoutes allowedRoles={[role]} />}>
                <Route index element={<Navigate to="home" replace />} />
                <Route path="home" element={<HomePage />} />
                <Route path="dashboard" element={<DashboardPage />} />
                <Route path="tasks" element={<TasksPage />} />
                <Route path="courses" element={<CoursesPage />} />
                <Route path="projects" element={<ProjectsPage />} />
                <Route path="news" element={<NewsPage />} />
                <Route path="notifications" element={<NotificationsPage />} />
                <Route path="reminders" element={<RemindersPage />} />
                <Route path="support" element={<SupportPage />} />
                <Route path="profile" element={<ProfilePage />} />
              </Route>
            ))}

            {/* Admin routes */}
            <Route path="/admin" element={<EmployeeRoutes allowedRoles={["admin"]} />}>
              <Route index element={<Navigate to="home" replace />} />
              <Route path="home" element={<HomePage />} />
              <Route path="dashboard" element={<AdminDashboard />} />
              <Route path="users" element={<UsersManagement />} />
              <Route path="assign-tasks" element={<AssignTasks />} />
              <Route path="assign-courses" element={<AssignCourses />} />
              <Route path="analytics" element={<AdminAnalytics />} />
              <Route path="usage" element={<PlatformUsage />} />
              <Route path="tickets" element={<AdminTickets />} />
              <Route path="notifications" element={<NotificationsPage />} />
            </Route>

            <Route path="*" element={<NotFound />} />
          </Routes>
        </BrowserRouter>
      </TooltipProvider>
    </AuthProvider>
  </QueryClientProvider>
);

export default App;
