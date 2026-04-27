import { useState } from "react";
import { motion } from "framer-motion";
import { useAuth } from "@/hooks/useAuth";
import axios from "axios";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { BookOpen, Plus, X, Send, PlayCircle, FileText } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";

const AssignCourses = () => {
  const { token } = useAuth();
  const queryClient = useQueryClient();
  const [showForm, setShowForm] = useState(false);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState("Software");
  const [videoUrl, setVideoUrl] = useState("");
  const [pdfUrl, setPdfUrl] = useState("");
  const [selectedUsers, setSelectedUsers] = useState<string[]>([]);
  const [targetRole, setTargetRole] = useState("");
  const authHeader = { headers: { Authorization: `Bearer ${token}` } };

  const { data: employees } = useQuery({
    queryKey: ["assign-course-employees"],
    queryFn: async () => {
      const res = await axios.get("http://localhost:5000/api/users", authHeader);
      return res.data || [];
    },
    enabled: !!token,
  });

  const { data: courses } = useQuery({
    queryKey: ["admin-courses-list"],
    queryFn: async () => {
      const res = await axios.get("http://localhost:5000/api/courses", authHeader);
      return res.data || [];
    },
    enabled: !!token,
  });

  const createCourse = useMutation({
    mutationFn: async () => {
      await axios.post("http://localhost:5000/api/courses", {
        title,
        description,
        category,
        video_url: videoUrl || null,
        pdf_url: pdfUrl || null,
        target_roles: targetRole ? [targetRole] : [],
        assigned_user_ids: selectedUsers
      }, authHeader);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-courses-list"] });
      toast.success("Course created and assigned!");
      setShowForm(false);
      setTitle(""); setDescription(""); setCategory(""); setVideoUrl(""); setPdfUrl(""); setSelectedUsers([]); setTargetRole("");
    },
    onError: () => toast.error("Failed to create course"),
  });

  return (
    <div className="space-y-6 w-full flex-1">
      <div className="flex justify-end">
        <Button onClick={() => setShowForm(!showForm)}>
          {showForm ? <><X className="w-3 h-3 mr-1" /> Cancel</> : <><Plus className="w-3 h-3 mr-1" /> Create & Assign Course</>}
        </Button>
      </div>

      {showForm && (
        <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} className="bg-white rounded-xl p-6 space-y-4">
          <h3 className="font-semibold">Create & Assign Course</h3>
          <Input placeholder="Course title" value={title} onChange={e => setTitle(e.target.value)} />
          <Textarea placeholder="Course description..." value={description} onChange={e => setDescription(e.target.value)} rows={3} className="rounded-xl border-gray-100" />
          <div>
            <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest ml-1 mb-1.5 block">Module Category</label>
            <select 
              value={category} 
              onChange={e => setCategory(e.target.value)} 
              className="w-full rounded-xl border-2 border-gray-100 bg-white px-4 py-2.5 text-sm font-bold text-gray-700 outline-none focus:border-red-500 transition-colors"
            >
              <option value="Software">Software Engineering</option>
              <option value="Hardware">Hardware Systems</option>
              <option value="Electrical">Electrical Works</option>
            </select>
          </div>
          <Input placeholder="Video URL (optional)" value={videoUrl} onChange={e => setVideoUrl(e.target.value)} />
          <Input placeholder="PDF URL (optional)" value={pdfUrl} onChange={e => setPdfUrl(e.target.value)} />
          <div>
            <label className="text-xs text-muted-foreground">Assign to role group:</label>
            <select value={targetRole} onChange={e => setTargetRole(e.target.value)} className="w-full mt-1 rounded-lg border border-input bg-background px-3 py-2 text-sm">
              <option value="">Select role (optional)</option>
              <option value="intern">Intern</option>
              <option value="junior">Junior Employee</option>
              <option value="senior">Senior Employee</option>
            </select>
          </div>
          <div>
            <label className="text-xs text-muted-foreground">Or assign to specific employees:</label>
            <select multiple value={selectedUsers} onChange={e => setSelectedUsers(Array.from(e.target.selectedOptions, o => o.value))} className="w-full mt-1 rounded-lg border border-input bg-background px-3 py-2 text-sm h-24">
              {(employees || []).map((p: any) => (
                <option key={p.id} value={p.id}>{p.full_name}</option>
              ))}
            </select>
          </div>
          <Button onClick={() => createCourse.mutate()} disabled={!title} className="w-full">
            <Send className="w-3 h-3 mr-1" /> Create & Assign
          </Button>
        </motion.div>
      )}

      {/* Course List */}
      {(courses || []).length === 0 ? (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-center py-16 bg-white rounded-2xl border border-dashed border-white/10">
          <BookOpen className="w-12 h-12 mx-auto text-muted-foreground/30 mb-3" />
          <p className="text-muted-foreground font-medium uppercase tracking-widest text-xs">No active courses found</p>
        </motion.div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {(courses || []).map((course: any, i: number) => (
            <motion.div 
              key={course.id} 
              initial={{ opacity: 0, scale: 0.95 }} 
              animate={{ opacity: 1, scale: 1 }} 
              transition={{ delay: i * 0.05 }} 
              className="bg-white/5 border border-white/10 rounded-3xl p-6 hover:border-primary/40 transition-all flex flex-col group overflow-hidden relative"
            >
              <div className="absolute top-0 right-0 p-3 flex gap-2">
                <span className="px-2 py-0.5 rounded-full bg-primary/10 text-primary text-[10px] font-bold uppercase tracking-widest border border-primary/20">Active</span>
              </div>

              <div className="flex items-center gap-3 mb-4">
                <div className="w-11 h-11 rounded-2xl bg-primary/10 flex items-center justify-center border border-primary/10">
                  <BookOpen className="w-6 h-6 text-primary" />
                </div>
                <div>
                   <h4 className="font-bold text-sm text-foreground truncate max-w-[150px]">{course.title}</h4>
                   <span className="text-[10px] font-extrabold text-primary uppercase tracking-widest">{course.category || "General"}</span>
                </div>
              </div>

              <p className="text-xs text-muted-foreground line-clamp-2 mb-4 flex-1 font-medium leading-relaxed">
                {course.description || "Official learning module for RedBot Orbit employees."}
              </p>

              {course.target_roles && (
                <div className="mb-6 flex gap-1 flex-wrap">
                  {((Array.isArray(course.target_roles) ? course.target_roles : (typeof course.target_roles === 'string' ? JSON.parse(course.target_roles) : []))).map((r: string) => (
                    <span key={r} className="text-[9px] px-2 py-1 rounded-lg bg-white/5 text-muted-foreground uppercase font-bold tracking-wider border border-white/5">{r}</span>
                  ))}
                </div>
              )}

              <div className="grid grid-cols-2 gap-2 pt-2 border-t border-white/5">
                {course.video_url && (
                   <button className="flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-primary/10 text-primary text-[10px] font-bold uppercase tracking-wider hover:bg-primary/20 transition-all">
                      <PlayCircle className="w-3.5 h-3.5" /> Video
                   </button>
                )}
                {course.pdf_url && (
                   <button className="flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-white/5 text-foreground text-[10px] font-bold uppercase tracking-wider hover:bg-white/10 transition-all border border-white/10">
                      <FileText className="w-3.5 h-3.5" /> PDF
                   </button>
                )}
              </div>
            </motion.div>
          ))}
        </div>
      )}
    </div>
  );
};

export default AssignCourses;
