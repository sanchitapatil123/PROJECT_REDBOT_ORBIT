import { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useNavigate } from "react-router-dom";
import { 
  Image as ImageIcon, Video, Plus, X, Download, 
  Upload, Play, Maximize2, Filter, Search
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";
import { useAuth } from "@/hooks/useAuth";

// Mock tactical media for "Movements" gallery
const initialMedia = [
  { id: "1", title: "Automated Robotic Arm Calibration", type: "video", url: "https://v1.pinimg.com/videos/mc/720p/47/45/ed/4745ed0eec38a43cea86f373a08d179e.mp4", date: "2026-04-20", category: "Robotics" },
  { id: "2", title: "Precision Inspection Hub", type: "image", url: "https://images.unsplash.com/photo-1581091226825-a6a2a5aee158?auto=format&fit=crop&q=80&w=800", date: "2026-04-21", category: "Manufacturing" },
  { id: "3", title: "Neural Processing Center", type: "image", url: "https://images.unsplash.com/photo-1558494949-ef010cbdcc48?auto=format&fit=crop&q=80&w=800", date: "2026-04-22", category: "Infrastructure" },
  { id: "4", title: "Smart Logistics Stream", type: "video", url: "https://v1.pinimg.com/videos/mc/720p/fb/14/08/fb140889218d6e32d18400010996a604.mp4", date: "2026-04-23", category: "Logistics" },
];

const Movements = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [tab, setTab] = useState<"image" | "video">("image");
  const [media, setMedia] = useState(initialMedia);
  const [search, setSearch] = useState("");
  const [preview, setPreview] = useState<any | null>(null);
  const [showUpload, setShowUpload] = useState(false);
  const [uploading, setUploading] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const filtered = media.filter((m) => m.type === tab && m.title.toLowerCase().includes(search.toLowerCase()));

  const handleUploadClick = () => {
    if (!user) {
      toast.error("Authentication required to upload tactical media.");
      navigate("/login?role=junior");
      return;
    }
    fileRef.current?.click();
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploading(true);
    // Simulate upload delay
    setTimeout(() => {
      const newMedia = {
        id: Math.random().toString(36).substr(2, 9),
        title: file.name.split('.')[0],
        type: file.type.startsWith('video') ? "video" : "image",
        url: URL.createObjectURL(file),
        date: new Date().toISOString().split('T')[0],
        category: "Uploads"
      };
      setMedia([newMedia, ...media]);
      setUploading(false);
      toast.success("Tactical media uploaded to Orbit Stream.");
    }, 1500);
  };

  return (
    <div className="min-h-screen bg-black relative overflow-hidden font-outfit">
      
      {/* Background Video */}
      <div className="absolute inset-0 z-0">
        <div className="absolute inset-0 bg-black/20 z-10" />
        <video autoPlay muted loop playsInline className="w-full h-full object-cover opacity-90">
          <source src="https://v1.pinimg.com/videos/mc/720p/47/45/ed/4745ed0eec38a43cea86f373a08d179e.mp4" type="video/mp4" />
        </video>
      </div>

      <div className="relative z-10 max-w-7xl mx-auto px-6 pt-12 pb-20">


        {/* Toolbar */}
        <div className="flex flex-col md:flex-row gap-6 items-center justify-between mb-12 bg-white/[0.03] p-4 rounded-3xl border border-white/10 backdrop-blur-2xl">
          <div className="flex gap-2">
            {(["image", "video"] as const).map((t) => (
              <button
                key={t}
                onClick={() => setTab(t)}
                className={`px-8 py-3 rounded-2xl text-[10px] font-black uppercase tracking-widest transition-all ${
                  tab === t 
                    ? "bg-red-600 text-white shadow-xl shadow-red-600/20" 
                    : "bg-white/5 text-white/40 hover:bg-white/10 hover:text-white"
                }`}
              >
                {t === "image" ? <ImageIcon className="inline w-3 h-3 mr-2" /> : <Video className="inline w-3 h-3 mr-2" />}
                {t}s
              </button>
            ))}
          </div>

          <div className="relative w-full md:w-96">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-white/20" />
            <Input 
              placeholder="Filter stream data..." 
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="bg-white/5 border-white/10 pl-12 h-12 rounded-2xl text-xs uppercase font-bold tracking-wider focus:ring-red-600"
            />
          </div>

          <Button onClick={handleUploadClick} className="bg-white text-black hover:bg-red-600 hover:text-white transition-all font-black uppercase text-[10px] tracking-widest px-8 rounded-2xl h-12">
             <Upload className="w-4 h-4 mr-2" /> 
             {uploading ? "Uploading..." : "Sync Media"}
          </Button>
          <input ref={fileRef} type="file" onChange={handleFileChange} className="hidden" accept="image/*,video/*" />
        </div>

        {/* Media Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-8">
          <AnimatePresence mode="popLayout">
            {filtered.map((item, i) => (
              <motion.div
                key={item.id}
                layout
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.9 }}
                transition={{ delay: i * 0.05 }}
                whileHover={{ y: -10 }}
                className="group relative aspect-square rounded-[2rem] overflow-hidden border border-white/10 bg-white/[0.02] cursor-pointer"
                onClick={() => setPreview(item)}
              >
                <div className="absolute inset-0 z-10 bg-gradient-to-t from-black via-transparent to-transparent opacity-60 group-hover:opacity-80 transition-opacity" />
                
                {item.type === "image" ? (
                  <img src={item.url} alt={item.title} className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700" />
                ) : (
                  <div className="w-full h-full relative">
                    <video src={item.url} className="w-full h-full object-cover" muted />
                    <div className="absolute inset-0 flex items-center justify-center z-20">
                      <div className="w-12 h-12 rounded-full bg-white/20 backdrop-blur-md flex items-center justify-center border border-white/30 group-hover:bg-red-600 group-hover:border-red-600 transition-all">
                        <Play className="w-5 h-5 text-white fill-white" />
                      </div>
                    </div>
                  </div>
                )}

                <div className="absolute bottom-6 left-6 right-6 z-20">
                  <span className="text-[8px] font-black uppercase tracking-[0.3em] text-red-500 mb-2 block">{item.category}</span>
                  <h3 className="text-sm font-black text-white uppercase tracking-tight line-clamp-2 leading-none">{item.title}</h3>
                  <div className="mt-4 flex items-center justify-between opacity-0 group-hover:opacity-100 transition-all transform translate-y-4 group-hover:translate-y-0">
                    <span className="text-[9px] font-bold text-white/40 uppercase">{item.date}</span>
                    <div className="flex gap-2">
                       <button className="w-8 h-8 rounded-lg bg-white/10 hover:bg-red-600 flex items-center justify-center transition-colors">
                         <Maximize2 className="w-3 h-3 text-white" />
                       </button>
                    </div>
                  </div>
                </div>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      </div>

      {/* Preview Modal */}
      <AnimatePresence>
        {preview && (
          <motion.div 
            initial={{ opacity: 0 }} 
            animate={{ opacity: 1 }} 
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[100] bg-black/95 backdrop-blur-xl flex items-center justify-center p-6"
            onClick={() => setPreview(null)}
          >
            <button className="absolute top-8 right-8 w-12 h-12 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white transition-all">
               <X size={24} />
            </button>

            <motion.div 
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              className="max-w-6xl w-full aspect-video rounded-[3rem] overflow-hidden border border-white/10 bg-black relative"
            >
              {preview.type === "image" ? (
                <img src={preview.url} alt={preview.title} className="w-full h-full object-contain" />
              ) : (
                <video src={preview.url} controls autoPlay className="w-full h-full" />
              )}
              
              <div className="absolute bottom-10 left-10 right-10 bg-black/40 backdrop-blur-md p-8 rounded-3xl border border-white/10">
                 <div className="flex justify-between items-center">
                    <div>
                      <span className="text-xs font-black text-red-600 uppercase tracking-widest mb-2 block">{preview.category}</span>
                      <h2 className="text-3xl font-black text-white uppercase tracking-tighter">{preview.title}</h2>
                    </div>
                    <Button onClick={() => window.open(preview.url, '_blank')} className="bg-white text-black hover:bg-red-600 hover:text-white font-black uppercase tracking-widest px-8 h-14 rounded-2xl">
                       <Download className="w-5 h-5 mr-3" /> Source
                    </Button>
                 </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default Movements;
