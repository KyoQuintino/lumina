import { createContext, useContext, useMemo, useState, type PropsWithChildren } from "react";

type LibraryContextValue = {
  ownedIds: string[];
  progress: Record<string, number>;
  isOwned: (id: string) => boolean;
  addToLibrary: (id: string) => void;
  setProgress: (id: string, value: number) => void;
};

const LibraryContext = createContext<LibraryContextValue | null>(null);

export function LibraryProvider({ children }: PropsWithChildren) {
  // Ownership must come from the authenticated server library, never from demo defaults.
  const [ownedIds, setOwnedIds] = useState<string[]>([]);
  const [progress, setProgressState] = useState<Record<string, number>>({});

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
