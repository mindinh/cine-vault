// UI-only fixtures. Replace at the feature boundary with typed NestJS responses later.
export interface MoviePreview {
  id: string;
  title: string;
  vietnameseTitle?: string;
  year: number;
  genre: string;
  runtime: number;
  overview: string;
}
export interface CopyPreview {
  id: string;
  movieId: string;
  catalogNumber: string;
  quality: string;
  edition: string;
  location: string;
  sizeGb: number;
  price: number;
  purchaseId: string;
}
export interface PurchasePreview {
  id: string;
  date: string;
  seller: string;
  currency: 'VND';
  total: number;
  notes: string;
}
export const movies: readonly MoviePreview[] = [
  {
    id: 'interstellar',
    title: 'Interstellar',
    vietnameseTitle: 'Hố đen tử thần',
    year: 2014,
    genre: 'Science fiction',
    runtime: 169,
    overview:
      'A team of explorers travels beyond this galaxy to discover whether mankind has a future among the stars.',
  },
  {
    id: 'mat-biec',
    title: 'Mắt biếc',
    year: 2019,
    genre: 'Drama',
    runtime: 117,
    overview:
      'A story of friendship, memory and an enduring first love in a small Vietnamese village.',
  },
  {
    id: 'dune-part-two',
    title: 'Dune: Part Two',
    year: 2024,
    genre: 'Science fiction',
    runtime: 166,
    overview:
      'Paul Atreides joins the Fremen while facing a choice between love and the fate of the universe.',
  },
  {
    id: 'the-grand-budapest-hotel',
    title: 'The Grand Budapest Hotel',
    year: 2014,
    genre: 'Comedy',
    runtime: 99,
    overview:
      'A concierge and his lobby boy become friends during an adventure involving a stolen painting.',
  },
  {
    id: 'spirited-away',
    title: 'Spirited Away',
    year: 2001,
    genre: 'Animation',
    runtime: 125,
    overview:
      'A young girl enters a world of spirits and must find the courage to save her family.',
  },
  {
    id: 'inception',
    title: 'Inception',
    year: 2010,
    genre: 'Thriller',
    runtime: 148,
    overview:
      'A specialist in entering dreams is offered a chance to return home through one final mission.',
  },
  {
    id: 'arrival',
    title: 'Arrival',
    year: 2016,
    genre: 'Science fiction',
    runtime: 116,
    overview:
      'A linguist is recruited to understand the intentions of mysterious visitors to Earth.',
  },
];
export const copies: readonly CopyPreview[] = [
  {
    id: 'copy-0012',
    movieId: 'interstellar',
    catalogNumber: '0012',
    quality: '4K',
    edition: 'Theatrical',
    location: 'NAS · Cinema',
    sizeGb: 64.2,
    price: 240000,
    purchaseId: 'november-2026',
  },
  {
    id: 'copy-0038',
    movieId: 'mat-biec',
    catalogNumber: '0038',
    quality: '1080p',
    edition: 'Theatrical',
    location: 'Drive A',
    sizeGb: 12.8,
    price: 140000,
    purchaseId: 'november-2026',
  },
  {
    id: 'copy-0104',
    movieId: 'dune-part-two',
    catalogNumber: '0104',
    quality: 'Remux',
    edition: 'Theatrical',
    location: 'NAS · Cinema',
    sizeGb: 78.6,
    price: 320000,
    purchaseId: 'november-2026',
  },
  {
    id: 'copy-0182',
    movieId: 'the-grand-budapest-hotel',
    catalogNumber: '0182',
    quality: '1080p',
    edition: 'Theatrical',
    location: 'Drive A',
    sizeGb: 10.2,
    price: 140000,
    purchaseId: 'october-2026',
  },
  {
    id: 'copy-0246',
    movieId: 'spirited-away',
    catalogNumber: '0246',
    quality: '1080p',
    edition: 'Remastered',
    location: 'Drive B',
    sizeGb: 11.4,
    price: 140000,
    purchaseId: 'october-2026',
  },
  {
    id: 'copy-0290',
    movieId: 'inception',
    catalogNumber: '0290',
    quality: '4K',
    edition: 'Theatrical',
    location: 'NAS · Cinema',
    sizeGb: 56.8,
    price: 240000,
    purchaseId: 'october-2026',
  },
  {
    id: 'copy-0311',
    movieId: 'interstellar',
    catalogNumber: '0311',
    quality: '1080p',
    edition: 'Theatrical',
    location: 'Drive B',
    sizeGb: 14.4,
    price: 140000,
    purchaseId: 'october-2026',
  },
];
export const purchases: readonly PurchasePreview[] = [
  {
    id: 'november-2026',
    date: '2026-11-30',
    seller: 'Cinema Collection',
    currency: 'VND',
    total: 700000,
    notes: 'November additions to the collection.',
  },
  {
    id: 'october-2026',
    date: '2026-10-18',
    seller: 'Movie Corner',
    currency: 'VND',
    total: 660000,
    notes: 'A selection of favorite stories.',
  },
];
export const ownedMovies = movies.filter((movie) =>
  copies.some((copy) => copy.movieId === movie.id),
);
export const findMovie = (id: string) => movies.find((movie) => movie.id === id);
export const formatMoney = (amount: number) =>
  new Intl.NumberFormat('vi-VN', {
    style: 'currency',
    currency: 'VND',
    maximumFractionDigits: 0,
  }).format(amount);
