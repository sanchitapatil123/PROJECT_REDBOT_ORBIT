import { motion } from "framer-motion";
import { useNavigate } from "react-router-dom";
import { 
  UserCheck, Newspaper, MessageSquare, Settings, 
  Users, Shield, Bell, CalendarDays, TrendingUp,
  LayoutDashboard, Heart
} from "lucide-react";
import { useAuth } from "@/hooks/useAuth";

const HRPortalPage = () => {
  const navigate = useNavigate();
  const { role } = useAuth();
  const basePath = `/${role}`;

  const hubs = [
    { 
      id: 'attendance', 
      title: 'Attendance & Leaves', 
      desc: 'Approve requests, track presence, and manage schedules.', 
      icon: UserCheck, 
      color: 'bg-red-500',
      path: 'attendance'
    },
    { 
      id: 'news', 
      title: 'Corporate News', 
      desc: 'Publish internal bulletins and view industry trends.', 
      icon: Newspaper, 
      color: 'bg-blue-600',
      path: 'news'
    },
    { 
      id: 'chatbot', 
      title: 'AI HR Assistant', 
      desc: 'Context-aware AI help for employee queries.', 
      icon: MessageSquare, 
      color: 'bg-purple-600',
      path: 'chatbot'
    },
    { 
      id: 'employees', 
      title: 'Employee Registry', 
      desc: 'Manage profiles, roles, and department assignments.', 
      icon: Users, 
      color: 'bg-emerald-600',
      path: 'employees'
    },
    { 
      id: 'settings', 
      title: 'System Settings', 
      desc: 'Configure global rules and role permissions.', 
      icon: Settings, 
      color: 'bg-gray-800',
      path: 'settings'
    },
    { 
      id: 'notifications', 
      title: 'System Alerts', 
      desc: 'Monitor all activities and critical notifications.', 
      icon: Bell, 
      color: 'bg-orange-500',
      path: 'notifications'
    }
  ];

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-700">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="text-4xl font-black text-gray-900 tracking-tighter uppercase mb-2">
            HR <span className="text-red-600">Command Center</span>
          </h1>
          <p className="text-gray-500 font-medium max-w-lg">
            Welcome to the RedBot Orbit unified HR portal. Efficiently manage your workforce, news, and AI assistance from one central hub.
          </p>
        </div>
        <div className="flex items-center gap-3 bg-red-50 px-4 py-2 rounded-2xl border border-red-100">
          <Activity className="w-5 h-5 text-red-600" />
          <span className="text-xs font-black text-red-700 uppercase tracking-widest">Active Status: Production Ready</span>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {hubs.map((hub, idx) => (
          <motion.div
            key={hub.id}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: idx * 0.1 }}
            whileHover={{ y: -8, scale: 1.02 }}
            onClick={() => navigate(`${basePath}/${hub.path}`)}
            className="group cursor-pointer bg-white border-gray-200 border p-8 rounded-[2rem] border border-sidebar-border shadow-sm hover:shadow-2xl hover:border-red-200 transition-all duration-500 relative overflow-hidden"
          >
            <div className={`absolute top-0 right-0 w-32 h-32 ${hub.color} opacity-[0.03] rounded-bl-full translate-x-8 -translate-y-8 group-hover:scale-150 transition-transform duration-700`} />
            
            <div className={`w-16 h-16 rounded-2xl ${hub.color} flex items-center justify-center text-white mb-6 shadow-lg group-hover:rotate-6 transition-transform`}>
              <hub.icon className="w-8 h-8" />
            </div>

            <h3 className="text-xl font-bold text-gray-900 mb-2 group-hover:text-red-600 transition-colors uppercase tracking-tight">
              {hub.title}
            </h3>
            <p className="text-sm text-gray-500 font-medium leading-relaxed">
              {hub.desc}
            </p>

            <div className="mt-8 flex items-center gap-2 text-[10px] font-black uppercase text-red-600 tracking-widest opacity-0 group-hover:opacity-100 transition-opacity translate-x-4 group-hover:translate-x-0">
              Access Module <TrendingUp className="w-4 h-4" />
            </div>
          </motion.div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        <div className="lg:col-span-3 bg-white border-gray-200 border p-8 rounded-[2rem] border border-sidebar-border flex flex-col md:flex-row items-center gap-8 bg-gradient-to-br from-white to-red-50/30">
          <div className="w-24 h-24 rounded-full bg-red-100 flex items-center justify-center shrink-0">
            <Heart className="w-12 h-12 text-red-600 animate-pulse" />
          </div>
          <div>
            <h3 className="text-2xl font-black text-gray-900 uppercase tracking-tighter mb-2">Employee Wellbeing</h3>
            <p className="text-sm text-gray-500 font-medium leading-relaxed max-w-2xl">
              Orbit's AI assistant is now monitoring employee sentiment through chatbot interactions. Review the "AI HR Assistant" module for summarized mood reports and common workplace concerns.
            </p>
          </div>
          <button className="bg-gray-900 text-white px-8 py-4 rounded-2xl font-black uppercase text-xs tracking-widest hover:bg-black transition shadow-xl shrink-0">
            View Analytics
          </button>
        </div>
        <div className="bg-white border-gray-200 border p-8 rounded-[2rem] border border-sidebar-border flex flex-col justify-center items-center text-center bg-red-600 text-white shadow-red-200 shadow-xl">
          <Shield className="w-12 h-12 mb-4" />
          <h4 className="font-bold text-lg leading-tight mb-2">Security & Compliance</h4>
          <p className="text-xs text-white/80 font-medium">All interactions are encrypted and GDPR compliant.</p>
        </div>
      </div>
    </div>
  );
};

// Add missing icon
const Activity = (props: any) => (
  <svg
    {...props}
    xmlns="http://www.w3.org/2000/svg"
    width="24"
    height="24"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <path d="M22 12h-4l-3 9L9 3l-3 9H2" />
  </svg>
);

export default HRPortalPage;
