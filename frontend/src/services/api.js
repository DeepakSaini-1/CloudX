async function apiRequest(endpoint, options = {}) {
  const response = await fetch(`/api${endpoint}`, options);

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(data.message || `Request failed: ${response.status}`);
  }

  return data;
}

export const getHealth = () => apiRequest("/health");

export const getStorageStatus = () =>
  apiRequest("/storage/status");

export const getBuckets = () =>
  apiRequest("/storage/buckets");

export const createBucket = (name) =>
  apiRequest("/storage/buckets", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ name }),
  });

export const getObjects = (bucket) =>
  apiRequest(
    `/storage/buckets/${encodeURIComponent(bucket)}/objects`
  );

export const uploadObject = (bucket, file) => {
  const formData = new FormData();
  formData.append("file", file);

  return apiRequest(
    `/storage/buckets/${encodeURIComponent(bucket)}/objects`,
    {
      method: "POST",
      body: formData,
    }
  );
};

export async function downloadObject(bucket, objectName) {
  const url =
    `/api/storage/buckets/${encodeURIComponent(bucket)}/objects/${encodeURIComponent(objectName)}`;

  const response = await fetch(url);

  if (!response.ok) {
    throw new Error(`Download failed: HTTP ${response.status}`);
  }

  const blob = await response.blob();
  const objectUrl = URL.createObjectURL(blob);

  const link = document.createElement("a");
  link.href = objectUrl;
  link.download = objectName;
  document.body.appendChild(link);
  link.click();
  link.remove();

  setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
}

export const deleteObject = (bucket, objectName) =>
  apiRequest(
    `/storage/buckets/${encodeURIComponent(bucket)}/objects/${encodeURIComponent(objectName)}`,
    { method: "DELETE" }
  );

  export async function getDatabaseStatus() {
  return apiRequest("/db/health");
}