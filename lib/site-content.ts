import { useEffect, useState } from "react";
import { books as defaultBooks, type Book } from "@/lib/catalog";

export type EditableBook = Pick<Book, "id" | "title" | "author" | "description" | "price" | "category"> & { coverUrl?: string; pdfPathname?: string; checkoutUrl?: string };
export type SiteContent = {
  books: EditableBook[];
  homepage: { eyebrow?: string; title?: string; description?: string; featuredBookId?: string };
};
export const defaultHomepage = {
  eyebrow: "SUA LIVRARIA DIGITAL",
  title: "Uma boa leitura começa com a próxima página.",
  description: "Descubra histórias para desacelerar, aprender e olhar o mundo de outro jeito.",
  featuredBookId: defaultBooks.find((book) => book.featured)?.id ?? defaultBooks[0]?.id ?? "",
};
export function toEditableBooks(source: Book[] = defaultBooks): EditableBook[] {
  return source.map(({ id, title, author, description, price, category }) => ({ id, title, author, description, price, category }));
}
export function mergeBooks(overrides: EditableBook[] | null | undefined): Book[] {
  if (overrides == null) return defaultBooks;

  const defaultsById = new Map(defaultBooks.map((book) => [book.id, book]));
  const savedIds = new Set(overrides.map((book) => book.id));
  const completeCatalog = [
    ...overrides,
    ...toEditableBooks().filter((book) => !savedIds.has(book.id)),
  ];
  return completeCatalog
    .map((saved) => {
      const original = defaultsById.get(saved.id);
      if (original) {
        return {
          ...original,
          ...saved,
          image: saved.coverUrl ? { uri: saved.coverUrl } : original.image,
        };
      }
      return {
        ...saved,
        cover: "#304C58",
        accent: "#E3B77E",
        image: { uri: saved.coverUrl || "" },
        pages: 0,
        rating: "—",
      } as Book;
    })
    .sort((a, b) => a.title.localeCompare(b.title, "pt-BR"));
}
export function useSiteContent() {
  const [content, setContent] = useState<SiteContent>({
    books: toEditableBooks(),
    homepage: defaultHomepage,
  });
  const [loaded, setLoaded] = useState(false);
  useEffect(() => {
    let active = true;
    fetch("/api/admin/content")
      .then((response) => response.ok ? response.json() : null)
      .then((data) => {
        if (!active || !data?.content) return;
        const saved = data.content as SiteContent;
        setContent({
          books: Array.isArray(saved.books) ? saved.books : toEditableBooks(),
          homepage: { ...defaultHomepage, ...(saved.homepage || {}) },
        });
      })
      .catch(() => undefined)
      .finally(() => { if (active) setLoaded(true); });
    return () => { active = false; };
  }, []);
  return { content, setContent, books: mergeBooks(content.books), loaded };
}
