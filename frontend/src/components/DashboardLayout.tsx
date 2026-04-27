import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useNavigate, useLocation, Outlet } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";
import {
  Home, LayoutDashboard, ListChecks, BookOpen,
  Newspaper, Bell, Clock, User, LogOut, ChevronLeft,
  ChevronRight, Users, ClipboardList, CalendarDays,
  MessageSquare, UserCheck, Settings, Activity,
  FolderKanban, MessageCircle, Boxes, Search, PlaySquare,
  GraduationCap, Info, Trophy, Zap, CheckCircle2, Receipt, Shield, Ticket, ShieldAlert
} from "lucide-react";
import { cn } from "@/lib/utils";
import { API_BASE, SOCKET_URL } from "@/config";
import redBotLogo from "@/assets/redbot-logo.webp";
import io from "socket.io-client";
import { toast } from "sonner";
import CollaborationSidebar from "./CollaborationSidebar";
import ChatFlyout from "./ChatFlyout";
import { soundEngine } from "@/utils/soundEngine";

const employeeNav = [
  { label: "Home", icon: Home, path: "home" },
  { label: "Dashboard", icon: LayoutDashboard, path: "dashboard" },
  { label: "Project", icon: FolderKanban, path: "projects" },
  { label: "TaskTrack", icon: ListChecks, path: "tasks" },
  { label: "Course", icon: BookOpen, path: "assign-courses" },
  { label: "ChatBot", icon: MessageSquare, path: "chatbot" },
  { label: "Chats", icon: MessageCircle, path: "chat" },
  { label: "TEAMS", icon: Users, path: "teams" },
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
  { label: "Course", icon: BookOpen, path: "assign-courses" },
  { label: "ChatBot", icon: MessageSquare, path: "chatbot" },
  { label: "Chats", icon: MessageCircle, path: "chat" },
  { label: "TEAMS", icon: Users, path: "teams" },
  { label: "Calendar", icon: CalendarDays, path: "calendar" },
  { label: "Reminder", icon: Clock, path: "reminders" },
  { label: "Attendance", icon: UserCheck, path: "attendance" },
  { label: "News", icon: Newspaper, path: "news" },
  { label: "Approvals", icon: CheckCircle2, path: "approvals" },
  { label: "Profile", icon: User, path: "profile" },
  { label: "Settings", icon: Settings, path: "settings" },
];

const adminNav = [
  { label: "Home", icon: Home, path: "home" },
  { label: "Dashboard", icon: Activity, path: "dashboard" },
  { label: "Project", icon: FolderKanban, path: "projects" },
  { label: "Assign Task", icon: ClipboardList, path: "assign-tasks" },
  { label: "Course", icon: BookOpen, path: "assign-courses" },
  { label: "ChatBot", icon: MessageSquare, path: "chatbot" },
  { label: "Chats", icon: MessageCircle, path: "chat" },
  { label: "TEAMS", icon: Users, path: "teams" },
  { label: "Calendar", icon: CalendarDays, path: "calendar" },
  { label: "Reminder", icon: Clock, path: "reminders" },
  { label: "Attendance", icon: UserCheck, path: "attendance" },
  { label: "HR Portal", icon: ShieldAlert, path: "portal" },
  { label: "News", icon: Newspaper, path: "news" },
  { label: "Approvals", icon: CheckCircle2, path: "approvals" },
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

const PAGE_SUBTITLES: Record<string, string> = {
  "home": "Real-time overview of your operational flow",
  "dashboard": "Comprehensive system performance & growth metrics",
  "projects": "Strategic roadmap & unit deployment management",
  "tasks": "Tactical task distribution & progress tracking",
  "assign-courses": "Learning center & skill mastery protocols",
  "chatbot": "AI-powered strategic consulting unit",
  "portal": "Central human resources & personnel command",
  "chat": "Private one-to-one secure exchange",
  "calendar": "Event timeline & scheduling synchronization",
  "reminders": "Critical objective & milestone alerts",
  "attendance": "Daily presence & productivity log audit",
  "news": "Official communications & global announcements",
  "profile": "Operational identity & security credentials",
  "settings": "System core configuration & UI protocols",
  "employees": "Personnel directory & role allocation",
  "assign-tasks": "Mission distribution & unit assignment",
  "notifications": "Real-time system & alert feed",
  "approvals": "Central authorization & operational request queue",
  "teams": "Group synergy & squad collaboration",
};

const PAGE_TITLES: Record<string, string> = {
  "home": "Control Center",
  "dashboard": "Intelligence Hub",
  "projects": "Strategic Roadmaps",
  "tasks": "Tactical Units",
  "assign-courses": "Skill Mastery",
  "chatbot": "AI Consultant",
  "chat": "Secure Chats",
  "calendar": "Timeline Sync",
  "reminders": "Critical Alerts",
  "attendance": "Presence Audit",
  "news": "Global Feed",
  "profile": "Operational ID",
  "settings": "System Protocols",
  "upskill": "Skill Mastery",
  "about-hub": "System Intel",
  "events": "Operational Events",
  "movement": "Strategic Flow",
  "teams": "Squad Synergy",
};

const MOTIVATIONAL_QUOTES = [
  "Tactical excellence is the result of relentless discipline.",
  "Your operational impact determines the fleet's trajectory.",
  "Precision is the cornerstone of orbital dominance.",
  "Unleash your cognitive potential for mission success.",
  "Synchronize your efforts; amplify the collective intelligence.",
  "Innovation is the ultimate tactical advantage.",
  "Persistence overrides all system resistance.",
];

const DashboardLayout = () => {
  const [quote, setQuote] = useState("");

  useEffect(() => {
    setQuote(MOTIVATIONAL_QUOTES[Math.floor(Math.random() * MOTIVATIONAL_QUOTES.length)]);
  }, []);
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
    
    const handleOpenChat = (e: any) => {
      if (e.detail) setActiveChatUser(e.detail);
    };
    window.addEventListener('open-chat', handleOpenChat);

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
      if (!activeChatUser && !location.pathname.includes("/chat") && !location.pathname.includes("/teams")) {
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
        const res = await fetch(`${API_BASE}/health`);
        if (res.ok) setIsDbConnected(true);
      } catch (e) { setIsDbConnected(false); }
    };
    checkHealth();
    const healthInterval = setInterval(checkHealth, 30000);

    return () => {
      socket.disconnect();
      clearInterval(healthInterval);
      window.removeEventListener('open-chat', handleOpenChat);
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
   const activeSubtitle = PAGE_SUBTITLES[location.pathname.split('/').pop() || "home"] || "System Intelligence Hub";

  return (
    <div className="h-screen w-full bg-background flex p-0 gap-0 overflow-hidden relative selection:bg-red-500/20 font-outfit">

      {/* Advanced Floating Glass Sidebar */}
      <motion.aside
        initial={{ x: -100, opacity: 0 }}
        animate={{ 
          x: 0, 
          opacity: 1,
          width: collapsed ? 80 : 260
        }}
        transition={{ duration: 0.3, type: "spring", stiffness: 120, damping: 20 }}
        className="bg-card border-r border-border h-screen rounded-none flex flex-col items-center py-8 z-[100] group overflow-hidden shrink-0"
      >
        {/* Toggle Arrow */}
        <button
          onClick={() => setCollapsed(!collapsed)}
          className="absolute right-0 top-1/2 -translate-y-1/2 translate-x-1/2 w-8 h-8 rounded-full bg-red-600 flex items-center justify-center text-white shadow-lg z-50 hover:scale-110 active:scale-95 transition-all"
        >
          {collapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
        </button>

        {/* Top Section: Logo & Brand */}
        <div className="flex flex-col items-center gap-6 mb-12 relative z-10 w-full px-4">
          <div className={cn(
            "flex items-center gap-4 w-full px-3 py-3 rounded-2xl bg-muted/50 border border-border transition-all",
            collapsed ? "justify-center" : "justify-start"
          )}>
            <div 
              className={cn(
                "rounded-2xl bg-background flex items-center justify-center border border-border shadow-2xl relative group/logo cursor-pointer shrink-0 transition-all",
                collapsed ? "w-14 h-14" : "w-20 h-20"
              )} 
              onClick={() => navigate(`${basePath}/home`)}
            >
              <div className="absolute inset-0 bg-red-600/10 blur-xl opacity-0 group-hover/logo:opacity-100 transition-opacity" />
              <img src={redBotLogo} alt="RedBot" className="w-14 h-14 object-contain relative z-10" />
            </div>
            {!collapsed && (
              <motion.div
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
              >
                <div className="flex flex-col items-start leading-none">
                  <h2 className="text-xl font-black tracking-tighter uppercase whitespace-nowrap">
                    <span className="text-red-600">RED</span>
                    <span className="text-foreground">BOT</span>
                  </h2>
                  <span className="text-[10px] font-black text-white/40 tracking-[0.4em] uppercase mt-0.5">
                    ORBIT
                  </span>
                </div>
              </motion.div>
            )}
          </div>
        </div>

        {/* Center Section: Navigation Icons */}
        <nav className="flex-1 flex flex-col gap-1.5 w-full px-4 relative z-10 overflow-y-auto no-scrollbar">
          {[
            { id: 'home', icon: Home, path: 'home', label: 'Home' },
            { id: 'search', icon: LayoutDashboard, path: 'dashboard', label: 'Dashboard' },
            { id: 'media', icon: Newspaper, path: 'news', label: 'News' },
            { id: 'settings', icon: Settings, path: 'settings', label: 'Settings' }
          ].map((item) => {
            const active = isActive(item.path);
            return (
              <motion.button
                key={item.id}
                whileHover={{ scale: 1.02, x: 4 }}
                whileTap={{ scale: 0.98 }}
                onClick={() => navigate(`${basePath}/${item.path}`)}
                className={cn(
                  "relative p-2.5 w-full rounded-2xl flex items-center gap-4 transition-all duration-300",
                  active ? "bg-red-600/10 border border-red-500/10 shadow-sm" : "hover:bg-muted"
                )}
              >
                <item.icon className={cn(
                  "w-5 h-5 shrink-0 transition-all duration-300",
                  active ? "text-red-600" : "text-muted-foreground"
                )} />

                <AnimatePresence>
                  {!collapsed && (
                    <motion.span
                      initial={{ opacity: 0, x: -10 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: -10 }}
                      className={cn(
                        "whitespace-nowrap font-black uppercase tracking-widest text-[11px] transition-colors duration-300",
                        active ? "text-foreground" : "text-muted-foreground"
                      )}
                    >
                      {item.label}
                    </motion.span>
                  )}
                </AnimatePresence>

                {collapsed && (
                  <div className="absolute left-16 bg-card text-foreground text-[10px] font-black px-3 py-1.5 rounded-lg opacity-0 -translate-x-2 group-hover:opacity-100 group-hover:translate-x-0 transition-all pointer-events-none uppercase tracking-widest whitespace-nowrap border border-border z-[200]">
                    {item.label}
                  </div>
                )}
              </motion.button>
            );
          })}

          <div className="w-8 h-px bg-border my-1" />

          <div className="flex flex-col gap-1.5 w-full">
             {navItems.filter(n => !['home', 'dashboard', 'news', 'settings'].includes(n.path)).map((item) => {
               const active = isActive(item.path);
                return (
                  <button 
                   key={item.path} 
                    onClick={() => {
                      if (item.isExternal) {
                        window.location.href = `/${item.path}`;
                      } else {
                        navigate(`${basePath}/${item.path}`);
                      }
                    }}
                    className={cn(
                      "p-2.5 rounded-2xl flex items-center gap-4 transition-all w-full",
                      active ? "bg-red-600/10 border border-red-500/10" : "hover:bg-muted"
                    )}
                  >
                    <item.icon className={cn(
                      "w-5 h-5 shrink-0 transition-colors",
                      active ? "text-red-600" : "text-muted-foreground"
                    )} />
                   {!collapsed && (
                     <span className={cn(
                        "text-[11px] font-black uppercase tracking-widest transition-colors",
                        active ? "text-foreground" : "text-muted-foreground"
                      )}>
                       {item.label}
                     </span>
                   )}
                   {collapsed && (
                    <div className="absolute left-14 bg-card text-foreground text-[10px] font-black px-2 py-1 rounded-md opacity-0 -translate-x-2 group-hover:opacity-100 group-hover:translate-x-0 transition-all pointer-events-none uppercase tracking-widest whitespace-nowrap z-[200] border border-border">
                      {item.label}
                    </div>
                  )}
                 </button>
               )
             })}
          </div>
        </nav>

        {/* Bottom Section: Profile Avatar */}
        <div className="mt-auto relative z-10 p-4 w-full flex flex-col items-center gap-6 border-t border-border">
           <button 
             onClick={signOut}
             className="w-full flex items-center justify-center gap-3 p-3 rounded-2xl hover:bg-muted text-muted-foreground hover:text-red-600 transition-colors group/logout"
           >
             <LogOut className="w-5 h-5 group-hover:scale-110 transition-transform" />
             {!collapsed && <span className="text-[10px] font-black uppercase tracking-widest">Sign Out</span>}
           </button>

           <div className="flex items-center gap-3 w-full justify-center">
              <div 
                className="relative group/profile cursor-pointer shrink-0" 
                onClick={() => navigate(`${basePath}/profile`)}
              >
                <div className="absolute inset-[-4px] rounded-full border border-border group-hover:border-red-600/50 transition-colors" />
                <div className="w-12 h-12 rounded-full border-2 border-border overflow-hidden shadow-2xl relative bg-muted">
                  {profile?.avatar_url ? (
                    <img src={profile.avatar_url.startsWith('http') ? profile.avatar_url : `${API_BASE}${profile.avatar_url}`} className="w-full h-full object-cover" />
                  ) : (
                    <div className="w-full h-full bg-red-600 flex items-center justify-center text-white font-black text-sm">
                      {profile?.full_name?.charAt(0) || "U"}
                    </div>
                  )}
                </div>
              </div>
              {!collapsed && (
                <div className="flex flex-col min-w-0">
                  <span className="text-[10px] font-black text-foreground uppercase truncate max-w-[140px]">
                    {profile?.full_name || user?.email?.split('@')[0] || "User"}
                  </span>
                  {!collapsed && (
                    <p className="text-[7px] font-bold text-red-600 uppercase tracking-wider leading-tight mt-0.5 max-w-[140px]">
                      "{quote}"
                    </p>
                  )}
                  <p className="text-[9px] font-black uppercase tracking-[0.2em] text-muted-foreground line-clamp-1 opacity-80 mt-1">
                    {roleLabels[role || ""] || "Member"}
                  </p>
                </div>
              )}
           </div>
        </div>
      </motion.aside>

      <main
        className={cn(
          "flex-1 h-screen flex flex-col bg-background rounded-none border-l border-border w-full shrink-0 relative z-10"
        )}
      >
        <header className="sticky top-0 z-40 h-24 bg-card/80 backdrop-blur-3xl flex items-center justify-between px-8 border-b border-border w-full shrink-0">
          <AnimatePresence mode="wait">
            <motion.div
              key={activeTitle}
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 20 }}
              className="flex flex-col"
            >
              <h1 className="text-3xl font-black text-foreground uppercase tracking-tighter leading-none mb-1">
                {activeTitle}
              </h1>
              <p className="text-[10px] font-black text-red-600 uppercase tracking-[0.4em] opacity-80">
                {activeSubtitle}
              </p>
            </motion.div>
            <div className="flex items-center gap-4">
              <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                className="relative h-12 w-12 rounded-2xl bg-muted flex items-center justify-center border border-border group hover:bg-red-600/10 transition-all duration-300"
                onClick={() => navigate(`${basePath}/notifications`)}
              >
                <Bell className="w-5 h-5 text-muted-foreground group-hover:text-red-600" />
                <span className="absolute top-3 right-3 w-2 h-2 bg-red-600 rounded-full border-2 border-card animate-pulse" />
              </motion.button>

              <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                className="relative h-12 w-12 rounded-2xl bg-muted flex items-center justify-center border border-border group hover:bg-red-600/10 transition-all duration-300"
                onClick={() => navigate(`${basePath}/chat`)}
              >
                <MessageCircle className="w-5 h-5 text-muted-foreground group-hover:text-red-600" />
              </motion.button>

              <div className="flex items-center gap-4 relative">
                <div className="relative group">
                  <div className="w-12 h-12 rounded-2xl bg-muted border-2 border-border flex items-center justify-center overflow-hidden transition-all group-hover:border-red-600/50 shadow-lg cursor-pointer" onClick={() => navigate(`${basePath}/profile`)}>
                    {profile?.avatar_url ? (
                      <img src={profile.avatar_url.startsWith('http') ? profile.avatar_url : `${API_BASE}${profile.avatar_url}`} className="w-full h-full object-cover" />
                    ) : (
                      <User className="w-6 h-6 text-muted-foreground" />
                    )}
                  </div>
                  <div className="absolute -bottom-1 -right-1 w-4 h-4 bg-green-500 border-2 border-background rounded-full shadow-lg" />
                </div>
                <div className="hidden lg:block text-left">
                  <p className="text-[10px] font-black text-red-600 uppercase tracking-[0.3em] leading-none mb-1 opacity-60">
                    Welcome back,
                  </p>
                  <p className="text-sm font-black text-foreground uppercase tracking-tighter leading-none mb-1">
                    {profile?.full_name || user?.email?.split('@')[0]}
                  </p>
                  <div className="flex flex-col">
                    <div className="flex items-center gap-1.5">
                      <Shield className="w-2.5 h-2.5 text-red-600" />
                      <p className="text-[8px] font-black text-muted-foreground uppercase tracking-[0.2em]">
                        {roleLabels[role || ""] || "Operator"}
                      </p>
                    </div>
                    <p className="text-[7px] font-bold text-red-600/80 uppercase tracking-widest mt-1 italic leading-tight max-w-[180px]">
                      "{quote}"
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </AnimatePresence>
        </header>

        <motion.div
          key={location.pathname}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.3 }}
          className={cn(
            "flex-1 min-h-0 flex flex-col",
            location.pathname.includes("/chat") || location.pathname.includes("/teams") ? "overflow-hidden items-stretch" : "overflow-y-auto custom-scrollbar items-center"
          )}
        >
          <div className={cn(
            "w-full flex-1 flex flex-col min-h-0 h-full",
            location.pathname.includes("/projects") || location.pathname.includes("/chat") || location.pathname.includes("/teams") ? "" : "max-w-7xl mx-auto p-6"
          )}>
            <Outlet />
          </div>
        </motion.div>
      </main>

      {!location.pathname.includes("/chat") && !location.pathname.includes("/teams") && (
        <CollaborationSidebar 
          onlineUserIds={onlineUserIds} 
          onSelectUser={(u) => setActiveChatUser(u)} 
        />
      )}

      <AnimatePresence>
        {activeChatUser && !location.pathname.includes("/chat") && !location.pathname.includes("/teams") && (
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
