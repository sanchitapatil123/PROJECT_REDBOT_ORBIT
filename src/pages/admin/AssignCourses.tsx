import { motion } from "framer-motion";
import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";

const AssignCourses = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const [form, setForm] = useState({ title: "", description: "", video_url: "", pdf_url: "", category: "" });

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const { error } = await supabase.from("courses").insert({ ...form, created_by: user?.id });
    if (!error) {
      toast({ title: "Course added!" });
      setForm({ title: "", description: "", video_url: "", pdf_url: "", category: "" });
    }
  };

  return (
    <div className="space-y-6">
      <motion.h2 initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="font-display text-2xl font-bold text-foreground">Assign Courses</motion.h2>
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="glass rounded-xl p-6 max-w-lg">
        <form onSubmit={submit} className="space-y-4">
          <div><Label>Course Title</Label><Input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} required className="bg-secondary/50 border-border/60" /></div>
          <div><Label>Description</Label><Textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="bg-secondary/50 border-border/60" /></div>
          <div><Label>Video URL</Label><Input value={form.video_url} onChange={(e) => setForm({ ...form, video_url: e.target.value })} placeholder="https://..." className="bg-secondary/50 border-border/60" /></div>
          <div><Label>PDF URL</Label><Input value={form.pdf_url} onChange={(e) => setForm({ ...form, pdf_url: e.target.value })} placeholder="https://..." className="bg-secondary/50 border-border/60" /></div>
          <div><Label>Category</Label><Input value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} placeholder="e.g., Machine Vision" className="bg-secondary/50 border-border/60" /></div>
          <Button type="submit" className="w-full glow-red">Add Course</Button>
        </form>
      </motion.div>
    </div>
  );
};

export default AssignCourses;
