import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { 
  CalendarDays, MapPin, Clock, 
  Users, Ticket, Bell, Sparkles, Activity, Plus, X, Check,
  BarChart3, Send, Trophy
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/useAuth";
import axios from "axios";
import { API_BASE, SOCKET_URL } from "@/config";
import { toast } from "sonner";
import io from "socket.io-client";

const EventsPage = () => {
  const { token, user, role } = useAuth();
  const [events, setEvents] = useState<any[]>([]);
  const [polls, setPolls] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);
  const [formData, setFormData] = useState({
    title: '',
    type: 'meeting',
    event_date: '',
    total_budget: '',
    description: ''
  });

  const isAdmin = role === 'admin' || role === 'team_leader';

  const fetchData = async () => {
    try {
      const config = { headers: { Authorization: `Bearer ${token}` } };
      const [evRes, pollRes] = await Promise.all([
        axios.get(`${API_BASE}/events`, config),
        axios.get(`${API_BASE}/events/polls?user_id=${user?.id}`, config)
      ]);

      if (evRes.data.success) setEvents(evRes.data.events);
      if (pollRes.data.success) setPolls(pollRes.data.polls);
    } catch (err) {
      console.error("Failed to fetch data:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
    const socket = io(SOCKET_URL);
    socket.on('event_update', fetchData);
    socket.on('poll_update', fetchData);
    return () => { socket.disconnect(); };
  }, [token, user?.id]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await axios.post(`${API_BASE}/events`, {
        ...formData,
        created_by: user?.id
      }, { headers: { Authorization: `Bearer ${token}` } });

      if (res.data.success) {
        toast.success("Mission registered in the neural link.");
        setShowCreate(false);
        setFormData({ title: '', type: 'meeting', event_date: '', total_budget: '', description: '' });
        fetchData();
      }
    } catch (err) {
      toast.error("Handshake failed. Mission aborted.");
    }
  };

  const handleVote = async (pollId: number, optionId: number) => {
    try {
      const res = await axios.post(`${API_BASE}/events/polls/vote`, {
        poll_id: pollId,
        option_id: optionId,
        user_id: user?.id
      }, { headers: { Authorization: `Bearer ${token}` } });

      if (res.data.success) {
        toast.success("Vote synchronized.");
        fetchData();
      }
    } catch (err) {
      toast.error("Signal interference. Vote not recorded.");
    }
  };

  return (
    <div className="flex-1 w-full h-full bg-black relative overflow-y-auto p-8 font-outfit custom-scrollbar">
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[800px] bg-red-600/5 blur-[120px] rounded-full pointer-events-none" />

      <div className="flex justify-between items-start mb-12">
        <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }}>
          <div className="inline-flex items-center gap-3 px-4 py-1.5 rounded-full bg-red-600/10 border border-red-600/20 mb-6">
            <Activity className="w-3.5 h-3.5 text-red-600" />
            <span className="text-[10px] font-black text-red-500 uppercase tracking-widest">Tactical Engagement Matrix</span>
          </div>
          <h1 className="text-4xl font-black tracking-tighter uppercase mb-2 text-white">
             Mission <span className="text-red-600">Events Hub</span>
          </h1>
          <p className="text-neutral-500 uppercase tracking-[0.4em] text-[9px] font-bold">Orbital Intelligence Gathering & Fleet Coordination</p>
        </motion.div>

        {isAdmin && (
          <Button 
            onClick={() => setShowCreate(true)}
            className="bg-red-600 hover:bg-red-700 text-white rounded-2xl h-14 px-8 font-black uppercase tracking-widest text-[10px] shadow-lg shadow-red-600/20 gap-3"
          >
            <Plus className="w-4 h-4" /> Initiate Mission
          </Button>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
        <div className="lg:col-span-3 space-y-12">
          <section>
            <div className="flex items-center gap-4 mb-8">
              <CalendarDays className="w-5 h-5 text-red-600" />
              <h2 className="text-sm font-black uppercase tracking-[0.3em] text-white/40">Active Deployments</h2>
            </div>

            {loading ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {[1, 2].map(i => (
                  <div key={i} className="h-80 bg-white/[0.03] rounded-[2.5rem] animate-pulse border border-white/10" />
                ))}
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {events.map((event, i) => (
                  <motion.div
                    key={event.id}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: i * 0.1 }}
                    className="bg-white/[0.03] backdrop-blur-3xl border border-white/10 rounded-[2.5rem] p-8 flex flex-col justify-between group hover:border-red-600/40 transition-all relative overflow-hidden"
                  >
                    <div className="absolute top-0 right-0 p-8 opacity-0 group-hover:opacity-[0.03] transition-opacity">
                        <CalendarDays className="w-32 h-32 text-red-600" />
                    </div>

                    <div>
                      <div className="flex justify-between items-start mb-8">
                        <div className="w-12 h-12 rounded-2xl bg-red-600 p-3 flex items-center justify-center shadow-lg shadow-red-600/20">
                          <CalendarDays className="w-full h-full text-white" />
                        </div>
                        <span className="px-4 py-1.5 rounded-lg bg-white/5 border border-white/10 text-[9px] font-black uppercase tracking-widest text-white/80">
                          {event.type}
                        </span>
                      </div>
                      <h3 className="text-2xl font-black text-white uppercase tracking-tighter mb-4 leading-[0.9] group-hover:text-red-600 transition-colors">
                        {event.title}
                      </h3>
                      <p className="text-xs text-neutral-500 leading-relaxed mb-8 line-clamp-2">
                        {event.description}
                      </p>
                      <div className="grid grid-cols-2 gap-4 mb-8">
                        <div className="flex items-center gap-3 text-neutral-400">
                          <Clock className="w-3.5 h-3.5 text-red-600" />
                          <span className="text-[10px] font-bold uppercase tracking-widest">{new Date(event.event_date).toLocaleDateString()}</span>
                        </div>
                        <div className="flex items-center gap-3 text-neutral-400">
                          <Trophy className="w-3.5 h-3.5 text-red-600" />
                          <span className="text-[10px] font-bold uppercase tracking-widest">Budget: ₹{event.total_budget}</span>
                        </div>
                      </div>
                    </div>

                    <Button className="w-full h-12 bg-white/5 text-white hover:bg-red-600 transition-all rounded-xl font-black uppercase tracking-[0.2em] text-[9px] border border-white/10">
                       Acknowledge Protocol <Check className="ml-2 w-3.5 h-3.5" />
                    </Button>
                  </motion.div>
                ))}
                {events.length === 0 && (
                  <div className="col-span-full py-20 text-center bg-white/[0.02] border border-dashed border-white/10 rounded-[2.5rem]">
                     <Sparkles className="w-10 h-10 text-red-600 mx-auto mb-4 opacity-20" />
                     <p className="text-neutral-500 font-bold uppercase tracking-widest text-xs">No active missions scheduled</p>
                  </div>
                )}
              </div>
            )}
          </section>
        </div>

        <div className="space-y-8">
          <section>
            <div className="flex items-center gap-4 mb-8">
              <BarChart3 className="w-5 h-5 text-red-600" />
              <h2 className="text-sm font-black uppercase tracking-[0.3em] text-white/40">Neural Polls</h2>
            </div>

            <div className="space-y-4">
              {polls.map((poll) => (
                <motion.div 
                  key={poll.id}
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  className="bg-white/[0.02] border border-white/5 rounded-3xl p-6"
                >
                  <h4 className="text-xs font-black uppercase tracking-widest text-white mb-6 leading-relaxed">
                    {poll.question}
                  </h4>
                  <div className="space-y-3">
                    {poll.options.map((opt: any) => (
                      <button
                        key={opt.id}
                        onClick={() => handleVote(poll.id, opt.id)}
                        className={cn(
                          "w-full p-4 rounded-xl text-left transition-all border group relative overflow-hidden",
                          opt.my_vote 
                            ? "bg-red-600/20 border-red-600/50" 
                            : "bg-white/5 border-white/5 hover:border-white/20"
                        )}
                      >
                        <div className="flex justify-between items-center relative z-10">
                          <span className="text-[10px] font-bold uppercase tracking-widest text-white/80">{opt.option_text}</span>
                          <span className="text-[10px] font-black text-red-600">{opt.vote_count}</span>
                        </div>
                      </button>
                    ))}
                  </div>
                </motion.div>
              ))}
              {polls.length === 0 && (
                <div className="p-10 text-center border border-dashed border-white/5 rounded-3xl opacity-40">
                  <p className="text-[9px] font-bold uppercase tracking-widest">No active polls</p>
                </div>
              )}
            </div>
          </section>
        </div>
      </div>

      <AnimatePresence>
        {showCreate && (
          <div className="fixed inset-0 z-[200] flex items-center justify-center p-6">
            <motion.div 
              initial={{ opacity: 0 }} 
              animate={{ opacity: 1 }} 
              exit={{ opacity: 0 }}
              onClick={() => setShowCreate(false)}
              className="absolute inset-0 bg-black/90 backdrop-blur-xl" 
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="w-full max-w-xl bg-[#0A0A0A] border border-white/10 rounded-[3rem] p-12 relative z-10 shadow-2xl"
            >
              <button onClick={() => setShowCreate(false)} className="absolute top-8 right-8 text-neutral-500 hover:text-white transition-colors">
                <X className="w-6 h-6" />
              </button>

              <h2 className="text-3xl font-black uppercase tracking-tighter text-white mb-2">Initiate <span className="text-red-600">Mission</span></h2>
              <p className="text-[10px] font-bold text-neutral-500 uppercase tracking-[0.3em] mb-10">Register a new engagement protocol</p>

              <form onSubmit={handleCreate} className="space-y-6">
                <div>
                  <label className="text-[9px] font-black uppercase tracking-widest text-white/40 block mb-2 ml-1">Mission Title</label>
                  <input 
                    required
                    value={formData.title}
                    onChange={(e) => setFormData({...formData, title: e.target.value})}
                    placeholder="Enter mission objective..."
                    className="w-full h-14 bg-white/5 border border-white/10 rounded-2xl px-6 text-sm text-white focus:outline-none focus:border-red-600/50 transition-all"
                  />
                </div>

                <div className="grid grid-cols-2 gap-6">
                  <div>
                    <label className="text-[9px] font-black uppercase tracking-widest text-white/40 block mb-2 ml-1">Protocol Type</label>
                    <select 
                      value={formData.type}
                      onChange={(e) => setFormData({...formData, type: e.target.value})}
                      className="w-full h-14 bg-white/5 border border-white/10 rounded-2xl px-6 text-sm text-white focus:outline-none focus:border-red-600/50 appearance-none"
                    >
                      <option value="meeting" className="bg-[#0A0A0A]">Meeting</option>
                      <option value="party" className="bg-[#0A0A0A]">Social</option>
                      <option value="fest" className="bg-[#0A0A0A]">Festival</option>
                      <option value="farewell" className="bg-[#0A0A0A]">Farewell</option>
                    </select>
                  </div>
                  <div>
                    <label className="text-[9px] font-black uppercase tracking-widest text-white/40 block mb-2 ml-1">Deployment Date</label>
                    <input 
                      required
                      type="date"
                      value={formData.event_date}
                      onChange={(e) => setFormData({...formData, event_date: e.target.value})}
                      className="w-full h-14 bg-white/5 border border-white/10 rounded-2xl px-6 text-sm text-white focus:outline-none focus:border-red-600/50"
                    />
                  </div>
                </div>

                <div>
                  <label className="text-[9px] font-black uppercase tracking-widest text-white/40 block mb-2 ml-1">Operational Budget (₹)</label>
                  <input 
                    required
                    type="number"
                    value={formData.total_budget}
                    onChange={(e) => setFormData({...formData, total_budget: e.target.value})}
                    placeholder="0.00"
                    className="w-full h-14 bg-white/5 border border-white/10 rounded-2xl px-6 text-sm text-white focus:outline-none focus:border-red-600/50"
                  />
                </div>

                <div>
                  <label className="text-[9px] font-black uppercase tracking-widest text-white/40 block mb-2 ml-1">Briefing Content</label>
                  <textarea 
                    required
                    value={formData.description}
                    onChange={(e) => setFormData({...formData, description: e.target.value})}
                    placeholder="Provide tactical details..."
                    className="w-full h-32 bg-white/5 border border-white/10 rounded-2xl p-6 text-sm text-white focus:outline-none focus:border-red-600/50 resize-none"
                  />
                </div>

                <Button type="submit" className="w-full h-16 bg-red-600 hover:bg-red-700 text-white rounded-2xl font-black uppercase tracking-[0.3em] text-[11px] shadow-xl shadow-red-600/20 mt-4">
                  Commit Mission Protocol <Send className="ml-3 w-4 h-4" />
                </Button>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};

// Helper for class names
function cn(...classes: any[]) {
  return classes.filter(Boolean).join(' ');
}

export default EventsPage;
