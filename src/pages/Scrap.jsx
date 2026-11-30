import { useRef, useState } from 'react';
import { useApp } from '../lib/state';
import { BUILTIN_PAGES, SCRAP_CATEGORIES } from '../data/presets';
import { deleteImage, downloadImage, printImage, readFile, resizeDataUrl, saveImage, useImage } from '../lib/image';
import { uid } from '../lib/time';
import Modal from '../components/Modal';

const canColor = (src) => !!src && src.startsWith('data:');

function Thumb({ imgRef, title, onClick, badge }) {
  const src = useImage(imgRef);
  return (
    <button type="button" className="thumb" onClick={() => onClick(src)}>
      <span className="thumb-img">{src ? <img src={src} alt="" loading="lazy" /> : <span className="muted">…</span>}</span>
      <span className="thumb-title">{title}</span>
      {badge && <span className="thumb-badge">{badge}</span>}
    </button>
  );
}

function AddDialog({ initialFiles, onClose }) {
  const { update } = useApp();
  const [files, setFiles] = useState(initialFiles || []);
  const [mode] = useState(initialFiles ? 'file' : 'url');
  const [url, setUrl] = useState('');
  const [title, setTitle] = useState('');
  const [cat, setCat] = useState(SCRAP_CATEGORIES[0]);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');

  const save = async () => {
    setBusy(true);
    setErr('');
    try {
      const added = [];
      if (mode === 'file') {
        for (let i = 0; i < files.length; i += 1) {
          const data = await resizeDataUrl(await readFile(files[i]), 2000, 'image/jpeg', 0.9);
          const id = await saveImage(data);
          added.push({ img: id, title: title ? (files.length > 1 ? `${title} ${i + 1}` : title) : files[i].name.replace(/\.[^.]+$/, '') });
        }
      } else {
        let ref = url.trim();
        if (!/^https?:\/\//.test(ref)) throw new Error('주소는 http:// 또는 https:// 로 시작해야 해요.');
        try {
          // 가능하면 이미지를 받아서 기기에 저장 (색칠하기·오프라인에서도 쓸 수 있게)
          const res = await fetch(ref, { mode: 'cors' });
          if (!res.ok) throw new Error();
          const blob = await res.blob();
          if (!blob.type.startsWith('image/')) throw new Error();
          ref = await saveImage(await resizeDataUrl(await readFile(blob), 2000, 'image/jpeg', 0.9));
        } catch {
          /* 그 사이트가 막아 두면 주소만 저장 (보기·인쇄는 가능) */
        }
        added.push({ img: ref, title: title || '도안' });
      }
      update((s) => {
        added.forEach((a) => s.scraps.unshift({ id: uid(), ...a, cat, at: Date.now() }));
      });
      onClose(cat);
    } catch (e) {
      setErr(e.message || '저장하지 못했어요.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal title={mode === 'file' ? '📥 도안 추가하기' : '🔗 주소로 추가하기'} onClose={() => onClose()}>
      {mode === 'file' ? (
        <div className="add-previews">
          {files.map((f, i) => (
            <FilePreview key={i} file={f} onRemove={() => setFiles(files.filter((_, j) => j !== i))} />
          ))}
        </div>
      ) : (
        <label className="field">
          <span>이미지 주소</span>
          <input value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://…/도안.png" inputMode="url" />
          <small className="muted">이미지를 길게 눌러 ‘이미지 주소 복사’ 후 붙여 넣어요. 주소가 막힌 사이트는 ‘사진으로 저장 → 사진으로 추가’가 더 확실해요.</small>
        </label>
      )}
      <label className="field">
        <span>이름</span>
        <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="예: 하츄핑 색칠 도안" />
      </label>
      <div className="field">
        <span>모음</span>
        <div className="choice">
          {SCRAP_CATEGORIES.map((c) => (
            <button key={c} type="button" className={`choice-btn ${cat === c ? 'on' : ''}`} onClick={() => setCat(c)}>
              {c}
            </button>
          ))}
        </div>
      </div>
      {err && <p className="gate-wrong">{err}</p>}
      <div className="form-actions">
        <span className="spacer" />
        <button type="button" className="btn ghost" onClick={() => onClose()}>
          취소
        </button>
        <button type="button" className="btn" disabled={busy || (mode === 'file' ? !files.length : !url.trim())} onClick={save}>
          {busy ? '저장 중…' : '💾 저장'}
        </button>
      </div>
    </Modal>
  );
}

function FilePreview({ file, onRemove }) {
  const [src] = useState(() => URL.createObjectURL(file));
  return (
    <div className="add-preview">
      <img src={src} alt="" />
      <button type="button" className="icon-btn" onClick={onRemove} aria-label="빼기">
        ✕
      </button>
    </div>
  );
}

function Viewer({ item, src, onClose, onColor, onDelete }) {
  return (
    <Modal title={item.title} onClose={onClose} wide className="viewer">
      <div className="viewer-img">{src ? <img src={src} alt={item.title} /> : <p className="muted">이미지를 불러오지 못했어요.</p>}</div>
      <div className="viewer-actions">
        <button type="button" className="btn big" onClick={() => printImage(src, item.title)} disabled={!src}>
          🖨️ 인쇄하기
        </button>
        <button type="button" className="btn big ghost" onClick={() => onColor(src)} disabled={!canColor(src)} title={canColor(src) ? '' : '주소로만 저장된 도안은 색칠할 수 없어요'}>
          🎨 아이패드로 색칠하기
        </button>
        {src?.startsWith('data:') && (
          <button type="button" className="btn ghost" onClick={() => downloadImage(src, item.title)}>
            💾 사진으로 저장
          </button>
        )}
        {onDelete && (
          <button type="button" className="btn ghost danger" onClick={onDelete}>
            🗑️ 지우기
          </button>
        )}
      </div>
    </Modal>
  );
}

export default function Scrap({ onColor }) {
  const { state, update } = useApp();
  const [cat, setCat] = useState('전체');
  const [adding, setAdding] = useState(null); // { files } | { url: true }
  const [view, setView] = useState(null); // { item, src, builtin }
  const fileRef = useRef(null);
  const list = cat === '전체' ? state.scraps : state.scraps.filter((s) => s.cat === cat);
  const counts = Object.fromEntries(SCRAP_CATEGORIES.map((c) => [c, state.scraps.filter((s) => s.cat === c).length]));

  return (
    <div className="page scrap">
      <div className="page-head">
        <h1 className="page-title">✂️ 나의 도안함</h1>
        <div className="row gap wrap">
          <button type="button" className="btn" onClick={() => fileRef.current.click()}>
            📷 사진·파일로 추가
          </button>
          <button type="button" className="btn ghost" onClick={() => setAdding({ url: true })}>
            🔗 주소로 추가
          </button>
          <a className="btn ghost" href="https://www.google.com/search?tbm=isch&q=%ED%8B%B0%EB%8B%88%ED%95%91+%EC%83%89%EC%B9%A0+%EB%8F%84%EC%95%88" target="_blank" rel="noopener noreferrer">
            🔎 도안 찾기
          </a>
          <input
            ref={fileRef}
            type="file"
            accept="image/*"
            multiple
            hidden
            onChange={(e) => {
              const files = [...(e.target.files || [])];
              e.target.value = '';
              if (files.length) setAdding({ files });
            }}
          />
        </div>
      </div>
      <p className="muted tip">💡 마음에 드는 도안을 길게 눌러 ‘사진 앱에 저장’ → 여기서 ‘사진·파일로 추가’ 하면 인터넷 없이도 보고, 인쇄하고, 색칠할 수 있어요.</p>

      <div className="chips cat-chips">
        {['전체', ...SCRAP_CATEGORIES].map((c) => (
          <button key={c} type="button" className={`chip big ${cat === c ? 'on' : ''}`} onClick={() => setCat(c)}>
            {c}
            {c !== '전체' && counts[c] ? ` ${counts[c]}` : ''}
          </button>
        ))}
      </div>

      {list.length ? (
        <div className="thumb-grid">
          {list.map((s) => (
            <Thumb key={s.id} imgRef={s.img} title={s.title} badge={s.img.startsWith('http') ? '🔗' : null} onClick={(src) => setView({ item: s, src })} />
          ))}
        </div>
      ) : (
        <div className="card empty">
          <div className="big-emoji">🗂️</div>
          <p>아직 모은 도안이 없어요. 위의 버튼으로 추가해 보세요!</p>
        </div>
      )}

      <h2 className="section-title">🖍️ 기본 색칠 도안</h2>
      <div className="thumb-grid">
        {BUILTIN_PAGES.map((b) => (
          <Thumb key={b.id} imgRef={b.src} title={b.title} onClick={(src) => setView({ item: b, src, builtin: true })} />
        ))}
      </div>

      {adding && (
        <AddDialog
          initialFiles={adding.files}
          onClose={(savedCat) => {
            setAdding(null);
            if (savedCat) setCat(savedCat);
          }}
        />
      )}
      {view && (
        <Viewer
          item={view.item}
          src={view.src}
          onClose={() => setView(null)}
          onColor={(src) => {
            setView(null);
            onColor(src);
          }}
          onDelete={
            view.builtin
              ? null
              : () => {
                  if (!window.confirm(`‘${view.item.title}’ 도안을 지울까요?`)) return;
                  deleteImage(view.item.img);
                  update((s) => void (s.scraps = s.scraps.filter((x) => x.id !== view.item.id)));
                  setView(null);
                }
          }
        />
      )}
    </div>
  );
}
