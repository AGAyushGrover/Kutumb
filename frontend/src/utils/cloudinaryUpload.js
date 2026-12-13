import { readApiResponse } from "./apiResponse.js";
import { apiUrl } from "./apiUrl.js";

const acceptedImageTypes = new Set(["image/jpeg", "image/png", "image/webp", "image/gif"]);
const maxImageSize = 5 * 1024 * 1024;

export async function uploadImage(file, folder = "kutumb/profiles") {
  if (!acceptedImageTypes.has(file.type)) throw new Error("Choose a JPG, PNG, WebP, or GIF image.");
  if (file.size > maxImageSize) throw new Error("Each image must be 5 MB or smaller.");

  const signatureResponse = await fetch(apiUrl("/uploads/signature"), {
    method: "POST",
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ folder }),
  });
  const signatureData = await readApiResponse(signatureResponse);
  if (!signatureResponse.ok) throw new Error(signatureData.message || "Could not prepare photo upload.");

  const formData = new FormData();
  formData.append("file", file);
  formData.append("api_key", signatureData.apiKey);
  formData.append("timestamp", signatureData.timestamp);
  formData.append("folder", signatureData.folder);
  formData.append("signature", signatureData.signature);
  const response = await fetch(`https://api.cloudinary.com/v1_1/${signatureData.cloudName}/image/upload`, {
    method: "POST",
    body: formData,
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error?.message || "Could not upload this image.");
  return data.secure_url;
}
