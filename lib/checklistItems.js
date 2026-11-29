const API_URL = process.env.NEXT_PUBLIC_API_URL?.replace(/\/+$/, "");

export async function listTaskChecklistItems(taskId, token) {
  const response = await fetch(
    `${API_URL}/checklist-items/tasks/${encodeURIComponent(taskId)}`,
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
      result?.message || `Could not load checklist items (${response.status}).`
    );
  }
  if (!Array.isArray(result?.data)) {
    throw new Error("The API returned an unexpected checklist response.");
  }
  return result.data;
}
