import {parseFeed} from './parser.js';
chrome.runtime.onMessage.addListener((m, sender, reply) => {
  if (m.target !== 'parser') return;
  try { reply({ok: true, data: parseFeed(m.source, m.url)}); }
  catch (e) { reply({ok: false, error: e.message}); }
});
