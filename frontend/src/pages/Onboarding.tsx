import { useState } from "react";
import { motion } from "framer-motion";
import { useNavigate } from "react-router-dom";
import { User, Users, Shield, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import redBotLogo from "@/assets/redbot-logo.webp";

import PublicHeader from "@/components/PublicHeader";

const roles = [
  { id: "intern", label: "INTERNS", icon: User },
  { id: "junior", label: "JUNIOR EMPLOYEE", icon: User },
  { id: "senior", label: "SENIOR EMPLOYEE", icon: User },
  { id: "admin", label: "ADMIN", icon: Shield },
  { id: "team_leader", label: "TEAM LEADER", icon: Users },
];

const Onboarding = () => {
  const navigate = useNavigate();
  const [selectedRole, setSelectedRole] = useState<string | null>(null);

  const handleContinue = () => {
    if (selectedRole) {
      navigate(`/login?role=${selectedRole}`);
    }
  };

  return (
    <div className="auth-container font-outfit">
      {/* Header removed as per user request */}
      <style>{`
        .auth-container {
          min-height: 100vh;
          width: 100vw;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          background: black;
          overflow: hidden;
          position: relative;
        }

        #bgVideo {
          position: absolute;
          left: 0;
          top: 0;
          width: 100%;
          height: 100%;
          object-fit: cover;
          z-index: 0;
          pointer-events: none;
        }

        .overlay {
          position: absolute;
          width: 100%; height: 100%;
          background: radial-gradient(circle, rgba(0,0,0,0.1) 0%, rgba(0,0,0,0.4) 100%);
          z-index: 1;
        }

        .role-flex {
           display: flex;
           flex-direction: row;
           align-items: center;
           justify-content: center;
           gap: 32px;
           max-width: 100%;
           width: auto;
           padding: 20px;
           overflow-x: auto;
        }

        .role-card {
           background: rgba(255,255,255,0.02);
           backdrop-filter: blur(25px);
           border: 1px solid rgba(220, 38, 38, 0.2);
           border-radius: 24px;
           padding: 20px;
           width: 160px;
           height: 160px;
           display: flex;
           flex-direction: column;
           align-items: center;
           justify-content: center;
           gap: 12px;
           cursor: pointer;
           transition: all 0.4s cubic-bezier(0.34, 1.56, 0.64, 1);
           flex-shrink: 0;
        }

        .role-card:hover {
           border-color: rgba(220, 38, 38, 0.5);
           transform: translateY(-5px);
        }

        .role-card.active {
           border-color: #ffffff;
           background: rgba(255, 255, 255, 0.1);
           transform: scale(1.1) translateY(-5px);
           box-shadow: 0 0 40px rgba(255, 255, 255, 0.2);
           z-index: 20;
        }
      `}</style>

      <video id="bgVideo" autoPlay muted loop playsInline>
        <source src="https://v1.pinimg.com/videos/mc/720p/47/45/ed/4745ed0eec38a43cea86f373a08d179e.mp4" type="video/mp4" />
      </video>
      <div className="overlay" />

      <div className="relative z-10 w-full flex flex-col items-center px-6">
        {/* Heading Section Removed */}

        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="w-full flex flex-col items-center"
        >
          <div className="role-flex scrollbar-hide">
            {roles.map((role) => (
              <div
                key={role.id}
                className={`role-card ${selectedRole === role.id ? "active" : ""}`}
                onClick={() => setSelectedRole(role.id)}
              >
                <div className={`w-10 h-10 rounded-xl flex items-center justify-center transition-colors ${selectedRole === role.id ? "bg-red-600 text-white" : "bg-white/10 text-white"}`}>
                   <role.icon size={18} />
                </div>
                <span className={`text-[9px] font-black uppercase tracking-widest text-center ${selectedRole === role.id ? "text-white" : "text-white/80"}`}>
                  {role.label}
                </span>
              </div>
            ))}
          </div>

          <div className="mt-10 flex flex-col items-center gap-6">
            <Button
              disabled={!selectedRole}
              onClick={handleContinue}
              className="h-14 px-12 bg-red-600 hover:bg-red-700 text-white rounded-2xl font-black uppercase tracking-[0.3em] shadow-xl shadow-red-500/20 text-[10px] transition-all active:scale-95"
            >
              Initialize Panel Login <ArrowRight className="ml-3 w-4 h-4" />
            </Button>
            
            <button
               onClick={() => navigate("/")}
               className="text-[9px] font-black text-white/60 hover:text-white uppercase tracking-widest transition-colors"
             >
               Return to Orbit
             </button>
          </div>
        </motion.div>
      </div>

      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 0.3 }}
        className="absolute bottom-8 text-[9px] font-black tracking-[1em] text-white uppercase"
      >
        RB-S8.ORBIT-GATEWAY
      </motion.div>
    </div>
  );
};

export default Onboarding;
