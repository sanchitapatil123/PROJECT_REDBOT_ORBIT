import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Users, X, MessageCircle, User as UserIcon, Circle, Search } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { cn } from "@/lib/utils";
import axios from "axios";
import { API_BASE, SOCKET_URL } from "@/config";

interface UserStatus {
  id: string;
  full_name: string;
  role: string;
  department: string;
  avatar_url: string;
  isOnline: boolean;
}

const CollaborationSidebar = ({ 
  onlineUserIds, 
  onSelectUser 
}: { 
  onlineUserIds: string[], 
  onSelectUser: (user: UserStatus) => void 
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [users, setUsers] = useState<UserStatus[]>([]);
  const [search, setSearch] = useState("");
  const { token, user: currentUser } = useAuth();

  useEffect(() => {
    const fetchUsers = async () => {
      try {
        const res = await axios.get(`${API_BASE}/users`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        setUsers(res.data.map((u: any) => ({
          ...u,
          isOnline: onlineUserIds.includes(u.id)
        })));
      } catch (err) {
        console.error("Failed to fetch collaboration users", err);
      }
    };
    if (token) fetchUsers();
  }, [token, onlineUserIds]);

  const filteredUsers = users
    .filter(u => u.id !== currentUser?.id)
    .filter(u => u.full_name.toLowerCase().includes(search.toLowerCase()));

  return (
    <>
      {/* Toggle Button */}
      <motion.button
        whileHover={{ scale: 1.1 }}
        whileTap={{ scale: 0.9 }}
        onClick={() => setIsOpen(true)}
        className="fixed right-6 bottom-6 z-40 w-14 h-14 rounded-full bg-primary text-white flex items-center justify-center shadow-lg hover:shadow-primary/40 transition-all glow-red"
      >
        <Users className="w-6 h-6" />
        {onlineUserIds.length > 0 && (
          <span className="absolute -top-1 -right-1 w-5 h-5 bg-green-500 rounded-full border-2 border-background text-[10px] font-bold flex items-center justify-center">
            {onlineUserIds.length}
          </span>
        )}
      </motion.button>

      <AnimatePresence>
        {isOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsOpen(false)}
              className="fixed inset-0 bg-black/40  z-[60]"
            />
            <motion.aside
              initial={{ x: "100%" }}
              animate={{ x: 0 }}
              exit={{ x: "100%" }}
              transition={{ duration: 0.25, ease: "circOut" }}
              className="fixed right-0 top-0 h-screen w-80 bg-white dark:bg-gray-100 shadow-2xl z-[70] flex flex-col border-l border-gray-100 dark:border-white/5 transition-all duration-300"
            >
              <div className="p-4 bg-red-600/90  text-white flex items-center justify-between border-b border-white/20">
                <div>
                  <h2 className="text-xl font-bold flex items-center gap-2">
                    <Users className="w-5 h-5" />
                    Directory
                  </h2>
                  <p className="text-xs opacity-80 font-medium">Collaborate in real-time</p>
                </div>
                <Button variant="ghost" size="icon" onClick={() => setIsOpen(false)} className="text-white hover:bg-white/20">
                  <X className="w-5 h-5" />
                </Button>
              </div>

              <div className="p-4 bg-gray-50/50 dark:bg-white/5 border-b border-gray-100 dark:border-white/5">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                  <Input 
                    placeholder="Search colleagues..." 
                    className="pl-9 bg-white dark:bg-white/5 border-gray-100 dark:border-white/10 h-10 text-foreground placeholder:text-muted-foreground"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                  />
                </div>
              </div>

              <div className="flex-1 overflow-y-auto custom-scrollbar p-2 space-y-1">
                {filteredUsers.length === 0 ? (
                  <div className="p-8 text-center text-muted-foreground">
                    <p className="text-sm">No matches found</p>
                  </div>
                ) : (
                  filteredUsers.map((user) => (
                    <button
                      key={user.id}
                      onClick={() => {
                        onSelectUser(user);
                        setIsOpen(false);
                      }}
                      className="w-full flex items-center gap-3 p-3 rounded-xl transition-all hover:bg-sidebar-accent/50 group text-left relative"
                    >
                      <div className="relative">
                        <div className="w-10 h-10 rounded-full bg-primary/10 border border-primary/20 flex items-center justify-center">
                          {user.avatar_url ? (
                            <img src={user.avatar_url.startsWith('http') ? user.avatar_url : `${SOCKET_URL}${user.avatar_url}`} className="w-full h-full rounded-full object-cover" />
                          ) : (
                            <UserIcon className="w-5 h-5 text-primary" />
                          )}
                        </div>
                        <Circle 
                          className={cn(
                            "absolute -bottom-0.5 -right-0.5 w-3.5 h-3.5 rounded-full border-2 border-white dark:border-[#0a0a0a] fill-current",
                            user.isOnline ? "text-green-500" : "text-zinc-400"
                          )}
                        />
                      </div>
                      <div className="flex-1 min-w-0">
                        <h4 className="text-sm font-bold truncate group-hover:text-primary transition-colors">
                          {user.full_name}
                        </h4>
                        <p className="text-[10px] uppercase font-black tracking-tighter text-muted-foreground truncate opacity-70">
                          {user.department || "Operations"} • {user.role}
                        </p>
                      </div>
                      <MessageCircle className="w-4 h-4 text-primary opacity-0 group-hover:opacity-100 transition-opacity" />
                    </button>
                  ))
                )}
              </div>

              <div className="p-4 border-t border-sidebar-border bg-black/10">
                <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-widest text-muted-foreground">
                  <span>Privacy Mode Active</span>
                  <div className="flex items-center gap-1">
                    <div className="w-1.5 h-1.5 bg-green-500 rounded-full animate-pulse" />
                    Encrypted
                  </div>
                </div>
              </div>
            </motion.aside>
          </>
        )}
      </AnimatePresence>
    </>
  );
};

export default CollaborationSidebar;
