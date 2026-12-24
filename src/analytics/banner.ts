// The question about analytics, and the links that lead back to it.
import './banner.css';

export type Consent = 'yes' | 'no';
let banner: HTMLElement | undefined;

export function closeBanner() {
  banner?.remove();
  banner = undefined;
}
export function openBanner(choose: (choice: Consent) => void) {
  if (banner) return;
  banner = document.createElement('aside');
  banner.id = 'analytics-banner';
  banner.setAttribute('aria-label', 'Analytics choice');
  banner.innerHTML = `
    <p>We count page visits anonymously, without storing anything in your browser. May we also store an analytics identifier to learn which railways and tools people enjoy? Choose No to turn analytics off completely. See our <a href="?privacy" target="_blank" rel="noopener">privacy notice</a>.</p>
    <div><button type="button" class="plain" data-choice="no">No</button><button type="button" class="primary" data-choice="yes">Yes</button></div>`;
  for (const button of banner.querySelectorAll<HTMLButtonElement>('[data-choice]'))
    button.onclick = () => choose(button.dataset.choice as Consent);
  // Space and the arrow keys also run the railway.
  banner.onkeydown = (e) => e.stopPropagation();
  // Some pages replace the whole body when they open, so the banner stands beside it.
  document.documentElement.append(banner);
}

// At the end of each help dialog. Another tab keeps the railway and unsaved edits as they are.
export const privacyLinks = () =>
  `<p class="privacy-links"><a href="?privacy" target="_blank" rel="noopener">Privacy</a><button type="button" data-analytics-choice>Analytics choice</button></p>`;
