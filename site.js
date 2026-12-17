const menu = document.querySelector('.menu-toggle');
const nav = document.querySelector('.nav-links');
menu?.addEventListener('click', () => { const open = menu.getAttribute('aria-expanded') !== 'true'; menu.setAttribute('aria-expanded', String(open)); nav.classList.toggle('open', open); menu.textContent = open ? (document.documentElement.lang.startsWith('zh') ? '关闭' : 'Close') : (document.documentElement.lang.startsWith('zh') ? '菜单' : 'Menu'); });
nav?.addEventListener('click', event => { if (event.target.closest('a')) { menu.setAttribute('aria-expanded', 'false'); nav.classList.remove('open'); menu.textContent = document.documentElement.lang.startsWith('zh') ? '菜单' : 'Menu'; } });
document.addEventListener('keydown', event => { if (event.key === 'Escape' && menu?.getAttribute('aria-expanded') === 'true') { menu.setAttribute('aria-expanded', 'false'); nav.classList.remove('open'); menu.textContent = document.documentElement.lang.startsWith('zh') ? '菜单' : 'Menu'; menu.focus(); } });

function revealLinkedPackageDetails() {
  const hash = window.location.hash;
  if (hash !== '#package-terms' && hash !== '#package-prices') return;
  const target = document.getElementById(hash.slice(1));
  const panel = target?.closest('details');
  if (panel && !panel.open) {
    panel.open = true;
    target.scrollIntoView({block: 'start', behavior: 'instant'});
  }
}
window.addEventListener('pageshow', revealLinkedPackageDetails);
window.addEventListener('hashchange', revealLinkedPackageDetails);
