import { useState, useEffect } from "react";
import { useAuth } from "@/hooks/useAuth";
import axios from "axios";
import { cn } from "@/lib/utils";
import { Calendar } from "@/components/ui/calendar";
import { format, differenceInSeconds } from "date-fns";
import {
  LogIn, LogOut, Clock, Calendar as CalendarIcon, User as UserIcon, Users,
  Search, Coffee, Play, Pause, Briefcase, Activity, Target,
  UserCheck, UserX, Clock4, CreditCard, PieChart, ShieldCheck, 
  FileText, TrendingUp
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { toast } from "sonner";
import io from "socket.io-client";
import { motion, AnimatePresence } from "framer-motion";

import { API_BASE, SOCKET_URL } from "@/config";

const AttendancePage = () => {
  const { user, role, token, profile } = useAuth();
  const isAdmin = role === "admin";
  const isTL = role === "team_leader" || isAdmin;
  
  // State
  const [attendance, setAttendance] = useState<any[]>([]);
  const [todayRecord, setTodayRecord] = useState<any>(null);
  const [liveTimer, setLiveTimer] = useState("00:00:00");
  const [stats, setStats] = useState<any>({ monthStats: {}, leavesTaken: 0, leaveBalance: 12 });
  const [teamMembers, setTeamMembers] = useState<any[]>([]);
  const [adminMonitoring, setAdminMonitoring] = useState<any[]>([]);
  const [activeTab, setActiveTab] = useState("dashboard");
  const [search, setSearch] = useState("");
  const [showCorrectionDialog, setShowCorrectionDialog] = useState(false);
  const [showLeaveDialog, setShowLeaveDialog] = useState(false);
  const [showWellDone, setShowWellDone] = useState(false);
  const [selectedCalendarDate, setSelectedCalendarDate] = useState<Date | undefined>(new Date());
  
  // Late Reason State
  const [showLateDialog, setShowLateDialog] = useState(false);
  const [lateReason, setLateReason] = useState("");
  const [adminOverview, setAdminOverview] = useState<any>({ overview: [], stats: {} });
  const [onlineUsers, setOnlineUsers] = useState<string[]>([]);

  // Leave Form State
  const [leaveForm, setLeaveForm] = useState({ 
    type: 'Casual Leave', 
    start: '', 
    end: '', 
    reason: '',
    days: 1
  });

  const fetchData = async () => {
    try {
      if (!token) return;
      const config = { headers: { Authorization: `Bearer ${token}` } };
      
      const res = await axios.get(`${API_BASE}/attendance`, config);
      const attendanceData = Array.isArray(res.data) ? res.data : [];
      setAttendance(attendanceData);
      
      const summary = await axios.get(`${API_BASE}/attendance/summary`, config);
      setStats(summary.data || { monthStats: {}, leavesTaken: 0, leaveBalance: 12 });

      const todayStr = format(new Date(), "yyyy-MM-dd");
      
      // Multi-stage matching: 
      // 1. Look for active records first (checked_in or on_break)
      // 2. Fallback to date matching
      const todayRec = attendanceData.find((a: any) => a.status === 'checked_in' || a.status === 'on_break') 
                    || attendanceData.find((a: any) => {
                         const recDate = new Date(a.date);
                         return format(recDate, "yyyy-MM-dd") === todayStr;
                       });
      
      if (todayRec) {
        console.log("[ATTENDANCE] Today's record synchronized:", todayRec);
        setTodayRecord(todayRec);
      } else {
        setTodayRecord({ status: 'not_checked_in' });
      }

      if (isTL) {
        const teamRes = await axios.get(`${API_BASE}/attendance/team/stats`, config);
        setTeamMembers(teamRes.data?.members || []);
      }
      if (isAdmin) {
        const adminMon = await axios.get(`${API_BASE}/attendance/admin/overview`, config);
        setAdminOverview(adminMon.data || { overview: [], stats: {} });
      }
    } catch (err) {
      console.error(err);
      toast.error("Telemetry link failed. Retrying...");
    }
  };

  const getAttendanceStatusForDate = (date: Date) => {
    if (!Array.isArray(attendance)) return null;
    const dateStr = format(date, "yyyy-MM-dd");
    const record = attendance.find(a => format(new Date(a.date), "yyyy-MM-dd") === dateStr);
    
    if (record) {
      if (record.is_late) return "late";
      if (record.status === 'on_leave') return "leave";
      return "present";
    }

    // Logic for absence: Weekday, in the past, and no record
    const day = date.getDay();
    const isWeekday = day !== 0 && day !== 6;
    if (isWeekday && date < new Date() && format(date, "yyyy-MM-dd") !== format(new Date(), "yyyy-MM-dd")) {
      return "absent";
    }
    return null;
  };

  useEffect(() => {
    document.title = "RedBot Orbit | Pro Attendance Hub";
    if (token) fetchData();

    const socket = io(SOCKET_URL);
    socket.on("attendance_update", () => fetchData());
    socket.on("online_users", (users: string[]) => {
      console.log("[SOCKET] Online users updated:", users);
      setOnlineUsers(users);
    });
    
    return () => { 
      socket.off("attendance_update");
      socket.off("online_users");
      socket.disconnect(); 
    };
  }, [token]);

  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (todayRecord?.status === "checked_in" && todayRecord?.check_in_time) {
      const updateTimer = () => {
        const startTime = new Date(todayRecord.check_in_time).getTime();
        const now = new Date().getTime();
        const diff = Math.max(0, Math.floor((now - startTime) / 1000));
        const totalWithBreaks = Math.max(0, diff - (todayRecord.total_break_duration || 0));
        
        const h = Math.floor(totalWithBreaks / 3600).toString().padStart(2, '0');
        const m = Math.floor((totalWithBreaks % 3600) / 60).toString().padStart(2, '0');
        const s = (totalWithBreaks % 60).toString().padStart(2, '0');
        setLiveTimer(`${h}:${m}:${s}`);
      };
      updateTimer();
      interval = setInterval(updateTimer, 1000);
    } else if (todayRecord?.status === "on_break" && (todayRecord?.break_start_time || todayRecord?.check_in_time)) {
        const startTime = new Date(todayRecord.check_in_time).getTime();
        const breakTime = todayRecord.break_start_time ? new Date(todayRecord.break_start_time).getTime() : new Date().getTime();
        const diff = Math.max(0, Math.floor((breakTime - startTime) / 1000));
        const totalUntilBreak = Math.max(0, diff - (todayRecord.total_break_duration || 0));
        
        const h = Math.floor(totalUntilBreak / 3600).toString().padStart(2, '0');
        const m = Math.floor((totalUntilBreak % 3600) / 60).toString().padStart(2, '0');
        const s = (totalUntilBreak % 60).toString().padStart(2, '0');
        setLiveTimer(`${h}:${m}:${s}`);
    } else {
      setLiveTimer("00:00:00");
    }
    return () => { if (interval) clearInterval(interval); };
  }, [todayRecord]);

  const handleAttendanceAction = async (action: string, reason?: string) => {
    try {
      const config = { headers: { Authorization: `Bearer ${token}` } };
      const res = await axios.post(`${API_BASE}/attendance/${action}`, { reason }, config);
      toast.success(`Success: ${action.replace('-', ' ')} recorded`);
      if (action === 'check-out') setShowWellDone(true);
      
      if (res.data.record) {
        setTodayRecord(res.data.record);
      }
      setShowLateDialog(false);
      setLateReason("");
      fetchData();
    } catch (err: any) {
      if (err.response?.data?.requireReason) {
        setShowLateDialog(true);
        toast.info("Late entry detected. Mission protocol requires a reason.");
      } else {
        toast.error(err.response?.data?.error || "Action failed");
      }
    }
  };

  const submitLeave = async () => {
    try {
      if (!leaveForm.start || !leaveForm.end) return toast.error("Select mission dates");
      const config = { headers: { Authorization: `Bearer ${token}` } };
      await axios.post(`${API_BASE}/attendance/leave`, {
        leaveType: leaveForm.type,
        startDate: leaveForm.start,
        endDate: leaveForm.end,
        reason: leaveForm.reason,
        days: leaveForm.days
      }, config);
      toast.success("Mission authorization request transmitted.");
      setShowLeaveDialog(false);
      fetchData();
    } catch (err: any) {
      toast.error(err.response?.data?.error || "Authorization request failed");
    }
  };

  const handleCorrectionSubmit = async (recordId: string, checkIn: string, checkOut: string, reason: string) => {
    try {
      const config = { headers: { Authorization: `Bearer ${token}` } };
      await axios.post(`${API_BASE}/attendance/correction`, {
        attendanceId: recordId,
        newCheckIn: checkIn,
        newCheckOut: checkOut,
        reason
      }, config);
      toast.info("Correction request submitted for approval");
      fetchData();
    } catch (err) {
      toast.error("Correction request failed");
    }
  };

  return (
    <div className="space-y-8 pb-20 max-w-[1600px] mx-auto animate-in fade-in duration-1000 relative">
      {/* Background Technology Mesh */}
      <div className="absolute inset-0 -z-20 opacity-20 bg-[url('https://www.transparenttextures.com/patterns/carbon-fibre.png')]" />
      
      {/* Header */}
      <div className="relative p-10 bg-gradient-to-br from-red-600/5 to-white dark:from-red-600/10 dark:to-zinc-900/80 backdrop-blur-3xl rounded-[40px] border border-gray-100 dark:border-white/10 border-t-4 border-t-red-600 shadow-2xl overflow-hidden group">
        <div className="absolute top-0 right-0 w-[600px] h-[600px] bg-red-600/20 blur-[120px] -z-10 rounded-full group-hover:bg-red-600/30 transition-all duration-1000" />
        
        {/* Animated Tech Lines Overlay */}
        <div className="absolute inset-0 overflow-hidden pointer-events-none opacity-15">
          <div className="absolute top-0 left-0 w-full h-[1px] bg-gradient-to-r from-transparent via-red-600 to-transparent animate-scan" style={{ animation: 'scan 4s linear infinite' }} />
        </div>

        <div className="flex flex-col lg:flex-row justify-between items-center gap-8 relative z-10">
          <div className="flex items-center gap-6">
            <motion.div 
              whileHover={{ rotate: 5, scale: 1.05 }}
              className="p-5 bg-red-600 rounded-3xl shadow-2xl shadow-red-600/40 glow-red"
            >
              <Briefcase className="w-10 h-10 text-white" />
            </motion.div>
            <div className="flex flex-col">
              <h1 className="text-4xl font-black text-red-600 tracking-tighter uppercase leading-none">
                Tactical Personnel Deployment
              </h1>
              <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.4em] mt-2">
                Real-Time Presence Audit & Mission Continuity
              </p>
            </div>
          </div>

          <div className="flex items-center gap-10 bg-slate-50 dark:bg-white/5 p-6 rounded-3xl border border-slate-100 dark:border-white/10 shadow-lg transition-all">
            <div className="text-right border-r border-slate-200 dark:border-white/10 pr-10">
              <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Standard Time</p>
              <p className="text-2xl font-black text-slate-900 dark:text-white font-mono tracking-tighter drop-shadow-md">
                {format(new Date(), "hh:mm a")}
              </p>
            </div>
            <div className="text-right">
              <p className="text-[10px] font-black text-red-600 uppercase tracking-widest mb-1">
                {format(new Date(), "EEEE")}
              </p>
              <p className="text-2xl font-black text-slate-900 dark:text-white tracking-tighter drop-shadow-md">
                {format(new Date(), "MMMM dd")}
              </p>
            </div>
          </div>
        </div>

      </div>

      {/* Operations Grid */}
      <div className="grid grid-cols-12 gap-8 relative z-10">
        {/* Dashboard Layer */}
        <div className="col-span-12 grid grid-cols-1 md:grid-cols-4 gap-6">
           <div className="bg-red-600 p-8 rounded-[40px] border border-red-500 shadow-2xl flex flex-col items-center justify-center gap-4 group hover:scale-[1.02] transition-all">
              <div className="p-4 rounded-2xl bg-white/20 text-white group-hover:scale-110 transition-transform shadow-[0_0_20px_rgba(255,255,255,0.1)]"><Activity className="w-6 h-6" /></div>
              <div className="text-center">
                <p className="text-[9px] font-black text-white/60 uppercase tracking-widest mb-1">Deployment Health</p>
                <p className="text-4xl font-black text-white tracking-tighter ">98%</p>
              </div>
           </div>
           <div className="bg-white-premium p-8 rounded-[40px] border border-white/5 shadow-2xl flex flex-col items-center justify-center gap-4 group hover:bg-white/5 transition-all">
              <div className="p-4 rounded-2xl bg-red-600/10 text-red-600 group-hover:scale-110 transition-transform shadow-[0_0_20px_rgba(220,38,38,0.1)]"><CalendarIcon className="w-6 h-6" /></div>
              <div className="text-center">
                <p className="text-[9px] font-black text-muted-foreground uppercase tracking-widest mb-1">Active Readiness</p>
                <p className="text-4xl font-black text-foreground tracking-tighter ">{(stats.monthStats?.days_present || 0)} <span className="text-xs text-muted-foreground">Days</span></p>
              </div>
           </div>
           <div className="bg-white-premium p-8 rounded-[40px] border border-white/5 shadow-2xl flex flex-col items-center justify-center gap-4 group hover:bg-white/5 transition-all">
              <div className="p-4 rounded-2xl bg-red-600/10 text-red-600 group-hover:scale-110 transition-transform shadow-[0_0_20px_rgba(220,38,38,0.1)]"><Clock4 className="w-6 h-6" /></div>
              <div className="text-center">
                <p className="text-[9px] font-black text-muted-foreground uppercase tracking-widest mb-1">Mission Logged</p>
                <p className="text-4xl font-black text-foreground tracking-tighter ">{(Number(stats.monthStats?.total_worked_hours) || 0).toFixed(1)} <span className="text-xs text-muted-foreground">Hrs</span></p>
              </div>
           </div>
           <div className="bg-white-premium p-8 rounded-[40px] border border-white/5 shadow-2xl flex flex-col items-center justify-center gap-4 group hover:bg-white/5 transition-all outline outline-2 outline-transparent hover:outline-red-600/20">
              <div className="p-4 rounded-2xl bg-red-600/10 text-red-600 group-hover:scale-110 transition-transform shadow-[0_0_20px_rgba(220,38,38,0.1)]"><CreditCard className="w-6 h-6" /></div>
              <div className="text-center">
                <p className="text-[9px] font-black text-muted-foreground uppercase tracking-widest mb-1">Absence Reserve</p>
                <p className="text-4xl font-black text-foreground tracking-tighter ">{stats.leaveBalance || 0} <span className="text-xs text-muted-foreground">Days</span></p>
              </div>
           </div>
        </div>

        {/* Tactical Control Tier */}
        <div className="col-span-12 lg:col-span-5 space-y-8">
          <div className="bg-white-premium p-10 rounded-[50px] border border-white/10 relative overflow-hidden flex flex-col items-center text-center shadow-[0_32px_64px_-16px_rgba(0,0,0,0.5)] backdrop-blur-3xl group/card">

            <div className="absolute top-0 left-0 w-full h-[400px] bg-gradient-to-b from-red-600/10 via-red-600/5 to-transparent opacity-50" />
            
            {/* User Identity Injected */}
            <div className="relative z-10 w-full mb-8 flex flex-col items-center">
               <div className="bg-white/5 border border-white/10 px-6 py-3 rounded-full flex items-center gap-4 backdrop-blur-3xl shadow-xl transition-all group-hover/card:border-red-600/30">
                  <div className="w-10 h-10 rounded-2xl bg-red-600 flex items-center justify-center text-white shadow-lg glow-red">
                    <UserIcon className="w-5 h-5" />
                  </div>
                  <div className="text-left">
                     <p className="text-[10px] font-black text-red-600 uppercase tracking-[0.3em] leading-none mb-1">Authenticated</p>
                     <p className="text-lg font-black text-foreground uppercase tracking-tighter leading-none ">{profile?.full_name || user?.email?.split('@')[0] || "sanchita"}</p>
                  </div>
                  <div className="ml-4 pl-4 border-l border-white/10">
                     <p className="text-[9px] font-bold text-muted-foreground uppercase tracking-widest leading-none mb-1">Ranking</p>
                     <p className="text-xs font-black text-foreground uppercase tracking-widest leading-none">{role || "Intern"}</p>
                  </div>
               </div>
               <div className="text-[9px] font-black text-red-600/40 uppercase tracking-[0.5em] mt-3">Tactical Ranking: 03</div>
            </div>
            
            <div className="relative z-10 mb-10 w-full flex justify-center">
              {todayRecord?.status === 'checked_in' ? (
                <div className="px-6 py-2 rounded-full bg-green-500/10 text-green-500 border border-green-500/30 text-[11px] font-black uppercase tracking-[0.3em] flex items-center gap-3  shadow-[0_0_20px_rgba(34,197,94,0.1)]">
                  <div className="w-2.5 h-2.5 rounded-full bg-green-500 animate-pulse shadow-[0_0_10px_rgba(34,197,94,0.8)]" /> Active Deployment
                </div>
              ) : todayRecord?.status === 'on_break' ? (
                <div className="px-6 py-2 rounded-full bg-orange-500/10 text-orange-500 border border-orange-500/30 text-[11px] font-black uppercase tracking-[0.3em] flex items-center gap-3  shadow-[0_0_20px_rgba(249,115,22,0.1)]">
                  <div className="w-2.5 h-2.5 rounded-full bg-orange-500 animate-pulse shadow-[0_0_10px_rgba(249,115,22,0.8)]" /> Tactical Pause
                </div>
              ) : (
                <div className="px-6 py-2 rounded-full bg-white/5 text-gray-400 border border-white/10 text-[11px] font-black uppercase tracking-[0.3em] flex items-center gap-3 ">
                  <div className="w-2.5 h-2.5 rounded-full bg-gray-600" /> System Standby
                </div>
              )}
            </div>

            <div className="relative z-10 w-64 h-64 rounded-[70px] bg-white dark:bg-[#080808] shadow-[0_40px_80px_-20px_rgba(255,0,0,0.15)] flex flex-col items-center justify-center mb-10 border border-gray-100 dark:border-white/5 group transition-all duration-500 hover:scale-[1.02]">
               <div className="absolute inset-2 rounded-[62px] border-2 border-red-600/5 group-hover:border-red-600/20 transition-all duration-700" />
               <div className="absolute inset-8 rounded-full border border-dashed border-red-600/10 animate-spin-slow" />
               <p className="text-[10px] font-bold text-gray-400 uppercase tracking-[0.3em] mb-2">Elapsed Shift</p>
               <h2 className="text-5xl font-black font-mono tracking-tighter text-gray-900 dark:text-white drop-shadow-2xl">
                 {liveTimer}
               </h2>
            </div>

            <div className="relative z-10 w-full flex flex-col gap-5">
              <Button 
                onClick={() => handleAttendanceAction('check-in')} 
                disabled={todayRecord?.status !== 'not_checked_in'}
                className="h-20 rounded-3xl bg-red-600 hover:bg-red-700 text-white font-black text-xl shadow-[0_20px_40px_-10px_rgba(220,38,38,0.5)] transition-all active:scale-[0.98] disabled:opacity-20 uppercase tracking-[0.3em] glow-red group"
              >
                <LogIn className="w-6 h-6 mr-4 group-hover:translate-x-1 transition-transform" /> Initiate Shift
              </Button>
              
              <div className="grid grid-cols-2 gap-4">
                <Button 
                  onClick={() => handleAttendanceAction('break-start')} 
                  disabled={todayRecord?.status !== 'checked_in'}
                  className="h-16 rounded-3xl bg-foreground/5 text-foreground hover:bg-foreground/10 font-bold text-[11px] shadow-xl disabled:opacity-30 uppercase tracking-widest border border-white/5 transition-all"
                >
                  <Pause className="w-4 h-4 mr-3 text-red-600" /> Suspension
                </Button>
                <Button 
                  onClick={() => handleAttendanceAction('break-end')} 
                  disabled={todayRecord?.status !== 'on_break'}
                  className="h-16 rounded-3xl bg-foreground/5 text-foreground hover:bg-foreground/10 font-bold text-[11px] shadow-xl disabled:opacity-30 uppercase tracking-widest border border-white/5 transition-all"
                >
                  <Play className="w-4 h-4 mr-3 text-red-600" /> Resumption
                </Button>
              </div>

              <Button 
                onClick={() => handleAttendanceAction('check-out')} 
                disabled={todayRecord?.status !== 'checked_in' && todayRecord?.status !== 'on_break'}
                className="h-16 rounded-3xl bg-neutral-950 text-white hover:bg-red-600 font-black text-[11px] shadow-xl disabled:opacity-10 uppercase tracking-[0.2em] border border-white/5 transition-all group"
              >
                <LogOut className="w-5 h-5 mr-4 group-hover:translate-x-1 transition-transform" /> Conclude Mission
              </Button>
            </div>
          </div>

          <div className="p-8 rounded-[40px] bg-foreground/5 border border-white/10 shadow-2xl space-y-6 group/score relative overflow-hidden backdrop-blur-3xl">
             <div className="absolute top-0 right-0 w-32 h-32 bg-red-600/10 blur-3xl -z-10 group-hover/score:bg-red-600/20 transition-all opacity-50" />
             <div className="flex justify-between items-center text-[11px] font-black text-muted-foreground uppercase tracking-[0.3em]">
                <h4 className="flex items-center gap-2 ">Performance Score <span className="text-[8px] opacity-40 not- tracking-normal">v4.2</span></h4>
                <TrendingUp className="w-5 h-5 text-red-600 shadow-[0_0_10px_rgba(220,38,38,0.5)]" />
             </div>
             <div className="flex items-center gap-10">
                <div className="relative">
                   <div className="text-6xl font-black text-foreground tracking-tighter  drop-shadow-[0_0_15px_rgba(255,255,255,0.2)]">98%</div>
                   <div className="absolute -bottom-2 right-0 w-2 h-2 rounded-full bg-red-600 animate-pulse shadow-[0_0_8px_rgba(220,38,38,0.8)]" />
                </div>
                <div className="space-y-1">
                   <p className="text-xs text-foreground font-black uppercase tracking-widest leading-none">Status: <span className="text-red-600">Excellent</span></p>
                   <p className="text-[9px] text-muted-foreground font-bold uppercase tracking-wider opacity-60">System rates deployment efficiency as peak state.</p>
                </div>
             </div>
             
             {/* Micro-telemetry */}
             <div className="grid grid-cols-5 gap-1.5 pt-4">
                {[88, 92, 95, 98, 97].map((h, i) => (
                  <div key={i} className="h-1 rounded-full bg-white/5 overflow-hidden">
                    <motion.div 
                      initial={{ width: 0 }}
                      animate={{ width: `${h}%` }}
                      transition={{ delay: i * 0.1 }}
                      className="h-full bg-red-600/40" />
                  </div>
                ))}
             </div>
          </div>
        </div>

        {/* Right Information Tier - Calendar & Status */}
        <div className="col-span-12 lg:col-span-7 space-y-8 h-full flex flex-col">
           <div className="bg-white-premium p-10 rounded-[50px] border border-white/5 shadow-2xl flex-1 relative overflow-hidden backdrop-blur-3xl group/calendar">
              <div className="flex justify-between items-center mb-10">
                 <div>
                    <h3 className="text-2xl font-black tracking-tighter uppercase  flex items-center gap-3 leading-none mb-1">
                       Tactical Presence Calendar
                    </h3>
                    <p className="text-[10px] font-black text-muted-foreground uppercase tracking-[0.2em] opacity-60">Operations Reliability Tracker</p>
                 </div>
                 <div className="flex items-center gap-4 text-[9px] font-black uppercase tracking-widest">
                    <div className="flex items-center gap-1.5"><div className="w-1.5 h-1.5 rounded-full bg-green-500 shadow-[0_0_8px_rgba(34,197,94,0.6)]" /> Present</div>
                    <div className="flex items-center gap-1.5"><div className="w-1.5 h-1.5 rounded-full bg-red-600 shadow-[0_0_8px_rgba(220,38,38,0.6)]" /> Late</div>
                    <div className="flex items-center gap-1.5"><div className="w-1.5 h-1.5 rounded-full bg-foreground/20" /> Absent</div>
                 </div>
              </div>

              <div className="w-full flex justify-center scale-110 origin-top pt-4">
                <Calendar
                  mode="single"
                  selected={selectedCalendarDate}
                  onSelect={setSelectedCalendarDate}
                  className="rounded-[30px] border-none"
                  classNames={{
                    day_today: "bg-red-600/10 text-red-600 border border-red-600/20 font-black",
                    day_selected: "bg-red-600 text-white font-black shadow-lg glow-red",
                    day: cn(
                      "h-12 w-12 p-0 font-black text-[12px] uppercase transition-all hover:bg-white/10 rounded-xl relative overflow-visible"
                    ),
                  }}
                  modifiers={{
                    present: (date) => getAttendanceStatusForDate(date) === "present",
                    late: (date) => getAttendanceStatusForDate(date) === "late",
                    leave: (date) => getAttendanceStatusForDate(date) === "leave",
                    absent: (date) => getAttendanceStatusForDate(date) === "absent",
                  }}
                  modifiersStyles={{
                    present: { borderBottom: "3px solid #22c55e" },
                    late: { borderBottom: "3px solid #dc2626" },
                    leave: { borderBottom: "3px solid #3b82f6" },
                    absent: { opacity: 0.3 }
                  }}
                />
              </div>
           </div>

           {/* In-Page Leave Application Form */}
           <div className="bg-white-premium p-10 rounded-[50px] border border-white/5 shadow-2xl relative overflow-hidden backdrop-blur-3xl space-y-8">
              <div className="flex justify-between items-center mb-2">
                 <div>
                    <h3 className="text-xl font-black tracking-tighter uppercase  flex items-center gap-3 leading-none mb-1">
                       Mission Authorization Request
                    </h3>
                    <p className="text-[9px] font-black text-muted-foreground uppercase tracking-[0.2em] opacity-60">Absence Logistics Transmitter</p>
                 </div>
                 <ShieldCheck className="w-6 h-6 text-red-600/40" />
              </div>

              <div className="grid grid-cols-2 gap-6">
                 <div className="space-y-3">
                    <p className="text-[9px] font-black uppercase text-muted-foreground tracking-widest ml-1">Authorization Tier</p>
                    <select 
                       className="w-full h-12 rounded-xl bg-white/5 border border-white/10 px-4 text-[10px] font-black uppercase tracking-widest outline-none focus:border-red-600/50 transition-all text-foreground"
                       value={leaveForm.type}
                       onChange={(e) => setLeaveForm({...leaveForm, type: e.target.value})}
                    >
                       <option className="bg-neutral-900">Casual Leave</option>
                       <option className="bg-neutral-900">Sickness Suspension</option>
                       <option className="bg-neutral-900">Emergency Extraction</option>
                       <option className="bg-neutral-900">Tactical Training</option>
                    </select>
                 </div>
                 <div className="space-y-3">
                    <p className="text-[9px] font-black uppercase text-muted-foreground tracking-widest ml-1">Duration Delta</p>
                    <Input 
                       type="number" 
                       value={leaveForm.days} 
                       onChange={(e) => setLeaveForm({...leaveForm, days: parseInt(e.target.value) || 1})} 
                       className="h-12 rounded-xl bg-white/5 border-white/10 font-mono text-sm text-foreground focus:ring-red-600/20" 
                    />
                 </div>
              </div>

              <div className="grid grid-cols-2 gap-6">
                 <div className="space-y-3">
                    <p className="text-[9px] font-black uppercase text-muted-foreground tracking-widest ml-1">Engagement Start</p>
                    <div className="relative">
                       <Input type="date" value={leaveForm.start} onChange={(e) => setLeaveForm({...leaveForm, start: e.target.value})} className="h-12 rounded-xl bg-white/5 border-white/10 font-bold text-foreground text-xs" />
                    </div>
                 </div>
                 <div className="space-y-3">
                    <p className="text-[9px] font-black uppercase text-muted-foreground tracking-widest ml-1">Engagement Conclusion</p>
                    <div className="relative">
                       <Input type="date" value={leaveForm.end} onChange={(e) => setLeaveForm({...leaveForm, end: e.target.value})} className="h-12 rounded-xl bg-white/5 border-white/10 font-bold text-foreground text-xs" />
                    </div>
                 </div>
              </div>

              <div className="space-y-3">
                 <p className="text-[9px] font-black uppercase text-muted-foreground tracking-widest ml-1">Strategic Rationale</p>
                 <textarea 
                   placeholder="Provide precise reason for absence..." 
                   className="w-full h-24 rounded-[20px] bg-white/5 border border-white/10 p-4 text-[10px] font-bold text-foreground outline-none focus:border-red-600/50 transition-all resize-none placeholder:text-muted-foreground/30"
                   value={leaveForm.reason} 
                   onChange={(e) => setLeaveForm({...leaveForm, reason: e.target.value})} 
                 />
              </div>

              <Button 
                 onClick={submitLeave} 
                 className="w-full h-16 rounded-[25px] bg-red-600 hover:bg-neutral-900 text-white font-black text-xs uppercase tracking-[0.3em] shadow-2xl transition-all glow-red"
              >
                 Transmit Authorization Request
              </Button>
           </div>
        </div>

        {/* Bottom Operations Tier */}
        <div className="col-span-12">
          <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
            <TabsList className="bg-white/5 border border-white/10 p-2 rounded-3xl mb-8 gap-2 flex backdrop-blur-3xl shadow-xl w-fit">
              <TabsTrigger value="dashboard" className="py-3 px-8 rounded-2xl font-black uppercase text-[10px] tracking-[0.2em] data-[state=active]:bg-red-600 data-[state=active]:text-white transition-all duration-500">Overview</TabsTrigger>
              <TabsTrigger value="records" className="py-3 px-8 rounded-2xl font-black uppercase text-[10px] tracking-[0.2em] data-[state=active]:bg-red-600 data-[state=active]:text-white transition-all duration-500">Registry Log</TabsTrigger>
              {isTL && <TabsTrigger value="team" className="py-3 px-8 rounded-2xl font-black uppercase text-[10px] tracking-[0.2em] data-[state=active]:bg-red-600 data-[state=active]:text-white transition-all duration-500">Squad Status</TabsTrigger>}
              {isAdmin && <TabsTrigger value="admin" className="py-3 px-8 rounded-2xl font-black uppercase text-[10px] tracking-[0.2em] data-[state=active]:bg-red-600 data-[state=active]:text-white transition-all duration-500">Command</TabsTrigger>}
            </TabsList>

            <TabsContent value="dashboard" className="space-y-8 animate-in slide-in-from-bottom-4 duration-700">
                <div className="p-10 rounded-[50px] bg-white/5 border border-white/5 backdrop-blur-3xl shadow-2xl space-y-8">
                   <h3 className="text-2xl font-black tracking-tighter uppercase  flex items-center gap-3"><Activity className="w-6 h-6 text-red-600" /> Current Protocol Status</h3>
                   <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                      <div className="flex items-center gap-6 p-6 rounded-3xl bg-white/5 border border-white/5">
                         <div className="p-4 rounded-2xl bg-red-600/10 text-red-600"><LogIn className="w-6 h-6" /></div>
                         <div>
                            <p className="text-[10px] font-black text-muted-foreground uppercase tracking-widest">In-Point</p>
                            <p className="text-xl font-black text-foreground">{todayRecord?.check_in_time ? format(new Date(todayRecord.check_in_time), "hh:mm a") : "—"}</p>
                         </div>
                      </div>
                      <div className="flex items-center gap-6 p-6 rounded-3xl bg-white/5 border border-white/5">
                         <div className="p-4 rounded-2xl bg-red-600/10 text-red-600"><Coffee className="w-6 h-6" /></div>
                         <div>
                            <p className="text-[10px] font-black text-muted-foreground uppercase tracking-widest">Pause Duration</p>
                            <p className="text-xl font-black text-foreground">{Math.floor((todayRecord?.total_break_duration || 0) / 60)} Mins</p>
                         </div>
                      </div>
                      <div className="flex items-center gap-6 p-6 rounded-3xl bg-white/5 border border-white/5">
                         <div className="p-4 rounded-2xl bg-red-600/10 text-red-600"><LogOut className="w-6 h-6" /></div>
                         <div>
                            <p className="text-[10px] font-black text-muted-foreground uppercase tracking-widest">Out-Point</p>
                            <p className="text-xl font-black text-foreground">{todayRecord?.check_out_time ? format(new Date(todayRecord.check_out_time), "hh:mm a") : "—"}</p>
                         </div>
                      </div>
                   </div>
                </div>
            </TabsContent>

            <TabsContent value="records" className="animate-in slide-in-from-bottom-4 duration-700">
                <div className="bg-white-premium p-10 rounded-[50px] border border-white/5 shadow-2xl overflow-hidden relative backdrop-blur-3xl">
                   <h3 className="text-2xl font-black tracking-tighter uppercase  mb-8 flex items-center gap-3">
                     <FileText className="w-6 h-6 text-red-600" /> Operational Registry Archives
                   </h3>
                   <div className="overflow-x-auto custom-scrollbar">
                    <table className="w-full text-left border-separate border-spacing-y-3">
                       <thead className="text-[10px] font-black text-muted-foreground uppercase tracking-[0.3em]">
                          <tr>
                            <th className="px-8 py-4">Temporal Date</th>
                            <th className="px-8 py-4">In-Point</th>
                            <th className="px-8 py-4">Out-Point</th>
                            <th className="px-8 py-4">Late Delta</th>
                            <th className="px-8 py-4">Total Logic</th>
                          </tr>
                       </thead>
                       <tbody className="">
                          {attendance.map((rec) => (
                            <tr key={rec.id} className="group hover:bg-white/5 transition-all duration-300">
                               <td className="px-8 py-6 bg-white/5 first:rounded-l-3xl border-y border-l border-white/5">
                                 <div className="flex items-center gap-3">
                                   <div className={`w-2 h-2 rounded-full ${rec.is_late ? 'bg-red-600 shadow-[0_0_8px_rgba(220,38,38,0.8)]' : 'bg-green-500'}`} />
                                   <span className="font-black text-foreground uppercase tracking-tighter text-sm ">{format(new Date(rec.date), "MMM dd, yyyy")}</span>
                                 </div>
                               </td>
                               <td className="px-8 py-6 bg-white/5 border-y border-white/5 text-xs text-muted-foreground font-black uppercase tracking-widest">{rec.check_in_time ? format(new Date(rec.check_in_time), "hh:mm a") : "—"}</td>
                               <td className="px-8 py-6 bg-white/5 border-y border-white/5 text-xs text-muted-foreground font-black uppercase tracking-widest">{rec.check_out_time ? format(new Date(rec.check_out_time), "hh:mm a") : "—"}</td>
                               <td className="px-8 py-6 bg-white/5 border-y border-white/5 text-[10px] font-black uppercase tracking-widest ">{rec.is_late ? <span className="text-red-600">{rec.late_minutes} Mins Late</span> : <span className="text-green-500">On Time</span>}</td>
                               <td className="px-8 py-6 bg-white/5 last:rounded-r-3xl border-y border-r border-white/5 text-xl font-black text-red-600  tracking-tighter drop-shadow-md">{rec.total_hours ? `${rec.total_hours}h` : "—"}</td>
                            </tr>
                          ))}
                       </tbody>
                    </table>
                  </div>
                </div>
            </TabsContent>

            {isTL && (
              <TabsContent value="team" className="space-y-8 animate-in slide-in-from-bottom-4 duration-700">
                 <div className="bg-white-premium p-10 rounded-[50px] border border-white/5 shadow-2xl backdrop-blur-3xl">
                    <h3 className="text-2xl font-black tracking-tighter uppercase  mb-10 flex items-center gap-3">
                      <Users className="w-6 h-6 text-red-600" /> Squad Intelligence
                    </h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                      {teamMembers.map((member) => (
                        <div key={member.user_id} className="p-8 rounded-[35px] bg-white/5 border border-white/5 flex items-center justify-between group hover:bg-white/10 transition-all duration-500">
                           <div className="flex items-center gap-5">
                              <div className="w-12 h-12 rounded-xl bg-red-600/10 flex items-center justify-center text-red-600 border border-red-600/20 group-hover:bg-red-600 group-hover:text-white transition-all duration-500 shadow-lg glow-red">
                                <UserIcon className="w-5 h-5" />
                              </div>
                              <div>
                                 <p className="font-black text-foreground uppercase tracking-tight text-md ">{member.full_name}</p>
                                 <p className="text-[10px] font-bold text-red-600 uppercase tracking-widest">{member.department || 'Orbit Ops'}</p>
                              </div>
                           </div>
                           <div className="text-right">
                              <div className={`flex items-center gap-2 justify-end mb-1 ${member.status === 'checked_in' ? 'text-green-500' : 'text-gray-500'}`}>
                                 <div className={`w-1 h-1 rounded-full ${member.status === 'checked_in' ? 'bg-green-500 animate-pulse shadow-[0_0_8px_rgba(34,197,94,0.8)]' : 'bg-gray-600'}`} />
                                 <span className="text-[9px] font-black uppercase tracking-widest leading-none">{member.status?.replace('_', ' ') || 'Standby'}</span>
                              </div>
                              <p className="text-xs font-black text-muted-foreground font-mono">{member.check_in_time ? format(new Date(member.check_in_time), "hh:mm a") : '—'}</p>
                           </div>
                        </div>
                      ))}
                    </div>
                 </div>
              </TabsContent>
            )}

            {isAdmin && (
              <TabsContent value="admin" className="space-y-8 animate-in slide-in-from-bottom-4 duration-700">
                 {/* Admin Tactical Overview Cards */}
                 <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
                    <div className="bg-red-600/10 border border-red-600/20 p-8 rounded-[40px] text-center backdrop-blur-xl">
                       <p className="text-[10px] font-black text-red-600 uppercase tracking-widest mb-1">Total Online</p>
                       <p className="text-4xl font-black text-foreground tracking-tighter">{onlineUsers.length}</p>
                    </div>
                    <div className="bg-white-premium p-8 rounded-[40px] border border-white/5 text-center shadow-xl">
                       <p className="text-[10px] font-black text-muted-foreground uppercase tracking-widest mb-1">Present Today</p>
                       <p className="text-4xl font-black text-foreground tracking-tighter">{adminOverview.stats?.total_present || 0}</p>
                    </div>
                    <div className="bg-white-premium p-8 rounded-[40px] border border-white/5 text-center shadow-xl">
                       <p className="text-[10px] font-black text-muted-foreground uppercase tracking-widest mb-1">Working Now</p>
                       <p className="text-4xl font-black text-foreground tracking-tighter">{adminOverview.stats?.total_working || 0}</p>
                    </div>
                    <div className="bg-white-premium p-8 rounded-[40px] border border-white/5 text-center shadow-xl">
                       <p className="text-[10px] font-black text-red-600 uppercase tracking-widest mb-1">Late Entries</p>
                       <p className="text-4xl font-black text-foreground tracking-tighter">{adminOverview.stats?.total_late || 0}</p>
                    </div>
                 </div>

                 {/* Tactical Personnel Registry */}
                 <div className="bg-white-premium p-10 rounded-[50px] border border-white/5 shadow-2xl relative overflow-hidden backdrop-blur-3xl">
                    <div className="flex justify-between items-center mb-10">
                       <h3 className="text-2xl font-black tracking-tighter uppercase flex items-center gap-3">
                          <ShieldCheck className="w-6 h-6 text-red-600" /> Command Center: Personnel Audit
                       </h3>
                       <div className="flex items-center gap-2">
                          <Input 
                             placeholder="Filter by name..." 
                             className="w-64 h-10 rounded-xl bg-white/5 border-white/10 text-xs font-bold"
                             value={search}
                             onChange={(e) => setSearch(e.target.value)}
                          />
                          <Button 
                             onClick={async () => {
                               try {
                                 await axios.post(`${API_BASE}/attendance/admin/generate-payroll`, { month: new Date().getMonth()+1, year: new Date().getFullYear() }, { headers: { Authorization: `Bearer ${token}` } });
                                 toast.success("Compensation ledger synchronized.");
                               } catch { toast.error("Fiscal sync failed."); }
                             }}
                             className="h-10 px-6 rounded-xl bg-red-600 text-white font-black uppercase text-[10px] tracking-widest hover:bg-neutral-900 transition-all shadow-lg glow-red"
                          >
                             Generate Payroll
                          </Button>
                       </div>
                    </div>

                    <div className="overflow-x-auto custom-scrollbar">
                       <table className="w-full text-left border-separate border-spacing-y-3">
                          <thead className="text-[10px] font-black text-muted-foreground uppercase tracking-[0.3em]">
                             <tr>
                                <th className="px-8 py-4">Employee Identity</th>
                                <th className="px-8 py-4 text-center">Connectivity</th>
                                <th className="px-8 py-4">Ranking / Role</th>
                                <th className="px-8 py-4">Deployment Status</th>
                                <th className="px-8 py-4">In-Point</th>
                                <th className="px-8 py-4">Strategic Rationale (Late)</th>
                             </tr>
                          </thead>
                          <tbody>
                             {adminOverview.overview
                               .filter((o: any) => o.full_name.toLowerCase().includes(search.toLowerCase()))
                               .map((person: any) => {
                                 const isOnline = onlineUsers.includes(String(person.id));
                                 return (
                                   <tr key={person.id} className="group hover:bg-white/5 transition-all duration-300">
                                      <td className="px-8 py-6 bg-white/5 first:rounded-l-3xl border-y border-l border-white/5">
                                         <div className="flex items-center gap-3">
                                            <div className="w-10 h-10 rounded-xl bg-red-600/10 flex items-center justify-center text-red-600 border border-red-600/20 group-hover:bg-red-600 group-hover:text-white transition-all duration-500 shadow-md">
                                               <UserIcon className="w-4 h-4" />
                                            </div>
                                            <div>
                                               <p className="font-black text-foreground uppercase tracking-tight text-sm">{person.full_name}</p>
                                               <p className="text-[9px] font-bold text-red-600 uppercase tracking-widest">{person.department || 'Orbit Ops'}</p>
                                            </div>
                                         </div>
                                      </td>
                                      <td className="px-8 py-6 bg-white/5 border-y border-white/5 text-center">
                                         {isOnline ? (
                                           <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-green-500/10 text-green-500 border border-green-500/20 text-[9px] font-black uppercase tracking-widest shadow-[0_0_15px_rgba(34,197,94,0.1)]">
                                              <div className="w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse" /> Online
                                           </div>
                                         ) : (
                                           <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-slate-500/10 text-slate-500 border border-slate-500/20 text-[9px] font-black uppercase tracking-widest">
                                              <div className="w-1.5 h-1.5 rounded-full bg-slate-500" /> Offline
                                           </div>
                                         )}
                                      </td>
                                      <td className="px-8 py-6 bg-white/5 border-y border-white/5 text-[10px] font-black text-foreground uppercase tracking-widest">{person.role || 'Personnel'}</td>
                                      <td className="px-8 py-6 bg-white/5 border-y border-white/5">
                                         <div className={cn(
                                           "inline-flex items-center gap-2 px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest border",
                                           person.status === 'working' && "bg-green-500/10 text-green-500 border-green-500/20",
                                           person.status === 'late' && "bg-red-600/10 text-red-600 border-red-600/20",
                                           person.status === 'on_break' && "bg-orange-500/10 text-orange-500 border-orange-500/20",
                                           person.status === 'left_office' && "bg-purple-500/10 text-purple-500 border-purple-500/20",
                                           person.status === 'absent' && "bg-slate-500/5 text-slate-400 border-slate-500/10 opacity-50"
                                         )}>
                                            {person.status?.replace('_', ' ') || 'Absent'}
                                         </div>
                                      </td>
                                      <td className="px-8 py-6 bg-white/5 border-y border-white/5 text-xs text-muted-foreground font-black uppercase tracking-widest">
                                         {person.check_in_time ? format(new Date(person.check_in_time), "hh:mm a") : '—'}
                                      </td>
                                      <td className="px-8 py-6 bg-white/5 last:rounded-r-3xl border-y border-r border-white/5">
                                         {person.late_reason ? (
                                           <div className="max-w-[200px] text-[10px] font-bold text-red-600 italic leading-tight bg-red-600/5 p-3 rounded-xl border border-red-600/10">
                                              "{person.late_reason}"
                                           </div>
                                         ) : (
                                           <span className="text-[9px] text-muted-foreground italic opacity-40">— No Deviation Reason —</span>
                                         )}
                                      </td>
                                   </tr>
                                 );
                               })}
                          </tbody>
                       </table>
                    </div>
                 </div>
              </TabsContent>
            )}
          </Tabs>
        </div>
      </div>

      <Dialog open={showWellDone} onOpenChange={setShowWellDone}>
        <DialogContent className="sm:max-w-md text-center py-16 rounded-[40px] bg-white-premium border border-border shadow-2xl">
          <Target className="w-16 h-16 text-red-600 mx-auto mb-8 shadow-2xl shadow-red-600/20" />
          <DialogTitle className="text-4xl font-black text-foreground mb-4 uppercase tracking-tighter ">Mission Accomplished</DialogTitle>
          <p className="text-muted-foreground font-bold uppercase tracking-widest text-[11px] mb-12">Session temporal archives have been synchronized.</p>
          <Button onClick={() => setShowWellDone(false)} className="w-64 h-16 rounded-[24px] bg-red-600 text-white font-black text-lg uppercase tracking-widest mx-auto">Acknowledge</Button>
        </DialogContent>
      </Dialog>

      <Dialog open={showLateDialog} onOpenChange={setShowLateDialog}>
        <DialogContent className="sm:max-w-md text-center py-12 rounded-[40px] bg-white-premium border border-white/10 shadow-3xl backdrop-blur-2xl">
          <div className="absolute inset-0 bg-red-600/5 -z-10 animate-pulse" />
          <Clock className="w-16 h-16 text-red-600 mx-auto mb-6 shadow-2xl shadow-red-600/20" />
          <DialogTitle className="text-3xl font-black text-foreground mb-2 uppercase tracking-tighter ">Late Entry Detected</DialogTitle>
          <DialogDescription className="text-muted-foreground font-bold uppercase tracking-widest text-[10px] mb-8">
            The standard check-in window (before 10:00 AM) has elapsed. <br />
            Personnel must provide a strategic rationale to proceed with deployment.
          </DialogDescription>
          
          <div className="space-y-4 mb-8">
            <p className="text-[9px] font-black uppercase text-red-600 tracking-[0.3em] text-left ml-2">Mission Deviation Rationale</p>
            <textarea 
               placeholder="Enter reason for late arrival..." 
               className="w-full h-32 rounded-[25px] bg-white/5 border border-white/10 p-5 text-sm font-bold text-foreground outline-none focus:border-red-600/50 transition-all resize-none placeholder:text-muted-foreground/30 shadow-inner"
               value={lateReason}
               onChange={(e) => setLateReason(e.target.value)}
            />
          </div>

          <DialogFooter className="flex-col sm:flex-row gap-4">
            <Button 
               variant="outline" 
               onClick={() => setShowLateDialog(false)}
               className="flex-1 h-14 rounded-2xl font-black uppercase text-[10px] tracking-widest border-white/10 hover:bg-white/5"
            >
               Abort Shift
            </Button>
            <Button 
               disabled={!lateReason.trim()}
               onClick={() => handleAttendanceAction('check-in', lateReason)}
               className="flex-1 h-14 rounded-2xl bg-red-600 text-white font-black uppercase text-[10px] tracking-widest shadow-xl hover:bg-neutral-900 transition-all glow-red disabled:opacity-20"
            >
               Authorize & Check-in
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default AttendancePage;
