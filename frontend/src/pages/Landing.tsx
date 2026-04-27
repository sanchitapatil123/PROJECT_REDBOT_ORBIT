import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useNavigate } from "react-router-dom";
import { 
  Compass, Info, Ticket, Zap, ArrowRight, 
  ShieldAlert, UserCog, UserCheck, GraduationCap, ChevronRight
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import redBotLogo from "@/assets/redbot-logo.webp";

const ROLES = [
  { id: 'admin', label: 'Admin Panel', icon: ShieldAlert, color: 'text-red-600', desc: 'Central Command & Fleet Oversight' },
  { id: 'team_leader', label: 'Team Leader', icon: UserCog, color: 'text-white', desc: 'Squad Management & Tactical Coordination' },
  { id: 'senior', label: 'Senior Tier', icon: UserCheck, color: 'text-red-500', desc: 'Advanced Technical Operations' },
  { id: 'junior', label: 'Junior Tier', icon: GraduationCap, color: 'text-neutral-400', desc: 'Operational Support & Unit Development' },
  { id: 'intern', label: 'Internship', icon: Compass, color: 'text-neutral-500', desc: 'Training & System Integration' },
];

const Landing = () => {
  const navigate = useNavigate();
  const [showRoles, setShowRoles] = useState(false);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.5 }}
      className="relative min-h-screen flex items-center justify-center overflow-hidden bg-black font-outfit"
    >
      {/* Background Grid */}
      <div className="absolute inset-0 opacity-[0.05]" style={{
        backgroundImage: `linear-gradient(rgba(255,255,255,0.1) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.1) 1px, transparent 1px)`,
        backgroundSize: '50px 50px'
      }} />

      <div className="relative z-10 w-full max-w-6xl px-6 py-20 flex flex-col items-center">
        <AnimatePresence mode="wait">
          {!showRoles ? (
            <motion.div
              key="hero"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="text-center"
            >
              <motion.div
                initial={{ scale: 0.8, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                className="mb-12 relative inline-block"
              >
                <div className="absolute inset-[-20px] bg-red-600/20 blur-[60px] rounded-full animate-pulse" />
                <img src={redBotLogo} alt="Logo" className="w-48 h-48 object-contain relative z-10" />
              </motion.div>

              <div className="flex flex-col items-center mb-6">
                <h1 className="text-7xl md:text-9xl font-black tracking-tighter uppercase leading-none">
                  <span className="text-white">RED</span><span className="text-white/90">BOT</span>
                </h1>
                <span className="text-2xl md:text-4xl font-black text-red-600 tracking-[0.4em] uppercase mt-2">ORBIT</span>
              </div>
              
              <p className="text-neutral-500 text-sm md:text-base font-black tracking-[0.6em] uppercase mb-16">
                Next-Gen Tactical HRMS Ecosystem
              </p>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 max-w-4xl mx-auto">
                <Button 
                  onClick={() => setShowRoles(true)}
                  className="group h-24 bg-red-600 hover:bg-red-700 text-white rounded-[32px] border-none shadow-2xl shadow-red-600/20 transition-all duration-500"
                >
                  <div className="flex flex-col items-center gap-1">
                    <span className="text-[10px] font-black tracking-widest uppercase opacity-60">Strategic Entry</span>
                    <div className="flex items-center gap-3">
                      <GraduationCap className="w-6 h-6" />
                      <span className="text-xl font-black uppercase tracking-tight">Upskill</span>
                    </div>
                  </div>
                </Button>

                <Button 
                  onClick={() => navigate('/about-hub')}
                  className="h-24 bg-white/5 hover:bg-white/10 text-white rounded-[32px] border border-white/10 backdrop-blur-xl transition-all"
                >
                  <div className="flex flex-col items-center gap-1">
                    <span className="text-[10px] font-black tracking-widest uppercase opacity-40">Intelligence</span>
                    <div className="flex items-center gap-3">
                      <Info className="w-5 h-5 text-red-600" />
                      <span className="text-lg font-black uppercase tracking-tight">About</span>
                    </div>
                  </div>
                </Button>

                <Button 
                  onClick={() => navigate('/events-hub')}
                  className="h-24 bg-white/5 hover:bg-white/10 text-white rounded-[32px] border border-white/10 backdrop-blur-xl transition-all"
                >
                  <div className="flex flex-col items-center gap-1">
                    <span className="text-[10px] font-black tracking-widest uppercase opacity-40">Operational</span>
                    <div className="flex items-center gap-3">
                      <Ticket className="w-5 h-5 text-red-600" />
                      <span className="text-lg font-black uppercase tracking-tight">Events</span>
                    </div>
                  </div>
                </Button>

                <Button 
                  onClick={() => navigate('/movements-hub')}
                  className="h-24 bg-white/5 hover:bg-white/10 text-white rounded-[32px] border border-white/10 backdrop-blur-xl transition-all"
                >
                  <div className="flex flex-col items-center gap-1">
                    <span className="text-[10px] font-black tracking-widest uppercase opacity-40">System Flow</span>
                    <div className="flex items-center gap-3">
                      <Zap className="w-5 h-5 text-red-600" />
                      <span className="text-lg font-black uppercase tracking-tight">Movement</span>
                    </div>
                  </div>
                </Button>
              </div>
            </motion.div>
          ) : (
            <motion.div
              key="roles"
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              className="w-full max-w-4xl"
            >
              <div className="text-center mb-16">
                <button 
                  onClick={() => setShowRoles(false)}
                  className="mb-8 text-neutral-500 hover:text-red-600 flex items-center gap-2 mx-auto text-[10px] font-black uppercase tracking-widest transition-colors"
                >
                  <ChevronRight className="w-4 h-4 rotate-180" /> Back to Terminal
                </button>
                <h2 className="text-5xl font-black text-white tracking-tighter uppercase mb-4">
                  Select <span className="text-red-600">Operational Tier</span>
                </h2>
                <p className="text-neutral-500 text-[10px] font-black tracking-[0.4em] uppercase">
                  Authorization required for system synchronization
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {ROLES.map((role, i) => (
                  <motion.button
                    key={role.id}
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: i * 0.1 }}
                    onClick={() => navigate(`/login?role=${role.id}`)}
                    className="group flex items-center justify-between p-8 bg-white/5 hover:bg-red-600/10 border border-white/10 hover:border-red-600/30 rounded-[40px] transition-all duration-500 text-left relative overflow-hidden"
                  >
                    <div className="flex items-center gap-6 relative z-10">
                      <div className={cn("p-4 rounded-2xl bg-white/5 border border-white/10 group-hover:bg-red-600 group-hover:text-white transition-all", role.color)}>
                        <role.icon className="w-8 h-8" />
                      </div>
                      <div>
                        <h3 className="text-xl font-black text-white uppercase tracking-tight mb-1 group-hover:text-red-600 transition-colors">
                          {role.label}
                        </h3>
                        <p className="text-[9px] font-bold text-neutral-500 uppercase tracking-widest">{role.desc}</p>
                      </div>
                    </div>
                    <ArrowRight className="w-6 h-6 text-neutral-800 group-hover:text-red-600 group-hover:translate-x-2 transition-all" />
                    <div className="absolute top-0 right-0 p-8 opacity-0 group-hover:opacity-[0.03] transition-opacity">
                      <role.icon className="w-32 h-32" />
                    </div>
                  </motion.button>
                ))}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Footer Intel */}
      <div className="absolute bottom-12 left-12 flex flex-col gap-1">
        <span className="text-[10px] font-black text-red-600 uppercase tracking-widest">System Status</span>
        <span className="text-[8px] font-bold text-neutral-600 uppercase tracking-widest flex items-center gap-2">
          <div className="w-1.5 h-1.5 rounded-full bg-green-500 shadow-[0_0_8px_rgba(34,197,94,0.5)]" /> All Nodes Operational
        </span>
      </div>

      <div className="absolute bottom-12 right-12 text-right flex flex-col gap-1">
        <span className="text-[10px] font-black text-neutral-700 uppercase tracking-widest">v2.0 Orbit Engine</span>
        <span className="text-[8px] font-bold text-neutral-800 uppercase tracking-widest">© 2026 RedBot Innovations</span>
      </div>
    </motion.div>
  );
};

export default Landing;
