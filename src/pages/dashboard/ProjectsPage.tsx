import { motion } from "framer-motion";
import { useAuth } from "@/hooks/useAuth";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { FolderKanban, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";

const ProjectsPage = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const [projects, setProjects] = useState<any[]>([]);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ title: "", problem_statement: "", technologies: "", time_spent: "", description: "" });

  useEffect(() => {
    if (!user) return;
    supabase.from("projects").select("*").eq("user_id", user.id).order("created_at", { ascending: false })
      .then(({ data }) => setProjects(data || []));
  }, [user]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    const { error } = await supabase.from("projects").insert({
      user_id: user.id,
      title: form.title,
      problem_statement: form.problem_statement,
      technologies: form.technologies.split(",").map((t) => t.trim()),
      time_spent: form.time_spent,
      description: form.description,
    });
    if (!error) {
      toast({ title: "Project submitted!" });
      setOpen(false);
      setForm({ title: "", problem_statement: "", technologies: "", time_spent: "", description: "" });
      const { data } = await supabase.from("projects").select("*").eq("user_id", user.id).order("created_at", { ascending: false });
      setProjects(data || []);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <motion.h2 initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="font-display text-2xl font-bold text-foreground">
          Projects
        </motion.h2>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button className="glow-red"><Plus className="w-4 h-4 mr-2" />Add Project</Button>
          </DialogTrigger>
          <DialogContent className="bg-card border-border">
            <DialogHeader><DialogTitle className="font-display">Submit New Project</DialogTitle></DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div><Label>Title</Label><Input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} required className="bg-secondary/50 border-border/60" /></div>
              <div><Label>Problem Statement</Label><Textarea value={form.problem_statement} onChange={(e) => setForm({ ...form, problem_statement: e.target.value })} className="bg-secondary/50 border-border/60" /></div>
              <div><Label>Technologies (comma-separated)</Label><Input value={form.technologies} onChange={(e) => setForm({ ...form, technologies: e.target.value })} className="bg-secondary/50 border-border/60" /></div>
              <div><Label>Time Spent</Label><Input value={form.time_spent} onChange={(e) => setForm({ ...form, time_spent: e.target.value })} placeholder="e.g., 2 weeks" className="bg-secondary/50 border-border/60" /></div>
              <div><Label>Description</Label><Textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="bg-secondary/50 border-border/60" /></div>
              <Button type="submit" className="w-full glow-red">Submit Project</Button>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {projects.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {projects.map((p, i) => (
            <motion.div key={p.id} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }} className="glass rounded-xl p-6 space-y-3">
              <h3 className="font-display text-lg font-semibold text-foreground">{p.title}</h3>
              {p.problem_statement && <p className="text-sm text-muted-foreground">{p.problem_statement}</p>}
              {p.technologies?.length > 0 && (
                <div className="flex flex-wrap gap-1">
                  {p.technologies.map((t: string) => (
                    <span key={t} className="text-xs px-2 py-1 rounded-full bg-primary/10 text-primary">{t}</span>
                  ))}
                </div>
              )}
              <div className="flex justify-between text-xs text-muted-foreground">
                <span>Time: {p.time_spent || "N/A"}</span>
                <span className="capitalize">{p.status}</span>
              </div>
            </motion.div>
          ))}
        </div>
      ) : (
        <div className="glass rounded-xl p-12 text-center">
          <FolderKanban className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
          <p className="text-muted-foreground">No projects yet. Click "Add Project" to submit your first project.</p>
        </div>
      )}
    </div>
  );
};

export default ProjectsPage;
