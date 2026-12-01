import { useQuery } from "@tanstack/react-query";

import { catalogApi, progressApi, watchlistApi } from "../api/endpoints";
import { useAuth } from "../context/AuthContext";
import type { TitlesQuery } from "../types";

export function useHome() {
  const { activeProfileId } = useAuth();
  return useQuery({
    queryKey: ["home", activeProfileId],
    queryFn: catalogApi.home,
    enabled: Boolean(activeProfileId),
  });
}

export function useGenres() {
  return useQuery({
    queryKey: ["genres"],
    queryFn: catalogApi.genres,
    staleTime: 5 * 60 * 1000,
  });
}

export function useTitles(query: TitlesQuery) {
  return useQuery({
    queryKey: ["titles", query],
    queryFn: () => catalogApi.titles(query),
  });
}

export function useTitle(slug: string | undefined) {
  return useQuery({
    queryKey: ["title", slug],
    queryFn: () => catalogApi.title(slug as string),
    enabled: Boolean(slug),
  });
}

export function useWatchlist() {
  const { activeProfileId } = useAuth();
  return useQuery({
    queryKey: ["watchlist", activeProfileId],
    queryFn: watchlistApi.list,
    enabled: Boolean(activeProfileId),
  });
}

export function useWatchlistIds() {
  const { activeProfileId } = useAuth();
  return useQuery({
    queryKey: ["watchlist", activeProfileId, "ids"],
    queryFn: watchlistApi.ids,
    enabled: Boolean(activeProfileId),
  });
}

export function useProgress(titleId: string | undefined, episodeId: string | null) {
  const { activeProfileId } = useAuth();
  return useQuery({
    queryKey: ["progress", activeProfileId, titleId, episodeId],
    queryFn: () => progressApi.get(titleId as string, episodeId),
    enabled: Boolean(titleId && activeProfileId),
  });
}
