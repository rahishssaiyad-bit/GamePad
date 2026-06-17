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
})();
