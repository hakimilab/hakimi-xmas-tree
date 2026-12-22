/**
 * Lazy-loaded MediaPipe Hands controller for Mode 2.
 * - Zero network requests until the user explicitly activates camera gestures.
 * - Detects `file:` protocol and notifies the caller so a friendly guidance dialog opens.
 * - Classifies: Fist (converge), Open Palm (explode nebula), Pinch (focus Polaroid),
 *   and horizontal hand X (smooth rotation).
 */

const MEDIAPIPE_CDN = 'https://cdn.jsdelivr.net/npm/@mediapipe/hands@0.4.1675469240';

function loadScriptOnce(src) {
  return new Promise((resolve, reject) => {
    const existing = document.querySelector(`script[src="${src}"]`);
    if (existing) {
      if (existing.dataset.loaded === '1') resolve();
      else existing.addEventListener('load', () => resolve(), { once: true });
      return;
    }
    const script = document.createElement('script');
    script.src = src;
    script.async = true;
    script.crossOrigin = 'anonymous';
    script.addEventListener('load', () => {
      script.dataset.loaded = '1';
      resolve();
    }, { once: true });
    script.addEventListener('error', () => reject(new Error(`Failed to load ${src}`)), { once: true });
    document.head.appendChild(script);
  });
}

function dist2D(a, b) {
  const dx = a.x - b.x;
  const dy = a.y - b.y;
  return Math.hypot(dx, dy);
}

export class GestureController {
  constructor({ videoEl, overlayCanvas, onGesture, onStatus, onFileProtocol }) {
    this.videoEl = videoEl;
    this.overlayCanvas = overlayCanvas;
    this.overlayCtx = overlayCanvas.getContext('2d');
    this.onGesture = onGesture;
    this.onStatus = onStatus;
    this.onFileProtocol = onFileProtocol;
    this.active = false;
    this.stream = null;
    this.hands = null;
    this.rafId = null;
    this.sending = false;
    this.lastGesture = 'none';
    this.stableCount = 0;
    this.candidateGesture = 'none';
  }

  async start() {
    if (location.protocol === 'file:') {
      this.onFileProtocol?.();
      return false;
    }
    if (!navigator.mediaDevices?.getUserMedia) {
      this.onStatus?.('当前浏览器不支持摄像头，请直接使用下方按钮或鼠标拖拽体验 ✨');
      return false;
    }

    try {
      this.onStatus?.('正在唤起手势引擎（首次需加载几秒）...');
      await loadScriptOnce(`${MEDIAPIPE_CDN}/hands.js`);

      const HandsCtor = window.Hands;
      if (!HandsCtor) {
        throw new Error('MediaPipe Hands unavailable');
      }

      this.stream = await navigator.mediaDevices.getUserMedia({
        video: { width: 320, height: 240, facingMode: 'user' },
        audio: false,
      });
      this.videoEl.srcObject = this.stream;
      await this.videoEl.play();

      this.hands = new HandsCtor({
        locateFile: (file) => `${MEDIAPIPE_CDN}/${file}`,
      });
      this.hands.setOptions({
        maxNumHands: 1,
        modelComplexity: 1,
        minDetectionConfidence: 0.65,
        minTrackingConfidence: 0.55,
      });
      this.hands.onResults((results) => this._handleResults(results));

      this.active = true;
      this.onStatus?.('手势已开启：✊聚树 · 🖐️爆星云 · 👌抽拍立得 · 👋挥手旋转');
      this._loop();
      return true;
    } catch (err) {
      this.stop();
      this.onStatus?.(`未开启摄像头（${err?.name === 'NotAllowedError' ? '已拒绝权限' : '加载超时'}），可直接用下方演示按钮玩 ✨`);
      return false;
    }
  }

  stop() {
    this.active = false;
    if (this.rafId) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    if (this.stream) {
      this.stream.getTracks().forEach((t) => t.stop());
      this.stream = null;
    }
    if (this.videoEl) {
      this.videoEl.srcObject = null;
    }
    if (this.overlayCtx) {
      this.overlayCtx.clearRect(0, 0, this.overlayCanvas.width, this.overlayCanvas.height);
    }
    this.lastGesture = 'none';
  }

  _loop() {
    if (!this.active) return;
    if (this.videoEl.readyState >= 2 && !this.sending) {
      this.sending = true;
      this.hands
        .send({ image: this.videoEl })
        .catch(() => {})
        .finally(() => {
          this.sending = false;
        });
    }
    this.rafId = requestAnimationFrame(() => this._loop());
  }

  _handleResults(results) {
    const ctx = this.overlayCtx;
    const cw = this.overlayCanvas.width;
    const ch = this.overlayCanvas.height;
    ctx.clearRect(0, 0, cw, ch);

    const landmarks = results.multiHandLandmarks?.[0];
    if (!landmarks) return;

    // Draw mirrored glowing hand skeleton
    ctx.save();
    ctx.strokeStyle = 'rgba(255, 224, 150, 0.85)';
    ctx.lineWidth = 2;
    const chains = [
      [0, 1, 2, 3, 4],
      [0, 5, 6, 7, 8],
      [0, 9, 10, 11, 12],
      [0, 13, 14, 15, 16],
      [0, 17, 18, 19, 20],
      [5, 9, 13, 17],
    ];
    for (const chain of chains) {
      ctx.beginPath();
      chain.forEach((ptIdx, k) => {
        const px = (1 - landmarks[ptIdx].x) * cw;
        const py = landmarks[ptIdx].y * ch;
        if (k === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      });
      ctx.stroke();
    }
    ctx.fillStyle = '#ff9ed4';
    for (const pt of landmarks) {
      ctx.beginPath();
      ctx.arc((1 - pt.x) * cw, pt.y * ch, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // Robust finger-extension count
    const wrist = landmarks[0];
    const palmSize = Math.max(0.08, dist2D(wrist, landmarks[9]));
    const tips = [8, 12, 16, 20];
    const pips = [6, 10, 14, 18];
    let extended = 0;
    for (let i = 0; i < tips.length; i += 1) {
      if (dist2D(landmarks[tips[i]], wrist) > dist2D(landmarks[pips[i]], wrist) * 1.12) {
        extended += 1;
      }
    }
    const thumbExt = dist2D(landmarks[4], landmarks[17]) > palmSize * 1.05;
    if (thumbExt) extended += 1;

    const pinchDist = dist2D(landmarks[4], landmarks[8]) / palmSize;

    let rawGesture = 'idle';
    if (pinchDist < 0.42) rawGesture = 'pinch';
    else if (extended <= 1) rawGesture = 'fist';
    else if (extended >= 4) rawGesture = 'open';

    // Simple 4-frame debounce so gestures feel solid and intentional
    if (rawGesture === this.candidateGesture) {
      this.stableCount += 1;
    } else {
      this.candidateGesture = rawGesture;
      this.stableCount = 1;
    }

    const palmX = 1 - landmarks[9].x; // mirrored [0..1]
    this.onGesture?.({
      gesture: this.stableCount >= 4 ? rawGesture : this.lastGesture,
      palmX,
      changed: this.stableCount === 4 && rawGesture !== this.lastGesture,
    });
    if (this.stableCount >= 4) {
      this.lastGesture = rawGesture;
    }
  }
}
