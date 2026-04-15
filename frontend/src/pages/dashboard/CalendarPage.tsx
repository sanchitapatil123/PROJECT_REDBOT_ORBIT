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

const SOCKET_URL = "http://localhost:5000";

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
      const res = await axios.get("http://localhost:5000/api/calendar", {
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
        await axios.patch(`http://localhost:5000/api/calendar/${selectedEvent.id}`, formData, config);
        toast.success("Event updated");
      } else {
        await axios.post("http://localhost:5000/api/calendar", formData, config);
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
      await axios.delete(`http://localhost:5000/api/calendar/${selectedEvent.id}`, {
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
    <div className="flex flex-1 bg-white rounded-3xl overflow-hidden border border-gray-100 shadow-xl">
      {/* Sidebar */}
      <div className="w-72 border-r border-gray-100 p-6 flex flex-col gap-8 bg-gray-50/50">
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
            className="w-full h-12 rounded-2xl bg-white hover:bg-red-50 text-red-600 border border-red-100 shadow-sm transition-all group"
          >
            <Plus className="w-5 h-5 mr-2 group-hover:rotate-90 transition-transform" />
            <span className="font-semibold">Create Event</span>
          </Button>

        {/* Mini Calendar Placeholder */}
        <div className="space-y-4">
          <h4 className="text-xs font-bold text-gray-400 uppercase tracking-widest px-1">Filters</h4>
          <div className="space-y-2">
            {[
              { label: "Meetings", color: "bg-red-500", type: "meeting" },
              { label: "Tasks", color: "bg-orange-500", type: "task" },
              { label: "Leaves", color: "bg-red-700", type: "leave" },
              { label: "Reminders", color: "bg-gray-500", type: "reminder" },
            ].map(f => (
              <div key={f.label} className="flex items-center gap-3 px-3 py-2 rounded-xl border border-transparent hover:border-gray-200 hover:bg-white cursor-pointer transition-all">
                <div className={`w-3 h-3 rounded-full ${f.color}`} />
                <span className="text-sm font-medium text-gray-600">{f.label}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="mt-auto p-4 rounded-2xl bg-red-600 text-white shadow-lg shadow-red-200">
          <p className="text-xs opacity-80 mb-1">Today's Focus</p>
          <p className="font-bold">Sync & Innovate</p>
          <div className="flex items-center gap-2 mt-3 text-xs opacity-90">
            <Clock className="w-3 h-3" />
            <span>RedBot Orbit 2026</span>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 flex flex-col p-6">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div className="flex items-center gap-6">
            <h2 className="text-2xl font-bold font-display text-gray-900">
              {format(currentDate, "MMMM yyyy")}
            </h2>
            <div className="flex items-center bg-gray-100/50 p-1 rounded-xl border border-gray-100">
              <Button variant="ghost" size="icon" onClick={() => calendarRef.current?.getApi().prev()} className="hover:bg-white hover:shadow-sm">
                <ChevronLeft className="w-4 h-4" />
              </Button>
              <Button variant="ghost" className="text-sm font-bold px-4 hover:bg-white hover:shadow-sm" onClick={() => calendarRef.current?.getApi().today()}>
                Today
              </Button>
              <Button variant="ghost" size="icon" onClick={() => calendarRef.current?.getApi().next()} className="hover:bg-white hover:shadow-sm">
                <ChevronRight className="w-4 h-4" />
              </Button>
            </div>
          </div>
          
          <div className="bg-gray-100/50 p-1 rounded-xl border border-gray-100 flex gap-1">
            {['dayGridMonth', 'timeGridWeek', 'timeGridDay', 'listWeek'].map(view => (
              <Button 
                key={view}
                variant="ghost" 
                size="sm" 
                className="capitalize text-xs font-bold px-4 hover:bg-white hover:shadow-sm data-[active=true]:bg-white data-[active=true]:text-red-600 data-[active=true]:shadow-md"
                onClick={() => calendarRef.current?.getApi().changeView(view)}
              >
                {view.replace('dayGrid', '').replace('timeGrid', '').replace('Week', ' Week').replace('Month', ' Month').replace('Day', ' Day').replace('list', 'List')}
              </Button>
            ))}
          </div>
        </div>

        <div className="flex-1 relative">
          <style>{`
            .fc { font-family: 'Inter', sans-serif; height: 100% !important; border: none !important; }
            .fc-theme-standard td, .fc-theme-standard th { border: 1px solid #f3f4f6 !important; }
            .fc .fc-scrollgrid { border: none !important; }
            .fc-col-header { background: #f9fafb; border-radius: 12px 12px 0 0; }
            .fc-col-header-cell { padding: 12px 0 !important; font-weight: 700 !important; color: #9ca3af !important; font-size: 0.65rem !important; text-transform: uppercase !important; letter-spacing: 0.05em !important; border: none !important; }
            .fc-daygrid-day-number { padding: 8px 12px !important; font-size: 0.85rem !important; color: #374151 !important; font-weight: 600 !important; }
            .fc-day-today { background: #fff !important; }
            .fc-day-today .fc-daygrid-day-number { background: #DC2626 !important; color: white !important; border-radius: 50% !important; min-width: 28px !important; height: 28px !important; display: flex !important; align-items: center !important; justify-content: center !important; margin: 4px !important; }
            .fc-event { padding: 4px 8px !important; border-radius: 8px !important; border: none !important; box-shadow: 0 4px 6px -1px rgb(0 0 0 / 0.1) !important; font-size: 0.75rem !important; font-weight: 600 !important; }
            .fc-daygrid-event-harness { margin-top: 4px !important; }
            .fc-toolbar { display: none !important; }
            .fc-list-event-graphic { border-radius: 50%; }
            .fc-list-event-title b { color: #DC2626; }
          `}</style>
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
                await axios.patch(`http://localhost:5000/api/calendar/${info.event.id}`, {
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
                await axios.patch(`http://localhost:5000/api/calendar/${info.event.id}`, {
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

      {/* Event Dialog */}
      <Dialog open={isModalOpen} onOpenChange={setIsModalOpen}>
        <DialogContent className="sm:max-w-[425px] rounded-3xl">
          <DialogHeader>
            <DialogTitle className="text-2xl font-bold text-gray-900">
              {selectedEvent ? "Edit Event" : "New Event"}
            </DialogTitle>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="space-y-2">
              <label className="text-sm font-bold text-gray-500">Event Title</label>
              <Input 
                value={formData.title} 
                onChange={(e) => setFormData({...formData, title: e.target.value})}
                placeholder="Team Sync..."
                className="rounded-xl border-gray-100 focus:ring-red-500"
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <label className="text-sm font-bold text-gray-500">Type</label>
                <Select value={formData.type} onValueChange={(v) => setFormData({...formData, type: v})}>
                  <SelectTrigger className="rounded-xl border-gray-100">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="meeting">Meeting</SelectItem>
                    <SelectItem value="task">Task</SelectItem>
                    <SelectItem value="reminder">Reminder</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <label className="text-sm font-bold text-gray-500">Color</label>
                <Input 
                  type="color" 
                  value={formData.color} 
                  onChange={(e) => setFormData({...formData, color: e.target.value})}
                  className="h-10 p-1 rounded-xl cursor-pointer"
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <label className="text-sm font-bold text-gray-500">Start</label>
                <Input 
                  type="datetime-local" 
                  value={formData.start_time} 
                  onChange={(e) => setFormData({...formData, start_time: e.target.value})}
                  className="rounded-xl border-gray-100"
                />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-bold text-gray-500">End</label>
                <Input 
                  type="datetime-local" 
                  value={formData.end_time} 
                  onChange={(e) => setFormData({...formData, end_time: e.target.value})}
                  className="rounded-xl border-gray-100"
                />
              </div>
            </div>
            <div className="space-y-2">
              <label className="text-sm font-bold text-gray-500">Description</label>
              <Textarea 
                value={formData.description} 
                onChange={(e) => setFormData({...formData, description: e.target.value})}
                placeholder="Details about the event..."
                className="rounded-xl border-gray-100"
              />
            </div>
          </div>
          <DialogFooter className="gap-2 sm:justify-between">
            {selectedEvent && (
              <Button variant="ghost" onClick={handleDelete} className="text-red-500 hover:text-red-600 hover:bg-red-50 font-bold">
                Delete
              </Button>
            )}
            <div className="flex gap-2 ml-auto">
              <Button variant="ghost" onClick={() => setIsModalOpen(false)} className="font-bold">Cancel</Button>
              <Button onClick={handleSave} className="bg-red-600 hover:bg-red-700 text-white font-bold px-8 rounded-xl shadow-lg shadow-red-100">
                Save
              </Button>
            </div>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default CalendarPage;
