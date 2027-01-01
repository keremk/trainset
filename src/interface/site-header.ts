// The header of the pages that belong to no layout: the start page, the catalog and the notices.
import { catalogPage } from './layouts.ts';
import { logo } from './logo.ts';

export const yardHeader = (page?: 'layouts' | 'catalog', way = './') => `
  <header class="bar neutral">
    <div class="plate"><h1><a class="home" href="${way}" aria-label="Layout Yard, all layouts">${logo}<b>Layout Yard</b></a></h1></div>
    <nav class="switch pages" aria-label="Pages">
      <a href="${way}"${page === 'layouts' ? ' aria-current="page"' : ''}>Layouts</a>
      <a href="${catalogPage()}"${page === 'catalog' ? ' aria-current="page"' : ''}>Catalog</a>
    </nav>
    <div class="bar-tools">
      ${page ? '<button type="button" class="word" id="open-help">Help</button>' : ''}
      ${page === 'layouts' ? '<button type="button" class="design-new" data-design>Design<span>with AI</span></button>' : `<a class="design-new" href="${way}?design">Design<span>with AI</span></a>`}
    </div>
    <div class="rail"><i></i></div>
  </header>`;
