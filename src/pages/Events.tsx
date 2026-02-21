import { motion } from "framer-motion";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, CalendarDays, MapPin, Clock, Users, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useState } from "react";

const events = [
  {
    id: 1,
    title: "RedBot Annual Tech Summit 2024",
    date: "December 15, 2024",
    time: "10:00 AM – 5:00 PM",
    location: "RedBot HQ, Hyderabad",
    category: "Conference",
    description: "Our flagship annual event bringing together all teams to showcase innovations in AI-powered vision inspection, product demos, and keynote sessions on the future of smart manufacturing.",
    highlights: ["Keynote by CTO on AI Vision Roadmap", "Live product demos", "Team hackathon challenge", "Networking dinner"],
  },
  {
    id: 2,
    title: "Machine Vision Workshop Series",
    date: "Monthly — Every 2nd Saturday",
    time: "2:00 PM – 5:00 PM",
    location: "Training Center, Pune",
    category: "Workshop",
    description: "Hands-on workshop covering camera systems, image preprocessing, OpenCV, and deep learning for industrial inspection. Open to all employees and interns.",
    highlights: ["OpenCV hands-on labs", "PLC integration training", "Real defect datasets", "Certificate on completion"],
  },
  {
    id: 3,
    title: "Automotive Quality Expo 2024",
    date: "November 8-10, 2024",
    time: "9:00 AM – 6:00 PM",
    location: "Pragati Maidan, New Delhi",
    category: "Exhibition",
    description: "RedBot showcases its latest AI inspection systems at India's largest automotive quality exhibition. Meet our team and see live demonstrations of our inspection technology.",
    highlights: ["Live inspection demos", "Client success stories", "New product launches", "Industry networking"],
  },
  {
    id: 4,
    title: "Intern Onboarding Bootcamp Q1 2025",
    date: "January 6-10, 2025",
    time: "9:30 AM – 4:30 PM",
    location: "RedBot Campus, Hyderabad",
    category: "Training",
    description: "5-day intensive bootcamp for new interns covering company orientation, technology stack introduction, safety protocols, and assigned project kickoff.",
    highlights: ["Company culture immersion", "Tech stack orientation", "Mentor assignment", "Project kickoff"],
  },
  {
    id: 5,
    title: "Innovation Day — Hack for Quality",
    date: "February 14, 2025",
    time: "8:00 AM – 8:00 PM",
    location: "Virtual + RedBot HQ",
    category: "Hackathon",
    description: "A 12-hour hackathon where cross-functional teams build innovative solutions for real-world quality inspection challenges. Winners get featured in the company newsletter and prizes.",
    highlights: ["12-hour build sprint", "Real industrial challenges", "Cross-team collaboration", "Cash prizes & recognition"],
  },
  {
    id: 6,
    title: "Leadership Town Hall — Q4 Review",
    date: "March 28, 2025",
    time: "3:00 PM – 5:00 PM",
    location: "All Offices (Hybrid)",
    category: "Company Meeting",
    description: "Quarterly town hall with leadership team presenting company performance, upcoming projects, team recognition, and open Q&A with the CEO.",
    highlights: ["CEO address", "Q4 financial highlights", "Star performer awards", "Open Q&A session"],
  },
];

const categoryColors: Record<string, string> = {
  Conference: "bg-primary/20 text-primary",
  Workshop: "bg-blue-500/20 text-blue-400",
  Exhibition: "bg-amber-500/20 text-amber-400",
  Training: "bg-green-500/20 text-green-400",
  Hackathon: "bg-purple-500/20 text-purple-400",
  "Company Meeting": "bg-cyan-500/20 text-cyan-400",
};

const Events = () => {
  const navigate = useNavigate();
  const [expandedId, setExpandedId] = useState<number | null>(null);

  return (
    <div className="min-h-screen bg-gradient-dark relative overflow-hidden">
      <div className="absolute inset-0 bg-gradient-radial-red" />

      <div className="relative z-10 max-w-5xl mx-auto px-6 py-16">
        <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }}>
          <Button variant="ghost" onClick={() => navigate("/")} className="mb-8 text-muted-foreground hover:text-foreground">
            <ArrowLeft className="w-4 h-4 mr-2" /> Back
          </Button>
        </motion.div>

        <motion.div initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6 }}>
          <h1 className="text-4xl md:text-5xl font-display font-bold mb-4">
            Company <span className="text-gradient-red">Events</span>
          </h1>
          <p className="text-muted-foreground text-lg max-w-2xl mb-12">
            Stay updated with RedBot Innovations' conferences, workshops, hackathons, and company gatherings.
          </p>
        </motion.div>

        <div className="space-y-6">
          {events.map((event, i) => (
            <motion.div
              key={event.id}
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 + i * 0.08, duration: 0.5 }}
              className="glass rounded-xl overflow-hidden hover:glow-red-sm transition-shadow duration-300"
            >
              <button
                onClick={() => setExpandedId(expandedId === event.id ? null : event.id)}
                className="w-full text-left p-6"
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1">
                    <div className="flex items-center gap-3 mb-3">
                      <span className={`px-3 py-1 rounded-full text-xs font-semibold ${categoryColors[event.category] || "bg-primary/20 text-primary"}`}>
                        {event.category}
                      </span>
                    </div>
                    <h3 className="font-display text-xl font-semibold text-foreground mb-3">
                      {event.title}
                    </h3>
                    <div className="flex flex-wrap gap-4 text-sm text-muted-foreground">
                      <span className="flex items-center gap-1.5"><CalendarDays className="w-4 h-4 text-primary" />{event.date}</span>
                      <span className="flex items-center gap-1.5"><Clock className="w-4 h-4 text-primary" />{event.time}</span>
                      <span className="flex items-center gap-1.5"><MapPin className="w-4 h-4 text-primary" />{event.location}</span>
                    </div>
                  </div>
                  <ChevronRight className={`w-5 h-5 text-muted-foreground transition-transform duration-300 mt-2 ${expandedId === event.id ? "rotate-90" : ""}`} />
                </div>
              </button>

              {expandedId === event.id && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: "auto", opacity: 1 }}
                  transition={{ duration: 0.3 }}
                  className="px-6 pb-6 border-t border-border/50"
                >
                  <p className="text-muted-foreground text-sm mt-4 mb-4">{event.description}</p>
                  <div>
                    <h4 className="font-display text-sm font-semibold text-foreground mb-2 flex items-center gap-2">
                      <Users className="w-4 h-4 text-primary" /> Event Highlights
                    </h4>
                    <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {event.highlights.map((h) => (
                        <li key={h} className="text-sm text-muted-foreground flex items-center gap-2">
                          <div className="w-1.5 h-1.5 rounded-full bg-primary" />
                          {h}
                        </li>
                      ))}
                    </ul>
                  </div>
                </motion.div>
              )}
            </motion.div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default Events;
