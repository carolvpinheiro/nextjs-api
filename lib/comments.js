const API_URL = process.env.NEXT_PUBLIC_API_URL?.replace(/\/+$/, "");

export async function listProjectComments(projectId, token) {
  const response = await fetch(
    `${API_URL}/comments/projects/${encodeURIComponent(projectId)}`,
    {
      headers: {
        Accept: "application/json",
        Authorization: `Bearer ${token}`,
      },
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
