const API_URL = process.env.NEXT_PUBLIC_API_URL?.replace(/\/+$/, "");

function getProjectHeaders(token) {
  const headers = {
    Accept: "application/json",
    Authorization: `Bearer ${token}`,
  };
  return headers;
}

// Project Comments
export async function listProjectComments(projectId, token) {
  const response = await fetch(
    `${API_URL}/comments/projects/${encodeURIComponent(projectId)}`,
    {
      headers: getProjectHeaders(token),
    }
  );
  const result = await response.json().catch(() => null);

  if (!response.ok) {
    throw new Error(
      result?.message || `Could not load comments (${response.status}).`
    );
  }

  // accept both the sample array and a paginated response from Laravel
  const comments = result?.data ?? result;
  if (!Array.isArray(comments)) {
    throw new Error("The API returned an unexpected comment list.");
  }

  return comments;
}

export async function createProjectComment(projectId, content, token) {
  const response = await fetch(`${API_URL}/comments`, {
    method: "POST",
    headers: {
      ...getProjectHeaders(token),
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      commentable_id: projectId,
      commentable_type: "project",
      content,
    }),
  });
  const result = await response.json().catch(() => null);

  if (!response.ok) {
    const fieldError = Object.values(result?.errors ?? {}).flat()[0];

    throw new Error(
      fieldError ||
        result?.message ||
        `Could not post the comment (${response.status}).`
    );
  }
  const comment = result?.data ?? result;
  return comment?.id ? comment : null;
}

export async function updateProjectComment(
  commentId,
  projectId,
  content,
  token
) {
  const response = await fetch(
    `${API_URL}/comments/${encodeURIComponent(commentId)}`,
    {
      method: "PUT",
      headers: {
        ...getProjectHeaders(token),
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        commentable_id: projectId,
        commentable_type: "project",
        content,
      }),
    }
  );
  if (!response.ok) {
    const result = await response.json().catch(() => null);
    const fieldError = Object.values(result?.errors ?? {}).flat()[0];

    throw new Error(
      fieldError ||
        result?.message ||
        `Could not update the comment (${response.status}).`
    );
  }
  return response.status;
}

// Task Comments
export async function listTaskComments(taskId, token) {
  const response = await fetch(
    `${API_URL}/comments/tasks/${encodeURIComponent(taskId)}`,
    { headers: getProjectHeaders(token) }
  );
  const result = await response.json().catch(() => null);

  if (!response.ok) {
    throw new Error(
      result?.message || `Could not load comments (${response.status}).`
    );
  }
  // accept a plain array or a response with the list wrapped in data
  const comments = result?.data ?? result;

  if (!Array.isArray(comments)) {
    throw new Error("The API returned an unexpected comment list.");
  }
  return comments;
}

export async function createTaskComment(taskId, content, token) {
  const response = await fetch(`${API_URL}/comments`, {
    method: "POST",
    headers: {
      ...getProjectHeaders(token),
      "Content-Type": "application/json",
    },
    // use the task ID and type to link the comment to the open task
    body: JSON.stringify({
      commentable_id: taskId,
      commentable_type: "task",
      content,
    }),
  });

  // keep the HTTP status available even if the response has no JSON body
  const result = await response.json().catch(() => null);
  if (!response.ok) {
    // prefer a specific Laravel field error over the general message
    const fieldError = Object.values(result?.errors ?? {}).flat()[0];

    throw new Error(
      fieldError ||
        result?.message ||
        `Could not post the comment (${response.status}).`
    );
  }
  // an accepted request may return a message instead of the saved comment
  const comment = result?.data ?? result;
  return comment?.id ? comment : null;
}

export async function deleteTaskComment(commentId, token) {
  const response = await fetch(
    `${API_URL}/comments/${encodeURIComponent(commentId)}`,
    {
      method: "DELETE",
      headers: getProjectHeaders(token),
    }
  );
  const result = await response.json().catch(() => null);
  if (!response.ok) {
    throw new Error(
      result?.message || `Could not delete the comment (${response.status}).`
    );
  }

  return response.status;
}
