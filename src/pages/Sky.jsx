import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useApp } from '../lib/state';
import { ASTERISMS, CONSTELLATIONS, byName } from '../data/stars';
import { SIGNS, getSign } from '../data/zodiac';
import { DEG, altAzVec, altOf, azOf, basisFromDevice, basisFromView, blendBasis, lst, project, screenDir, sunRaDec, toVec } from '../lib/sky';
import { speak } from '../lib/sound';
import { callName, kidTime } from '../lib/time';

const SEOUL = { lat: 37.57, lon: 126.98, label: '서울' };
const DIRS = ['북', '북동', '동', '남동', '남', '남서', '서', '북서'];
const RED_STARS = ['베텔게우스', '안타레스', '알데바란', '아르크투루스'];

const dirName = (azRad) => DIRS[Math.round((((azRad / DEG) % 360) + 360) % 360 / 45) % 8];
function heightText(altDeg) {
  if (altDeg > 50) return '머리 위 높은 곳';
  if (altDeg > 20) return '하늘 중간쯤';
  if (altDeg > 0) return '땅 가까이 낮은 곳';
  return '지금은 땅 아래 (안 보여요)';
}

function loadLoc() {
  try {
    return JSON.parse(localStorage.getItem('sky-loc')) || SEOUL;
  } catch {
    return SEOUL;
  }
}

/** 별자리 가운데 방향 */
function centerVec(c, lat, L) {
  const sum = [0, 0, 0];
  c.stars.forEach((st) => {
    const v = toVec(st.raH, st.dec, lat, L);
    sum[0] += v[0];
    sum[1] += v[1];
    sum[2] += v[2];
  });
  const l = Math.hypot(...sum) || 1;
  return [sum[0] / l, sum[1] / l, sum[2] / l];
}

export default function Sky({ focus }) {
  const { state } = useApp();
  const mySign = getSign(state.profile.birthday);
  const myName = callName(state.profile.nickname || state.profile.name);
  const zodiacNames = useMemo(() => new Set(SIGNS.map((x) => x.name)), []);

  const canvasRef = useRef(null);
  const wrapRef = useRef(null);
  const [mode, setMode] = useState('drag'); // drag | sensor
  const [sensorMsg, setSensorMsg] = useState('');
  const [offsetH, setOffsetH] = useState(0);
  const [fov, setFov] = useState(90);
  const [loc, setLoc] = useState(loadLoc);
  const [selected, setSelected] = useState(null);
  const [toast, setToast] = useState('');

  const view = useRef({ az: 180 * DEG, alt: 22 * DEG });
  const target = useRef(null); // 센서가 준 시점
  const basis = useRef(null);
  const hits = useRef([]);
  const drag = useRef(null);
  const live = useRef({});
  live.current = { mode, offsetH, fov, loc, selected, mySign };

  const showToast = (t) => {
    setToast(t);
    setTimeout(() => setToast(''), 3500);
  };

  // ───── 그리기 ─────
  useEffect(() => {
    let raf = 0;
    const draw = (t) => {
      const cv = canvasRef.current;
      const wrap = wrapRef.current;
      if (!cv || !wrap || !wrap.clientWidth) {
        raf = requestAnimationFrame(draw);
        return;
      }
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const W = wrap.clientWidth;
      const H = wrap.clientHeight;
      if (cv.width !== Math.round(W * dpr) || cv.height !== Math.round(H * dpr)) {
        cv.width = Math.round(W * dpr);
        cv.height = Math.round(H * dpr);
      }
      const ctx = cv.getContext('2d');
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const { mode: m, offsetH: oh, fov: fv, loc: lc, selected: sel, mySign: ms } = live.current;

      const date = new Date(Date.now() + oh * 3600000);
      const L = lst(date, lc.lon);
      const sun = sunRaDec(date);
      const sunV = toVec(sun.raH, sun.dec, lc.lat, L);
      const sunAlt = altOf(sunV) / DEG;

      if (m === 'sensor' && target.current) basis.current = blendBasis(basis.current, target.current, 0.2);
      else basis.current = basisFromView(view.current.az, view.current.alt);
      const B = basis.current;
      const scale = W / 2 / (2 * Math.tan((fv * DEG) / 4));
      const cx = W / 2;
      const cy = H / 2;
      const P = (v) => {
        const p = project(v, B, scale);
        return p && [cx + p[0], cy + p[1], p[2]];
      };
      const onScreen = (p) => p && p[0] > -40 && p[0] < W + 40 && p[1] > -40 && p[1] < H + 40;

      // 하늘 색: 낮 / 해질녘 / 밤
      const g = ctx.createLinearGradient(0, 0, 0, H);
      if (sunAlt > 0) {
        g.addColorStop(0, '#4f9bff');
        g.addColorStop(1, '#bfe3ff');
      } else if (sunAlt > -12) {
        g.addColorStop(0, '#1b2a6b');
        g.addColorStop(1, '#f0a36b');
      } else {
        g.addColorStop(0, '#040a24');
        g.addColorStop(1, '#17204f');
      }
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, W, H);
      const starAlpha = sunAlt > 0 ? 0.55 : sunAlt > -12 ? 0.8 : 1;

      // 큰 삼각형 (점선)
      ctx.setLineDash([6, 8]);
      ctx.lineWidth = 1.5;
      ASTERISMS.forEach((a) => {
        const pts = a.pts.map(([id, i]) => {
          const st = CONSTELLATIONS.find((c) => c.id === id).stars[i];
          return P(toVec(st.raH, st.dec, lc.lat, L));
        });
        if (pts.some((p) => !p)) return;
        ctx.strokeStyle = 'rgba(255, 230, 150, 0.35)';
        ctx.beginPath();
        pts.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])));
        ctx.closePath();
        ctx.stroke();
        if (fv <= 110) {
          const mx = (pts[0][0] + pts[1][0] + pts[2][0]) / 3;
          const my = (pts[0][1] + pts[1][1] + pts[2][1]) / 3;
          ctx.fillStyle = 'rgba(255, 230, 150, 0.55)';
          ctx.font = '14px Jua, sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText(a.name, mx, my);
        }
      });
      ctx.setLineDash([]);

      // 별자리
      const newHits = [];
      CONSTELLATIONS.forEach((c) => {
        const vs = c.stars.map((st) => toVec(st.raH, st.dec, lc.lat, L));
        const ps = vs.map(P);
        const avgAlt = vs.reduce((a, v) => a + altOf(v), 0) / vs.length / DEG;
        const below = avgAlt < -2;
        const isSel = sel === c.id;
        const isMine = ms && c.name === ms.name;
        const isZodiac = zodiacNames.has(c.name);
        const base = isSel ? '255, 209, 102' : isMine ? '255, 158, 207' : isZodiac ? '159, 197, 255' : '127, 168, 232';
        const a = (below ? 0.28 : 0.75) * (isSel ? 1.3 : 1);

        ctx.lineWidth = isSel || isMine ? 3 : 1.6;
        ctx.strokeStyle = `rgba(${base}, ${Math.min(1, a)})`;
        c.lines.forEach(([i, j]) => {
          const p1 = ps[i];
          const p2 = ps[j];
          if (!p1 || !p2) return;
          ctx.beginPath();
          ctx.moveTo(p1[0], p1[1]);
          ctx.lineTo(p2[0], p2[1]);
          ctx.stroke();
        });

        ps.forEach((p, i) => {
          if (!onScreen(p)) return;
          const st = c.stars[i];
          const r = Math.max(1.3, Math.min(7.5, (5 - st.mag) * 1.35)) * (fv < 70 ? 1.3 : 1);
          const tw = 0.78 + 0.22 * Math.sin(t / 380 + i * 1.7 + c.id.length);
          const color = RED_STARS.includes(st.name) ? '255, 190, 140' : '235, 242, 255';
          ctx.fillStyle = `rgba(${color}, ${(below ? 0.35 : 1) * tw * starAlpha})`;
          ctx.beginPath();
          ctx.arc(p[0], p[1], r, 0, Math.PI * 2);
          ctx.fill();
          if (st.mag < 1.2 && !below) {
            ctx.fillStyle = `rgba(${color}, 0.18)`;
            ctx.beginPath();
            ctx.arc(p[0], p[1], r * 2.6, 0, Math.PI * 2);
            ctx.fill();
          }
          if (st.name && (st.mag < 1.3 || fv < 70) && !below) {
            ctx.fillStyle = 'rgba(255, 255, 255, 0.75)';
            ctx.font = '12px "Gowun Dodum", sans-serif';
            ctx.textAlign = 'left';
            ctx.fillText(st.name, p[0] + r + 4, p[1] + 4);
          }
        });

        const vis = ps.filter(Boolean);
        if (vis.length) {
          const lx = vis.reduce((s2, p) => s2 + p[0], 0) / vis.length;
          const ly = vis.reduce((s2, p) => s2 + p[1], 0) / vis.length;
          if (lx > -60 && lx < W + 60 && ly > -60 && ly < H + 60) {
            const sign = SIGNS.find((x) => x.name === c.name);
            const label = `${sign ? `${sign.symbol} ` : ''}${c.name}${isMine ? ' ⭐' : ''}`;
            ctx.font = `${isSel || isMine ? 20 : 16}px Jua, sans-serif`;
            ctx.textAlign = 'center';
            ctx.fillStyle = `rgba(${base}, ${below ? 0.45 : 0.95})`;
            ctx.fillText(label, lx, ly + 28);
            if (c.nick) {
              // 북두칠성·북극성처럼 더 친숙한 이름도 같이
              ctx.font = '14px Jua, sans-serif';
              ctx.fillStyle = `rgba(255, 236, 170, ${below ? 0.45 : 0.9})`;
              ctx.fillText(`(${c.nick})`, lx, ly + 46);
            }
            newHits.push({ id: c.id, x: lx, y: ly + 22, pts: vis });
          }
        }
      });
      hits.current = newHits;

      // 해
      const sp = P(sunV);
      if (onScreen(sp) && sunAlt > -8) {
        ctx.font = '40px serif';
        ctx.textAlign = 'center';
        ctx.fillText('☀️', sp[0], sp[1] + 14);
      }

      // 땅과 지평선
      const viewAz = azOf(B.f);
      const horizon = [];
      for (let i = 0; i <= 90; i += 1) {
        const p = P(altAzVec(0, viewAz + Math.PI + i * 4 * DEG));
        if (p && p[2] > -0.25) horizon.push(p);
      }
      const lookAlt = altOf(B.f) / DEG;
      if (horizon.length > 1) {
        if (lookAlt < 60) {
          const [dx, dy] = screenDir([0, 0, -1], B);
          const far = 4000;
          ctx.fillStyle = sunAlt > 0 ? 'rgba(46, 94, 64, 0.92)' : 'rgba(10, 28, 22, 0.9)';
          ctx.beginPath();
          horizon.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])));
          const lastP = horizon[horizon.length - 1];
          const firstP = horizon[0];
          ctx.lineTo(lastP[0] + dx * far, lastP[1] + dy * far);
          ctx.lineTo(firstP[0] + dx * far, firstP[1] + dy * far);
          ctx.closePath();
          ctx.fill();
        }
        ctx.strokeStyle = 'rgba(140, 220, 170, 0.8)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        horizon.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])));
        ctx.stroke();
      }
      DIRS.forEach((d, i) => {
        const p = P(altAzVec(1.5 * DEG, i * 45 * DEG));
        if (!onScreen(p)) return;
        const main = i % 2 === 0;
        ctx.font = `${main ? 24 : 16}px Jua, sans-serif`;
        ctx.textAlign = 'center';
        ctx.fillStyle = main ? '#ffe27a' : 'rgba(255, 226, 122, 0.7)';
        ctx.fillText(d, p[0], p[1]);
      });

      // 고른 별자리가 화면 밖이면 화살표로 안내
      if (sel) {
        const c = CONSTELLATIONS.find((x) => x.id === sel);
        const cv2 = centerVec(c, lc.lat, L);
        const cp = P(cv2);
        if (!cp || cp[0] < 0 || cp[0] > W || cp[1] < 0 || cp[1] > H) {
          const [dx, dy] = screenDir(cv2, B);
          const R = Math.min(W, H) / 2 - 60;
          const ax = cx + dx * R;
          const ay = cy + dy * R;
          ctx.save();
          ctx.translate(ax, ay);
          ctx.rotate(Math.atan2(dy, dx));
          ctx.fillStyle = '#ffd166';
          ctx.beginPath();
          ctx.moveTo(26, 0);
          ctx.lineTo(-10, -18);
          ctx.lineTo(-10, 18);
          ctx.closePath();
          ctx.fill();
          ctx.restore();
          ctx.font = '16px Jua, sans-serif';
          ctx.textAlign = 'center';
          ctx.fillStyle = '#ffd166';
          ctx.fillText(`${c.name} 이쪽!`, ax - dx * 46, ay - dy * 46 + 6);
        }
      }

      if (m === 'sensor') {
        ctx.strokeStyle = 'rgba(255,255,255,0.5)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(cx, cy, 16, 0, Math.PI * 2);
        ctx.stroke();
      }

      raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, [zodiacNames]);

  // ───── 센서 ─────
  useEffect(() => {
    if (mode !== 'sensor') return undefined;
    const onOri = (e) => {
      if (e.beta == null) return;
      let alpha = null;
      if (typeof e.webkitCompassHeading === 'number') alpha = 360 - e.webkitCompassHeading;
      else if (e.absolute && e.alpha != null) alpha = e.alpha;
      else if (e.alpha != null) alpha = e.alpha;
      if (alpha == null) return;
      const angle = window.screen?.orientation?.angle ?? window.orientation ?? 0;
      target.current = basisFromDevice(alpha, e.beta, e.gamma || 0, angle);
    };
    const evt = 'ondeviceorientationabsolute' in window ? 'deviceorientationabsolute' : 'deviceorientation';
    window.addEventListener(evt, onOri);
    const t = setTimeout(() => {
      if (!target.current) {
        setSensorMsg('방향 센서를 찾지 못했어요. 손가락으로 끌어서 볼 수 있어요.');
        setMode('drag');
      }
    }, 2500);
    return () => {
      window.removeEventListener(evt, onOri);
      clearTimeout(t);
    };
  }, [mode]);

  const startSensor = async () => {
    setSensorMsg('');
    if (!window.isSecureContext) {
      setSensorMsg('아이패드를 움직여 보려면 https 주소(배포한 주소)로 열어야 해요. 지금은 손가락으로 끌어서 봐요.');
      return;
    }
    try {
      const DOE = window.DeviceOrientationEvent;
      if (DOE && typeof DOE.requestPermission === 'function') {
        const res = await DOE.requestPermission();
        if (res !== 'granted') {
          setSensorMsg('방향 센서 사용을 허락해 주세요. (설정 → Safari → 동작 및 방향 접근)');
          return;
        }
      }
      target.current = null;
      setMode('sensor');
      showToast('📱 아이패드를 하늘로 들고 천천히 돌려 보세요!');
    } catch {
      setSensorMsg('방향 센서를 켤 수 없어요. 손가락으로 끌어서 볼 수 있어요.');
    }
  };

  const stopSensor = () => {
    if (basis.current) {
      view.current = { az: azOf(basis.current.f), alt: Math.max(-20 * DEG, altOf(basis.current.f)) };
    }
    setMode('drag');
  };

  // ───── 손가락으로 돌리기 / 누르기 ─────
  const onDown = (e) => {
    drag.current = { x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, id: e.pointerId };
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      /* 무시 */
    }
  };
  const onMove = (e) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId || mode !== 'drag') return;
    const W = wrapRef.current.clientWidth;
    const radPerPx = (fov * DEG) / W;
    view.current.az -= (e.clientX - d.x) * radPerPx;
    view.current.alt = Math.max(-20 * DEG, Math.min(89 * DEG, view.current.alt + (e.clientY - d.y) * radPerPx));
    d.x = e.clientX;
    d.y = e.clientY;
  };
  const onUp = (e) => {
    const d = drag.current;
    drag.current = null;
    if (!d || Math.hypot(e.clientX - d.sx, e.clientY - d.sy) > 10) return;
    const rect = wrapRef.current.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    let best = null;
    let bestD = 70;
    hits.current.forEach((h) => {
      const dl = Math.hypot(h.x - x, h.y - y);
      const ds = Math.min(...h.pts.map((p) => Math.hypot(p[0] - x, p[1] - y)));
      const dd = Math.min(dl, ds);
      if (dd < bestD) {
        bestD = dd;
        best = h.id;
      }
    });
    setSelected(best);
  };

  // ───── 별자리 찾아가기 ─────
  const goTo = useCallback(
    (id, announce = true) => {
      const c = CONSTELLATIONS.find((x) => x.id === id);
      if (!c) return;
      setSelected(id);
      let oh = live.current.offsetH;
      const at = (h) => {
        const date = new Date(Date.now() + h * 3600000);
        const L = lst(date, loc.lon);
        const v = centerVec(c, loc.lat, L);
        const sunAlt = altOf(toVec(sunRaDec(date).raH, sunRaDec(date).dec, loc.lat, L)) / DEG;
        return { v, alt: altOf(v) / DEG, sunAlt };
      };
      let now = at(oh);
      if (now.alt < 5 || now.sunAlt > -6) {
        const why = now.alt < 5 ? '지금은 땅 아래에 있어서' : '지금은 낮이라 해 때문에 안 보여서';
        // 보이는 시간을 찾는다: 앞으로 24시간 중 밤이면서 가장 높이 뜨는 때
        let bestH = null;
        let bestAlt = -90;
        for (let h = 0; h <= 24; h += 0.5) {
          const r = at(h);
          const score = r.alt - (r.sunAlt > -6 ? 40 : 0);
          if (score > bestAlt) {
            bestAlt = score;
            bestH = h;
          }
        }
        const best = bestH !== null ? at(bestH) : null;
        if (best && best.alt > 5 && best.sunAlt <= -6) {
          oh = bestH;
          setOffsetH(bestH);
          now = best;
          const d = new Date(Date.now() + bestH * 3600000);
          if (announce) showToast(`🕐 ${c.name}는 ${why}, 잘 보이는 시간(${kidTime(`${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`)})으로 돌렸어요!`);
        } else if (announce && now.alt < 5) {
          showToast(`${c.name}는 요즘 해와 같이 떠 있어서 밤에 보기 어려워요. ${c.season}에 잘 보여요!`);
        }
      }
      if (mode === 'drag') view.current = { az: azOf(now.v), alt: Math.max(-10 * DEG, Math.min(85 * DEG, altOf(now.v))) };
    },
    [loc, mode],
  );

  useEffect(() => {
    if (!focus?.name) return;
    const c = byName(focus.name);
    if (c) goTo(c.id);
  }, [focus, goTo]);

  const useMyLocation = () => {
    if (!navigator.geolocation || !window.isSecureContext) {
      showToast('위치는 https 주소에서만 쓸 수 있어요. 지금은 서울 하늘로 보여 줘요.');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (p) => {
        const l = { lat: +p.coords.latitude.toFixed(2), lon: +p.coords.longitude.toFixed(2), label: '내 위치' };
        setLoc(l);
        try {
          localStorage.setItem('sky-loc', JSON.stringify(l));
        } catch {
          /* 무시 */
        }
        showToast('📍 지금 있는 곳의 하늘로 바꿨어요!');
      },
      () => showToast('위치를 가져오지 못했어요. 서울 하늘로 보여 줘요.'),
      { timeout: 8000 },
    );
  };

  // 선택한 별자리 정보
  const selC = CONSTELLATIONS.find((c) => c.id === selected);
  const selInfo = useMemo(() => {
    if (!selC) return null;
    const date = new Date(Date.now() + offsetH * 3600000);
    const L = lst(date, loc.lon);
    const v = centerVec(selC, loc.lat, L);
    const sun = sunRaDec(date);
    return { alt: altOf(v) / DEG, az: azOf(v), day: altOf(toVec(sun.raH, sun.dec, loc.lat, L)) / DEG > -6 };
  }, [selC, offsetH, loc]);
  const selSign = selC && SIGNS.find((x) => x.name === selC.name);
  const shownTime = new Date(Date.now() + offsetH * 3600000);
  const timeLabel = `${offsetH ? `${shownTime.getMonth() + 1}/${shownTime.getDate()} ` : ''}${kidTime(`${String(shownTime.getHours()).padStart(2, '0')}:${String(shownTime.getMinutes()).padStart(2, '0')}`)}`;

  return (
    <div className="sky">
      <div className="sky-stage" ref={wrapRef}>
        <canvas ref={canvasRef} className={`sky-canvas ${mode}`} onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={() => (drag.current = null)} />

        <div className="sky-top">
          <div className="sky-title">
            <b>🌌 {offsetH ? '그때의' : '지금'} 하늘</b>
            <small>
              {loc.label} · {timeLabel}
            </small>
          </div>
          <span className="spacer" />
          {mode === 'drag' ? (
            <button type="button" className="sky-btn on" onClick={startSensor}>
              📱 아이패드로 보기
            </button>
          ) : (
            <button type="button" className="sky-btn on" onClick={stopSensor}>
              👆 손가락으로 보기
            </button>
          )}
          <button type="button" className="sky-btn" onClick={useMyLocation}>
            📍
          </button>
          <button type="button" className="sky-btn" onClick={() => setFov((f) => Math.max(45, f - 15))} aria-label="크게">
            ＋
          </button>
          <button type="button" className="sky-btn" onClick={() => setFov((f) => Math.min(140, f + 15))} aria-label="작게">
            －
          </button>
        </div>

        <div className="dir-pad" role="group" aria-label="방향 보기">
          {[
            ['북', 0, 25],
            ['동', 90, 25],
            ['남', 180, 25],
            ['서', 270, 25],
            ['⬆️ 위', 180, 88],
          ].map(([label, az, alt]) => (
            <button
              key={label}
              type="button"
              className="sky-btn small"
              onClick={() => {
                if (mode === 'sensor') setMode('drag');
                view.current = { az: az * DEG, alt: alt * DEG };
              }}
            >
              {label}
            </button>
          ))}
        </div>

        {sensorMsg && (
          <div className="sky-msg" onClick={() => setSensorMsg('')} role="presentation">
            {sensorMsg}
          </div>
        )}
        {toast && <div className="sky-toast">{toast}</div>}

        {selC && selInfo && (
          <div className="sky-card">
            <button type="button" className="icon-btn tiny close" onClick={() => setSelected(null)} aria-label="닫기">
              ✕
            </button>
            <div className="sky-card-head">
              <span className="sky-card-icon">{selSign ? selSign.icon : '✨'}</span>
              <div>
                <h3>
                  {selC.name} {selC.nick && <small>({selC.nick})</small>}
                </h3>
                {mySign?.name === selC.name && <div className="mine">⭐ {myName} 별자리예요!</div>}
              </div>
              <button type="button" className="icon-btn tiny" aria-label="읽어 주기" onClick={() => speak(`${selC.name}. ${selC.about}`)}>
                🔊
              </button>
            </div>
            <p>{selC.about}</p>
            <div className="sky-facts">
              <span>
                🧭 {dirName(selInfo.az)}쪽 · {heightText(selInfo.alt)}
              </span>
              {selInfo.day && selInfo.alt > 0 && <span>☀️ 지금은 해가 밝아서 눈으로는 안 보여요</span>}
              <span>🗓️ {selC.season}에 잘 보여요</span>
              {selSign && (
                <span>
                  🎂 {selSign.from[0]}/{selSign.from[1]} ~ {selSign.to[0]}/{selSign.to[1]} 생일
                </span>
              )}
            </div>
          </div>
        )}
      </div>

      <div className="sky-bottom">
        <div className="time-row">
          <span>🕐</span>
          <input type="range" min="-12" max="24" step="0.25" value={offsetH} onChange={(e) => setOffsetH(Number(e.target.value))} aria-label="시간 돌리기" />
          <button type="button" className="btn small ghost" onClick={() => setOffsetH(0)} disabled={!offsetH}>
            지금
          </button>
        </div>
        <div className="const-chips">
          {mySign && byName(mySign.name) && (
            <button type="button" className="chip big mine" onClick={() => goTo(byName(mySign.name).id)}>
              ⭐ 내 별자리 찾기
            </button>
          )}
          {[...CONSTELLATIONS.filter((c) => c.famous), ...CONSTELLATIONS.filter((c) => !c.famous)].map((c) => (
            <button key={c.id} type="button" className={`chip ${selected === c.id ? 'on' : ''}`} onClick={() => goTo(c.id)}>
              {c.famous ? `${c.icon} ${c.famous} (${c.name})` : `${SIGNS.find((x) => x.name === c.name)?.symbol || '✨'} ${c.name}`}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
