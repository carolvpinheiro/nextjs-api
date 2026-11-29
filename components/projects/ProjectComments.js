"use client";

import { useEffect, useState } from "react";
import { listProjectComments } from "../../lib/comments";

export default function ProjectComments({ projectId }) {
  // use null while loading
  const [comments, setComments] = useState(null);
  const [error, setError] = useState("");

  // fetch comments when the tab opens or the project ID changes
  useEffect(() => {
    let ignore = false;

    async function loadComments() {
      try {
        // read the session here because sessionStorage is only available
        // in the browser
        const session = JSON.parse(sessionStorage.getItem("jamjar-session"));

        // show a sign-in message before making an unauthenticated request
        if (!session?.token) {
          throw new Error("Please sign in to view project comments.");
        }
        const items = await listProjectComments(projectId, session.token);

        // apply the result only if this effect is still active
        if (!ignore) setComments(items);
      } catch (error) {
        // ignore errors from requests that finish after cleanup
        if (!ignore) {
          setError(
            error instanceof Error ? error.message : "Could not load comments."
          );
        }
      }
    }

    loadComments();

    // cleanup runs when the tab closes or the project ID changes
    // the request can finish, but its result will be ignored
    return () => {
      ignore = true;
    };
  }, [projectId]);

  return (
    <section className="space-y-3">
      <h2 className="text-xl font-bold">Comments</h2>

      {/* show the error, loading message, empty message, or comment list */}
      {error ? (
        <p role="alert" className="text-sm text-red-700">
          {error}
        </p>
      ) : comments === null ? (
        <p role="status" className="text-sm text-slate-600">
          Loading comments…
        </p>
      ) : comments.length === 0 ? (
        <p className="text-sm text-slate-600">
          This project has no comments yet.
        </p>
      ) : (
        <ul className="space-y-2">
          {comments.map((comment) => (
            <li
              key={comment.id}
              className="rounded-lg border border-[#E9E1E7] bg-white px-4 py-3"
            >
              <p className="text-sm font-semibold">
                {/* keep the comment visible even if the author is missing */}
                {comment.user?.name ?? "Unknown author"}
              </p>
              <p className="mt-1 whitespace-pre-wrap break-words text-slate-700">
                {comment.content}
              </p>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
