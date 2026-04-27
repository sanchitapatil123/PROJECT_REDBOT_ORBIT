import { useState, useEffect } from "react";
import { useAuth } from "@/hooks/useAuth";
import axios from "axios";
import { format } from "date-fns";
import { 
  CheckCircle2, XCircle, Clock, Filter, Search, 
  User, Calendar, FileText, ArrowRightLeft, LogOut, Info, AlertTriangle, MessageCircle, Receipt
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { motion, AnimatePresence } from "framer-motion";

const SOCKET_URL = "http://localhost:5000";

interface ApprovalRequest {
  id: string;
  requester_id: string;
  requester_name: string;
  type: 'leave' | 'attendance_correction' | 'task_quit' | 'task_switch' | 'extra_time' | 'shift_change';
  reference_id: string;
  status: 'pending' | 'approved' | 'rejected';
  details: any;
  created_at: string;
}

const ApprovalsPage = () => {
  const { token, role } = useAuth();
  const [approvals, setApprovals] = useState<ApprovalRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [decisionMessages, setDecisionMessages] = useState<Record<string, string>>({});

  const fetchData = async () => {
    try {
      setLoading(true);
      const res = await axios.get(`${SOCKET_URL}/api/approvals`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setApprovals(res.data);
    } catch (err) {
      toast.error("Failed to load approvals queue");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (token) fetchData();
  }, [token]);

  const handleProcess = async (id: string, status: 'approved' | 'rejected', reason?: string) => {
    try {
      await axios.post(`${SOCKET_URL}/api/approvals/${id}/process`, {
        status,
        rejection_reason: reason
      }, {
        headers: { Authorization: `Bearer ${token}` }
      });
      toast.success(`Request ${status} successfully`);
      fetchData();
    } catch (err) {
      toast.error("Processing failed");
    }
  };

  const getTypeIcon = (type: string) => {
    switch (type) {
      case 'leave': return <Calendar className="w-5 h-5 text-blue-500" />;
      case 'attendance_correction': return <Clock className="w-5 h-5 text-orange-500" />;
      case 'task_quit': return <XCircle className="w-5 h-5 text-red-500" />;
      case 'task_switch': return <ArrowRightLeft className="w-5 h-5 text-purple-500" />;
      case 'expense': return <Receipt className="w-5 h-5 text-emerald-500" />;
      default: return <FileText className="w-5 h-5 text-gray-500" />;
    }
  };

  const filteredApprovals = approvals.filter(a => {
    const matchesFilter = filter === "all" ? true : a.status === filter;
    const matchesSearch = a.requester_name.toLowerCase().includes(search.toLowerCase()) || 
                          a.type.toLowerCase().includes(search.toLowerCase());
    return matchesFilter && matchesSearch;
  });

  return (
    <div className="space-y-8 p-6 max-w-[1400px] mx-auto animate-in fade-in duration-700">
      {/* Header Section */}
      <div className="relative p-10 bg-white dark:bg-gray-100 rounded-[40px] border border-gray-100 dark:border-white/5 shadow-2xl overflow-hidden">
        <div className="absolute top-0 right-0 w-[400px] h-[400px] bg-red-600/5 blur-[100px] -z-10 rounded-full" />
        <div className="flex flex-col md:flex-row justify-between items-center gap-6 relative z-10">
          <div className="flex items-center gap-6">
            <div className="p-4 bg-red-600 rounded-2xl shadow-xl shadow-red-600/30">
              <CheckCircle2 className="w-8 h-8 text-white" />
            </div>
            <div>
              <h1 className="text-3xl font-black text-gray-900 dark:text-white tracking-tighter uppercase ">Control Center</h1>
              <p className="text-[10px] font-black text-red-600/60 uppercase tracking-[0.4em] mt-1">Unified Operational Approvals Engine</p>
            </div>
          </div>
          <div className="flex items-center gap-4 bg-gray-50 dark:bg-white/5 p-2 rounded-2xl border border-gray-100 dark:border-white/5">
             <Button 
                variant={filter === "all" ? "default" : "ghost"} 
                onClick={() => setFilter("all")}
                className={`rounded-xl px-6 h-12 font-black text-[10px] uppercase tracking-widest ${filter === "all" ? "bg-red-600 text-white" : ""}`}
             >All</Button>
             <Button 
                variant={filter === "pending" ? "default" : "ghost"} 
                onClick={() => setFilter("pending")}
                className={`rounded-xl px-6 h-12 font-black text-[10px] uppercase tracking-widest ${filter === "pending" ? "bg-red-600 text-white" : ""}`}
             >Pending</Button>
             <Button 
                variant={filter === "approved" ? "default" : "ghost"} 
                onClick={() => setFilter("approved")}
                className={`rounded-xl px-6 h-12 font-black text-[10px] uppercase tracking-widest ${filter === "approved" ? "bg-red-600 text-white" : ""}`}
             >Approved</Button>
          </div>
        </div>
      </div>

      {/* Main Queue */}
      <div className="grid grid-cols-1 gap-6">
        <AnimatePresence mode="popLayout">
          {filteredApprovals.map((req, index) => (
            <motion.div 
              key={req.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95 }}
              transition={{ delay: index * 0.05 }}
              className={`group bg-white-premium p-8 rounded-[35px] border border-border flex flex-col xl:flex-row items-center justify-between gap-8 transition-all hover:bg-white dark:hover:bg-[#0c0c0c] hover:shadow-2xl hover:border-red-600/20`}
            >
              <div className="flex flex-col lg:flex-row items-center gap-8 flex-1">
                {/* User Info */}
                <div className="flex items-center gap-5 min-w-[250px]">
                  <div className="w-14 h-14 rounded-2xl bg-gray-100 dark:bg-white/5 flex items-center justify-center border border-border group-hover:bg-red-600 group-hover:border-red-600 transition-colors duration-500">
                    <User className="w-6 h-6 text-gray-400 group-hover:text-white" />
                  </div>
                  <div>
                    <h4 className="text-sm font-black text-foreground uppercase tracking-tight">{req.requester_name}</h4>
                    <p className="text-[10px] text-muted-foreground font-bold uppercase tracking-widest">{format(new Date(req.created_at), "MMM dd, hh:mm a")}</p>
                  </div>
                </div>

                {/* Request Type Badge */}
                <div className="px-5 py-2 rounded-full bg-foreground/5 border border-border flex items-center gap-3">
                  {getTypeIcon(req.type)}
                  <span className="text-[10px] font-black uppercase tracking-widest text-foreground">{req.type.replace('_', ' ')}</span>
                </div>

                {/* Details Breakdown */}
                <div className="flex-1 space-y-4">
                  <div className="text-sm bg-gray-50 dark:bg-white/[0.02] p-4 rounded-2xl border border-dashed border-border group-hover:border-red-600/30 transition-colors">
                    <div className="flex items-center gap-3 mb-1 text-red-600">
                      <Info className="w-3.5 h-3.5" />
                      <span className="text-[9px] font-black uppercase tracking-[0.2em]">Context Protocol</span>
                    </div>
                    <p className="text-xs font-medium text-muted-foreground  leading-relaxed">
                      {req.type === 'leave' && `Requested ${req.details?.leaveType} leave from ${req.details?.startDate} to ${req.details?.endDate}. Reason: ${req.details?.reason || 'None'}`}
                      {req.type === 'attendance_correction' && `Correction needed for session on ${req.details?.attendanceId.substring(0,8)}... Reason: ${req.details?.reason || 'None'}`}
                      {(req.type === 'task_quit' || req.type === 'task_switch') && (
                        <>
                          Wants to {req.type === 'task_quit' ? 'quit' : 'switch'} task: <span className="text-foreground font-black">"{req.details?.taskTitle}"</span>
                          <div className="mt-2 pt-2 border-t border-border/50 bg-black/5 dark:bg-white/5 p-2 rounded-lg  text-[11px] text-foreground/80">
                            " {req.details?.reason || 'No specific reason provided.'} "
                          </div>
                        </>
                      )}
                      {req.type === 'expense' && (
                        <>
                          Requested fiscal reimbursement of <span className="text-emerald-600 font-black">₹{req.details?.amount}</span> for <span className="text-foreground font-black">{req.details?.title}</span>.
                          <div className="mt-2 grid grid-cols-2 gap-2 text-[10px] uppercase font-black tracking-widest text-muted-foreground">
                            <div className="bg-foreground/5 p-2 rounded-lg">Category: {req.details?.category}</div>
                            <div className="bg-foreground/5 p-2 rounded-lg">Date: {req.details?.date}</div>
                          </div>
                        </>
                      )}
                    </p>
                  </div>

                  {req.status === 'pending' && (
                    <div className="relative">
                      <textarea 
                        className="w-full h-20 bg-foreground/[0.03] border border-border rounded-xl p-3 text-[10px] font-bold uppercase tracking-widest outline-none focus:border-red-600/50 transition-all resize-none placeholder:opacity-50"
                        placeholder="Type final decision message or refusal rationale..."
                        value={decisionMessages[req.id] || ""}
                        onChange={(e) => setDecisionMessages({...decisionMessages, [req.id]: e.target.value})}
                      />
                    </div>
                  )}
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex items-center gap-4">
                <Button 
                  variant="outline"
                  size="icon"
                  className="h-14 w-14 rounded-2xl bg-white-premium border-white/20 hover:bg-white/10 text-foreground group-hover:text-red-600 transition-all duration-300"
                  onClick={() => {
                    window.dispatchEvent(new CustomEvent('open-chat', { 
                      detail: { id: req.requester_id, full_name: req.requester_name } 
                    }));
                  }}
                >
                  <MessageCircle className="w-5 h-5" />
                </Button>

                {req.status === 'pending' ? (
                  <>
                    <Button 
                      onClick={() => handleProcess(req.id, 'rejected', decisionMessages[req.id] || 'Declined by Protocol')}
                      variant="ghost" 
                      className="h-14 rounded-2xl font-black uppercase text-[10px] tracking-widest hover:bg-neutral-900 hover:text-white dark:hover:bg-white dark:hover:text-black transition-all active:scale-95"
                    >
                      Decline
                    </Button>
                    <Button 
                      onClick={() => handleProcess(req.id, 'approved', decisionMessages[req.id])}
                      className="h-14 px-10 rounded-2xl bg-red-600 text-white font-black uppercase text-[10px] tracking-widest shadow-lg shadow-red-600/30 hover:bg-neutral-900 transition-all active:scale-95"
                    >
                      Authorize
                    </Button>
                  </>
                ) : (
                  <div className={`px-8 py-3 rounded-2xl font-black text-[10px] uppercase tracking-widest flex items-center gap-3 ${req.status === 'approved' ? 'bg-green-500/10 text-green-500 border border-green-500/20' : 'bg-red-500/10 text-red-500 border border-red-500/20'}`}>
                    {req.status === 'approved' ? <CheckCircle2 className="w-4 h-4" /> : <XCircle className="w-4 h-4" />}
                    {req.status}
                  </div>
                )}
              </div>
            </motion.div>
          ))}
          {filteredApprovals.length === 0 && !loading && (
            <div className="py-20 text-center space-y-4 bg-white p-10 rounded-[40px] border border-dashed border-border shadow-inner">
               <CheckCircle2 className="w-16 h-16 text-gray-200 mx-auto" />
               <h3 className="text-xl font-black uppercase  tracking-tighter text-gray-400">Queue Purged</h3>
               <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">No pending protocols require authorization.</p>
            </div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
};

export default ApprovalsPage;
