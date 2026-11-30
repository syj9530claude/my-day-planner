// 하늘 계산: 별의 위치(적경·적위)를 지금 이 장소에서의 높이·방위로 바꾸고, 화면에 투영한다.
const D2R = Math.PI / 180;

export const julian = (date) => date.getTime() / 86400000 + 2440587.5;

/** 지방항성시 (도) */
export function lst(date, lonDeg) {
  const d = julian(date) - 2451545.0;
  const g = 280.46061837 + 360.98564736629 * d + lonDeg;
  return ((g % 360) + 360) % 360;
}

/** 적경(시)·적위(°) → 동·북·위 방향 단위벡터 */
export function toVec(raH, decDeg, latDeg, lstDeg) {
  const H = (lstDeg - raH * 15) * D2R;
  const dec = decDeg * D2R;
  const lat = latDeg * D2R;
  const sinAlt = Math.sin(dec) * Math.sin(lat) + Math.cos(dec) * Math.cos(lat) * Math.cos(H);
  const alt = Math.asin(Math.max(-1, Math.min(1, sinAlt)));
  const az = Math.atan2(-Math.cos(dec) * Math.sin(H), Math.sin(dec) * Math.cos(lat) - Math.cos(dec) * Math.sin(lat) * Math.cos(H));
  return altAzVec(alt, az);
}

export const altAzVec = (alt, az) => [Math.cos(alt) * Math.sin(az), Math.cos(alt) * Math.cos(az), Math.sin(alt)];
export const altOf = (v) => Math.asin(Math.max(-1, Math.min(1, v[2])));
export const azOf = (v) => Math.atan2(v[0], v[1]);

/** 해의 적경·적위 (간단한 근사, 낮/밤 판단용) */
export function sunRaDec(date) {
  const n = julian(date) - 2451545.0;
  const L = (280.46 + 0.9856474 * n) * D2R;
  const g = (357.528 + 0.9856003 * n) * D2R;
  const lam = L + (1.915 * Math.sin(g) + 0.02 * Math.sin(2 * g)) * D2R;
  const eps = (23.439 - 0.0000004 * n) * D2R;
  const ra = Math.atan2(Math.cos(eps) * Math.sin(lam), Math.cos(lam));
  const dec = Math.asin(Math.sin(eps) * Math.sin(lam));
  return { raH: (((ra / D2R + 360) % 360) / 15), dec: dec / D2R };
}

const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const norm = (a) => {
  const l = Math.hypot(a[0], a[1], a[2]) || 1;
  return [a[0] / l, a[1] / l, a[2] / l];
};

/** 손가락으로 돌려 보는 시점 (방위 az, 높이 alt — 라디안) */
export function basisFromView(az, alt) {
  return {
    f: altAzVec(alt, az),
    r: [Math.cos(az), -Math.sin(az), 0],
    u: [-Math.sin(alt) * Math.sin(az), -Math.sin(alt) * Math.cos(az), Math.cos(alt)],
  };
}

/**
 * 아이패드 방향 센서 → 시점. 화면 뒤쪽(카메라 쪽)이 바라보는 하늘을 보여 준다.
 * alpha는 북쪽 기준(나침반)으로 보정된 값이어야 한다.
 */
export function basisFromDevice(alphaDeg, betaDeg, gammaDeg, screenAngleDeg = 0) {
  const a = alphaDeg * D2R;
  const b = betaDeg * D2R;
  const g = gammaDeg * D2R;
  const ca = Math.cos(a);
  const sa = Math.sin(a);
  const cb = Math.cos(b);
  const sb = Math.sin(b);
  const cg = Math.cos(g);
  const sg = Math.sin(g);
  const X = [ca * cg - sa * sb * sg, sa * cg + ca * sb * sg, -cb * sg];
  const Y = [-sa * cb, ca * cb, sb];
  const Z = [ca * sg + sa * sb * cg, sa * sg - ca * sb * cg, cb * cg];
  const t = screenAngleDeg * D2R;
  const ct = Math.cos(t);
  const st = Math.sin(t);
  return {
    f: [-Z[0], -Z[1], -Z[2]],
    u: norm([ct * Y[0] + st * X[0], ct * Y[1] + st * X[1], ct * Y[2] + st * X[2]]),
    r: norm([ct * X[0] - st * Y[0], ct * X[1] - st * Y[1], ct * X[2] - st * Y[2]]),
  };
}

/** 부드럽게 따라가기 (센서 떨림 줄이기) */
export function blendBasis(prev, next, k = 0.25) {
  if (!prev) return next;
  const mix = (p, n) => norm([p[0] + (n[0] - p[0]) * k, p[1] + (n[1] - p[1]) * k, p[2] + (n[2] - p[2]) * k]);
  return { f: mix(prev.f, next.f), u: mix(prev.u, next.u), r: mix(prev.r, next.r) };
}

/** 입체 투영(스테레오): 넓게 봐도 별자리 모양이 덜 찌그러진다 */
export function project(v, B, scale) {
  const z = dot(v, B.f);
  if (z < -0.3) return null;
  const k = 2 / (1 + z);
  return [k * dot(v, B.r) * scale, -k * dot(v, B.u) * scale, z];
}

/** 화면 밖에 있는 별자리 쪽을 가리키는 방향 (화면 좌표) */
export function screenDir(v, B) {
  const x = dot(v, B.r);
  const y = -dot(v, B.u);
  const l = Math.hypot(x, y) || 1;
  return [x / l, y / l];
}

export const DEG = D2R;
