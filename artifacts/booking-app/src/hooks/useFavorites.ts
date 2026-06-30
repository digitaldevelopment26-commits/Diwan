import { useCallback, useEffect, useMemo, useState } from "react";
import { useAuth } from "@/contexts/AuthContext";

const storageKey = (userId?: number | null) => `diwan.favoritePropertyIds.${userId ?? "guest"}`;

export function useFavorites() {
  const { user } = useAuth();
  const key = storageKey(user?.id);
  const [favoriteIds, setFavoriteIds] = useState<number[]>([]);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(key);
      setFavoriteIds(raw ? JSON.parse(raw) : []);
    } catch {
      setFavoriteIds([]);
    }
  }, [key]);

  const persist = useCallback((ids: number[]) => {
    setFavoriteIds(ids);
    localStorage.setItem(key, JSON.stringify(ids));
  }, [key]);

  const favoriteSet = useMemo(() => new Set(favoriteIds), [favoriteIds]);

  const isFavorite = useCallback((propertyId: number) => favoriteSet.has(propertyId), [favoriteSet]);

  const toggleFavorite = useCallback((propertyId: number) => {
    const next = favoriteSet.has(propertyId)
      ? favoriteIds.filter((id) => id !== propertyId)
      : [propertyId, ...favoriteIds];
    persist(next);
  }, [favoriteIds, favoriteSet, persist]);

  return { favoriteIds, isFavorite, toggleFavorite };
}
