"use client";

import { useEffect, useState } from "react";
import {
  listTaskChecklistItems,
  createChecklistItem,
  updateChecklistItem,
  deleteChecklistItem,
} from "../../lib/checklistItems";
import TrashIcon from "../icons/TrashIcon";

export default function TaskChecklist({ taskId }) {
  const [items, setItems] = useState(null);
  const [error, setError] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  // store the new checklist item lable
  const [pendingLabel, setPendingLabel] = useState("");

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
      const newItem = await createChecklistItem(taskId, label, session.token);

      // clear the input once the API accepts the creation request
      form.reset();
      if (newItem) {
        // if the API returns the saved item with its ID, add it immediately
        setItems((currentItems) => [...currentItems, newItem]);
        return;
      }
      // show a temporary row while Laravel processes the accepted request
      setPendingLabel(label);
      // remember the IDs already on screen, since two items can share a label
      const existingIds = new Set(items.map((item) => item.id));

      try {
        // check the list up to tree times
        // each attempt sends only a GET request
        for (let attempt = 0; attempt < 3; attempt += 1) {
          const latestItems = await listTaskChecklistItems(
            taskId,
            session.token
          );
          setItems(latestItems);

          // matching label with a new ID indicates that the item has appeared
          const itemAppeared = latestItems.some(
            (item) => item.label === label && !existingIds.has(item.id)
          );

          // stop checking as soon as the refreshed list includes the item
          if (itemAppeared) return;

          if (attempt < 2) {
            // wait one second before the next check. Skip the wait after the last one
            await new Promise((resolve) => setTimeout(resolve, 1000));
          }
        }

        setError(
          "Item request accepted. It may take a little longer to appear."
        );
      } catch {
        // the POST was accepted, but a subsequent GET failed
        setError(
          "Item request accepted, but the checklist could not be refreshed."
        );
      }
    } catch (error) {
      setError(
        error instanceof Error
          ? error.message
          : "Could not add the checklist item."
      );
    } finally {
      // remove the temporary row and re-enable Add when the attempt ends
      setPendingLabel("");
      setIsSaving(false);
    }
  }

  async function handleCompleteItem(item, checked) {
    setError("");
    setIsSaving(true);
    try {
      const session = JSON.parse(sessionStorage.getItem("jamjar-session"));
      if (!session?.token) {
        throw new Error("Please sign in to update a checklist item.");
      }

      const completed = checked ? 1 : 0;

      // keep the item's label and task association when updating its status
      await updateChecklistItem(
        item.id,
        { task_id: taskId, label: item.label, completed },
        session.token
      );

      // update the value that controls the checkbox after the API accepts it
      setItems((currentItems) =>
        currentItems.map((currentItem) =>
          currentItem.id === item.id
            ? { ...currentItem, completed }
            : currentItem
        )
      );
    } catch (error) {
      setError(
        error instanceof Error
          ? error.message
          : "Could not update the checklist item."
      );
    } finally {
      setIsSaving(false);
    }
  }

  async function handleDeleteItem(item) {
    if (isSaving || !window.confirm(`Delete "${item.label}"?`)) return;

    setError("");
    setIsSaving(true);

    try {
      const session = JSON.parse(sessionStorage.getItem("jamjar-session"));

      if (!session?.token) {
        throw new Error("Please sign in to delete a checklist item.");
      }

      await deleteChecklistItem(item.id, session.token);

      // Remove only the selected item after the API accepts the request.
      setItems((currentItems) =>
        currentItems.filter((currentItem) => currentItem.id !== item.id)
      );
    } catch (error) {
      setError(
        error instanceof Error
          ? error.message
          : "Could not delete the checklist item."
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
            // marck if the is completed and pass true or false into checked
            const isCompleted = Number(item.completed) === 1;

            return (
              <li key={item.id} className="flex items-center gap-2">
                <label className="flex min-w-0 items-center gap-2">
                  <input
                    type="checkbox"
                    checked={isCompleted}
                    disabled={isSaving}
                    onChange={(event) =>
                      handleCompleteItem(item, event.currentTarget.checked)
                    }
                    className="size-4 shrink-0 accent-[#21665E]"
                  />
                  <span
                    className={`break-words ${
                      isCompleted ? "text-slate-500 line-through" : ""
                    }`}
                  >
                    {item.label}
                  </span>
                </label>

                <button
                  type="button"
                  onClick={() => handleDeleteItem(item)}
                  disabled={isSaving}
                  aria-label={`Delete ${item.label}`}
                  title="Delete checklist item"
                  className="ml-auto grid size-9 shrink-0 place-items-center rounded-lg text-[#30243A] hover:bg-red-50 hover:text-red-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-700 disabled:opacity-60"
                  // className="grid size-10 shrink-0 place-items-center rounded-lg text-[#30243A] hover:bg-[#30243A]/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#30243A]"
                >
                  <TrashIcon className="size-4" />
                </button>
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
