// The game pages (server/gamepages.js): the day or night look, the same pick as the hub (ct_theme), else the system's.
try {
  const t = localStorage.getItem('ct_theme');
  if (t ? t === 'night' : matchMedia('(prefers-color-scheme: dark)').matches) document.documentElement.classList.add('night');
} catch {}

// Came from a search engine: the play links say so (z=s), so the hosts' first-visit counts can tell (daily totals only).
addEventListener('DOMContentLoaded', () => {
  let h = ''; try { h = document.referrer ? new URL(document.referrer).hostname : ''; } catch {}
  if (!/(^|\.)(google|bing|duckduckgo|yahoo|yandex|ecosia|brave|qwant|startpage|seznam|baidu)\./.test(h)) return;
  for (const a of document.querySelectorAll('a[href^="/?"]')) a.href += '&z=s';
});
