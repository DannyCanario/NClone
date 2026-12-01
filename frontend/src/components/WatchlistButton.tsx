import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Check, Plus } from "lucide-react";

import { watchlistApi } from "../api/endpoints";
import { useAuth } from "../context/AuthContext";
import { useWatchlistIds } from "../hooks/queries";

interface WatchlistButtonProps {
  titleId: string;
  labeled?: boolean;
}

export default function WatchlistButton({ titleId, labeled = false }: WatchlistButtonProps) {
  const { activeProfileId } = useAuth();
  const queryClient = useQueryClient();
  const { data: ids = [], isLoading } = useWatchlistIds();
  const inWatchlist = ids.includes(titleId);

  const mutation = useMutation({
    mutationFn: async () => {
      if (inWatchlist) {
        await watchlistApi.remove(titleId);
      } else {
        await watchlistApi.add(titleId);
      }
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["watchlist", activeProfileId] });
    },
  });

  return (
    <button
      type="button"
      className={labeled ? "btn btn--glass btn--lg" : "btn btn--icon btn--glass"}
      onClick={() => mutation.mutate()}
      disabled={mutation.isPending || isLoading}
      aria-label={inWatchlist ? "Quitar de Mi lista" : "Añadir a Mi lista"}
      title={inWatchlist ? "Quitar de Mi lista" : "Añadir a Mi lista"}
    >
      {inWatchlist ? <Check size={20} /> : <Plus size={20} />}
      {labeled && <span>{inWatchlist ? "En Mi lista" : "Mi lista"}</span>}
    </button>
  );
}
