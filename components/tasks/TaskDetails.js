import TaskChecklist from "./TaskChecklist";
import TaskComments from "../comments/TaskComments";

export default function TaskDetails({ task }) {
  return (
    <div className="space-y-4">
      {/* Move the existing task details card here. */}

      <TaskChecklist taskId={task.id} />
      <TaskComments taskId={task.id} />
    </div>
  );
}
