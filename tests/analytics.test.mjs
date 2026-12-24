import test from 'node:test';
import assert from 'node:assert/strict';
import { cleanAddress, cleanEvent, layoutName } from '../src/analytics/address.ts';

const starter = (id) => ['falkenried', 'bernina'].includes(id);
const site = 'https://layoutyard.com';
const clean = (address) => cleanAddress(site + address, starter);

test('an address keeps the page, the starter and the campaign', () => {
  assert.equal(clean('/'), site + '/');
  assert.equal(clean('/?layouts#bernina'), site + '/?layouts');
  assert.equal(clean('/?layout=bernina&view=follow&cam=1,2,3'), site + '/?layout=bernina');
  assert.equal(clean('/?layout=falkenried&build'), site + '/?layout=falkenried&build');
  assert.equal(clean('/?utm_source=x&gclid=1'), site + '/?utm_source=x');
});

test('the ID and key of a layout someone made are removed', () => {
  assert.equal(clean('/#draft=fjord-1234.abcdefghijklmnopqrst'), site + '/');
  assert.equal(clean('/?layout=fjord-1234&track'), site + '/?layout=own&track');
  assert.equal(layoutName('fjord-1234', starter), 'own');
  assert.equal(layoutName('toString', starter), 'own');
});

test('every address of the site in an event is cleaned, and nothing else changes', () => {
  const secret = site + '/?layout=fjord-1234#draft=fjord-1234.abcdefghijklmnopqrst';
  const event = {
    $current_url: secret,
    $referrer: 'https://example.com/?q=1',
    count: 2,
    $set_once: { $initial_current_url: secret, list: [secret] },
  };
  assert.deepEqual(cleanEvent(event, site, starter), {
    $current_url: site + '/?layout=own',
    $referrer: 'https://example.com/?q=1',
    count: 2,
    $set_once: { $initial_current_url: site + '/?layout=own', list: [site + '/?layout=own'] },
  });
});
