import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { readApiResponse } from "../utils/apiResponse.js";
import { apiUrl } from "../utils/apiUrl.js";

export default function RatingControl({ targetType, ownerUserid, targetId = "", summary = {} }) {
  const [rating, setRating] = useState(summary);
  const [hovered, setHovered] = useState(0);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => setRating(summary), [summary.average, summary.count, summary.userRating]);

  const submitRating = async (value) => {
    setBusy(true);
    setMessage("");
    try {
      const path = targetType === "business"
        ? `/ratings/business/${encodeURIComponent(ownerUserid)}`
        : `/ratings/listing/${encodeURIComponent(ownerUserid)}/${encodeURIComponent(targetId)}`;
      const response = await fetch(apiUrl(path), {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ rating: value }),
      });
      const data = await readApiResponse(response);
      if (!response.ok || !data.success) throw new Error(response.status === 401 ? "Log in to rate." : data.message || "Could not save your rating.");
      setRating(data.rating);
      setMessage("Thanks for rating!");
    } catch (error) {
      setMessage(error.message);
    } finally {
      setBusy(false);
      setHovered(0);
    }
  };

  const shownRating = hovered || rating.userRating || 0;
  return <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm" onClick={(event) => event.stopPropagation()} onKeyDown={(event) => event.stopPropagation()} onMouseLeave={() => setHovered(0)}>
    <span className="text-amber-300" aria-label={rating.count ? `Average rating ${rating.average} out of 5` : "No ratings yet"}>
      ★ {rating.count ? `${rating.average} (${rating.count})` : "No ratings yet"}
    </span>
    <span className="text-neutral-400">Your rating:</span>
    <div className="flex" role="group" aria-label={`Rate this ${targetType}`}>
      {[1, 2, 3, 4, 5].map((value) => <button key={value} type="button" disabled={busy} onMouseEnter={() => setHovered(value)} onFocus={() => setHovered(value)} onBlur={() => setHovered(0)} onClick={() => submitRating(value)} aria-label={`${value} star${value > 1 ? "s" : ""}`} aria-pressed={rating.userRating === value}
        className={`px-0.5 text-lg leading-none transition disabled:opacity-50 ${value <= shownRating ? "text-amber-400" : "text-neutral-600 hover:text-amber-300"}`}>★</button>)}
    </div>
    {message && <span role="status" className="text-xs text-neutral-300">{message}{message === "Log in to rate." && <> <Link to="/login" className="text-amber-300 underline">Log in</Link></>}</span>}
  </div>;
}
