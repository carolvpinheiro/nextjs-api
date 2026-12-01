"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { listProjectMilestones } from "../../lib/milestones";
import { listProjectTasks } from "../../lib/tasks";

const linkClass = "text-sm font-semibold text-[#21665E] hover:underline";

function OverviewSection({ title, buttonLabel, onView, items, error, emptyMessage, children }) {
  return (
    <section className="space-y-3 rounded-xl border border-[#E9E1E7] bg-[#FAF8F5] p-4">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="font-semibold">{title}</h2>
        <button type="button" onClick={onView} className={linkClass}>
          {buttonLabel}
        </button>
      </div>
      {error ? (
        <p role="alert" className="text-sm text-red-700">{error}</p>
      ) : items === null ? (
        <p role="status" className="text-sm text-slate-600">Loading…</p>
      ) : items.length === 0 ? (
        <p className="text-sm text-slate-600">{emptyMessage}</p>
      ) : (
        <ul className="divide-y divide-[#E9E1E7]">{children}</ul>
      )}
    </section>
  );
}

export default function ProjectOverview({ projectId, description, onViewSection }) {
  const [tasks, setTasks] = useState(null);
  const [milestones, setMilestones] = useState(null);
  const [errors, setErrors] = useState({});

  useEffect(() => {
    let ignore = false;

    async function loadOverview() {
      try {
        const session = JSON.parse(sessionStorage.getItem("jamjar-session"));
        if (!session?.token) {
          throw new Error("Please sign in to view the project overview.");
        }

        // Load both lists in parallel so one failed request does not hide the other.
        const [taskResult, milestoneResult] = await Promise.allSettled([
          listProjectTasks(projectId, session.token),
          listProjectMilestones(projectId, session.token),
        ]);
        if (ignore) return;

        if (taskResult.status === "fulfilled") {
          setTasks(taskResult.value.filter((task) => task.status !== "done").slice(0, 3));
        }
        if (milestoneResult.status === "fulfilled") {
          // Put dated milestones first, in order of their due dates.
          setMilestones(
            milestoneResult.value
              .filter((milestone) => !milestone.completed_at)
              .sort((first, second) =>
                (first.due_date || "9999-12-31").localeCompare(
                  second.due_date || "9999-12-31"
                )
              )
              .slice(0, 3)
          );
        }
        setErrors({
          tasks: taskResult.status === "rejected" ? "Could not load project tasks." : "",
          milestones:
            milestoneResult.status === "rejected" ? "Could not load project milestones." : "",
        });
      } catch (error) {
        if (!ignore) {
          const message = error instanceof Error ? error.message : "Could not load the overview.";
          setErrors({ tasks: message, milestones: message });
        }
      }
    }

    loadOverview();

    // Ignore responses after switching tabs or projects.
    return () => {
      ignore = true;
    };
  }, [projectId]);

  return (
    <div className="space-y-5">
      <p className="whitespace-pre-wrap break-words text-slate-600">
        {/* Use a fallback when the description is missing or blank. */}
        {description?.trim() || "No description provided."}
      </p>

      <div className="grid gap-4 lg:grid-cols-2">
        <OverviewSection
          title="Open tasks"
          buttonLabel="View tasks"
          onView={() => onViewSection("tasks")}
          items={tasks}
          error={errors.tasks}
          emptyMessage="No open tasks to display."
        >
          {tasks?.map((task) => (
            <li key={task.id} className="break-words py-2">
              <Link href={`/tasks/${encodeURIComponent(task.id)}`} className={linkClass}>
                {task.name}
              </Link>
              {task.due_date && <p className="text-sm text-slate-600">Due {task.due_date}</p>}
            </li>
          ))}
        </OverviewSection>

        <OverviewSection
          title="Open milestones"
          buttonLabel="View milestones"
          onView={() => onViewSection("milestones")}
          items={milestones}
          error={errors.milestones}
          emptyMessage="No open milestones to display."
        >
          {milestones?.map((milestone) => (
            <li key={milestone.id} className="break-words py-2">
              <p className="text-sm font-semibold">{milestone.title}</p>
              <p className="text-sm text-slate-600">
                {milestone.due_date ? `Due ${milestone.due_date}` : "No due date"}
              </p>
            </li>
          ))}
        </OverviewSection>
      </div>
    </div>
  );
}
