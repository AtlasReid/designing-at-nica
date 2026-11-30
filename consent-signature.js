(() => {
  const sampleName = 'Alex Morgan';

  function makeStroke(start, curves) {
    const points = [{ x: start[0], y: start[1] }];

    for (const [x1, y1, x2, y2, x3, y3] of curves) {
      const { x: x0, y: y0 } = points.at(-1);
      for (let step = 1; step <= 12; step += 1) {
        const t = step / 12;
        const remaining = 1 - t;
        points.push({
          x: remaining ** 3 * x0 + 3 * remaining ** 2 * t * x1 + 3 * remaining * t ** 2 * x2 + t ** 3 * x3,
          y: remaining ** 3 * y0 + 3 * remaining ** 2 * t * y1 + 3 * remaining * t ** 2 * y2 + t ** 3 * y3,
        });
      }
    }

    return points;
  }

  // The fictional sample signs as A. Morgan.
  const sampleStrokes = [
    makeStroke([.068, .73], [
      [.092, .63, .108, .28, .132, .20],
      [.154, .18, .151, .56, .192, .72],
    ]),
    makeStroke([.067, .57], [
      [.111, .46, .155, .46, .196, .52],
    ]),
    makeStroke([.212, .684], [
      [.215, .65, .22, .66, .219, .69],
      [.219, .71, .214, .73, .212, .684],
    ]),
    makeStroke([.266, .73], [
      [.288, .58, .302, .25, .338, .20],
      [.356, .18, .334, .44, .336, .59],
      [.358, .44, .376, .24, .4, .23],
      [.413, .27, .379, .55, .387, .65],
      [.404, .65, .42, .53, .436, .54],
      [.457, .55, .454, .71, .429, .71],
      [.402, .69, .421, .51, .436, .54],
      [.448, .60, .46, .55, .474, .48],
      [.465, .54, .467, .68, .48, .65],
      [.495, .55, .507, .49, .517, .52],
      [.514, .56, .513, .62, .529, .58],
      [.541, .48, .56, .48, .562, .55],
      [.558, .65, .532, .72, .529, .64],
      [.528, .55, .55, .49, .562, .55],
      [.572, .58, .545, .75, .548, .83],
      [.548, .9, .565, .76, .578, .64],
      [.591, .52, .609, .47, .618, .54],
      [.631, .63, .607, .7, .595, .64],
      [.59, .566, .602, .48, .618, .54],
      [.625, .59, .618, .68, .635, .64],
      [.653, .58, .653, .49, .665, .51],
      [.672, .54, .658, .61, .663, .66],
      [.682, .53, .697, .43, .71, .51],
      [.712, .57, .707, .67, .73, .62],
      [.765, .56, .798, .52, .85, .51],
    ]),
    makeStroke([.335, .79], [
      [.476, .76, .653, .83, .843, .69],
      [.883, .65, .905, .58, .913, .6],
    ]),
  ];

  window.consentSampleSignature = sampleStrokes;
  const samplePointCount = sampleStrokes.reduce((count, stroke) => count + stroke.length, 0);

  window.setupConsentSignature = (root, onChange) => {
    const canvas = root.querySelector('[data-signature-canvas]');
    const clear = root.querySelector('[data-signature-clear]');
    const context = canvas.getContext('2d');
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    let strokes = [];
    let sampleFrame = null;
    let sampleApplied = false;
    let drawingPointer = null;

    canvas.style.touchAction = 'none';
    clear.disabled = true;

    function repaint() {
      if (!context) return;

      const { width, height } = canvas.getBoundingClientRect();
      if (!width || !height) return;

      const ratio = Math.min(3, window.devicePixelRatio || 1);
      const pixelWidth = Math.max(1, Math.round(width * ratio));
      const pixelHeight = Math.max(1, Math.round(height * ratio));
      if (canvas.width !== pixelWidth) canvas.width = pixelWidth;
      if (canvas.height !== pixelHeight) canvas.height = pixelHeight;

      context.setTransform(pixelWidth / width, 0, 0, pixelHeight / height, 0, 0);
      context.clearRect(0, 0, width, height);
      context.lineWidth = 3;
      context.lineJoin = 'round';
      context.lineCap = 'round';
      context.strokeStyle = getComputedStyle(canvas).color;
      context.fillStyle = context.strokeStyle;

      for (const stroke of strokes) {
        const first = stroke[0];
        context.beginPath();
        if (stroke.length === 1) {
          context.arc(first.x * width, first.y * height, 1.5, 0, 2 * Math.PI);
          context.fill();
        } else {
          context.moveTo(first.x * width, first.y * height);
          for (const point of stroke.slice(1)) context.lineTo(point.x * width, point.y * height);
          context.stroke();
        }
      }
    }

    function stopPointer() {
      const pointerId = drawingPointer;
      drawingPointer = null;
      if (pointerId !== null && canvas.hasPointerCapture(pointerId)) canvas.releasePointerCapture(pointerId);
    }

    function reset() {
      if (sampleFrame !== null) cancelAnimationFrame(sampleFrame);
      sampleFrame = null;
      sampleApplied = false;
      stopPointer();
      strokes = [];
      clear.disabled = true;
      repaint();
      onChange(null);
    }

    function publish(name) {
      onChange({ name, strokes: strokes.map(stroke => stroke.map(point => ({ ...point }))) });
    }

    function readPoint(event, bounds) {
      return {
        x: Math.max(0, Math.min(1, (event.clientX - bounds.left) / bounds.width)),
        y: Math.max(0, Math.min(1, (event.clientY - bounds.top) / bounds.height)),
      };
    }

    function extendStroke(event) {
      const bounds = canvas.getBoundingClientRect();
      const stroke = strokes.at(-1);
      const point = readPoint(event, bounds);
      const previous = stroke.at(-1);
      if (Math.hypot((point.x - previous.x) * bounds.width, (point.y - previous.y) * bounds.height) >= 1) {
        stroke.push(point);
        repaint();
      }
    }

    function finishStroke(event, cancelled) {
      if (drawingPointer !== event.pointerId) return;

      if (cancelled) strokes.pop();
      else extendStroke(event);
      stopPointer();
      repaint();

      clear.disabled = strokes.length === 0;
      if (strokes.some(stroke => stroke.length > 1)) {
        publish('');
      }
    }

    canvas.addEventListener('pointerdown', event => {
      if (!context || drawingPointer !== null || event.button !== 0) return;

      if (sampleFrame !== null || sampleApplied) reset();
      else onChange(null);
      drawingPointer = event.pointerId;
      canvas.setPointerCapture(drawingPointer);
      strokes.push([readPoint(event, canvas.getBoundingClientRect())]);
      clear.disabled = false;
      repaint();
    });

    canvas.addEventListener('pointermove', event => {
      if (drawingPointer === event.pointerId) extendStroke(event);
    });
    canvas.addEventListener('pointerup', event => finishStroke(event, false));
    canvas.addEventListener('pointercancel', event => finishStroke(event, true));
    canvas.addEventListener('lostpointercapture', event => finishStroke(event, true));

    function playSample() {
      reset();
      clear.disabled = false;

      function finishSample() {
        sampleFrame = null;
        sampleApplied = true;
        strokes = sampleStrokes;
        repaint();
        publish(sampleName);
      }

      if (reducedMotion.matches || !context) {
        finishSample();
        return;
      }

      const beganAt = performance.now();
      const duration = 1450;

      function animate(now) {
        const progress = Math.min(1, (now - beganAt) / duration);
        if (progress >= 1 || reducedMotion.matches) {
          finishSample();
          return;
        }

        let remaining = Math.max(1, Math.floor(progress * samplePointCount));
        strokes = [];
        for (const stroke of sampleStrokes) {
          if (remaining < 1) break;
          strokes.push(stroke.slice(0, remaining));
          remaining -= stroke.length;
        }
        repaint();
        sampleFrame = requestAnimationFrame(animate);
      }

      sampleFrame = requestAnimationFrame(animate);
    }

    clear.addEventListener('click', reset);
    new ResizeObserver(repaint).observe(canvas);
    repaint();

    return { reset, playSample };
  };
})();
