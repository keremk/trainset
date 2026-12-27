// The products that the Märklin models follow, read on maerklin.de on the day in "read". The models
// are drawn for this app from what those pages show and say. Märklin has no part in them.
export interface Product {
  article: string;
  // The name on the product page, in short
  title: string;
  railway: string;
  // Where the railway is, unless the car belongs to none
  country?: string;
  // Model railway era
  era: string;
  // Length over buffers in centimetres. "about" when the page doesn't state it.
  length: number;
  about?: true;
  euro?: number;
  page: string;
}
export const read = '26 December 2026';
const page = (article: string) => 'https://www.maerklin.de/en/products/details/article/' + article;
const product = (article: string, facts: Omit<Product, 'article' | 'page'>): Product => ({ article, ...facts, page: page(article) });

export const products: Record<string, Product> = {
  'maerklin/br-218': product('36218', { title: 'Class 218 diesel locomotive', railway: 'DB AG', country: 'Germany', era: 'V', length: 18.2, euro: 159.99 }),
  'maerklin/br-89': product('30000', { title: 'Class 89.0 tank locomotive', railway: 'DB', country: 'Germany', era: 'III', length: 11, euro: 94.99 }),
  'maerklin/crocodile': product('39596', { title: 'Class Be 6/8 II “Crocodile”', railway: 'SBB', country: 'Switzerland', era: 'III', length: 22.3, euro: 559 }),
  'maerklin/bilevel': product('40401', { title: 'Regional Express bi-level car, 2nd class', railway: 'DB AG', country: 'Germany', era: 'V', length: 26.8, euro: 49.99 }),
  'maerklin/reefer': product('4415', { title: 'Refrigerator car', railway: 'DB Interfrigo', country: 'Germany', era: 'V', length: 11.5, about: true, euro: 16.99 }),
  'maerklin/gondola': product('4431', { title: 'Gondola with coal', railway: 'DB', country: 'Germany', era: 'IV', length: 11.5, euro: 15.99 }),
  'maerklin/startcoach': product('4107', { title: 'Passenger car', railway: 'Märklin Start up', era: 'I–V', length: 11, euro: 19.99 }),
};
export const productOf = (model: string): Product | undefined => (Object.hasOwn(products, model) ? products[model] : undefined);
// What the page of a model says about the product, and where to read about the real one
export const productNote = ({ article, title, length, about, page }: Product) =>
  `<p>After Märklin ${article}, ${title}, ${about ? 'about ' : ''}${length} cm long. <a href="${page}" target="_blank" rel="noopener">See it on maerklin.de</a></p>
  <p>Drawn for Layout Yard from pictures on that page. Märklin didn’t make or approve this digital model.</p>`;
