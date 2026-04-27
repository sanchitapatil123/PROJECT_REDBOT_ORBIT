import { useState, useEffect, useRef } from "react";
import { useAuth } from "@/hooks/useAuth";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "sonner";
import { motion, AnimatePresence } from "framer-motion";
import axios from "axios";
import {
  Bell, Plus, Clock, CheckCircle2, AlertTriangle, CalendarClock,
  Volume2, VolumeX, AlarmClockCheck, Trash2, Edit, BellRing
} from "lucide-react";
import { format, isPast, isToday, isBefore, addMinutes, addHours } from "date-fns";
import { API_BASE } from "@/config";

type Reminder = {
  id: string;
  user_id: string;
  title: string;
  description: string | null;
  remind_at: string;
  done: boolean;
  snoozed_until: string | null;
  created_at: string;
};

type ReminderStatus = "scheduled" | "triggered" | "snoozed" | "completed";

const getStatus = (r: Reminder): ReminderStatus => {
  if (r.done) return "completed";
  if (r.snoozed_until && !isPast(new Date(r.snoozed_until))) return "snoozed";
  if (isPast(new Date(r.remind_at))) return "triggered";
  return "scheduled";
};

const statusConfig: Record<ReminderStatus, { label: string; color: string; icon: typeof Bell }> = {
  scheduled: { label: "Scheduled", color: "bg-blue-500/20 text-blue-400 border-blue-500/30", icon: CalendarClock },
  triggered: { label: "Triggered", color: "bg-destructive/20 text-destructive border-destructive/30", icon: BellRing },
  snoozed: { label: "Snoozed", color: "bg-yellow-500/20 text-yellow-400 border-yellow-500/30", icon: AlarmClockCheck },
  completed: { label: "Completed", color: "bg-green-500/20 text-green-400 border-green-500/30", icon: CheckCircle2 },
};

const RemindersPage = () => {
  const { token, user } = useAuth();
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const [filter, setFilter] = useState<"all" | ReminderStatus>("all");
  const [alertingIds, setAlertingIds] = useState<Set<string>>(new Set());
  const [activeAlert, setActiveAlert] = useState<Reminder | null>(null);
  const audioIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const [soundEnabled, setSoundEnabled] = useState(true);

  // Form state
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [remindDate, setRemindDate] = useState("");
  const [remindTime, setRemindTime] = useState("");

  const { data: reminders = [], isLoading } = useQuery({
    queryKey: ["reminders", user?.id],
    queryFn: async () => {
      const res = await axios.get(`${API_BASE}/reminders`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      return res.data || [];
    },
    enabled: !!token,
    refetchInterval: 15000,
  });

  useEffect(() => {
    if ("Notification" in window && Notification.permission !== "granted" && Notification.permission !== "denied") {
      Notification.requestPermission();
    }
  }, []);

  const startBeep = () => {
    if (audioIntervalRef.current) return;
    const playBeep = () => {
      try {
        const ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
        if (ctx.state === 'suspended') ctx.resume();
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.frequency.setValueAtTime(880, ctx.currentTime);
        osc.frequency.setValueAtTime(1200, ctx.currentTime + 0.1);
        osc.type = "sine";
        gain.gain.setValueAtTime(0.5, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.5);
        osc.start(ctx.currentTime);
        osc.stop(ctx.currentTime + 0.5);
      } catch (e) { console.error("Audio error", e) }
    };
    playBeep();
    audioIntervalRef.current = setInterval(playBeep, 2000);
  };

  const stopBeep = () => {
    if (audioIntervalRef.current) {
      clearInterval(audioIntervalRef.current);
      audioIntervalRef.current = null;
    }
  };

  // Check for triggered reminders and play sound
  useEffect(() => {
    const newAlerts = new Set<string>();
    let triggeredReminder: Reminder | null = null;

    reminders.forEach((r: Reminder) => {
      const status = getStatus(r);
      if (status === "triggered" && !alertingIds.has(r.id)) {
        newAlerts.add(r.id);
        triggeredReminder = r;
        
        if ("Notification" in window && Notification.permission === "granted") {
          new Notification(`⏰ Reminder: ${r.title}`, {
            body: r.description || "Your reminder is due!",
            icon: "/favicon.ico",
            requireInteraction: true
          });
        }
      }
    });

    if (newAlerts.size > 0) {
      if (soundEnabled) startBeep();
      if (triggeredReminder) setActiveAlert(triggeredReminder);
      setAlertingIds((prev) => new Set([...prev, ...newAlerts]));
    }
  }, [reminders, soundEnabled]);

  const createMutation = useMutation({
    mutationFn: async () => {
      const dateTimeStr = `${remindDate}T${remindTime}:00`;
      const remindAt = new Date(dateTimeStr).toISOString();
      await axios.post(`${API_BASE}/reminders`, {
        title,
        description,
        remind_at: remindAt,
      }, { headers: { Authorization: `Bearer ${token}` } });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["reminders"] });
      toast.success("Reminder created!");
      setTitle(""); setDescription(""); setRemindDate(""); setRemindTime(""); setOpen(false);
    },
    onError: (e: any) => toast.error(e.response?.data?.error || "Failed to create"),
  });

  const markDone = useMutation({
    mutationFn: async (id: string) => {
      await axios.patch(`${API_BASE}/reminders/${id}/done`, { done: true }, {
        headers: { Authorization: `Bearer ${token}` }
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["reminders"] });
      toast.success("Reminder completed!");
    },
  });

  const snoozeReminder = useMutation({
    mutationFn: async ({ id, minutes }: { id: string; minutes: number }) => {
      await axios.patch(`${API_BASE}/reminders/${id}/snooze`, {
        snoozed_until: addMinutes(new Date(), minutes).toISOString()
      }, { headers: { Authorization: `Bearer ${token}` } });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["reminders"] });
      toast.info("Reminder snoozed!");
    },
  });

  const deleteReminder = useMutation({
    mutationFn: async (id: string) => {
      await axios.delete(`${API_BASE}/reminders/${id}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["reminders"] });
      toast.success("Reminder deleted!");
    },
  });

  // Stats
  const totalReminders = reminders.length;
  const todayReminders = reminders.filter((r) => isToday(new Date(r.remind_at))).length;
  const upcomingReminders = reminders.filter((r) => !isPast(new Date(r.remind_at)) && !r.done).length;
  const overdueReminders = reminders.filter((r) => isPast(new Date(r.remind_at)) && !r.done).length;

  const filtered = filter === "all" ? reminders : reminders.filter((r) => getStatus(r) === filter);

  const statCards = [
    { label: "Total", value: totalReminders, icon: Bell, gradient: "from-red-600/20 to-red-600/5" },
    { label: "Today", value: todayReminders, icon: Clock, gradient: "from-red-600/20 to-red-600/5" },
    { label: "Upcoming", value: upcomingReminders, icon: CalendarClock, gradient: "from-red-600/20 to-red-600/5" },
    { label: "Overdue", value: overdueReminders, icon: AlertTriangle, gradient: "from-red-600/20 to-red-600/5" },
  ];

  return (
    <div className="space-y-6 w-full flex-1">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-foreground">Reminders</h2>
          <p className="text-muted-foreground text-sm">Manage your task reminders & alerts</p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setSoundEnabled(!soundEnabled)}
            title={soundEnabled ? "Mute alerts" : "Unmute alerts"}
          >
            {soundEnabled ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
          </Button>
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
              <Button className="gap-2 bg-red-600 hover:bg-red-700 text-white shadow-lg shadow-red-600/20">
                <Plus className="h-4 w-4" /> New Reminder
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Create Reminder</DialogTitle>
              </DialogHeader>
              <div className="space-y-4 pt-2">
                <div>
                  <Label>Title</Label>
                  <Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Reminder title..." />
                </div>
                <div>
                  <Label>Description</Label>
                  <Textarea value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Optional details..." />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>Date</Label>
                    <div className="relative">
                      <CalendarClock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground pointer-events-none" />
                      <Input 
                        type="date" 
                        value={remindDate} 
                        onChange={(e) => setRemindDate(e.target.value)} 
                        className="pl-9 [&::-webkit-calendar-picker-indicator]:opacity-100 [&::-webkit-calendar-picker-indicator]:block [&::-webkit-calendar-picker-indicator]:cursor-pointer"
                      />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label>Time</Label>
                    <div className="relative">
                      <Clock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground pointer-events-none" />
                      <Input 
                        type="time" 
                        value={remindTime} 
                        onChange={(e) => setRemindTime(e.target.value)} 
                        className="pl-9 [&::-webkit-calendar-picker-indicator]:opacity-100 [&::-webkit-calendar-picker-indicator]:block [&::-webkit-calendar-picker-indicator]:cursor-pointer"
                      />
                    </div>
                  </div>
                </div>
                <Button
                  className="w-full"
                  disabled={!title || !remindDate || !remindTime || createMutation.isPending}
                  onClick={() => createMutation.mutate()}
                >
                  {createMutation.isPending ? "Creating..." : "Create Reminder"}
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {statCards.map((stat, i) => (
          <motion.div
            key={stat.label}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.1 }}
          >
            <Card className={`bg-gradient-to-br ${stat.gradient} border-border/50`}>
              <CardContent className="p-4 flex items-center gap-3">
                <div className="p-2 rounded-lg bg-background/50">
                  <stat.icon className="h-5 w-5 text-primary" />
                </div>
                <div>
                  <p className="text-2xl font-bold text-foreground">{stat.value}</p>
                  <p className="text-xs text-muted-foreground">{stat.label}</p>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        ))}
      </div>

      {/* Filters */}
      <div className="flex gap-2 flex-wrap">
        {(["all", "scheduled", "triggered", "snoozed", "completed"] as const).map((f) => (
          <Button
            key={f}
            variant={filter === f ? "default" : "outline"}
            size="sm"
            onClick={() => setFilter(f)}
            className="capitalize"
          >
            {f}
          </Button>
        ))}
      </div>

      {/* Reminder List */}
      <div className="space-y-3">
        {isLoading ? (
          <div className="text-center py-12 text-muted-foreground">Loading reminders...</div>
        ) : filtered.length === 0 ? (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-center py-12">
            <Bell className="h-12 w-12 mx-auto text-muted-foreground/30 mb-3" />
            <p className="text-muted-foreground">No reminders found</p>
          </motion.div>
        ) : (
          <AnimatePresence mode="popLayout">
            {filtered.map((reminder, i) => {
              const status = getStatus(reminder);
              const config = statusConfig[status];
              const StatusIcon = config.icon;
              const isTriggered = status === "triggered";

              return (
                <motion.div
                  key={reminder.id}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0, ...(isTriggered ? { scale: [1, 1.01, 1] } : {}) }}
                  exit={{ opacity: 0, x: 20 }}
                  transition={{ delay: i * 0.05, ...(isTriggered ? { repeat: Infinity, duration: 2 } : {}) }}
                >
                  <Card className={`border-border/50 ${isTriggered ? "ring-1 ring-destructive/40" : ""}`}>
                    <CardContent className="p-4 flex items-center gap-4">
                      <div className={`p-2 rounded-lg ${isTriggered ? "bg-destructive/10 animate-pulse" : "bg-muted/50"}`}>
                        <StatusIcon className={`h-5 w-5 ${isTriggered ? "text-destructive" : "text-muted-foreground"}`} />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-1">
                          <h3 className={`font-semibold text-foreground truncate ${reminder.done ? "line-through opacity-60" : ""}`}>
                            {reminder.title}
                          </h3>
                          <Badge variant="outline" className={`text-[10px] ${config.color}`}>
                            {config.label}
                          </Badge>
                        </div>
                        {reminder.description && (
                          <p className="text-sm text-muted-foreground truncate">{reminder.description}</p>
                        )}
                        <p className="text-xs text-muted-foreground mt-1">
                          <Clock className="inline h-3 w-3 mr-1" />
                          {format(new Date(reminder.remind_at), "MMM dd, yyyy 'at' hh:mm a")}
                          {reminder.snoozed_until && !isPast(new Date(reminder.snoozed_until)) && (
                            <span className="ml-2 text-yellow-500">
                              · Snoozed until {format(new Date(reminder.snoozed_until), "hh:mm a")}
                            </span>
                          )}
                        </p>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        {!reminder.done && (
                          <>
                            <Select onValueChange={(v) => snoozeReminder.mutate({ id: reminder.id, minutes: parseInt(v) })}>
                              <SelectTrigger className="w-auto h-8 px-2 text-xs border-border/50">
                                <AlarmClockCheck className="h-3 w-3" />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="5">5 min</SelectItem>
                                <SelectItem value="15">15 min</SelectItem>
                                <SelectItem value="30">30 min</SelectItem>
                                <SelectItem value="60">1 hour</SelectItem>
                              </SelectContent>
                            </Select>
                            <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => markDone.mutate(reminder.id)}>
                              <CheckCircle2 className="h-4 w-4 text-green-500" />
                            </Button>
                          </>
                        )}
                        <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => deleteReminder.mutate(reminder.id)}>
                          <Trash2 className="h-4 w-4 text-destructive" />
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                </motion.div>
              );
            })}
          </AnimatePresence>
        )}
      </div>

      {/* Active Alert Dialog */}
      <Dialog open={!!activeAlert} onOpenChange={(open) => {
        if (!open) {
           stopBeep();
           setActiveAlert(null);
        }
      }}>
        <DialogContent className="sm:max-w-md bg-background border-border shadow-2xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-2xl text-red-600">
              <BellRing className="h-8 w-8 animate-bounce" />
              Reminder!
            </DialogTitle>
          </DialogHeader>
          <div className="py-6 text-center space-y-4">
            <h3 className="text-3xl font-black text-foreground">{activeAlert?.title}</h3>
            {activeAlert?.description && (
              <p className="text-lg text-muted-foreground">{activeAlert.description}</p>
            )}
            <p className="text-sm font-bold text-red-500 animate-pulse">
              This reminder requires your attention.
            </p>
          </div>
          <div className="flex justify-center gap-4">
            <Button 
              size="lg" 
              variant="outline" 
              className="w-full text-lg h-14"
              onClick={() => {
                if (activeAlert) snoozeReminder.mutate({ id: activeAlert.id, minutes: 15 });
                stopBeep();
                setActiveAlert(null);
              }}
            >
              <AlarmClockCheck className="mr-2 h-5 w-5" /> Snooze 15m
            </Button>
            <Button 
              size="lg" 
              className="w-full text-lg h-14 bg-red-600 hover:bg-red-700 text-white"
              onClick={() => {
                if (activeAlert) markDone.mutate(activeAlert.id);
                stopBeep();
                setActiveAlert(null);
              }}
            >
              <CheckCircle2 className="mr-2 h-5 w-5" /> Okay
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default RemindersPage;
