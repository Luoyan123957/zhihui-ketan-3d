export function bindBoardAnnotation() {
  const canvas = document.getElementById('boardInk');
  const toggle = document.getElementById('boardInkBtn');
  const tools = document.getElementById('boardInkTools');
  const colors = [...tools.querySelectorAll('[data-ink]')];
  const context = canvas.getContext('2d');
  const strokes = [];
  let color = colors[0].dataset.ink;
  let pointer = null;
  let width = 0;
  let height = 0;

  function drawSegment(stroke, from, to) {
    context.strokeStyle = stroke.color;
    context.beginPath();
    context.moveTo(from.x * width, from.y * height);
    context.lineTo(to.x * width, to.y * height);
    context.stroke();
  }

  function resize() {
    if (canvas.classList.contains('hidden')) return;
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    context.setTransform(ratio, 0, 0, ratio, 0, 0);
    context.lineWidth = 5;
    context.lineCap = 'round';
    context.shadowColor = '#0f172acc';
    context.shadowBlur = 2;
    for (const stroke of strokes) {
      stroke.points.forEach((point, index) => drawSegment(stroke, stroke.points[index - 1] || point, point));
    }
  }

  function clear() {
    stopDrawing();
    strokes.length = 0;
    context.clearRect(0, 0, width, height);
  }

  function stopDrawing() {
    if (pointer !== null && canvas.hasPointerCapture(pointer)) canvas.releasePointerCapture(pointer);
    pointer = null;
  }

  function setEnabled(enabled) {
    stopDrawing();
    toggle.setAttribute('aria-pressed', String(enabled));
    canvas.classList.toggle('hidden', !enabled);
    tools.classList.toggle('hidden', !enabled);
    if (enabled) resize();
  }

  function pointAt(event) {
    const rect = canvas.getBoundingClientRect();
    return { x: (event.clientX - rect.left) / width, y: (event.clientY - rect.top) / height };
  }

  canvas.addEventListener('pointerdown', (event) => {
    if (pointer !== null || event.button !== 0) return;
    event.preventDefault();
    pointer = event.pointerId;
    canvas.setPointerCapture(pointer);
    const point = pointAt(event);
    const stroke = { color, points: [point] };
    strokes.push(stroke);
    drawSegment(stroke, point, point);
  });
  canvas.addEventListener('pointermove', (event) => {
    if (event.pointerId !== pointer) return;
    const point = pointAt(event);
    const stroke = strokes.at(-1);
    drawSegment(stroke, stroke.points.at(-1), point);
    stroke.points.push(point);
  });
  for (const name of ['pointerup', 'pointercancel', 'lostpointercapture']) {
    canvas.addEventListener(name, (event) => {
      if (event.pointerId === pointer) stopDrawing();
    });
  }
  toggle.addEventListener('click', () => setEnabled(toggle.getAttribute('aria-pressed') !== 'true'));
  document.getElementById('clearBoardInkBtn').addEventListener('click', clear);
  for (const button of colors) {
    button.addEventListener('click', () => {
      color = button.dataset.ink;
      colors.forEach((option) => option.setAttribute('aria-pressed', String(option === button)));
    });
  }
  new ResizeObserver(resize).observe(canvas.parentElement);
  return () => {
    setEnabled(false);
    clear();
  };
}
