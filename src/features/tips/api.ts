import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { axios } from "@/configs/axios.config";
import { useUser } from "@/providers/user.provider";

export interface TipsState { seen: string[]; disabled: boolean }
export type TipsChange = { seen: string } | { disabled: boolean } | { reset: true };

const KEY = ["onboarding", "tips"];

/** Seen tips live on the server so they follow the person across devices. A failed load simply shows no tips. */
export function useTips() {
  const { data: session } = useUser();
  const queryClient = useQueryClient();
  const query = useQuery<TipsState>({
    queryKey: KEY,
    enabled: !!session?.user?.id,
    queryFn: async () => (await axios.get("/onboarding/tips")).data.data as TipsState,
    staleTime: 5 * 60_000,
    retry: false,
  });
  const update = useMutation({
    mutationFn: async (change: TipsChange) => (await axios.patch("/onboarding/tips", change)).data.data as TipsState,
    // Hide the card at once; the server answer replaces the guess.
    onMutate: change => {
      const previous = queryClient.getQueryData<TipsState>(KEY);
      if (previous) queryClient.setQueryData<TipsState>(KEY, apply(previous, change));
      return { previous };
    },
    onError: (_error, _change, context) => { if (context?.previous) queryClient.setQueryData(KEY, context.previous); },
    onSuccess: data => queryClient.setQueryData(KEY, data),
  });
  return { data: query.isError ? undefined : query.data, update: update.mutate };
}

export function apply(state: TipsState, change: TipsChange): TipsState {
  if ("reset" in change) return { seen: [], disabled: false };
  if ("disabled" in change) return { ...state, disabled: change.disabled };
  return state.seen.includes(change.seen) ? state : { ...state, seen: [...state.seen, change.seen] };
}
