import { motion } from "framer-motion";
import { Activity } from "lucide-react";

const PlatformUsage = () => (
  <div className="space-y-6">
    <motion.h2 initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="font-display text-2xl font-bold text-foreground">Platform Usage</motion.h2>
    <div className="bg-white rounded-xl p-12 text-center">
      <Activity className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
      <p className="text-muted-foreground">Platform usage tracking — activity logs from all users will appear here.</p>
    </div>
  </div>
);

export default PlatformUsage;
