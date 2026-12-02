import { useEffect, useState } from 'react';
import { kvGet, kvSet, kvDel } from './db';
import { uid } from './time';

export function readFile(file) {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(r.result);
    r.onerror = () => reject(r.error);
    r.readAsDataURL(file);
  });
}

export function loadImg(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('이미지를 불러오지 못했어요'));
    img.src = src;
  });
}

/** 큰 사진을 줄여서 저장 공간을 아낀다 */
export async function resizeDataUrl(src, max = 1600, type = 'image/jpeg', quality = 0.88) {
  const img = await loadImg(src);
  const scale = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight));
  const w = Math.round(img.naturalWidth * scale);
  const h = Math.round(img.naturalHeight * scale);
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');
  if (type === 'image/jpeg') {
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, w, h);
  }
  ctx.drawImage(img, 0, 0, w, h);
  return c.toDataURL(type, quality);
}

/** 정사각형으로 가운데를 잘라 프로필 사진으로 */
export async function squareDataUrl(src, size = 600) {
  const img = await loadImg(src);
  const s = Math.min(img.naturalWidth, img.naturalHeight);
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  c.getContext('2d').drawImage(
    img,
    (img.naturalWidth - s) / 2,
    (img.naturalHeight - s) / 2,
    s,
    s,
    0,
    0,
    size,
    size,
  );
  return c.toDataURL('image/jpeg', 0.88);
}

export async function saveImage(dataUrl) {
  const id = `img:${uid()}`;
  await kvSet(id, dataUrl);
  return id;
}

export const deleteImage = (id) => (id?.startsWith('img:') ? kvDel(id) : Promise.resolve());

/** 저장된 이미지 id(또는 주소)를 화면에 쓸 수 있는 src로 바꿔 준다 */
export function useImage(ref) {
  const [src, setSrc] = useState(null);
  useEffect(() => {
    let alive = true;
    if (!ref) {
      setSrc(null);
    } else if (!ref.startsWith('img:')) {
      setSrc(ref);
    } else {
      kvGet(ref).then((v) => alive && setSrc(v || null));
    }
    return () => {
      alive = false;
    };
  }, [ref]);
  return src;
}

export async function resolveImage(ref) {
  if (!ref) return null;
  return ref.startsWith('img:') ? kvGet(ref) : ref;
}

/** 인쇄할 때만 보이는 빈 자리 */
export function printArea(className = '') {
  let area = document.getElementById('print-area');
  if (!area) {
    area = document.createElement('div');
    area.id = 'print-area';
    document.body.appendChild(area);
  }
  area.innerHTML = '';
  area.className = className;
  return area;
}

export function setPrintPage(landscape = false, margin = '8mm') {
  let style = document.getElementById('print-page-style');
  if (!style) {
    style = document.createElement('style');
    style.id = 'print-page-style';
    document.head.appendChild(style);
  }
  style.textContent = `@page { size: A4 ${landscape ? 'landscape' : 'portrait'}; margin: ${margin}; }`;
}

/** 이미지 한 장을 A4에 꽉 차게 인쇄 (아이패드에서는 AirPrint 창이 뜬다) */
export async function printImage(src, title = '') {
  if (!src) return;
  const area = printArea();
  const img = document.createElement('img');
  img.alt = title;
  area.appendChild(img);
  await new Promise((resolve) => {
    img.onload = resolve;
    img.onerror = resolve;
    img.src = src;
  });
  // 가로로 긴 그림은 가로 방향 용지로
  setPrintPage(img.naturalWidth > img.naturalHeight);
  setTimeout(() => window.print(), 50);
}

/** 이미지를 파일로 저장 (사진 앱/파일 앱에서 따로 인쇄할 때) */
export function downloadImage(src, name = 'image') {
  const a = document.createElement('a');
  a.href = src;
  a.download = `${name}.${src.startsWith('data:image/png') ? 'png' : 'jpg'}`;
  document.body.appendChild(a);
  a.click();
  a.remove();
}
