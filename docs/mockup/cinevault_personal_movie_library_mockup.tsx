import React, { useState, useMemo, useEffect, useRef, useCallback } from 'react';
import { createPortal } from 'react-dom';
import {
  Search,
  Plus,
  Dices,
  Smartphone,
  Tablet,
  Monitor,
  Table as TableIcon,
  LayoutGrid,
  Download,
  Star,
  Heart,
  CheckCircle2,
  Edit3,
  Trash2,
  X,
  ChevronRight,
  ChevronLeft,
  ChevronDown,
  UploadCloud,
  FileSpreadsheet,
  ArrowRight,
  ArrowLeft,
  ArrowUp,
  ArrowDown,
  ArrowUpDown,
  Filter,
  Sparkles,
  HardDrive,
  Receipt,
  Settings as SettingsIcon,
  Palette,
  LogOut,
  Bookmark,
  FolderKanban,
  BarChart3,
  Check,
  Film,
  Calendar,
  TrendingUp,
  Columns,
  SlidersHorizontal,
  RotateCcw,
  Compass,
  DownloadCloud,
} from 'lucide-react';

// ============================================================================
// 1. GLOBAL THEME: LIGHTER WARM BROWN + AIRY CREAM + BABY BLUE FOR ACTIONS
// ============================================================================

const GLOBAL_THEME_CSS = `
:root {
  /* Airy Cream Surfaces (~70%) */
  --bg-canvas: #FDFBF7;
  --bg-surface: #FFFFFF;
  --bg-warm: #F6F0E8;
  --border: #EAE0D5;
  --border-strong: #DCD0C0;

  /* Lighter Warm Brown / Caramel / Mocha (~20%) */
  --text-primary: #4A3728;
  --text-secondary: #8A7362;
  --brand-caramel: #A67B5B;
  --brand-mocha: #8C6245;
  --brown-soft-bg: #F3E9DE;
  --brown-soft-text: #7A563C;

  /* Baby Blue — Primary Actions & Interactive States (~10%) */
  --action-blue: #5AA9E6;
  --action-blue-hover: #4294D4;
  --action-blue-soft: #EAF5FD;
  --action-blue-text: #2B6EA6;
  --action-blue-border: #B8DCF7;
  --action-blue-ring: rgba(90, 169, 230, 0.35);

  /* Semantic Status (Soft & Harmonious) */
  --success-bg: #E7F6EC;
  --success-text: #2E7D4F;
  --warning-bg: #FEF5E6;
  --warning-text: #B46917;
  --danger-bg: #FDECEC;
  --danger-text: #C0392B;
}

* {
  scrollbar-width: thin;
  scrollbar-color: #D8C9B8 transparent;
}
*::-webkit-scrollbar {
  width: 7px;
  height: 7px;
}
*::-webkit-scrollbar-track {
  background: transparent;
}
*::-webkit-scrollbar-thumb {
  background-color: #D8C9B8;
  border-radius: 9999px;
  border: 1.5px solid transparent;
  background-clip: content-box;
}
*::-webkit-scrollbar-thumb:hover {
  background-color: #A67B5B;
}
*::-webkit-scrollbar-button {
  display: none;
  width: 0;
  height: 0;
}
`;

// ============================================================================
// 2. MINIMALIST CINEVAULT SVG LOGO (CARAMEL BROWN + CREAM + BABY BLUE DOT)
// ============================================================================

const CineVaultLogo = ({ variant = 'horizontal', size = 28, className = '' }) => {
  const mark = (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="shrink-0"
    >
      <rect
        x="2"
        y="2"
        width="28"
        height="28"
        rx="8.5"
        fill={variant === 'monochrome' ? '#4A3728' : '#9A6F4F'}
      />
      <circle
        cx="16"
        cy="16"
        r="8.25"
        stroke="#FDFBF7"
        strokeWidth="2.1"
        strokeDasharray="35 8"
        strokeLinecap="round"
      />
      <circle
        cx="16"
        cy="16"
        r="3"
        fill={variant === 'monochrome' ? '#FDFBF7' : '#5AA9E6'}
      />
      <circle cx="23.4" cy="8.6" r="1.25" fill="#FDFBF7" fillOpacity="0.85" />
    </svg>
  );

  if (variant === 'icon' || variant === 'monochrome') {
    return <div className={`inline-flex items-center ${className}`}>{mark}</div>;
  }

  return (
    <div className={`inline-flex items-center gap-2.5 select-none ${className}`}>
      {mark}
      <span className="font-semibold text-[15px] tracking-tight text-[#4A3728]">
        CineVault
      </span>
    </div>
  );
};

// ============================================================================
// 3. UTILITIES & PORTAL POSITIONING HOOKS
// ============================================================================

const normalizeText = (str = '') =>
  String(str)
    .toLowerCase()
    .replace(/đ/g, 'd')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();

const formatVND = (amount) => {
  if (amount === null || amount === undefined || amount === '') return '—';
  const num = Number(amount);
  if (Number.isNaN(num)) return '—';
  return `${num.toLocaleString('vi-VN')} ₫`;
};

const formatSize = (gb) => {
  if (gb === null || gb === undefined || gb === '') return '—';
  const num = Number(gb);
  if (Number.isNaN(num)) return '—';
  if (num >= 1000) return `${(num / 1000).toFixed(2)} TB`;
  return `${num.toFixed(1)} GB`;
};

const compareCatalogNumbers = (a = '', b = '') => {
  const sa = String(a || '').trim();
  const sb = String(b || '').trim();
  if (/^\d+$/.test(sa) && /^\d+$/.test(sb)) {
    const diff = parseInt(sa, 10) - parseInt(sb, 10);
    if (diff !== 0) return diff;
  }
  return sa.localeCompare(sb);
};

function usePopoverPosition(triggerRef, isOpen, popoverWidth = 220, popoverHeight = 260, align = 'left') {
  const [coords, setCoords] = useState({ top: 0, left: 0, width: popoverWidth, ready: false });

  const update = useCallback(() => {
    if (!triggerRef.current || !isOpen) return;
    const rect = triggerRef.current.getBoundingClientRect();
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const gap = 6;
    const margin = 12;

    const effWidth = Math.max(popoverWidth, rect.width);
    const spaceBelow = vh - rect.bottom - margin;
    const spaceAbove = rect.top - margin;

    let top = rect.bottom + gap;
    if (spaceBelow < popoverHeight && spaceAbove > spaceBelow) {
      top = Math.max(margin, rect.top - Math.min(popoverHeight, spaceAbove) - gap);
    }

    let left = align === 'right' ? rect.right - effWidth : rect.left;
    if (left + effWidth > vw - margin) left = vw - effWidth - margin;
    if (left < margin) left = margin;

    setCoords({ top, left, width: effWidth, ready: true });
  }, [triggerRef, isOpen, popoverWidth, popoverHeight, align]);

  useEffect(() => {
    if (!isOpen) return;
    update();
    window.addEventListener('resize', update);
    window.addEventListener('scroll', update, true);
    return () => {
      window.removeEventListener('resize', update);
      window.removeEventListener('scroll', update, true);
    };
  }, [isOpen, update]);

  return coords;
}

function usePortalDismiss(isOpen, triggerRef, popoverRef, onClose) {
  useEffect(() => {
    if (!isOpen) return;
    const onMouseDown = (e) => {
      if (triggerRef.current?.contains(e.target)) return;
      if (popoverRef.current?.contains(e.target)) return;
      onClose();
    };
    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('mousedown', onMouseDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onMouseDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [isOpen, triggerRef, popoverRef, onClose]);
}

// ============================================================================
// 4. REUSABLE, CUSTOMIZABLE UI DESIGN SYSTEM (100% CUSTOM, PORTAL-BASED)
// ============================================================================

const Button = ({
  children,
  variant = 'secondary',
  size = 'md',
  className = '',
  disabled = false,
  onClick,
  type = 'button',
  title,
}) => {
  const base =
    'inline-flex items-center justify-center gap-1.5 font-medium rounded-lg transition-all duration-150 focus:outline-none focus:ring-2 focus:ring-[#5AA9E6]/35 disabled:opacity-45 disabled:pointer-events-none select-none cursor-pointer whitespace-nowrap';
  const variants = {
    primary: 'bg-[#5AA9E6] text-white hover:bg-[#4294D4] shadow-[0_1px_2px_rgba(43,110,166,0.22)]',
    secondary: 'bg-white text-[#4A3728] border border-[#EAE0D5] hover:bg-[#F6F0E8] hover:border-[#DCD0C0]',
    soft: 'bg-[#EAF5FD] text-[#2B6EA6] border border-[#B8DCF7] hover:bg-[#DCEEFB]',
    ghost: 'bg-transparent text-[#8A7362] hover:bg-[#F6F0E8] hover:text-[#4A3728]',
    danger: 'bg-[#FDECEC] text-[#C0392B] border border-[#F5C6C6] hover:bg-[#FADADA]',
  };
  const sizes = {
    sm: 'text-xs px-3 h-8',
    md: 'text-sm px-3.5 h-9',
    lg: 'text-sm px-4 h-10',
  };
  return (
    <button
      type={type}
      title={title}
      disabled={disabled}
      onClick={onClick}
      className={`${base} ${variants[variant] || variants.secondary} ${sizes[size] || sizes.md} ${className}`}
    >
      {children}
    </button>
  );
};

const Badge = ({ children, variant = 'cream', className = '' }) => {
  const styles = {
    cream: 'bg-[#F6F0E8] text-[#8A7362] border-[#EAE0D5]',
    brown: 'bg-[#F3E9DE] text-[#7A563C] border-[#E4D3BF]',
    blue: 'bg-[#EAF5FD] text-[#2B6EA6] border-[#B8DCF7]',
    success: 'bg-[#E7F6EC] text-[#2E7D4F] border-[#C5E8D0]',
    warning: 'bg-[#FEF5E6] text-[#B46917] border-[#F5DCB1]',
    danger: 'bg-[#FDECEC] text-[#C0392B] border-[#F5C6C6]',
  };
  return (
    <span
      className={`inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-medium rounded-md border whitespace-nowrap ${
        styles[variant] || styles.cream
      } ${className}`}
    >
      {children}
    </span>
  );
};

const Card = ({ children, className = '', onClick }) => (
  <div
    onClick={onClick}
    className={`bg-white border border-[#EAE0D5] rounded-xl shadow-[0_1px_2px_rgba(74,55,40,0.03)] ${className}`}
  >
    {children}
  </div>
);

const Label = ({ children, required = false, className = '' }) => (
  <label className={`block text-xs font-medium text-[#8A7362] mb-1.5 ${className}`}>
    {children}
    {required && <span className="text-[#C0392B] ml-0.5">*</span>}
  </label>
);

const CustomInput = ({
  leftIcon: LeftIcon,
  clearable = false,
  onClear,
  error,
  className = '',
  inputClassName = '',
  value,
  onChange,
  ...props
}) => (
  <div className={className}>
    <div className="relative flex items-center">
      {LeftIcon && <LeftIcon className="w-4 h-4 text-[#8A7362] absolute left-3 pointer-events-none" />}
      <input
        value={value}
        onChange={onChange}
        className={`w-full h-9 text-sm bg-white text-[#4A3728] placeholder-[#8A7362]/70 border rounded-lg focus:outline-none focus:ring-2 transition-colors ${
          error
            ? 'border-[#C0392B] focus:ring-[#C0392B]/20'
            : 'border-[#EAE0D5] hover:border-[#DCD0C0] focus:border-[#5AA9E6] focus:ring-[#5AA9E6]/35'
        } ${LeftIcon ? 'pl-9' : 'px-3'} ${clearable && value ? 'pr-8' : 'pr-3'} ${inputClassName}`}
        {...props}
      />
      {clearable && value && (
        <button
          type="button"
          onClick={onClear}
          className="absolute right-2.5 p-0.5 rounded text-[#8A7362] hover:text-[#4A3728] cursor-pointer"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      )}
    </div>
    {error && <p className="text-[11px] text-[#C0392B] mt-1">{error}</p>}
  </div>
);

const CustomSelect = ({
  options = [],
  value,
  onChange,
  placeholder = 'Select...',
  searchable = false,
  size = 'md',
  className = '',
  align = 'left',
}) => {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const triggerRef = useRef(null);
  const popoverRef = useRef(null);

  const coords = usePopoverPosition(triggerRef, open, 180, 240, align);
  usePortalDismiss(open, triggerRef, popoverRef, () => setOpen(false));

  const selected = options.find((o) => String(o.value) === String(value));
  const filtered = useMemo(() => {
    if (!searchable || !query.trim()) return options;
    const q = normalizeText(query);
    return options.filter((o) => normalizeText(o.label).includes(q));
  }, [options, searchable, query]);

  const hClass = size === 'sm' ? 'h-8 text-xs px-2.5' : 'h-9 text-sm px-3';

  return (
    <div className={`relative ${className}`}>
      <button
        ref={triggerRef}
        type="button"
        onClick={() => {
          setOpen((v) => !v);
          setQuery('');
        }}
        className={`w-full ${hClass} bg-white text-[#4A3728] border border-[#EAE0D5] rounded-lg flex items-center justify-between gap-2 hover:border-[#DCD0C0] focus:outline-none focus:border-[#5AA9E6] focus:ring-2 focus:ring-[#5AA9E6]/35 transition-colors cursor-pointer`}
      >
        <span className="flex items-center gap-2 truncate">
          {selected?.dot && (
            <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: selected.dot }} />
          )}
          <span className={selected ? 'truncate' : 'text-[#8A7362] truncate'}>
            {selected ? selected.label : placeholder}
          </span>
        </span>
        <ChevronDown
          className={`w-3.5 h-3.5 text-[#8A7362] shrink-0 transition-transform ${open ? 'rotate-180' : ''}`}
        />
      </button>

      {open &&
        coords.ready &&
        createPortal(
          <div
            ref={popoverRef}
            style={{
              position: 'fixed',
              top: coords.top,
              left: coords.left,
              minWidth: coords.width,
              maxWidth: 300,
              zIndex: 9999,
            }}
            className="bg-white border border-[#EAE0D5] rounded-xl shadow-[0_12px_32px_rgba(74,55,40,0.12)] py-1.5 overflow-hidden"
          >
            {searchable && (
              <div className="px-2 pb-1.5 mb-1 border-b border-[#F6F0E8]">
                <input
                  autoFocus
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Filter options..."
                  className="w-full h-7 px-2.5 text-xs bg-[#FDFBF7] text-[#4A3728] placeholder-[#8A7362] border border-[#EAE0D5] rounded-md focus:outline-none focus:border-[#5AA9E6]"
                />
              </div>
            )}
            <div className="max-h-52 overflow-y-auto py-0.5">
              {filtered.length === 0 ? (
                <div className="px-3 py-2 text-xs text-[#8A7362]">No options found</div>
              ) : (
                filtered.map((opt) => {
                  const isSelected = String(opt.value) === String(value);
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => {
                        onChange(opt.value);
                        setOpen(false);
                      }}
                      className={`w-full text-left px-3 py-1.5 text-xs flex items-center justify-between gap-3 transition-colors cursor-pointer ${
                        isSelected
                          ? 'bg-[#EAF5FD] text-[#2B6EA6] font-semibold'
                          : 'text-[#4A3728] hover:bg-[#F6F0E8]'
                      }`}
                    >
                      <span className="flex items-center gap-2 truncate">
                        {opt.dot && (
                          <span
                            className="w-2 h-2 rounded-full shrink-0"
                            style={{ backgroundColor: opt.dot }}
                          />
                        )}
                        <span className="truncate">{opt.label}</span>
                      </span>
                      {isSelected && <Check className="w-3.5 h-3.5 text-[#5AA9E6] shrink-0" />}
                    </button>
                  );
                })
              )}
            </div>
          </div>,
          document.body
        )}
    </div>
  );
};

const CustomDatePicker = ({ value, onChange, placeholder = 'Pick a date', className = '' }) => {
  const [open, setOpen] = useState(false);
  const triggerRef = useRef(null);
  const popoverRef = useRef(null);

  const coords = usePopoverPosition(triggerRef, open, 272, 310, 'left');
  usePortalDismiss(open, triggerRef, popoverRef, () => setOpen(false));

  const parsed = value ? new Date(`${value}T00:00:00`) : new Date(2026, 10, 30);
  const [viewYear, setViewYear] = useState(parsed.getFullYear());
  const [viewMonth, setViewMonth] = useState(parsed.getMonth());

  const monthNames = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December',
  ];

  const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
  const firstDay = new Date(viewYear, viewMonth, 1).getDay();
  const formatISO = (y, m, d) =>
    `${y}-${String(m + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;

  return (
    <div className={`relative ${className}`}>
      <button
        ref={triggerRef}
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="w-full h-9 px-3 text-sm bg-white text-[#4A3728] border border-[#EAE0D5] rounded-lg flex items-center justify-between gap-2 hover:border-[#DCD0C0] focus:outline-none focus:border-[#5AA9E6] focus:ring-2 focus:ring-[#5AA9E6]/35 transition-colors cursor-pointer"
      >
        <span className="flex items-center gap-2 font-mono text-xs">
          <Calendar className="w-3.5 h-3.5 text-[#8A7362]" />
          <span className={value ? 'text-[#4A3728]' : 'text-[#8A7362] font-sans'}>
            {value || placeholder}
          </span>
        </span>
        <ChevronDown className="w-3.5 h-3.5 text-[#8A7362]" />
      </button>

      {open &&
        coords.ready &&
        createPortal(
          <div
            ref={popoverRef}
            style={{
              position: 'fixed',
              top: coords.top,
              left: coords.left,
              width: 272,
              zIndex: 9999,
            }}
            className="bg-white border border-[#EAE0D5] rounded-xl shadow-[0_12px_32px_rgba(74,55,40,0.14)] p-3.5"
          >
            <div className="flex items-center justify-between mb-3">
              <button
                type="button"
                onClick={() =>
                  viewMonth === 0
                    ? (setViewMonth(11), setViewYear((y) => y - 1))
                    : setViewMonth((m) => m - 1)
                }
                className="p-1 rounded-md hover:bg-[#F6F0E8] text-[#8A7362] cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <span className="text-xs font-semibold text-[#4A3728]">
                {monthNames[viewMonth]} {viewYear}
              </span>
              <button
                type="button"
                onClick={() =>
                  viewMonth === 11
                    ? (setViewMonth(0), setViewYear((y) => y + 1))
                    : setViewMonth((m) => m + 1)
                }
                className="p-1 rounded-md hover:bg-[#F6F0E8] text-[#8A7362] cursor-pointer"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-7 gap-0.5 text-center mb-1">
              {['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'].map((d) => (
                <span key={d} className="text-[10px] font-semibold text-[#8A7362] py-1">
                  {d}
                </span>
              ))}
            </div>

            <div className="grid grid-cols-7 gap-1">
              {Array.from({ length: firstDay }).map((_, i) => (
                <div key={`e-${i}`} />
              ))}
              {Array.from({ length: daysInMonth }).map((_, idx) => {
                const day = idx + 1;
                const iso = formatISO(viewYear, viewMonth, day);
                const isSelected = value === iso;
                const isToday = iso === '2026-11-30';
                return (
                  <button
                    key={day}
                    type="button"
                    onClick={() => {
                      onChange(iso);
                      setOpen(false);
                    }}
                    className={`h-7 w-7 mx-auto rounded-lg text-xs font-mono transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-[#5AA9E6] text-white font-semibold shadow-xs'
                        : isToday
                        ? 'bg-[#EAF5FD] text-[#2B6EA6] font-semibold border border-[#B8DCF7]'
                        : 'text-[#4A3728] hover:bg-[#F6F0E8]'
                    }`}
                  >
                    {day}
                  </button>
                );
              })}
            </div>

            <div className="flex items-center justify-between mt-3 pt-2.5 border-t border-[#F6F0E8]">
              <div className="flex gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    onChange('2026-11-30');
                    setOpen(false);
                  }}
                  className="text-[11px] px-2 py-1 rounded-md bg-[#EAF5FD] text-[#2B6EA6] font-medium hover:bg-[#DCEEFB] cursor-pointer"
                >
                  Today
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onChange('2026-11-29');
                    setOpen(false);
                  }}
                  className="text-[11px] px-2 py-1 rounded-md bg-[#F6F0E8] text-[#8A7362] hover:bg-[#EAE0D5] cursor-pointer"
                >
                  Yesterday
                </button>
              </div>
              <button
                type="button"
                onClick={() => {
                  onChange('');
                  setOpen(false);
                }}
                className="text-[11px] px-1.5 py-1 text-[#8A7362] hover:text-[#C0392B] cursor-pointer"
              >
                Clear
              </button>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
};

const CustomDropdownMenu = ({ trigger, items = [], header, align = 'right' }) => {
  const [open, setOpen] = useState(false);
  const triggerRef = useRef(null);
  const popoverRef = useRef(null);

  const coords = usePopoverPosition(triggerRef, open, 224, 220, align);
  usePortalDismiss(open, triggerRef, popoverRef, () => setOpen(false));

  return (
    <div ref={triggerRef} className="inline-flex">
      <div onClick={() => setOpen((v) => !v)}>{trigger}</div>
      {open &&
        coords.ready &&
        createPortal(
          <div
            ref={popoverRef}
            style={{
              position: 'fixed',
              top: coords.top,
              left: coords.left,
              width: 224,
              zIndex: 9999,
            }}
            className="bg-white border border-[#EAE0D5] rounded-xl shadow-[0_12px_32px_rgba(74,55,40,0.12)] py-1.5"
          >
            {header && <div className="px-3.5 py-2 border-b border-[#F6F0E8]">{header}</div>}
            {items.map((item, idx) =>
              item.divider ? (
                <div key={`div-${idx}`} className="my-1 border-t border-[#F6F0E8]" />
              ) : (
                <button
                  key={item.label}
                  type="button"
                  onClick={() => {
                    setOpen(false);
                    item.onClick?.();
                  }}
                  className={`w-full text-left px-3.5 py-2 text-xs flex items-center gap-2.5 transition-colors cursor-pointer ${
                    item.danger
                      ? 'text-[#C0392B] hover:bg-[#FDECEC]'
                      : 'text-[#4A3728] hover:bg-[#F6F0E8]'
                  }`}
                >
                  {item.icon && <item.icon className="w-3.5 h-3.5 opacity-80" />}
                  <span>{item.label}</span>
                </button>
              )
            )}
          </div>,
          document.body
        )}
    </div>
  );
};

const CustomPagination = ({
  totalItems,
  page,
  pageSize,
  onPageChange,
  onPageSizeChange,
  pageSizeOptions = [20, 50, 100],
}) => {
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  const safePage = Math.min(page, totalPages);
  const start = totalItems === 0 ? 0 : (safePage - 1) * pageSize + 1;
  const end = Math.min(safePage * pageSize, totalItems);

  const getPageNumbers = () => {
    if (totalPages <= 5) return Array.from({ length: totalPages }, (_, i) => i + 1);
    if (safePage <= 3) return [1, 2, 3, 4, '...', totalPages];
    if (safePage >= totalPages - 2)
      return [1, '...', totalPages - 3, totalPages - 2, totalPages - 1, totalPages];
    return [1, '...', safePage - 1, safePage, safePage + 1, '...', totalPages];
  };

  return (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-3 border-t border-[#EAE0D5]">
      <div className="flex flex-wrap items-center gap-3 text-xs text-[#8A7362]">
        <span>
          Showing <span className="font-mono font-semibold text-[#4A3728]">{start}–{end}</span> of{' '}
          <span className="font-mono font-semibold text-[#4A3728]">{totalItems}</span>
        </span>
        <div className="flex items-center gap-1.5">
          <span>Rows/page:</span>
          <CustomSelect
            size="sm"
            className="w-20"
            value={pageSize}
            onChange={(val) => {
              onPageSizeChange(Number(val));
              onPageChange(1);
            }}
            options={pageSizeOptions.map((n) => ({ value: n, label: String(n) }))}
          />
        </div>
      </div>

      <div className="flex items-center gap-1">
        <Button
          variant="secondary"
          size="sm"
          disabled={safePage <= 1}
          onClick={() => onPageChange(safePage - 1)}
        >
          <ChevronLeft className="w-3.5 h-3.5" /> Prev
        </Button>
        {getPageNumbers().map((p, i) =>
          p === '...' ? (
            <span key={`el-${i}`} className="px-1.5 text-xs text-[#8A7362]">
              …
            </span>
          ) : (
            <button
              key={p}
              type="button"
              onClick={() => onPageChange(p)}
              className={`min-w-[30px] h-8 px-2 rounded-lg text-xs font-mono transition-colors cursor-pointer ${
                p === safePage
                  ? 'bg-[#5AA9E6] text-white font-semibold shadow-xs'
                  : 'text-[#8A7362] hover:bg-[#F6F0E8] hover:text-[#4A3728]'
              }`}
            >
              {p}
            </button>
          )
        )}
        <Button
          variant="secondary"
          size="sm"
          disabled={safePage >= totalPages}
          onClick={() => onPageChange(safePage + 1)}
        >
          Next <ChevronRight className="w-3.5 h-3.5" />
        </Button>
      </div>
    </div>
  );
};

const Modal = ({ open, onClose, title, subtitle, footer, children, maxWidth = 'max-w-2xl' }) => {
  useEffect(() => {
    if (!open) return;
    const h = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', h);
    return () => window.removeEventListener('keydown', h);
  }, [open, onClose]);

  if (!open) return null;

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-[#4A3728]/30 backdrop-blur-[2px]">
      <div
        className={`w-full mx-2 sm:mx-auto ${maxWidth} bg-white border border-[#EAE0D5] rounded-2xl shadow-2xl flex flex-col max-h-[88vh] overflow-hidden`}
      >
        <div className="shrink-0 flex items-start justify-between px-5 sm:px-6 py-4 border-b border-[#EAE0D5]">
          <div>
            <h3 className="text-base font-semibold text-[#4A3728]">{title}</h3>
            {subtitle && <p className="text-xs text-[#8A7362] mt-0.5">{subtitle}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-[#8A7362] hover:bg-[#F6F0E8] hover:text-[#4A3728] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto max-h-[75vh] px-5 sm:px-6 py-5">{children}</div>

        {footer && (
          <div className="shrink-0 px-5 sm:px-6 py-3.5 border-t border-[#EAE0D5] bg-[#FDFBF7] flex items-center justify-end gap-2.5">
            {footer}
          </div>
        )}
      </div>
    </div>,
    document.body
  );
};

const SlideOverDrawer = ({ open, onClose, title, subtitle, children }) => {
  useEffect(() => {
    if (!open) return;
    const h = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', h);
    return () => window.removeEventListener('keydown', h);
  }, [open, onClose]);

  if (!open) return null;

  return createPortal(
    <div className="fixed inset-0 z-50 flex justify-end bg-[#4A3728]/25 backdrop-blur-[2px]">
      <div className="w-full sm:max-w-xl bg-white h-full shadow-2xl border-l border-[#EAE0D5] flex flex-col">
        <div className="shrink-0 flex items-start justify-between px-5 sm:px-6 py-4 border-b border-[#EAE0D5]">
          <div className="min-w-0 pr-4">
            <h3 className="text-base font-semibold text-[#4A3728] truncate">{title}</h3>
            {subtitle && <p className="text-xs text-[#8A7362] mt-0.5 truncate">{subtitle}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-[#8A7362] hover:bg-[#F6F0E8] hover:text-[#4A3728] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto p-5 sm:p-6">{children}</div>
      </div>
    </div>,
    document.body
  );
};

const PosterCover = ({ movie, size = 'md', className = '' }) => {
  const sizes = {
    sm: 'w-8 h-10 rounded-md text-[7px] p-1 shrink-0',
    md: 'w-full aspect-[2/3] rounded-xl p-3.5',
    lg: 'w-24 h-36 rounded-xl p-2.5 shrink-0',
  };
  return (
    <div
      className={`relative overflow-hidden bg-gradient-to-br ${
        movie.posterGradient || 'from-[#A67B5B] via-[#8C6245] to-[#4A3728]'
      } flex flex-col justify-between text-[#FDFBF7] shadow-inner select-none ${sizes[size]} ${className}`}
    >
      <div className="flex items-center justify-between">
        <span className="font-mono text-[9px] tracking-wider opacity-85">
          {movie.releaseYear || 'N/A'}
        </span>
        {size !== 'sm' && <Film className="w-3 h-3 opacity-60" />}
      </div>
      <div>
        <p className={`font-semibold leading-tight ${size === 'sm' ? 'text-[7px] line-clamp-2' : 'text-xs line-clamp-2'}`}>
          {movie.title}
        </p>
        {size !== 'sm' && movie.vietnameseTitle && movie.vietnameseTitle !== movie.title && (
          <p className="text-[10px] text-white/80 mt-0.5 truncate">{movie.vietnameseTitle}</p>
        )}
      </div>
    </div>
  );
};

// ============================================================================
// 5. REUSABLE, CUSTOMIZABLE, VIRTUALIZED <DataTable /> COMPONENT
// ============================================================================

const TableColumnFilter = ({ column, value, onApply, onClear, options = [] }) => {
  const [open, setOpen] = useState(false);
  const [draftText, setDraftText] = useState('');
  const [draftMulti, setDraftMulti] = useState([]);
  const triggerRef = useRef(null);
  const popoverRef = useRef(null);

  const coords = usePopoverPosition(triggerRef, open, 232, 260, 'left');
  usePortalDismiss(open, triggerRef, popoverRef, () => setOpen(false));

  const isActive =
    column.filterType === 'multi'
      ? Array.isArray(value) && value.length > 0
      : Boolean(value && String(value).trim());

  const handleToggle = (e) => {
    e.stopPropagation();
    if (!open) {
      if (column.filterType === 'multi') setDraftMulti(Array.isArray(value) ? value : []);
      else setDraftText(value || '');
    }
    setOpen((v) => !v);
  };

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        onClick={handleToggle}
        title={`Filter ${column.header}`}
        className={`relative p-1 rounded-md transition-colors cursor-pointer shrink-0 ${
          isActive
            ? 'bg-[#EAF5FD] text-[#2B6EA6]'
            : 'text-[#8A7362] hover:bg-[#EAE0D5]/70 hover:text-[#4A3728]'
        }`}
      >
        <Filter className="w-3 h-3" />
        {isActive && (
          <span className="w-1.5 h-1.5 rounded-full bg-[#5AA9E6] absolute -top-0.5 -right-0.5" />
        )}
      </button>

      {open &&
        coords.ready &&
        createPortal(
          <div
            ref={popoverRef}
            onClick={(e) => e.stopPropagation()}
            style={{
              position: 'fixed',
              top: coords.top,
              left: coords.left,
              width: 232,
              zIndex: 9999,
            }}
            className="bg-white border border-[#EAE0D5] rounded-xl shadow-[0_12px_32px_rgba(74,55,40,0.14)] p-3 space-y-3"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-[#4A3728]">Filter: {column.header}</span>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="text-[#8A7362] hover:text-[#4A3728] cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>

            {column.filterType === 'multi' ? (
              <div className="max-h-44 overflow-y-auto space-y-1 pr-1">
                {options.map((opt) => {
                  const checked = draftMulti.includes(opt);
                  return (
                    <label
                      key={opt}
                      className="flex items-center gap-2 px-2 py-1.5 rounded-md hover:bg-[#F6F0E8] text-xs text-[#4A3728] cursor-pointer select-none"
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() =>
                          setDraftMulti((prev) =>
                            checked ? prev.filter((x) => x !== opt) : [...prev, opt]
                          )
                        }
                        className="accent-[#5AA9E6] rounded"
                      />
                      <span className="truncate">{opt}</span>
                    </label>
                  );
                })}
              </div>
            ) : (
              <CustomInput
                autoFocus
                value={draftText}
                onChange={(e) => setDraftText(e.target.value)}
                placeholder={`Search ${column.header.toLowerCase()}...`}
              />
            )}

            <div className="flex items-center justify-between pt-2 border-t border-[#F6F0E8]">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  onClear();
                  setOpen(false);
                }}
              >
                Clear
              </Button>
              <Button
                variant="primary"
                size="sm"
                onClick={() => {
                  onApply(column.filterType === 'multi' ? draftMulti : draftText.trim());
                  setOpen(false);
                }}
              >
                Apply
              </Button>
            </div>
          </div>,
          document.body
        )}
    </>
  );
};

/**
 * Reusable, Customizable, Virtualized <DataTable />
 * - True row windowing (overscan = 6) inside a single unified `overflow-auto` container
 * - Single sticky opaque header (#F6F0E8) + single always-accessible horizontal scrollbar
 * - Smooth column resizing with Baby Blue active guide line & strict minWidth protection
 * - Column Visibility popover + Density toggle (Comfortable 56px / Compact 44px)
 */
const DataTable = ({
  columns = [],
  data = [],
  rowKey = (row) => row.id,
  onRowClick,
  defaultPageSize = 50,
  height = 520,
  pinnedKeys = [],
  showToolbar = true,
  toolbarLeft,
  emptyMessage = 'No matching records found.',
}) => {
  const [sortConfig, setSortConfig] = useState({ key: null, dir: null });
  const [colFilters, setColFilters] = useState({});
  const [density, setDensity] = useState('comfortable'); // 'comfortable' (56px) | 'compact' (44px)
  const [hiddenCols, setHiddenCols] = useState({});
  const [colWidths, setColWidths] = useState(() =>
    Object.fromEntries(columns.map((c) => [c.key, c.width || 140]))
  );
  const [resizingKey, setResizingKey] = useState(null);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(defaultPageSize);

  // Virtualization scroll state
  const scrollContainerRef = useRef(null);
  const [scrollTop, setScrollTop] = useState(0);
  const [isScrolledX, setIsScrolledX] = useState(false);

  // Columns visibility popover
  const [colMenuOpen, setColMenuOpen] = useState(false);
  const colMenuBtnRef = useRef(null);
  const colMenuPopRef = useRef(null);
  const colMenuCoords = usePopoverPosition(colMenuBtnRef, colMenuOpen, 220, 290, 'right');
  usePortalDismiss(colMenuOpen, colMenuBtnRef, colMenuPopRef, () => setColMenuOpen(false));

  const visibleColumns = useMemo(
    () => columns.filter((c) => !hiddenCols[c.key]),
    [columns, hiddenCols]
  );

  // Unique multi-select filter options per column
  const filterOptionsMap = useMemo(() => {
    const map = {};
    columns.forEach((col) => {
      if (col.filterType === 'multi') {
        const set = new Set();
        data.forEach((row) => {
          const v = col.accessor ? col.accessor(row) : row[col.key];
          if (v !== null && v !== undefined && v !== '') set.add(String(v));
        });
        map[col.key] = Array.from(set).sort();
      }
    });
    return map;
  }, [columns, data]);

  // Filter & Sort data
  const processedData = useMemo(() => {
    let list = data.filter((row) =>
      columns.every((col) => {
        const fv = colFilters[col.key];
        if (!fv) return true;
        const raw = col.accessor ? col.accessor(row) : row[col.key];
        if (col.filterType === 'multi') {
          if (!Array.isArray(fv) || fv.length === 0) return true;
          return fv.includes(String(raw ?? ''));
        }
        return normalizeText(String(raw ?? '')).includes(normalizeText(String(fv)));
      })
    );

    if (sortConfig.key && sortConfig.dir) {
      const col = columns.find((c) => c.key === sortConfig.key);
      if (col) {
        const mult = sortConfig.dir === 'asc' ? 1 : -1;
        list = [...list].sort((a, b) => {
          const va = col.accessor ? col.accessor(a) : a[col.key];
          const vb = col.accessor ? col.accessor(b) : b[col.key];
          if (col.sortFn) return col.sortFn(va, vb) * mult;
          if (typeof va === 'number' && typeof vb === 'number') return (va - vb) * mult;
          return String(va ?? '').localeCompare(String(vb ?? '')) * mult;
        });
      }
    }
    return list;
  }, [data, columns, colFilters, sortConfig]);

  useEffect(() => {
    setPage(1);
    if (scrollContainerRef.current) scrollContainerRef.current.scrollTop = 0;
  }, [colFilters, sortConfig, data.length]);

  const paginatedRows = useMemo(
    () => processedData.slice((page - 1) * pageSize, page * pageSize),
    [processedData, page, pageSize]
  );

  // Row virtualization math
  const rowHeight = density === 'compact' ? 44 : 56;
  const overscan = 6;
  const totalHeight = paginatedRows.length * rowHeight;
  const startIndex = Math.max(0, Math.floor(scrollTop / rowHeight) - overscan);
  const visibleCount = Math.ceil(height / rowHeight) + overscan * 2;
  const endIndex = Math.min(paginatedRows.length, startIndex + visibleCount);
  const virtualRows = paginatedRows.slice(startIndex, endIndex);
  const topSpacerHeight = startIndex * rowHeight;
  const bottomSpacerHeight = Math.max(0, totalHeight - endIndex * rowHeight);

  const handleScroll = (e) => {
    setScrollTop(e.currentTarget.scrollTop);
    setIsScrolledX(e.currentTarget.scrollLeft > 4);
  };

  // Sticky left offsets for pinned columns
  const pinnedOffsets = useMemo(() => {
    const offsets = {};
    let left = 0;
    visibleColumns.forEach((c) => {
      if (pinnedKeys.includes(c.key)) {
        offsets[c.key] = left;
        left += colWidths[c.key] || c.width || 140;
      }
    });
    return offsets;
  }, [visibleColumns, pinnedKeys, colWidths]);

  const lastPinnedKey = useMemo(() => {
    const pinnedVisible = visibleColumns.filter((c) => pinnedKeys.includes(c.key));
    return pinnedVisible.length > 0 ? pinnedVisible[pinnedVisible.length - 1].key : null;
  }, [visibleColumns, pinnedKeys]);

  const totalTableWidth = visibleColumns.reduce(
    (sum, c) => sum + (colWidths[c.key] || c.width || 140),
    0
  );

  const toggleSort = (key) => {
    setSortConfig((prev) => {
      if (prev.key !== key) return { key, dir: 'asc' };
      if (prev.dir === 'asc') return { key, dir: 'desc' };
      return { key: null, dir: null };
    });
  };

  const startResize = (col, e) => {
    e.preventDefault();
    e.stopPropagation();
    const startX = e.clientX;
    const startW = colWidths[col.key] || col.width || 140;
    const minW = col.minWidth || 100;
    setResizingKey(col.key);

    const onMove = (ev) => {
      const nextW = Math.max(minW, startW + (ev.clientX - startX));
      setColWidths((prev) => ({ ...prev, [col.key]: nextW }));
    };
    const onUp = () => {
      setResizingKey(null);
      document.removeEventListener('mousemove', onMove);
      document.removeEventListener('mouseup', onUp);
    };
    document.addEventListener('mousemove', onMove);
    document.addEventListener('mouseup', onUp);
  };

  const resetColumns = () => {
    setHiddenCols({});
    setColWidths(Object.fromEntries(columns.map((c) => [c.key, c.width || 140])));
  };

  const activeFilterEntries = Object.entries(colFilters).filter(([, v]) =>
    Array.isArray(v) ? v.length > 0 : Boolean(v && String(v).trim())
  );

  return (
    <div className="space-y-3">
      {/* Customizable Table Toolbar */}
      {showToolbar && (
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex flex-wrap items-center gap-2">
            {toolbarLeft}
            {activeFilterEntries.length > 0 && (
              <>
                {activeFilterEntries.map(([key, val]) => {
                  const col = columns.find((c) => c.key === key);
                  const display = Array.isArray(val) ? val.join(', ') : val;
                  return (
                    <span
                      key={key}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-medium bg-[#EAF5FD] text-[#2B6EA6] border border-[#B8DCF7]"
                    >
                      <span>
                        {col?.header}: <strong>{display}</strong>
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          setColFilters((prev) => {
                            const next = { ...prev };
                            delete next[key];
                            return next;
                          })
                        }
                        className="hover:text-[#4A3728] cursor-pointer"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </span>
                  );
                })}
                <Button variant="ghost" size="sm" onClick={() => setColFilters({})}>
                  Clear all
                </Button>
              </>
            )}
          </div>

          <div className="flex items-center gap-2 ml-auto">
            {/* Density Toggle */}
            <div className="inline-flex items-center bg-[#F6F0E8] border border-[#EAE0D5] rounded-lg p-0.5 text-[11px]">
              <button
                type="button"
                onClick={() => setDensity('comfortable')}
                className={`px-2 py-1 rounded-md cursor-pointer transition-colors ${
                  density === 'comfortable'
                    ? 'bg-white text-[#4A3728] font-medium shadow-xs'
                    : 'text-[#8A7362]'
                }`}
              >
                Comfortable
              </button>
              <button
                type="button"
                onClick={() => setDensity('compact')}
                className={`px-2 py-1 rounded-md cursor-pointer transition-colors ${
                  density === 'compact'
                    ? 'bg-white text-[#4A3728] font-medium shadow-xs'
                    : 'text-[#8A7362]'
                }`}
              >
                Compact
              </button>
            </div>

            {/* Columns Visibility Popover */}
            <button
              ref={colMenuBtnRef}
              type="button"
              onClick={() => setColMenuOpen((v) => !v)}
              className="h-8 px-2.5 rounded-lg border border-[#EAE0D5] bg-white hover:bg-[#F6F0E8] text-xs font-medium text-[#4A3728] inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Columns className="w-3.5 h-3.5 text-[#8A7362]" />
              <span>Columns</span>
            </button>

            {colMenuOpen &&
              colMenuCoords.ready &&
              createPortal(
                <div
                  ref={colMenuPopRef}
                  style={{
                    position: 'fixed',
                    top: colMenuCoords.top,
                    left: colMenuCoords.left,
                    width: 220,
                    zIndex: 9999,
                  }}
                  className="bg-white border border-[#EAE0D5] rounded-xl shadow-[0_12px_32px_rgba(74,55,40,0.14)] p-2.5 space-y-2"
                >
                  <div className="flex items-center justify-between px-1 pb-1 border-b border-[#F6F0E8]">
                    <span className="text-xs font-semibold text-[#4A3728]">Toggle Columns</span>
                    <button
                      type="button"
                      onClick={resetColumns}
                      className="text-[11px] text-[#2B6EA6] hover:underline inline-flex items-center gap-1 cursor-pointer"
                    >
                      <RotateCcw className="w-3 h-3" /> Reset
                    </button>
                  </div>
                  <div className="max-h-56 overflow-y-auto space-y-0.5">
                    {columns.map((c) => (
                      <label
                        key={c.key}
                        className="flex items-center gap-2 px-2 py-1.5 rounded-md hover:bg-[#F6F0E8] text-xs text-[#4A3728] cursor-pointer select-none"
                      >
                        <input
                          type="checkbox"
                          checked={!hiddenCols[c.key]}
                          onChange={() =>
                            setHiddenCols((prev) => ({ ...prev, [c.key]: !prev[c.key] }))
                          }
                          className="accent-[#5AA9E6]"
                        />
                        <span className="truncate">{c.header}</span>
                      </label>
                    ))}
                  </div>
                </div>,
                document.body
              )}
          </div>
        </div>
      )}

      {/* Single Unified Virtualized Scroll Container — NO Double Scrollbars */}
      <Card className="overflow-hidden">
        <div
          ref={scrollContainerRef}
          onScroll={handleScroll}
          style={{ height }}
          className="overflow-auto relative bg-white"
        >
          <table
            style={{ width: Math.max(totalTableWidth, 100), minWidth: '100%', tableLayout: 'fixed' }}
            className="border-collapse text-left"
          >
            <thead>
              <tr className="bg-[#F6F0E8] border-b border-[#EAE0D5] text-[11px] font-semibold uppercase tracking-wider text-[#8A7362]">
                {visibleColumns.map((col) => {
                  const isPinned = pinnedKeys.includes(col.key);
                  const isLastPinned = col.key === lastPinnedKey;
                  const isSorted = sortConfig.key === col.key;
                  const w = colWidths[col.key] || col.width || 140;

                  return (
                    <th
                      key={col.key}
                      style={{
                        width: w,
                        minWidth: col.minWidth || 100,
                        position: 'sticky',
                        top: 0,
                        left: isPinned ? pinnedOffsets[col.key] : undefined,
                        zIndex: isPinned ? 30 : 20,
                      }}
                      className={`h-11 px-3 bg-[#F6F0E8] border-b border-[#EAE0D5] select-none relative ${
                        isLastPinned && isScrolledX
                          ? 'shadow-[4px_0_8px_-2px_rgba(74,55,40,0.08)]'
                          : ''
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1.5 pr-1">
                        <button
                          type="button"
                          disabled={!col.sortable}
                          onClick={() => col.sortable && toggleSort(col.key)}
                          className={`flex items-center gap-1 whitespace-nowrap ${
                            col.sortable
                              ? 'cursor-pointer hover:text-[#4A3728]'
                              : 'cursor-default'
                          } ${isSorted ? 'text-[#2B6EA6]' : ''}`}
                        >
                          <span>{col.header}</span>
                          {col.sortable &&
                            (isSorted ? (
                              sortConfig.dir === 'asc' ? (
                                <ArrowUp className="w-3 h-3 text-[#5AA9E6] shrink-0" />
                              ) : (
                                <ArrowDown className="w-3 h-3 text-[#5AA9E6] shrink-0" />
                              )
                            ) : (
                              <ArrowUpDown className="w-3 h-3 opacity-35 shrink-0" />
                            ))}
                        </button>

                        {col.filterType && (
                          <TableColumnFilter
                            column={col}
                            value={colFilters[col.key]}
                            options={filterOptionsMap[col.key] || []}
                            onApply={(val) =>
                              setColFilters((prev) => ({ ...prev, [col.key]: val }))
                            }
                            onClear={() =>
                              setColFilters((prev) => {
                                const next = { ...prev };
                                delete next[col.key];
                                return next;
                              })
                            }
                          />
                        )}
                      </div>

                      {/* Smooth Column Resize Handle with Baby Blue Active Guide */}
                      <div
                        onMouseDown={(e) => startResize(col, e)}
                        className={`absolute top-0 right-0 bottom-0 w-1.5 cursor-col-resize transition-colors ${
                          resizingKey === col.key
                            ? 'bg-[#5AA9E6]'
                            : 'hover:bg-[#5AA9E6]/60'
                        }`}
                      />
                    </th>
                  );
                })}
              </tr>
            </thead>

            <tbody className="divide-y divide-[#F6F0E8] text-xs">
              {paginatedRows.length === 0 ? (
                <tr>
                  <td
                    colSpan={visibleColumns.length}
                    className="py-16 text-center text-sm text-[#8A7362]"
                  >
                    {emptyMessage}
                  </td>
                </tr>
              ) : (
                <>
                  {topSpacerHeight > 0 && (
                    <tr style={{ height: topSpacerHeight }}>
                      <td colSpan={visibleColumns.length} />
                    </tr>
                  )}

                  {virtualRows.map((row) => (
                    <tr
                      key={rowKey(row)}
                      style={{ height: rowHeight }}
                      onClick={() => onRowClick?.(row)}
                      className={`group transition-colors ${
                        onRowClick ? 'hover:bg-[#EAF5FD]/55 cursor-pointer' : 'hover:bg-[#FDFBF7]'
                      }`}
                    >
                      {visibleColumns.map((col) => {
                        const isPinned = pinnedKeys.includes(col.key);
                        const isLastPinned = col.key === lastPinnedKey;
                        const w = colWidths[col.key] || col.width || 140;

                        return (
                          <td
                            key={col.key}
                            style={{
                              width: w,
                              minWidth: col.minWidth || 100,
                              position: isPinned ? 'sticky' : undefined,
                              left: isPinned ? pinnedOffsets[col.key] : undefined,
                              zIndex: isPinned ? 10 : undefined,
                            }}
                            className={`px-3 whitespace-nowrap overflow-hidden text-ellipsis ${
                              isPinned
                                ? 'bg-white group-hover:bg-[#F3F9FE]'
                                : ''
                            } ${
                              isLastPinned && isScrolledX
                                ? 'shadow-[4px_0_8px_-2px_rgba(74,55,40,0.06)]'
                                : ''
                            }`}
                          >
                            {col.render
                              ? col.render(row)
                              : col.accessor
                              ? col.accessor(row)
                              : row[col.key]}
                          </td>
                        );
                      })}
                    </tr>
                  ))}

                  {bottomSpacerHeight > 0 && (
                    <tr style={{ height: bottomSpacerHeight }}>
                      <td colSpan={visibleColumns.length} />
                    </tr>
                  )}
                </>
              )}
            </tbody>
          </table>
        </div>

        <div className="px-4 pb-3.5 bg-white">
          <CustomPagination
            totalItems={processedData.length}
            page={page}
            pageSize={pageSize}
            onPageChange={(p) => {
              setPage(p);
              if (scrollContainerRef.current) scrollContainerRef.current.scrollTop = 0;
            }}
            onPageSizeChange={setPageSize}
          />
        </div>
      </Card>
    </div>
  );
};

// ============================================================================
// 6. SEEDED DATA (58 MOVIE COPIES ACROSS 46 DISTINCT FILMS)
// ============================================================================

const INITIAL_STORAGE = [
  { id: 'loc-1', name: 'NAS-Media-01', kind: 'NAS', capacityGb: 8000, notes: 'Synology DS923+ RAID5' },
  { id: 'loc-2', name: 'WD-Black-8TB', kind: 'External HDD', capacityGb: 8000, notes: 'Primary 4K Remux backup' },
  { id: 'loc-3', name: 'Seagate-Archive-4TB', kind: 'External HDD', capacityGb: 4000, notes: '1080p & VN cinema' },
  { id: 'loc-4', name: 'Shelf-A1-BluRay', kind: 'Physical Shelf', capacityGb: 1000, notes: 'Steelbooks & Discs' },
];

const INITIAL_BATCHES = [
  { id: 'batch-1', purchaseDate: '2026-11-24', seller: 'HDViet Archive', totalPrice: 680000, currency: 'VND', sourceFilename: 'hdviet_nov24_4k.xlsx', notes: '4K UHD & IMAX Remuxes' },
  { id: 'batch-2', purchaseDate: '2026-11-08', seller: 'DiscShop VN', totalPrice: 770000, currency: 'VND', sourceFilename: 'discshop_nov08_steelbook.xlsx', notes: 'Collector Steelbooks' },
  { id: 'batch-3', purchaseDate: '2026-10-19', seller: 'CineCopy Saigon', totalPrice: 620000, currency: 'VND', sourceFilename: 'cinecopy_oct_vn.xlsx', notes: 'Vietnamese cinema & Criterion' },
  { id: 'batch-4', purchaseDate: '2026-10-03', seller: 'HDViet Archive', totalPrice: 610000, currency: 'VND', sourceFilename: 'hdviet_oct03_scifi.xlsx', notes: 'Sci-Fi 4K reference' },
  { id: 'batch-5', purchaseDate: '2026-09-15', seller: 'Hanoi Film Hub', totalPrice: 540000, currency: 'VND', sourceFilename: 'hanoi_sep_classics.xlsx', notes: 'Asian & Animation classics' },
  { id: 'batch-6', purchaseDate: '2026-08-21', seller: 'DiscShop VN', totalPrice: 490000, currency: 'VND', sourceFilename: 'discshop_aug_pack.xlsx', notes: 'Crime & Thriller Blu-rays' },
];

const MOVIE_CATALOG_SEED = [
  ['Interstellar', 'Hố Đen Tử Thần', 2014, 'Sci-Fi', 'WATCHED', 9.5, true, 'from-[#4A3728] via-[#6F533E] to-[#2B6EA6]'],
  ['Mắt biếc', 'Mắt biếc', 2019, 'Romance', 'WATCHED', 8.5, true, 'from-[#5AA9E6] via-[#2B6EA6] to-[#4A3728]'],
  ['Dune: Part Two', 'Hành Tinh Cát: Phần Hai', 2024, 'Sci-Fi', 'WATCHED', 9.5, true, 'from-[#C08B5C] via-[#8C6245] to-[#4A3728]'],
  ['Oppenheimer', 'Oppenheimer', 2023, 'Drama', 'WATCHING', 9.0, false, 'from-[#B46917] via-[#8C6245] to-[#4A3728]'],
  ['Parasite', 'Ký Sinh Trùng', 2019, 'Thriller', 'WATCHED', 9.5, true, 'from-[#2E7D4F] via-[#6F533E] to-[#4A3728]'],
  ['Mai', 'Mai', 2024, 'Romance', 'WATCHED', 8.0, false, 'from-[#C05D4F] via-[#8C6245] to-[#4A3728]'],
  ['Đào, Phở và Piano', 'Đào, Phở và Piano', 2024, 'Drama', 'UNWATCHED', null, false, 'from-[#A64B5B] via-[#8C6245] to-[#4A3728]'],
  ['Bố Già', 'Bố Già', 2021, 'Drama', 'WATCHED', 7.5, false, 'from-[#A67B5B] via-[#8C6245] to-[#4A3728]'],
  ['Rừng Na Uy', 'Rừng Na Uy', 2010, 'Romance', 'WATCHED', 8.5, false, 'from-[#2E7D4F] via-[#5AA9E6] to-[#4A3728]'],
  ['Spirited Away', 'Vùng Đất Linh Hồn', 2001, 'Animation', 'WATCHED', 9.5, true, 'from-[#5AA9E6] via-[#2E7D4F] to-[#4A3728]'],
  ['In the Mood for Love', 'Tâm Trạng Khi Yêu', 2000, 'Romance', 'WATCHED', 9.5, true, 'from-[#C0392B] via-[#B46917] to-[#4A3728]'],
  ['The Godfather', 'Bố Già (1972)', 1972, 'Crime', 'WATCHED', 10, true, 'from-[#6F533E] via-[#4A3728] to-[#2C2017]'],
  ['Blade Runner 2049', 'Tội Phạm Nhân Bản 2049', 2017, 'Sci-Fi', 'WATCHED', 9.0, true, 'from-[#B46917] via-[#2B6EA6] to-[#4A3728]'],
  ['Everything Everywhere All at Once', 'Cuộc Chiến Đa Vũ Trụ', 2022, 'Sci-Fi', 'WATCHED', 9.0, false, 'from-[#8C6245] via-[#5AA9E6] to-[#4A3728]'],
  ['Inception', 'Kẻ Đánh Cắp Giấc Mơ', 2010, 'Sci-Fi', 'WATCHED', 9.5, true, 'from-[#2B6EA6] via-[#6F533E] to-[#4A3728]'],
  ['The Dark Knight', 'Kỵ Sĩ Bóng Đêm', 2008, 'Action', 'WATCHED', 9.5, true, 'from-[#4A3728] via-[#2B6EA6] to-[#1E293B]'],
  ['Chungking Express', 'Trùng Khánh Sâm Lâm', 1994, 'Romance', 'WATCHED', 9.0, true, 'from-[#2E7D4F] via-[#B46917] to-[#4A3728]'],
  ['Past Lives', 'Muôn Kiếp Nhân Duyên', 2023, 'Romance', 'UNWATCHED', null, false, 'from-[#5AA9E6] via-[#A67B5B] to-[#4A3728]'],
  ['Spider-Man: Across the Spider-Verse', 'Du Hành Vũ Trụ Nhện', 2023, 'Animation', 'WATCHING', 9.0, true, 'from-[#C0392B] via-[#5AA9E6] to-[#4A3728]'],
  ['Arrival', 'Cuộc Đổ Bộ Bí Ẩn', 2016, 'Sci-Fi', 'WATCHED', 9.0, true, 'from-[#8A7362] via-[#6F533E] to-[#4A3728]'],
  ['Whiplash', 'Khát Vọng Nhịp Điệu', 2014, 'Drama', 'WATCHED', 9.0, true, 'from-[#B46917] via-[#6F533E] to-[#4A3728]'],
  ['La La Land', 'Những Kẻ Khờ Mộng Mơ', 2016, 'Romance', 'WATCHED', 8.5, false, 'from-[#5AA9E6] via-[#A67B5B] to-[#4A3728]'],
  ['Memories of Murder', 'Hồi Ức Kẻ Sát Nhân', 2003, 'Crime', 'WATCHED', 9.5, true, 'from-[#8A7362] via-[#4A3728] to-[#2C2017]'],
  ['Oldboy', 'Báo Thù', 2003, 'Thriller', 'WATCHED', 9.0, false, 'from-[#C0392B] via-[#6F533E] to-[#4A3728]'],
  ['Your Name', 'Tên Cậu Là Gì?', 2016, 'Animation', 'WATCHED', 9.0, true, 'from-[#5AA9E6] via-[#2B6EA6] to-[#8C6245]'],
  ['Mad Max: Fury Road', 'Max Điên: Con Đường Tử Thần', 2015, 'Action', 'WATCHED', 9.0, true, 'from-[#B46917] via-[#C05D4F] to-[#4A3728]'],
  ['The Grand Budapest Hotel', 'Khách Sạn Đế Vương', 2014, 'Drama', 'WATCHED', 8.5, false, 'from-[#C05D4F] via-[#A67B5B] to-[#8C6245]'],
  ['No Country for Old Men', 'Không Chốn Dung Thân', 2007, 'Crime', 'WATCHED', 9.0, false, 'from-[#8A7362] via-[#8C6245] to-[#4A3728]'],
  ['Ex Machina', 'Người Máy Trỗi Dậy', 2014, 'Sci-Fi', 'WATCHED', 8.5, false, 'from-[#2B6EA6] via-[#8A7362] to-[#4A3728]'],
  ['Se7en', '7 Tội Lỗi Chết Người', 1995, 'Thriller', 'WATCHED', 9.0, false, 'from-[#6F533E] via-[#4A3728] to-[#2C2017]'],
  ['The Matrix', 'Ma Trận', 1999, 'Sci-Fi', 'WATCHED', 9.5, true, 'from-[#2E7D4F] via-[#4A3728] to-[#1E293B]'],
  ['Princess Mononoke', 'Công Chúa Sói', 1997, 'Animation', 'WATCHED', 9.0, true, 'from-[#2E7D4F] via-[#8C6245] to-[#4A3728]'],
  ['Pulp Fiction', 'Chuyện Tào Lao', 1994, 'Crime', 'WATCHED', 9.0, false, 'from-[#B46917] via-[#C0392B] to-[#4A3728]'],
  ['Goodfellas', 'Chiến Hữu', 1990, 'Crime', 'WATCHED', 9.0, false, 'from-[#8C6245] via-[#4A3728] to-[#2C2017]'],
  ['Shutter Island', 'Đảo Kinh Hoàng', 2010, 'Thriller', 'WATCHED', 8.5, false, 'from-[#2B6EA6] via-[#4A3728] to-[#1E293B]'],
  ['Her', 'Hộ Chiếu Tình Yêu', 2013, 'Romance', 'WATCHED', 8.5, false, 'from-[#C05D4F] via-[#A67B5B] to-[#8C6245]'],
  ['John Wick: Chapter 4', 'Sát Thủ John Wick 4', 2023, 'Action', 'WATCHED', 8.5, false, 'from-[#4A3728] via-[#2B6EA6] to-[#1E293B]'],
  ['Top Gun: Maverick', 'Phi Công Siêu Đẳng', 2022, 'Action', 'WATCHED', 8.5, true, 'from-[#B46917] via-[#5AA9E6] to-[#4A3728]'],
  ['1917', '1917', 2019, 'Action', 'WATCHED', 8.5, false, 'from-[#8A7362] via-[#8C6245] to-[#4A3728]'],
  ['Drive', 'Tay Lái Cự Phách', 2011, 'Action', 'UNWATCHED', null, false, 'from-[#C05D4F] via-[#5AA9E6] to-[#4A3728]'],
  ['Prisoners', 'Lần Theo Dấu Vết', 2013, 'Thriller', 'UNWATCHED', null, false, 'from-[#8A7362] via-[#4A3728] to-[#2C2017]'],
  ['Gone Girl', 'Cô Gái Mất Tích', 2014, 'Thriller', 'WATCHED', 8.5, false, 'from-[#2B6EA6] via-[#8C6245] to-[#4A3728]'],
  ['Howl’s Moving Castle', 'Lâu Đài Di Động Của Howl', 2004, 'Animation', 'WATCHED', 9.0, true, 'from-[#5AA9E6] via-[#A67B5B] to-[#4A3728]'],
  ['The Prestige', 'Ảo Thuật Gia Đấu Trí', 2006, 'Thriller', 'WATCHED', 9.0, false, 'from-[#8C6245] via-[#2B6EA6] to-[#4A3728]'],
  ['Anatomy of a Fall', 'Kỳ Án Trên Đồi Tuyết', 2023, 'Drama', 'UNWATCHED', null, false, 'from-[#8A7362] via-[#5AA9E6] to-[#4A3728]'],
  ['The Holdovers', 'Mùa Đông Ở Lại', 2023, 'Drama', 'UNWATCHED', null, false, 'from-[#8C6245] via-[#B46917] to-[#4A3728]'],
];

const INITIAL_MOVIES = MOVIE_CATALOG_SEED.map((m, i) => ({
  id: `mov-${i + 1}`,
  title: m[0],
  vietnameseTitle: m[1],
  releaseYear: m[2],
  genre: m[3],
  watchStatus: m[4],
  personalRating: m[5],
  isFavorite: m[6],
  posterGradient: m[7],
  overview: `${m[0]} (${m[2]}) — Curated entry in your personal CineVault disc & digital film library.`,
  tmdbId: 10000 + i * 37,
}));

const QUALITIES = ['4K', 'Remux', '1080p', '720p'];
const EDITIONS = ['Theatrical', 'Extended', "Collector's", 'Steelbook', "Director's Cut"];
const PRICES_BY_QUALITY = { '4K': 240000, Remux: 320000, '1080p': 140000, '720p': 90000 };
const SIZES_BY_QUALITY = { '4K': 64.2, Remux: 78.6, '1080p': 14.4, '720p': 6.2 };

const INITIAL_COPIES = [
  ...INITIAL_MOVIES.map((m, i) => {
    const quality = QUALITIES[i % 4 === 3 && i % 8 !== 7 ? 0 : i % 4];
    const batch = INITIAL_BATCHES[i % INITIAL_BATCHES.length];
    const storage = INITIAL_STORAGE[i % INITIAL_STORAGE.length];
    const edition = EDITIONS[i % EDITIONS.length];
    return {
      id: `copy-${i + 1}`,
      movieId: m.id,
      catalogNumber: String(i + 1).padStart(4, '0'),
      quality,
      edition,
      fileSizeGb: Number((SIZES_BY_QUALITY[quality] + (i % 7) * 1.8).toFixed(1)),
      storageLocationId: storage.id,
      purchaseBatchId: batch.id,
      purchaseDate: batch.purchaseDate,
      seller: batch.seller,
      price: PRICES_BY_QUALITY[quality] + (i % 3) * 20000,
      currency: 'VND',
    };
  }),
  ...Array.from({ length: 12 }, (_, idx) => {
    const m = INITIAL_MOVIES[idx];
    const quality = idx % 2 === 0 ? 'Remux' : '1080p';
    const batch = INITIAL_BATCHES[(idx + 1) % INITIAL_BATCHES.length];
    const storage = INITIAL_STORAGE[(idx + 2) % INITIAL_STORAGE.length];
    return {
      id: `copy-${47 + idx}`,
      movieId: m.id,
      catalogNumber: String(47 + idx).padStart(4, '0'),
      quality,
      edition: idx % 2 === 0 ? 'Steelbook' : 'Extended',
      fileSizeGb: Number((SIZES_BY_QUALITY[quality] + idx * 1.1).toFixed(1)),
      storageLocationId: storage.id,
      purchaseBatchId: batch.id,
      purchaseDate: batch.purchaseDate,
      seller: batch.seller,
      price: PRICES_BY_QUALITY[quality] + 30000,
      currency: 'VND',
    };
  }),
];

const INITIAL_WATCHLIST = [
  { id: 'wl-1', title: 'Anora', releaseYear: 2024, intention: 'BUY', notes: 'Wait for Criterion 4K UHD release' },
  { id: 'wl-2', title: 'The Brutalist', releaseYear: 2024, intention: 'BUY', notes: 'Check HDViet for 4K Remux' },
  { id: 'wl-3', title: 'Perfect Days', releaseYear: 2023, intention: 'WATCH', notes: 'Weekend evening watch' },
];

const INITIAL_COLLECTIONS = [
  { id: 'col-1', name: 'Sci-Fi Masterpieces', description: 'Reference 4K UHD & IMAX sci-fi transfers.', movieIds: ['mov-1', 'mov-3', 'mov-13', 'mov-15'] },
  { id: 'col-2', name: 'Vietnamese Cinema', description: 'Curated modern Vietnamese films.', movieIds: ['mov-2', 'mov-6', 'mov-7', 'mov-8'] },
  { id: 'col-3', name: 'Steelbook & Remux Vault', description: 'Physical discs and lossless Atmos remuxes.', movieIds: ['mov-10', 'mov-12', 'mov-16', 'mov-19'] },
];

const SAMPLE_IMPORT_ROWS = [
  { id: 'ir-1', rowNumber: 3, status: 'VALID', title: 'Dune: Part One', vietnameseTitle: 'Hành Tinh Cát', releaseYear: '2021', catalogNumber: '0059', quality: '4K', edition: 'Steelbook', fileSizeGb: '71.4', storageLocationId: 'loc-1', price: '260000', decision: 'CREATE_MOVIE_AND_COPY', matchedMovieId: null },
  { id: 'ir-2', rowNumber: 4, status: 'DUPLICATE', title: 'Interstellar', vietnameseTitle: 'Hố Đen Tử Thần', releaseYear: '2014', catalogNumber: '0060', quality: 'Remux', edition: "Collector's", fileSizeGb: '84.2', storageLocationId: 'loc-2', price: '320000', decision: 'LINK_MOVIE_ADD_COPY', matchedMovieId: 'mov-1' },
  { id: 'ir-3', rowNumber: 5, status: 'INVALID', title: '', vietnameseTitle: 'Chuyến Tàu Sinh Tử', releaseYear: '2016', catalogNumber: '0061', quality: '1080p', edition: 'Theatrical', fileSizeGb: '13.5', storageLocationId: 'loc-3', price: '140000', decision: 'SKIP', matchedMovieId: null },
  { id: 'ir-4', rowNumber: 6, status: 'VALID', title: 'Sicario', vietnameseTitle: 'Ranh Giới', releaseYear: '2015', catalogNumber: '0062', quality: '4K', edition: 'Theatrical', fileSizeGb: '58.9', storageLocationId: 'loc-1', price: '240000', decision: 'CREATE_MOVIE_AND_COPY', matchedMovieId: null },
];

// ============================================================================
// 7. MAIN APPLICATION (RESPONSIVE DESKTOP / TABLET / MOBILE PWA)
// ============================================================================

export default function App() {
  const [isAuthenticated, setIsAuthenticated] = useState(true);
  const [viewportPreview, setViewportPreview] = useState('desktop'); // 'desktop' | 'tablet' | 'mobile'
  const [windowWidth, setWindowWidth] = useState(
    typeof window !== 'undefined' ? window.innerWidth : 1280
  );
  const [activeTab, setActiveTab] = useState('library');
  const [pwaBannerOpen, setPwaBannerOpen] = useState(true);

  const [movies, setMovies] = useState(INITIAL_MOVIES);
  const [copies, setCopies] = useState(INITIAL_COPIES);
  const [storageLocations, setStorageLocations] = useState(INITIAL_STORAGE);
  const [purchaseBatches, setPurchaseBatches] = useState(INITIAL_BATCHES);
  const [watchlist, setWatchlist] = useState(INITIAL_WATCHLIST);
  const [collections, setCollections] = useState(INITIAL_COLLECTIONS);

  const [selectedMovieId, setSelectedMovieId] = useState(null);
  const [selectedBatchId, setSelectedBatchId] = useState(null);
  const [addMovieOpen, setAddMovieOpen] = useState(false);
  const [quickSearchOpen, setQuickSearchOpen] = useState(false);
  const [quickSearchQuery, setQuickSearchQuery] = useState('');
  const [randomMovie, setRandomMovie] = useState(null);
  const [toasts, setToasts] = useState([]);

  useEffect(() => {
    const onResize = () => setWindowWidth(window.innerWidth);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  // Effective viewport combines real browser width + preview toggle
  const effectiveViewport = useMemo(() => {
    if (viewportPreview !== 'desktop') return viewportPreview;
    if (windowWidth < 640) return 'mobile';
    if (windowWidth < 1024) return 'tablet';
    return 'desktop';
  }, [viewportPreview, windowWidth]);

  const isMobile = effectiveViewport === 'mobile';
  const isTablet = effectiveViewport === 'tablet';

  const addToast = useCallback((message, type = 'info') => {
    const id = Date.now() + Math.random();
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => setToasts((prev) => prev.filter((t) => t.id !== id)), 3200);
  }, []);

  useEffect(() => {
    const onKey = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setQuickSearchOpen((v) => !v);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const movieMap = useMemo(() => Object.fromEntries(movies.map((m) => [m.id, m])), [movies]);
  const storageMap = useMemo(
    () => Object.fromEntries(storageLocations.map((s) => [s.id, s])),
    [storageLocations]
  );

  const pickRandomMovie = () => {
    setRandomMovie(movies[Math.floor(Math.random() * movies.length)]);
  };

  const navItems = [
    { id: 'dashboard', label: 'Dashboard' },
    { id: 'library', label: 'Library' },
    { id: 'purchases', label: 'Purchases' },
    { id: 'import', label: 'Import' },
    { id: 'discover', label: 'Discover' },
  ];

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-[#FDFBF7] text-[#4A3728] flex items-center justify-center p-4">
        <style>{GLOBAL_THEME_CSS}</style>
        <Card className="w-full max-w-sm p-7 space-y-6">
          <div className="flex flex-col items-center text-center">
            <CineVaultLogo variant="icon" size={44} className="mb-3" />
            <h1 className="text-lg font-semibold tracking-tight text-[#4A3728]">Sign in to CineVault</h1>
            <p className="text-xs text-[#8A7362] mt-1">Personal Movie Disc & Copy Library</p>
          </div>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              setIsAuthenticated(true);
              addToast('Signed in as Owner.', 'success');
            }}
            className="space-y-4"
          >
            <div>
              <Label required>Owner Email</Label>
              <CustomInput type="email" defaultValue="owner@cinevault.local" required />
            </div>
            <div>
              <Label required>Password</Label>
              <CustomInput type="password" defaultValue="••••••••••••" required />
            </div>
            <Button type="submit" variant="primary" size="lg" className="w-full">
              Sign In
            </Button>
          </form>
        </Card>
      </div>
    );
  }

  const appShell = (
    <div className="min-h-screen bg-[#FDFBF7] text-[#4A3728] flex flex-col overflow-x-hidden">
      <style>{GLOBAL_THEME_CSS}</style>

      {/* MINIMALIST TOP NAVBAR */}
      <header className="sticky top-0 z-30 h-15 bg-white/90 backdrop-blur-md border-b border-[#EAE0D5]">
        <div className="max-w-[1440px] mx-auto h-full px-4 sm:px-6 flex items-center justify-between gap-3">
          <div className="flex items-center gap-6 lg:gap-8 h-full">
            <button
              type="button"
              onClick={() => setActiveTab('dashboard')}
              className="cursor-pointer focus:outline-none"
            >
              <CineVaultLogo variant="horizontal" size={28} />
            </button>

            {!isMobile && (
              <nav className="flex items-center gap-4 lg:gap-6 h-full">
                {navItems.map((item) => {
                  const active = activeTab === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setActiveTab(item.id)}
                      className={`relative h-full inline-flex items-center text-[13px] transition-colors cursor-pointer ${
                        active
                          ? 'font-semibold text-[#4A3728]'
                          : 'font-medium text-[#8A7362] hover:text-[#4A3728]'
                      }`}
                    >
                      {item.label}
                      {active && (
                        <span className="absolute bottom-0 left-0 right-0 h-[2px] bg-[#5AA9E6] rounded-t-full" />
                      )}
                    </button>
                  );
                })}
              </nav>
            )}
          </div>

          <div className="flex items-center gap-2">
            {/* Search trigger */}
            <button
              type="button"
              onClick={() => setQuickSearchOpen(true)}
              className="h-8 px-2.5 rounded-lg border border-[#EAE0D5] bg-white hover:bg-[#F6F0E8] text-[#8A7362] flex items-center gap-2 text-xs transition-colors cursor-pointer"
              title="Quick Search (⌘K)"
            >
              <Search className="w-3.5 h-3.5" />
              {!isMobile && !isTablet && <span>Search</span>}
              {!isMobile && !isTablet && (
                <kbd className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-[#F6F0E8] border border-[#EAE0D5] text-[#8A7362]">
                  ⌘K
                </kbd>
              )}
            </button>

            {isMobile ? (
              <Button variant="primary" size="sm" onClick={() => setAddMovieOpen(true)} className="px-2.5">
                <Plus className="w-4 h-4" />
              </Button>
            ) : (
              <Button variant="ghost" size="sm" onClick={pickRandomMovie} title="Random Movie" className="px-2">
                <Dices className="w-4 h-4" />
              </Button>
            )}

            {/* Viewport Switcher (Desktop / Tablet 768px / Mobile 390px) */}
            {!isMobile && (
              <div className="hidden sm:flex items-center border border-[#EAE0D5] rounded-lg p-0.5 bg-[#F6F0E8]">
                {[
                  { id: 'desktop', icon: Monitor, title: 'Desktop WebApp' },
                  { id: 'tablet', icon: Tablet, title: 'Tablet (768px)' },
                  { id: 'mobile', icon: Smartphone, title: 'Mobile PWA (390px)' },
                ].map((vp) => (
                  <button
                    key={vp.id}
                    type="button"
                    onClick={() => setViewportPreview(vp.id)}
                    title={vp.title}
                    className={`p-1 rounded-md cursor-pointer transition-colors ${
                      viewportPreview === vp.id
                        ? 'bg-white text-[#2B6EA6] shadow-xs'
                        : 'text-[#8A7362] hover:text-[#4A3728]'
                    }`}
                  >
                    <vp.icon className="w-3.5 h-3.5" />
                  </button>
                ))}
              </div>
            )}

            {/* Avatar Menu */}
            <CustomDropdownMenu
              trigger={
                <button
                  type="button"
                  className="w-8 h-8 rounded-full bg-[#EAF5FD] border border-[#B8DCF7] text-[#2B6EA6] text-xs font-semibold flex items-center justify-center cursor-pointer hover:bg-[#DCEEFB]"
                >
                  VN
                </button>
              }
              header={
                <div>
                  <p className="text-xs font-semibold text-[#4A3728]">Owner</p>
                  <p className="text-[11px] text-[#8A7362] truncate">owner@cinevault.local</p>
                </div>
              }
              items={[
                { label: 'Settings', icon: SettingsIcon, onClick: () => setActiveTab('settings') },
                { label: 'UI Kit & Design System', icon: Palette, onClick: () => setActiveTab('uikit') },
                { divider: true },
                { label: 'Sign Out', icon: LogOut, danger: true, onClick: () => setIsAuthenticated(false) },
              ]}
            />
          </div>
        </div>
      </header>

      {/* MOBILE PWA INSTALL BANNER */}
      {isMobile && pwaBannerOpen && (
        <div className="bg-[#EAF5FD] border-b border-[#B8DCF7] px-4 py-2 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs text-[#2B6EA6]">
            <DownloadCloud className="w-4 h-4 shrink-0" />
            <span className="font-medium">Install CineVault PWA for quick shelf lookup</span>
          </div>
          <button
            type="button"
            onClick={() => setPwaBannerOpen(false)}
            className="text-[#2B6EA6] p-0.5 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* MAIN CONTENT */}
      <main className={`flex-1 max-w-[1440px] w-full mx-auto px-4 sm:px-6 py-5 sm:py-6 ${isMobile ? 'pb-20' : ''}`}>
        {activeTab === 'dashboard' && (
          <DashboardScreen
            effectiveViewport={effectiveViewport}
            movies={movies}
            copies={copies}
            storageLocations={storageLocations}
            purchaseBatches={purchaseBatches}
            onAddCopy={() => setAddMovieOpen(true)}
            onGoImport={() => setActiveTab('import')}
            onSelectBatch={setSelectedBatchId}
            onGoLibrary={() => setActiveTab('library')}
          />
        )}

        {activeTab === 'library' && (
          <LibraryScreen
            effectiveViewport={effectiveViewport}
            movies={movies}
            copies={copies}
            movieMap={movieMap}
            storageMap={storageMap}
            onSelectMovie={setSelectedMovieId}
            onOpenAdd={() => setAddMovieOpen(true)}
            onDeleteCopy={(id) => {
              setCopies((prev) => prev.filter((c) => c.id !== id));
              addToast('Copy deleted from library.', 'info');
            }}
            onExport={(n) => addToast(`Exported ${n} copy rows to cinevault_library.xlsx`, 'success')}
          />
        )}

        {activeTab === 'purchases' && (
          <PurchasesScreen
            effectiveViewport={effectiveViewport}
            batches={purchaseBatches}
            copies={copies}
            onSelectBatch={setSelectedBatchId}
            onCreateBatch={(b) => {
              setPurchaseBatches((prev) => [b, ...prev]);
              addToast(`Created batch "${b.seller}".`, 'success');
            }}
            onStartImport={() => setActiveTab('import')}
          />
        )}

        {activeTab === 'import' && (
          <ImportWizardScreen
            storageLocations={storageLocations}
            onCommit={({ batch, newMovies, newCopies }) => {
              setPurchaseBatches((prev) => [batch, ...prev]);
              if (newMovies.length) setMovies((prev) => [...newMovies, ...prev]);
              if (newCopies.length) setCopies((prev) => [...newCopies, ...prev]);
              addToast(`Imported ${newCopies.length} copies into "${batch.seller}"!`, 'success');
            }}
            onGoLibrary={() => setActiveTab('library')}
          />
        )}

        {activeTab === 'discover' && (
          <DiscoverScreen
            movies={movies}
            watchlist={watchlist}
            setWatchlist={setWatchlist}
            collections={collections}
            setCollections={setCollections}
            onSelectMovie={setSelectedMovieId}
            onPickRandom={pickRandomMovie}
            addToast={addToast}
          />
        )}

        {activeTab === 'settings' && (
          <SettingsScreen
            storageLocations={storageLocations}
            setStorageLocations={setStorageLocations}
            copies={copies}
            onExportAll={() => addToast(`Exported all ${copies.length} copies to .xlsx`, 'success')}
            addToast={addToast}
          />
        )}

        {activeTab === 'uikit' && <UIKitScreen addToast={addToast} />}
      </main>

      {/* MOBILE PWA BOTTOM NAVIGATION */}
      {isMobile && (
        <nav className="sticky bottom-0 z-30 bg-white/95 backdrop-blur-md border-t border-[#EAE0D5] px-2 py-1.5 flex items-center justify-around">
          {[
            { id: 'dashboard', label: 'Dashboard', icon: BarChart3 },
            { id: 'library', label: 'Library', icon: Film },
            { id: 'purchases', label: 'Purchases', icon: Receipt },
            { id: 'import', label: 'Import', icon: FileSpreadsheet },
            { id: 'discover', label: 'Discover', icon: Compass },
          ].map((item) => {
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`flex flex-col items-center gap-0.5 px-2.5 py-1 rounded-lg cursor-pointer transition-colors ${
                  active ? 'text-[#2B6EA6] bg-[#EAF5FD] font-semibold' : 'text-[#8A7362]'
                }`}
              >
                <item.icon className="w-4 h-4" />
                <span className="text-[10px]">{item.label}</span>
              </button>
            );
          })}
        </nav>
      )}

      {/* QUICK SEARCH (⌘K) */}
      <Modal
        open={quickSearchOpen}
        onClose={() => setQuickSearchOpen(false)}
        title="Quick Search"
        subtitle='Accent-insensitive search across English/Vietnamese titles & catalog #'
        maxWidth="max-w-lg"
      >
        <div className="space-y-3">
          <CustomInput
            autoFocus
            leftIcon={Search}
            clearable
            value={quickSearchQuery}
            onChange={(e) => setQuickSearchQuery(e.target.value)}
            onClear={() => setQuickSearchQuery('')}
            placeholder='Try "mat biec", "0001", or "Interstellar"...'
          />
          <div className="divide-y divide-[#F6F0E8]">
            {movies
              .filter((m) => {
                const q = normalizeText(quickSearchQuery);
                if (!q) return true;
                const nums = copies.filter((c) => c.movieId === m.id).map((c) => c.catalogNumber).join(' ');
                return normalizeText(`${m.title} ${m.vietnameseTitle} ${nums}`).includes(q);
              })
              .slice(0, 7)
              .map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => {
                    setQuickSearchOpen(false);
                    setSelectedMovieId(m.id);
                  }}
                  className="w-full text-left py-2.5 px-2.5 hover:bg-[#F6F0E8] rounded-lg flex items-center justify-between gap-3 cursor-pointer"
                >
                  <div>
                    <p className="text-xs font-semibold text-[#4A3728]">{m.title}</p>
                    <p className="text-[11px] text-[#8A7362]">
                      {m.vietnameseTitle} • {m.releaseYear} • {m.genre}
                    </p>
                  </div>
                  <ChevronRight className="w-3.5 h-3.5 text-[#8A7362]" />
                </button>
              ))}
          </div>
        </div>
      </Modal>

      {/* MOVIE DETAIL SLIDE-OVER */}
      <MovieDetailDrawer
        movie={selectedMovieId ? movieMap[selectedMovieId] : null}
        copies={copies.filter((c) => c.movieId === selectedMovieId)}
        storageLocations={storageLocations}
        storageMap={storageMap}
        onClose={() => setSelectedMovieId(null)}
        onUpdateMovie={(id, patch) =>
          setMovies((prev) => prev.map((m) => (m.id === id ? { ...m, ...patch } : m)))
        }
        onAddCopy={(c) => {
          setCopies((prev) => [c, ...prev]);
          addToast(`Added copy #${c.catalogNumber}`, 'success');
        }}
        onDeleteCopy={(id) => {
          setCopies((prev) => prev.filter((c) => c.id !== id));
          addToast('Copy removed.', 'info');
        }}
        addToast={addToast}
      />

      {/* BATCH DETAIL SLIDE-OVER */}
      <BatchDetailDrawer
        batch={purchaseBatches.find((b) => b.id === selectedBatchId) || null}
        copies={copies.filter((c) => c.purchaseBatchId === selectedBatchId)}
        movieMap={movieMap}
        onClose={() => setSelectedBatchId(null)}
        onSelectMovie={(id) => {
          setSelectedBatchId(null);
          setSelectedMovieId(id);
        }}
      />

      {/* ADD MOVIE & FIRST COPY MODAL */}
      <AddMovieModal
        open={addMovieOpen}
        onClose={() => setAddMovieOpen(false)}
        storageLocations={storageLocations}
        onCreate={({ movie, copy }) => {
          setMovies((prev) => [movie, ...prev]);
          setCopies((prev) => [copy, ...prev]);
          setAddMovieOpen(false);
          addToast(`Added "${movie.title}" (#${copy.catalogNumber})`, 'success');
        }}
      />

      {/* RANDOM MOVIE PICKER MODAL */}
      <Modal
        open={Boolean(randomMovie)}
        onClose={() => setRandomMovie(null)}
        title="Random Movie Picker"
        subtitle="Picked from your owned library"
        maxWidth="max-w-md"
        footer={
          <>
            <Button variant="secondary" onClick={pickRandomMovie}>
              <Dices className="w-3.5 h-3.5" /> Pick Another
            </Button>
            <Button
              variant="primary"
              onClick={() => {
                const id = randomMovie.id;
                setRandomMovie(null);
                setSelectedMovieId(id);
              }}
            >
              View Details <ArrowRight className="w-3.5 h-3.5" />
            </Button>
          </>
        }
      >
        {randomMovie && (
          <div className="flex gap-4">
            <PosterCover movie={randomMovie} size="lg" />
            <div className="min-w-0 flex-1">
              <h4 className="text-base font-semibold text-[#4A3728]">{randomMovie.title}</h4>
              <p className="text-xs text-[#8A7362]">{randomMovie.vietnameseTitle}</p>
              <div className="flex flex-wrap gap-1.5 mt-2">
                <Badge variant="cream">{randomMovie.releaseYear}</Badge>
                <Badge variant="blue">{randomMovie.genre}</Badge>
                {randomMovie.personalRating && (
                  <Badge variant="warning">
                    <Star className="w-3 h-3 fill-current" /> {randomMovie.personalRating}
                  </Badge>
                )}
              </div>
              <p className="text-xs text-[#8A7362] mt-3 leading-relaxed">{randomMovie.overview}</p>
            </div>
          </div>
        )}
      </Modal>

      {/* TOASTS */}
      <div className="fixed bottom-5 right-5 z-[100] flex flex-col gap-2 pointer-events-none">
        {toasts.map((t) => (
          <div
            key={t.id}
            className="pointer-events-auto flex items-center gap-2 px-4 py-2.5 rounded-xl shadow-lg border border-[#EAE0D5] bg-white text-xs font-medium text-[#4A3728]"
          >
            {t.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 text-[#2E7D4F] shrink-0" />
            ) : (
              <Sparkles className="w-4 h-4 text-[#5AA9E6] shrink-0" />
            )}
            <span>{t.message}</span>
          </div>
        ))}
      </div>
    </div>
  );

  // Preview frame wrapper for Tablet (768px) or Mobile PWA (390px)
  if (viewportPreview === 'mobile' || viewportPreview === 'tablet') {
    const frameW = viewportPreview === 'mobile' ? 'w-[390px]' : 'w-[768px]';
    const frameH = viewportPreview === 'mobile' ? 'h-[780px]' : 'h-[820px]';
    const label = viewportPreview === 'mobile' ? 'Mobile PWA Preview (390px)' : 'Tablet Preview (768px)';

    return (
      <div className="min-h-screen bg-[#F6F0E8] py-5 px-4 flex flex-col items-center overflow-x-auto">
        <style>{GLOBAL_THEME_CSS}</style>
        <div className="mb-3 flex items-center gap-3 text-xs text-[#4A3728]">
          <span className="font-semibold">{label}</span>
          <div className="flex items-center gap-1 bg-white border border-[#EAE0D5] rounded-lg p-0.5">
            {['desktop', 'tablet', 'mobile'].map((vp) => (
              <button
                key={vp}
                type="button"
                onClick={() => setViewportPreview(vp)}
                className={`px-2 py-0.5 rounded-md capitalize cursor-pointer ${
                  viewportPreview === vp ? 'bg-[#5AA9E6] text-white font-medium' : 'text-[#8A7362]'
                }`}
              >
                {vp}
              </button>
            ))}
          </div>
        </div>
        <div
          className={`${frameW} ${frameH} max-w-full rounded-[28px] border-[6px] border-[#8C6245] shadow-2xl overflow-y-auto overflow-x-hidden bg-[#FDFBF7]`}
        >
          {appShell}
        </div>
      </div>
    );
  }

  return appShell;
}

// ============================================================================
// SCREEN 1: CLEAN, FOCUSED DASHBOARD
// ============================================================================

function DashboardScreen({
  effectiveViewport,
  movies,
  copies,
  storageLocations,
  purchaseBatches,
  onAddCopy,
  onGoImport,
  onSelectBatch,
  onGoLibrary,
}) {
  const [trendMode, setTrendMode] = useState('spend');
  const [hoveredIdx, setHoveredIdx] = useState(null);

  const isMobile = effectiveViewport === 'mobile';
  const isTablet = effectiveViewport === 'tablet';

  const allTimeSpend = copies.reduce((s, c) => s + (Number(c.price) || 0), 0);
  const avgCost = copies.length ? Math.round(allTimeSpend / copies.length) : 0;
  const uhdCount = copies.filter((c) => c.quality === '4K' || c.quality === 'Remux').length;
  const uhdPct = copies.length ? Math.round((uhdCount / copies.length) * 100) : 0;
  const watchedCount = movies.filter((m) => m.watchStatus === 'WATCHED').length;
  const watchPct = movies.length ? Math.round((watchedCount / movies.length) * 100) : 0;
  const totalGb = copies.reduce((s, c) => s + (Number(c.fileSizeGb) || 0), 0);

  const monthlyTrend = [
    { month: 'Jun', spend: 840000, copies: 5, mom: '+6%' },
    { month: 'Jul', spend: 960000, copies: 6, mom: '+14%' },
    { month: 'Aug', spend: 790000, copies: 5, mom: '-18%' },
    { month: 'Sep', spend: 1080000, copies: 7, mom: '+37%' },
    { month: 'Oct', spend: 1230000, copies: 7, mom: '+14%' },
    { month: 'Nov', spend: 1450000, copies: 9, mom: '+18%' },
  ];
  const maxVal = Math.max(...monthlyTrend.map((d) => (trendMode === 'spend' ? d.spend : d.copies)));

  const genreStats = useMemo(() => {
    const map = {};
    copies.forEach((c) => {
      const m = movies.find((x) => x.id === c.movieId);
      const g = m?.genre || 'Other';
      if (!map[g]) map[g] = { genre: g, movieIds: new Set(), spend: 0 };
      map[g].movieIds.add(c.movieId);
      map[g].spend += Number(c.price) || 0;
    });
    return Object.values(map)
      .map((item) => ({
        genre: item.genre,
        count: item.movieIds.size,
        pct: Math.round((item.movieIds.size / movies.length) * 100),
        spend: item.spend,
      }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 6);
  }, [copies, movies]);

  const maxGenreCount = Math.max(...genreStats.map((g) => g.count), 1);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-[#4A3728]">Dashboard</h1>
          <p className="text-xs text-[#8A7362] mt-1">
            Monthly spending, genre balance, and acquisition trends
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="secondary" size="sm" onClick={onGoImport}>
            <UploadCloud className="w-3.5 h-3.5" /> Import Excel
          </Button>
          <Button variant="primary" size="sm" onClick={onAddCopy}>
            <Plus className="w-3.5 h-3.5" /> Add Movie
          </Button>
        </div>
      </div>

      {/* 3 FOCUSED KPI CARDS */}
      <div className={`grid gap-4 ${isMobile ? 'grid-cols-1' : isTablet ? 'grid-cols-2' : 'grid-cols-3'}`}>
        <Card className="p-5 flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-[#8A7362]">Monthly Spend (Nov)</span>
            <Badge variant="blue">
              <TrendingUp className="w-3 h-3" /> +18% vs Oct
            </Badge>
          </div>
          <div>
            <p className="font-mono text-2xl font-bold text-[#4A3728] tabular-nums">1.450.000 ₫</p>
            <p className="text-xs text-[#8A7362] mt-1">
              All-time total: <span className="font-mono font-semibold text-[#4A3728]">{formatVND(allTimeSpend)}</span>
            </p>
          </div>
        </Card>

        <Card className="p-5 flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-[#8A7362]">Copies & Distinct Films</span>
            <Badge variant="success">+9 copies vs 7 in Oct</Badge>
          </div>
          <div>
            <p className="font-mono text-2xl font-bold text-[#4A3728] tabular-nums">
              {copies.length} <span className="text-sm font-sans font-medium text-[#8A7362]">Copies</span>
            </p>
            <p className="text-xs text-[#8A7362] mt-1">
              Across <span className="font-mono font-semibold text-[#4A3728]">{movies.length}</span> unique films
            </p>
          </div>
        </Card>

        <Card className={`p-5 flex flex-col justify-between gap-3 ${isTablet ? 'col-span-2' : ''}`}>
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-[#8A7362]">Avg. Cost / Copy</span>
            <Badge variant="brown">4K / Remux ({uhdPct}%)</Badge>
          </div>
          <div>
            <p className="font-mono text-2xl font-bold text-[#4A3728] tabular-nums">{formatVND(avgCost)}</p>
            <p className="text-xs text-[#8A7362] mt-1">
              Across {purchaseBatches.length} purchase batches
            </p>
          </div>
        </Card>
      </div>

      {/* CHARTS ROW */}
      <div className={`grid gap-5 ${isMobile || isTablet ? 'grid-cols-1' : 'grid-cols-12'}`}>
        <Card className={`${isMobile || isTablet ? '' : 'col-span-7'} p-5 flex flex-col justify-between`}>
          <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
            <div>
              <h3 className="text-sm font-semibold text-[#4A3728]">Spending & Purchase Trend</h3>
              <p className="text-xs text-[#8A7362]">Last 6 months • Hover bars for MoM details</p>
            </div>
            <div className="flex items-center bg-[#F6F0E8] p-0.5 rounded-lg border border-[#EAE0D5]">
              <button
                type="button"
                onClick={() => setTrendMode('spend')}
                className={`px-2.5 py-1 rounded-md text-xs font-medium cursor-pointer transition-colors ${
                  trendMode === 'spend' ? 'bg-white text-[#2B6EA6] shadow-xs' : 'text-[#8A7362]'
                }`}
              >
                Spend (VND)
              </button>
              <button
                type="button"
                onClick={() => setTrendMode('copies')}
                className={`px-2.5 py-1 rounded-md text-xs font-medium cursor-pointer transition-colors ${
                  trendMode === 'copies' ? 'bg-white text-[#2B6EA6] shadow-xs' : 'text-[#8A7362]'
                }`}
              >
                Copies Bought
              </button>
            </div>
          </div>

          <div className="h-52 flex items-end justify-between gap-3 sm:gap-5 pt-6 px-2 relative">
            {monthlyTrend.map((d, i) => {
              const val = trendMode === 'spend' ? d.spend : d.copies;
              const pct = Math.max(14, Math.round((val / maxVal) * 100));
              const isHov = hoveredIdx === i;
              const isCurrent = i === monthlyTrend.length - 1;
              return (
                <div
                  key={d.month}
                  onMouseEnter={() => setHoveredIdx(i)}
                  onMouseLeave={() => setHoveredIdx(null)}
                  className="flex-1 flex flex-col items-center gap-2 h-full justify-end relative cursor-pointer"
                >
                  {isHov && (
                    <div className="absolute -top-3 z-10 bg-[#4A3728] text-white text-[11px] px-2.5 py-1.5 rounded-lg shadow-lg whitespace-nowrap pointer-events-none">
                      <p className="font-semibold">{d.month} 2026 ({d.mom})</p>
                      <p className="font-mono text-[#B8DCF7]">{formatVND(d.spend)} • {d.copies} copies</p>
                    </div>
                  )}
                  <div className="w-full max-w-[46px] bg-[#F6F0E8] rounded-t-lg h-full flex items-end overflow-hidden">
                    <div
                      style={{ height: `${pct}%` }}
                      className={`w-full rounded-t-lg transition-all duration-300 ${
                        isHov || isCurrent ? 'bg-[#5AA9E6]' : 'bg-[#A67B5B]'
                      }`}
                    />
                  </div>
                  <span className={`text-xs font-medium ${isCurrent ? 'text-[#2B6EA6] font-semibold' : 'text-[#8A7362]'}`}>
                    {d.month}
                  </span>
                </div>
              );
            })}
          </div>
        </Card>

        <Card className={`${isMobile || isTablet ? '' : 'col-span-5'} p-5 flex flex-col justify-between`}>
          <div className="mb-4">
            <h3 className="text-sm font-semibold text-[#4A3728]">Collection by Genre</h3>
            <p className="text-xs text-[#8A7362]">Movie share & total spend per genre</p>
          </div>
          <div className="space-y-3">
            {genreStats.map((g, idx) => (
              <div key={g.genre} className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-[#4A3728]">
                    {g.genre}{' '}
                    <span className="font-mono text-[11px] text-[#8A7362]">
                      ({g.count} • {g.pct}%)
                    </span>
                  </span>
                  <span className="font-mono text-[11px] font-medium text-[#8A7362]">
                    {formatVND(g.spend)}
                  </span>
                </div>
                <div className="w-full h-2 bg-[#F6F0E8] rounded-full overflow-hidden">
                  <div
                    style={{ width: `${Math.max(10, Math.round((g.count / maxGenreCount) * 100))}%` }}
                    className={`h-full rounded-full ${idx % 2 === 0 ? 'bg-[#A67B5B]' : 'bg-[#5AA9E6]'}`}
                  />
                </div>
              </div>
            ))}
          </div>
        </Card>
      </div>

      {/* 2 BOTTOM INSIGHT CARDS */}
      <div className={`grid gap-5 ${isMobile ? 'grid-cols-1' : 'grid-cols-2'}`}>
        <Card className="p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-[#4A3728]">Recent Purchase Batches</h3>
            <span className="text-xs text-[#8A7362]">Last 4 batches</span>
          </div>
          <div className="divide-y divide-[#F6F0E8]">
            {purchaseBatches.slice(0, 4).map((b) => (
              <div
                key={b.id}
                onClick={() => onSelectBatch(b.id)}
                className="py-2.5 px-2 -mx-2 rounded-lg flex items-center justify-between hover:bg-[#F6F0E8] cursor-pointer transition-colors"
              >
                <div>
                  <p className="text-xs font-semibold text-[#4A3728]">{b.seller}</p>
                  <p className="text-[11px] font-mono text-[#8A7362]">
                    {b.purchaseDate} • {copies.filter((c) => c.purchaseBatchId === b.id).length} copies
                  </p>
                </div>
                <span className="font-mono text-xs font-semibold text-[#4A3728]">
                  {formatVND(b.totalPrice)}
                </span>
              </div>
            ))}
          </div>
        </Card>

        <Card className="p-5 flex flex-col justify-between gap-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-[#4A3728]">Library Highlights</h3>
            <Button variant="ghost" size="sm" onClick={onGoLibrary}>
              Open Library <ChevronRight className="w-3.5 h-3.5" />
            </Button>
          </div>
          <div className="space-y-1.5">
            <div className="flex justify-between text-xs">
              <span className="font-medium text-[#8A7362]">Watch Progress</span>
              <span className="font-mono text-[11px] font-semibold text-[#2E7D4F]">
                {watchedCount}/{movies.length} watched ({watchPct}%)
              </span>
            </div>
            <div className="w-full h-2.5 bg-[#F6F0E8] rounded-full overflow-hidden">
              <div style={{ width: `${watchPct}%` }} className="bg-[#2E7D4F] h-full rounded-full" />
            </div>
          </div>
          <div className="flex items-center justify-between pt-3 border-t border-[#F6F0E8] text-xs">
            <span className="text-[#8A7362] flex items-center gap-1.5">
              <HardDrive className="w-3.5 h-3.5 text-[#A67B5B]" />
              {storageLocations.length} Storage Drives
            </span>
            <span className="font-mono font-semibold text-[#4A3728]">{formatSize(totalGb)} stored</span>
          </div>
        </Card>
      </div>
    </div>
  );
}

// ============================================================================
// SCREEN 2: MOVIE LIBRARY (VIRTUALIZED DATATABLE / MOBILE CARDS / POSTER GRID)
// ============================================================================

function LibraryScreen({
  effectiveViewport,
  movies,
  copies,
  movieMap,
  storageMap,
  onSelectMovie,
  onOpenAdd,
  onDeleteCopy,
  onExport,
}) {
  const [globalSearch, setGlobalSearch] = useState('');
  const [viewMode, setViewMode] = useState('table'); // 'table' | 'grid'
  const [gridPage, setGridPage] = useState(1);
  const [gridPageSize, setGridPageSize] = useState(20);

  const isMobile = effectiveViewport === 'mobile';
  const isTablet = effectiveViewport === 'tablet';

  const enrichedCopies = useMemo(() => {
    const q = normalizeText(globalSearch);
    return copies
      .map((c) => {
        const m = movieMap[c.movieId];
        return {
          ...c,
          movie: m,
          title: m?.title || '',
          vietnameseTitle: m?.vietnameseTitle || '',
          releaseYear: m?.releaseYear || 0,
          genre: m?.genre || '',
          storageName: storageMap[c.storageLocationId]?.name || '—',
        };
      })
      .filter((row) => {
        if (!q) return true;
        return normalizeText(
          `${row.title} ${row.vietnameseTitle} ${row.catalogNumber} ${row.edition} ${row.seller}`
        ).includes(q);
      });
  }, [copies, movieMap, storageMap, globalSearch]);

  const filteredMovies = useMemo(() => {
    const ids = new Set(enrichedCopies.map((c) => c.movieId));
    return movies.filter((m) => ids.has(m.id));
  }, [enrichedCopies, movies]);

  // Generous column widths & minWidths — ZERO header cropping
  const columns = useMemo(
    () => [
      {
        key: 'catalogNumber',
        header: 'Catalog #',
        width: 130,
        minWidth: 120,
        sortable: true,
        filterType: 'text',
        sortFn: compareCatalogNumbers,
        render: (r) => (
          <span className="font-mono font-semibold text-[#2B6EA6] bg-[#EAF5FD] px-2 py-0.5 rounded-md">
            {r.catalogNumber}
          </span>
        ),
      },
      {
        key: 'title',
        header: 'Movie Title',
        width: 265,
        minWidth: 210,
        sortable: true,
        filterType: 'text',
        accessor: (r) => `${r.title} ${r.vietnameseTitle}`,
        render: (r) => (
          <div className="flex items-center gap-2.5 min-w-0">
            <PosterCover movie={r.movie} size="sm" />
            <div className="min-w-0">
              <p className="font-semibold text-[#4A3728] truncate">{r.title}</p>
              {r.vietnameseTitle && r.vietnameseTitle !== r.title && (
                <p className="text-[11px] text-[#8A7362] truncate">{r.vietnameseTitle}</p>
              )}
            </div>
          </div>
        ),
      },
      {
        key: 'releaseYear',
        header: 'Year',
        width: 115,
        minWidth: 105,
        sortable: true,
        filterType: 'text',
        render: (r) => <span className="font-mono text-[#8A7362]">{r.releaseYear}</span>,
      },
      {
        key: 'genre',
        header: 'Genre',
        width: 135,
        minWidth: 120,
        sortable: true,
        filterType: 'multi',
        render: (r) => <Badge variant="cream">{r.genre}</Badge>,
      },
      {
        key: 'quality',
        header: 'Quality',
        width: 135,
        minWidth: 120,
        sortable: true,
        filterType: 'multi',
        render: (r) => (
          <Badge variant={r.quality === '4K' ? 'blue' : r.quality === 'Remux' ? 'brown' : 'cream'}>
            {r.quality}
          </Badge>
        ),
      },
      {
        key: 'edition',
        header: 'Edition',
        width: 145,
        minWidth: 125,
        sortable: true,
        filterType: 'multi',
        render: (r) => <span className="text-[#8A7362]">{r.edition}</span>,
      },
      {
        key: 'storageName',
        header: 'Storage',
        width: 175,
        minWidth: 145,
        sortable: true,
        filterType: 'multi',
        render: (r) => <span className="text-[#4A3728]">{r.storageName}</span>,
      },
      {
        key: 'fileSizeGb',
        header: 'Size',
        width: 115,
        minWidth: 100,
        sortable: true,
        render: (r) => <span className="font-mono text-[#8A7362]">{formatSize(r.fileSizeGb)}</span>,
      },
      {
        key: 'purchaseDate',
        header: 'Purchased',
        width: 145,
        minWidth: 130,
        sortable: true,
        render: (r) => <span className="font-mono text-[#8A7362]">{r.purchaseDate}</span>,
      },
      {
        key: 'seller',
        header: 'Seller',
        width: 165,
        minWidth: 140,
        sortable: true,
        filterType: 'multi',
        render: (r) => <span className="text-[#8A7362]">{r.seller}</span>,
      },
      {
        key: 'price',
        header: 'Price',
        width: 140,
        minWidth: 125,
        sortable: true,
        render: (r) => (
          <span className="font-mono font-semibold text-[#4A3728]">{formatVND(r.price)}</span>
        ),
      },
      {
        key: 'actions',
        header: 'Actions',
        width: 88,
        minWidth: 80,
        sortable: false,
        render: (r) => (
          <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
            <Button variant="ghost" size="sm" className="px-1.5" onClick={() => onSelectMovie(r.movieId)}>
              <Edit3 className="w-3.5 h-3.5" />
            </Button>
            <Button variant="ghost" size="sm" className="px-1.5" onClick={() => onDeleteCopy(r.id)}>
              <Trash2 className="w-3.5 h-3.5 text-[#C0392B]" />
            </Button>
          </div>
        ),
      },
    ],
    [onSelectMovie, onDeleteCopy]
  );

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-[#4A3728]">Movie Library</h1>
          <p className="text-xs text-[#8A7362] mt-0.5">
            {enrichedCopies.length} copies • {filteredMovies.length} distinct films
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <CustomInput
            className="w-full sm:w-64"
            leftIcon={Search}
            clearable
            value={globalSearch}
            onChange={(e) => setGlobalSearch(e.target.value)}
            onClear={() => setGlobalSearch('')}
            placeholder='Search "mat biec", title, #...'
          />
          {!isMobile && (
            <Button variant="secondary" size="sm" onClick={() => onExport(enrichedCopies.length)}>
              <Download className="w-3.5 h-3.5" /> Export
            </Button>
          )}
          <div className="flex items-center border border-[#EAE0D5] bg-[#F6F0E8] rounded-lg p-0.5">
            <button
              type="button"
              onClick={() => setViewMode('table')}
              className={`px-2 py-1 rounded-md text-xs flex items-center gap-1 cursor-pointer ${
                viewMode === 'table' ? 'bg-white text-[#2B6EA6] font-medium shadow-xs' : 'text-[#8A7362]'
              }`}
            >
              <TableIcon className="w-3.5 h-3.5" /> {!isMobile && 'Table'}
            </button>
            <button
              type="button"
              onClick={() => setViewMode('grid')}
              className={`px-2 py-1 rounded-md text-xs flex items-center gap-1 cursor-pointer ${
                viewMode === 'grid' ? 'bg-white text-[#2B6EA6] font-medium shadow-xs' : 'text-[#8A7362]'
              }`}
            >
              <LayoutGrid className="w-3.5 h-3.5" /> {!isMobile && 'Grid'}
            </button>
          </div>
          {!isMobile && (
            <Button variant="primary" size="sm" onClick={onOpenAdd}>
              <Plus className="w-3.5 h-3.5" /> Add Movie
            </Button>
          )}
        </div>
      </div>

      {viewMode === 'grid' ? (
        <div className="space-y-4">
          <div className={`grid gap-4 ${isMobile ? 'grid-cols-2' : isTablet ? 'grid-cols-3' : 'grid-cols-5'}`}>
            {filteredMovies
              .slice((gridPage - 1) * gridPageSize, gridPage * gridPageSize)
              .map((m) => (
                <Card
                  key={m.id}
                  onClick={() => onSelectMovie(m.id)}
                  className="p-2.5 hover:border-[#5AA9E6] cursor-pointer transition-all"
                >
                  <PosterCover movie={m} size="md" />
                  <div className="mt-2.5 px-0.5">
                    <p className="text-xs font-semibold text-[#4A3728] truncate">{m.title}</p>
                    <div className="flex items-center justify-between mt-1">
                      <span className="text-[11px] text-[#8A7362]">
                        {copies.filter((c) => c.movieId === m.id).length} copy
                      </span>
                      {m.personalRating && (
                        <span className="flex items-center gap-0.5 font-mono text-[11px] font-semibold text-[#B46917]">
                          <Star className="w-3 h-3 fill-current" /> {m.personalRating}
                        </span>
                      )}
                    </div>
                  </div>
                </Card>
              ))}
          </div>
          <CustomPagination
            totalItems={filteredMovies.length}
            page={gridPage}
            pageSize={gridPageSize}
            onPageChange={setGridPage}
            onPageSizeChange={setGridPageSize}
          />
        </div>
      ) : isMobile ? (
        /* Touch-Friendly Mobile Card List */
        <div className="space-y-2.5">
          {enrichedCopies.slice(0, 20).map((r) => (
            <Card
              key={r.id}
              onClick={() => onSelectMovie(r.movieId)}
              className="p-3.5 flex items-center gap-3 active:bg-[#EAF5FD]/50 cursor-pointer"
            >
              <PosterCover movie={r.movie} size="sm" />
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-semibold text-[#4A3728] truncate">{r.title}</p>
                  <span className="font-mono text-[11px] font-semibold text-[#2B6EA6] shrink-0">
                    #{r.catalogNumber}
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-1.5 mt-1.5">
                  <Badge variant={r.quality === '4K' ? 'blue' : 'brown'}>{r.quality}</Badge>
                  <span className="text-[11px] text-[#8A7362]">{r.storageName}</span>
                  <span className="font-mono text-[11px] font-semibold text-[#4A3728] ml-auto">
                    {formatVND(r.price)}
                  </span>
                </div>
              </div>
            </Card>
          ))}
        </div>
      ) : (
        /* Virtualized Reusable DataTable (Desktop pins Catalog # + Title; Tablet pins Catalog # only) */
        <DataTable
          columns={columns}
          data={enrichedCopies}
          defaultPageSize={50}
          height={520}
          pinnedKeys={isTablet ? ['catalogNumber'] : ['catalogNumber', 'title']}
          onRowClick={(r) => onSelectMovie(r.movieId)}
        />
      )}
    </div>
  );
}

// ============================================================================
// SCREEN 3: PURCHASES (REUSING <DataTable />)
// ============================================================================

function PurchasesScreen({ effectiveViewport, batches, copies, onSelectBatch, onCreateBatch, onStartImport }) {
  const [newOpen, setNewOpen] = useState(false);
  const [seller, setSeller] = useState('');
  const [date, setDate] = useState('2026-11-30');
  const [total, setTotal] = useState('350000');

  const isMobile = effectiveViewport === 'mobile';

  const enrichedBatches = useMemo(
    () =>
      batches.map((b) => ({
        ...b,
        copyCount: copies.filter((c) => c.purchaseBatchId === b.id).length,
      })),
    [batches, copies]
  );

  const columns = useMemo(
    () => [
      { key: 'purchaseDate', header: 'Purchase Date', width: 145, minWidth: 130, sortable: true, render: (b) => <span className="font-mono text-[#8A7362]">{b.purchaseDate}</span> },
      { key: 'seller', header: 'Seller', width: 200, minWidth: 160, sortable: true, filterType: 'multi', render: (b) => <span className="font-semibold text-[#4A3728]">{b.seller}</span> },
      { key: 'copyCount', header: 'Copies', width: 120, minWidth: 105, sortable: true, render: (b) => <Badge variant="blue">{b.copyCount} copies</Badge> },
      { key: 'totalPrice', header: 'Total Cost', width: 150, minWidth: 130, sortable: true, render: (b) => <span className="font-mono font-semibold text-[#4A3728]">{formatVND(b.totalPrice)}</span> },
      { key: 'sourceFilename', header: 'Source Workbook', width: 230, minWidth: 180, filterType: 'text', render: (b) => <span className="font-mono text-[#8A7362]">{b.sourceFilename || 'Manual'}</span> },
      { key: 'notes', header: 'Notes', width: 240, minWidth: 160, render: (b) => <span className="text-[#8A7362]">{b.notes || '—'}</span> },
    ],
    []
  );

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-[#4A3728]">Purchase Batches</h1>
          <p className="text-xs text-[#8A7362] mt-0.5">Track seller invoices, costs, and linked movie copies</p>
        </div>
        <div className="flex gap-2">
          <Button variant="secondary" size="sm" onClick={() => setNewOpen(true)}>
            <Plus className="w-3.5 h-3.5" /> New Batch
          </Button>
          <Button variant="primary" size="sm" onClick={onStartImport}>
            <UploadCloud className="w-3.5 h-3.5" /> Import Excel
          </Button>
        </div>
      </div>

      {isMobile ? (
        <div className="space-y-2.5">
          {enrichedBatches.map((b) => (
            <Card key={b.id} onClick={() => onSelectBatch(b.id)} className="p-4 space-y-1.5 cursor-pointer">
              <div className="flex justify-between items-center">
                <span className="text-sm font-semibold text-[#4A3728]">{b.seller}</span>
                <span className="font-mono text-xs font-semibold text-[#4A3728]">{formatVND(b.totalPrice)}</span>
              </div>
              <div className="flex items-center justify-between text-xs text-[#8A7362]">
                <span className="font-mono">{b.purchaseDate}</span>
                <Badge variant="blue">{b.copyCount} copies</Badge>
              </div>
            </Card>
          ))}
        </div>
      ) : (
        <DataTable
          columns={columns}
          data={enrichedBatches}
          defaultPageSize={20}
          height={400}
          pinnedKeys={['purchaseDate']}
          onRowClick={(b) => onSelectBatch(b.id)}
        />
      )}

      <Modal
        open={newOpen}
        onClose={() => setNewOpen(false)}
        title="New Purchase Batch"
        maxWidth="max-w-lg"
        footer={
          <>
            <Button variant="secondary" onClick={() => setNewOpen(false)}>Cancel</Button>
            <Button
              variant="primary"
              disabled={!seller.trim()}
              onClick={() => {
                onCreateBatch({
                  id: `batch-${Date.now()}`,
                  purchaseDate: date,
                  seller: seller.trim(),
                  totalPrice: Number(total) || 0,
                  currency: 'VND',
                  sourceFilename: null,
                  notes: 'Manual entry',
                });
                setSeller('');
                setNewOpen(false);
              }}
            >
              Create Batch
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <div>
            <Label required>Seller Name</Label>
            <CustomInput value={seller} onChange={(e) => setSeller(e.target.value)} placeholder="e.g. HDViet Archive" />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <Label>Purchase Date</Label>
              <CustomDatePicker value={date} onChange={setDate} />
            </div>
            <div>
              <Label>Total Cost (VND)</Label>
              <CustomInput type="number" inputClassName="font-mono" value={total} onChange={(e) => setTotal(e.target.value)} />
            </div>
          </div>
        </div>
      </Modal>
    </div>
  );
}

// ============================================================================
// ADD MOVIE MODAL, MOVIE DETAIL DRAWER & BATCH DETAIL DRAWER
// ============================================================================

function AddMovieModal({ open, onClose, storageLocations, onCreate }) {
  const [title, setTitle] = useState('');
  const [vnTitle, setVnTitle] = useState('');
  const [year, setYear] = useState('2024');
  const [genre, setGenre] = useState('Sci-Fi');
  const [catalogNumber, setCatalogNumber] = useState('0059');
  const [quality, setQuality] = useState('4K');
  const [edition, setEdition] = useState('Steelbook');
  const [storageId, setStorageId] = useState(storageLocations[0]?.id || '');
  const [purchaseDate, setPurchaseDate] = useState('2026-11-30');
  const [price, setPrice] = useState('250000');

  const handleSubmit = (e) => {
    e?.preventDefault();
    if (!title.trim()) return;
    const movieId = `mov-${Date.now()}`;
    onCreate({
      movie: {
        id: movieId,
        title: title.trim(),
        vietnameseTitle: vnTitle.trim() || title.trim(),
        releaseYear: Number(year) || 2024,
        genre,
        overview: 'Added via CineVault owner catalog.',
        watchStatus: 'UNWATCHED',
        personalRating: null,
        isFavorite: false,
        posterGradient: 'from-[#A67B5B] via-[#5AA9E6] to-[#4A3728]',
      },
      copy: {
        id: `copy-${Date.now()}`,
        movieId,
        catalogNumber: catalogNumber.trim(),
        quality,
        edition,
        fileSizeGb: 62.5,
        storageLocationId: storageId,
        purchaseDate,
        seller: 'Manual Entry',
        price: Number(price) || 0,
        currency: 'VND',
      },
    });
    setTitle('');
    setVnTitle('');
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Add Movie & First Copy"
      subtitle="Spacious 3-part modal with Portal-based dropdowns and date picker"
      maxWidth="max-w-2xl"
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>Cancel</Button>
          <Button variant="primary" onClick={handleSubmit} disabled={!title.trim()}>
            <Check className="w-3.5 h-3.5" /> Save Movie & Copy
          </Button>
        </>
      }
    >
      <form onSubmit={handleSubmit} className="space-y-5">
        <div className="flex items-center justify-between bg-[#EAF5FD] px-4 py-2.5 rounded-xl border border-[#B8DCF7]">
          <span className="text-xs font-medium text-[#2B6EA6]">TMDB Quick Auto-Fill (P1)</span>
          <Button
            variant="soft"
            size="sm"
            onClick={() => {
              setTitle('Dune: Part One');
              setVnTitle('Hành Tinh Cát');
              setYear('2021');
              setGenre('Sci-Fi');
            }}
          >
            <Sparkles className="w-3.5 h-3.5" /> Auto-fill Sample
          </Button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <Label required>Movie Title</Label>
            <CustomInput required value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Dune: Part One" />
          </div>
          <div>
            <Label>Vietnamese Title</Label>
            <CustomInput value={vnTitle} onChange={(e) => setVnTitle(e.target.value)} placeholder="e.g. Hành Tinh Cát" />
          </div>
          <div>
            <Label>Release Year</Label>
            <CustomInput type="number" inputClassName="font-mono" value={year} onChange={(e) => setYear(e.target.value)} />
          </div>
          <div>
            <Label>Genre</Label>
            <CustomSelect
              value={genre}
              onChange={setGenre}
              options={['Sci-Fi', 'Drama', 'Action', 'Thriller', 'Animation', 'Romance', 'Crime'].map((g) => ({
                value: g,
                label: g,
              }))}
            />
          </div>
          <div>
            <Label>Catalog #</Label>
            <CustomInput inputClassName="font-mono" value={catalogNumber} onChange={(e) => setCatalogNumber(e.target.value)} />
          </div>
          <div>
            <Label>Quality</Label>
            <CustomSelect
              value={quality}
              onChange={setQuality}
              options={['4K', 'Remux', '1080p', '720p'].map((q) => ({ value: q, label: q }))}
            />
          </div>
          <div>
            <Label>Edition</Label>
            <CustomSelect value={edition} onChange={setEdition} options={EDITIONS.map((ed) => ({ value: ed, label: ed }))} />
          </div>
          <div>
            <Label>Storage Location</Label>
            <CustomSelect
              searchable
              value={storageId}
              onChange={setStorageId}
              options={storageLocations.map((l) => ({ value: l.id, label: l.name }))}
            />
          </div>
          <div>
            <Label>Purchase Date</Label>
            <CustomDatePicker value={purchaseDate} onChange={setPurchaseDate} />
          </div>
          <div>
            <Label>Price (VND)</Label>
            <CustomInput type="number" inputClassName="font-mono" value={price} onChange={(e) => setPrice(e.target.value)} />
          </div>
        </div>
      </form>
    </Modal>
  );
}

function MovieDetailDrawer({
  movie,
  copies,
  storageLocations,
  storageMap,
  onClose,
  onUpdateMovie,
  onAddCopy,
  onDeleteCopy,
  addToast,
}) {
  const [adding, setAdding] = useState(false);
  const [form, setForm] = useState({
    catalogNumber: '0065',
    quality: '4K',
    edition: 'Steelbook',
    storageLocationId: storageLocations[0]?.id || '',
    price: '240000',
  });

  if (!movie) return null;

  return (
    <SlideOverDrawer
      open={Boolean(movie)}
      onClose={onClose}
      title={movie.title}
      subtitle={`${movie.vietnameseTitle || ''} • ${movie.releaseYear} • ${movie.genre}`}
    >
      <div className="space-y-6">
        <div className="flex gap-4">
          <PosterCover movie={movie} size="lg" />
          <div className="flex-1 space-y-2.5">
            <div className="flex flex-wrap gap-1.5">
              <Badge variant="blue">{movie.genre}</Badge>
              <Badge variant="cream">{movie.releaseYear}</Badge>
            </div>
            <p className="text-xs text-[#8A7362] leading-relaxed">{movie.overview}</p>
            <div className="flex flex-wrap gap-2 pt-1">
              <Button variant="soft" size="sm" onClick={() => addToast('Synced metadata with TMDB.', 'success')}>
                <Sparkles className="w-3.5 h-3.5" /> Enrich TMDB
              </Button>
              <Button
                variant="secondary"
                size="sm"
                onClick={() => onUpdateMovie(movie.id, { isFavorite: !movie.isFavorite })}
              >
                <Heart className={`w-3.5 h-3.5 ${movie.isFavorite ? 'text-[#C0392B] fill-[#C0392B]' : ''}`} />
                {movie.isFavorite ? 'Favorited' : 'Favorite'}
              </Button>
            </div>
          </div>
        </div>

        <Card className="p-4 bg-[#FDFBF7] flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs font-semibold text-[#4A3728] mb-1.5">Watch Status</p>
            <div className="flex gap-1.5">
              {['UNWATCHED', 'WATCHING', 'WATCHED'].map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => onUpdateMovie(movie.id, { watchStatus: st })}
                  className={`px-2.5 py-1 rounded-md text-[11px] font-medium border cursor-pointer ${
                    movie.watchStatus === st
                      ? 'bg-[#5AA9E6] text-white border-[#5AA9E6]'
                      : 'bg-white text-[#8A7362] border-[#EAE0D5]'
                  }`}
                >
                  {st}
                </button>
              ))}
            </div>
          </div>
          <div className="w-28">
            <p className="text-xs font-semibold text-[#4A3728] mb-1.5">Rating</p>
            <CustomSelect
              size="sm"
              value={movie.personalRating || ''}
              onChange={(v) => onUpdateMovie(movie.id, { personalRating: v ? Number(v) : null })}
              options={[
                { value: '', label: 'Unrated' },
                ...[10, 9.5, 9, 8.5, 8, 7.5, 7].map((r) => ({ value: r, label: `${r} / 10` })),
              ]}
            />
          </div>
        </Card>

        <div>
          <div className="flex items-center justify-between mb-3">
            <h4 className="text-sm font-semibold text-[#4A3728]">Owned Copies ({copies.length})</h4>
            <Button variant="soft" size="sm" onClick={() => setAdding((v) => !v)}>
              <Plus className="w-3.5 h-3.5" /> Add Copy
            </Button>
          </div>

          {adding && (
            <Card className="p-4 mb-3 bg-[#FDFBF7] space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label>Catalog #</Label>
                  <CustomInput inputClassName="font-mono" value={form.catalogNumber} onChange={(e) => setForm({ ...form, catalogNumber: e.target.value })} />
                </div>
                <div>
                  <Label>Quality</Label>
                  <CustomSelect
                    value={form.quality}
                    onChange={(v) => setForm({ ...form, quality: v })}
                    options={['4K', 'Remux', '1080p', '720p'].map((q) => ({ value: q, label: q }))}
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2">
                <Button variant="ghost" size="sm" onClick={() => setAdding(false)}>Cancel</Button>
                <Button
                  variant="primary"
                  size="sm"
                  onClick={() => {
                    onAddCopy({
                      id: `copy-${Date.now()}`,
                      movieId: movie.id,
                      ...form,
                      fileSizeGb: 64.0,
                      purchaseDate: '2026-11-30',
                      seller: 'Manual Entry',
                      price: Number(form.price) || 0,
                      currency: 'VND',
                    });
                    setAdding(false);
                  }}
                >
                  Save Copy
                </Button>
              </div>
            </Card>
          )}

          <div className="space-y-2.5">
            {copies.map((c) => (
              <Card key={c.id} className="p-3.5 flex items-start justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs font-semibold text-[#2B6EA6] bg-[#EAF5FD] px-2 py-0.5 rounded">
                      #{c.catalogNumber}
                    </span>
                    <Badge variant={c.quality === '4K' ? 'blue' : 'brown'}>{c.quality}</Badge>
                    <span className="text-xs font-medium text-[#4A3728]">{c.edition}</span>
                  </div>
                  <p className="text-xs text-[#8A7362] mt-1.5">
                    {storageMap[c.storageLocationId]?.name} • {formatSize(c.fileSizeGb)} •{' '}
                    <span className="font-mono font-semibold text-[#4A3728]">{formatVND(c.price)}</span>
                  </p>
                </div>
                <Button variant="ghost" size="sm" onClick={() => onDeleteCopy(c.id)}>
                  <Trash2 className="w-3.5 h-3.5 text-[#C0392B]" />
                </Button>
              </Card>
            ))}
          </div>
        </div>
      </div>
    </SlideOverDrawer>
  );
}

function BatchDetailDrawer({ batch, copies, movieMap, onClose, onSelectMovie }) {
  if (!batch) return null;
  return (
    <SlideOverDrawer open={Boolean(batch)} onClose={onClose} title={batch.seller} subtitle={batch.purchaseDate}>
      <div className="space-y-5">
        <Card className="p-4 bg-[#FDFBF7] grid grid-cols-2 gap-3 text-xs">
          <div>
            <p className="text-[#8A7362]">Total Spend</p>
            <p className="font-mono font-semibold text-sm text-[#4A3728] mt-0.5">{formatVND(batch.totalPrice)}</p>
          </div>
          <div>
            <p className="text-[#8A7362]">Source File</p>
            <p className="font-mono text-[#4A3728] mt-0.5 truncate">{batch.sourceFilename || 'Manual'}</p>
          </div>
        </Card>
        <div className="space-y-2">
          <h4 className="text-xs font-semibold uppercase tracking-wider text-[#8A7362]">
            Linked Copies ({copies.length})
          </h4>
          {copies.map((c) => {
            const m = movieMap[c.movieId];
            return (
              <Card
                key={c.id}
                onClick={() => m && onSelectMovie(m.id)}
                className="p-3 flex items-center justify-between hover:border-[#5AA9E6] cursor-pointer"
              >
                <div>
                  <p className="text-xs font-semibold text-[#4A3728]">{m?.title}</p>
                  <p className="font-mono text-[11px] text-[#8A7362]">
                    #{c.catalogNumber} • {c.quality} • {c.edition}
                  </p>
                </div>
                <span className="font-mono text-xs font-semibold text-[#4A3728]">{formatVND(c.price)}</span>
              </Card>
            );
          })}
        </div>
      </div>
    </SlideOverDrawer>
  );
}

// ============================================================================
// SCREEN 4: EXCEL IMPORT WIZARD (4 STEPS)
// ============================================================================

function ImportWizardScreen({ storageLocations, onCommit, onGoLibrary }) {
  const [step, setStep] = useState(1);
  const [purchaseDate, setPurchaseDate] = useState('2026-11-30');
  const [seller, setSeller] = useState('HDViet Archive');
  const [loaded, setLoaded] = useState(false);
  const [rows, setRows] = useState(SAMPLE_IMPORT_ROWS);
  const [committed, setCommitted] = useState(false);

  const accepted = rows.filter((r) => r.decision !== 'SKIP' && r.status !== 'INVALID');

  const updateRow = (id, patch) => {
    setRows((prev) =>
      prev.map((r) => {
        if (r.id !== id) return r;
        const next = { ...r, ...patch };
        if (next.status === 'INVALID' && next.title.trim()) {
          next.status = 'VALID';
          next.decision = 'CREATE_MOVIE_AND_COPY';
        }
        return next;
      })
    );
  };

  const handleCommit = () => {
    const batchId = `batch-imp-${Date.now()}`;
    const newMovies = [];
    const newCopies = [];
    accepted.forEach((r, idx) => {
      let movieId = r.matchedMovieId;
      if (r.decision === 'CREATE_MOVIE_AND_COPY' || !movieId) {
        movieId = `mov-imp-${Date.now()}-${idx}`;
        newMovies.push({
          id: movieId,
          title: r.title,
          vietnameseTitle: r.vietnameseTitle || r.title,
          releaseYear: Number(r.releaseYear) || 2020,
          genre: 'Sci-Fi',
          overview: 'Imported via Excel Import Wizard.',
          watchStatus: 'UNWATCHED',
          personalRating: null,
          isFavorite: false,
          posterGradient: 'from-[#A67B5B] via-[#5AA9E6] to-[#4A3728]',
        });
      }
      newCopies.push({
        id: `copy-imp-${Date.now()}-${idx}`,
        movieId,
        catalogNumber: r.catalogNumber,
        quality: r.quality,
        edition: r.edition,
        fileSizeGb: Number(r.fileSizeGb) || 40,
        storageLocationId: r.storageLocationId || storageLocations[0]?.id,
        purchaseBatchId: batchId,
        purchaseDate,
        seller,
        price: Number(r.price) || 240000,
        currency: 'VND',
      });
    });

    onCommit({
      batch: {
        id: batchId,
        purchaseDate,
        seller,
        totalPrice: newCopies.reduce((s, c) => s + c.price, 0),
        currency: 'VND',
        sourceFilename: 'hdviet_sample_nov2026.xlsx',
        notes: 'Imported via Wizard',
      },
      newMovies,
      newCopies,
    });
    setCommitted(true);
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h1 className="text-xl font-semibold tracking-tight text-[#4A3728]">Excel Import Wizard</h1>
        <p className="text-xs text-[#8A7362] mt-0.5">4-step atomic import with column mapping and duplicate handling</p>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
        {['1. Upload', '2. Mapping', '3. Preview', '4. Commit'].map((label, idx) => {
          const n = idx + 1;
          const active = step === n && !committed;
          const done = step > n || committed;
          return (
            <div
              key={label}
              className={`p-3 rounded-xl border text-xs font-medium flex items-center gap-2 ${
                active
                  ? 'border-[#B8DCF7] bg-[#EAF5FD] text-[#2B6EA6]'
                  : done
                  ? 'border-[#C5E8D0] bg-[#E7F6EC] text-[#2E7D4F]'
                  : 'border-[#EAE0D5] bg-white text-[#8A7362]'
              }`}
            >
              {done && <Check className="w-3.5 h-3.5" />}
              <span className="truncate">{label}</span>
            </div>
          );
        })}
      </div>

      {step === 1 && (
        <Card className="p-5 space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <Label required>Purchase Date</Label>
              <CustomDatePicker value={purchaseDate} onChange={setPurchaseDate} />
            </div>
            <div>
              <Label required>Seller</Label>
              <CustomInput value={seller} onChange={(e) => setSeller(e.target.value)} />
            </div>
          </div>
          <div className="border-2 border-dashed border-[#DCD0C0] rounded-xl p-8 text-center bg-[#FDFBF7]">
            <UploadCloud className="w-7 h-7 text-[#A67B5B] mx-auto mb-2" />
            {loaded ? (
              <p className="text-sm font-semibold text-[#2E7D4F]">hdviet_sample_nov2026.xlsx loaded (4 rows)</p>
            ) : (
              <>
                <p className="text-sm font-medium text-[#4A3728]">Drop .xlsx workbook or load a sample</p>
                <div className="mt-3">
                  <Button variant="primary" size="sm" onClick={() => setLoaded(true)}>
                    <FileSpreadsheet className="w-3.5 h-3.5" /> Load Sample .xlsx
                  </Button>
                </div>
              </>
            )}
          </div>
          <div className="flex justify-end">
            <Button variant="primary" disabled={!loaded} onClick={() => setStep(2)}>
              Continue <ArrowRight className="w-3.5 h-3.5" />
            </Button>
          </div>
        </Card>
      )}

      {step === 2 && (
        <Card className="p-5 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <Label>Saved Seller Template (P1)</Label>
              <CustomSelect
                value="tpl-1"
                onChange={() => {}}
                options={[
                  { value: 'tpl-1', label: 'HDViet Standard Sheet' },
                  { value: 'tpl-2', label: 'DiscShop VN Invoice' },
                ]}
              />
            </div>
            <div>
              <Label>Worksheet</Label>
              <CustomSelect
                value="DanhSachPhim"
                onChange={() => {}}
                options={[{ value: 'DanhSachPhim', label: 'DanhSachPhim (4 rows)' }]}
              />
            </div>
          </div>
          <div className="flex justify-between pt-2">
            <Button variant="secondary" onClick={() => setStep(1)}>
              <ArrowLeft className="w-3.5 h-3.5" /> Back
            </Button>
            <Button variant="primary" onClick={() => setStep(3)}>
              Preview Rows <ArrowRight className="w-3.5 h-3.5" />
            </Button>
          </div>
        </Card>
      )}

      {step === 3 && (
        <div className="space-y-3">
          {rows.map((row) => (
            <Card key={row.id} className="p-4 space-y-2.5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="font-mono text-xs text-[#2B6EA6]">#{row.catalogNumber}</span>
                  <Badge variant={row.status === 'VALID' ? 'success' : row.status === 'DUPLICATE' ? 'warning' : 'danger'}>
                    {row.status}
                  </Badge>
                  <span className="text-xs font-semibold text-[#4A3728]">{row.title || '(Missing Title)'}</span>
                  <Badge variant={row.quality === '4K' ? 'blue' : 'brown'}>{row.quality}</Badge>
                </div>
                <CustomSelect
                  size="sm"
                  className="w-full sm:w-52"
                  value={row.decision}
                  onChange={(v) => updateRow(row.id, { decision: v })}
                  options={[
                    { value: 'CREATE_MOVIE_AND_COPY', label: 'Create Separate Movie' },
                    { value: 'LINK_MOVIE_ADD_COPY', label: 'Link & Add New Copy' },
                    { value: 'SKIP', label: 'Skip Row' },
                  ]}
                />
              </div>
              {row.status === 'INVALID' && (
                <CustomInput
                  placeholder="Fix missing Title inline (e.g. Train to Busan)..."
                  value={row.title}
                  onChange={(e) => updateRow(row.id, { title: e.target.value })}
                />
              )}
            </Card>
          ))}
          <div className="flex justify-between pt-2">
            <Button variant="secondary" onClick={() => setStep(2)}>
              <ArrowLeft className="w-3.5 h-3.5" /> Back
            </Button>
            <Button variant="primary" onClick={() => setStep(4)}>
              Review Commit ({accepted.length} rows) <ArrowRight className="w-3.5 h-3.5" />
            </Button>
          </div>
        </div>
      )}

      {step === 4 && (
        <Card className="p-6 text-center space-y-4">
          {committed ? (
            <>
              <CheckCircle2 className="w-10 h-10 text-[#2E7D4F] mx-auto" />
              <h3 className="text-base font-semibold text-[#4A3728]">Import Committed Atomically!</h3>
              <p className="text-xs text-[#8A7362]">Appended {accepted.length} copies to your live Library.</p>
              <Button variant="primary" onClick={onGoLibrary}>
                Open Library <ArrowRight className="w-3.5 h-3.5" />
              </Button>
            </>
          ) : (
            <>
              <h3 className="text-base font-semibold text-[#4A3728]">
                Ready to commit {accepted.length} copies for "{seller}"
              </h3>
              <div className="flex justify-center gap-2">
                <Button variant="secondary" onClick={() => setStep(3)}>Back</Button>
                <Button variant="primary" onClick={handleCommit}>
                  <Check className="w-3.5 h-3.5" /> Confirm & Commit
                </Button>
              </div>
            </>
          )}
        </Card>
      )}
    </div>
  );
}

// ============================================================================
// SCREEN 5: DISCOVER (WATCHLIST, COLLECTIONS & RANDOM PICKER)
// ============================================================================

function DiscoverScreen({ movies, watchlist, setWatchlist, collections, setCollections, onSelectMovie, onPickRandom, addToast }) {
  const [tab, setTab] = useState('watchlist');
  const [newTitle, setNewTitle] = useState('');
  const [intention, setIntention] = useState('BUY');
  const [newColName, setNewColName] = useState('');

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-[#4A3728]">Discover</h1>
          <p className="text-xs text-[#8A7362] mt-0.5">Manage your Watchlist, Collections & Random Picker</p>
        </div>
        <Button variant="soft" size="sm" onClick={onPickRandom}>
          <Dices className="w-3.5 h-3.5" /> Random Movie Picker
        </Button>
      </div>

      <div className="flex items-center gap-6 border-b border-[#EAE0D5]">
        {[
          { id: 'watchlist', label: 'Watchlist', icon: Bookmark },
          { id: 'collections', label: 'Collections', icon: FolderKanban },
        ].map((t) => {
          const active = tab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`relative py-2.5 text-xs font-medium flex items-center gap-1.5 cursor-pointer ${
                active ? 'text-[#4A3728] font-semibold' : 'text-[#8A7362] hover:text-[#4A3728]'
              }`}
            >
              <t.icon className="w-3.5 h-3.5" />
              {t.label}
              {active && <span className="absolute bottom-0 left-0 right-0 h-[2px] bg-[#5AA9E6] rounded-full" />}
            </button>
          );
        })}
      </div>

      {tab === 'watchlist' ? (
        <div className="space-y-4">
          <Card className="p-3.5 flex flex-col sm:flex-row gap-2.5">
            <CustomInput className="flex-1" value={newTitle} onChange={(e) => setNewTitle(e.target.value)} placeholder="Add movie to Watchlist..." />
            <CustomSelect
              className="sm:w-36"
              value={intention}
              onChange={setIntention}
              options={[
                { value: 'BUY', label: 'To Buy' },
                { value: 'WATCH', label: 'To Watch' },
              ]}
            />
            <Button
              variant="primary"
              onClick={() => {
                if (!newTitle.trim()) return;
                setWatchlist((prev) => [
                  { id: `wl-${Date.now()}`, title: newTitle.trim(), releaseYear: 2025, intention, notes: 'Added manually' },
                  ...prev,
                ]);
                setNewTitle('');
                addToast('Added to Watchlist.', 'success');
              }}
            >
              <Plus className="w-3.5 h-3.5" /> Add
            </Button>
          </Card>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {watchlist.map((w) => (
              <Card key={w.id} className="p-4 flex flex-col justify-between gap-3">
                <div>
                  <div className="flex justify-between items-center">
                    <Badge variant={w.intention === 'BUY' ? 'warning' : 'blue'}>
                      {w.intention === 'BUY' ? 'To Buy' : 'To Watch'}
                    </Badge>
                    <span className="font-mono text-xs text-[#8A7362]">{w.releaseYear}</span>
                  </div>
                  <h4 className="text-sm font-semibold text-[#4A3728] mt-2">{w.title}</h4>
                  <p className="text-xs text-[#8A7362] mt-1">{w.notes}</p>
                </div>
                <div className="flex justify-end">
                  <Button variant="ghost" size="sm" onClick={() => setWatchlist((prev) => prev.filter((x) => x.id !== w.id))}>
                    <Trash2 className="w-3.5 h-3.5 text-[#C0392B]" />
                  </Button>
                </div>
              </Card>
            ))}
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          <Card className="p-3.5 flex gap-2.5">
            <CustomInput className="flex-1" value={newColName} onChange={(e) => setNewColName(e.target.value)} placeholder="New collection name..." />
            <Button
              variant="primary"
              onClick={() => {
                if (!newColName.trim()) return;
                setCollections((prev) => [
                  ...prev,
                  { id: `col-${Date.now()}`, name: newColName.trim(), description: 'Custom list', movieIds: [movies[0].id] },
                ]);
                setNewColName('');
                addToast('Collection created.', 'success');
              }}
            >
              <Plus className="w-3.5 h-3.5" /> Create
            </Button>
          </Card>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {collections.map((col) => (
              <Card key={col.id} className="p-4 space-y-3">
                <div className="flex items-start justify-between">
                  <div>
                    <h4 className="text-sm font-semibold text-[#4A3728]">{col.name}</h4>
                    <p className="text-xs text-[#8A7362] mt-0.5">{col.description}</p>
                  </div>
                  <Button variant="ghost" size="sm" onClick={() => setCollections((prev) => prev.filter((c) => c.id !== col.id))}>
                    <Trash2 className="w-3.5 h-3.5 text-[#C0392B]" />
                  </Button>
                </div>
                <div className="flex gap-2 overflow-x-auto pb-1">
                  {col.movieIds
                    .map((id) => movies.find((m) => m.id === id))
                    .filter(Boolean)
                    .map((m) => (
                      <div key={m.id} onClick={() => onSelectMovie(m.id)} className="cursor-pointer shrink-0">
                        <PosterCover movie={m} size="sm" />
                      </div>
                    ))}
                </div>
              </Card>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

// ============================================================================
// SCREEN 6: SETTINGS
// ============================================================================

function SettingsScreen({ storageLocations, setStorageLocations, copies, onExportAll, addToast }) {
  const [name, setName] = useState('');
  const [kind, setKind] = useState('External HDD');

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h1 className="text-xl font-semibold tracking-tight text-[#4A3728]">Settings</h1>
        <p className="text-xs text-[#8A7362] mt-0.5">Owner profile, storage locations CRUD & backup exports</p>
      </div>

      <Card className="p-5 space-y-4">
        <h3 className="text-sm font-semibold text-[#4A3728]">Storage Locations</h3>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!name.trim()) return;
            setStorageLocations((prev) => [
              ...prev,
              { id: `loc-${Date.now()}`, name: name.trim(), kind, capacityGb: 4000, notes: 'Owner storage' },
            ]);
            setName('');
            addToast(`Added "${name.trim()}"`, 'success');
          }}
          className="flex flex-col sm:flex-row gap-2.5"
        >
          <CustomInput className="flex-1" value={name} onChange={(e) => setName(e.target.value)} placeholder="Drive / NAS / Shelf name..." />
          <CustomSelect
            className="sm:w-44"
            value={kind}
            onChange={setKind}
            options={[
              { value: 'NAS', label: 'NAS' },
              { value: 'External HDD', label: 'External HDD' },
              { value: 'Physical Shelf', label: 'Physical Shelf' },
            ]}
          />
          <Button type="submit" variant="primary">Add</Button>
        </form>

        <div className="divide-y divide-[#F6F0E8]">
          {storageLocations.map((l) => {
            const count = copies.filter((c) => c.storageLocationId === l.id).length;
            return (
              <div key={l.id} className="py-3 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-medium text-[#4A3728]">{l.name}</span>
                  <Badge variant="cream">{l.kind}</Badge>
                </div>
                <div className="flex items-center gap-2">
                  <span className="font-mono text-xs text-[#8A7362]">{count} copies</span>
                  <Button
                    variant="ghost"
                    size="sm"
                    disabled={count > 0}
                    onClick={() => setStorageLocations((prev) => prev.filter((x) => x.id !== l.id))}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </Button>
                </div>
              </div>
            );
          })}
        </div>
      </Card>

      <Card className="p-5 flex items-center justify-between gap-4">
        <div>
          <h3 className="text-sm font-semibold text-[#4A3728]">Database Backup & Export</h3>
          <p className="text-xs text-[#8A7362] mt-0.5">Export all owned copies to Excel (.xlsx).</p>
        </div>
        <Button variant="primary" onClick={onExportAll}>
          <Download className="w-3.5 h-3.5" /> Export .xlsx
        </Button>
      </Card>
    </div>
  );
}

// ============================================================================
// SCREEN 7: UI KIT & DESIGN SYSTEM
// ============================================================================

function UIKitScreen({ addToast }) {
  const [demoSelect, setDemoSelect] = useState('4K');
  const [demoDate, setDemoDate] = useState('2026-11-30');

  const swatches = [
    { name: 'Cream Canvas (70%)', hex: '#FDFBF7', text: '#4A3728' },
    { name: 'Elevated White', hex: '#FFFFFF', text: '#4A3728' },
    { name: 'Warm Surface', hex: '#F6F0E8', text: '#4A3728' },
    { name: 'Caramel Brown (20%)', hex: '#A67B5B', text: '#FFFFFF' },
    { name: 'Soft Mocha Text', hex: '#4A3728', text: '#FFFFFF' },
    { name: 'Baby Blue Action (10%)', hex: '#5AA9E6', text: '#FFFFFF' },
    { name: 'Baby Blue Soft', hex: '#EAF5FD', text: '#2B6EA6' },
    { name: 'Deep Sky Text', hex: '#2B6EA6', text: '#FFFFFF' },
  ];

  const demoRows = [
    { id: 'd1', code: '0001', name: 'Interstellar', quality: '4K', price: 240000 },
    { id: 'd2', code: '0002', name: 'Mắt biếc', quality: 'Remux', price: 320000 },
    { id: 'd3', code: '0003', name: 'Dune: Part Two', quality: '4K', price: 260000 },
  ];

  const demoCols = [
    { key: 'code', header: 'Catalog #', width: 130, minWidth: 120, sortable: true, filterType: 'text', render: (r) => <span className="font-mono font-semibold text-[#2B6EA6]">{r.code}</span> },
    { key: 'name', header: 'Title', width: 220, minWidth: 160, sortable: true, filterType: 'text' },
    { key: 'quality', header: 'Quality', width: 130, minWidth: 110, sortable: true, filterType: 'multi', render: (r) => <Badge variant={r.quality === '4K' ? 'blue' : 'brown'}>{r.quality}</Badge> },
    { key: 'price', header: 'Price', width: 140, minWidth: 120, sortable: true, render: (r) => <span className="font-mono font-semibold text-[#4A3728]">{formatVND(r.price)}</span> },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold tracking-tight text-[#4A3728]">
          CineVault UI Kit — Warm Brown + Cream + Baby Blue
        </h1>
        <p className="text-xs text-[#8A7362] mt-0.5">
          Reusable Portal-based controls, Baby Blue action hierarchy, and Virtualized DataTable
        </p>
      </div>

      <Card className="p-5 space-y-3">
        <h3 className="text-sm font-semibold text-[#4A3728]">1. Color Tokens (70% Cream / 20% Warm Brown / 10% Baby Blue)</h3>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {swatches.map((s) => (
            <div
              key={s.name}
              style={{ backgroundColor: s.hex, color: s.text }}
              className="p-3.5 rounded-xl border border-[#EAE0D5] flex flex-col justify-between h-20"
            >
              <span className="text-xs font-semibold">{s.name}</span>
              <span className="font-mono text-[11px] opacity-90">{s.hex}</span>
            </div>
          ))}
        </div>
      </Card>

      <Card className="p-5 space-y-4">
        <h3 className="text-sm font-semibold text-[#4A3728]">2. Buttons, Badges & Portal Controls</h3>
        <div className="flex flex-wrap gap-2">
          <Button variant="primary" size="sm" onClick={() => addToast('Baby Blue Primary Action!', 'success')}>
            Primary (Baby Blue)
          </Button>
          <Button variant="soft" size="sm">Soft Baby Blue</Button>
          <Button variant="secondary" size="sm">Cream Secondary</Button>
          <Button variant="ghost" size="sm">Ghost</Button>
          <Button variant="danger" size="sm">Danger</Button>
        </div>
        <div className="flex flex-wrap gap-2">
          <Badge variant="blue">4K UHD</Badge>
          <Badge variant="brown">Remux</Badge>
          <Badge variant="cream">1080p</Badge>
          <Badge variant="success">Watched</Badge>
          <Badge variant="warning">Watching</Badge>
          <Badge variant="danger">Invalid</Badge>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-1">
          <div>
            <Label>CustomSelect (Portal)</Label>
            <CustomSelect
              searchable
              value={demoSelect}
              onChange={setDemoSelect}
              options={[
                { value: '4K', label: '4K UHD', dot: '#5AA9E6' },
                { value: 'Remux', label: 'Blu-ray Remux', dot: '#A67B5B' },
                { value: '1080p', label: '1080p', dot: '#8A7362' },
              ]}
            />
          </div>
          <div>
            <Label>CustomDatePicker (Portal)</Label>
            <CustomDatePicker value={demoDate} onChange={setDemoDate} />
          </div>
          <div>
            <Label>CustomInput</Label>
            <CustomInput leftIcon={Search} clearable defaultValue="Mắt biếc" />
          </div>
        </div>
      </Card>

      <Card className="p-5 space-y-3">
        <h3 className="text-sm font-semibold text-[#4A3728]">3. Reusable Virtualized &lt;DataTable /&gt;</h3>
        <DataTable columns={demoCols} data={demoRows} defaultPageSize={20} height={240} pinnedKeys={['code']} />
      </Card>
    </div>
  );
}