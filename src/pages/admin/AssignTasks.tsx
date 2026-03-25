import { useState } from "react";
import { motion } from "framer-motion";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { ClipboardList, Plus, X, Send } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";

const AssignTasks = () => {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [showForm, setShowForm] = useState(false);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [deadline, setDeadline] = useState("");
  const [selectedUser, setSelectedUser] = useState("");

  const { data: profiles } = useQuery({
    queryKey: ["assign-profiles"],
    queryFn: async () => {
      const { data } = await supabase.from("profiles").select("user_id, full_name, department");
      return data || [];
    },
  });

  const { data: allTasks } = useQuery({
    queryKey: ["admin-all-tasks"],
    queryFn: async () => {
      const { data } = await supabase.from("tasks").select("*").order("created_at", { ascending: false });
      return data || [];
    },
  });

  const assignTask = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.from("tasks").insert({
        title,
        description,
        deadline: deadline || null,
        user_id: selectedUser,
        assigned_by: user?.id,
        status: "pending",
      });
      if (error) throw error;
      // Create notification
      await supabase.from("notifications").insert({
        user_id: selectedUser,
        title: "New Task Assigned",
        message: `Task "${title}" has been assigned to you`,
        type: "task",
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-all-tasks"] });
      toast.success("Task assigned successfully!");
      setShowForm(false);
      setTitle(""); setDescription(""); setDeadline(""); setSelectedUser("");
    },
    onError: () => toast.error("Failed to assign task"),
  });

  const statusColors: Record<string, string> = {
    pending: "bg-muted text-muted-foreground",
    in_progress: "bg-yellow-500/15 text-yellow-700",
    completed: "bg-green-500/15 text-green-700",
    delayed: "bg-destructive/15 text-destructive",
  };

  return (
    <div className="space-y-6 max-w-5xl">
      <div className="flex justify-end">
        <Button onClick={() => setShowForm(!showForm)}>
          {showForm ? <><X className="w-3 h-3 mr-1" /> Cancel</> : <><Plus className="w-3 h-3 mr-1" /> Assign New Task</>}
        </Button>
      </div>

      {showForm && (
        <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} className="glass rounded-xl p-6 space-y-4">
          <h3 className="font-semibold">Assign Task</h3>
          <Input placeholder="Task title" value={title} onChange={e => setTitle(e.target.value)} />
          <Textarea placeholder="Description" value={description} onChange={e => setDescription(e.target.value)} rows={3} />
          <Input type="datetime-local" value={deadline} onChange={e => setDeadline(e.target.value)} />
          <select
            value={selectedUser}
            onChange={e => setSelectedUser(e.target.value)}
            className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm"
          >
            <option value="">Select Employee</option>
            {(profiles || []).map((p: any) => (
              <option key={p.user_id} value={p.user_id}>{p.full_name} {p.department ? `(${p.department})` : ""}</option>
            ))}
          </select>
          <Button onClick={() => assignTask.mutate()} disabled={!title || !selectedUser} className="w-full">
            <Send className="w-3 h-3 mr-1" /> Assign Task
          </Button>
        </motion.div>
      )}

      {/* Task List */}
      <div className="space-y-3">
        {(allTasks || []).length === 0 ? (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-center py-16 glass rounded-xl">
            <ClipboardList className="w-12 h-12 mx-auto text-muted-foreground/50 mb-3" />
            <p className="text-muted-foreground">No tasks assigned yet</p>
          </motion.div>
        ) : (
          (allTasks || []).map((task: any, i: number) => {
            const assignedTo = profiles?.find((p: any) => p.user_id === task.user_id);
            return (
              <motion.div key={task.id} initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.03 }} className="glass rounded-xl p-4 flex items-center justify-between">
                <div className="flex items-center gap-3 flex-1">
                  <div className={`w-9 h-9 rounded-lg flex items-center justify-center ${statusColors[task.status] || "bg-muted"}`}>
                    <ClipboardList className="w-4 h-4" />
                  </div>
                  <div>
                    <h4 className="font-medium text-sm">{task.title}</h4>
                    <p className="text-xs text-muted-foreground">Assigned to: {(assignedTo as any)?.full_name || "Unknown"}</p>
                  </div>
                </div>
                <span className={`text-xs px-2 py-0.5 rounded-full capitalize ${statusColors[task.status] || "bg-muted"}`}>
                  {task.status?.replace("_", " ")}
                </span>
              </motion.div>
            );
          })
        )}
      </div>
    </div>
  );
};

export default AssignTasks;
