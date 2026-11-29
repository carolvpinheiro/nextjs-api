"use client";

import { useEffect, useState } from "react";
import {
  listProjectComments,
  createProjectComment,
  updateProjectComment,
} from "../../lib/comments";
import PencilIcon from "../icons/PencilIcon";

export default function ProjectComments({ projectId }) {
  // use null while loading
  const [comments, setComments] = useState(null);
  const [error, setError] = useState("");
  const [isSending, setIsSending] = useState(false);
  const [pendingComment, setPendingComment] = useState("");
  const [editingId, setEditingId] = useState(null);
  const [isEditing, setIsEditing] = useState(false);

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

  async function handleSendComment(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const content = String(new FormData(form).get("content") ?? "").trim();
    setError("");

    if (!content) {
      setError("Write a comment before sending.");
      return;
    }
    setIsSending(true);

    try {
      const session = JSON.parse(sessionStorage.getItem("jamjar-session"));
      if (!session?.token) {
        throw new Error("Please sign in to post a comment.");
      }
      const newComment = await createProjectComment(
        projectId,
        content,
        session.token
      );
      form.reset();

      if (newComment) {
        // append the saved comment so it appears next to the composer
        setComments((currentComments) => [...currentComments, newComment]);
        return;
      }
      setPendingComment(content);

      // remember existing IDs so an older comment with the same text does not match
      const existingIds = new Set(comments.map((comment) => comment.id));
      const maxAttempts = 6;
      try {
        for (let attempt = 0; attempt < maxAttempts; attempt += 1) {
          const latestComments = await listProjectComments(
            projectId,
            session.token
          );
          setComments(latestComments);
          const commentAppeared = latestComments.some(
            (comment) =>
              comment.content === content && !existingIds.has(comment.id)
          );
          if (commentAppeared) return;
          // verify if will have another attempt
          if (attempt < maxAttempts - 1) {
            // give the queue time to save the comment before checking again
            await new Promise((resolve) => setTimeout(resolve, 1000));
          }
        }
        setError(
          "Request accepted. We couldn’t confirm that the comment was saved."
        );
      } catch {
        setError(
          "Request accepted, but the conversation could not be refreshed."
        );
      }
    } catch (error) {
      setError(
        error instanceof Error ? error.message : "Could not post the comment."
      );
    } finally {
      // remove the temporary bubble when the confirmation attempt ends
      setPendingComment("");
      setIsSending(false);
    }
  }

  async function handleEditComment(event, commentId) {
    event.preventDefault();
    const fields = new FormData(event.currentTarget);
    const content = String(fields.get("content") ?? "").trim();
    setError("");
    if (!content) {
      setError("Write a comment before saving.");
      return;
    }
    setIsEditing(true);

    try {
      const session = JSON.parse(sessionStorage.getItem("jamjar-session"));
      if (!session?.token) {
        throw new Error("Please sign in to edit a comment.");
      }
      const status = await updateProjectComment(
        commentId,
        projectId,
        content,
        session.token
      );

      // update the selected bubble after the API accepts the edit
      setComments((currentComments) =>
        currentComments.map((comment) =>
          comment.id === commentId ? { ...comment, content } : comment
        )
      );
      setEditingId(null);
    } catch (error) {
      setError(
        error instanceof Error ? error.message : "Could not update the comment."
      );
    } finally {
      setIsEditing(false);
    }
  }

  return (
    <section
      aria-labelledby="project-comments-heading"
      className="overflow-hidden rounded-2xl border border-[#E9E1E7] bg-[#FAF8F5]"
    >
      <h2
        id="project-comments-heading"
        className="border-b border-[#E9E1E7] px-4 py-3 font-semibold"
      >
        Project conversation
      </h2>

      <div className="max-h-96 min-h-36 overflow-y-auto px-4 py-4">
        {error && (
          <p role="alert" className="mb-3 text-sm text-red-700">
            {error}
          </p>
        )}

        {comments === null ? (
          !error && (
            <p role="status" className="text-sm text-slate-600">
              Loading comments…
            </p>
          )
        ) : comments.length === 0 ? (
          <p className="text-sm text-slate-600">Start the conversation.</p>
        ) : (
          <ul className="space-y-4">
            {comments.map((comment) => (
              <li key={comment.id}>
                <p className="mb-1 text-xs font-semibold text-[#21665E]">
                  {comment.user?.name ?? "Unknown author"}
                </p>
                {/* Show the edit form for the selected comment and the message bubble for all others. */}
                {editingId === comment.id ? (
                  <form
                    onSubmit={(event) => handleEditComment(event, comment.id)}
                    className="max-w-[85%] space-y-2"
                  >
                    <textarea
                      name="content"
                      aria-label="Edit comment"
                      defaultValue={comment.content}
                      rows={3}
                      required
                      disabled={isEditing}
                      className="block w-full rounded-xl border border-[#E9E1E7] bg-white px-3 py-2 text-sm"
                    />

                    <div className="flex gap-2">
                      <button
                        type="submit"
                        disabled={isEditing}
                        className="rounded-lg bg-[#21665E] px-3 py-1.5 text-sm font-semibold text-white disabled:opacity-60"
                      >
                        {isEditing ? "Saving…" : "Save"}
                      </button>

                      <button
                        type="button"
                        onClick={() => setEditingId(null)}
                        disabled={isEditing}
                        className="rounded-lg px-3 py-1.5 text-sm text-slate-600"
                      >
                        Cancel
                      </button>
                    </div>
                  </form>
                ) : (
                  <div className="group flex w-fit max-w-full items-start gap-1">
                    <p className="min-w-0 whitespace-pre-wrap break-words rounded-2xl rounded-tl-sm bg-white px-4 py-2 text-sm text-slate-800 ring-1 ring-[#E9E1E7]">
                      {comment.content}
                    </p>

                    <button
                      type="button"
                      onClick={() => {
                        setError("");
                        setEditingId(comment.id);
                      }}
                      disabled={isSending || isEditing}
                      aria-label="Edit comment"
                      title="Edit comment"
                      className="grid size-8 shrink-0 place-items-center rounded-lg text-[#21665E] transition-opacity hover:bg-[#DDF1EB] focus-visible:outline-2 focus-visible:outline-[#21665E] [@media(hover:hover)]:opacity-0 group-hover:opacity-100 group-focus-within:opacity-100"
                    >
                      <PencilIcon className="size-4" />
                    </button>
                  </div>
                )}
              </li>
            ))}
          </ul>
        )}
        {pendingComment && (
          <div className="mt-4 flex justify-end">
            <div
              role="status"
              className="max-w-[85%] rounded-2xl rounded-tr-sm bg-[#DDF1EB] px-4 py-2 text-sm text-[#174C48]"
            >
              <p className="whitespace-pre-wrap break-words">
                {pendingComment}
              </p>
              <p className="mt-1 text-xs">Sending…</p>
            </div>
          </div>
        )}
      </div>

      {comments !== null && (
        <div className="border-t border-[#E9E1E7] bg-white p-3">
          <form onSubmit={handleSendComment} className="flex items-end gap-2">
            <textarea
              name="content"
              aria-label="Write a comment"
              placeholder="Write a comment…"
              rows={2}
              required
              disabled={isSending}
              className="min-w-0 flex-1 rounded-xl border border-[#E9E1E7] bg-[#FAF8F5] px-3 py-2 text-sm"
            />
            <button
              type="submit"
              disabled={isSending}
              className="shrink-0 rounded-xl bg-[#21665E] px-4 py-2 text-sm font-semibold text-white hover:bg-[#174C48] disabled:opacity-60"
            >
              {isSending ? "Sending…" : "Send"}
            </button>
          </form>

          {error && (
            <p role="status" className="mt-2 text-sm text-slate-600">
              {error}
            </p>
          )}
        </div>
      )}
    </section>
  );
}
