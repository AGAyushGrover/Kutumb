export async function readApiResponse(response) {
  const contentType = response.headers.get("content-type") || "";
  if (!contentType.toLowerCase().includes("application/json")) {
    await response.text();
    throw new Error(`The API proxy returned a non-JSON response (HTTP ${response.status}). Check that Vercel's Root Directory is frontend and BACKEND_URL points to your Render backend, then redeploy.`);
  }
  return response.json();
}
