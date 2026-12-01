"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { listTasks } from "../lib/tasks";

const primaryButton =
  "inline-flex rounded-lg bg-[#21665E] px-4 py-2 font-semibold text-white hover:bg-[#174C48]";
const secondaryButton =
  "inline-flex rounded-lg border border-[#21665E] px-4 py-2 font-semibold text-[#21665E] hover:bg-[#DDF1EB]";

function getDueDateKey(value) {
  if (typeof value !== "string") return "";

  // Normalize both date formats so they can be compared as calendar dates.
  const date = value.trim();
  const dayFirst = /^(\d{2})-(\d{2})-(\d{4})$/.exec(date);
  if (dayFirst) {
    const [, day, month, year] = dayFirst;
    return `${year}-${month}-${day}`;
  }

  return /^\d{4}-\d{2}-\d{2}(?:$|[T ])/.test(date) ? date.slice(0, 10) : "";
}

function getAttentionTasks(tasks) {
  // Use the browser's local day so deadlines don't roll over at midnight UTC.
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  const today = `${now.getFullYear()}-${month}-${day}`;

  return tasks
    .map((task) => ({ task, dueDate: getDueDateKey(task.due_date) }))
    .filter(
      ({ task, dueDate }) =>
        task.status !== "done" && dueDate && dueDate <= today
    )
    .sort((first, second) => first.dueDate.localeCompare(second.dueDate))
    .slice(0, 3)
    .map(({ task, dueDate }) => ({ task, dueDate, overdue: dueDate < today }));
}

export default function HomePage() {
  const [session, setSession] = useState(undefined);
  const [attentionTasks, setAttentionTasks] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    async function loadHome() {
      let savedSession;

      // Browser storage is available after the page mounts.
      try {
        savedSession = JSON.parse(sessionStorage.getItem("jamjar-session"));
      } catch {
        setSession(null);
        return;
      }

      if (!savedSession?.token) {
        setSession(null);
        return;
      }

      setSession(savedSession);

      try {
        setAttentionTasks(
          getAttentionTasks(await listTasks(savedSession.token))
        );
      } catch {
        setError("Could not load tasks. Open Tasks to check your deadlines.");
      }
    }

    loadHome();
  }, []);

  if (session === undefined) {
    return (
      <p role="status" className="text-sm text-slate-600">
        Loading JamJar…
      </p>
    );
  }

  return (
    <div className="mx-auto w-full max-w-4xl space-y-8">
      <section className="space-y-4 rounded-2xl border border-[#E9E1E7] bg-white p-6 sm:p-8">
        <h1 className="text-3xl font-bold sm:text-4xl">
          <span aria-hidden="true">🍓 </span>
          {session ? "Welcome back!" : "Welcome to JamJar"}
        </h1>
        <p className="text-slate-600">
          {session
            ? "Pick up where you left off and check what’s due."
            : "Organise your projects, track tasks, and keep an eye on deadlines."}
        </p>
        {session ? (
          <div className="flex flex-wrap gap-3">
            <Link href="/projects" className={primaryButton}>
              View projects
            </Link>
            <Link href="/tasks" className={secondaryButton}>
              View tasks
            </Link>
          </div>
        ) : (
          <Link href="/login" className={primaryButton}>
            Sign in
          </Link>
        )}
      </section>

      {session && (
        <section aria-labelledby="attention-heading" className="space-y-3">
          <h2 id="attention-heading" className="text-xl font-bold">
            Needs attention
          </h2>
          {error ? (
            <p role="alert" className="text-sm text-red-700">
              {error}
            </p>
          ) : attentionTasks === null ? (
            <p role="status" className="text-sm text-slate-600">
              Checking deadlines…
            </p>
          ) : attentionTasks.length === 0 ? (
            <p className="text-sm text-slate-600">
              You’re all caught up. No overdue tasks or tasks due today.
            </p>
          ) : (
            <ul className="divide-y divide-[#E9E1E7] rounded-xl border border-[#E9E1E7] bg-white">
              {attentionTasks.map(({ task, dueDate, overdue }) => (
                <li
                  key={task.id}
                  className="flex flex-wrap items-center justify-between gap-3 px-4 py-3"
                >
                  <div className="min-w-0">
                    <Link
                      href={`/tasks/${encodeURIComponent(task.id)}`}
                      className="break-words font-semibold text-[#21665E] hover:underline"
                    >
                      {task.name}
                    </Link>
                    <p className="break-words text-sm text-slate-600">
                      {task.project?.name && `${task.project.name} · `}
                      Due <time dateTime={dueDate}>{dueDate}</time>
                    </p>
                  </div>
                  <span
                    className={`rounded-full px-3 py-1 text-sm font-medium ${
                      overdue
                        ? "bg-[#FCE6E2] text-[#8C3029]"
                        : "bg-[#FEF3C7] text-[#78350F]"
                    }`}
                  >
                    {overdue
                      ? "🐢 Overdue · Better late than never!"
                      : "Due today"}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}
    </div>
  );
}
