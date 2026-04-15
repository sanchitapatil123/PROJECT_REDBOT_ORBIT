import { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, Image as ImageIcon, Video, Download, X, Upload, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { Input } from "@/components/ui/input";
import { toast } from "@/hooks/use-toast";

interface MediaItem {
  id: string;
  title: string;
  description: string | null;
  category: string | null;
  media_type: string;
  file_url: string;
  file_name: string | null;
  uploaded_by: string | null;
  created_at: string;
}

const Movements = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [tab, setTab] = useState<"image" | "video">("image");
  const [media, setMedia] = useState<MediaItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [preview, setPreview] = useState<MediaItem | null>(null);
  const [uploading, setUploading] = useState(false);
  const [showUpload, setShowUpload] = useState(false);
  const [uploadTitle, setUploadTitle] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    fetchMedia();
  }, []);

  const fetchMedia = async () => {
    const { data } = await supabase.from("media").select("*").order("created_at", { ascending: false });
    if (data) setMedia(data as MediaItem[]);
    setLoading(false);
  };

  const filtered = media.filter((m) => m.media_type === tab);

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !user) return;
    setUploading(true);

    const isVideo = file.type.startsWith("video/");
    const mediaType = isVideo ? "video" : "image";
    const ext = file.name.split(".").pop();
    const path = `${Date.now()}_${Math.random().toString(36).slice(2)}.${ext}`;

    const { error: uploadError } = await supabase.storage.from("media").upload(path, file);
    if (uploadError) {
      toast({ title: "Upload failed", description: uploadError.message, variant: "destructive" });
      setUploading(false);
      return;
    }

    const { data: urlData } = supabase.storage.from("media").getPublicUrl(path);

    await supabase.from("media").insert({
      title: uploadTitle || file.name,
      media_type: mediaType,
      file_url: urlData.publicUrl,
      file_name: file.name,
      uploaded_by: user.id,
    });

    toast({ title: "Uploaded successfully!" });
    setUploadTitle("");
    setShowUpload(false);
    setUploading(false);
    fetchMedia();
  };

  const handleDownload = async (item: MediaItem) => {
    const a = document.createElement("a");
    a.href = item.file_url;
    a.download = item.file_name || item.title;
    a.target = "_blank";
    a.rel = "noopener noreferrer";
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  return (
    <div className="min-h-screen bg-gradient-dark relative overflow-hidden">
      <div className="absolute inset-0 bg-gradient-radial-red" />

      <div className="relative z-10 max-w-6xl mx-auto px-6 py-10">
        {/* Header */}
        <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} className="mb-6">
          <Button variant="ghost" onClick={() => navigate("/landing")} className="text-muted-foreground hover:text-foreground">
            <ArrowLeft className="w-4 h-4 mr-2" /> Back
          </Button>
        </motion.div>

        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="text-center mb-10">
          <h1 className="text-3xl md:text-5xl font-display font-bold mb-3">
            <span className="text-gradient-red">Movements</span>
          </h1>
          <p className="text-muted-foreground">Company gallery — images & videos</p>
        </motion.div>

        {/* Tabs */}
        <div className="flex justify-center gap-4 mb-8">
          {(["image", "video"] as const).map((t) => (
            <motion.button
              key={t}
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={() => setTab(t)}
              className={`flex items-center gap-2 px-6 py-3 rounded-xl font-display text-sm font-semibold transition-all duration-300 ${
                tab === t
                  ? "bg-primary text-primary-foreground glow-red"
                  : "glass text-muted-foreground hover:text-foreground border border-border/50"
              }`}
            >
              {t === "image" ? <ImageIcon className="w-4 h-4" /> : <Video className="w-4 h-4" />}
              {t === "image" ? "Images" : "Videos"}
            </motion.button>
          ))}
        </div>

        {/* Grid */}
        {loading ? (
          <div className="text-center text-muted-foreground py-20">Loading...</div>
        ) : filtered.length === 0 ? (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-center py-20">
            <p className="text-muted-foreground text-lg">No {tab}s uploaded yet.</p>
            {user && (
              <Button className="mt-4 glow-red" onClick={() => setShowUpload(true)}>
                <Upload className="w-4 h-4 mr-2" /> Upload {tab === "image" ? "Image" : "Video"}
              </Button>
            )}
          </motion.div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {filtered.map((item, i) => (
              <motion.div
                key={item.id}
                initial={{ opacity: 0, y: 30 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.05 }}
                whileHover={{ y: -4, scale: 1.02 }}
                className="glass rounded-xl overflow-hidden border border-border/50 hover:border-primary/40 hover:glow-red-sm transition-all duration-300 group cursor-pointer"
                onClick={() => setPreview(item)}
              >
                {item.media_type === "image" ? (
                  <div className="aspect-video bg-secondary/30 overflow-hidden">
                    <img src={item.file_url} alt={item.title} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
                  </div>
                ) : (
                  <div className="aspect-video bg-secondary/30 flex items-center justify-center relative overflow-hidden">
                    <video src={item.file_url} className="w-full h-full object-cover" muted />
                    <div className="absolute inset-0 flex items-center justify-center bg-background/40">
                      <div className="w-14 h-14 rounded-full bg-primary/80 flex items-center justify-center glow-red">
                        <Video className="w-6 h-6 text-primary-foreground" />
                      </div>
                    </div>
                  </div>
                )}
                <div className="p-4">
                  <h3 className="font-display text-sm font-semibold text-foreground truncate">{item.title}</h3>
                  <p className="text-xs text-muted-foreground mt-1">{new Date(item.created_at).toLocaleDateString()}</p>
                </div>
              </motion.div>
            ))}
          </div>
        )}

        {/* Upload FAB */}
        {user && (
          <motion.button
            whileHover={{ scale: 1.1 }}
            whileTap={{ scale: 0.9 }}
            onClick={() => setShowUpload(true)}
            className="fixed bottom-8 right-8 w-14 h-14 rounded-full bg-primary text-primary-foreground flex items-center justify-center glow-red-lg shadow-2xl z-50"
          >
            <Plus className="w-6 h-6" />
          </motion.button>
        )}
      </div>

      {/* Upload Modal */}
      <AnimatePresence>
        {showUpload && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-background/80 backdrop-blur-sm z-50 flex items-center justify-center p-4"
            onClick={() => setShowUpload(false)}
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              className="glass-strong rounded-2xl p-6 w-full max-w-md space-y-4"
            >
              <h2 className="font-display text-lg font-bold text-foreground">Upload Media</h2>
              <Input
                placeholder="Title (optional)"
                value={uploadTitle}
                onChange={(e) => setUploadTitle(e.target.value)}
                className="bg-secondary/30 border-border"
              />
              <input
                ref={fileRef}
                type="file"
                accept="image/*,video/*"
                className="hidden"
                onChange={handleUpload}
              />
              <Button
                className="w-full glow-red"
                disabled={uploading}
                onClick={() => fileRef.current?.click()}
              >
                {uploading ? "Uploading..." : "Choose File & Upload"}
              </Button>
              <Button variant="ghost" className="w-full" onClick={() => setShowUpload(false)}>Cancel</Button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Preview Modal */}
      <AnimatePresence>
        {preview && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-background/90 backdrop-blur-md z-50 flex flex-col items-center justify-center p-4"
            onClick={() => setPreview(null)}
          >
            <motion.div
              initial={{ scale: 0.9 }}
              animate={{ scale: 1 }}
              exit={{ scale: 0.9 }}
              onClick={(e) => e.stopPropagation()}
              className="max-w-4xl w-full max-h-[85vh] flex flex-col"
            >
              <div className="flex justify-between items-center mb-4">
                <h2 className="font-display text-lg font-bold text-foreground truncate">{preview.title}</h2>
                <div className="flex gap-2">
                  <Button size="sm" variant="outline" onClick={() => handleDownload(preview)} className="border-primary/30">
                    <Download className="w-4 h-4 mr-1" /> Download
                  </Button>
                  <Button size="icon" variant="ghost" onClick={() => setPreview(null)}>
                    <X className="w-5 h-5" />
                  </Button>
                </div>
              </div>
              <div className="rounded-xl overflow-hidden flex-1 flex items-center justify-center bg-secondary/20">
                {preview.media_type === "image" ? (
                  <img src={preview.file_url} alt={preview.title} className="max-w-full max-h-[75vh] object-contain" />
                ) : (
                  <video src={preview.file_url} controls autoPlay className="max-w-full max-h-[75vh]" />
                )}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default Movements;
