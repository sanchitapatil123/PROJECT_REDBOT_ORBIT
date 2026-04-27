import { useState } from "react";
import { motion } from "framer-motion";
import { API_BASE } from "@/config";
import { useAuth } from "@/hooks/useAuth";
import axios from "axios";
import { useQuery } from "@tanstack/react-query";
import {
  ListChecks, Clock, CalendarDays,
  TrendingUp, CheckCircle2, AlertTriangle, 
  Activity, Zap, Globe, ShieldCheck, Target, 
  Terminal, Radio, BarChart3, PieChart as PieChartIcon, 
  Briefcase, UserX
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import { format } from "date-fns";
import { cn } from "@/lib/utils";
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, 
  PieChart, Pie, Cell, AreaChart, Area 
} from 'recharts';

const motivationalQuotes = {
  intern: [
    "PROTOCOL: INITIALIZING EXPERTISE. EVERY MASTER WAS ONCE A RECRUIT.",
    "SYSTEM STATUS: GROWTH POTENTIAL DETECTED. EXPLORE BOLDLY.",
    "CORE DIRECTIVE: CURIOSITY EXPLOITATION. LEARN WITHOUT LIMITS.",
  ],
  junior: [
    "OPERATIONAL CONSISTENCY: CONFIRMED. STEADY PROGRESS BUILDS POWER.",
    "MISSION ADVISORY: FOCUS ON DELTA, NOT PERFECTION.",
    "UNIT STATUS: ACTIVE DEVELOPMENT. BUILD THE FUTURE PIXEL BY PIXEL.",
  ],
  senior: [
    "COMMAND DIRECTIVE: EMPOWER THE SQUAD. LEADERSHIP IS IMPACT.",
    "STRATEGIC OVERVIEW: VISION DETERMINES VICTORY. LEAD WITH PRECISION.",
    "SYSTEM STATUS: PEAK EXPERIENCE DETECTED. INSPIRE THE FORCE.",
  ],
};

const getTacticalGreeting = () => {
  const hour = new Date().getHours();
  if (hour < 12) return "MORNING HANDSHAKE";
  if (hour < 17) return "MID-DAY SYNC";
  return "EVENING RECON";
};

const HomePage = () => {
  const { user, role, profile, token } = useAuth();
  const navigate = useNavigate();
  const name = profile?.full_name || user?.email?.split('@')[0] || "RECRUIT";
  const basePath = `/${role}`;

  const quotePool = motivationalQuotes[(role as keyof typeof motivationalQuotes)] || motivationalQuotes.junior;
  const quote = quotePool[Math.floor(Math.random() * quotePool.length)];

  const { data: homeData, isLoading } = useQuery({
    queryKey: ["home-summary", user?.id],
    queryFn: async () => {
      const res = await axios.get(`${API_BASE}/analytics/home-summary`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      return res.data;
    },
    enabled: !!token,
  });

  const taskStats = homeData?.taskStats || { total: 0, completed: 0, pending: 0, delayed: 0 };
  const attendanceStats = homeData?.attendanceStats || { totalWorkingDays: 0, totalHours: 0, isLateCount: 0 };
  const leavesTaken = homeData?.leavesTaken || 0;

  // Graph Data
  const taskData = [
    { name: 'Completed', value: taskStats.completed, color: '#DC2626' },
    { name: 'Pending', value: taskStats.pending, color: '#404040' },
    { name: 'Delayed', value: taskStats.delayed, color: '#737373' },
  ];

  const attendanceData = [
    { name: 'Mon', hours: 8 },
    { name: 'Tue', hours: 7.5 },
    { name: 'Wed', hours: 9 },
    { name: 'Thu', hours: 8.2 },
    { name: 'Fri', hours: 6.5 },
  ];

  return (
    <div className="space-y-10 pb-20 relative font-outfit">
      {/* Tactical Header */}
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-card rounded-[40px] p-10 border border-border relative overflow-hidden group shadow-2xl"
      >
        <div className="absolute top-0 right-0 w-full h-[1px] bg-gradient-to-r from-transparent via-red-600 to-transparent animate-scan opacity-30" />
        <div className="flex flex-col md:flex-row items-start md:items-center gap-8 relative z-10 w-full">
           <div className="w-20 h-20 rounded-3xl bg-red-600 flex items-center justify-center shadow-xl shadow-red-500/20 border border-white/10 shrink-0">
              <Terminal className="w-10 h-10 text-white" />
           </div>
           <div className="flex-1">
              <div className="flex items-center gap-3 mb-2">
                 <div className="w-2 h-2 rounded-full bg-green-500 shadow-[0_0_8px_rgba(34,197,94,1)] animate-pulse" />
                 <span className="text-[10px] font-black text-red-600 uppercase tracking-[0.5em]">{getTacticalGreeting()}</span>
              </div>
              <h2 className="text-4xl md:text-5xl font-black text-foreground tracking-tighter uppercase mb-4">
                 Welcome, <span className="text-red-600">{name}</span>
              </h2>
              <div className="flex items-center gap-4 bg-muted/50 backdrop-blur-sm border border-white/5 rounded-3xl p-5 px-8 w-full max-w-3xl shadow-inner">
                 <Radio className="w-5 h-5 text-red-600 flex-shrink-0 animate-pulse" />
                 <div>
                    <p className="text-[10px] font-black text-red-600/60 uppercase tracking-widest mb-1">Operational Motivation</p>
                    <p className="text-sm font-bold text-foreground/90 italic">
                       "{quote}"
                    </p>
                 </div>
              </div>
           </div>
        </div>
      </motion.div>

      {/* Main Operational Metrics */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Attendance Graph */}
        <motion.div
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          className="lg:col-span-2 bg-card rounded-[40px] p-8 border border-border shadow-xl relative overflow-hidden"
        >
          <div className="flex justify-between items-center mb-8">
             <h3 className="text-xs font-black text-foreground uppercase tracking-[0.4em] flex items-center gap-3">
               <Activity className="w-5 h-5 text-red-600" /> Attendance Telemetry
             </h3>
             <span className="text-[10px] font-black text-muted-foreground uppercase tracking-widest">Last 5 Cycles</span>
          </div>
          <div className="h-[280px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={attendanceData}>
                <defs>
                  <linearGradient id="colorHours" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#DC2626" stopOpacity={0.3}/>
                    <stop offset="95%" stopColor="#DC2626" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#262626" />
                <XAxis dataKey="name" stroke="#525252" fontSize={10} fontWeight="900" tickLine={false} axisLine={false} />
                <YAxis stroke="#525252" fontSize={10} fontWeight="900" tickLine={false} axisLine={false} />
                <Tooltip 
                  contentStyle={{ backgroundColor: '#000', border: '1px solid #262626', borderRadius: '12px' }}
                  itemStyle={{ color: '#DC2626', fontSize: '10px', fontWeight: '900', textTransform: 'uppercase' }}
                />
                <Area type="monotone" dataKey="hours" stroke="#DC2626" strokeWidth={4} fillOpacity={1} fill="url(#colorHours)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </motion.div>

        {/* Task Graph (Pie) */}
        <motion.div
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          className="bg-card rounded-[40px] p-8 border border-border shadow-xl flex flex-col"
        >
          <h3 className="text-xs font-black text-foreground uppercase tracking-[0.4em] mb-8 flex items-center gap-3">
            <Target className="w-5 h-5 text-red-600" /> Objective Status
          </h3>
          <div className="flex-1 h-[200px]">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={taskData}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={80}
                  paddingAngle={8}
                  dataKey="value"
                >
                  {taskData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip 
                   contentStyle={{ backgroundColor: '#000', border: '1px solid #262626', borderRadius: '12px' }}
                   itemStyle={{ fontSize: '10px', fontWeight: '900', textTransform: 'uppercase' }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="grid grid-cols-1 gap-3 mt-6">
             {taskData.map((item) => (
               <div key={item.name} className="flex items-center justify-between p-3 bg-muted rounded-2xl border border-border">
                  <div className="flex items-center gap-3">
                     <div className="w-2 h-2 rounded-full" style={{ backgroundColor: item.color }} />
                     <span className="text-[10px] font-black text-muted-foreground uppercase tracking-widest">{item.name}</span>
                  </div>
                  <span className="text-xs font-black text-foreground">{item.value}</span>
               </div>
             ))}
          </div>
        </motion.div>
      </div>

      {/* Secondary Operational Data */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
        
        {/* Productivity Graph (Mini) */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-card rounded-[35px] p-6 border border-border shadow-lg group hover:border-red-600/50 transition-all"
        >
          <div className="flex items-center gap-4 mb-4">
             <div className="w-10 h-10 rounded-xl bg-red-600/10 flex items-center justify-center border border-red-600/20">
                <BarChart3 className="w-5 h-5 text-red-600" />
             </div>
             <h4 className="text-[10px] font-black text-muted-foreground uppercase tracking-widest">Productivity</h4>
          </div>
          <div className="flex items-end justify-between gap-2 h-16">
             {[40, 70, 45, 90, 65, 80, 95].map((h, i) => (
               <div key={i} className="flex-1 bg-muted rounded-t-sm group-hover:bg-red-600/20 transition-all" style={{ height: `${h}%` }} />
             ))}
          </div>
          <p className="text-2xl font-black text-foreground tracking-tighter mt-4">98.2%</p>
          <p className="text-[8px] font-black text-red-600 uppercase tracking-widest mt-1">Efficiency Peak</p>
        </motion.div>

        {/* Total Working Days */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="bg-card rounded-[35px] p-6 border border-border shadow-lg"
        >
          <div className="flex items-center gap-4 mb-6">
             <div className="w-10 h-10 rounded-xl bg-blue-600/10 flex items-center justify-center border border-blue-600/20">
                <Briefcase className="w-5 h-5 text-blue-500" />
             </div>
             <h4 className="text-[10px] font-black text-muted-foreground uppercase tracking-widest">Working Days</h4>
          </div>
          <p className="text-4xl font-black text-foreground tracking-tighter">{attendanceStats.totalWorkingDays}</p>
          <div className="flex items-center gap-2 mt-2">
             <div className="w-full bg-muted h-1 rounded-full overflow-hidden">
                <div className="bg-blue-500 h-full w-[70%]" />
             </div>
             <span className="text-[9px] font-black text-muted-foreground">MTD</span>
          </div>
        </motion.div>

        {/* Leaves Taken */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="bg-card rounded-[35px] p-6 border border-border shadow-lg"
        >
          <div className="flex items-center gap-4 mb-6">
             <div className="w-10 h-10 rounded-xl bg-yellow-600/10 flex items-center justify-center border border-yellow-600/20">
                <UserX className="w-5 h-5 text-yellow-500" />
             </div>
             <h4 className="text-[10px] font-black text-muted-foreground uppercase tracking-widest">Leaves Taken</h4>
          </div>
          <p className="text-4xl font-black text-foreground tracking-tighter">{leavesTaken}</p>
          <p className="text-[9px] font-black text-yellow-600 uppercase tracking-widest mt-2">Authorized Absences</p>
        </motion.div>

        {/* Operational Status */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="bg-red-600 rounded-[35px] p-6 shadow-xl shadow-red-500/20 border border-white/10"
        >
          <div className="flex items-center gap-4 mb-6">
             <div className="w-10 h-10 rounded-xl bg-white/10 flex items-center justify-center">
                <ShieldCheck className="w-5 h-5 text-white" />
             </div>
             <h4 className="text-[10px] font-black text-white/60 uppercase tracking-widest">Unit Status</h4>
          </div>
          <p className="text-2xl font-black text-white tracking-tighter uppercase leading-tight">Combat Ready</p>
          <div className="mt-4 flex items-center gap-2">
             <div className="w-2 h-2 rounded-full bg-white animate-pulse" />
             <span className="text-[8px] font-black text-white/80 uppercase tracking-[0.2em]">Live Connection Stable</span>
          </div>
        </motion.div>

      </div>
    </div>
  );
};

export default HomePage;
