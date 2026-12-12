export async function readApiResponse(response) {
  const contentType = response.headers.get("content-type") || "";
  if (!contentType.toLowerCase().includes("application/json")) {
    await response.text();
    throw new Error(`The server returned a non-JSON response (HTTP ${response.status}). Check that VITE_BACKEND_URL in Vercel points to your Render backend URL, then redeploy the frontend.`);
  }
  return response.json();
}
