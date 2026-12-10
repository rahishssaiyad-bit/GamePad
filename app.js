/* ============ APP BOOTSTRAP ============ */
(function(){
  const host = document.getElementById('consoleHost');
  const strip = document.getElementById('indexStrip');

  GAMES.forEach((def, i) => {
    const dom = buildConsoleDOM(def, i);
    host.appendChild(dom);

    const link = document.createElement('a');
    link.href = '#' + def.id;
    link.textContent = (i+1) + '. ' + def.title;
    strip.appendChild(link);

    def.init(dom);
  });

  /* scroll-reveal for each console */
  const cons = document.querySelectorAll('.console');
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), {threshold: .12});
    cons.forEach(c => { c.classList.add('reveal'); io.observe(c); });
  }
})();
