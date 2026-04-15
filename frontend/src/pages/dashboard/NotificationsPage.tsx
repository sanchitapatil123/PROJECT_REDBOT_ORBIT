import { Bell, CheckCircle2, AlertCircle, Info, Clock } from "lucide-react";

const notifications = [
  { id: 1, type: "info", title: "New Internal News", message: "A new company bulletin has been published in the News feed.", time: "2h ago" },
  { id: 2, type: "success", title: "Leave Approved", message: "Your request for leave from Mar 28 to Mar 30 has been approved.", time: "5h ago" },
  { id: 3, type: "alert", title: "Task Deadline", message: "Project 'RedBot Orbit' is reaching its deadline in 48 hours.", time: "1d ago" },
];

const NotificationsPage = () => {
  return (
    <div className="h-full flex flex-col gap-6 max-w-4xl mx-auto">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-black text-gray-900 tracking-tight">System Notifications</h1>
          <p className="text-sm text-gray-500 font-medium">Stay updated with your latest activities and alerts.</p>
        </div>
        <button className="text-xs font-black text-red-600 uppercase tracking-widest hover:text-red-700 transition">Mark all as read</button>
      </div>

      <div className="space-y-3">
        {notifications.map((n) => (
          <div key={n.id} className="glass-strong p-5 rounded-2xl border border-sidebar-border shadow-sm flex items-start gap-4 hover:shadow-md transition-all duration-300">
            <div className={`w-12 h-12 rounded-xl flex items-center justify-center shrink-0 ${
              n.type === 'success' ? 'bg-green-100 text-green-600' : 
              n.type === 'alert' ? 'bg-red-100 text-red-600' : 'bg-blue-100 text-blue-600'
            }`}>
              {n.type === 'success' ? <CheckCircle2 className="w-6 h-6" /> : 
               n.type === 'alert' ? <AlertCircle className="w-6 h-6" /> : <Info className="w-6 h-6" />}
            </div>
            <div className="flex-1">
              <div className="flex items-center justify-between mb-1">
                <h4 className="font-bold text-gray-900">{n.title}</h4>
                <span className="text-[10px] font-black text-gray-400 uppercase flex items-center gap-1">
                  <Clock className="w-3 h-3" /> {n.time}
                </span>
              </div>
              <p className="text-sm text-gray-600 font-medium leading-relaxed">{n.message}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default NotificationsPage;
