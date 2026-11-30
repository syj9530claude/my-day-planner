import { useCallback, useEffect, useRef, useState } from 'react';
import { useApp } from '../lib/state';
import { BUILTIN_PAGES } from '../data/presets';
import { deleteImage, downloadImage, loadImg, printImage, saveImage, useImage } from '../lib/image';
import { uid } from '../lib/time';
import { sfx } from '../lib/sound';
import Modal from '../components/Modal';
import Aquarium, { SCENES, cutOut } from '../components/Aquarium';

const MAXD = 1280; // 종이 긴 변 픽셀 (아이패드 메모리를 생각해 적당히)
const UNDO_MAX = 12;
const PALETTE = ['#222222', '#ffffff', '#ff4d6d', '#ff8fab', '#ff9f1c', '#ffd60a', '#b5e48c', '#2dc653', '#4cc9f0', '#4361ee', '#9d4edd', '#e0aaff', '#8d5524', '#f4d6b8', '#adb5bd'];
const SIZES = [
  { v: 8, label: '가늘게' },
  { v: 18, label: '보통' },
  { v: 38, label: '굵게' },
];
const TOOLS = [
  { key: 'pen', icon: '✏️', label: '펜' },
  { key: 'fill', icon: '🪣', label: '채우기' },
  { key: 'eraser', icon: '🧽', label: '지우개' },
];

const hexRgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));

/** 선 그림(도안) + 칠한 그림을 겹쳐서 채울 영역을 찾고, 칠하는 층에만 색을 넣는다 */
function floodFill(paint, lineImg, x0, y0, hex) {
  const W = paint.width;
  const H = paint.height;
  const off = document.createElement('canvas');
  off.width = W;
  off.height = H;
  const o = off.getContext('2d', { willReadFrequently: true });
  o.fillStyle = '#fff';
  o.fillRect(0, 0, W, H);
  o.drawImage(paint, 0, 0);
  if (lineImg) {
    o.globalCompositeOperation = 'multiply';
    o.drawImage(lineImg, 0, 0, W, H);
  }
  const src = o.getImageData(0, 0, W, H).data;
  const sx = Math.max(0, Math.min(W - 1, Math.floor(x0)));
  const sy = Math.max(0, Math.min(H - 1, Math.floor(y0)));
  const i0 = (sy * W + sx) * 4;
  const tr = src[i0];
  const tg = src[i0 + 1];
  const tb = src[i0 + 2];
  const [fr, fg, fb] = hexRgb(hex);
  if (Math.abs(fr - tr) + Math.abs(fg - tg) + Math.abs(fb - tb) < 8) return false;

  const TOL = 90;
  const mask = new Uint8Array(W * H);
  const match = (p) => {
    const i = p * 4;
    return Math.abs(src[i] - tr) + Math.abs(src[i + 1] - tg) + Math.abs(src[i + 2] - tb) <= TOL;
  };
  const stack = [sy * W + sx];
  while (stack.length) {
    const p = stack.pop();
    if (mask[p] || !match(p)) continue;
    const y = Math.floor(p / W);
    let l = p - y * W;
    let r = l;
    while (l > 0 && !mask[y * W + l - 1] && match(y * W + l - 1)) l -= 1;
    while (r < W - 1 && !mask[y * W + r + 1] && match(y * W + r + 1)) r += 1;
    let upOpen = false;
    let downOpen = false;
    for (let x = l; x <= r; x += 1) {
      mask[y * W + x] = 1;
      if (y > 0) {
        const q = (y - 1) * W + x;
        const ok = !mask[q] && match(q);
        if (ok && !upOpen) stack.push(q);
        upOpen = ok;
      }
      if (y < H - 1) {
        const q = (y + 1) * W + x;
        const ok = !mask[q] && match(q);
        if (ok && !downOpen) stack.push(q);
        downOpen = ok;
      }
    }
  }

  // 선 가장자리에 하얀 틈이 남지 않게 2픽셀 넓힌다 (도안 선 아래라서 보이지 않음)
  let m = mask;
  for (let pass = 0; pass < (lineImg ? 2 : 1); pass += 1) {
    const n = new Uint8Array(m);
    for (let y = 0; y < H; y += 1) {
      for (let x = 0; x < W; x += 1) {
        const p = y * W + x;
        if (m[p]) continue;
        if ((x > 0 && m[p - 1]) || (x < W - 1 && m[p + 1]) || (y > 0 && m[p - W]) || (y < H - 1 && m[p + W])) n[p] = 1;
      }
    }
    m = n;
  }

  const ctx = paint.getContext('2d', { willReadFrequently: true });
  const img = ctx.getImageData(0, 0, W, H);
  const d = img.data;
  for (let p = 0; p < m.length; p += 1) {
    if (!m[p]) continue;
    const i = p * 4;
    d[i] = fr;
    d[i + 1] = fg;
    d[i + 2] = fb;
    d[i + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  return true;
}

function composite(paint, lineImg) {
  return compositeCanvas(paint, lineImg).toDataURL('image/jpeg', 0.92);
}

function compositeCanvas(paint, lineImg) {
  const c = document.createElement('canvas');
  c.width = paint.width;
  c.height = paint.height;
  const x = c.getContext('2d');
  x.fillStyle = '#fff';
  x.fillRect(0, 0, c.width, c.height);
  x.drawImage(paint, 0, 0);
  if (lineImg) {
    x.globalCompositeOperation = 'multiply';
    x.drawImage(lineImg, 0, 0, c.width, c.height);
  }
  return c;
}

function PickThumb({ imgRef, title, onPick }) {
  const src = useImage(imgRef);
  if (src && !src.startsWith('data:')) return null; // 주소만 있는 도안은 색칠 불가
  return (
    <button type="button" className="thumb" onClick={() => src && onPick(src)}>
      <span className="thumb-img">{src && <img src={src} alt="" />}</span>
      <span className="thumb-title">{title}</span>
    </button>
  );
}

function GalleryItem({ d, onOpen }) {
  const src = useImage(d.img);
  return (
    <button type="button" className="thumb" onClick={() => onOpen(src)}>
      <span className="thumb-img">{src && <img src={src} alt="" />}</span>
      <span className="thumb-title">{new Date(d.at).toLocaleDateString('ko-KR', { month: 'long', day: 'numeric' })}</span>
    </button>
  );
}

export default function Draw({ request }) {
  const { state, update } = useApp();
  const paintRef = useRef(null);
  const stageRef = useRef(null);
  const lineImgRef = useRef(null);
  const undoRef = useRef([]);
  const strokeRef = useRef(null);
  const penSeen = useRef(false);
  const dirty = useRef(false);

  const [paper, setPaper] = useState({ w: 1280, h: 960, key: 0 });
  const [line, setLine] = useState(null);
  const [fit, setFit] = useState({ w: 0, h: 0 });
  const [tool, setTool] = useState('pen');
  const [color, setColor] = useState('#ff4d6d');
  const [size, setSize] = useState(18);
  const [undoCount, setUndoCount] = useState(0);
  const [modal, setModal] = useState(null); // 'pick' | 'gallery' | {view}
  const [toast, setToast] = useState('');
  const [aqua, setAqua] = useState(null); // { scene, newId }

  // 종이를 화면에 맞게
  useEffect(() => {
    const el = stageRef.current;
    if (!el) return undefined;
    const measure = () => {
      const r = el.getBoundingClientRect();
      if (!r.width || !r.height) return;
      const s = Math.min(r.width / paper.w, r.height / paper.h);
      setFit({ w: Math.floor(paper.w * s), h: Math.floor(paper.h * s) });
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [paper]);

  // 새 종이가 되면 깨끗하게
  useEffect(() => {
    const c = paintRef.current;
    c.getContext('2d').clearRect(0, 0, c.width, c.height);
  }, [paper.key]);

  const showToast = (t) => {
    setToast(t);
    setTimeout(() => setToast(''), 1800);
  };

  const newPaper = useCallback(async (src = null) => {
    undoRef.current = [];
    setUndoCount(0);
    dirty.current = false;
    if (src) {
      const img = await loadImg(src);
      const s = MAXD / Math.max(img.naturalWidth, img.naturalHeight);
      lineImgRef.current = img;
      setLine(src);
      setPaper({ w: Math.round(img.naturalWidth * s), h: Math.round(img.naturalHeight * s), key: Date.now() });
      setTool('fill');
    } else {
      const r = stageRef.current?.getBoundingClientRect();
      const portrait = r && r.height > r.width;
      lineImgRef.current = null;
      setLine(null);
      setPaper({ w: portrait ? 960 : 1280, h: portrait ? 1280 : 960, key: Date.now() });
      setTool('pen');
    }
  }, []);

  useEffect(() => {
    if (request?.src) newPaper(request.src);
  }, [request, newPaper]);

  const confirmLeave = () => !dirty.current || window.confirm('지금 그림이 저장되지 않았어요. 새 종이로 바꿀까요?');

  const snapshot = () => {
    const c = paintRef.current;
    undoRef.current.push(c.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, c.width, c.height));
    if (undoRef.current.length > UNDO_MAX) undoRef.current.shift();
    setUndoCount(undoRef.current.length);
  };

  const undo = () => {
    const last = undoRef.current.pop();
    if (!last) return;
    paintRef.current.getContext('2d').putImageData(last, 0, 0);
    setUndoCount(undoRef.current.length);
    sfx.undo();
  };

  const pos = (e) => {
    const r = paintRef.current.getBoundingClientRect();
    return [((e.clientX - r.left) * paper.w) / r.width, ((e.clientY - r.top) * paper.h) / r.height];
  };

  const widthOf = (e) => size * (e.pointerType === 'pen' && e.pressure > 0 ? 0.35 + e.pressure * 1.3 : 1);

  const seg = (x1, y1, x2, y2, w) => {
    const ctx = paintRef.current.getContext('2d');
    ctx.globalCompositeOperation = tool === 'eraser' ? 'destination-out' : 'source-over';
    ctx.strokeStyle = color;
    ctx.lineWidth = tool === 'eraser' ? w * 1.6 : w;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2 + 0.01, y2);
    ctx.stroke();
  };

  const onDown = (e) => {
    if (e.pointerType === 'pen') penSeen.current = true;
    if (e.pointerType === 'touch' && penSeen.current) return; // 펜슬 쓸 때 손바닥은 무시
    if (strokeRef.current) return;
    e.preventDefault();
    const [x, y] = pos(e);
    if (tool === 'fill') {
      snapshot();
      if (floodFill(paintRef.current, lineImgRef.current, x, y, color)) {
        dirty.current = true;
        sfx.pop();
      } else {
        undoRef.current.pop();
        setUndoCount(undoRef.current.length);
      }
      return;
    }
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      /* 캡처가 안 돼도 그리기는 계속 */
    }
    snapshot();
    strokeRef.current = { id: e.pointerId, x, y };
    seg(x, y, x, y, widthOf(e));
    dirty.current = true;
  };

  const onMove = (e) => {
    const s = strokeRef.current;
    if (!s || e.pointerId !== s.id) return;
    const evs = e.nativeEvent.getCoalescedEvents?.() || [e.nativeEvent];
    for (const ev of evs.length ? evs : [e.nativeEvent]) {
      const [x, y] = pos(ev);
      seg(s.x, s.y, x, y, widthOf(ev));
      s.x = x;
      s.y = y;
    }
  };

  const onUp = (e) => {
    if (strokeRef.current?.id === e.pointerId) strokeRef.current = null;
  };

  const saveDrawing = async () => {
    const data = composite(paintRef.current, lineImgRef.current);
    const id = await saveImage(data);
    update((s) => void s.drawings.unshift({ id: uid(), img: id, at: Date.now() }));
    dirty.current = false;
    sfx.ding();
    showToast('🖼️ 내 그림 모음에 저장했어요!');
  };

  const printNow = () => printImage(composite(paintRef.current, lineImgRef.current), '내 그림');

  // 그린 그림을 바다·우주로 보내기
  const sendTo = async (scene) => {
    const data = cutOut(compositeCanvas(paintRef.current, lineImgRef.current));
    if (!data) {
      setModal(null);
      showToast('✏️ 먼저 그림을 그려 주세요!');
      return;
    }
    const img = await saveImage(data);
    const id = uid();
    update((s) => {
      s.creatures.push({ id, img, scene, at: Date.now() });
      // 너무 많아지면 오래된 것부터 정리 (최근 40개만)
      const extra = s.creatures.length - 40;
      if (extra > 0) s.creatures.splice(0, extra).forEach((c) => deleteImage(c.img));
    });
    setModal(null);
    setAqua({ scene, newId: id });
  };

  return (
    <div className="draw">
      <div className="draw-bar">
        <div className="tool-group">
          {TOOLS.map((t) => (
            <button key={t.key} type="button" className={`tool ${tool === t.key ? 'on' : ''}`} onClick={() => setTool(t.key)}>
              <span>{t.icon}</span>
              {t.label}
            </button>
          ))}
        </div>
        <div className="tool-group sizes">
          {SIZES.map((s) => (
            <button key={s.v} type="button" className={`size ${size === s.v ? 'on' : ''}`} onClick={() => setSize(s.v)} aria-label={s.label}>
              <i style={{ width: Math.min(34, s.v), height: Math.min(34, s.v), background: tool === 'eraser' ? '#ccc' : color }} />
            </button>
          ))}
        </div>
        <div className="palette">
          {PALETTE.map((c) => (
            <button
              key={c}
              type="button"
              className={`paint ${color === c ? 'on' : ''}`}
              style={{ background: c }}
              aria-label={c}
              onClick={() => {
                setColor(c);
                if (tool === 'eraser') setTool('pen');
              }}
            />
          ))}
          <label className="paint custom" aria-label="다른 색">
            🌈
            <input type="color" value={color} onChange={(e) => setColor(e.target.value)} />
          </label>
        </div>
        <div className="tool-group">
          <button type="button" className="tool" onClick={undo} disabled={!undoCount}>
            <span>↩️</span>되돌리기
          </button>
          <button type="button" className="tool" onClick={() => confirmLeave() && newPaper(null)}>
            <span>📄</span>새 종이
          </button>
          <button type="button" className="tool" onClick={() => setModal('pick')}>
            <span>🖍️</span>도안
          </button>
          <button type="button" className="tool" onClick={saveDrawing}>
            <span>💾</span>저장
          </button>
          <button type="button" className="tool" onClick={printNow}>
            <span>🖨️</span>인쇄
          </button>
          <button type="button" className="tool" onClick={() => setModal('gallery')}>
            <span>🖼️</span>내 그림
          </button>
        </div>
        <div className="tool-group send-group">
          <button type="button" className="tool send" onClick={() => setModal('send')}>
            <span>✨</span>보내기
          </button>
          <button type="button" className="tool" onClick={() => setAqua({ scene: 'sea', newId: null })}>
            <span>🐠</span>구경
          </button>
        </div>
      </div>

      <div className="stage" ref={stageRef}>
        <div className="paper" style={{ width: fit.w, height: fit.h }}>
          <canvas
            ref={paintRef}
            width={paper.w}
            height={paper.h}
            className={`paint-layer tool-${tool}`}
            onPointerDown={onDown}
            onPointerMove={onMove}
            onPointerUp={onUp}
            onPointerCancel={onUp}
            onPointerLeave={onUp}
          />
          {line && <img className="line-layer" src={line} alt="" draggable="false" />}
        </div>
        {toast && <div className="toast">{toast}</div>}
      </div>

      {modal === 'pick' && (
        <Modal title="🖍️ 색칠할 도안 고르기" onClose={() => setModal(null)} wide>
          <h3 className="section-title">기본 도안</h3>
          <div className="thumb-grid small">
            {BUILTIN_PAGES.map((b) => (
              <PickThumb
                key={b.id}
                imgRef={b.src}
                title={b.title}
                onPick={(src) => {
                  if (!confirmLeave()) return;
                  setModal(null);
                  newPaper(src);
                }}
              />
            ))}
          </div>
          {state.scraps.length > 0 && (
            <>
              <h3 className="section-title">내 도안함</h3>
              <div className="thumb-grid small">
                {state.scraps.map((s) => (
                  <PickThumb
                    key={s.id}
                    imgRef={s.img}
                    title={s.title}
                    onPick={(src) => {
                      if (!confirmLeave()) return;
                      setModal(null);
                      newPaper(src);
                    }}
                  />
                ))}
              </div>
            </>
          )}
        </Modal>
      )}

      {modal === 'send' && (
        <Modal title="✨ 내 그림을 어디로 보낼까요?" onClose={() => setModal(null)}>
          <div className="send-choices">
            {SCENES.map((s) => (
              <button key={s.key} type="button" className={`send-choice ${s.key}`} onClick={() => sendTo(s.key)}>
                <span>{s.icon}</span>
                {s.label}
              </button>
            ))}
          </div>
          <p className="muted center">하얀 바탕은 빼고 그림만 쏙! 날아가요.</p>
        </Modal>
      )}

      {aqua && <Aquarium initialScene={aqua.scene} newId={aqua.newId} onClose={() => setAqua(null)} />}

      {modal === 'gallery' && (
        <Modal title="🖼️ 내 그림 모음" onClose={() => setModal(null)} wide>
          {state.drawings.length ? (
            <div className="thumb-grid small">
              {state.drawings.map((d) => (
                <GalleryItem key={d.id} d={d} onOpen={(src) => setModal({ view: d, src })} />
              ))}
            </div>
          ) : (
            <div className="empty">
              <div className="big-emoji">🎨</div>
              <p>그림을 그리고 ‘저장’을 누르면 여기에 모여요.</p>
            </div>
          )}
        </Modal>
      )}

      {modal?.view && (
        <Modal title="🖼️ 내 그림" onClose={() => setModal('gallery')} wide className="viewer">
          <div className="viewer-img">
            <img src={modal.src} alt="" />
          </div>
          <div className="viewer-actions">
            <button type="button" className="btn big" onClick={() => printImage(modal.src, '내 그림')}>
              🖨️ 인쇄하기
            </button>
            <button type="button" className="btn ghost" onClick={() => downloadImage(modal.src, '내그림')}>
              💾 사진으로 저장
            </button>
            <button
              type="button"
              className="btn ghost danger"
              onClick={() => {
                if (!window.confirm('이 그림을 지울까요?')) return;
                deleteImage(modal.view.img);
                update((s) => void (s.drawings = s.drawings.filter((x) => x.id !== modal.view.id)));
                setModal('gallery');
              }}
            >
              🗑️ 지우기
            </button>
          </div>
        </Modal>
      )}
    </div>
  );
}
