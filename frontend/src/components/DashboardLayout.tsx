import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useNavigate, useLocation, Outlet } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";
import {
  Home, LayoutDashboard, ListChecks, BookOpen,
  Newspaper, Bell, Clock, User, LogOut, ChevronLeft,
  ChevronRight, Users, ClipboardList, CalendarDays,
  MessageSquare, UserCheck, Settings, Activity,
  FolderKanban, MessageCircle, Boxes
} from "lucide-react";
import { cn } from "@/lib/utils";
import redBotLogo from "@/assets/redbot-logo.webp";
import io from "socket.io-client";
import { toast } from "sonner";
import CollaborationSidebar from "./CollaborationSidebar";
import ChatFlyout from "./ChatFlyout";
import { soundEngine } from "@/utils/soundEngine";

const SOCKET_URL = "http://localhost:5000";

const employeeNav = [
  { label: "Home", icon: Home, path: "home" },
  { label: "Dashboard", icon: LayoutDashboard, path: "dashboard" },
  { label: "Project", icon: FolderKanban, path: "projects" },
  { label: "TaskTrack", icon: ListChecks, path: "tasks" },
  { label: "Course Assign", icon: BookOpen, path: "assign-courses" },
  { label: "ChatBot", icon: MessageSquare, path: "chatbot" },
  { label: "Messages", icon: MessageCircle, path: "chat" },
  { label: "Calendar", icon: CalendarDays, path: "calendar" },
  { label: "Reminder", icon: Clock, path: "reminders" },
  { label: "Attendance", icon: UserCheck, path: "attendance" },
  { label: "News", icon: Newspaper, path: "news" },
  { label: "Profile", icon: User, path: "profile" },
  { label: "Settings", icon: Settings, path: "settings" },
];

const teamLeaderNav = [
  { label: "Home", icon: Home, path: "home" },
  { label: "Dashboard", icon: Activity, path: "dashboard" },
  { label: "Project", icon: FolderKanban, path: "projects" },
  { label: "TaskTrack", icon: ListChecks, path: "tasks" },
  { label: "Assign Task", icon: ClipboardList, path: "assign-tasks" },
  { label: "Course Assign", icon: BookOpen, path: "assign-courses" },
  { label: "ChatBot", icon: MessageSquare, path: "chatbot" },
  { label: "Messages", icon: MessageCircle, path: "chat" },
  { label: "Calendar", icon: CalendarDays, path: "calendar" },
  { label: "Reminder", icon: Clock, path: "reminders" },
  { label: "Attendance", icon: UserCheck, path: "attendance" },
  { label: "News", icon: Newspaper, path: "news" },
  { label: "Profile", icon: User, path: "profile" },
  { label: "Settings", icon: Settings, path: "settings" },
];

const adminNav = [
  { label: "Home", icon: Home, path: "home" },
  { label: "Dashboard", icon: Activity, path: "dashboard" },
  { label: "Project", icon: FolderKanban, path: "projects" },
  { label: "TaskTrack", icon: ListChecks, path: "tasks" },
  { label: "Assign Task", icon: ClipboardList, path: "assign-tasks" },
  { label: "Course Assign", icon: BookOpen, path: "assign-courses" },
  { label: "ChatBot", icon: MessageSquare, path: "chatbot" },
  { label: "Messages", icon: MessageCircle, path: "chat" },
  { label: "Calendar", icon: CalendarDays, path: "calendar" },
  { label: "Reminder", icon: Clock, path: "reminders" },
  { label: "Attendance", icon: UserCheck, path: "attendance" },
  { label: "News", icon: Newspaper, path: "news" },
  { label: "Profile", icon: User, path: "profile" },
  { label: "Settings", icon: Settings, path: "settings" },
];

const roleLabels: Record<string, string> = {
  junior: "Junior Employee",
  senior: "Senior Employee",
  intern: "Intern",
  team_leader: "Team Leader",
  admin: "Admin",
};

const PAGE_TITLES: Record<string, string> = {
  "home": "Home Overview",
  "dashboard": "System Analytics",
  "projects": "Project Portfolios",
  "tasks": "TaskTrack Hub",
  "assign-courses": "Learning Center",
  "chatbot": "AI Assistant",
  "chat": "Messages Hub",
  "calendar": "Event Calendar",
  "reminders": "Task Reminders",
  "attendance": "Attendance & Time",
  "news": "Company News",
  "profile": "User Profile",
  "settings": "System Settings",
  "portal": "HR Management Portal",
  "employees": "User Management",
  "assign-tasks": "Task Distribution",
  "notifications": "Alert Notifications",
  "teams": "Team Collaboration",
};

const DashboardLayout = () => {
    const [collapsed, setCollapsed] = useState(false);
    const [hasNewCourse, setHasNewCourse] = useState(false);
    const [isDbConnected, setIsDbConnected] = useState(false);
    const [onlineUserIds, setOnlineUserIds] = useState<string[]>([]);
    const [activeChatUser, setActiveChatUser] = useState<any>(null);
    const [socketRef, setSocketRef] = useState<any>(null);
    const { user, role, profile, signOut, token } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    if (!user?.id) return;
    
    // Request notification permission if not granted
    if (Notification.permission === "default") {
      Notification.requestPermission();
    }

    const socket = io(SOCKET_URL);
    setSocketRef(socket);
    socket.emit("register", user.id);

    // Track online users
    socket.on("online_users", (ids: string[]) => {
      setOnlineUserIds(ids);
    });

    // Global listener for beeps
    socket.on("system_beep", () => {
      soundEngine.playBeep();
    });

    // Global listener for notifications
    socket.on(`notification_${user.id}`, (data: any) => {
      soundEngine.playNotification();
      
      if (Notification.permission === "granted") {
        new Notification("RedBot Orbit", {
          body: data.title + " - " + data.message,
          icon: redBotLogo
        });
      }

      if (data.isEmergency) {
        toast.error(`EMERGENCY: ${data.title}`, { description: data.message });
      } else {
        toast.success(data.title, { description: data.message });
      }

      if (data.type === 'course') setHasNewCourse(true);
    });

    // Global listener for chat messages
    socket.on("receive_message", (data: any) => {
      if (!activeChatUser && !location.pathname.includes("/chat")) {
        soundEngine.playNotification();
        toast.message("New Message", {
          description: data.content,
          action: {
            label: "Reply",
            onClick: () => setActiveChatUser({ id: data.senderId, full_name: "Someone" })
          }
        });
      }
    });

    const checkHealth = async () => {
      try {
        const res = await fetch("http://localhost:5000/api/health");
        if (res.ok) setIsDbConnected(true);
      } catch (e) { setIsDbConnected(false); }
    };
    checkHealth();
    const healthInterval = setInterval(checkHealth, 30000);

    return () => {
      socket.disconnect();
      clearInterval(healthInterval);
    };
  }, [user?.id, activeChatUser]);

  const navItems = role === "admin" ? adminNav : role === "team_leader" ? teamLeaderNav : employeeNav;
  const basePath = `/${role}`;

  const isActive = (path: string) => location.pathname === `${basePath}/${path}`;
  const activeItem = navItems.find((item) => 
    location.pathname.startsWith(`${basePath}/${item.path}`) || 
    location.pathname.endsWith(`/${item.path}`)
  );
  
  const getPathTitle = () => {
    if (activeItem) return activeItem.label.toUpperCase();
    const currentPath = location.pathname.split('/').pop() || "";
    return PAGE_TITLES[currentPath] || currentPath.toUpperCase();
  };

  const activeTitle = getPathTitle();

  return (
    <div className="h-screen bg-background flex p-4 gap-4 overflow-hidden relative">
      {/* Dynamic Red Ambient Shades */}
      <div className="absolute top-0 left-0 w-[500px] h-[500px] bg-red-600/20 blur-[150px] -translate-x-1/2 -translate-y-1/2 rounded-full pointer-events-none z-0" />
      <div className="absolute bottom-0 right-0 w-[600px] h-[600px] bg-red-500/15 blur-[180px] translate-x-1/4 translate-y-1/4 rounded-full pointer-events-none z-0" />
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[80vw] h-[80vh] bg-red-600/10 blur-[200px] rounded-full pointer-events-none z-0" />
      <div className="absolute inset-0 bg-gradient-to-br from-red-500/5 via-transparent to-red-600/5 pointer-events-none z-0" />
      <motion.aside
        animate={{ width: collapsed ? 76 : 260 }}
        transition={{ duration: 0.3, ease: "easeInOut" }}
        className="fixed left-4 top-4 bottom-4 h-[calc(100vh-2rem)] bg-sidebar/95 backdrop-blur-md border border-sidebar-border/50 z-50 flex flex-col rounded-[24px] shadow-[0_0_50px_rgba(255,0,0,0.2)] overflow-hidden pt-4"
      >
        <div className="p-4 flex items-center gap-3 border-b border-sidebar-border/30">
          <div className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 relative">
            <div className="absolute inset-0 rounded-xl bg-primary/20 blur-md" />
            <img src={redBotLogo} alt="RedBot" className="w-8 h-8 object-contain relative z-10 brightness-110 contrast-125" />
          </div>
          <AnimatePresence>
            {!collapsed && (
              <motion.div
                initial={{ opacity: 0, width: 0 }}
                animate={{ opacity: 1, width: "auto" }}
                exit={{ opacity: 0, width: 0 }}
                className="overflow-hidden whitespace-nowrap"
              >
                <h2 className="text-sm font-bold tracking-wide">
                  <span className="text-primary">RedBot</span>{" "}
                  <span className="text-foreground">Orbit</span>
                </h2>
                <p className="text-[11px] font-bold text-foreground truncate max-w-[150px] uppercase tracking-tight">
                  {profile?.full_name || user?.email?.split('@')[0] || "User Account"}
                </p>
                <p className="text-[10px] text-muted-foreground font-medium uppercase tracking-widest opacity-70">
                  {roleLabels[role || ""]}
                </p>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        <nav className="flex-1 py-5 px-3 space-y-1.5 overflow-y-auto no-scrollbar relative">
          {navItems.map((item) => {
            const active = isActive(item.path);
            return (
              <motion.button
                key={item.path}
                whileHover={{ x: 4 }}
                whileTap={{ scale: 0.96 }}
                onClick={() => {
                  if (item.path === 'assign-courses') setHasNewCourse(false);
                  navigate(`${basePath}/${item.path}`);
                }}
                className={cn(
                  "w-full flex items-center gap-3 px-3 py-3 rounded-xl text-sm transition-all duration-300 relative group overflow-hidden",
                  active ? "text-primary font-bold" : "text-sidebar-foreground hover:text-sidebar-accent-foreground font-medium"
                )}
              >
                {active && (
                  <motion.div
                    layoutId="sidebar-active-indicator"
                    initial={false}
                    transition={{ type: "spring", stiffness: 350, damping: 30 }}
                    className="absolute inset-0 bg-red-600/30 border border-red-500/50 rounded-xl shadow-[0_0_50px_rgba(255,0,0,0.7)] z-0"
                  />
                )}
                
                <div className="relative z-10">
                  <item.icon className={cn(
                    "w-[22px] h-[22px] flex-shrink-0 transition-colors duration-300",
                    active ? "text-primary drop-shadow-[0_0_8px_rgba(220,38,38,0.5)]" : "text-muted-foreground group-hover:text-primary"
                  )} />
                  {item.path === 'assign-courses' && hasNewCourse && (
                    <span className="absolute -top-1 -right-1 w-2.5 h-2.5 bg-red-500 rounded-full border-2 border-sidebar shadow-[0_0_10px_rgba(239,68,68,0.8)] animate-pulse" />
                  )}
                </div>
                <AnimatePresence>
                  {!collapsed && (
                    <motion.span
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      className="whitespace-nowrap relative z-10"
                    >
                      {item.label}
                    </motion.span>
                  )}
                </AnimatePresence>
              </motion.button>
            );
          })}
        </nav>

        <div className="p-3 border-t border-sidebar-border/30 space-y-1.5 bg-black/10 backdrop-blur-sm relative z-10">
          <button
            onClick={async () => {
                if (token) {
                    try {
                        await fetch("http://localhost:5000/api/auth/logout", {
                            method: "POST",
                            headers: { "Authorization": `Bearer ${token}` }
                        });
                    } catch (e) {}
                }
                signOut();
            }}
            className="w-full flex items-center gap-3 px-3 py-3 rounded-xl text-sm text-destructive/90 hover:bg-destructive/15 transition-all duration-300 font-semibold group"
          >
            <LogOut className="w-5 h-5 flex-shrink-0 group-hover:scale-110 transition-transform" />
            {!collapsed && <span>Logout</span>}
          </button>
          <button
            onClick={() => setCollapsed(!collapsed)}
            className="w-full flex items-center justify-center py-2.5 text-muted-foreground hover:text-foreground hover:bg-white/5 rounded-xl transition-all duration-300"
          >
            {collapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
          </button>
        </div>
      </motion.aside>

      <main
        className={cn(
          "flex-1 transition-all duration-300 h-[calc(100vh-2rem)] flex flex-col bg-background/90 rounded-[24px] border border-sidebar-border/20 shadow-[0_0_100px_rgba(255,0,0,0.5)] overflow-hidden relative z-10",
          collapsed ? "ml-[92px]" : "ml-[276px]"
        )}
      >
        <header className="sticky top-0 z-40 h-20 glass-strong flex items-center justify-between px-6 border-b border-sidebar-border/50 shrink-0">
          <AnimatePresence mode="wait">
            <motion.h1
              key={activeTitle}
              initial={{ opacity: 0, y: -5 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 5 }}
              transition={{ duration: 0.2 }}
              className="text-2xl font-black text-foreground uppercase tracking-tighter drop-shadow-[0_0_15px_rgba(200,16,46,0.5)] mt-1"
            >
              {activeTitle}
            </motion.h1>
          </AnimatePresence>
          <div className="flex items-center gap-4">
            <div className="hidden md:flex flex-col items-end">
              <span className="text-sm font-bold text-foreground leading-none">
                {profile?.full_name || "Guest"}
              </span>
              <span className="text-[10px] font-bold text-primary uppercase tracking-tight">
                {roleLabels[role || ""] || role}
              </span>
            </div>
            <div className="w-10 h-10 rounded-xl bg-primary/10 border border-primary/20 flex items-center justify-center glow-red-sm">
              <span className="text-sm font-bold text-primary">
                {profile?.full_name?.charAt(0) || user?.email?.charAt(0).toUpperCase() || "U"}
              </span>
            </div>
          </div>
        </header>

        <motion.div
          key={location.pathname}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.3 }}
          className="flex-1 min-h-0 p-6 overflow-y-auto custom-scrollbar flex flex-col items-center"
        >
          <div className="w-full max-w-7xl mx-auto flex-1 flex flex-col">
            <Outlet />
          </div>
        </motion.div>
      </main>

      <CollaborationSidebar 
        onlineUserIds={onlineUserIds} 
        onSelectUser={(u) => setActiveChatUser(u)} 
      />

      <AnimatePresence>
        {activeChatUser && (
          <ChatFlyout 
            recipient={activeChatUser} 
            socket={socketRef} 
            onClose={() => setActiveChatUser(null)} 
          />
        )}
      </AnimatePresence>
    </div>
  );
};

export default DashboardLayout;
