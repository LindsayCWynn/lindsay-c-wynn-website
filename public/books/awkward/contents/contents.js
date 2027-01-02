try{
 if(localStorage.getItem('awkward-night')==='true')document.documentElement.classList.add('night');
 const saved=JSON.parse(localStorage.getItem('awkward-last-reading-v1'));
 if(saved&&Number.isInteger(saved.chapter)&&saved.chapter>=1&&saved.chapter<=20&&Number.isInteger(saved.paragraph)&&saved.paragraph>0){
  const link=document.getElementById('continue-reading');
  link.href=(saved.chapter===1?'/books/awkward/':'/books/awkward/chapter-'+saved.chapter+'/')+'?resume=1';
  link.textContent='Continue Chapter '+saved.chapter;
  link.hidden=false;
  document.getElementById('resume-note').hidden=false;
  document.getElementById('start-reading').classList.add('secondary');
 }
}catch{}
