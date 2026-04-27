import { motion, AnimatePresence } from "framer-motion";
import { useAuth } from "@/hooks/useAuth";
import { useEffect, useState } from "react";
import axios from "axios";
import { 
  FolderKanban, Plus, FileText, ExternalLink, X, 
  ChevronDown, ChevronRight, User, Calendar, 
  Target, Layers, Activity, CheckCircle2, Clock
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { 
  Dialog, DialogContent, DialogHeader, 
  DialogTitle, DialogTrigger, DialogDescription 
} from "@/components/ui/dialog";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { API_BASE } from "@/config";



const ProjectsPage = () => {
  const { token, user, role } = useAuth();
  const [projects, setProjects] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [expandedProjectId, setExpandedProjectId] = useState<string | null>(null);
  
  const [form, setForm] = useState({ 
    title: "", 
    description: "", 
    start_date: "", 
    end_date: "",
    phases: [
      { name: "Discovery Phase", description: "Initial research and requirements gathering", status: "pending" }
    ]
  });

  const fetchProjects = async () => {
    try {
      setLoading(true);
      const res = await axios.get(`${API_BASE}/projects-v2`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setProjects(res.data || []);
    } catch(err) { 
      console.error(err);
      toast.error("Failed to load strategic roadmaps");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (token) fetchProjects();
  }, [token]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await axios.post(`${API_BASE}/projects-v2`, form, { 
        headers: { Authorization: `Bearer ${token}` } 
      });
      
      toast.success("Strategic Roadmap deployed successfully!");
      setOpen(false);
      setForm({ title: "", description: "", start_date: "", end_date: "", phases: [{ name: "Discovery Phase", description: "", status: "pending" }] });
      fetchProjects();
    } catch(err) {
      toast.error("Deployment failed check system role permissions");
    }
  };

  const togglePhase = async (project: any) => {
    if (expandedProjectId === project.id) {
      setExpandedProjectId(null);
      return;
    }

    // Fetch phases for this project
    try {
      const res = await axios.get(`${API_BASE}/projects-v2/${project.id}/phases`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      const updatedProjects = projects.map(p => 
        p.id === project.id ? { ...p, phases: res.data } : p
      );
      setProjects(updatedProjects);
      setExpandedProjectId(project.id);
    } catch (err) {
      toast.error("Failed to fetch operational phases");
    }
  };

  const handleStatusUpdate = async (phaseId: string, status: string, projectId: string) => {
    try {
      await axios.patch(`${API_BASE}/projects-v2/phases/${phaseId}`, { status }, {
        headers: { Authorization: `Bearer ${token}` }
      });
      toast.success("Phase priority updated");
      
      // Refresh only this project's phases
      const res = await axios.get(`${API_BASE}/projects-v2/${projectId}/phases`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setProjects(projects.map(p => p.id === projectId ? { ...p, phases: res.data } : p));
    } catch (err) {
      toast.error("Authorization denied");
    }
  };

  const addPhaseToForm = () => {
    setForm({
      ...form,
      phases: [...form.phases, { name: "", description: "", status: "pending" }]
    });
  };

  return (
    <div className="p-6 space-y-8 animate-in fade-in duration-700">
      <div className="flex items-center justify-between bg-white-premium p-8 rounded-[35px] border border-border bg-white/50 dark:bg-black/20 backdrop-blur-3xl relative overflow-hidden">
        <div className="absolute top-0 right-0 w-64 h-64 bg-red-600/5 blur-[80px] -z-10 rounded-full" />
        <div className="flex items-center gap-6">
          <div className="p-4 bg-red-600 rounded-2xl shadow-xl shadow-red-600/20">
            <FolderKanban className="w-8 h-8 text-white" />
          </div>
          <div>
            <h1 className="text-3xl font-black text-foreground tracking-tighter uppercase ">Roadmap Operations</h1>
            <p className="text-[10px] font-black text-red-600/60 uppercase tracking-[0.4em] mt-1">Multi-Phase Project Lifecycle Hub</p>
          </div>
        </div>

        {(role === 'admin' || role === 'team_leader') && (
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button className="h-16 px-10 rounded-2xl bg-red-600 text-white font-black uppercase text-xs tracking-widest shadow-xl shadow-red-600/20 hover:bg-neutral-900 transition-all active:scale-95 flex items-center gap-3">
              <Plus className="w-5 h-5" /> Deploy Roadmap
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-3xl bg-background border border-border rounded-[40px] p-0 overflow-hidden max-h-[90vh]">
            <div className="p-8 bg-gradient-to-br from-red-600 to-red-800 text-white relative">
              <DialogTitle className="text-2xl font-black uppercase tracking-tighter ">Initiate New Roadmap</DialogTitle>
              <DialogDescription className="text-white/60 text-[10px] font-bold uppercase tracking-widest mt-1">Define multi-phase operational objectives</DialogDescription>
              <Target className="absolute -bottom-4 -right-4 w-32 h-32 text-white/5" />
            </div>
            <form onSubmit={handleSubmit} className="p-8 space-y-6 overflow-y-auto max-h-[60vh] custom-scrollbar">
              <div className="space-y-4">
                <div className="space-y-2">
                  <Label className="text-[10px] font-black uppercase tracking-widest ml-1">Strategic Objective</Label>
                  <Input value={form.title} onChange={e => setForm({...form, title: e.target.value})} required className="h-14 bg-foreground/5 border-border rounded-xl font-bold" />
                </div>
                <div className="space-y-2">
                  <Label className="text-[10px] font-black uppercase tracking-widest ml-1">Comprehensive Intel</Label>
                  <Textarea value={form.description} onChange={e => setForm({...form, description: e.target.value})} className="bg-foreground/5 border-border rounded-xl font-medium min-h-[100px]" />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label className="text-[10px] font-black uppercase tracking-widest ml-1">Deployment Start</Label>
                    <Input type="date" value={form.start_date} onChange={e => setForm({...form, start_date: e.target.value})} className="h-14 bg-foreground/5 border-border rounded-xl font-bold" />
                  </div>
                  <div className="space-y-2">
                    <Label className="text-[10px] font-black uppercase tracking-widest ml-1">Projected End</Label>
                    <Input type="date" value={form.end_date} onChange={e => setForm({...form, end_date: e.target.value})} className="h-14 bg-foreground/5 border-border rounded-xl font-bold" />
                  </div>
                </div>
              </div>

              <div className="space-y-4 pt-6 border-t border-border">
                <div className="flex items-center justify-between mb-4">
                   <h3 className="text-xs font-black uppercase tracking-[0.2em] text-red-600 flex items-center gap-2"><Layers className="w-4 h-4" /> Operational Phases</h3>
                   <Button type="button" variant="outline" size="sm" onClick={addPhaseToForm} className="rounded-xl border-dashed border-red-600/30 text-red-600 text-[10px] font-black uppercase px-4 h-10 hover:bg-red-600 hover:text-white transition-all">
                      <Plus className="w-3.5 h-3.5 mr-1" /> Add Phase
                   </Button>
                </div>
                
                {form.phases.map((phase, idx) => (
                  <div key={idx} className="p-4 bg-foreground/5 rounded-2xl border border-border space-y-3">
                    <Input 
                      placeholder="Phase Name (e.g. Discovery, Testing)" 
                      value={phase.name} 
                      onChange={e => {
                        const newPhases = [...form.phases];
                        newPhases[idx].name = e.target.value;
                        setForm({...form, phases: newPhases});
                      }}
                      className="bg-background font-bold text-[11px] h-10 border-border"
                    />
                    <Textarea 
                      placeholder="Phase specifics..." 
                      value={phase.description} 
                      onChange={e => {
                        const newPhases = [...form.phases];
                        newPhases[idx].description = e.target.value;
                        setForm({...form, phases: newPhases});
                      }}
                      className="bg-background text-[10px] font-medium min-h-[60px] border-border"
                    />
                  </div>
                ))}
              </div>

              <div className="pt-6 border-t border-border mt-8">
                 <Button type="submit" disabled={!form.title} className="w-full h-16 bg-red-600 text-white rounded-2xl font-black uppercase tracking-[0.2em] shadow-xl hover:bg-neutral-900 transition-all disabled:opacity-50">Authorize Deployment</Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
        )}
      </div>

      <div className="grid grid-cols-1 gap-6">
        {projects.length > 0 ? (
          projects.map((project, i) => (
            <motion.div 
              key={project.id} 
              initial={{ opacity: 0, y: 20 }} 
              animate={{ opacity: 1, y: 0 }} 
              transition={{ delay: i * 0.1 }}
              className="group flex flex-col bg-white-premium rounded-[40px] border border-border overflow-hidden transition-all hover:bg-white dark:hover:bg-[#0c0c0c] hover:shadow-2xl"
            >
              <div className="p-8 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-8">
                <div className="flex items-center gap-6 flex-1">
                  <div className="w-16 h-16 rounded-[24px] bg-red-600/10 flex items-center justify-center border border-red-600/10 group-hover:bg-red-600 transition-colors duration-500">
                    <Target className="w-7 h-7 text-red-600 group-hover:text-white" />
                  </div>
                  <div>
                    <h3 className="text-xl font-black text-foreground uppercase tracking-tight ">{project.title}</h3>
                    <div className="flex items-center gap-4 mt-1.5 font-bold text-[9px] text-muted-foreground uppercase tracking-widest">
                       <span className="flex items-center gap-1.5"><Calendar className="w-3 h-3" /> {project.start_date || 'N/A'} - {project.end_date || 'N/A'}</span>
                       <span className="flex items-center gap-1.5"><Layers className="w-3 h-3" /> {project.total_phases || 0} Phases</span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-8 w-full lg:w-auto">
                   <div className="flex-1 lg:w-48 space-y-2">
                      <div className="flex justify-between text-[10px] font-black uppercase tracking-widest">
                         <span>Mission Progress</span>
                         <span className="text-red-600">{project.total_phases ? Math.round((project.completed_phases / project.total_phases) * 100) : 0}%</span>
                      </div>
                      <div className="h-2 bg-foreground/5 rounded-full overflow-hidden border border-border">
                         <motion.div 
                            initial={{ width: 0 }} 
                            animate={{ width: `${project.total_phases ? (project.completed_phases / project.total_phases) * 100 : 0}%` }}
                            className="h-full bg-red-600 shadow-[0_0_10px_rgba(220,38,38,0.5)]" 
                         />
                      </div>
                   </div>

                   <Button 
                     onClick={() => togglePhase(project)} 
                     variant="ghost" 
                     className="h-14 w-14 rounded-2xl bg-foreground/5 border border-border group-hover:bg-red-600 group-hover:text-white transition-all duration-300"
                   >
                     {expandedProjectId === project.id ? <ChevronDown className="w-5 h-5" /> : <ChevronRight className="w-5 h-5" />}
                   </Button>
                </div>
              </div>

              <AnimatePresence>
                {expandedProjectId === project.id && (
                  <motion.div 
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: "auto", opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    className="overflow-hidden bg-foreground/[0.01] border-t border-border"
                  >
                    <div className="p-10 space-y-8">
                       <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
                          <div className="space-y-4">
                             <h4 className="text-[10px] font-black text-red-600 uppercase tracking-[0.3em]">Operational Intel</h4>
                             <p className="text-sm font-medium text-muted-foreground leading-relaxed  border-l-4 border-red-600/20 pl-6 py-2">
                               {project.description || "No strategic overview provided for this operational roadmap."}
                             </p>
                          </div>
                          
                          <div className="space-y-6">
                             <h4 className="text-[10px] font-black text-red-600 uppercase tracking-[0.3em]">Phase Sequence</h4>
                             <div className="space-y-4">
                                {project.phases?.map((phase: any, idx: number) => (
                                   <div key={idx} className="flex items-center gap-4 group/phase p-4 rounded-2xl hover:bg-white dark:hover:bg-white/5 border border-transparent hover:border-border transition-all">
                                      <div className={cn(
                                        "w-8 h-8 rounded-lg flex items-center justify-center shrink-0 border",
                                        phase.status === 'done' ? "bg-green-500/10 text-green-500 border-green-500/20" : "bg-foreground/5 text-muted-foreground border-border"
                                      )}>
                                         {phase.status === 'done' ? <CheckCircle2 className="w-4 h-4" /> : <Clock className="w-4 h-4" />}
                                      </div>
                                      <div className="flex-1">
                                         <p className="text-[11px] font-black uppercase tracking-tight">{phase.name}</p>
                                         <p className="text-[9px] font-bold text-muted-foreground line-clamp-1">{phase.description}</p>
                                      </div>
                                      {(role === 'admin' || role === 'team_leader') && (
                                         <Button 
                                            size="sm" 
                                            variant="ghost" 
                                            className={cn(
                                              "h-8 text-[9px] font-black uppercase tracking-widest",
                                              phase.status === 'done' ? "text-orange-500" : "text-green-600"
                                            )}
                                            onClick={() => handleStatusUpdate(phase.id, phase.status === 'done' ? 'pending' : 'done', project.id)}
                                         >
                                            {phase.status === 'done' ? 'Revoke' : 'Finalize'}
                                         </Button>
                                      )}
                                   </div>
                                ))}
                             </div>
                             {(role === 'admin' || role === 'team_leader') && (
                                <Button variant="outline" className="w-full border-dashed border-red-600/30 text-red-600 text-[10px] font-black uppercase h-14 rounded-2xl hover:bg-red-600 hover:text-white transition-all">
                                   <Plus className="w-4 h-4 mr-2" /> Inject Phase Expansion
                                </Button>
                             )}
                          </div>
                       </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>
          ))
        ) : (
          <div className="bg-white rounded-[40px] p-24 text-center border-2 border-dashed border-border flex flex-col items-center gap-6 opacity-40">
            <FolderKanban className="w-16 h-16 text-muted-foreground animate-pulse" />
            <div className="space-y-2">
              <p className="text-sm font-black uppercase tracking-widest">No Operational Roadmaps Found</p>
              <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">Initiate Deployment Protocol to Begin</p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default ProjectsPage;
