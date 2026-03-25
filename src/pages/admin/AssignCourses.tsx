import { useState } from "react";
import { motion } from "framer-motion";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { BookOpen, Plus, X, Send } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";

const AssignCourses = () => {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [showForm, setShowForm] = useState(false);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState("");
  const [videoUrl, setVideoUrl] = useState("");
  const [pdfUrl, setPdfUrl] = useState("");
  const [selectedUsers, setSelectedUsers] = useState<string[]>([]);
  const [targetRole, setTargetRole] = useState("");

  const { data: profiles } = useQuery({
    queryKey: ["assign-course-profiles"],
    queryFn: async () => {
      const { data } = await supabase.from("profiles").select("user_id, full_name");
      return data || [];
    },
  });

  const { data: roles } = useQuery({
    queryKey: ["assign-course-roles"],
    queryFn: async () => {
      const { data } = await supabase.from("user_roles").select("user_id, role");
      return data || [];
    },
  });

  const { data: courses } = useQuery({
    queryKey: ["admin-courses"],
    queryFn: async () => {
      const { data } = await supabase.from("courses").select("*").order("created_at", { ascending: false });
      return data || [];
    },
  });

  const createCourse = useMutation({
    mutationFn: async () => {
      // Create course
      const { data: course, error } = await supabase.from("courses").insert({
        title,
        description,
        category,
        video_url: videoUrl || null,
        pdf_url: pdfUrl || null,
        created_by: user?.id,
        target_roles: targetRole ? [targetRole as any] : null,
      }).select().single();
      if (error) throw error;

      // Assign to users
      let targetUsers = selectedUsers;
      if (targetRole && targetUsers.length === 0) {
        targetUsers = (roles || []).filter((r: any) => r.role === targetRole).map((r: any) => r.user_id);
      }

      if (targetUsers.length > 0) {
        const progressEntries = targetUsers.map(uid => ({
          course_id: course.id,
          user_id: uid,
          progress: 0,
          completed: false,
        }));
        await supabase.from("course_progress").insert(progressEntries);

        // Notifications
        const notifs = targetUsers.map(uid => ({
          user_id: uid,
          title: "New Course Assigned",
          message: `Course "${title}" has been assigned to you`,
          type: "course",
        }));
        await supabase.from("notifications").insert(notifs);
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-courses"] });
      toast.success("Course created and assigned!");
      setShowForm(false);
      setTitle(""); setDescription(""); setCategory(""); setVideoUrl(""); setPdfUrl(""); setSelectedUsers([]); setTargetRole("");
    },
    onError: () => toast.error("Failed to create course"),
  });

  return (
    <div className="space-y-6 max-w-5xl">
      <div className="flex justify-end">
        <Button onClick={() => setShowForm(!showForm)}>
          {showForm ? <><X className="w-3 h-3 mr-1" /> Cancel</> : <><Plus className="w-3 h-3 mr-1" /> Create & Assign Course</>}
        </Button>
      </div>

      {showForm && (
        <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} className="glass rounded-xl p-6 space-y-4">
          <h3 className="font-semibold">Create & Assign Course</h3>
          <Input placeholder="Course title" value={title} onChange={e => setTitle(e.target.value)} />
          <Textarea placeholder="Description" value={description} onChange={e => setDescription(e.target.value)} rows={3} />
          <Input placeholder="Category (e.g., Technical, Safety)" value={category} onChange={e => setCategory(e.target.value)} />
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
              {(profiles || []).map((p: any) => (
                <option key={p.user_id} value={p.user_id}>{p.full_name}</option>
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
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-center py-16 glass rounded-xl">
          <BookOpen className="w-12 h-12 mx-auto text-muted-foreground/50 mb-3" />
          <p className="text-muted-foreground">No courses created yet</p>
        </motion.div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {(courses || []).map((course: any, i: number) => (
            <motion.div key={course.id} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }} className="glass rounded-xl p-5">
              <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center mb-3">
                <BookOpen className="w-5 h-5 text-primary" />
              </div>
              <h4 className="font-semibold text-sm mb-1">{course.title}</h4>
              <p className="text-xs text-muted-foreground line-clamp-2 mb-2">{course.description || "No description"}</p>
              {course.category && <span className="text-xs px-2 py-0.5 rounded-full bg-muted text-muted-foreground">{course.category}</span>}
              {course.target_roles && (
                <div className="mt-2 flex gap-1">
                  {course.target_roles.map((r: string) => (
                    <span key={r} className="text-xs px-2 py-0.5 rounded-full bg-primary/10 text-primary capitalize">{r}</span>
                  ))}
                </div>
              )}
            </motion.div>
          ))}
        </div>
      )}
    </div>
  );
};

export default AssignCourses;
