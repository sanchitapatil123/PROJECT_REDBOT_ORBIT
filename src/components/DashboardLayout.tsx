import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useNavigate, useLocation, Outlet } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";
import {
  Home, LayoutDashboard, ListChecks, BookOpen,
  Newspaper, Bell, Clock, User, LogOut, ChevronLeft,
  ChevronRight, Users, ClipboardList, CalendarDays,
  MessageSquare, UserCheck, Settings
} from "lucide-react";
import { cn } from "@/lib/utils";
import redBotLogo from "@/assets/redbot-logo.webp";

const employeeNav = [
  { label: "Home", icon: Home, path: "home" },
  { label: "Dashboard", icon: LayoutDashboard, path: "dashboard" },
  { label: "TaskTrack", icon: ListChecks, path: "tasks" },
  { label: "Courses", icon: BookOpen, path: "courses" },
  { label: "News", icon: Newspaper, path: "news" },
  { label: "Calendar", icon: CalendarDays, path: "calendar" },
  { label: "Notifications", icon: Bell, path: "notifications" },
  { label: "Reminder", icon: Clock, path: "reminders" },
  { label: "Profile", icon: User, path: "profile" },
  { label: "ChatBot", icon: MessageSquare, path: "chatbot" },
  { label: "Attendance", icon: UserCheck, path: "attendance" },
  { label: "Settings", icon: Settings, path: "settings" },
];

const adminNav = [
  { label: "Home", icon: Home, path: "home" },
  { label: "Dashboard", icon: LayoutDashboard, path: "dashboard" },
  { label: "Employees", icon: Users, path: "employees" },
  { label: "Task Assign", icon: ClipboardList, path: "assign-tasks" },
  { label: "Course Assign", icon: BookOpen, path: "assign-courses" },
  { label: "Reminder", icon: Clock, path: "reminders" },
  { label: "Notifications", icon: Bell, path: "notifications" },
  { label: "ChatBot", icon: MessageSquare, path: "chatbot" },
  { label: "Calendar", icon: CalendarDays, path: "calendar" },
  { label: "Attendance", icon: UserCheck, path: "attendance" },
  { label: "Settings", icon: Settings, path: "settings" },
  { label: "Profile", icon: User, path: "profile" },
];

const roleLabels: Record<string, string> = {
  junior: "Junior Employee",
  senior: "Senior Employee",
  intern: "Intern",
  admin: "Admin",
};

const DashboardLayout = () => {
  const [collapsed, setCollapsed] = useState(false);
  const { role, profile, signOut } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const navItems = role === "admin" ? adminNav : employeeNav;
  const basePath = `/${role}`;

  const isActive = (path: string) => location.pathname === `${basePath}/${path}`;

  return (
    <div className="min-h-screen bg-background flex">
      <motion.aside
        animate={{ width: collapsed ? 72 : 260 }}
        transition={{ duration: 0.3, ease: "easeInOut" }}
        className="fixed left-0 top-0 h-screen bg-sidebar border-r border-sidebar-border z-50 flex flex-col"
      >
        <div className="p-4 flex items-center gap-3 border-b border-sidebar-border">
          <div className="w-9 h-9 rounded-lg flex items-center justify-center flex-shrink-0 relative">
            <div className="absolute inset-0 rounded-lg bg-primary/25 blur-md" />
            <img src={redBotLogo} alt="RedBot" className="w-8 h-8 object-contain relative z-10" />
          </div>
          <AnimatePresence>
            {!collapsed && (
              <motion.div
                initial={{ opacity: 0, width: 0 }}
                animate={{ opacity: 1, width: "auto" }}
                exit={{ opacity: 0, width: 0 }}
                className="overflow-hidden whitespace-nowrap"
              >
                <h2 className="text-sm font-bold">
                  <span className="text-primary">RedBot</span>{" "}
                  <span className="text-foreground">Orbit</span>
                </h2>
                <p className="text-xs text-muted-foreground">{roleLabels[role || ""]}</p>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        <nav className="flex-1 py-4 px-2 space-y-1 overflow-y-auto">
          {navItems.map((item) => (
            <motion.button
              key={item.path}
              whileHover={{ x: 4 }}
              whileTap={{ scale: 0.97 }}
              onClick={() => navigate(`${basePath}/${item.path}`)}
              className={cn(
                "w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition-all duration-200",
                isActive(item.path)
                  ? "bg-primary/15 text-primary glow-red-sm"
                  : "text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
              )}
            >
              <item.icon className={cn("w-5 h-5 flex-shrink-0", isActive(item.path) && "text-primary")} />
              <AnimatePresence>
                {!collapsed && (
                  <motion.span
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="whitespace-nowrap"
                  >
                    {item.label}
                  </motion.span>
                )}
              </AnimatePresence>
            </motion.button>
          ))}
        </nav>

        <div className="p-2 border-t border-sidebar-border space-y-1">
          <button
            onClick={signOut}
            className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm text-destructive hover:bg-destructive/10 transition-colors"
          >
            <LogOut className="w-5 h-5 flex-shrink-0" />
            {!collapsed && <span>Logout</span>}
          </button>
          <button
            onClick={() => setCollapsed(!collapsed)}
            className="w-full flex items-center justify-center py-2 text-muted-foreground hover:text-foreground transition-colors"
          >
            {collapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
          </button>
        </div>
      </motion.aside>

      <main
        className={cn(
          "flex-1 transition-all duration-300",
          collapsed ? "ml-[72px]" : "ml-[260px]"
        )}
      >
        <header className="sticky top-0 z-40 h-16 glass-strong flex items-center justify-between px-6">
          <div>
            <h1 className="text-lg font-bold text-foreground">
              {navItems.find((n) => isActive(n.path))?.label || "Home"}
            </h1>
          </div>
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-full bg-primary/20 flex items-center justify-center">
              <span className="text-xs font-bold text-primary">
                {profile?.full_name?.charAt(0) || "U"}
              </span>
            </div>
          </div>
        </header>

        <motion.div
          key={location.pathname}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3 }}
          className="p-6"
        >
          <Outlet />
        </motion.div>
      </main>
    </div>
  );
};

export default DashboardLayout;
