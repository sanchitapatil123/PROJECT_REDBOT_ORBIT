import { motion } from "framer-motion";
import { BarChart3 } from "lucide-react";

const AdminAnalytics = () => (
  <div className="space-y-6">
    <motion.h2 initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="font-display text-2xl font-bold text-foreground">Analytics</motion.h2>
    <div className="bg-white rounded-xl p-12 text-center">
      <BarChart3 className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
      <p className="text-muted-foreground">Advanced analytics coming soon. View the Master Dashboard for current stats.</p>
    </div>
  </div>
);

export default AdminAnalytics;
