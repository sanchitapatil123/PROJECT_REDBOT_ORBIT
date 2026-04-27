import { useState, useEffect, useRef } from "react";
import FullCalendar from "@fullcalendar/react";
import dayGridPlugin from "@fullcalendar/daygrid";
import timeGridPlugin from "@fullcalendar/timegrid";
import listPlugin from "@fullcalendar/list";
import interactionPlugin from "@fullcalendar/interaction";
import { useAuth } from "@/hooks/useAuth";
import { 
  Plus, ChevronLeft, ChevronRight, Filter, 
  Calendar as CalendarIcon, Video, CheckSquare, Clock 
} from "lucide-react";
import axios from "axios";
import io from "socket.io-client";
import { format } from "date-fns";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { 
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter 
} from "@/components/ui/dialog";
import { 
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue 
} from "@/components/ui/select";
import { toast } from "sonner";

import { API_BASE, SOCKET_URL } from "@/config";

const CalendarPage = () => {
  const { user, role, token } = useAuth();
  const isAdmin = role === "admin";
  const [events, setEvents] = useState<any[]>([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedEvent, setSelectedEvent] = useState<any>(null);
  const calendarRef = useRef<FullCalendar>(null);
  const [currentDate, setCurrentDate] = useState(new Date());

  // Form State
  const [formData, setFormData] = useState({
    title: "",
    description: "",
    start_time: "",
    end_time: "",
    type: "meeting",
    color: "#DC2626",
    is_all_day: false,
    location: ""
  });

  const fetchEvents = async () => {
    try {
      const res = await axios.get(`${API_BASE}/calendar`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setEvents(res.data);
    } catch (err) {
      toast.error("Failed to load events");
    }
  };

  useEffect(() => {
    if (token) fetchEvents();

    const socket = io(SOCKET_URL);
    socket.on("calendar_update", () => {
      fetchEvents();
    });

    return () => {
      socket.disconnect();
    };
  }, [token]);

  const handleDateClick = (arg: any) => {
    setFormData({
      ...formData,
      start_time: format(arg.date, "yyyy-MM-dd'T'HH:mm"),
      end_time: format(new Date(arg.date.getTime() + 3600000), "yyyy-MM-dd'T'HH:mm")
    });
    setSelectedEvent(null);
    setIsModalOpen(true);
  };

  const handleEventClick = (arg: any) => {
    const event = arg.event;
    const raw = events.find(e => e.id === event.id);
    if (!raw) return;

    setFormData({
      title: raw.title,
      description: raw.description || "",
      start_time: format(new Date(raw.start_time), "yyyy-MM-dd'T'HH:mm"),
      end_time: format(new Date(raw.end_time), "yyyy-MM-dd'T'HH:mm"),
      type: raw.type,
      color: raw.color,
      is_all_day: !!raw.is_all_day,
      location: raw.location || ""
    });
    setSelectedEvent(raw);
    setIsModalOpen(true);
  };

  const handleSave = async () => {
    try {
      const config = { headers: { Authorization: `Bearer ${token}` } };
      if (selectedEvent) {
        await axios.patch(`${API_BASE}/calendar/${selectedEvent.id}`, formData, config);
        toast.success("Event updated");
      } else {
        await axios.post(`${API_BASE}/calendar`, formData, config);
        toast.success("Event created");
      }
      setIsModalOpen(false);
      fetchEvents();
    } catch (err) {
      toast.error("Failed to save event");
    }
  };

  const handleDelete = async () => {
    if (!selectedEvent) return;
    try {
      await axios.delete(`${API_BASE}/calendar/${selectedEvent.id}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      toast.success("Event deleted");
      setIsModalOpen(false);
      fetchEvents();
    } catch (err) {
      toast.error("Failed to delete event");
    }
  };

  return (
    <div className="flex-1 flex flex-col p-2 lg:p-4 bg-transparent overflow-hidden font-outfit">
      <div className="flex flex-1 bg-white dark:bg-[#000000] rounded-[40px] overflow-hidden border border-gray-100 dark:border-white/5 shadow-[0_30px_90px_-20px_rgba(0,0,0,0.15)] transition-all duration-300">
        {/* Sidebar */}
        <div className="w-72 border-r border-gray-100 dark:border-white/5 p-8 flex flex-col gap-10 bg-gray-50/30 dark:bg-white/5">
            <Button 
              onClick={() => {
                setFormData({
                  title: "", description: "", type: "meeting", color: "#DC2626", 
                  is_all_day: false, location: "",
                  start_time: format(new Date(), "yyyy-MM-dd'T'HH:mm"),
                  end_time: format(new Date(Date.now() + 3600000), "yyyy-MM-dd'T'HH:mm")
                });
                setSelectedEvent(null);
                setIsModalOpen(true);
              }}
              className="w-full h-14 rounded-2xl bg-red-600 hover:bg-red-700 text-white shadow-xl shadow-red-500/20 border-none transition-all group font-black text-[10px] uppercase tracking-[0.2em]"
            >
              <Plus className="w-4 h-4 mr-2 group-hover:rotate-90 transition-transform" />
              CREATE EVENT
            </Button>

          {/* Mini Calendar Placeholder */}
          <div className="space-y-6">
            <h4 className="text-[10px] font-black text-muted-foreground uppercase tracking-[0.4em] px-1">Tactical Filters</h4>
            <div className="space-y-3">
              {[
                { label: "Meetings", color: "bg-red-500", type: "meeting" },
                { label: "Tasks", color: "bg-orange-500", type: "task" },
                { label: "Leaves", color: "bg-red-700", type: "leave" },
                { label: "Reminders", color: "bg-gray-500", type: "reminder" },
              ].map(f => (
                <div key={f.label} className="flex items-center gap-3 px-4 py-3 rounded-2xl border border-transparent hover:border-gray-200 dark:hover:border-white/10 hover:bg-white dark:hover:bg-white/5 cursor-pointer transition-all group">
                  <div className={`w-2.5 h-2.5 rounded-full ${f.color} shadow-sm shadow-black/20`} />
                  <span className="text-[11px] font-black text-muted-foreground uppercase tracking-widest group-hover:text-foreground">{f.label}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="mt-auto p-6 bg-red-600 rounded-[28px] text-white shadow-2xl shadow-red-500/20">
            <p className="text-[10px] font-bold opacity-70 uppercase tracking-widest mb-1">Today's Focus</p>
            <p className="text-sm font-black uppercase tracking-tight">Sync & Innovate</p>
            <div className="flex items-center gap-2 mt-4 text-[10px] font-bold opacity-80 uppercase tracking-widest">
              <Clock className="w-3.5 h-3.5" />
              <span>RedBot Orbit 2026</span>
            </div>
          </div>
        </div>

        {/* Main Content */}
        <div className="flex-1 flex flex-col p-8 bg-transparent">
          {/* Header */}
          <div className="flex items-center justify-between mb-10">
            <div className="flex items-center gap-8">
              <h2 className="text-3xl font-black text-foreground uppercase tracking-tighter">
                {format(currentDate, "MMMM yyyy")}
              </h2>
              <div className="flex items-center bg-muted/50 dark:bg-white/5 p-1 rounded-2xl border border-border">
                <Button variant="ghost" size="icon" onClick={() => calendarRef.current?.getApi().prev()} className="w-10 h-10 hover:bg-background rounded-xl text-foreground transition-all">
                  <ChevronLeft className="w-4 h-4" />
                </Button>
                <Button variant="ghost" className="text-[10px] font-black uppercase tracking-widest px-6 hover:bg-background rounded-xl text-foreground transition-all" onClick={() => calendarRef.current?.getApi().today()}>
                  Today
                </Button>
                <Button variant="ghost" size="icon" onClick={() => calendarRef.current?.getApi().next()} className="w-10 h-10 hover:bg-background rounded-xl text-foreground transition-all">
                  <ChevronRight className="w-4 h-4" />
                </Button>
              </div>
            </div>
            
            <div className="bg-muted/50 dark:bg-white/5 p-1 rounded-2xl border border-border flex gap-1">
              {['dayGridMonth', 'timeGridWeek', 'timeGridDay', 'listWeek'].map(view => (
                <Button 
                  key={view}
                  variant="ghost" 
                  size="sm" 
                  className="capitalize text-[9px] font-black uppercase tracking-widest px-5 h-10 hover:bg-background rounded-xl transition-all data-[active=true]:bg-background data-[active=true]:text-red-600 data-[active=true]:shadow-md text-foreground"
                  onClick={() => calendarRef.current?.getApi().changeView(view)}
                >
                  {view.replace('dayGrid', '').replace('timeGrid', '').replace('Week', ' Week').replace('Month', ' Month').replace('Day', ' Day').replace('list', 'List')}
                </Button>
              ))}
            </div>
          </div>

          <div className="flex-1 relative">
            <style dangerouslySetInnerHTML={{ __html: `
              .fc { font-family: 'Outfit', sans-serif !important; height: 100% !important; border: none !important; background: transparent !important; }
              .fc-theme-standard td, .fc-theme-standard th { border: 1px solid hsl(var(--border) / 0.5) !important; }
              .fc .fc-scrollgrid { border: none !important; }
              .fc-col-header { background: transparent; border-radius: 12px 12px 0 0; }
              .fc-col-header-cell { padding: 16px 0 !important; font-weight: 900 !important; color: hsl(var(--muted-foreground)) !important; font-size: 0.65rem !important; text-transform: uppercase !important; letter-spacing: 0.2em !important; border: none !important; }
              .fc-daygrid-day-number { padding: 12px 16px !important; font-size: 0.85rem !important; color: inherit !important; font-weight: 800 !important; }
              .fc-day-today { background: hsl(var(--red-glow) / 0.03) !important; }
              .fc-day-today .fc-daygrid-day-number { background: #DC2626 !important; color: white !important; border-radius: 10px !important; min-width: 32px !important; height: 32px !important; display: flex !important; align-items: center !important; justify-content: center !important; margin: 8px !important; shadow: 0 4px 10px rgba(220, 38, 38, 0.3) !important; }
              .fc-event { padding: 6px 10px !important; border-radius: 10px !important; border: none !important; box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1) !important; font-size: 0.7rem !important; font-weight: 800 !important; text-transform: uppercase !important; letter-spacing: 0.05em !important; }
              .fc-daygrid-event-harness { margin-top: 6px !important; }
              .fc-toolbar { display: none !important; }
              .fc-list-event-graphic { border-radius: 50%; }
              .fc-list-event-title b { color: #DC2626; }
              
              /* Dark Mode Sync */
              .dark .fc-theme-standard td, 
              .dark .fc-theme-standard th,
              .dark .fc-scrollgrid,
              .dark .fc-daygrid-day,
              .dark .fc-timegrid-slot,
              .dark .fc-list { 
                border-color: rgba(255, 255, 255, 0.1) !important; 
                background-color: #000000 !important; 
              }
              .dark .fc-daygrid-day-number,
              .dark .fc-col-header-cell,
              .dark .fc-list-event-title,
              .dark .fc-list-day-text,
              .dark .fc-list-day-side-text { 
                color: #ffffff !important; 
              }
              .dark .fc-day-other { background: #050505 !important; opacity: 0.4 !important; }
              .dark .fc-list-empty { background: #000000 !important; color: #525252 !important; }
              
              .fc-scroller { scrollbar-width: none !important; }
              .fc-scroller::-webkit-scrollbar { display: none !important; }
            ` }} />
          <FullCalendar
            ref={calendarRef}
            plugins={[dayGridPlugin, timeGridPlugin, interactionPlugin, listPlugin]}
            initialView="dayGridMonth"
            events={events}
            editable={true}
            selectable={true}
            selectMirror={true}
            dayMaxEvents={true}
            nowIndicator={true}
            headerToolbar={false}
            dateClick={handleDateClick}
            eventClick={handleEventClick}
            datesSet={(arg) => setCurrentDate(arg.view.currentStart)}
            eventDrop={async (info) => {
              try {
                await axios.patch(`${API_BASE}/calendar/${info.event.id}`, {
                  start_time: info.event.start?.toISOString(),
                  end_time: info.event.end?.toISOString()
                }, { headers: { Authorization: `Bearer ${token}` } });
                toast.success("Event moved");
              } catch (err) {
                info.revert();
                toast.error("Failed to move event");
              }
            }}
            eventResize={async (info) => {
              try {
                await axios.patch(`${API_BASE}/calendar/${info.event.id}`, {
                  start_time: info.event.start?.toISOString(),
                  end_time: info.event.end?.toISOString()
                }, { headers: { Authorization: `Bearer ${token}` } });
                toast.success("Event updated");
              } catch (err) {
                info.revert();
                toast.error("Failed to resize event");
              }
            }}
          />
        </div>
      </div>
    </div>

      {/* Event Dialog */}
      <Dialog open={isModalOpen} onOpenChange={setIsModalOpen}>
        <DialogContent className="bg-card border-border border-2 max-w-lg rounded-[30px] shadow-2xl font-outfit">
          <DialogHeader>
            <DialogTitle className="text-xl font-black text-foreground uppercase tracking-tighter">
              {selectedEvent ? "Modify Mission" : "New Tactical Event"}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-6 mt-6">
            <div className="space-y-2">
              <label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground opacity-60">Objective Title</label>
              <Input 
                value={formData.title} 
                onChange={(e) => setFormData({...formData, title: e.target.value})}
                className="rounded-xl border-border bg-muted font-bold text-foreground"
                placeholder="Deployment name..."
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground opacity-60">Classification</label>
                <Select value={formData.type} onValueChange={(v) => setFormData({...formData, type: v})}>
                  <SelectTrigger className="rounded-xl border-border bg-muted font-bold">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="bg-card border-border">
                    <SelectItem value="meeting">Meeting</SelectItem>
                    <SelectItem value="task">Task</SelectItem>
                    <SelectItem value="reminder">Reminder</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground opacity-60">Visual Marker</label>
                <Input 
                  type="color" 
                  value={formData.color} 
                  onChange={(e) => setFormData({...formData, color: e.target.value})}
                  className="h-11 p-1 rounded-xl cursor-pointer border-border bg-muted"
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground opacity-60">T0 Start</label>
                <Input 
                  type="datetime-local" 
                  value={formData.start_time} 
                  onChange={(e) => setFormData({...formData, start_time: e.target.value})}
                  className="rounded-xl border-border bg-muted font-bold"
                />
              </div>
              <div className="space-y-2">
                <label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground opacity-60">T0 End</label>
                <Input 
                  type="datetime-local" 
                  value={formData.end_time} 
                  onChange={(e) => setFormData({...formData, end_time: e.target.value})}
                  className="rounded-xl border-border bg-muted font-bold"
                />
              </div>
            </div>
            <div className="space-y-2">
              <label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground opacity-60">Mission Intel</label>
              <Textarea 
                value={formData.description} 
                onChange={(e) => setFormData({...formData, description: e.target.value})}
                placeholder="Operational details..."
                className="rounded-xl border-border bg-muted font-medium"
              />
            </div>
          </div>
          <DialogFooter className="gap-3 mt-8">
            {selectedEvent && (
              <Button variant="ghost" onClick={handleDelete} className="text-red-600 hover:text-red-700 hover:bg-red-600/5 font-black uppercase tracking-widest text-[10px]">
                Purge Event
              </Button>
            )}
            <div className="flex gap-3 ml-auto">
              <Button variant="ghost" onClick={() => setIsModalOpen(false)} className="font-black uppercase tracking-widest text-[10px]">Abort</Button>
              <Button onClick={handleSave} className="bg-red-600 hover:bg-red-700 text-white font-black px-10 rounded-2xl shadow-xl shadow-red-500/20 uppercase tracking-widest text-[10px]">
                Commit Changes
              </Button>
            </div>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default CalendarPage;
