"use client";

import { useEffect, useState } from "react";
import { listTaskComments, createTaskComment } from "../../lib/comments";

export default function TaskComments({ taskId }) {
  // null means the list is loading. An empty array means there are no comments.
  const [comments, setComments] = useState(null);
  const [error, setError] = useState("");
  const [isSaving, setIsSaving] = useState(false);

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

  async function handlePostComment(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const content = String(new FormData(form).get("content") ?? "").trim();

    // a value made up only of spaces can pass the browser's required check
    if (!content) {
      setError("Write a comment before posting.");
      return;
    }
    setError("");
    setIsSaving(true);

    try {
      const session = JSON.parse(sessionStorage.getItem("jamjar-session"));
      if (!session?.token) {
        throw new Error("Please sign in to post a comment.");
      }
      const comment = await createTaskComment(taskId, content, session.token);

      // clear the textarea after the POST succeeds so a failed POST keeps the draft
      form.reset();

      if (comment) {
        // the API returned the saved comment and its ID, so add it immediately
        setComments((current) => [...current, comment]);
        return;
      }
      try {
        // the POST may only acknowledge the request. Fetch the list to check
        const latestComments = await listTaskComments(taskId, session.token);
        const existingIds = new Set(comments.map((item) => item.id));
        setComments(latestComments);
      } catch {
        // the POST succeeded and the follow-up GET failed
        setError("Request accepted, but the comments could not be refreshed.");
      }
    } catch (error) {
      setError(
        error instanceof Error ? error.message : "Could not post the comment."
      );
    } finally {
      // re-enable the textarea and Post comment button after the attempt ends
      setIsSaving(false);
    }
  }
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
      {comments !== null && (
        <form onSubmit={handlePostComment} className="space-y-2">
          <textarea
            name="content"
            aria-label="Add a comment"
            placeholder="Add a comment"
            rows={3}
            required
            disabled={isSaving}
            className="block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />
          <button
            type="submit"
            disabled={isSaving}
            className="rounded-lg bg-[#DDF1EB] px-4 py-2 text-sm font-semibold text-[#174C48] disabled:opacity-60"
          >
            {isSaving ? "Posting…" : "Post comment"}
          </button>
        </form>
      )}
    </section>
  );
}
