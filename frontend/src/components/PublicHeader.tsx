import { motion } from "framer-motion";
import { useNavigate, useLocation } from "react-router-dom";
import { Info, Users, Calendar, GraduationCap, LogIn, Home } from "lucide-react";
import redBotLogo from "@/assets/redbot-logo.webp";
import { cn } from "@/lib/utils";

const PublicHeader = ({ hideNav = false }: { hideNav?: boolean }) => {
  const navigate = useNavigate();
  const location = useLocation();

  const navItems = [
    { label: "Home", path: "/", icon: Home },
    { label: "Upskill", path: "/upskill-hub", icon: GraduationCap },
    { label: "About", path: "/about-hub", icon: Info },
    { label: "Events", path: "/events-hub", icon: Calendar },
    { label: "Movements", path: "/movements-hub", icon: Users },
  ];

  return (
    <motion.header 
      initial={{ y: -100 }}
      animate={{ y: 0 }}
      className="fixed top-6 left-1/2 -translate-x-1/2 z-[100] h-12 bg-black/40 backdrop-blur-2xl border border-white/10 px-4 rounded-2xl flex items-center gap-2"
    >
      {!hideNav && (
        <nav className="flex items-center gap-1">
          {navItems.map((item) => (
            <button
              key={item.path}
              onClick={() => navigate(item.path)}
              className={cn(
                "px-3 py-1.5 rounded-xl flex items-center gap-2 transition-all group",
                location.pathname === item.path 
                  ? "bg-red-600 text-white shadow-lg shadow-red-600/20" 
                  : "text-white/60 hover:text-white hover:bg-white/5"
              )}
            >
              <item.icon className={cn("w-3.5 h-3.5 transition-transform", location.pathname === item.path ? "scale-110" : "group-hover:scale-110")} />
              <span className="text-[9px] font-black uppercase tracking-widest hidden sm:block">{item.label}</span>
            </button>
          ))}
          
          <div className="w-[1px] h-4 bg-white/10 mx-1" />
          
          <button
            onClick={() => navigate("/onboarding")}
            className="h-8 px-4 bg-white text-black rounded-xl font-black text-[9px] uppercase tracking-widest hover:bg-red-600 hover:text-white transition-all shadow-xl active:scale-95 flex items-center gap-2"
          >
            <LogIn className="w-3.5 h-3.5" />
            Login
          </button>
        </nav>
      )}
    </motion.header>
  );
};

export default PublicHeader;
