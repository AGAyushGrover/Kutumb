import React, { useState } from "react";
import { Link } from "react-router-dom";
import { listingFavoriteKey, useFavorites } from "../utils/favoritesState.js";

export default function FavoriteButton({ listing, onChange }) {
  const { favoriteKeys, toggleFavorite } = useFavorites();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const key = listingFavoriteKey(listing.business?.userid, listing._id);
  const favorite = favoriteKeys.has(key);

  const toggle = async () => {
    setBusy(true);
    setError("");
    try {
      const isFavorite = await toggleFavorite(listing.business.userid, listing._id, favorite);
      onChange?.(isFavorite);
    } catch (toggleError) {
      setError(toggleError.message);
    } finally {
      setBusy(false);
    }
  };

  return <div className="flex flex-col items-start gap-1" onClick={(event) => event.stopPropagation()} onKeyDown={(event) => event.stopPropagation()}>
    <button type="button" onClick={toggle} disabled={busy} aria-pressed={favorite} aria-label={favorite ? "Remove from favorites" : "Add to favorites"}
      className={`inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-sm transition disabled:opacity-60 ${favorite ? "border-rose-400 bg-rose-950/70 text-rose-200" : "border-white/30 text-white hover:border-rose-400 hover:text-rose-300"}`}>
      <span aria-hidden="true">{favorite ? "♥" : "♡"}</span>{favorite ? "Saved" : "Add to favorites"}
    </button>
    {error && <p className="text-xs text-red-300">{error}{error.includes("Log in") && <> <Link to="/login" className="underline">Log in</Link></>}</p>}
  </div>;
}
