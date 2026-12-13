import React, { createContext, useContext, useEffect, useMemo, useState } from "react";
import { useLocation } from "react-router-dom";
import { readApiResponse } from "../utils/apiResponse.js";
import { apiUrl } from "../utils/apiUrl.js";

const FavoritesContext = createContext(null);
export const listingFavoriteKey = (ownerUserid, listingId) => `${ownerUserid}:${listingId}`;

export function FavoritesProvider({ children }) {
  const location = useLocation();
  const [favoriteKeys, setFavoriteKeys] = useState(new Set());

  useEffect(() => {
    let active = true;
    fetch(apiUrl("/favorites/ids"), { credentials: "include" })
      .then(readApiResponse)
      .then((data) => { if (active && data.success) setFavoriteKeys(new Set(data.keys || [])); })
      .catch(() => { if (active) setFavoriteKeys(new Set()); });
    return () => { active = false; };
  }, [location.pathname]);

  const toggleFavorite = async (ownerUserid, listingId, currentlyFavorite) => {
    const response = await fetch(currentlyFavorite
      ? apiUrl(`/favorites/${encodeURIComponent(ownerUserid)}/${encodeURIComponent(listingId)}`)
      : apiUrl("/favorites"), {
      method: currentlyFavorite ? "DELETE" : "POST",
      credentials: "include",
      headers: currentlyFavorite ? undefined : { "Content-Type": "application/json" },
      body: currentlyFavorite ? undefined : JSON.stringify({ ownerUserid, listingId }),
    });
    const data = await readApiResponse(response);
    if (!response.ok || !data.success) throw new Error(response.status === 401 ? "Log in to save favorites." : data.message || "Could not update favorites.");
    const key = listingFavoriteKey(ownerUserid, listingId);
    setFavoriteKeys((current) => {
      const updated = new Set(current);
      if (currentlyFavorite) updated.delete(key);
      else updated.add(key);
      return updated;
    });
    return !currentlyFavorite;
  };

  const value = useMemo(() => ({ favoriteKeys, toggleFavorite }), [favoriteKeys]);
  return <FavoritesContext.Provider value={value}>{children}</FavoritesContext.Provider>;
}

export function useFavorites() {
  const context = useContext(FavoritesContext);
  if (!context) throw new Error("useFavorites must be used inside FavoritesProvider.");
  return context;
}
