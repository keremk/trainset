// A new project before its first track: say what happens next and stay connected.
import { startPage } from '../interface/layouts.ts';
import { icon } from '../interface/icons.ts';

export function waiting(title: string) {
  document.title = title + ' — Layout Yard';
  document.body.innerHTML = `<header class="bar"><div class="plate"><button type="button" class="home" title="Start page" aria-label="Start page">${icon('back')}</button><h1>${title}</h1></div></header>
    <main id="waiting"><svg viewBox="0 0 200 110" aria-hidden="true"><rect x="20" y="18" width="160" height="74" rx="37"/><circle r="6"><animateMotion dur="7s" repeatCount="indefinite" path="M57 18H143A37 37 0 0 1 143 92H57A37 37 0 0 1 57 18"/></circle></svg>
      <h2 id="wait-title">Waiting for the first track</h2>
      <p id="wait-text">Your AI app may have a few questions for you in the chat. The track appears here as soon as it’s ready. Keep this page open.</p></main>`;
  document.querySelector<HTMLElement>('.home')!.onclick = () => location.assign(startPage(''));
  return {
    say(heading: string, text: string) {
      document.getElementById('wait-title')!.textContent = heading;
      document.getElementById('wait-text')!.textContent = text;
    },
  };
}
