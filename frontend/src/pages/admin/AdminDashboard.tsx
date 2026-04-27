import { motion } from "framer-motion";
import { useAuth } from "@/hooks/useAuth";
import axios from "axios";
import { useQuery } from "@tanstack/react-query";
import {
  CheckCircle2, Clock, 
  TrendingUp, Activity, BarChart3,
  CalendarRange, UserMinus, Zap,
  Briefcase, ArrowUpRight, ArrowDownRight
} from "lucide-react";
import { 
  PieChart, Pie, Cell, ResponsiveContainer, 
  XAxis, YAxis, Tooltip, AreaChart, Area,
  BarChart, Bar, CartesianGrid
} from "recharts";
import { cn } from "@/lib/utils";

const COLORS = ["#ef4444", "#ffffff", "#404040"];
const BACKEND_URL = "http://localhost:5000";

const AdminDashboard = () => {
  const { user, token } = useAuth();
  const authHeader = { headers: { Authorization: `Bearer ${token}` } };

  // Queries
  const { data: tasks } = useQuery({
    queryKey: ["admin-dash-tasks"],
    queryFn: async () => {
      const res = await axios.get(`${BACKEND_URL}/api/tasks?admin=true`, authHeader);
      return res.data || [];
    },
    enabled: !!token,
  });

  const { data: stats } = useQuery({
    queryKey: ["admin-dash-stats"],
    queryFn: async () => {
      const res = await axios.get(`${BACKEND_URL}/api/analytics/stats`, authHeader);
      return res.data;
    },
    enabled: !!token,
  });

  const { data: activityLogs } = useQuery({
    queryKey: ["admin-dash-activity"],
    queryFn: async () => {
      const res = await axios.get(`${BACKEND_URL}/api/analytics/activity`, authHeader);
      return res.data || [];
    },
    enabled: !!token,
  });

  // Data Processing
  const totalTasks = tasks?.length || 0;
  const completedTasks = tasks?.filter((t: any) => t.status === "completed").length || 0;
  const taskCompletionRate = totalTasks ? Math.round((completedTasks / totalTasks) * 100) : 0;

  // For Admin, "Working Days" can be average attendance or total across fleet
  // But strictly following "Total Working Days" metric from user
  const workingDays = 20; // Placeholder for admin view or specific user
  const totalMonthDays = 22;
  const leavesTaken = 45; // Total across fleet or specific user
  const leaveBalance = 120;

  const productivityScore = Math.min(100, Math.round((taskCompletionRate + 85) / 2));

  const pieData = [
    { name: "Completed", value: completedTasks },
    { name: "In Progress", value: tasks?.filter((t: any) => t.status === "in_progress").length || 0 },
    { name: "Pending", value: tasks?.filter((t: any) => t.status === "pending").length || 0 },
  ].filter(d => d.value > 0);

  const efficiencyData = [
    { time: "09:00", value: 70 },
    { time: "11:00", value: 90 },
    { time: "13:00", value: 75 },
    { time: "15:00", value: 98 },
    { time: "17:00", value: 92 },
    { time: "19:00", value: 85 },
  ];

  const attendanceTrend = [
    { name: "Mon", status: 0.9 },
    { name: "Tue", status: 0.95 },
    { name: "Wed", status: 0.8 },
    { name: "Thu", status: 0.92 },
    { name: "Fri", status: 0.85 },
    { name: "Sat", status: 0.1 },
    { name: "Sun", status: 0.05 },
  ];

  const metrics = [
    {
      label: "Total Fleet Attendance",
      value: "92%",
      subValue: "Avg attendance rate",
      icon: CalendarRange,
      color: "text-red-500",
      trend: "+2%",
      isPositive: true
    },
    {
      label: "Global Leaves",
      value: leavesTaken,
      subValue: "Requests pending: 5",
      icon: UserMinus,
      color: "text-white",
      trend: "Peak Season",
      isPositive: false
    },
    {
      label: "Global Task Rate",
      value: `${taskCompletionRate}%`,
      subValue: `${completedTasks} of ${totalTasks} units`,
      icon: CheckCircle2,
      color: "text-red-500",
      trend: "+8%",
      isPositive: true
    },
    {
      label: "Fleet Productivity",
      value: `${productivityScore}%`,
      subValue: "Neural sync optimal",
      icon: Zap,
      color: "text-white",
      trend: "Stable",
      isPositive: true
    }
  ];

  return (
    <div className="space-y-10 pb-20 p-6 max-w-[1600px] mx-auto">
      {/* Dynamic Header */}
      <div className="flex flex-col gap-2">
        <h1 className="text-4xl font-black text-white tracking-tighter uppercase">
          Command <span className="text-red-600">Center</span>
        </h1>
        <p className="text-[10px] font-bold text-neutral-500 uppercase tracking-[0.4em]">
          Global Fleet Intelligence & Resource Management
        </p>
      </div>

      {/* Metrics Row */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {metrics.map((m, i) => (
          <motion.div
            key={m.label}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.1 }}
            className="group relative bg-neutral-900/40 border border-white/5 rounded-[32px] p-8 hover:bg-neutral-800/40 transition-all duration-500 overflow-hidden"
          >
            <div className="absolute top-0 right-0 p-6 opacity-5 group-hover:opacity-10 transition-opacity">
              <m.icon className="w-24 h-24" />
            </div>
            
            <div className="flex items-center justify-between mb-6">
              <div className={cn("p-3 rounded-2xl bg-white/5 border border-white/10 shadow-xl", m.color)}>
                <m.icon className="w-6 h-6" />
              </div>
              <div className={cn("flex items-center gap-1 text-[10px] font-black uppercase tracking-wider", m.isPositive ? "text-green-500" : "text-neutral-500")}>
                {m.isPositive ? <ArrowUpRight className="w-3 h-3" /> : <ArrowDownRight className="w-3 h-3" />}
                {m.trend}
              </div>
            </div>

            <div className="space-y-1">
              <h3 className="text-[10px] font-black text-neutral-500 uppercase tracking-widest">{m.label}</h3>
              <div className="flex items-baseline gap-2">
                <span className="text-4xl font-black text-white tracking-tighter">{m.value}</span>
                <span className="text-[10px] font-bold text-neutral-600 uppercase tracking-tighter">{m.subValue}</span>
              </div>
            </div>
            
            <div className="mt-6 h-1 w-full bg-neutral-800 rounded-full overflow-hidden">
              <motion.div 
                initial={{ width: 0 }}
                animate={{ width: "75%" }}
                transition={{ duration: 1.5, delay: 0.5 }}
                className={cn("h-full rounded-full", m.color.replace('text-', 'bg-'))}
              />
            </div>
          </motion.div>
        ))}
      </div>

      {/* Main Analytics Section */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Attendance Graph */}
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="lg:col-span-2 bg-neutral-900/40 border border-white/5 rounded-[40px] p-10 relative overflow-hidden group shadow-2xl"
        >
          <div className="flex justify-between items-start mb-12">
            <div>
              <h3 className="text-xs font-black text-white uppercase tracking-[0.4em] mb-2 flex items-center gap-3">
                <CalendarRange className="w-5 h-5 text-red-600" /> Fleet Attendance Flow
              </h3>
              <p className="text-[9px] font-bold text-neutral-500 uppercase tracking-widest">Temporal engagement status</p>
            </div>
            <div className="flex items-center gap-4 bg-black/40 p-2 px-4 rounded-full border border-white/5">
              <div className="flex items-center gap-2">
                <div className="w-2 h-2 rounded-full bg-red-600" />
                <span className="text-[8px] font-black text-white uppercase tracking-widest">Active</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-2 h-2 rounded-full bg-neutral-700" />
                <span className="text-[8px] font-black text-neutral-500 uppercase tracking-widest">Off-Cycle</span>
              </div>
            </div>
          </div>

          <div className="h-[300px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={attendanceTrend}>
                <CartesianGrid strokeDasharray="3 3" stroke="#ffffff05" vertical={false} />
                <XAxis 
                  dataKey="name" 
                  axisLine={false} 
                  tickLine={false} 
                  tick={{ fill: '#404040', fontSize: 10, fontWeight: 900 }}
                  dy={10}
                />
                <YAxis hide />
                <Tooltip 
                  cursor={{ fill: 'rgba(255,255,255,0.02)' }}
                  contentStyle={{ background: '#0a0a0a', border: '1px solid #ffffff10', borderRadius: '20px', padding: '15px' }}
                />
                <Bar 
                  dataKey="status" 
                  radius={[10, 10, 10, 10]} 
                  barSize={40}
                >
                  {attendanceTrend.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.status > 0.5 ? '#ef4444' : '#171717'} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </motion.div>

        {/* Task Ecosystem */}
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.2 }}
          className="bg-neutral-900/40 border border-white/5 rounded-[40px] p-10 flex flex-col items-center justify-between shadow-2xl relative overflow-hidden"
        >
          <div className="w-full text-left mb-8">
            <h3 className="text-xs font-black text-white uppercase tracking-[0.4em] mb-2 flex items-center gap-3">
              <BarChart3 className="w-5 h-5 text-red-600" /> Global Task Ecosystem
            </h3>
            <p className="text-[9px] font-bold text-neutral-500 uppercase tracking-widest">Distribution across fleet</p>
          </div>

          <div className="relative w-full aspect-square max-w-[240px]">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={pieData}
                  cx="50%"
                  cy="50%"
                  innerRadius={70}
                  outerRadius={95}
                  paddingAngle={8}
                  dataKey="value"
                  strokeWidth={0}
                >
                  {pieData.map((_, i) => (
                    <Cell key={i} fill={COLORS[i % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
            <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
              <span className="text-5xl font-black text-white tracking-tighter">{totalTasks}</span>
              <span className="text-[8px] font-black text-neutral-500 uppercase tracking-widest">Total Units</span>
            </div>
          </div>

          <div className="w-full grid grid-cols-2 gap-4 mt-8">
            {pieData.map((d, i) => (
              <div key={d.name} className="flex items-center gap-3 p-3 rounded-2xl bg-black/20 border border-white/5">
                <div className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: COLORS[i] }} />
                <div className="flex flex-col">
                  <span className="text-[8px] font-black text-neutral-500 uppercase tracking-widest">{d.name}</span>
                  <span className="text-xs font-black text-white">{d.value}</span>
                </div>
              </div>
            ))}
          </div>
        </motion.div>

        {/* Productivity Stream */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="lg:col-span-3 bg-neutral-900/40 border border-white/5 rounded-[40px] p-10 shadow-2xl relative overflow-hidden group"
        >
          <div className="absolute top-0 right-0 w-[500px] h-full bg-red-600/5 blur-[120px] -z-10 group-hover:bg-red-600/10 transition-all duration-700" />
          
          <div className="flex justify-between items-center mb-12">
            <div>
              <h3 className="text-xs font-black text-white uppercase tracking-[0.4em] mb-2 flex items-center gap-3">
                <Activity className="w-5 h-5 text-red-600" /> Fleet Productivity Flow
              </h3>
              <p className="text-[9px] font-bold text-neutral-500 uppercase tracking-widest">Global performance metrics</p>
            </div>
            <div className="flex items-center gap-6">
              <div className="text-right">
                <p className="text-[8px] font-black text-neutral-500 uppercase tracking-widest">Fleet Peak</p>
                <p className="text-xl font-black text-white tracking-tighter">98% Efficiency</p>
              </div>
              <div className="w-12 h-12 rounded-2xl bg-red-600 flex items-center justify-center shadow-[0_0_20px_rgba(220,38,38,0.4)]">
                <TrendingUp className="text-white w-6 h-6" />
              </div>
            </div>
          </div>

          <div className="h-[250px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={efficiencyData}>
                <defs>
                  <linearGradient id="colorProd" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#ef4444" stopOpacity={0.3}/>
                    <stop offset="95%" stopColor="#ef4444" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <XAxis 
                  dataKey="time" 
                  axisLine={false} 
                  tickLine={false} 
                  tick={{ fill: '#404040', fontSize: 10, fontWeight: 900 }}
                />
                <YAxis hide domain={[0, 100]} />
                <Tooltip 
                  contentStyle={{ background: '#0a0a0a', border: '1px solid #ffffff10', borderRadius: '20px' }}
                />
                <Area 
                  type="monotone" 
                  dataKey="value" 
                  stroke="#ef4444" 
                  strokeWidth={4} 
                  fillOpacity={1} 
                  fill="url(#colorProd)" 
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </motion.div>
      </div>

      {/* Global Activity Stream */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-neutral-900/20 border border-white/5 rounded-[40px] p-10"
      >
        <div className="flex items-center justify-between mb-8">
          <h3 className="text-xs font-black text-neutral-400 uppercase tracking-[0.4em] flex items-center gap-3">
            <Clock className="w-5 h-5 text-red-600" /> Global Operational History
          </h3>
          <span className="text-[8px] font-black text-neutral-600 uppercase tracking-widest">Real-time sync active</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {activityLogs?.slice(0, 6).map((log: any, i: number) => (
            <div key={i} className="flex items-center gap-4 p-5 rounded-3xl bg-neutral-900/40 border border-white/5 group hover:border-red-600/30 transition-all">
              <div className="w-1.5 h-1.5 rounded-full bg-red-600 shadow-[0_0_8px_rgba(239,68,68,0.5)]" />
              <div className="flex flex-col">
                <span className="text-[10px] font-black text-white uppercase tracking-tight">{log.full_name || 'System'}: {log.action}</span>
                <span className="text-[8px] font-bold text-neutral-500 uppercase">{new Date(log.created_at).toLocaleTimeString()}</span>
              </div>
            </div>
          ))}
        </div>
      </motion.div>
    </div>
  );
};

export default AdminDashboard;
