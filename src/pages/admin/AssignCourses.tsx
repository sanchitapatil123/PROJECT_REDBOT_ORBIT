import { motion } from "framer-motion";

const AssignCourses = () => {
  return (
    <div className="space-y-6">
      <motion.h2 initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-2xl font-bold text-foreground">
        Course Assign
      </motion.h2>
    </div>
  );
};

export default AssignCourses;
