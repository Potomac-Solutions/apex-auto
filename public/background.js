// A real photo behind the cards on the plain pages (sign-in and the like), faded in under the
// theme. One picture per browser session so pages don't flicker as you move around. The photos
// are free to use under the Unsplash License; the list matches SHOP.photos.backgrounds.
(() => {
  const PICTURES = ['photo-1509510779868-337c9f58ad54', 'photo-1547269257-ee55681ca2cd', 'photo-1554231316-a53dbe28b257', 'photo-1727893304219-063d142ce6f3'];
  let pick;
  try {
    pick = sessionStorage.getItem('cs-bg');
    if (!PICTURES.includes(pick)) {
      pick = PICTURES[Math.floor(Math.random() * PICTURES.length)];
      sessionStorage.setItem('cs-bg', pick);
    }
  } catch {
    pick ??= PICTURES[0];
  }
  const layer = document.getElementById('bg-layer');
  if (!layer) return;
  const url = `https://images.unsplash.com/${pick}?auto=format&fit=crop&w=1600&q=60`;
  const image = new Image();
  image.onload = () => {
    layer.classList.add('photo');
    layer.style.backgroundImage = `url("${url}")`;
    requestAnimationFrame(() => layer.classList.add('show'));
  };
  image.src = url;
})();
