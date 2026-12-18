const steps = [
  ['一句话备课', '在这里说一句话或选标签，秒开 3D 备课', '.agent-input-bar', '.agent-demo-chips'],
  ['3D 实验广场 · 教材目录', '61 节实验可按年级或主题直接找', '[data-section="library"]', '[data-section="catalog"]'],
  ['课件与教案', 'PPT 与 A4 实验探究单统一在这里下载', '[data-section="materials"]'],
  ['家校共育', '一键复制家长群通知，学生手机免登录直玩', '[data-section="family"]']
];

export function bindUsageGuide(openPendulum) {
  const get = id => document.getElementById(id);
  const guide = get('usageGuide');
  const tour = get('guideTour');
  const tabs = [...guide.querySelectorAll('[role=tab]')];
  function selectTab(tab) {
    for (const button of tabs) {
      const active = button === tab;
      button.setAttribute('aria-selected', String(active));
      button.tabIndex = active ? 0 : -1;
      get(button.getAttribute('aria-controls')).hidden = !active;
    }
    guide.querySelector('.guide-body').scrollTop = 0;
    tab.focus({ preventScroll: true });
  }
  tabs.forEach((tab, index) => {
    tab.onclick = () => selectTab(tab);
    tab.onkeydown = event => {
      const position = { ArrowLeft: index - 1, ArrowRight: index + 1, Home: 0, End: tabs.length - 1 }[event.key];
      if (position === undefined) return;
      event.preventDefault();
      selectTab(tabs[(position + tabs.length) % tabs.length]);
    };
  });
  for (const entry of document.querySelectorAll('.guide-entry')) {
    entry.onclick = () => {
      guide.showModal();
      selectTab(tabs[0]);
    };
  }
  guide.onclick = event => {
    if (event.target.closest('.guide-close')) guide.close();
    if (event.target !== guide) return;
    const rect = guide.getBoundingClientRect();
    if (event.clientX < rect.left || event.clientX > rect.right ||
        event.clientY < rect.top || event.clientY > rect.bottom) guide.close();
  };
  get('guideTry').onclick = () => {
    guide.close();
    openPendulum();
  };
  // Let the native modal handle Escape without also closing the desk drawer.
  for (const dialog of [guide, tour]) {
    dialog.onkeydown = event => { if (event.key === 'Escape') event.stopPropagation(); };
  }

  const shell = get('appShell');
  const nav = get('sidebarNav');
  const frame = get('tourFrame');
  const bubble = get('tourBubble');
  const next = get('tourNext');
  const prev = get('tourPrev');
  let index = 0;
  let targets = [];
  let navScroll;
  let pageScroll;

  function position() {
    if (!tour.open) return;
    const width = tour.clientWidth;
    const height = tour.clientHeight;
    if (index > 0) {
      const first = targets[0].getBoundingClientRect();
      const last = targets[targets.length - 1].getBoundingClientRect();
      const viewport = nav.getBoundingClientRect();
      if (first.top < viewport.top) nav.scrollTop += first.top - viewport.top;
      else if (last.bottom > viewport.bottom) nav.scrollTop += last.bottom - viewport.bottom;
    }
    const boxes = targets.map(node => node.getBoundingClientRect());
    const left = Math.max(3, Math.min(...boxes.map(b => b.left)) - 5);
    const right = Math.min(width - 3, Math.max(...boxes.map(b => b.right)) + 5);
    const top = Math.max(3, boxes[0].top - 5);
    const bottom = Math.min(height - 3, boxes[boxes.length - 1].bottom + 5);
    Object.assign(frame.style, {
      left: left + 'px', top: top + 'px', width: right - left + 'px', height: bottom - top + 'px'
    });

    const w = bubble.offsetWidth;
    const h = bubble.offsetHeight;
    const clamp = (n, max) => Math.max(10, Math.min(n, max - 10));
    const beside = right + 26 + w <= width;
    const below = height - bottom >= top;
    bubble.style.left = (beside ? right + 16 : clamp((left + right - w) / 2, width - w)) + 'px';
    bubble.style.top = clamp(beside ? (top + bottom - h) / 2 : below ? bottom + 16 : top - h - 16, height - h) + 'px';
  }

  const observer = new ResizeObserver(position);
  function showStep(i) {
    if (i < 0 || i >= steps.length) return tour.close();
    const [title, text, ...selectors] = steps[i];
    const nodes = selectors.map(selector => shell.querySelector(selector)).filter(Boolean);
    if (!nodes.length) return showStep(i + (i < index ? -1 : 1));
    index = i;
    shell.dataset.guideStep = String(i + 1);
    targets = nodes;
    get('tourCount').textContent = (i + 1) + ' / ' + steps.length;
    get('tourTitle').textContent = title;
    get('tourText').textContent = text;
    prev.disabled = i === 0;
    next.textContent = i === steps.length - 1 ? '完成引导' : '下一步';
    observer.disconnect();
    for (const node of [...targets, bubble, tour]) observer.observe(node);
    position();
    if (prev.disabled) next.focus({ preventScroll: true });
  }

  get('guideStart').onclick = () => {
    guide.close();
    navScroll = nav.scrollTop;
    pageScroll = window.scrollY;
    tour.showModal();
    showStep(0);
  };
  prev.onclick = () => showStep(index - 1);
  next.onclick = () => showStep(index + 1);
  get('tourSkip').onclick = () => tour.close();
  tour.onclick = event => { if (event.target === tour) tour.close(); };
  tour.onclose = () => {
    observer.disconnect();
    delete shell.dataset.guideStep;
    nav.scrollTop = navScroll;
    window.scrollTo(0, pageScroll);
  };
}
