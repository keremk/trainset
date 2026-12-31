// The privacy notice, at /?privacy. When the site or its analytics change, update the notice and its date.
import { privacyLinks } from './analytics.ts';

const contact = 'support@codingventures.com';
const updated = '30 December 2026';
const mail = `<a href="mailto:${contact}">${contact}</a>`;
const outside = (url: string, name: string) => `<a href="${url}" target="_blank" rel="noopener">${name}</a>`;

export function privacy() {
  const root = document.createElement('div');
  root.id = 'privacy';
  root.innerHTML = `
  <header class="bar"><div class="plate"><h1><a href="./">Layout Yard</a></h1></div></header>
  <main>
    <h2>Privacy notice</h2>
    <p>Last updated: ${updated}</p>
    <p>This notice explains how layoutyard.com handles information. Kerem Karatal runs Layout Yard and is responsible for the website and its analytics. Contact: ${mail}.</p>

    <h3>Hosting</h3>
    <p>Layout Yard runs on Cloudflare. When you visit, Cloudflare processes technical request information such as your IP address, browser details and the requested address, to deliver and protect the website, and keeps request logs for a few days so we can fix errors. This happens whatever you choose in the analytics banner. Our legal basis is our legitimate interest in running and securing the website. See ${outside('https://www.cloudflare.com/privacypolicy/', 'Cloudflare’s privacy policy')}.</p>
    <p>The fonts, pictures and sounds come from this site, so no other service sees them load.</p>

    <h3>Your layouts</h3>
    <p>Your browser stores your layouts, your changes to trains and scenery, any drawing you add on the track page, and settings such as volume and graphics. We have no accounts and no copy of these. Deleting a layout on the start page removes it from your browser. Clearing the site’s data removes everything.</p>

    <h3>Design with AI</h3>
    <p>When you design a layout with Claude, ChatGPT or Codex, that app sends the layout to our connector: its title, place and time, track, scenery, sounds and your answers to its questions. The connector passes the layout to your browser. When the app asks to see the layout, your open page sends it a picture. We keep the layout on Cloudflare until 30 days after its last use, then delete it. To limit how many layouts one address can start in a day, we also keep a code computed from the network address, which changes daily. Our legal basis is providing the service you asked for and protecting it from overuse.</p>
    <p>When you choose <b>Ask AI</b> in Build, the page sends our connector what you want to change: the names, colors, weathering, numbers and places of the models you chose, the name, place and time of the layout, and the code of the model if it has any. That is one model, a train or everything on the table, as you pick it. The AI app you open reads this from the connector and sends its changes back the same way. While the page is open, it also sends what you changed or decided since, and a picture when the app asks to see a model. The connector deletes all of this 7 days after the last change. The same daily limit and legal basis apply. What you write under Ask AI goes to the AI app itself, not to us.</p>
    <p>Your conversation stays with the company that runs the app, under its own privacy policy.</p>

    <h3>Outside links</h3>
    <p>Links to shops, model makers and AI apps open the other site, under that site’s policy.</p>

    <h3>Website analytics</h3>
    <p>We use PostHog’s EU service to learn how people find Layout Yard and which railways and tools they enjoy. We count visits anonymously unless you choose No, and the analytics banner asks whether we may also store an analytics identifier in your browser.</p>
    <p><b>Until you answer,</b> we only count page views, and we store nothing for analytics in your browser. Each page view carries the page address, the kind of page, the name of the railway if it is one of ours, which website or tagged link brought you here, and the time. To tell visits apart within one day, PostHog calculates a code on its servers from your network address, browser details and the website’s name, combined with a random value it replaces every day. PostHog does not keep your network address, a location, or your browser and device details with these page views, and the daily change means a returning visitor is counted again on another day. A page view waits in the page until you answer or leave. When you leave without answering, it is sent as described here. When you answer, it is handled as your answer says below. Nothing else you do on the website is sent. Our legal basis for this counting is our legitimate interest in knowing how many people visit and which railways they open.</p>
    <p><b>If you choose Yes,</b> PostHog stores a browser identifier in your browser’s local storage. It receives page views and when you leave a page, which website or tagged link brought you here, and a few actions: opening Design with AI or Ask AI, connecting an AI app or sending a request to it (we record which app, and whether it was about a model, a train or the table, never the request), keeping or discarding what the app changed, importing or exporting a layout, changing a train, the scenery or the season (we record the kind of change), turning on the sound, copying or printing a parts list, and opening an outside link (we record the website it goes to). This can include the page address, the event time, the browser identifier, browser and device information, and approximate location derived from your network address. The page you are on when you choose Yes is sent then, in the same way.</p>
    <p><b>If you choose No,</b> the website sends nothing more to PostHog, not even the anonymous count for the page you are on, and stores nothing for analytics in your browser except your choice.</p>
    <p>For a layout you made, we send only that it is your own. Its title, contents and private link never go to PostHog.</p>
    <p>We do not use analytics to record your screen, capture every click automatically, or identify you by name, and we do not use it for advertising or automated decisions. See ${outside('https://posthog.com/privacy', 'PostHog’s privacy policy')}.</p>

    <h3>Your analytics choice</h3>
    <p>We save your Yes or No in your browser’s local storage so you are not asked on every visit, and PostHog keeps its own copy of it there. You can change it at any time with <b>Analytics choice</b> below or in Help. Changing from Yes to No removes PostHog’s browser identifier and stops all analytics. If you clear your browser’s site data, your choice is removed too, and visits are counted anonymously again until you answer.</p>

    <h3>Sharing and retention</h3>
    <p>We do not sell personal information. Requests are handled by Cloudflare, which runs a global network, and analytics by PostHog’s EU service. Their policies describe their own service providers and any international transfers. PostHog deletes analytics events after one year under our current plan. If you email us, we use your address and message to reply, and keep them only as long as needed for that request or a legal obligation.</p>

    <h3>Your rights</h3>
    <p>Depending on where you live, you may ask to access, correct, delete or limit the use of personal information we hold about you, object to its use, or receive a copy of it. You can withdraw analytics consent at any time without affecting earlier processing. Email ${mail}. You may also complain to your local data protection authority.</p>

    <h3>Changes</h3>
    <p>We update this notice when the website or its data practices change. The date above shows the last revision.</p>
    ${privacyLinks()}
  </main>`;
  document.body.append(root);
}
