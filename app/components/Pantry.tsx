'use client';

import { useState, useMemo, useEffect, useRef, useTransition, type CSSProperties, type ReactNode } from 'react';
import {
  STORES,
  fmtGroupDateLong,
  fmtGroupDateShort,
  placeholderImg,
  displayName,
  t,
  type Group,
  type Item,
  type Locale,
  type Recipient,
} from './data';
import {
  createItem,
  updateItem,
  deleteItem,
  createGroup,
  updateGroup,
  completeGroup,
  createRecipient,
  deleteRecipient,
  sendGroupToSignal,
} from '../actions';

type Surface = 'desktop' | 'mobile';
type View = 'groups' | 'catalogue' | 'recipients';

const PANTRY = {
  paper: '#f6f1e7',
  paperDeep: '#efe7d6',
  ink: '#2a2419',
  inkSoft: '#5a4f3d',
  inkMute: '#8a7d66',
  rule: 'rgba(42,36,25,.14)',
  ruleSoft: 'rgba(42,36,25,.08)',
  rust: '#a14b2a',
  rustInk: '#7d3818',
  leaf: '#5b6a3a',
  chipBg: '#ece1c7',
  cardBg: '#fbf7ee',
  display: 'var(--font-newsreader), "Cormorant Garamond", Georgia, serif',
  body: 'var(--font-inter-tight), Inter, system-ui, sans-serif',
  mono: 'var(--font-jetbrains-mono), ui-monospace, Menlo, monospace',
} as const;

type IconProps = { d: string | string[]; size?: number; stroke?: number; style?: CSSProperties };
const Icon = ({ d, size = 16, stroke = 1.5, style }: IconProps) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none"
    stroke="currentColor" strokeWidth={stroke} strokeLinecap="round" strokeLinejoin="round"
    style={{ flexShrink: 0, ...style }}>
    {Array.isArray(d) ? d.map((p, i) => <path key={i} d={p} />) : <path d={d} />}
  </svg>
);

const I = {
  search: <Icon d="M11 19a8 8 0 1 1 5.3-14M21 21l-4.3-4.3" />,
  plus:   <Icon d="M12 5v14M5 12h14" />,
  check:  <Icon d="M5 12.5l4.5 4.5L19 7" />,
  x:      <Icon d="M6 6l12 12M18 6L6 18" />,
  chev:   <Icon d="M9 6l6 6-6 6" />,
  chevD:  <Icon d="M6 9l6 6 6-6" />,
  edit:   <Icon d={['M4 20l4-1 11-11-3-3L5 16l-1 4z', 'M14 6l3 3']} />,
  trash:  <Icon d={['M4 7h16', 'M9 7V4h6v3', 'M6 7l1 13h10l1-13']} />,
  list:   <Icon d={['M4 6h16', 'M4 12h16', 'M4 18h10']} />,
  grid:   <Icon d={['M4 4h7v7H4z', 'M13 4h7v7h-7z', 'M4 13h7v7H4z', 'M13 13h7v7h-7z']} />,
  cart:   <Icon d={['M3 4h2l2.5 11h10l2-7H6', 'M9 19a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3z', 'M16 19a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3z']} />,
  book:   <Icon d={['M5 5a2 2 0 0 1 2-2h12v18H7a2 2 0 0 1-2-2V5z', 'M19 17H7a2 2 0 0 0-2 2']} />,
  arrow:  <Icon d="M5 12h14M13 6l6 6-6 6" />,
  arrowL: <Icon d="M19 12H5M11 6l-6 6 6 6" />,
  send:   <Icon d={['M21 3L3 10l7 3 3 7 8-17z', 'M10 13l5-5']} />,
  user:   <Icon d={['M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8z', 'M4 21a8 8 0 0 1 16 0']} />,
};

type BtnKind = 'primary' | 'ghost' | 'bare' | 'danger';
type BtnProps = {
  children: ReactNode;
  kind?: BtnKind;
  onClick?: (e: React.MouseEvent<HTMLButtonElement>) => void;
  style?: CSSProperties;
  type?: 'button' | 'submit';
  disabled?: boolean;
};
const Btn = ({ children, kind = 'ghost', onClick, style, type = 'button', disabled }: BtnProps) => {
  const base: CSSProperties = {
    font: `500 13px/1 ${PANTRY.body}`,
    letterSpacing: '.01em',
    padding: '9px 14px',
    borderRadius: 6,
    border: '1px solid transparent',
    cursor: disabled ? 'not-allowed' : 'pointer',
    display: 'inline-flex',
    alignItems: 'center',
    gap: 8,
    transition: 'background .12s, border-color .12s',
    opacity: disabled ? 0.5 : 1,
  };
  const kinds: Record<BtnKind, CSSProperties> = {
    primary: { background: PANTRY.rust, color: '#fdf6e3', border: `1px solid ${PANTRY.rust}` },
    ghost:   { background: 'transparent', color: PANTRY.ink, border: `1px solid ${PANTRY.rule}` },
    bare:    { background: 'transparent', color: PANTRY.inkSoft, border: '1px solid transparent', padding: '7px 8px' },
    danger:  { background: 'transparent', color: PANTRY.rustInk, border: `1px solid ${PANTRY.rule}` },
  };
  return (
    <button type={type} onClick={onClick} disabled={disabled} style={{ ...base, ...kinds[kind], ...style }}>
      {children}
    </button>
  );
};

const LocaleToggle = ({ locale, setLocale, style }: {
  locale: Locale; setLocale: (l: Locale) => void; style?: CSSProperties;
}) => {
  const seg = (l: Locale, label: string) => (
    <button onClick={() => setLocale(l)} style={{
      padding: '6px 10px', minWidth: 32,
      background: locale === l ? PANTRY.ink : 'transparent',
      color: locale === l ? PANTRY.paper : PANTRY.inkSoft,
      border: 'none', cursor: 'pointer',
      font: `500 11px/1 ${PANTRY.mono}`, letterSpacing: '.08em',
    }}>{label}</button>
  );
  return (
    <div style={{
      display: 'inline-flex', border: `1px solid ${PANTRY.rule}`, borderRadius: 6,
      overflow: 'hidden', background: PANTRY.cardBg, ...style,
    }}>
      {seg('en', 'EN')}
      {seg('zh', '中')}
    </div>
  );
};

type ChipProps = { children: ReactNode; active?: boolean; onClick?: () => void; style?: CSSProperties };
const Chip = ({ children, active, onClick, style }: ChipProps) => (
  <button onClick={onClick}
    style={{
      font: `500 12px/1 ${PANTRY.body}`,
      letterSpacing: '.02em',
      padding: '7px 11px',
      borderRadius: 999,
      border: `1px solid ${active ? PANTRY.ink : PANTRY.rule}`,
      background: active ? PANTRY.ink : 'transparent',
      color: active ? PANTRY.paper : PANTRY.inkSoft,
      cursor: 'pointer',
      whiteSpace: 'nowrap',
      ...style,
    }}>
    {children}
  </button>
);

const Field = ({ label, children, hint }: { label: string; children: ReactNode; hint?: string }) => (
  <label style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
    <span style={{
      font: `500 10px/1 ${PANTRY.mono}`,
      letterSpacing: '.16em',
      textTransform: 'uppercase',
      color: PANTRY.inkMute,
    }}>{label}</span>
    {children}
    {hint && <span style={{ font: `400 11px/1.4 ${PANTRY.body}`, color: PANTRY.inkMute }}>{hint}</span>}
  </label>
);

const Input = (props: React.InputHTMLAttributes<HTMLInputElement>) => (
  <input {...props}
    style={{
      font: `500 14px/1 ${PANTRY.body}`,
      color: PANTRY.ink,
      padding: '10px 12px',
      borderRadius: 6,
      border: `1px solid ${PANTRY.rule}`,
      background: PANTRY.cardBg,
      outline: 'none',
      ...props.style,
    }}
    onFocus={(e) => { e.currentTarget.style.borderColor = PANTRY.ink; props.onFocus?.(e); }}
    onBlur={(e) => { e.currentTarget.style.borderColor = PANTRY.rule; props.onBlur?.(e); }}
  />
);

const Thumb = ({ item, size = 44, radius = 4 }: { item: Item; size?: number; radius?: number }) => (
  <div style={{
    width: size,
    height: size,
    borderRadius: radius,
    flexShrink: 0,
    background: `url("${item.img}") center/cover`,
    boxShadow: 'inset 0 0 0 1px rgba(42,36,25,.12)',
  }} />
);

// ─────────────────────────── Catalogue ───────────────────────────
type CatalogueProps = {
  items: Item[];
  onOpen: (it: Item) => void;
  onAdd: () => void;
  q: string;
  setQ: (s: string) => void;
  surface: Surface;
  locale: Locale;
};
function Catalogue({ items, onOpen, onAdd, q, setQ, surface, locale }: CatalogueProps) {
  const filtered = useMemo(() => {
    const norm = q.trim().toLowerCase();
    return items.filter((it) => {
      if (!norm) return true;
      return (
        it.name.toLowerCase().includes(norm) ||
        (it.nameZh ?? '').toLowerCase().includes(norm)
      );
    });
  }, [items, q]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
      <div style={{
        padding: surface === 'mobile' ? '20px 18px 14px' : '36px 40px 22px',
        borderBottom: `1px solid ${PANTRY.ruleSoft}`,
      }}>
        <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: 12 }}>
          <div>
            <div style={{
              font: `500 10px/1 ${PANTRY.mono}`,
              letterSpacing: '.22em',
              textTransform: 'uppercase',
              color: PANTRY.inkMute,
              marginBottom: 8,
            }}>{t('catEyebrow', locale)}</div>
            <h1 style={{
              font: `400 ${surface === 'mobile' ? 30 : 42}px/1.05 ${PANTRY.display}`,
              color: PANTRY.ink,
              margin: 0,
              letterSpacing: '-.01em',
            }}>
              {t('catHeadingA', locale)} <em style={{ fontStyle: 'italic', color: PANTRY.rustInk }}>{t('catHeadingB', locale)}</em>
            </h1>
            <div style={{
              font: `400 13px/1.5 ${PANTRY.body}`,
              color: PANTRY.inkSoft,
              marginTop: 8,
              maxWidth: 520,
            }}>
              {items.length} {t('catSubtitle', locale)}
            </div>
          </div>
          {surface !== 'mobile' && (
            <Btn kind="primary" onClick={onAdd}>{I.plus}<span>{t('newItem', locale)}</span></Btn>
          )}
        </div>

        <div style={{ marginTop: 22, display: 'flex', alignItems: 'center', gap: 10 }}>
          <div style={{
            flex: 1, display: 'flex', alignItems: 'center', gap: 8,
            padding: '9px 12px', borderRadius: 6, background: PANTRY.cardBg,
            border: `1px solid ${PANTRY.rule}`,
          }}>
            <span style={{ color: PANTRY.inkMute }}>{I.search}</span>
            <input value={q} onChange={(e) => setQ(e.target.value)}
              placeholder={t('searchCat', locale)}
              style={{
                flex: 1, background: 'transparent', border: 'none', outline: 'none',
                font: `400 14px/1 ${PANTRY.body}`, color: PANTRY.ink,
              }} />
            {q && (
              <button onClick={() => setQ('')}
                style={{ background: 'transparent', border: 'none', color: PANTRY.inkMute, cursor: 'pointer', display: 'flex' }}>
                {I.x}
              </button>
            )}
          </div>
          {surface === 'mobile' && (
            <button onClick={onAdd} style={{
              width: 40, height: 40, borderRadius: 6, border: `1px solid ${PANTRY.rust}`,
              background: PANTRY.rust, color: PANTRY.paper, display: 'flex',
              alignItems: 'center', justifyContent: 'center', cursor: 'pointer',
            }}>{I.plus}</button>
          )}
        </div>
      </div>

      <div style={{ flex: 1, overflowY: 'auto' }}>
        {filtered.length === 0 ? (
          <div style={{
            padding: 60, textAlign: 'center', color: PANTRY.inkMute,
            font: `400 14px/1.5 ${PANTRY.body}`,
          }}>{t('noMatches', locale)}</div>
        ) : (
          filtered.map((it, i) => (
            <button key={it.id} onClick={() => onOpen(it)}
              style={{
                display: 'flex', alignItems: 'center', gap: 14, width: '100%',
                padding: surface === 'mobile' ? '12px 18px' : '14px 40px',
                background: 'transparent', border: 'none',
                borderBottom: `1px solid ${PANTRY.ruleSoft}`,
                textAlign: 'left', cursor: 'pointer', transition: 'background .1s',
              }}
              onMouseEnter={(e) => { e.currentTarget.style.background = PANTRY.paperDeep; }}
              onMouseLeave={(e) => { e.currentTarget.style.background = 'transparent'; }}
            >
              <span style={{
                font: `400 11px/1 ${PANTRY.mono}`, color: PANTRY.inkMute,
                width: 28, flexShrink: 0,
              }}>{String(i + 1).padStart(2, '0')}</span>
              <Thumb item={it} size={48} />
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ font: `500 15px/1.3 ${PANTRY.body}`, color: PANTRY.ink }}>
                  {displayName(it, locale)}
                </div>
              </div>
              <span style={{ color: PANTRY.inkMute, opacity: .5 }}>{I.chev}</span>
            </button>
          ))
        )}
      </div>
    </div>
  );
}

// ─────────────────────────── Item editor ───────────────────────────
type ItemEditorProps = {
  item: Item | null;
  onSave: (data: { name: string; nameZh: string | null; image: string | null }) => void;
  onCancel: () => void;
  onDelete: () => void;
  surface: Surface;
  locale: Locale;
};

async function fileToCompressedDataUrl(file: File, maxDim = 768, quality = 0.82): Promise<string> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, maxDim / Math.max(bitmap.width, bitmap.height));
  const w = Math.round(bitmap.width * scale);
  const h = Math.round(bitmap.height * scale);
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  ctx.drawImage(bitmap, 0, 0, w, h);
  return canvas.toDataURL('image/jpeg', quality);
}

function ItemEditor({ item, onSave, onCancel, onDelete, surface, locale }: ItemEditorProps) {
  const isNew = !item;
  const [name, setName] = useState(item?.name || '');
  const [nameZh, setNameZh] = useState(item?.nameZh || '');
  const itemHasUploaded = !!item && !item.img.startsWith('data:image/svg');
  const [image, setImage] = useState<string | null>(itemHasUploaded ? item!.img : null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const previewImg = image || placeholderImg((name || 'NEW ITEM').toUpperCase(), 38, 28);

  const handlePickFile = () => fileInputRef.current?.click();
  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const dataUrl = await fileToCompressedDataUrl(file);
      setImage(dataUrl);
    } catch (err) {
      console.error('Failed to read image', err);
    }
  };

  return (
    <div style={{
      padding: surface === 'mobile' ? '20px 18px 24px' : '36px 40px',
      display: 'flex', flexDirection: 'column', gap: 22, height: '100%', overflowY: 'auto',
    }}>
      <button onClick={onCancel} style={{
        display: 'inline-flex', alignItems: 'center', gap: 6, alignSelf: 'flex-start',
        background: 'transparent', border: 'none', cursor: 'pointer',
        font: `500 12px/1 ${PANTRY.body}`, color: PANTRY.inkSoft, padding: 0,
      }}>{I.arrowL}<span>{t('backToCat', locale)}</span></button>

      <div>
        <div style={{
          font: `500 10px/1 ${PANTRY.mono}`, letterSpacing: '.22em',
          textTransform: 'uppercase', color: PANTRY.inkMute, marginBottom: 8,
        }}>{isNew ? t('newEntry', locale) : t('editing', locale)}</div>
        <h2 style={{
          font: `400 ${surface === 'mobile' ? 26 : 32}px/1.1 ${PANTRY.display}`,
          color: PANTRY.ink, margin: 0,
        }}>{isNew ? t('addToCat', locale) : displayName(item!, locale)}</h2>
      </div>

      <div style={{
        display: 'grid',
        gridTemplateColumns: surface === 'mobile' ? '1fr' : '180px 1fr',
        gap: surface === 'mobile' ? 18 : 28,
      }}>
        <div>
          <div style={{
            width: surface === 'mobile' ? 140 : 180, aspectRatio: '1', borderRadius: 6,
            background: `url("${previewImg}") center/cover`,
            boxShadow: 'inset 0 0 0 1px rgba(42,36,25,.12)',
            marginBottom: 10,
          }} />
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={handleFileChange}
            style={{ display: 'none' }}
          />
          <div style={{ display: 'flex', gap: 6, width: surface === 'mobile' ? 140 : 180 }}>
            <button onClick={handlePickFile} style={{
              font: `500 12px/1 ${PANTRY.body}`, color: PANTRY.inkSoft,
              background: 'transparent', border: `1px solid ${PANTRY.rule}`,
              padding: '8px 12px', borderRadius: 6, cursor: 'pointer', flex: 1,
            }}>{image ? t('replacePhoto', locale) : t('uploadPhoto', locale)}</button>
            {image && (
              <button onClick={() => setImage(null)} title={t('removePhoto', locale)} style={{
                font: `500 12px/1 ${PANTRY.body}`, color: PANTRY.inkSoft,
                background: 'transparent', border: `1px solid ${PANTRY.rule}`,
                padding: '8px 10px', borderRadius: 6, cursor: 'pointer',
              }}>×</button>
            )}
          </div>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <Field label={t('fieldName', locale)}>
            <Input value={name} onChange={(e) => setName(e.target.value)} placeholder={t('namePlaceholder', locale)} />
          </Field>
          <Field label={t('fieldNameZh', locale)}>
            <Input value={nameZh} onChange={(e) => setNameZh(e.target.value)} placeholder={t('nameZhPlaceholder', locale)} />
          </Field>
        </div>
      </div>

      <div style={{ display: 'flex', gap: 10, marginTop: 'auto', paddingTop: 16, borderTop: `1px solid ${PANTRY.ruleSoft}` }}>
        <Btn kind="primary" onClick={() => onSave({ name, nameZh: nameZh.trim() || null, image })} disabled={!name.trim()}>
          {I.check}<span>{isNew ? t('saveAdd', locale) : t('saveChanges', locale)}</span>
        </Btn>
        <Btn onClick={onCancel}>{t('cancel', locale)}</Btn>
        {!isNew && (
          <Btn kind="danger" style={{ marginLeft: 'auto' }} onClick={onDelete}>{I.trash}<span>{t('remove', locale)}</span></Btn>
        )}
      </div>
    </div>
  );
}

// ─────────────────────────── Send picker ───────────────────────────
type SendPickerProps = {
  recipients: Recipient[];
  locale: Locale;
  onClose: () => void;
  onManage: () => void;
  onSend: (ids: string[]) => Promise<void>;
};
function SendPicker({ recipients, locale, onClose, onManage, onSend }: SendPickerProps) {
  const [checked, setChecked] = useState<Set<string>>(new Set());
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const ref = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const onDoc = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) onClose();
    };
    document.addEventListener('mousedown', onDoc);
    return () => document.removeEventListener('mousedown', onDoc);
  }, [onClose]);

  const toggle = (id: string) => {
    const next = new Set(checked);
    if (next.has(id)) next.delete(id); else next.add(id);
    setChecked(next);
  };

  const submit = async () => {
    setError(null);
    setBusy(true);
    try {
      await onSend([...checked]);
      setDone(true);
      setTimeout(onClose, 900);
    } catch (e) {
      console.error(e);
      setError(e instanceof Error ? e.message : 'Send failed');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div ref={ref} onClick={(e) => e.stopPropagation()}
      style={{
        position: 'absolute', top: 44, right: 0, zIndex: 30,
        minWidth: 240, background: PANTRY.paper,
        border: `1px solid ${PANTRY.rule}`, borderRadius: 8,
        boxShadow: '0 8px 24px rgba(20,16,10,.18)',
        padding: 12, display: 'flex', flexDirection: 'column', gap: 10,
      }}>
      <div style={{
        font: `500 10px/1 ${PANTRY.mono}`, letterSpacing: '.18em',
        textTransform: 'uppercase', color: PANTRY.inkMute,
      }}>{locale === 'zh' ? '发送至 Signal' : 'Send to Signal'}</div>
      {recipients.length === 0 ? (
        <div style={{ font: `400 13px/1.4 ${PANTRY.body}`, color: PANTRY.inkSoft }}>
          {locale === 'zh' ? '暂无收件人。' : 'No recipients yet.'}
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 6, maxHeight: 200, overflowY: 'auto' }}>
          {recipients.map((r) => {
            const on = checked.has(r.id);
            return (
              <label key={r.id} style={{
                display: 'flex', alignItems: 'center', gap: 10,
                padding: '7px 8px', borderRadius: 6, cursor: 'pointer',
                background: on ? PANTRY.paperDeep : 'transparent',
                border: `1px solid ${on ? PANTRY.rule : 'transparent'}`,
              }}>
                <input type="checkbox" checked={on} onChange={() => toggle(r.id)} disabled={busy || done} />
                <div style={{ display: 'flex', flexDirection: 'column', gap: 2, minWidth: 0 }}>
                  <span style={{ font: `500 13px/1 ${PANTRY.body}`, color: PANTRY.ink }}>{r.label}</span>
                  <span style={{ font: `400 11px/1 ${PANTRY.mono}`, color: PANTRY.inkMute }}>{r.phone}</span>
                </div>
              </label>
            );
          })}
        </div>
      )}
      {error && (
        <div style={{
          font: `400 11px/1.4 ${PANTRY.body}`, color: PANTRY.rustInk,
          background: 'rgba(180,80,40,.08)', padding: '6px 8px', borderRadius: 4,
          wordBreak: 'break-word',
        }}>{error}</div>
      )}
      <div style={{ display: 'flex', gap: 8, justifyContent: 'space-between', alignItems: 'center' }}>
        <button onClick={onManage} type="button" style={{
          background: 'transparent', border: 'none', cursor: 'pointer',
          font: `500 11px/1 ${PANTRY.body}`, color: PANTRY.inkSoft, padding: '6px 0',
          textDecoration: 'underline',
        }}>{locale === 'zh' ? '管理收件人' : 'Manage recipients'}</button>
        <Btn kind="primary" onClick={submit} disabled={busy || done || checked.size === 0}>
          {done ? (locale === 'zh' ? '已发送' : 'Sent') : busy ? (locale === 'zh' ? '发送中…' : 'Sending…') : (locale === 'zh' ? '发送' : 'Send')}
        </Btn>
      </div>
    </div>
  );
}

// ─────────────────────────── Recipients view ───────────────────────────
type RecipientsViewProps = {
  recipients: Recipient[];
  surface: Surface;
  locale: Locale;
  onBack: () => void;
};
function RecipientsView({ recipients, surface, locale, onBack }: RecipientsViewProps) {
  const [label, setLabel] = useState('');
  const [phone, setPhone] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [, startTransition] = useTransition();

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!label.trim() || !phone.trim()) return;
    setError(null);
    setBusy(true);
    try {
      await createRecipient({ label: label.trim(), phone: phone.trim() });
      setLabel(''); setPhone('');
    } catch (err) {
      console.error(err);
      setError(err instanceof Error ? err.message : 'Failed');
    } finally {
      setBusy(false);
    }
  };

  const remove = (id: string) => {
    startTransition(async () => {
      try { await deleteRecipient(id); } catch (e) { console.error(e); }
    });
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
      <div style={{
        padding: surface === 'mobile' ? '20px 18px 14px' : '36px 40px 22px',
        borderBottom: `1px solid ${PANTRY.ruleSoft}`,
      }}>
        <button onClick={onBack} style={{
          background: 'transparent', border: 'none', cursor: 'pointer',
          font: `500 11px/1 ${PANTRY.mono}`, color: PANTRY.inkSoft,
          letterSpacing: '.12em', textTransform: 'uppercase',
          display: 'inline-flex', alignItems: 'center', gap: 6, padding: 0, marginBottom: 14,
        }}>{I.arrowL}<span>{locale === 'zh' ? '返回' : 'Back'}</span></button>
        <div style={{
          font: `500 10px/1 ${PANTRY.mono}`, letterSpacing: '.22em',
          textTransform: 'uppercase', color: PANTRY.inkMute, marginBottom: 8,
        }}>{locale === 'zh' ? 'Signal 收件人' : 'Signal Recipients'}</div>
        <h1 style={{
          font: `400 ${surface === 'mobile' ? 30 : 42}px/1.05 ${PANTRY.display}`,
          color: PANTRY.ink, margin: 0, letterSpacing: '-.01em',
        }}>{locale === 'zh' ? '发送清单的对象' : 'Where lists go.'}</h1>
      </div>

      <div style={{ flex: 1, overflowY: 'auto', padding: surface === 'mobile' ? '14px 18px 24px' : '22px 40px 40px' }}>
        <form onSubmit={submit} style={{
          display: 'flex', flexDirection: surface === 'mobile' ? 'column' : 'row',
          gap: 10, alignItems: surface === 'mobile' ? 'stretch' : 'flex-end',
          padding: 16, border: `1px solid ${PANTRY.rule}`, borderRadius: 8,
          background: PANTRY.cardBg, marginBottom: 18,
        }}>
          <div style={{ flex: 1, minWidth: 0 }}>
            <Field label={locale === 'zh' ? '名称' : 'Label'}>
              <Input value={label} onChange={(e) => setLabel(e.target.value)}
                placeholder={locale === 'zh' ? '例如：我' : 'e.g. Me'} />
            </Field>
          </div>
          <div style={{ flex: 1, minWidth: 0 }}>
            <Field label={locale === 'zh' ? '电话号码 (E.164)' : 'Phone (E.164)'}>
              <Input value={phone} onChange={(e) => setPhone(e.target.value)}
                placeholder="+15551234567" inputMode="tel" />
            </Field>
          </div>
          <Btn kind="primary" type="submit" disabled={busy || !label.trim() || !phone.trim()}>
            {I.plus}<span>{locale === 'zh' ? '添加' : 'Add'}</span>
          </Btn>
        </form>
        {error && (
          <div style={{
            font: `400 12px/1.4 ${PANTRY.body}`, color: PANTRY.rustInk,
            background: 'rgba(180,80,40,.08)', padding: '8px 10px', borderRadius: 4, marginBottom: 14,
          }}>{error}</div>
        )}
        {recipients.length === 0 ? (
          <div style={{
            padding: '40px 20px', textAlign: 'center', color: PANTRY.inkMute,
            font: `400 14px/1.5 ${PANTRY.body}`, border: `1px dashed ${PANTRY.rule}`, borderRadius: 8,
          }}>{locale === 'zh' ? '尚未添加收件人。' : 'No recipients yet.'}</div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {recipients.map((r) => (
              <div key={r.id} style={{
                display: 'flex', alignItems: 'center', gap: 12,
                padding: '12px 14px', border: `1px solid ${PANTRY.rule}`, borderRadius: 8,
                background: PANTRY.cardBg,
              }}>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ font: `500 14px/1.2 ${PANTRY.body}`, color: PANTRY.ink }}>{r.label}</div>
                  <div style={{ font: `400 12px/1 ${PANTRY.mono}`, color: PANTRY.inkMute, marginTop: 4 }}>{r.phone}</div>
                </div>
                <button onClick={() => remove(r.id)} title={t('remove', locale)}
                  style={{
                    width: 32, height: 32, borderRadius: 6,
                    border: `1px solid ${PANTRY.rule}`, background: PANTRY.paper,
                    color: PANTRY.inkSoft, cursor: 'pointer',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                  }}>{I.trash}</button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

// ─────────────────────────── Groups list ───────────────────────────
type GroupsListProps = {
  groups: Group[];
  items: Item[];
  recipients: Recipient[];
  onOpen: (g: Group) => void;
  onCompose: () => void;
  surface: Surface;
  onComplete: (id: string) => void;
  onManageRecipients: () => void;
  locale: Locale;
};
function GroupsList({ groups, items, recipients, onOpen, onCompose, surface, onComplete, onManageRecipients, locale }: GroupsListProps) {
  const active = groups.filter((g) => !g.completed);
  const itemMap = useMemo(() => Object.fromEntries(items.map((i) => [i.id, i])), [items]);
  const [sendingFor, setSendingFor] = useState<string | null>(null);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
      <div style={{
        padding: surface === 'mobile' ? '20px 18px 14px' : '36px 40px 22px',
        borderBottom: `1px solid ${PANTRY.ruleSoft}`,
      }}>
        <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: 12 }}>
          <div style={{ paddingRight: surface === 'mobile' ? 64 : 0 }}>
            <div style={{
              font: `500 10px/1 ${PANTRY.mono}`, letterSpacing: '.22em',
              textTransform: 'uppercase', color: PANTRY.inkMute, marginBottom: 8,
            }}>{t('listsEyebrow', locale)}</div>
            <h1 style={{
              font: `400 ${surface === 'mobile' ? 30 : 42}px/1.05 ${PANTRY.display}`,
              color: PANTRY.ink, margin: 0, letterSpacing: '-.01em',
            }}>
              {active.length === 0
                ? <span>{t('allCaughtUp', locale)}</span>
                : <span>{active.length} <em style={{ fontStyle: 'italic', color: PANTRY.rustInk }}>{t(active.length === 1 ? 'listsToShopOne' : 'listsToShopMany', locale)}</em></span>}
            </h1>
          </div>
          {surface !== 'mobile' && (
            <Btn kind="primary" onClick={onCompose}>{I.plus}<span>{t('newList', locale)}</span></Btn>
          )}
        </div>
        {surface === 'mobile' && (
          <button onClick={onCompose} style={{
            marginTop: 16, width: '100%', padding: '11px 14px', borderRadius: 6,
            border: `1px solid ${PANTRY.rust}`, background: PANTRY.rust, color: PANTRY.paper,
            display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
            cursor: 'pointer', font: `500 13px/1 ${PANTRY.body}`,
          }}>{I.plus}<span>{t('newList', locale)}</span></button>
        )}
      </div>

      <div style={{ flex: 1, overflowY: 'auto', padding: surface === 'mobile' ? '14px 18px 24px' : '22px 40px 40px' }}>
        {active.length === 0 ? (
          <div style={{
            padding: '40px 20px', textAlign: 'center', color: PANTRY.inkMute,
            font: `400 14px/1.5 ${PANTRY.body}`, border: `1px dashed ${PANTRY.rule}`, borderRadius: 8,
          }}>
            <div style={{ font: `400 22px/1.2 ${PANTRY.display}`, color: PANTRY.ink, marginBottom: 6 }}>
              {t('noListsTitle', locale)}
            </div>
            {t('noListsSub', locale)}
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            {active.map((g) => {
              const gItems = g.items
                .map((gi) => {
                  const item = itemMap[gi.itemId];
                  return item ? { item, qty: gi.qty } : null;
                })
                .filter((x): x is { item: Item; qty: number } => x !== null);
              const totalUnits = gItems.reduce((n, gi) => n + gi.qty, 0);
              return (
                <article key={g.id}
                  onClick={() => onOpen(g)}
                  style={{
                    background: PANTRY.cardBg, borderRadius: 8,
                    border: `1px solid ${PANTRY.rule}`,
                    padding: surface === 'mobile' ? 16 : 22,
                    cursor: 'pointer', transition: 'border-color .12s, transform .12s',
                    display: 'flex', flexDirection: 'column', gap: 14,
                  }}
                  onMouseEnter={(e) => { e.currentTarget.style.borderColor = PANTRY.ink; }}
                  onMouseLeave={(e) => { e.currentTarget.style.borderColor = PANTRY.rule; }}
                >
                  <header style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 12 }}>
                    <div>
                      <div style={{
                        font: `500 10px/1 ${PANTRY.mono}`, letterSpacing: '.18em',
                        textTransform: 'uppercase', color: PANTRY.rustInk, marginBottom: 6,
                      }}>{g.store}</div>
                      <h3 style={{
                        font: `400 ${surface === 'mobile' ? 22 : 26}px/1.1 ${PANTRY.display}`,
                        color: PANTRY.ink, margin: 0,
                      }}>{fmtGroupDateLong(g, locale)}</h3>
                      <div style={{
                        font: `400 12px/1 ${PANTRY.body}`, color: PANTRY.inkMute, marginTop: 6,
                      }}>{totalUnits} {t('itemsCount', locale)}</div>
                    </div>
                    <div style={{ display: 'flex', gap: 8, position: 'relative' }}>
                      <button onClick={(e) => { e.stopPropagation(); setSendingFor(sendingFor === g.id ? null : g.id); }}
                        title="Send to Signal"
                        style={{
                          width: 36, height: 36, borderRadius: 999,
                          border: `1.5px solid ${sendingFor === g.id ? PANTRY.ink : PANTRY.rule}`,
                          background: sendingFor === g.id ? PANTRY.ink : PANTRY.paper,
                          color: sendingFor === g.id ? PANTRY.paper : PANTRY.inkSoft, cursor: 'pointer',
                          display: 'flex', alignItems: 'center', justifyContent: 'center',
                          transition: 'background .15s, border-color .15s, color .15s',
                        }}>
                        {I.send}
                      </button>
                      <button onClick={(e) => { e.stopPropagation(); onComplete(g.id); }}
                        title={t('markListComplete', locale)}
                        style={{
                          width: 36, height: 36, borderRadius: 999,
                          border: `1.5px solid ${PANTRY.rule}`, background: PANTRY.paper,
                          color: PANTRY.inkSoft, cursor: 'pointer',
                          display: 'flex', alignItems: 'center', justifyContent: 'center',
                          transition: 'background .15s, border-color .15s, color .15s',
                        }}
                        onMouseEnter={(e) => {
                          e.currentTarget.style.background = PANTRY.rust;
                          e.currentTarget.style.borderColor = PANTRY.rust;
                          e.currentTarget.style.color = PANTRY.paper;
                        }}
                        onMouseLeave={(e) => {
                          e.currentTarget.style.background = PANTRY.paper;
                          e.currentTarget.style.borderColor = PANTRY.rule;
                          e.currentTarget.style.color = PANTRY.inkSoft;
                        }}>
                        {I.check}
                      </button>
                      {sendingFor === g.id && (
                        <SendPicker
                          recipients={recipients}
                          locale={locale}
                          onClose={() => setSendingFor(null)}
                          onManage={() => { setSendingFor(null); onManageRecipients(); }}
                          onSend={async (ids) => {
                            await sendGroupToSignal(g.id, ids, locale);
                          }}
                        />
                      )}
                    </div>
                  </header>

                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <div style={{ display: 'flex' }}>
                      {gItems.slice(0, 6).map(({ item: it }, i) => (
                        <div key={it.id} style={{
                          width: 36, height: 36, borderRadius: 4,
                          background: `url("${it.img}") center/cover`,
                          boxShadow: `inset 0 0 0 1px rgba(42,36,25,.12), 0 0 0 2px ${PANTRY.cardBg}`,
                          marginLeft: i === 0 ? 0 : -8, position: 'relative', zIndex: 6 - i,
                        }} />
                      ))}
                      {gItems.length > 6 && (
                        <div style={{
                          width: 36, height: 36, borderRadius: 4,
                          background: PANTRY.paperDeep,
                          display: 'flex', alignItems: 'center', justifyContent: 'center',
                          font: `500 11px/1 ${PANTRY.mono}`, color: PANTRY.inkSoft,
                          marginLeft: -8, boxShadow: `0 0 0 2px ${PANTRY.cardBg}`,
                        }}>+{gItems.length - 6}</div>
                      )}
                    </div>
                    <div style={{
                      flex: 1, font: `400 13px/1.4 ${PANTRY.body}`, color: PANTRY.inkSoft,
                      overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
                    }}>
                      {gItems.slice(0, 4).map(({ item, qty }) => qty > 1 ? `${displayName(item, locale)} ×${qty}` : displayName(item, locale)).join(locale === 'zh' ? '、' : ', ')}{gItems.length > 4 ? '…' : ''}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

// ─────────────────────────── Group composer ───────────────────────────
type GroupComposerProps = {
  initial: Group | null;
  items: Item[];
  onSave: (data: { store: string; date: string; items: { itemId: string; qty: number }[] }) => void;
  onCancel: () => void;
  onComplete: (id: string) => void;
  surface: Surface;
  locale: Locale;
};
function GroupComposer({ initial, items, onSave, onCancel, onComplete, surface, locale }: GroupComposerProps) {
  const isNew = !initial;
  const [store, setStore] = useState<string>(initial?.store || STORES[0]);
  const [date, setDate]   = useState<string>(initial?.date || new Date().toISOString().slice(0, 10));
  const [picked, setPicked] = useState<Map<string, number>>(
    () => new Map((initial?.items || []).map((it) => [it.itemId, it.qty])),
  );
  const [sheetOpen, setSheetOpen] = useState(false);
  const [q, setQ] = useState('');

  const filtered = useMemo(() => {
    const norm = q.trim().toLowerCase();
    return items.filter((it) => {
      if (!norm) return true;
      return (
        it.name.toLowerCase().includes(norm) ||
        (it.nameZh ?? '').toLowerCase().includes(norm)
      );
    });
  }, [items, q]);

  const toggle = (id: string) => {
    const next = new Map(picked);
    if (next.has(id)) next.delete(id); else next.set(id, 1);
    setPicked(next);
  };
  const bumpQty = (id: string, delta: number) => {
    const next = new Map(picked);
    const cur = next.get(id) ?? 1;
    const v = cur + delta;
    if (v < 1) next.delete(id); else next.set(id, v);
    setPicked(next);
  };

  const pickedItems = items.filter((it) => picked.has(it.id));
  const titleStr = `${store} · ${fmtGroupDateShort(date, locale)}`;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
      <div style={{
        padding: surface === 'mobile' ? '20px 18px 14px' : '32px 40px 18px',
        borderBottom: `1px solid ${PANTRY.ruleSoft}`,
      }}>
        <button onClick={onCancel} style={{
          display: 'inline-flex', alignItems: 'center', gap: 6,
          background: 'transparent', border: 'none', cursor: 'pointer',
          font: `500 12px/1 ${PANTRY.body}`, color: PANTRY.inkSoft, padding: 0, marginBottom: 14,
        }}>{I.arrowL}<span>{t('backToLists', locale)}</span></button>

        <div style={{
          font: `500 10px/1 ${PANTRY.mono}`, letterSpacing: '.22em',
          textTransform: 'uppercase', color: PANTRY.inkMute, marginBottom: 8,
        }}>{isNew ? t('composingNew', locale) : t('editingList', locale)}</div>

        <h2 style={{
          font: `400 ${surface === 'mobile' ? 28 : 36}px/1.05 ${PANTRY.display}`,
          color: PANTRY.ink, margin: '0 0 14px', letterSpacing: '-.01em',
        }}>{titleStr}</h2>

        <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
          <Field label={t('fieldStore', locale)}>
            <select value={store} onChange={(e) => setStore(e.target.value)}
              style={{
                font: `500 14px/1 ${PANTRY.body}`, color: PANTRY.ink,
                padding: '10px 12px', borderRadius: 6, border: `1px solid ${PANTRY.rule}`,
                background: PANTRY.cardBg, outline: 'none', appearance: 'none', minWidth: 180,
              }}>
              {STORES.map((s) => <option key={s}>{s}</option>)}
            </select>
          </Field>
          <Field label={t('fieldDate', locale)}>
            <Input type="date" value={date} onChange={(e) => setDate(e.target.value)} style={{ minWidth: 160 }} />
          </Field>
        </div>
      </div>

      <div style={{
        flex: 1, display: 'grid', minHeight: 0,
        gridTemplateColumns: surface === 'mobile' ? '1fr' : '1fr 320px',
      }}>
        <div style={{
          display: 'flex', flexDirection: 'column', minHeight: 0,
          borderRight: surface === 'mobile' ? 'none' : `1px solid ${PANTRY.ruleSoft}`,
        }}>
          <div style={{
            padding: surface === 'mobile' ? '14px 18px' : '14px 40px 14px 40px',
            borderBottom: `1px solid ${PANTRY.ruleSoft}`,
          }}>
            <div style={{
              display: 'flex', alignItems: 'center', gap: 8,
              padding: '8px 12px', borderRadius: 6, background: PANTRY.cardBg,
              border: `1px solid ${PANTRY.rule}`,
            }}>
              <span style={{ color: PANTRY.inkMute }}>{I.search}</span>
              <input value={q} onChange={(e) => setQ(e.target.value)}
                placeholder={t('pickFromCat', locale)}
                style={{ flex: 1, background: 'transparent', border: 'none', outline: 'none',
                  font: `400 14px/1 ${PANTRY.body}`, color: PANTRY.ink }} />
            </div>
          </div>
          <div style={{ flex: 1, overflowY: 'auto',
            padding: surface === 'mobile' ? '14px 14px 20px' : '18px 36px 28px' }}>
            <div style={{
              display: 'grid',
              gridTemplateColumns: surface === 'mobile'
                ? 'repeat(auto-fill, minmax(130px, 1fr))'
                : 'repeat(auto-fill, minmax(150px, 1fr))',
              gap: surface === 'mobile' ? 10 : 14,
            }}>
              {filtered.map((it) => {
                const on = picked.has(it.id);
                const qty = picked.get(it.id) ?? 0;
                return (
                  <div key={it.id} role="button" tabIndex={0} onClick={() => toggle(it.id)}
                    onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggle(it.id); } }}
                    style={{
                      display: 'flex', flexDirection: 'column',
                      textAlign: 'left', cursor: 'pointer',
                      background: on ? PANTRY.paperDeep : PANTRY.cardBg,
                      border: `1.5px solid ${on ? PANTRY.rust : PANTRY.rule}`,
                      borderRadius: 8, padding: 0, overflow: 'hidden',
                      transition: 'border-color .12s, transform .12s, box-shadow .12s',
                      position: 'relative',
                    }}
                    onMouseEnter={(e) => { if (!on) e.currentTarget.style.borderColor = PANTRY.ink; }}
                    onMouseLeave={(e) => { if (!on) e.currentTarget.style.borderColor = PANTRY.rule; }}
                  >
                    <div style={{
                      width: '100%', aspectRatio: '1 / 1',
                      background: `url("${it.img}") center/cover`,
                      borderBottom: `1px solid ${PANTRY.rule}`,
                      position: 'relative',
                    }}>
                      <div style={{
                        position: 'absolute', top: 8, right: 8,
                        width: 24, height: 24, borderRadius: 999,
                        border: `1.5px solid ${on ? PANTRY.rust : 'rgba(42,36,25,.25)'}`,
                        background: on ? PANTRY.rust : 'rgba(251,247,238,.85)',
                        color: PANTRY.paper,
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                        backdropFilter: 'blur(4px)',
                        WebkitBackdropFilter: 'blur(4px)',
                        transition: 'background .12s, border-color .12s',
                      }}>{on && <Icon d="M5 12.5l4.5 4.5L19 7" size={14} stroke={2.4} />}</div>
                    </div>
                    <div style={{ padding: '10px 12px 12px' }}>
                      <div style={{
                        font: `500 14px/1.25 ${PANTRY.body}`, color: PANTRY.ink,
                        overflow: 'hidden', textOverflow: 'ellipsis',
                        display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical',
                        minHeight: 34,
                      }}>{displayName(it, locale)}</div>
                      {on && (
                        <div onClick={(e) => e.stopPropagation()}
                          style={{
                            marginTop: 8, display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                            border: `1px solid ${PANTRY.rule}`, borderRadius: 6, background: PANTRY.cardBg,
                          }}>
                          <button type="button" aria-label="−" onClick={(e) => { e.stopPropagation(); bumpQty(it.id, -1); }}
                            style={{
                              flex: 1, padding: '6px 0', background: 'transparent', border: 'none',
                              cursor: 'pointer', font: `500 14px/1 ${PANTRY.mono}`, color: PANTRY.inkSoft,
                            }}>−</button>
                          <span style={{
                            minWidth: 22, textAlign: 'center',
                            font: `500 13px/1 ${PANTRY.mono}`, color: PANTRY.ink,
                          }}>{qty}</span>
                          <button type="button" aria-label="+" onClick={(e) => { e.stopPropagation(); bumpQty(it.id, +1); }}
                            style={{
                              flex: 1, padding: '6px 0', background: 'transparent', border: 'none',
                              cursor: 'pointer', font: `500 14px/1 ${PANTRY.mono}`, color: PANTRY.inkSoft,
                            }}>+</button>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {surface !== 'mobile' && (
          <div style={{ display: 'flex', flexDirection: 'column', minHeight: 0, background: PANTRY.paperDeep }}>
            <div style={{ padding: '14px 22px', borderBottom: `1px solid ${PANTRY.rule}` }}>
              <div style={{
                font: `500 10px/1 ${PANTRY.mono}`, letterSpacing: '.22em',
                textTransform: 'uppercase', color: PANTRY.inkMute, marginBottom: 6,
              }}>{t('onTheList', locale)}</div>
              <div style={{ font: `400 22px/1 ${PANTRY.display}`, color: PANTRY.ink }}>
                {pickedItems.length} {t(pickedItems.length === 1 ? 'itemSingular' : 'itemPlural', locale)}
              </div>
            </div>
            <div style={{ flex: 1, overflowY: 'auto', padding: '6px 0' }}>
              {pickedItems.length === 0 ? (
                <div style={{
                  padding: 28, color: PANTRY.inkMute, font: `400 13px/1.5 ${PANTRY.body}`,
                  textAlign: 'center',
                }}>{t('tickToBegin', locale)}</div>
              ) : pickedItems.map((it) => {
                const qty = picked.get(it.id) ?? 1;
                return (
                  <div key={it.id} style={{
                    display: 'flex', alignItems: 'center', gap: 10,
                    padding: '8px 22px',
                  }}>
                    <Thumb item={it} size={28} />
                    <div style={{ flex: 1, font: `500 13px/1.2 ${PANTRY.body}`, color: PANTRY.ink, minWidth: 0,
                      overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
                    }}>{displayName(it, locale)}</div>
                    <div style={{
                      display: 'flex', alignItems: 'center',
                      border: `1px solid ${PANTRY.rule}`, borderRadius: 6, background: PANTRY.cardBg,
                    }}>
                      <button type="button" aria-label="−" onClick={() => bumpQty(it.id, -1)} style={{
                        padding: '4px 8px', background: 'transparent', border: 'none',
                        cursor: 'pointer', font: `500 13px/1 ${PANTRY.mono}`, color: PANTRY.inkSoft,
                      }}>−</button>
                      <span style={{
                        minWidth: 18, textAlign: 'center',
                        font: `500 12px/1 ${PANTRY.mono}`, color: PANTRY.ink,
                      }}>{qty}</span>
                      <button type="button" aria-label="+" onClick={() => bumpQty(it.id, +1)} style={{
                        padding: '4px 8px', background: 'transparent', border: 'none',
                        cursor: 'pointer', font: `500 13px/1 ${PANTRY.mono}`, color: PANTRY.inkSoft,
                      }}>+</button>
                    </div>
                    <button onClick={() => toggle(it.id)} style={{
                      background: 'transparent', border: 'none', color: PANTRY.inkMute, cursor: 'pointer', padding: 4,
                    }}>{I.x}</button>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>

      <div style={{
        display: 'flex', gap: 10, alignItems: 'center',
        padding: surface === 'mobile' ? '12px 18px' : '14px 40px',
        borderTop: `1px solid ${PANTRY.ruleSoft}`, background: PANTRY.paper,
      }}>
        <div style={{ marginLeft: 'auto', display: 'flex', gap: 8 }}>
          <Btn onClick={onCancel}>{t('cancel', locale)}</Btn>
          {!isNew && initial && (
            <Btn kind="danger" onClick={() => onComplete(initial.id)}>
              {I.check}<span>{t('markComplete', locale)}</span>
            </Btn>
          )}
          <Btn kind="primary" disabled={pickedItems.length === 0}
            onClick={() => onSave({ store, date, items: [...picked.entries()].map(([itemId, qty]) => ({ itemId, qty })) })}>
            {isNew ? <>{I.plus}<span>{t('saveList', locale)}</span></> : <>{I.check}<span>{t('save', locale)}</span></>}
          </Btn>
        </div>
      </div>

      {surface === 'mobile' && pickedItems.length > 0 && !sheetOpen && (
        <button type="button" onClick={() => setSheetOpen(true)}
          style={{
            position: 'fixed', right: 18, bottom: 80, zIndex: 40,
            display: 'inline-flex', alignItems: 'center', gap: 8,
            padding: '12px 16px', borderRadius: 999,
            border: `1px solid ${PANTRY.rust}`, background: PANTRY.rust, color: PANTRY.paper,
            font: `500 13px/1 ${PANTRY.body}`,
            boxShadow: '0 6px 18px rgba(20,16,10,.28)',
            cursor: 'pointer',
          }}>
          {I.list}
          <span>{pickedItems.length} {t('pickedSuffix', locale)}</span>
        </button>
      )}

      {surface === 'mobile' && sheetOpen && (
        <div onClick={() => setSheetOpen(false)}
          style={{
            position: 'fixed', inset: 0, zIndex: 50,
            background: 'rgba(20,16,10,.45)',
            display: 'flex', alignItems: 'flex-end',
          }}>
          <div onClick={(e) => e.stopPropagation()}
            style={{
              width: '100%', maxHeight: '80vh',
              background: PANTRY.paperDeep,
              borderTopLeftRadius: 14, borderTopRightRadius: 14,
              display: 'flex', flexDirection: 'column',
              boxShadow: '0 -8px 24px rgba(0,0,0,.18)',
            }}>
            <div style={{
              display: 'flex', alignItems: 'center', justifyContent: 'space-between',
              padding: '14px 18px', borderBottom: `1px solid ${PANTRY.rule}`,
            }}>
              <div>
                <div style={{
                  font: `500 10px/1 ${PANTRY.mono}`, letterSpacing: '.22em',
                  textTransform: 'uppercase', color: PANTRY.inkMute, marginBottom: 4,
                }}>{t('onTheList', locale)}</div>
                <div style={{ font: `400 20px/1 ${PANTRY.display}`, color: PANTRY.ink }}>
                  {pickedItems.length} {t(pickedItems.length === 1 ? 'itemSingular' : 'itemPlural', locale)}
                </div>
              </div>
              <button type="button" onClick={() => setSheetOpen(false)}
                style={{
                  background: 'transparent', border: 'none', cursor: 'pointer',
                  color: PANTRY.inkSoft, padding: 6,
                }}>{I.x}</button>
            </div>
            <div style={{ flex: 1, overflowY: 'auto', padding: '6px 0' }}>
              {pickedItems.length === 0 ? (
                <div style={{
                  padding: 28, color: PANTRY.inkMute, font: `400 13px/1.5 ${PANTRY.body}`,
                  textAlign: 'center',
                }}>{t('tickToBegin', locale)}</div>
              ) : pickedItems.map((it) => {
                const qty = picked.get(it.id) ?? 1;
                return (
                  <div key={it.id} style={{
                    display: 'flex', alignItems: 'center', gap: 10,
                    padding: '10px 18px',
                  }}>
                    <Thumb item={it} size={32} />
                    <div style={{ flex: 1, font: `500 14px/1.2 ${PANTRY.body}`, color: PANTRY.ink, minWidth: 0,
                      overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
                    }}>{displayName(it, locale)}</div>
                    <div style={{
                      display: 'flex', alignItems: 'center',
                      border: `1px solid ${PANTRY.rule}`, borderRadius: 6, background: PANTRY.cardBg,
                    }}>
                      <button type="button" aria-label="−" onClick={() => bumpQty(it.id, -1)} style={{
                        padding: '6px 10px', background: 'transparent', border: 'none',
                        cursor: 'pointer', font: `500 14px/1 ${PANTRY.mono}`, color: PANTRY.inkSoft,
                      }}>−</button>
                      <span style={{
                        minWidth: 20, textAlign: 'center',
                        font: `500 13px/1 ${PANTRY.mono}`, color: PANTRY.ink,
                      }}>{qty}</span>
                      <button type="button" aria-label="+" onClick={() => bumpQty(it.id, +1)} style={{
                        padding: '6px 10px', background: 'transparent', border: 'none',
                        cursor: 'pointer', font: `500 14px/1 ${PANTRY.mono}`, color: PANTRY.inkSoft,
                      }}>+</button>
                    </div>
                    <button onClick={() => toggle(it.id)} style={{
                      background: 'transparent', border: 'none', color: PANTRY.inkMute, cursor: 'pointer', padding: 6,
                    }}>{I.x}</button>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ─────────────────────────── Shell ───────────────────────────
export type PantryAppProps = {
  items: Item[];
  groups: Group[];
  recipients: Recipient[];
  surface?: Surface;
  initialView?: View;
  initialGroup?: Partial<Group> | null;
};

export default function PantryApp({
  items,
  groups,
  recipients,
  surface: surfaceProp,
  initialView = 'groups',
  initialGroup = null,
}: PantryAppProps) {
  const [view, setView]     = useState<View>(initialView);
  const [q, setQ]           = useState('');
  const [editingItem, setEditingItem] = useState<Item | Record<string, never> | null>(null);
  const [activeGroup, setActiveGroup] = useState<Partial<Group> | null>(initialGroup);
  const [completing, setCompleting] = useState<string | null>(null);
  const [locale, setLocaleState] = useState<Locale>('en');
  const [, startTransition] = useTransition();

  useEffect(() => {
    const stored = typeof window !== 'undefined' ? window.localStorage.getItem('locale') : null;
    if (stored === 'en' || stored === 'zh') setLocaleState(stored);
  }, []);
  const setLocale = (l: Locale) => {
    setLocaleState(l);
    try { window.localStorage.setItem('locale', l); } catch {}
  };

  // Auto-detect surface from viewport when not forced via prop
  const [autoSurface, setAutoSurface] = useState<Surface>('desktop');
  useEffect(() => {
    if (surfaceProp) return;
    const mq = window.matchMedia('(max-width: 768px)');
    const update = () => setAutoSurface(mq.matches ? 'mobile' : 'desktop');
    update();
    mq.addEventListener('change', update);
    return () => mq.removeEventListener('change', update);
  }, [surfaceProp]);
  const surface: Surface = surfaceProp ?? autoSurface;

  const editingExisting = editingItem && 'id' in editingItem && editingItem.id ? (editingItem as Item) : null;
  const composingExisting = activeGroup && 'id' in activeGroup && activeGroup.id ? (activeGroup as Group) : null;

  const handleSaveItem = (data: { name: string; nameZh: string | null; image: string | null }) => {
    const target = editingExisting;
    setEditingItem(null);
    startTransition(async () => {
      if (target) await updateItem(target.id, data);
      else await createItem(data);
    });
  };
  const handleDeleteItem = () => {
    if (!editingExisting) return;
    const id = editingExisting.id;
    setEditingItem(null);
    startTransition(async () => {
      await deleteItem(id);
    });
  };
  const handleSaveGroup = (data: { store: string; date: string; items: { itemId: string; qty: number }[] }) => {
    const target = composingExisting;
    setActiveGroup(null);
    setView('groups');
    startTransition(async () => {
      if (target) await updateGroup(target.id, data);
      else await createGroup(data);
    });
  };
  const handleComplete = (id: string) => {
    setCompleting(id);
    setTimeout(() => {
      setCompleting(null);
      setActiveGroup(null);
      setView('groups');
      startTransition(async () => {
        await completeGroup(id);
      });
    }, 380);
  };

  const NavItem = ({ id, label, icon, badge }: { id: View; label: string; icon: ReactNode; badge?: number }) => {
    const on = view === id && !editingItem && !activeGroup;
    return (
      <button onClick={() => { setView(id); setEditingItem(null); setActiveGroup(null); }}
        style={{
          display: 'flex', alignItems: 'center', gap: 10,
          padding: surface === 'mobile' ? '8px 14px' : '10px 14px',
          borderRadius: 6, background: on ? PANTRY.paper : 'transparent',
          border: `1px solid ${on ? PANTRY.rule : 'transparent'}`,
          color: on ? PANTRY.ink : PANTRY.inkSoft,
          font: `500 14px/1 ${PANTRY.body}`,
          cursor: 'pointer', textAlign: 'left',
          width: surface === 'mobile' ? 'auto' : '100%',
        }}>
        {icon}
        <span>{label}</span>
        {badge !== undefined && (
          <span style={{
            marginLeft: 'auto',
            font: `500 11px/1 ${PANTRY.mono}`, color: PANTRY.inkMute,
          }}>{badge}</span>
        )}
      </button>
    );
  };

  const main = editingItem !== null ? (
    <ItemEditor surface={surface} locale={locale} item={editingExisting}
      onSave={handleSaveItem} onCancel={() => setEditingItem(null)}
      onDelete={handleDeleteItem} />
  ) : activeGroup !== null ? (
    <GroupComposer surface={surface} locale={locale} initial={composingExisting}
      items={items}
      onSave={handleSaveGroup} onCancel={() => setActiveGroup(null)}
      onComplete={handleComplete} />
  ) : view === 'catalogue' ? (
    <Catalogue surface={surface} locale={locale} items={items} q={q} setQ={setQ}
      onOpen={(it) => setEditingItem(it)} onAdd={() => setEditingItem({})} />
  ) : view === 'recipients' ? (
    <RecipientsView surface={surface} locale={locale} recipients={recipients}
      onBack={() => setView('groups')} />
  ) : (
    <GroupsList surface={surface} locale={locale} groups={groups} items={items}
      recipients={recipients}
      onOpen={(g) => setActiveGroup(g)}
      onCompose={() => setActiveGroup({})}
      onComplete={handleComplete}
      onManageRecipients={() => setView('recipients')} />
  );

  if (surface === 'mobile') {
    return (
      <div style={{
        width: '100%', height: '100%', minHeight: '100dvh',
        background: PANTRY.paper, color: PANTRY.ink,
        display: 'flex', flexDirection: 'column',
        fontFamily: PANTRY.body, position: 'relative',
      }}>
        <LocaleToggle locale={locale} setLocale={setLocale}
          style={{ position: 'absolute', top: 14, right: 14, zIndex: 5 }} />
        <div style={{ flex: 1, minHeight: 0, overflow: 'hidden' }}>{main}</div>
        {!editingItem && !activeGroup && (
          <div style={{
            display: 'flex', justifyContent: 'space-around',
            padding: '8px 16px 26px',
            borderTop: `1px solid ${PANTRY.ruleSoft}`,
            background: PANTRY.paperDeep,
          }}>
            <NavItem id="groups" label={t('navListsShort', locale)} icon={I.cart} badge={groups.filter((g) => !g.completed).length} />
            <NavItem id="catalogue" label={t('navCatShort', locale)} icon={I.book} badge={items.length} />
          </div>
        )}
      </div>
    );
  }

  return (
    <div style={{
      width: '100%', height: '100dvh',
      background: PANTRY.paper, color: PANTRY.ink,
      display: 'flex',
      fontFamily: PANTRY.body,
    }}>
      <aside style={{
        width: 220, borderRight: `1px solid ${PANTRY.ruleSoft}`,
        padding: '28px 16px', display: 'flex', flexDirection: 'column', gap: 6,
        background: PANTRY.paperDeep,
      }}>
        <div style={{ padding: '0 8px 24px', display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 8 }}>
          <div>
            <div style={{
              font: `500 22px/1 ${PANTRY.display}`, color: PANTRY.ink, letterSpacing: '-.01em',
            }}>Pantry</div>
            <div style={{
              font: `400 11px/1 ${PANTRY.mono}`, color: PANTRY.inkMute,
              letterSpacing: '.18em', textTransform: 'uppercase', marginTop: 6,
            }}>est. 2026</div>
          </div>
          <LocaleToggle locale={locale} setLocale={setLocale} />
        </div>
        <NavItem id="groups" label={t('navLists', locale)} icon={I.cart} badge={groups.filter((g) => !g.completed).length} />
        <NavItem id="catalogue" label={t('navCatalogue', locale)} icon={I.book} badge={items.length} />
        <NavItem id="recipients" label={locale === 'zh' ? '收件人' : 'Recipients'} icon={I.user} badge={recipients.length} />
        <div style={{ flex: 1 }} />
        <div style={{
          padding: '10px 8px', font: `400 11px/1.5 ${PANTRY.body}`, color: PANTRY.inkMute,
          borderTop: `1px solid ${PANTRY.rule}`,
        }}>
          {t('sidebarFootnote', locale)}
        </div>
      </aside>
      <main style={{ flex: 1, minWidth: 0, position: 'relative' }}>
        {main}
        {completing && (
          <div style={{
            position: 'absolute', inset: 0, background: 'rgba(246,241,231,.92)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            animation: 'pantry-fadein .25s ease',
            zIndex: 50,
          }}>
            <div style={{
              width: 84, height: 84, borderRadius: 999, background: PANTRY.rust,
              color: PANTRY.paper, display: 'flex', alignItems: 'center', justifyContent: 'center',
              animation: 'pantry-pop .42s cubic-bezier(.2,1.6,.4,1)',
            }}>
              <Icon d="M5 12.5l4.5 4.5L19 7" size={40} stroke={2.4} />
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
