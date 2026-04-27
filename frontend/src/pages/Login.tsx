import { useState, useEffect } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import axios from "axios";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/useAuth";
import redBotLogo from "@/assets/redbot-logo.webp";
import { API_BASE } from "@/config";

const Login = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const role = searchParams.get("role") || "junior";
  const { toast } = useToast();
  const { login, token: existingToken, user: existingUser } = useAuth();
  
  // Auto-redirect if already logged in AND the role matches
  useEffect(() => {
    if (existingToken && existingUser) {
      const verifiedRole = existingUser.role || "junior";
      if (verifiedRole === role) {
        const redirectTo = searchParams.get("redirect") || "home";
        navigate(`/${verifiedRole}/${redirectTo}`);
      }
    }
  }, [existingToken, existingUser, navigate, role, searchParams]);

  const [activeTab, setActiveTab] = useState("login");
  const [rememberMe, setRememberMe] = useState(false);

  // Login State
  const [loginUsername, setLoginUsername] = useState("");
  const [loginEmail, setLoginEmail] = useState("");
  const [loginRedbotId, setLoginRedbotId] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [loading, setLoading] = useState(false);

  // Register State
  const [regFullName, setRegFullName] = useState("");
  const [regEmail, setRegEmail] = useState("");
  const [regPassword, setRegPassword] = useState("");
  const [regContact, setRegContact] = useState("");
  const [regUserId, setRegUserId] = useState("");

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const sanitizedEmail = loginEmail.trim().toLowerCase();
      const sanitizedPassword = loginPassword.trim();

      console.log(`[AUTH] Attempting login for ${sanitizedEmail} with role hint: ${role}`);

      const res = await axios.post(`${API_BASE}/auth/login`, {
        email: sanitizedEmail,
        redbot_id: loginRedbotId.trim(),
        password: sanitizedPassword,
        full_name: loginUsername,
        role: role
      });
      
      const { token, user: authUser } = res.data;

      const userRes = await axios.get(`${API_BASE}/users/me`, {
        headers: { Authorization: `Bearer ${token}` }
      });

      const profileData = userRes.data;
      const verifiedRole = profileData.role?.role_name || authUser.role || role; 

      login(token, { ...authUser, ...profileData, role: verifiedRole });

      toast({ 
        title: "Access Granted", 
        description: `Welcome back, ${profileData.full_name || loginUsername}` 
      });
      
      const redirectTo = searchParams.get("redirect") || "home";
      navigate(`/${verifiedRole}/${redirectTo}`);
    } catch (err: any) {
      console.error("[LOGIN_ERROR]", err);
      let errorTitle = "Login Failed";
      let errorMsg = "Invalid credentials. Please try again.";

      if (!err.response) {
        errorTitle = "Server Offline";
        errorMsg = "Unable to connect to the tactical backend. Please ensure the server is running.";
      } else if (err.response.status === 401) {
        errorMsg = "Incorrect password or unauthorized access.";
      } else if (err.response.data?.error) {
        errorMsg = err.response.data.error;
      }

      toast({
        title: errorTitle,
        description: errorMsg,
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const sanitizedEmail = regEmail.trim().toLowerCase();
      await axios.post(`${API_BASE}/auth/register`, {
        email: sanitizedEmail,
        password: regPassword,
        full_name: regFullName,
        role: "junior"
      });

      toast({ 
        title: "Registration Successful", 
        description: "Your account has been created! You can now log in securely." 
      });

      setRegEmail("");
      setRegPassword("");
      setRegFullName("");
      setRegContact("");
      setRegUserId("");
      setActiveTab("login");
      setLoginEmail(sanitizedEmail);

    } catch (err: any) {
      console.error("[REGISTER_ERROR]", err);
      toast({
        title: "Registration Failed",
        description: err.response?.data?.error || "Unable to create your account.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="relative min-h-screen flex items-center justify-center overflow-hidden bg-black font-outfit selection:bg-red-500/30">
      {/* Background Video */}
      <div className="absolute inset-0 z-0">
        <div className="absolute inset-0 bg-black/20 z-10" />
        <video 
          autoPlay 
          muted 
          loop 
          playsInline
          className="w-full h-full object-cover"
        >
          <source src="https://v1.pinimg.com/videos/mc/720p/47/45/ed/4745ed0eec38a43cea86f373a08d179e.mp4" type="video/mp4" />
        </video>
      </div>

      <style>{`
        .glass-card {
          background: rgba(255, 255, 255, 0.03);
          backdrop-filter: blur(20px);
          border: 1px solid rgba(255, 255, 255, 0.1);
          box-shadow: 0 8px 32px 0 rgba(0, 0, 0, 0.8);
        }

        .glass-input {
          background: rgba(255, 255, 255, 0.05) !important;
          border: 1px solid rgba(255, 255, 255, 0.1) !important;
          color: white !important;
          backdrop-filter: blur(5px);
          transition: all 0.3s ease;
        }

        .glass-input:focus {
          border-color: #dc2626 !important;
          background: rgba(255, 255, 255, 0.08) !important;
          box-shadow: 0 0 15px rgba(220, 38, 38, 0.2);
        }

        .glass-btn {
          background: rgba(255, 255, 255, 0.9);
          backdrop-filter: blur(10px);
          color: #dc2626;
          font-weight: 900;
          letter-spacing: 2px;
          border: 1px solid rgba(255, 255, 255, 0.2);
          transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
          text-transform: uppercase;
        }

        .glass-btn:hover {
          background: white;
          transform: translateY(-2px);
          box-shadow: 0 0 30px rgba(255, 255, 255, 0.3);
        }

        .tabs-btn {
          position: relative;
          color: rgba(255, 255, 255, 0.5);
          transition: all 0.3s ease;
        }

        .tabs-btn.active {
          color: #dc2626;
        }

        .tabs-btn.active::after {
          content: '';
          position: absolute;
          bottom: -2px;
          left: 0;
          right: 0;
          height: 2px;
          background: #dc2626;
          box-shadow: 0 0 10px #dc2626;
        }

        .custom-switch {
          width: 44px;
          height: 22px;
          background: rgba(255, 255, 255, 0.1);
          border-radius: 20px;
          position: relative;
          cursor: pointer;
          border: 1px solid rgba(255, 255, 255, 0.1);
        }

        .custom-switch::before {
          content: '';
          position: absolute;
          width: 16px;
          height: 16px;
          background: white;
          border-radius: 50%;
          top: 2px;
          left: 2px;
          transition: 0.3s;
        }

        .custom-switch.active {
          background: #dc2626;
        }

        .custom-switch.active::before {
          transform: translateX(22px);
        }
      `}</style>

      <div className="relative z-20 w-full max-w-[480px] px-6">
        <div className="glass-card rounded-[2.5rem] p-10 md:p-12">
          {/* Logo Section */}
          <div className="flex flex-col items-center gap-4 mb-10">
            <div className="flex items-center gap-4">
              <img src={redBotLogo} alt="RedBot" className="w-16 h-16 object-contain" />
              <div className="flex flex-col">
                <h1 className="text-4xl font-black tracking-tighter uppercase leading-none">
                  <span className="text-red-600">RED</span><span className="text-white">BOT</span>
                </h1>
                <span className="text-lg font-black text-white/40 tracking-[0.4em] uppercase mt-1">ORBIT</span>
              </div>
            </div>
            <p className="text-[10px] font-bold text-red-500/80 tracking-[0.4em] uppercase text-center">
              Creating a World of Intelligent Manufacturing
            </p>
            <div className="mt-4 px-6 py-2 rounded-full bg-red-600/10 border border-red-600/30 animate-pulse">
               <div className="text-[11px] font-black text-red-500 uppercase tracking-[0.2em] flex items-center gap-2">
                  <div className="w-1.5 h-1.5 rounded-full bg-red-600 shadow-[0_0_8px_rgba(220,38,38,1)]" />
                  Authenticating: {role.replace('_', ' ')} unit
               </div>
            </div>
          </div>

          {/* Tabs */}
          <div className="flex gap-8 mb-10 border-b border-white/5">
            <button
              className={`tabs-btn pb-4 text-sm font-black uppercase tracking-widest ${activeTab === 'login' ? 'active' : ''}`}
              onClick={() => setActiveTab('login')}
            >
              Sign In
            </button>
            <button
              className={`tabs-btn pb-4 text-sm font-black uppercase tracking-widest ${activeTab === 'register' ? 'active' : ''}`}
              onClick={() => setActiveTab('register')}
            >
              Register
            </button>
          </div>

          {/* Forms */}
          <div className="space-y-6">
            {activeTab === 'login' ? (
              <form onSubmit={handleLogin} className="space-y-5">
                <div className="space-y-4">
                  <input
                    type="text"
                    placeholder="FULL NAME (OPTIONAL)"
                    className="glass-input w-full h-14 rounded-2xl px-6 text-sm font-bold tracking-wider uppercase outline-none"
                    value={loginUsername}
                    onChange={(e) => setLoginUsername(e.target.value)}
                  />
                  <input
                    type="email"
                    placeholder="EMAIL ADDRESS"
                    className="glass-input w-full h-14 rounded-2xl px-6 text-sm font-bold tracking-wider uppercase outline-none"
                    value={loginEmail}
                    onChange={(e) => setLoginEmail(e.target.value)}
                  />
                  <div className="flex items-center gap-4 py-2">
                    <div className="h-[1px] flex-1 bg-white/10"></div>
                    <span className="text-[10px] font-black text-white/20 uppercase tracking-widest">OR</span>
                    <div className="h-[1px] flex-1 bg-white/10"></div>
                  </div>
                  <input
                    type="text"
                    placeholder="REDBOT ID (e.g. redbot20261)"
                    className="glass-input w-full h-14 rounded-2xl px-6 text-sm font-bold tracking-wider uppercase outline-none border-red-500/30"
                    value={loginRedbotId}
                    onChange={(e) => setLoginRedbotId(e.target.value)}
                  />
                  <input
                    type="password"
                    placeholder="PASSWORD"
                    className="glass-input w-full h-14 rounded-2xl px-6 text-sm font-bold tracking-wider uppercase outline-none"
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                    required
                  />
                </div>

                <div className="flex items-center justify-between px-2">
                  <span className="text-[10px] font-black text-white/40 tracking-widest uppercase">Remember Me</span>
                  <div
                    className={`custom-switch ${rememberMe ? 'active' : ''}`}
                    onClick={() => setRememberMe(!rememberMe)}
                  />
                </div>

                <button 
                  type="submit" 
                  className="glass-btn w-full h-16 rounded-2xl text-base shadow-[0_0_40px_rgba(255,255,255,0.1)]"
                  disabled={loading}
                >
                  {loading ? "AUTHENTICATING..." : "INITIATE SESSION"}
                </button>
              </form>
            ) : (
              <form onSubmit={handleRegister} className="space-y-4">
                <input
                  type="text"
                  placeholder="FULL NAME"
                  className="glass-input w-full h-14 rounded-2xl px-6 text-sm font-bold tracking-wider uppercase outline-none"
                  value={regFullName}
                  onChange={(e) => setRegFullName(e.target.value)}
                  required
                />
                <input
                  type="email"
                  placeholder="EMAIL ADDRESS"
                  className="glass-input w-full h-14 rounded-2xl px-6 text-sm font-bold tracking-wider uppercase outline-none"
                  value={regEmail}
                  onChange={(e) => setRegEmail(e.target.value)}
                  required
                />
                <input
                  type="password"
                  placeholder="PASSWORD"
                  className="glass-input w-full h-14 rounded-2xl px-6 text-sm font-bold tracking-wider uppercase outline-none"
                  value={regPassword}
                  onChange={(e) => setRegPassword(e.target.value)}
                  required
                />
                <input
                  type="text"
                  placeholder="CONTACT NUMBER"
                  className="glass-input w-full h-14 rounded-2xl px-6 text-sm font-bold tracking-wider uppercase outline-none"
                  value={regContact}
                  onChange={(e) => setRegContact(e.target.value)}
                />
                <input
                  type="text"
                  placeholder="USER ID"
                  className="glass-input w-full h-14 rounded-2xl px-6 text-sm font-bold tracking-wider uppercase outline-none"
                  value={regUserId}
                  onChange={(e) => setRegUserId(e.target.value)}
                />
                <button 
                  type="submit" 
                  className="glass-btn w-full h-16 rounded-2xl text-base mt-4 shadow-[0_0_40px_rgba(255,255,255,0.1)]"
                  disabled={loading}
                >
                  CREATE ACCOUNT
                </button>
              </form>
            )}
          </div>
        </div>

        {/* Branding Footer */}
        <div className="mt-8 text-center">
          <p className="text-[10px] font-black tracking-[1em] text-white/20 uppercase">
            RB-S8.AUTH-GATEWAY
          </p>
        </div>
      </div>
    </div>
  );
};

export default Login;
