import type { ImageSourcePropType } from "react-native";

import { coverImages } from "@/lib/cover-assets";

export type Book = {
  id: string;
  title: string;
  author: string;
  description: string;
  price: number;
  category: string;
  cover: string;
  accent: string;
  image: ImageSourcePropType;
  pages: number;
  rating: string;
  tag?: string;
  featured?: boolean;
};

export const categories = ["Todos", "Espiritualidade", "Desenvolvimento", "Negócios", "Relacionamentos"];

export const books: Book[] = [
  {
    id: "a-biblia-que-voce-nao-leu",
    title: "A Bíblia que você não leu",
    author: "Edição Lumina",
    description: "Uma leitura guiada para reencontrar passagens, perguntas e sentidos que atravessam a vida real.",
    price: 19.9,
    category: "Espiritualidade",
    cover: "#3D2D29",
    accent: "#E3B77E",
    image: coverImages.bible,
    pages: 218,
    rating: "4,9",
    tag: "Mais lido",
    featured: true,
  },
  {
    id: "ensinando-a-crianca-a-orar",
    title: "Ensinando a criança a orar",
    author: "Edição Lumina",
    description: "Um guia afetivo para transformar pequenos momentos em hábitos de fé, presença e vínculo.",
    price: 24.9,
    category: "Espiritualidade",
    cover: "#536B75",
    accent: "#F1D4A0",
    image: coverImages.ensinando,
    pages: 142,
    rating: "4,8",
    tag: "Novo",
  },
  {
    id: "mindset",
    title: "Mindset",
    author: "Edição Lumina",
    description: "Ideias para trocar a rigidez pela curiosidade e construir uma relação mais fértil com desafios.",
    price: 21.9,
    category: "Desenvolvimento",
    cover: "#3D4962",
    accent: "#D6B273",
    image: coverImages.mindset,
    pages: 254,
    rating: "4,7",
  },
  {
    id: "foco",
    title: "Foco",
    author: "Edição Lumina",
    description: "Um convite a proteger sua atenção, simplificar o dia e fazer melhor o que realmente importa.",
    price: 16.9,
    category: "Negócios",
    cover: "#2B4350",
    accent: "#E5C786",
    image: coverImages.foco,
    pages: 176,
    rating: "4,7",
  },
  {
    id: "o-poder-da-oracao",
    title: "O poder da oração",
    author: "Edição Lumina",
    description: "Reflexões simples sobre silêncio, esperança e a força de uma prática diária de oração.",
    price: 14.9,
    category: "Espiritualidade",
    cover: "#6D3D35",
    accent: "#F0D0A7",
    image: coverImages.oracao,
    pages: 122,
    rating: "4,6",
  },
  {
    id: "o-poder-de-ser-intencional",
    title: "O poder de ser intencional",
    author: "Edição Lumina",
    description: "Escolhas conscientes para construir uma rotina mais alinhada com seus valores e prioridades.",
    price: 18.9,
    category: "Desenvolvimento",
    cover: "#514737",
    accent: "#E7C77D",
    image: coverImages.intencional,
    pages: 208,
    rating: "4,8",
  },
  {
    id: "a-triade-do-tempo",
    title: "A tríade do tempo",
    author: "Edição Lumina",
    description: "Uma forma prática de olhar para tarefas, escolhas e o espaço que o essencial precisa ocupar.",
    price: 22.9,
    category: "Negócios",
    cover: "#4A3A35",
    accent: "#E0B880",
    image: coverImages.triade,
    pages: 198,
    rating: "4,7",
  },
  {
    id: "forcas-para-recomecar",
    title: "Forças para recomeçar",
    author: "Edição Lumina",
    description: "Textos curtos para atravessar mudanças com coragem, gentileza e um passo possível por vez.",
    price: 17.9,
    category: "Desenvolvimento",
    cover: "#3F5B61",
    accent: "#EAC98F",
    image: coverImages.forcas,
    pages: 164,
    rating: "4,8",
  },
  {
    id: "a-sutil-arte-de-ligar",
    title: "A sutil arte de ligar",
    author: "Edição Lumina",
    description: "Um olhar leve para relações, conversas e o cuidado de estar realmente presente para o outro.",
    price: 19.9,
    category: "Relacionamentos",
    cover: "#5B303B",
    accent: "#EAC0A4",
    image: coverImages.ligar,
    pages: 230,
    rating: "4,5",
  },
  {
    id: "mente-organizada",
    title: "Mente organizada",
    author: "Edição Lumina",
    description: "Estratégias simples para diminuir o excesso, ordenar ideias e recuperar espaço mental.",
    price: 16.9,
    category: "Desenvolvimento",
    cover: "#354A54",
    accent: "#D3C39B",
    image: coverImages.mente,
    pages: 188,
    rating: "4,6",
  },
  {
    id: "o-corpo-fala",
    title: "O corpo fala",
    author: "Edição Lumina",
    description: "Pistas para observar gestos, tensões e sinais que também fazem parte das nossas conversas.",
    price: 20.9,
    category: "Relacionamentos",
    cover: "#71443C",
    accent: "#F0C88D",
    image: coverImages.corpo,
    pages: 212,
    rating: "4,6",
  },
  {
    id: "quebrando-habito",
    title: "Quebrando hábito",
    author: "Edição Lumina",
    description: "Um percurso para entender gatilhos, construir alternativas e sustentar mudanças possíveis.",
    price: 18.9,
    category: "Desenvolvimento",
    cover: "#4D3E56",
    accent: "#D9B8ED",
    image: coverImages.habito,
    pages: 176,
    rating: "4,7",
  },
  {
    id: "viver-em-paz-para-morrer-em-paz",
    title: "Viver em paz para morrer em paz",
    author: "Edição Lumina",
    description: "Uma leitura contemplativa sobre presença, finitude e a arte de viver com mais inteireza.",
    price: 21.9,
    category: "Espiritualidade",
    cover: "#304C58",
    accent: "#D8C48F",
    image: coverImages.paz,
    pages: 232,
    rating: "4,8",
  },
];

export function getBook(id: string | string[] | undefined) {
  const normalized = Array.isArray(id) ? id[0] : id;
  return books.find((book) => book.id === normalized);
}

export function formatPrice(price: number) {
  return price.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}
