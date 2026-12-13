import { createContext, useContext } from "react";

export const FavoritesContext = createContext(null);
export const listingFavoriteKey = (ownerUserid, listingId) => `${ownerUserid}:${listingId}`;

export function useFavorites() {
  const context = useContext(FavoritesContext);
  if (!context) throw new Error("useFavorites must be used inside FavoritesProvider.");
  return context;
}
