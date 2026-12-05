export function safeURL(value, base) {
  if (!value) return '';
  try { const u = new URL(value, base); return ['http:', 'https:'].includes(u.protocol) ? u.href : ''; } catch { return ''; }
}
const children = (el, name) => Array.from(el.children).filter(n => n.localName.toLowerCase() === name);
const child = (el, name) => children(el, name)[0];
const value = (el, name) => child(el, name)?.textContent?.trim() || '';
function plain(s) {
  const d = new DOMParser().parseFromString(s, 'text/html');
  d.querySelectorAll('script,style').forEach(n => n.remove());
  return (d.body.textContent || '').replace(/\s+/g, ' ').trim();
}
function baseOf(el, fallback) {
  const chain = []; for (let n = el; n?.nodeType === 1; n = n.parentElement) chain.unshift(n);
  return chain.reduce((base, n) => safeURL(n.getAttribute('xml:base') || base, base) || base, fallback);
}
export function parseFeed(source, url) {
  if (/<!DOCTYPE/i.test(source)) throw new Error('Feeds containing a document type are not supported.');
  const doc = new DOMParser().parseFromString(source, 'application/xml');
  if (doc.querySelector('parsererror')) throw new Error('This URL did not return valid RSS or Atom XML.');
  const root = doc.documentElement, kind = root.localName.toLowerCase();
  if (!['rss','feed','rdf'].includes(kind)) throw new Error('Not an RSS or Atom feed. Paste the RSS/Atom feed URL, rather than the blog homepage.');
  const channel = child(root, 'channel') || root;
  const nodes = kind === 'feed' ? children(root, 'entry') : kind === 'rdf' ? children(root, 'item') : children(channel, 'item');
  const items = nodes.slice(0, 200).map(n => {
    const atomLink = children(n,'link').find(l => !l.getAttribute('rel') || l.getAttribute('rel') === 'alternate');
    const rawLink = kind === 'feed' ? atomLink?.getAttribute('href') : value(n,'link');
    const guid = value(n,'id') || value(n,'guid') || n.getAttribute('rdf:about') || '';
    const link = safeURL(rawLink || (/^https?:/.test(guid) ? guid : ''), baseOf(atomLink || n, url));
    const title = plain(value(n,'title')).slice(0, 500) || 'Untitled post';
    const rawDate = value(n,'published') || value(n,'pubdate') || value(n,'date') || value(n,'updated');
    const date = Number.isFinite(Date.parse(rawDate)) ? new Date(rawDate).toISOString() : '';
    const summary = plain(value(n,'summary') || value(n,'description') || value(n,'encoded') || value(n,'content')).slice(0, 700);
    return {key: (guid || link || title + '|' + date).slice(0, 2000), title, link, date, summary};
  });
  return {title: plain(value(channel,'title')).slice(0, 200) || new URL(url).hostname, items};
}
