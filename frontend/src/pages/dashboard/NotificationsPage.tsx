import { motion } from "framer-motion";
import { Bell, CheckCircle2, AlertCircle, Info, Clock, ShieldCheck, Zap, Layers, RefreshCw, Target } from "lucide-react";
import { cn } from "@/lib/utils";

const notifications = [
  { id: 1, type: "info", title: "Global Sync Success", message: "Personnel memory banks have been synchronized with the Central Hub.", time: "2m ago", urgency: "LOW" },
  { id: 2, type: "success", title: "Mission Points Secured", message: "Your deployment request for 'Logistics Alpha' has been authorized.", time: "5h ago", urgency: "HIGH" },
  { id: 3, type: "alert", title: "Temporal Deadline", message: "Operation 'RedBot Orbit' reaches Terminal Phase in 48 hours.", time: "1d ago", urgency: "CRITICAL" },
];

const NotificationsPage = () => {
  return (
    <div className="space-y-8 pb-12 relative h-full">
      {/* Tactical Background Overlay */}
      <div className="absolute inset-0 -z-20 opacity-30 bg-[url('https://www.transparenttextures.com/patterns/carbon-fibre.png')]" />
      <div className="absolute top-0 right-0 w-[600px] h-[600px] bg-red-600/5 blur-[150px] -z-30 rounded-full animate-pulse" />

      {/* Main Terminal Header */}
      <div className="bg-white-premium p-10 rounded-[50px] border border-white/5 bg-white dark:bg-black/40 backdrop-blur-3xl relative overflow-hidden group shadow-3xl">
          <div className="absolute top-0 right-0 w-full h-[1px] bg-gradient-to-r from-transparent via-red-600 to-transparent animate-scan opacity-20" />
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-8 relative z-10">
             <div className="flex items-center gap-8">
                <div className="relative">
                   <div className="w-20 h-20 rounded-[28px] bg-red-600 flex items-center justify-center shadow-[0_15px_40px_rgba(220,38,38,0.4)] glow-red border border-white/10 group-hover:rotate-6 transition-all duration-700">
                      <Bell className="w-10 h-10 text-white animate-bounce" />
                   </div>
                   <div className="absolute -bottom-1 -right-1 w-7 h-7 rounded-xl bg-neutral-900 border border-white/10 flex items-center justify-center">
                      <Zap className="w-3.5 h-3.5 text-red-600" />
                   </div>
                </div>
                <div>
                   <div className="flex items-center gap-3 mb-1">
                      <span className="text-[9px] font-black text-red-600 uppercase tracking-[0.5em] animate-pulse">Telemetry Active</span>
                      <div className="w-1.5 h-1.5 rounded-full bg-red-600 shadow-[0_0_8px_rgba(220,38,38,0.8)]" />
                   </div>
                   <h1 className="text-4xl font-black text-foreground tracking-[-0.05em] uppercase  leading-none mb-1">
                     Signal <span className="text-red-600">Interception</span>
                   </h1>
                   <p className="text-[9px] font-black text-muted-foreground uppercase tracking-[0.3em] flex items-center gap-2">
                     <Layers className="w-3 h-3" /> System Logs & Operational Alerts
                   </p>
                </div>
             </div>

             <div className="flex items-center gap-6 p-5 px-8 rounded-[30px] bg-white/5 border border-white/5 ">
                <button className="text-[10px] font-black text-red-600 uppercase tracking-widest hover:text-red-700 transition flex items-center gap-2">
                  <RefreshCw className="w-3 h-3" /> Wipe Stream
                </button>
             </div>
          </div>
      </div>

      <div className="space-y-4 relative z-10 max-w-5xl mx-auto">
        {notifications.map((n, i) => (
          <motion.div 
            key={n.id}
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: i * 0.1 }}
            className="bg-white-premium p-6 rounded-[35px] border border-white/5 bg-white/5 backdrop-blur-3xl shadow-xl flex items-center gap-6 group hover:bg-white/10 hover:border-red-600/20 transition-all duration-500 overflow-hidden relative"
          >
            <div className={cn(
              "w-16 h-16 rounded-[22px] flex items-center justify-center shrink-0 border border-white/10 shadow-lg group-hover:scale-110 transition-transform duration-500",
              n.type === 'success' ? 'bg-green-600/10 text-green-500' : 
              n.type === 'alert' ? 'bg-red-600/20 text-red-600 shadow-[0_0_20px_rgba(220,38,38,0.2)]' : 'bg-blue-600/10 text-blue-500'
            )}>
              {n.type === 'success' ? <CheckCircle2 className="w-7 h-7" /> : 
               n.type === 'alert' ? <AlertCircle className="w-7 h-7 animate-pulse" /> : <Info className="w-7 h-7" />}
            </div>
            
            <div className="flex-1">
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-3">
                   <h4 className="text-lg font-black text-foreground uppercase tracking-tight ">{n.title}</h4>
                   <span className={cn(
                     "text-[8px] font-black px-2 py-0.5 rounded-full border",
                     n.urgency === 'CRITICAL' ? "bg-red-600 text-white border-white/20" : "bg-white/5 text-muted-foreground border-white/5"
                   )}>
                     {n.urgency}
                   </span>
                </div>
                <span className="text-[9px] font-black text-muted-foreground uppercase tracking-[0.2em] flex items-center gap-1.5 opacity-40 group-hover:opacity-100 transition-opacity">
                  <Clock className="w-3 h-3" /> {n.time}
                </span>
              </div>
              <p className="text-[13px] font-medium text-muted-foreground leading-relaxed tracking-tight group-hover:text-foreground transition-colors max-w-2xl">{n.message}</p>
            </div>

            <div className="absolute right-0 top-0 bottom-0 w-24 bg-gradient-to-l from-red-600/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none" />
            
            <div className="flex flex-col gap-2 shrink-0 opacity-0 group-hover:opacity-100 transition-opacity ml-4">
               <button className="p-2 rounded-xl bg-white/5 hover:bg-white/10 text-muted-foreground hover:text-red-600 transition-all border border-white/5">
                  <Target className="w-4 h-4" />
               </button>
            </div>
          </motion.div>
        ))}

        {notifications.length === 0 && (
          <div className="py-32 text-center bg-white-premium rounded-[40px] border border-dashed border-white/10">
             <ShieldCheck className="w-16 h-16 mx-auto mb-4 text-muted-foreground opacity-10" />
             <p className="text-[10px] font-black uppercase text-muted-foreground tracking-[0.4em] opacity-30 ">No incoming signals detected in secure channel</p>
          </div>
        )}
      </div>

      {/* Status Footer */}
      <div className="flex justify-center pt-8">
         <div className="flex items-center gap-4 bg-white/5 border border-white/5 px-6 py-2 rounded-full ">
            <div className="flex items-center gap-2">
               <div className="w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse" />
               <span className="text-[8px] font-black text-white/40 uppercase tracking-widest">Feed Sync Table</span>
            </div>
            <div className="w-[1px] h-3 bg-white/10" />
            <span className="text-[8px] font-black text-white/20 uppercase tracking-widest">Latency: 28ms</span>
         </div>
      </div>
    </div>
  );
};

export default NotificationsPage;
