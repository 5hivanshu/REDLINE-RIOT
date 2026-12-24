// Keep the real controls and their event listeners. Only the layout switches.
export function mountGrid() {
  const menu = document.querySelector('#menu');
  const phone = matchMedia('(orientation: landscape) and (max-height: 560px) and (min-width: 540px)');
  const find = selector => menu.querySelector(selector);
  const tools = document.querySelector('#opts');
  const play = find('#play');
  const make = (id, label, panel, parent = menu) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.id = id;
    b.className = 'gridAction';
    b.textContent = label;
    b.addEventListener('click', () => select(menu.dataset.page === panel ? 'race' : panel));
    parent.append(b);
    return b;
  };
  const more = make('gridMore', '•••', 'more');
  more.setAttribute('aria-label', 'Sound, settings, ability lab and credits');
  more.setAttribute('aria-controls', 'opts');
  const garage = make('gridGarage', 'Garage', 'garage');
  const multi = make('gridMulti', 'Multiplayer', 'rooms', find('#home'));
  const tracks = make('gridTracks', 'Track', 'tracks', play);
  const back = make('gridBack', '‹ Back', 'race');
  const label = document.createElement('span');
  tracks.append(label);
  const update = () => {
    label.textContent = find('#arenas [aria-checked=true] span')?.textContent || 'Choose track';
  };
  const inRoom = () => document.body.classList.contains('inroom');
  function select(page) {
    menu.dataset.page = page;
    tools.classList.toggle('gridOpen', page === 'more');
    more.setAttribute('aria-expanded', String(page === 'more'));
    for (const el of [menu, play, find('#garage')]) el.scrollTop = 0;
    if (phone.matches) tools.style.translate = 'none';
    if (phone.matches && page === 'tracks') find('[aria-checked=true]')?.scrollIntoView({block:'nearest'});
  }
  find('#arenas').addEventListener('click', e => {
    if (phone.matches && e.target.closest('button') && !inRoom()) select('race');
  });
  new MutationObserver(update).observe(find('#arenas'), {childList:true, subtree:true, attributes:true, attributeFilter:['aria-checked']});
  let wasRoom = inRoom();
  new MutationObserver(() => {
    if (wasRoom !== inRoom()) {
      wasRoom = inRoom();
      select('race');
    }
  }).observe(document.body, {attributes:true, attributeFilter:['class']});
  document.addEventListener('keydown', e => {
    if (e.key !== 'Escape' || !phone.matches || menu.hidden || document.querySelector('dialog[open]') ||
        document.body.matches('.photo,.film,.hubside')) return;
    const opener = {garage, rooms:multi, tracks, more}[menu.dataset.page];
    if (opener) { select('race'); opener.focus(); }
  });
  const reset = () => select(find('#code').value && !inRoom() ? 'rooms' : 'race');
  phone.addEventListener('change', reset);
  update();
  reset();
  return phone;
}
