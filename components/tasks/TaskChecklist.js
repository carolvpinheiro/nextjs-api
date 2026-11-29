"use client";

import { useEffect, useState } from "react";
import { listTaskChecklistItems } from "../../lib/checklistItems";

export default function TaskChecklist({ taskId }) {
  const [items, setItems] = useState(null);
  const [error, setError] = useState("");

  // fetches the checklist from the API as soon as the TaskChecklist is displayed
  useEffect(() => {
    let ignore = false;

    async function loadChecklist() {
      try {
        const session = JSON.parse(sessionStorage.getItem("jamjar-session"));
        if (!session?.token) {
          throw new Error("Please sign in to view the checklist.");
        }
        const checklist = await listTaskChecklistItems(taskId, session.token);

        if (!ignore) setItems(checklist);
      } catch (error) {
        if (!ignore) {
          setError(
            error instanceof Error
              ? error.message
              : "Could not load the checklist."
          );
        }
      }
    }

    loadChecklist();

    // ignore late responses after leaving the task or switching tasks
    return () => {
      ignore = true;
    };
  }, [taskId]);

  return (
    <section className="space-y-3 rounded-xl border border-[#E9E1E7] bg-white p-4">
      <h2 className="font-semibold">Checklist</h2>

      {error ? (
        <p role="alert" className="text-sm text-red-700">
          {error}
        </p>
      ) : items === null ? (
        <p role="status" className="text-sm text-slate-600">
          Loading checklist…
        </p>
      ) : items.length === 0 ? (
        <p className="text-sm text-slate-600">No checklist items yet.</p>
      ) : (
        <ul className="space-y-2">
          {items.map((item) => {
            const isCompleted = Number(item.completed) === 1;

            return (
              <li key={item.id}>
                <label className="flex items-start gap-2">
                  <input
                    type="checkbox"
                    checked={isCompleted}
                    disabled
                    className="mt-1 size-4 shrink-0 accent-[#21665E]"
                  />
                  <span
                    className={isCompleted ? "text-slate-500 line-through" : ""}
                  >
                    {item.label}
                  </span>
                </label>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
