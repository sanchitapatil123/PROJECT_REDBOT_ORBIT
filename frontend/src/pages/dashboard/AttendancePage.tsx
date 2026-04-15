import { useState, useEffect } from "react";
import { useAuth } from "@/hooks/useAuth";
import axios from "axios";
import { format, differenceInSeconds } from "date-fns";
import {
  LogIn, LogOut, Clock, Calendar as CalendarIcon, User as UserIcon,
  Search, Coffee, Play, Pause, Briefcase, Activity, Target,
  UserCheck, UserX, Clock4
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { toast } from "sonner";
import io from "socket.io-client";
import { motion, AnimatePresence } from "framer-motion";

const SOCKET_URL = "http://localhost:5000";

const AttendancePage = () => {
  const { user, role, token } = useAuth();
  const isAdmin = role === "admin";
  const [attendance, setAttendance] = useState<any[]>([]);
  const [todayRecord, setTodayRecord] = useState<any>(null);
  const [liveTimer, setLiveTimer] = useState("00:00:00");
  const [adminAttendance, setAdminAttendance] = useState<any[]>([]);
  const [search, setSearch] = useState("");
  const [showWellDone, setShowWellDone] = useState(false);

  const fetchData = async () => {
    try {
      const config = { headers: { Authorization: `Bearer ${token}` } };
      const res = await axios.get("http://localhost:5000/api/attendance", config);
      setAttendance(res.data);

      const todayStr = format(new Date(), "yyyy-MM-dd");
      const todayRec = res.data.find((a: any) => {
         if (!a.date) return false;
         try {
            return format(new Date(a.date), "yyyy-MM-dd") === todayStr;
         } catch {
            return false;
         }
      });
      
      // Default missing status
      if (todayRec && !todayRec.status) {
          if (todayRec.check_out_time) todayRec.status = "present";
          else if (todayRec.check_in_time) todayRec.status = "checked_in";
          else todayRec.status = "not_checked_in";
      }

      setTodayRecord(todayRec || { status: 'not_checked_in' });

      if (isAdmin) {
        const adminRes = await axios.get("http://localhost:5000/api/attendance/admin/all-attendance", config);
        setAdminAttendance(adminRes.data);
      }
    } catch (err) {
      toast.error("Failed to fetch data");
    }
  };

  useEffect(() => {
    document.title = "Attendance & Time | RedBot Orbit";
    if (token) fetchData();

    const socket = io(SOCKET_URL);
    socket.on("attendance_update", () => {
      fetchData();
    });

    return () => {
      socket.disconnect();
    };
  }, [token]);

  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (todayRecord && todayRecord.status !== "not_checked_in" && todayRecord.status !== "present" && !todayRecord.check_out_time) {
      interval = setInterval(() => {
        const now = new Date();
        const checkIn = new Date(todayRecord.check_in_time);
        
        let totalSeconds = differenceInSeconds(now, checkIn) - (todayRecord.total_break_duration || 0);

        if (todayRecord.status === "on_break" && todayRecord.break_start_time) {
             const breakStart = new Date(todayRecord.break_start_time);
             totalSeconds = differenceInSeconds(breakStart, checkIn) - (todayRecord.total_break_duration || 0);
        }

        const hrs = Math.floor(Math.max(0, totalSeconds) / 3600).toString().padStart(2, "0");
        const mins = Math.floor((Math.max(0, totalSeconds) % 3600) / 60).toString().padStart(2, "0");
        const secs = (Math.max(0, totalSeconds) % 60).toString().padStart(2, "0");
        setLiveTimer(`${hrs}:${mins}:${secs}`);
      }, 1000);
    } else {
      if (todayRecord && todayRecord.total_hours) {
           const th = parseFloat(todayRecord.total_hours);
           const m = Math.floor(th * 60);
           const hrs = Math.floor(m / 60).toString().padStart(2, "0");
           const mins = (m % 60).toString().padStart(2, "0");
           setLiveTimer(`${hrs}:${mins}:00`);
      } else {
           setLiveTimer("00:00:00");
      }
    }
    return () => clearInterval(interval);
  }, [todayRecord]);

  const handleAction = async (endpoint: string) => {
    try {
      await axios.post(`http://localhost:5000/api/attendance/${endpoint}`, {}, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (endpoint === 'check-out') {
         setShowWellDone(true);
      }
      fetchData();
      toast.success("Action recorded successfully!");
    } catch (err: any) {
      toast.error(err.response?.data?.error || "Action failed");
    }
  };

  const getStatusBadge = () => {
    const status = todayRecord?.status || "not_checked_in";
    switch(status) {
      case "checked_in": return <div className="px-4 py-1.5 rounded-full bg-green-100 text-green-700 font-bold text-sm tracking-wide shadow-sm animate-pulse border border-green-200">Checked In</div>;
      case "on_break": return <div className="px-4 py-1.5 rounded-full bg-orange-100 text-orange-700 font-bold text-sm tracking-wide shadow-sm border border-orange-200">On Break</div>;
      case "present": return <div className="px-4 py-1.5 rounded-full bg-gray-100 text-gray-700 font-bold text-sm tracking-wide shadow-sm border border-gray-200">Checked Out</div>;
      default: return <div className="px-4 py-1.5 rounded-full bg-red-100 text-red-700 font-bold text-sm tracking-wide shadow-sm border border-red-200">Not Checked-In</div>;
    }
  };

  const filteredAdminAttendance = adminAttendance.filter(a =>
    a.user_name?.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-8 w-full flex-1 pb-12">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white p-6 rounded-3xl border border-gray-100 shadow-sm">
        <div>
          <h1 className="text-3xl font-bold font-display text-gray-900 tracking-tight flex items-center gap-3">
             <div className="p-2 bg-red-50 rounded-xl"><Briefcase className="w-6 h-6 text-red-600" /></div>
             Attendance Dashboard
          </h1>
          <p className="text-gray-500 font-medium mt-1">Manage your daily presence, breaks, and track productivity.</p>
        </div>
        <div className="flex items-center gap-6">
          <div className="flex flex-col items-end">
            <span className="text-sm text-gray-400 font-medium uppercase tracking-widest">{format(new Date(), "EEEE")}</span>
            <span className="text-lg font-bold text-gray-900">{format(new Date(), "MMMM dd, yyyy")}</span>
          </div>
          <div className="h-10 w-px bg-gray-200"></div>
          <div className="flex flex-col items-end">
             <span className="text-sm text-red-400 font-bold uppercase tracking-widest">Live Time</span>
             <span className="text-xl font-bold text-red-600 font-mono tracking-tighter">{format(new Date(), "hh:mm a")}</span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-4 gap-8">
        
        {/* Left Side: Employee Action Panel */}
        <div className="xl:col-span-1 space-y-6">
          <div className="bg-white rounded-[32px] p-8 border border-gray-100 shadow-[0_8px_30px_rgb(0,0,0,0.04)] relative overflow-hidden flex flex-col items-center text-center">
             <div className="absolute top-0 left-0 w-full h-32 bg-gradient-to-b from-red-50 to-transparent"></div>
             
             <div className="relative z-10 w-full flex justify-center mb-6">
                {getStatusBadge()}
             </div>

             <div className="relative z-10 w-32 h-32 rounded-full bg-white shadow-2xl flex items-center justify-center mb-6 border-4 border-red-50 group">
                <div className="absolute inset-0 rounded-full border border-red-100 animate-[spin_4s_linear_infinite]" />
                <h3 className="text-2xl font-black font-mono tracking-tighter text-red-600">
                  {liveTimer}
                </h3>
             </div>

             <h4 className="text-lg font-bold text-gray-900 mb-6">
                {todayRecord?.status === "checked_in" ? "Shift is Active" : 
                 todayRecord?.status === "on_break" ? "Currently on Break" : 
                 todayRecord?.status === "present" ? "Shift Completed" : "Ready to Start?"}
             </h4>

             <div className="relative z-20 w-full grid grid-cols-1 gap-3 content-stretch">
                <Button 
                   onClick={() => handleAction('check-in')} 
                   disabled={todayRecord?.status !== "not_checked_in"}
                   className="w-full h-14 rounded-2xl bg-green-600 hover:bg-green-500 text-white font-bold text-lg shadow-[0_0_20px_rgba(22,163,74,0.3)] transition-all disabled:opacity-30 disabled:shadow-none"
                >
                  <Play className="w-5 h-5 mr-2" /> Start Shift
                </Button>

                <div className="grid grid-cols-2 gap-3 w-full">
                   <Button 
                      onClick={() => handleAction('break-start')} 
                      disabled={todayRecord?.status !== "checked_in"}
                      className="w-full h-14 rounded-2xl bg-orange-500 hover:bg-orange-400 text-white font-bold shadow-[0_0_15px_rgba(249,115,22,0.3)] transition-all disabled:opacity-30 disabled:shadow-none"
                   >
                     <Coffee className="w-4 h-4 mr-2" /> Break
                   </Button>
                   <Button 
                      onClick={() => handleAction('break-end')} 
                      disabled={todayRecord?.status !== "on_break"}
                      className="w-full h-14 rounded-2xl bg-blue-500 hover:bg-blue-400 text-white font-bold shadow-[0_0_15px_rgba(59,130,246,0.3)] transition-all disabled:opacity-30 disabled:shadow-none"
                   >
                     <Play className="w-4 h-4 mr-2" /> Resume
                   </Button>
                </div>

                <Button 
                   onClick={() => handleAction('check-out')} 
                   disabled={todayRecord?.status !== "checked_in"}
                   className="w-full h-14 rounded-2xl bg-red-600 hover:bg-red-500 text-white font-bold text-lg shadow-[0_0_20px_rgba(220,38,38,0.4)] transition-all disabled:opacity-30 disabled:shadow-none"
                >
                  <LogOut className="w-5 h-5 mr-2" /> End Shift
                </Button>
             </div>
          </div>

          <div className="bg-white rounded-3xl p-6 border border-gray-100 shadow-sm space-y-4">
             <h4 className="font-bold text-sm text-gray-400 uppercase tracking-widest">Today's Summary</h4>
             <div className="space-y-3">
                <div className="flex justify-between items-center text-sm">
                   <span className="text-gray-500 flex items-center gap-2"><LogIn className="w-4 h-4" /> Check-In</span>
                   <span className="font-bold text-gray-900">{todayRecord?.check_in_time ? format(new Date(todayRecord.check_in_time), "hh:mm a") : "--:--"}</span>
                </div>
                <div className="flex justify-between items-center text-sm">
                   <span className="text-gray-500 flex items-center gap-2"><Coffee className="w-4 h-4" /> Total Break</span>
                   <span className="font-bold text-orange-600">{todayRecord?.total_break_duration ? Math.floor(todayRecord.total_break_duration / 60) : 0} mins</span>
                </div>
                <div className="flex justify-between items-center text-sm">
                   <span className="text-gray-500 flex items-center gap-2"><LogOut className="w-4 h-4" /> Check-Out</span>
                   <span className="font-bold text-gray-900">{todayRecord?.check_out_time ? format(new Date(todayRecord.check_out_time), "hh:mm a") : "--:--"}</span>
                </div>
             </div>
          </div>
        </div>

        {/* Right Side: Data Panels */}
        <div className="xl:col-span-3 space-y-6">
          <Tabs defaultValue="my-attendance" className="w-full">
            <TabsList className="bg-white border border-gray-200 p-1 rounded-2xl mb-6 shadow-sm inline-flex">
              <TabsTrigger value="my-attendance" className="rounded-xl px-8 py-2.5 font-bold data-[state=active]:bg-red-50 data-[state=active]:text-red-700 transition-all">
                My Logs
              </TabsTrigger>
              {isAdmin && (
                <TabsTrigger value="admin-view" className="rounded-xl px-8 py-2.5 font-bold data-[state=active]:bg-red-50 data-[state=active]:text-red-700 transition-all">
                  Employee Monitoring
                </TabsTrigger>
              )}
            </TabsList>

            <TabsContent value="my-attendance">
              <div className="bg-white rounded-[32px] border border-gray-100 shadow-sm overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-sm text-left">
                    <thead className="bg-gray-50/50 text-gray-400 uppercase font-bold text-xs tracking-wider">
                      <tr>
                        <th className="px-6 py-5">Date</th>
                        <th className="px-6 py-5">Check In</th>
                        <th className="px-6 py-5">Check Out</th>
                        <th className="px-6 py-5">Total Break</th>
                        <th className="px-6 py-5">Working Hrs</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-50">
                      {attendance.map((rec) => (
                        <tr key={rec.id} className="hover:bg-red-50/20 transition-colors">
                          <td className="px-6 py-4 font-bold text-gray-900 flex items-center gap-3">
                             <div className="w-8 h-8 rounded-lg bg-gray-100 flex items-center justify-center">
                                <CalendarIcon className="w-4 h-4 text-gray-500" />
                             </div>
                             {format(new Date(rec.date), "MMM dd, yyyy")}
                          </td>
                          <td className="px-6 py-4 text-gray-600 font-medium">
                            {rec.check_in_time ? format(new Date(rec.check_in_time), "hh:mm a") : "—"}
                          </td>
                          <td className="px-6 py-4 text-gray-600 font-medium">
                            {rec.check_out_time ? format(new Date(rec.check_out_time), "hh:mm a") : "—"}
                          </td>
                          <td className="px-6 py-4 text-orange-600 font-medium">
                            {rec.total_break_duration ? `${Math.floor(rec.total_break_duration / 60)}m` : "0m"}
                          </td>
                          <td className="px-6 py-4 font-bold text-red-600 text-lg">
                            {rec.total_hours ? `${rec.total_hours}h` : "—"}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </TabsContent>

            {isAdmin && (
              <TabsContent value="admin-view">
                <AnimatePresence>
                  <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
                    
                    {/* Admin Dashboard Metric Cards */}
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                       <div className="bg-white p-6 rounded-3xl border border-gray-100 shadow-sm flex items-center gap-4">
                          <div className="w-14 h-14 rounded-2xl bg-green-50 flex items-center justify-center text-green-600"><UserCheck className="w-6 h-6" /></div>
                          <div>
                             <p className="text-sm font-bold text-gray-400 uppercase tracking-widest">Present Today</p>
                             <p className="text-3xl font-black text-gray-900">{adminAttendance.filter(a => a.check_in_time && format(new Date(a.date), 'yyyy-MM-dd') === format(new Date(), 'yyyy-MM-dd')).length}</p>
                          </div>
                       </div>
                       <div className="bg-white p-6 rounded-3xl border border-gray-100 shadow-sm flex items-center gap-4">
                          <div className="w-14 h-14 rounded-2xl bg-red-50 flex items-center justify-center text-red-600"><UserX className="w-6 h-6" /></div>
                          <div>
                             <p className="text-sm font-bold text-gray-400 uppercase tracking-widest">Absent / Missing</p>
                             <p className="text-3xl font-black text-gray-900">{adminAttendance.filter(a => !a.check_in_time && format(new Date(a.date), 'yyyy-MM-dd') === format(new Date(), 'yyyy-MM-dd')).length}</p>
                          </div>
                       </div>
                       <div className="bg-white p-6 rounded-3xl border border-gray-100 shadow-sm flex items-center gap-4">
                          <div className="w-14 h-14 rounded-2xl bg-blue-50 flex items-center justify-center text-blue-600"><Clock4 className="w-6 h-6" /></div>
                          <div>
                             <p className="text-sm font-bold text-gray-400 uppercase tracking-widest">On Break</p>
                             <p className="text-3xl font-black text-gray-900">{adminAttendance.filter(a => a.status === 'on_break' && format(new Date(a.date), 'yyyy-MM-dd') === format(new Date(), 'yyyy-MM-dd')).length}</p>
                          </div>
                       </div>
                    </div>

                    <div className="bg-white p-6 rounded-[32px] border border-gray-100 shadow-sm">
                      <div className="flex justify-between items-center mb-6">
                        <h2 className="text-xl font-bold tracking-tight text-gray-900">Live Team Attendance</h2>
                        <div className="relative w-64">
                          <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                          <Input
                            placeholder="Search employee..."
                            className="pl-10 h-10 rounded-xl border-gray-200 shadow-none bg-gray-50 focus:bg-white focus:ring-red-500"
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                          />
                        </div>
                      </div>

                      <div className="overflow-x-auto">
                        <table className="w-full text-sm text-left whitespace-nowrap">
                          <thead className="bg-gray-50/80 text-gray-500 uppercase font-bold text-[11px] tracking-wider rounded-xl">
                            <tr>
                              <th className="px-4 py-4 rounded-l-xl">Employee</th>
                              <th className="px-4 py-4">Status</th>
                              <th className="px-4 py-4">Timeline</th>
                              <th className="px-4 py-4">Break Total</th>
                              <th className="px-4 py-4 text-right rounded-r-xl">Net Hrs</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-gray-50">
                            {filteredAdminAttendance.map((rec) => (
                              <tr key={rec.id} className="hover:bg-red-50/10 transition-colors group">
                                <td className="px-4 py-4">
                                  <div className="flex items-center gap-3">
                                    <div className="w-10 h-10 rounded-[12px] bg-gradient-to-br from-red-100 to-red-50 flex items-center justify-center border border-red-100">
                                      <UserIcon className="w-5 h-5 text-red-600" />
                                    </div>
                                    <div>
                                      <span className="font-bold text-gray-900 block">{rec.user_name}</span>
                                      <span className="text-xs text-gray-400 font-medium block">{format(new Date(rec.date), 'MMM dd, yyyy')}</span>
                                    </div>
                                  </div>
                                </td>
                                <td className="px-4 py-4">
                                  {rec.status === 'checked_in' && <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-bold bg-green-50 text-green-700 border border-green-200"><div className="w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse"/> Active</span>}
                                  {rec.status === 'present' && <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-bold bg-gray-50 text-gray-600 border border-gray-200">Completed</span>}
                                  {rec.status === 'not_checked_in' && <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-bold bg-red-50 text-red-600 border border-red-200">Absent</span>}
                                  {rec.status === 'on_break' && <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-bold bg-orange-50 text-orange-700 border border-orange-200"><Coffee className="w-3 h-3" /> Break</span>}
                                </td>
                                <td className="px-4 py-4">
                                  <div className="flex items-center gap-2 text-xs font-medium text-gray-600">
                                    <span className="px-2 py-1 bg-gray-50 rounded-md border border-gray-100">{rec.check_in_time ? format(new Date(rec.check_in_time), "hh:mm a") : "—"}</span>
                                    <span className="text-gray-300">→</span>
                                    <span className="px-2 py-1 bg-gray-50 rounded-md border border-gray-100">{rec.check_out_time ? format(new Date(rec.check_out_time), "hh:mm a") : "—"}</span>
                                  </div>
                                </td>
                                <td className="px-4 py-4 font-bold text-orange-600">
                                  {rec.total_break_duration ? `${Math.floor(rec.total_break_duration / 60)}m` : "0m"}
                                </td>
                                <td className="px-4 py-4 text-right">
                                  <span className="font-bold text-red-600 px-3 py-1 bg-red-50 rounded-lg">{rec.total_hours ? `${rec.total_hours}h` : "—"}</span>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  </motion.div>
                </AnimatePresence>
              </TabsContent>
            )}
          </Tabs>
        </div>
      </div>

      <Dialog open={showWellDone} onOpenChange={setShowWellDone}>
        <DialogContent className="sm:max-w-md text-center py-12 rounded-[2rem] bg-gradient-to-b from-white to-red-50 border border-red-100 shadow-2xl">
          <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: "spring", bounce: 0.5 }}>
            <div className="mx-auto w-24 h-24 bg-red-600 rounded-full flex items-center justify-center shadow-[0_0_40px_rgba(220,38,38,0.4)] mb-6">
               <Target className="w-10 h-10 text-white" />
            </div>
          </motion.div>
          <DialogTitle className="text-3xl font-black text-gray-900 mb-2">Great work today!</DialogTitle>
          <p className="text-gray-500 font-medium text-lg mb-8">
            Your shift is complete. Thank you for your effort and dedication. See you tomorrow!
          </p>
          <DialogFooter className="sm:justify-center">
            <Button onClick={() => setShowWellDone(false)} className="w-full sm:w-auto px-12 h-14 rounded-2xl bg-red-600 hover:bg-red-700 text-white font-bold text-lg shadow-xl shrink-0 transition-transform active:scale-95">
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default AttendancePage;
