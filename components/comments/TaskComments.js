"use client";

import { useEffect, useState } from "react";
import { listTaskComments } from "../../lib/comments";

export default function TaskComments({ taskId }) {
  // null means the list is loading. An empty array means there are no comments.
  const [comments, setComments] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let ignore = false;

    async function loadComments() {
      try {
        // read the token in the browser once the component is mounted
        const session = JSON.parse(sessionStorage.getItem("jamjar-session"));

        if (!session?.token) {
          throw new Error("Please sign in to view task comments.");
        }
        const items = await listTaskComments(taskId, session.token);

        if (!ignore) setComments(items);
      } catch (error) {
        if (!ignore) {
          setError(
            error instanceof Error ? error.message : "Could not load comments."
          );
        }
      }
    }
    loadComments();

    // ignore late responses after leaving the task or switching tasks
    return () => {
      ignore = true;
    };
  }, [taskId]);

  return (
    <section className="space-y-3 rounded-xl border border-[#E9E1E7] bg-white p-4">
      <h2 className="font-semibold">Comments</h2>

      {error ? (
        <p role="alert" className="text-sm text-red-700">
          {error}
        </p>
      ) : comments === null ? (
        <p role="status" className="text-sm text-slate-600">
          Loading comments…
        </p>
      ) : comments.length === 0 ? (
        <p className="text-sm text-slate-600">No comments yet.</p>
      ) : (
        <ul className="divide-y divide-[#E9E1E7]">
          {comments.map((comment) => (
            <li key={comment.id} className="py-3">
              <div className="flex flex-wrap items-baseline gap-x-2">
                <p className="text-sm font-semibold">
                  {comment.user?.name ?? "Unknown author"}
                </p>

                {/* show the timestamp only when the API provides it */}
                {comment.created?.human && (
                  <time
                    dateTime={comment.created.string}
                    className="text-xs text-slate-600"
                  >
                    {comment.created.human}
                  </time>
                )}
              </div>

              <p className="mt-1 whitespace-pre-wrap break-words text-sm text-slate-700">
                {comment.content}
              </p>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
