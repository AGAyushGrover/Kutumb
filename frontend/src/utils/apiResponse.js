export async function readApiResponse(response) {
  const contentType = response.headers.get("content-type") || "";
  if (!contentType.toLowerCase().includes("application/json")) {
    await response.text();
    throw new Error("The backend returned a web page instead of JSON. Restart the updated backend from the backend folder with `npm start`, then reload this page.");
  }
  return response.json();
}
