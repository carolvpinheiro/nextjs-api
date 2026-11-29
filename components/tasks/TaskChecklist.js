"use client";

import { useEffect, useState } from "react";
import {
  listTaskChecklistItems,
  createChecklistItem,
} from "../../lib/checklistItems";

export default function TaskChecklist({ taskId }) {
  const [items, setItems] = useState(null);
  const [error, setError] = useState("");
  const [isSaving, setIsSaving] = useState(false);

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

  async function handleAddItem(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const label = String(new FormData(form).get("label") ?? "").trim();

    if (!label) {
      setError("Enter a checklist item.");
      return;
    }
    setError("");
    setIsSaving(true);

    try {
      const session = JSON.parse(sessionStorage.getItem("jamjar-session"));
      if (!session?.token) {
        throw new Error("Please sign in to add a checklist item.");
      }
      await createChecklistItem(taskId, label, session.token);
      form.reset();

      try {
        // reload the list to get the ID assigned by the API
        setItems(await listTaskChecklistItems(taskId, session.token));
      } catch {
        // the POST succeeded, so report the refresh failure separately
        setError(
          "Item request accepted. Reload the page to check the checklist."
        );
      }
    } catch (error) {
      setError(
        error instanceof Error
          ? error.message
          : "Could not add the checklist item."
      );
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <section className="space-y-3 rounded-xl border border-[#E9E1E7] bg-white p-4">
      <h2 className="font-semibold">Checklist</h2>

      {error && (
        <p role="alert" className="text-sm text-red-700">
          {error}
        </p>
      )}

      {items === null ? (
        !error && (
          <p role="status" className="text-sm text-slate-600">
            Loading checklist…
          </p>
        )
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

      {items !== null && (
        <form onSubmit={handleAddItem} className="flex gap-2">
          <input
            name="label"
            aria-label="New checklist item"
            placeholder="Add an item"
            required
            disabled={isSaving}
            className="min-w-0 flex-1 rounded-lg border border-slate-300 px-3 py-2"
          />

          <button
            type="submit"
            disabled={isSaving}
            className="rounded-lg border border-slate-300 px-4 py-2 font-medium text-[#21665E] disabled:opacity-60"
          >
            {isSaving ? "Adding…" : "Add"}
          </button>
        </form>
      )}
    </section>
  );
}
