import { useState } from "react";
import { motion } from "framer-motion";
import { useNavigate, useSearchParams } from "react-router-dom";
import { ArrowLeft, LogIn, Loader2, Shield } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useAuth } from "@/hooks/useAuth";
import axios from "axios";
import { useToast } from "@/hooks/use-toast";
import redBotLogo from "@/assets/redbot-logo.webp";

const roleLabels: Record<string, string> = {
  junior: "Junior Employee",
  senior: "Senior Employee",
  intern: "Intern",
  admin: "Admin",
};

const Login = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const role = searchParams.get("role") || "junior";
  const { toast } = useToast();
  const { login } = useAuth();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [loading, setLoading] = useState(false);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const sanitizedEmail = email.trim().toLowerCase();
      const sanitizedPassword = password.trim();

      const res = await axios.post("http://localhost:5000/api/auth/login", {
        email: sanitizedEmail,
        password: sanitizedPassword,
        full_name: fullName,
        role: role
      });
      const { token, user } = res.data;

      // Fetch role directly from our new /me endpoint or similar
      const userRes = await axios.get("http://localhost:5000/api/users/me", {
        headers: { Authorization: `Bearer ${token}` }
      });

      const userRole = userRes.data.role;
      login(token, user);

      toast({ title: "Login Successful", description: `Welcome back, ${fullName || userRes.data.full_name}!` });
      navigate(`/${userRole}/home`);
    } catch (err: any) {
      const errorMsg = err.response?.data?.error || (err.code === "ERR_NETWORK" ? "Cannot connect to the server. Please check if the backend is running." : "Invalid credentials. Please try again.");
      toast({
        title: "Login Failed",
        description: errorMsg,
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.5 }}
      className="min-h-screen bg-gradient-dark relative overflow-hidden flex items-center justify-center font-outfit"
    >
      <div className="absolute inset-0 bg-gradient-radial-red" />

      <motion.div
        initial={{ opacity: 0, y: 30, scale: 0.95 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.6, type: "spring" }}
        className="relative z-10 w-full max-w-md px-6"
      >
        <Button
          variant="ghost"
          onClick={() => navigate("/onboarding")}
          className="mb-6 text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="w-4 h-4 mr-2" /> Back
        </Button>

        <div className="glass rounded-2xl p-8 glow-red-sm border border-white/10">
          <div className="flex items-center gap-3 mb-6">
            <motion.div whileHover={{ rotate: 10 }} className="w-10 h-10 rounded-lg flex items-center justify-center relative">
              <div className="absolute inset-0 rounded-lg bg-primary/20 blur-md" />
              <img src={redBotLogo} alt="RedBot" className="w-8 h-8 object-contain relative z-10 brightness-110 contrast-125" />
            </motion.div>
            <div>
              <h1 className="text-xl font-bold text-foreground">Sign In</h1>
              <p className="text-muted-foreground text-sm font-medium">
                Mode: <span className="text-primary font-bold">{roleLabels[role] || role}</span>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 mb-5 p-2.5 rounded-lg bg-primary/5 border border-primary/10">
            <Shield className="w-4 h-4 text-primary flex-shrink-0" />
            <p className="text-xs text-muted-foreground">Secured with enterprise encryption</p>
          </div>

          <form onSubmit={handleLogin} className="space-y-5">
            <div className="space-y-2">
              <Label htmlFor="fullName" className="text-foreground font-semibold">Full Name</Label>
              <Input
                id="fullName"
                type="text"
                placeholder="Enter your name"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                required
                className="bg-secondary/50 border-border/60 focus:border-primary h-11"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="email" className="text-foreground font-semibold">Email Address</Label>
              <Input
                id="email"
                type="email"
                placeholder="your@email.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                className="bg-secondary/50 border-border/60 focus:border-primary h-11"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="password" className="text-foreground font-semibold">Password</Label>
              <Input
                id="password"
                type="password"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                className="bg-secondary/50 border-border/60 focus:border-primary h-11"
              />
            </div>

            <motion.div whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}>
              <Button type="submit" className="w-full glow-red tracking-wide" size="lg" disabled={loading}>
                {loading ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <LogIn className="w-4 h-4 mr-2" />}
                {loading ? "Signing in..." : "Sign In"}
              </Button>
            </motion.div>
          </form>

          <div className="mt-8 pt-6 border-t border-white/10 space-y-3">
            <h3 className="text-xs font-bold text-foreground/70 uppercase tracking-widest text-center">Panel Access Credentials</h3>
            <div className="grid grid-cols-2 gap-2">
              <div className="p-2 rounded bg-white/5 border border-white/5">
                <p className="text-[10px] text-muted-foreground uppercase font-bold">Admin</p>
                <p className="text-[11px] text-foreground font-mono">admin_1@redbot.com</p>
              </div>
              <div className="p-2 rounded bg-white/5 border border-white/5">
                <p className="text-[10px] text-muted-foreground uppercase font-bold">Senior</p>
                <p className="text-[11px] text-foreground font-mono">senior_1@redbot.com</p>
              </div>
              <div className="p-2 rounded bg-white/5 border border-white/5">
                <p className="text-[10px] text-muted-foreground uppercase font-bold">Leader</p>
                <p className="text-[11px] text-foreground font-mono">leader_1@redbot.com</p>
              </div>
              <div className="p-2 rounded bg-white/5 border border-white/5">
                <p className="text-[10px] text-muted-foreground uppercase font-bold">Intern</p>
                <p className="text-[11px] text-foreground font-mono">intern_1@redbot.com</p>
              </div>
            </div>
            <div className="p-2 rounded bg-primary/10 border border-primary/20 text-center">
              <p className="text-[10px] text-primary uppercase font-bold">Universal Password</p>
              <p className="text-sm text-foreground font-bold font-mono">redbot2026</p>
            </div>
          </div>

          <p className="text-muted-foreground text-[10px] text-center mt-6 italic">
            * These credentials are for assessment and testing purposes only.
          </p>
        </div>
      </motion.div>
    </motion.div>
  );
};

export default Login;
