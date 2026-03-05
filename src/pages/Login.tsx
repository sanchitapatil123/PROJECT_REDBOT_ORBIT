import { useState } from "react";
import { motion } from "framer-motion";
import { useNavigate, useSearchParams } from "react-router-dom";
import { ArrowLeft, LogIn, Loader2, Shield } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";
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

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) throw error;

      const { data: roleData } = await supabase.from("user_roles").select("role").eq("user_id", (await supabase.auth.getUser()).data.user?.id || "").single();
      const userRole = (roleData as any)?.role || role;
      navigate(`/${userRole}/home`);
    } catch (err: any) {
      toast({
        title: "Login Failed",
        description: err.message || "Invalid credentials. Please try again.",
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
      className="min-h-screen bg-gradient-dark relative overflow-hidden flex items-center justify-center"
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

        <div className="glass rounded-2xl p-8 glow-red-sm">
          <div className="flex items-center gap-3 mb-6">
            <motion.div whileHover={{ rotate: 10 }} className="w-10 h-10 rounded-lg flex items-center justify-center relative">
              <div className="absolute inset-0 rounded-lg bg-primary/20 blur-md" />
              <img src={redBotLogo} alt="RedBot" className="w-8 h-8 object-contain relative z-10" />
            </motion.div>
            <div>
              <h1 className="text-xl font-bold text-foreground">Sign In</h1>
              <p className="text-muted-foreground text-sm">
                Mode: <span className="text-primary font-medium">{roleLabels[role] || role}</span>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 mb-5 p-2.5 rounded-lg bg-primary/5 border border-primary/10">
            <Shield className="w-4 h-4 text-primary flex-shrink-0" />
            <p className="text-xs text-muted-foreground">Secured with end-to-end encryption</p>
          </div>

          <form onSubmit={handleLogin} className="space-y-5">
            <div className="space-y-2">
              <Label htmlFor="email" className="text-foreground">Email</Label>
              <Input id="email" type="email" placeholder="your@email.com" value={email} onChange={(e) => setEmail(e.target.value)} required className="bg-secondary/50 border-border/60 focus:border-primary" />
            </div>

            <div className="space-y-2">
              <Label htmlFor="password" className="text-foreground">Password</Label>
              <Input id="password" type="password" placeholder="••••••••" value={password} onChange={(e) => setPassword(e.target.value)} required className="bg-secondary/50 border-border/60 focus:border-primary" />
            </div>

            <motion.div whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}>
              <Button type="submit" className="w-full glow-red tracking-wide" size="lg" disabled={loading}>
                {loading ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <LogIn className="w-4 h-4 mr-2" />}
                {loading ? "Signing in..." : "Sign In"}
              </Button>
            </motion.div>
          </form>

          <p className="text-muted-foreground text-xs text-center mt-6">
            Credentials are assigned by your Admin. Contact support if you need access.
          </p>
        </div>
      </motion.div>
    </motion.div>
  );
};

export default Login;
