const KEY = 'quietRSS';
let queue = Promise.resolve(), creatingParser;
function serial(fn) { const task = queue.then(fn); queue = task.catch(() => {}); return task; }
async function state() { return (await chrome.storage.local.get(KEY))[KEY] || {feeds: [], items: [], checked: null}; }
async function save(s) {
  await chrome.storage.local.set({[KEY]: s});
  const count = s.items.filter(i => !i.read).length;
  await chrome.action.setBadgeBackgroundColor({color: '#b9ceab'});
  await chrome.action.setBadgeTextColor({color: '#172018'});
  await chrome.action.setBadgeText({text: count ? count > 999 ? '999+' : String(count) : ''});
}
async function setup() {
  if (!await chrome.alarms.get('refresh')) await chrome.alarms.create('refresh', {periodInMinutes: 30});
}
async function parse(source, url) {
  if (!await chrome.offscreen.hasDocument()) {
    creatingParser ||= chrome.offscreen.createDocument({url:'offscreen.html', reasons:['DOM_PARSER'], justification:'Parse RSS and Atom XML locally.'}).finally(()=>{creatingParser=null;});
    await creatingParser;
  }
  const result = await chrome.runtime.sendMessage({target:'parser', source, url});
  if (!result?.ok) throw new Error(result?.error || 'Could not parse feed.');
  return result.data;
}
async function download(url) {
  const controller = new AbortController(), timer = setTimeout(() => controller.abort(), 18000);
  try {
    const r = await fetch(url, {signal:controller.signal, credentials:'omit', cache:'no-cache', headers:{Accept:'application/rss+xml, application/atom+xml, application/xml, text/xml'}});
    if (!r.ok) throw new Error('Server returned HTTP ' + r.status);
    if (Number(r.headers.get('content-length')) > 3000000) throw new Error('Feed exceeds 3 MB.');
    const reader = r.body.getReader(); let size = 0; const chunks = [];
    while (true) { const {done,value} = await reader.read(); if (done) break; size += value.length; if (size > 3000000) { await reader.cancel(); throw new Error('Feed exceeds 3 MB.'); } chunks.push(value); }
    const bytes = new Uint8Array(size); let offset=0; for (const c of chunks) {bytes.set(c,offset);offset+=c.length;}
    const encoding = r.headers.get('content-type')?.match(/charset=["']?([^;"'\s]+)/i)?.[1] || new TextDecoder().decode(bytes.slice(0,200)).match(/encoding=["']([^"']+)/i)?.[1] || 'utf-8';
    return await parse(new TextDecoder(encoding).decode(bytes), r.url);
  } catch(e) { throw new Error(e.name === 'AbortError' ? 'Request timed out. Try refreshing later.' : e.message); }
  finally { clearTimeout(timer); }
}
function merge(s, feed, parsed) {
  const known = new Set(s.items.filter(i=>i.feedId === feed.id).map(i=>i.key));
  for (const item of parsed.items) if (!known.has(item.key)) {
    known.add(item.key); s.items.push({...item, id:crypto.randomUUID(), feedId:feed.id, read:false, received:new Date().toISOString()});
  }
  // Retain 500 posts per feed; older posts beyond this limit are discarded.
  const own = s.items.filter(i=>i.feedId===feed.id).sort((a,b)=>(b.date || b.received).localeCompare(a.date || a.received));
  const keep = new Set(own.slice(0,500).map(i=>i.id));
  s.items=s.items.filter(i=>i.feedId!==feed.id || keep.has(i.id));
  feed.title=parsed.title; feed.checked=new Date().toISOString(); feed.error='';
}
async function refresh() {
  const s=await state();
  for (let offset=0; offset<s.feeds.length; offset+=5) {
    await Promise.all(s.feeds.slice(offset,offset+5).map(async feed=>{
      try { merge(s,feed,await download(feed.url)); } catch(e) { feed.error=e.message; }
    }));
    await save(s);
  }
  s.checked=new Date().toISOString(); await save(s); return s;
}
async function handle(m) {
  await setup();
  if (m.type==='get') return state();
  if (m.type==='refresh') return refresh();
  const s=await state();
  if (m.type==='add') {
    const u=new URL(m.url); if (!['http:','https:'].includes(u.protocol) || u.username || u.password) throw new Error('Use a public HTTP or HTTPS feed URL without embedded credentials.');
    u.hash=''; if (s.feeds.some(f=>f.url===u.href)) throw new Error('You already subscribe to this feed.');
    if(s.feeds.length>=50) throw new Error('This reader supports up to 50 feeds.');
    const parsed=await download(u.href), feed={id:crypto.randomUUID(),url:u.href,title:parsed.title};
    s.feeds.push(feed); merge(s,feed,parsed);
  } else if(m.type==='remove') { s.feeds=s.feeds.filter(f=>f.id!==m.id); s.items=s.items.filter(i=>i.feedId!==m.id); }
  else if(m.type==='read') { const item=s.items.find(i=>i.id===m.id); if(item) item.read=Boolean(m.read); }
  else if(m.type==='readMany') { const ids=new Set(m.ids); s.items.forEach(i=>{if(ids.has(i.id))i.read=true;}); }
  else throw new Error('Unknown action.');
  await save(s); return s;
}
chrome.runtime.onMessage.addListener((m,sender,reply)=>{
  if(m.target!=='background')return;
  serial(()=>handle(m)).then(data=>reply({ok:true,data}),e=>reply({ok:false,error:e.message})); return true;
});
chrome.action.onClicked.addListener(()=>chrome.tabs.create({url:chrome.runtime.getURL('reader.html')}));
chrome.alarms.onAlarm.addListener(a=>{if(a.name==='refresh')serial(refresh).catch(console.error);});
chrome.runtime.onInstalled.addListener(()=>{setup();serial(async()=>save(await state())).catch(console.error);});
chrome.runtime.onStartup.addListener(()=>{setup();serial(refresh).catch(console.error);});
setup().catch(console.error);
