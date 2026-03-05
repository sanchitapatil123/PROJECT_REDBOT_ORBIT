import { motion } from "framer-motion";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, CalendarDays } from "lucide-react";
import { Button } from "@/components/ui/button";

const Events = () => {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-gradient-dark relative overflow-hidden">
      <div className="absolute inset-0 bg-gradient-radial-red" />

      <div className="relative z-10 max-w-5xl mx-auto px-6 py-16">
        <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }}>
          <Button variant="ghost" onClick={() => navigate("/landing")} className="mb-8 text-muted-foreground hover:text-foreground">
            <ArrowLeft className="w-4 h-4 mr-2" /> Back
          </Button>
        </motion.div>

        <motion.div initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6 }}>
          <h1 className="text-4xl md:text-5xl font-bold mb-4">
            Company <span className="text-gradient-red">Events</span>
          </h1>
          <p className="text-muted-foreground text-lg max-w-2xl mb-12">
            Stay updated with RedBot Innovations' conferences, workshops, hackathons, and company gatherings.
          </p>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="glass rounded-2xl p-12 text-center"
        >
          <CalendarDays className="w-16 h-16 text-primary/40 mx-auto mb-4" />
          <h2 className="text-xl font-bold text-foreground mb-2">No Events Scheduled</h2>
          <p className="text-muted-foreground">Check back soon for upcoming events and activities.</p>
        </motion.div>
      </div>
    </div>
  );
};

export default Events;
