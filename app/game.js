// This page also works as plain links. Fetch a movie only on the viewer's request.
(() => {
  'use strict';

  const player = document.getElementById('player');
  const video = player.querySelector('video');
  const feedback = document.getElementById('feedback');
  const manual = document.getElementById('manual');
  const address = manual.querySelector('input');
  const canonical = document.querySelector('link[rel="canonical"]').href;
  let timer;

  if (typeof player.showModal !== 'function') return;

  for (const dialog of [player, manual]) {
    dialog.querySelector('button').addEventListener('click', () => dialog.close());
  }

  function stopVideo() {
    video.pause();
    video.removeAttribute('src');
    video.load();
  }
  player.addEventListener('close', stopVideo);
  window.addEventListener('pagehide', () => {
    if (player.open) player.close();
    if (manual.open) manual.close();
  });

  const caption = document.getElementById('film-caption');
  for (const link of document.querySelectorAll('.film')) {
    link.addEventListener('click', event => {
      if (event.button !== 0 || event.ctrlKey || event.shiftKey || event.altKey || event.metaKey) return;
      event.preventDefault();
      document.getElementById('film-title').textContent = link.dataset.title;
      document.getElementById('film-summary').textContent = link.dataset.summary;
      caption.textContent = document.getElementById(link.getAttribute('aria-describedby')).textContent;
      video.poster = link.querySelector('img').src;
      video.src = link.href;
      player.showModal();
      video.play().catch(() => {
        // A device can require an additional tap on the native controls.
        if (player.open && !video.error) video.focus();
      });
    });
  }
  video.addEventListener('error', () => {
    if (player.open && video.hasAttribute('src')) {
      caption.textContent = 'The clip couldn’t load. Close it to try the browser demo or get the game.';
    }
  });

  for (const button of document.querySelectorAll('[data-copy]')) {
    button.hidden = false;
    button.addEventListener('click', async () => {
      const challenge = button.dataset.copy === 'rush';
      const link = canonical + (challenge ? '#rush' : '');
      clearTimeout(timer);
      feedback.textContent = '';
      try {
        await navigator.clipboard.writeText(link);
        feedback.textContent = challenge ? 'Challenge link copied' : 'Game link copied';
        timer = setTimeout(() => { feedback.textContent = ''; }, 2700);
      } catch {
        // Copying by hand still works when browser permissions block the clipboard.
        address.value = link;
        if (!manual.open && !player.open) {
          manual.showModal();
          address.focus();
          address.select();
        }
      }
    });
  }
})();
