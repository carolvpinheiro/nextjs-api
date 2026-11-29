const API_URL = process.env.NEXT_PUBLIC_API_URL?.replace(/\/+$/, "");

function getProjectHeaders(token) {
  const headers = {
    Accept: "application/json",
    Authorization: `Bearer ${token}`,
  };
  return headers;
}

export async function listTaskChecklistItems(taskId, token) {
  const response = await fetch(
    `${API_URL}/checklist-items/tasks/${encodeURIComponent(taskId)}`,
    { headers: getProjectHeaders(token) }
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

export async function createChecklistItem(taskId, label, token) {
  if (!API_URL) {
    throw new Error("The API URL is missing from the app configuration.");
  }
  const response = await fetch(`${API_URL}/checklist-items`, {
    method: "POST",
    headers: {
      ...getProjectHeaders(token),
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      task_id: taskId,
      label,
      completed: 0,
    }),
  });

  // read the response for both successful and failed requests
  const result = await response.json().catch(() => null);

  if (!response.ok) {
    const fieldError = Object.values(result?.errors ?? {}).flat()[0];
    throw new Error(
      fieldError ||
        result?.message ||
        `Could not create the checklist item (${response.status}).`
    );
  }

  // return the item just if the respose have an ID
  const item = result?.data ?? result;
  return item?.id ? item : null;
}

export async function updateChecklistItem(itemId, values, token) {
  const response = await fetch(
    `${API_URL}/checklist-items/${encodeURIComponent(itemId)}`,
    {
      method: "PUT",
      headers: {
        ...getProjectHeaders(token),
        "Content-Type": "application/json",
      },
      body: JSON.stringify(values),
    }
  );

  if (!response.ok) {
    const result = await response.json().catch(() => null);
    const fieldError = Object.values(result?.errors ?? {}).flat()[0];

    throw new Error(
      fieldError ||
        result?.message ||
        `Could not update the checklist item (${response.status}).`
    );
  }
}

export async function deleteChecklistItem(itemId, token) {
  const response = await fetch(
    `${API_URL}/checklist-items/${encodeURIComponent(itemId)}`,
    {
      method: "DELETE",
      headers: getProjectHeaders(token),
    }
  );
  if (!response.ok) {
    const result = await response.json().catch(() => null);

    throw new Error(
      result?.message ||
        `Could not delete the checklist item (${response.status}).`
    );
  }
}
