/* A local reading bookmark. No account, analytics or network calls. */
(() => {
  'use strict';
  const button = document.getElementById('resume-reading');
  const paragraphs = Array.from(document.querySelectorAll('.story section p'));
  if (!button || !paragraphs.length) return;
  const match = location.pathname.match(/\/chapter-(\d+)\/?$/);
  const chapter = match ? Number(match[1]) : 1;
  const key = 'awkward-progress-v1-' + chapter;
  const get = k => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } };
  const put = (k,v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };
  const existing = get(key);
  const valid = x => x && Number.isInteger(x.paragraph) && x.paragraph > 0 && x.paragraph < paragraphs.length;
  if (valid(existing)) button.hidden = false;
  const resume = () => {
    const bookmark = get(key);
    if (valid(bookmark)) paragraphs[bookmark.paragraph].scrollIntoView({behavior:'instant', block:'start'});
  };
  button.addEventListener('click', resume);
  if (new URLSearchParams(location.search).get('resume') === '1' && valid(existing)) {
    requestAnimationFrame(() => requestAnimationFrame(resume));
  }
  let timer = 0, last = valid(existing) ? existing.paragraph : -1;
  const save = () => {
    const first = paragraphs[0].getBoundingClientRect();
    if (first.top > 95) return; // a fresh visit to the header must not overwrite a bookmark
    // Paragraph closest to the reading line, beneath the sticky toolbar.
    let lo = 0, hi = paragraphs.length;
    while(lo < hi){
      const mid = Math.floor((lo + hi) / 2);
      if(paragraphs[mid].getBoundingClientRect().bottom < 110) lo=mid+1;
      else hi=mid;
    }
    const i = Math.min(paragraphs.length-1,lo);
    if (i <= 0 || i === last) return;
    last = i;
    const bookmark = {chapter,paragraph:i,updated:Date.now()};
    put(key,bookmark);
    put('awkward-last-reading-v1',bookmark);
    button.hidden = false;
  };
  addEventListener('scroll',()=>{clearTimeout(timer);timer=setTimeout(save,220)},{passive:true});
  addEventListener('pagehide',save);
})();
