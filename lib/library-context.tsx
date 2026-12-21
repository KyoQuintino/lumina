import { createContext, useContext, useMemo, useState, type PropsWithChildren } from "react";

const INITIAL_OWNED = ["a-biblia-que-voce-nao-leu", "foco"];
const INITIAL_PROGRESS: Record<string, number> = {
  "a-biblia-que-voce-nao-leu": 42,
  foco: 16,
};

type LibraryContextValue = {
  ownedIds: string[];
  progress: Record<string, number>;
  isOwned: (id: string) => boolean;
  addToLibrary: (id: string) => void;
  setProgress: (id: string, value: number) => void;
};

const LibraryContext = createContext<LibraryContextValue | null>(null);

export function LibraryProvider({ children }: PropsWithChildren) {
  const [ownedIds, setOwnedIds] = useState(INITIAL_OWNED);
  const [progress, setProgressState] = useState(INITIAL_PROGRESS);

  const value = useMemo<LibraryContextValue>(
    () => ({
      ownedIds,
      progress,
      isOwned: (id) => ownedIds.includes(id),
      addToLibrary: (id) => {
        setOwnedIds((current) => (current.includes(id) ? current : [...current, id]));
        setProgressState((current) => ({ ...current, [id]: current[id] ?? 0 }));
      },
      setProgress: (id, value) => {
        const nextValue = Math.max(0, Math.min(100, value));
        setProgressState((current) => (current[id] === nextValue ? current : { ...current, [id]: nextValue }));
      },
    }),
    [ownedIds, progress],
  );

  return <LibraryContext.Provider value={value}>{children}</LibraryContext.Provider>;
}

export function useLibrary() {
  const value = useContext(LibraryContext);
  if (!value) throw new Error("useLibrary deve ser usado dentro de LibraryProvider");
  return value;
}
