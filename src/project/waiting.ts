// A new project before its first track: say what happens next and stay connected.
import { yardHeader } from '../interface/site-header.ts';

export function waiting(title: string) {
  document.title = title + ' — Layout Yard';
  document.body.innerHTML = `${yardHeader()}
    <main id="waiting"><svg viewBox="0 0 200 110" aria-hidden="true"><rect x="20" y="18" width="160" height="74" rx="37"/><circle r="6"><animateMotion dur="7s" repeatCount="indefinite" path="M57 18H143A37 37 0 0 1 143 92H57A37 37 0 0 1 57 18"/></circle></svg>
      <p>${title}</p>
      <h2 id="wait-title">Waiting for the first track</h2>
      <p id="wait-text">Your AI app may have a few questions for you in the chat. The track appears here as soon as it’s ready. Keep this page open.</p></main>`;
  return {
    say(heading: string, text: string) {
      document.getElementById('wait-title')!.textContent = heading;
      document.getElementById('wait-text')!.textContent = text;
    },
  };
}
