import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import {
  LayoutDashboard,
  FilePlus2,
  History,
  ScanLine,
  BookOpen,
  ListChecks,
  PenLine,
  ShieldCheck,
  FlaskConical,
  Settings,
  PanelLeftClose,
  PanelLeftOpen,
  Sun,
  Moon,
  RotateCcw,
  LockKeyhole,
  Menu,
  X,
  ChevronRight,
} from 'lucide-react';
import { BrandMark } from '../components/BrandMark';
import { pages, type Page } from './navigation';
import { useStore } from '../../state/store';
import { audit } from '../../privacy/audit';
import { useAudit } from '../useAudit';
import { localReady } from '../../ai/localRaw';
import { configured } from '../../firebase/init';
export const groups: { title: string; items: Page[] }[] = [
  { title: 'Workspace', items: ['overview', 'new', 'sessions'] },
  {
    title: 'Intelligence',
    items: ['flight', 'intelligence', 'actions', 'letter'],
  },
  { title: 'Privacy & system', items: ['ledger', 'lab', 'settings'] },
];
const icons = {
  overview: LayoutDashboard,
  new: FilePlus2,
  sessions: History,
  flight: ScanLine,
  intelligence: BookOpen,
  actions: ListChecks,
  letter: PenLine,
  ledger: ShieldCheck,
  lab: FlaskConical,
  settings: Settings,
};
export function Shell({
  page,
  navigate,
  busy,
  dark,
  toggleTheme,
  clear,
  children,
}: {
  page: Page;
  navigate: (page: Page) => void;
  busy: boolean;
  dark: boolean;
  toggleTheme: () => void;
  clear: () => void;
  children: ReactNode;
}) {
  const { state } = useStore();
  useAudit();
  const [collapsed, setCollapsed] = useState(false);
  const [mobile, setMobile] = useState(false);
  const sidebarRef = useRef<HTMLElement>(null);
  const navRef = useRef<HTMLElement>(null);
  const menuRef = useRef<HTMLButtonElement>(null);
  const [indicator, setIndicator] = useState<{ top: number; height: number }>();
  useLayoutEffect(() => {
    const measure = () => {
      const active = navRef.current?.querySelector<HTMLElement>(
        '[aria-current="page"]',
      );
      setIndicator(
        active
          ? { top: active.offsetTop, height: active.offsetHeight }
          : undefined,
      );
    };
    measure();
    const observer = new ResizeObserver(measure);
    if (navRef.current) observer.observe(navRef.current);
    return () => observer.disconnect();
  }, [page, collapsed, mobile]);
  useEffect(() => {
    if (!mobile) return;
    sidebarRef.current?.querySelector<HTMLButtonElement>('button')?.focus();
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMobile(false);
        menuRef.current?.focus();
      }
      if (e.key === 'Tab') {
        const buttons = [
          ...(sidebarRef.current?.querySelectorAll<HTMLButtonElement>(
            'button:not(:disabled)',
          ) ?? []),
        ].filter(
          (el) =>
            el.getClientRects().length &&
            getComputedStyle(el).display !== 'none',
        );
        const first = buttons[0],
          last = buttons.at(-1);
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last?.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first?.focus();
        }
      }
    };
    document.addEventListener('keydown', key);
    return () => document.removeEventListener('keydown', key);
  }, [mobile]);
  const group = groups.find((g) => g.items.includes(page))?.title;
  const cloudVerified = audit.some(
    (e) => e.ok && e.actualSource === 'IN_CLOUD',
  );
  const local = localReady();
  return (
    <div className={`dashboard ${collapsed ? 'sidebarCollapsed' : ''}`}>
      <a
        className="skip"
        href="#main"
        onClick={(e) => {
          e.preventDefault();
          document.getElementById('main')?.focus();
        }}
      >
        Skip to workspace
      </a>
      {mobile && (
        <button
          className="sidebarScrim"
          aria-label="Close navigation"
          onClick={() => setMobile(false)}
        />
      )}
      <aside
        ref={sidebarRef}
        className={`sidebar ${mobile ? 'sidebarOpen' : ''}`}
      >
        <div className="sidebarTop">
          <button
            className="sidebarBrand"
            onClick={() => {
              navigate('overview');
              setMobile(false);
            }}
            disabled={busy}
            aria-label="PaperShield privacy intelligence overview"
          >
            <span className="brandTile">
              <BrandMark />
            </span>
            <span className="brandWord">
              PaperShield <small>Privacy intelligence</small>
            </span>
          </button>
          <button
            className="mobileClose iconButton"
            aria-label="Close navigation"
            onClick={() => setMobile(false)}
          >
            <X size={18} />
          </button>
        </div>
        <nav aria-label="Workspace navigation" ref={navRef}>
          {indicator && (
            <span
              className="navIndicator"
              aria-hidden="true"
              style={{
                transform: `translateY(${indicator.top}px)`,
                height: indicator.height,
              }}
            />
          )}
          {groups.map((g) => (
            <div className="navGroup" key={g.title}>
              <p>{g.title}</p>
              {g.items.map((id) => {
                const Icon = icons[id];
                return (
                  <button
                    key={id}
                    className="navItem"
                    data-tip={collapsed ? pages[id] : undefined}
                    aria-label={pages[id]}
                    aria-current={page === id ? 'page' : undefined}
                    disabled={busy}
                    onClick={() => {
                      navigate(id);
                      setMobile(false);
                    }}
                  >
                    <span className="navIcon">
                      <Icon size={17} strokeWidth={1.9} />
                    </span>
                    <span className="navLabel">{pages[id]}</span>
                  </button>
                );
              })}
            </div>
          ))}
        </nav>
        <div className="sidebarBottom">
          <div className="sessionCard">
            <span className="iconChip eucalyptus">
              <LockKeyhole size={15} />
            </span>
            <span className="sessionCardText">
              <strong>Held in this tab</strong>
              <small>
                {state.raw ? 'Document in memory' : 'No document loaded'}
              </small>
            </span>
          </div>
          <button
            className="iconButton collapseControl"
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            onClick={() => setCollapsed(!collapsed)}
          >
            {collapsed ? (
              <PanelLeftOpen size={17} />
            ) : (
              <PanelLeftClose size={17} />
            )}
          </button>
        </div>
      </aside>
      <div className="dashboardBody">
        <header className="topbar">
          <div className="breadcrumbs">
            <button
              className="iconButton mobileMenu"
              ref={menuRef}
              aria-label="Open navigation"
              onClick={() => setMobile(true)}
            >
              <Menu size={19} />
            </button>
            <span className="crumbGroup">{group}</span>
            <ChevronRight className="crumbSep" size={14} aria-hidden="true" />
            <strong>{pages[page]}</strong>
          </div>
          <div className="headerActions">
            <div
              className="connection"
              role="group"
              aria-label="Connection status"
            >
              <span
                className={`pill ${local ? 'eucalyptus' : ''}`}
                data-tip={
                  local
                    ? 'On-device model initialized in this tab'
                    : 'Pattern detection only until private mode is enabled'
                }
              >
                <i className={`dot ${local ? 'live' : ''}`} />
                {local ? 'Local AI ready' : 'Patterns only'}
              </span>
              <span
                className={`pill ${cloudVerified ? 'lavender' : ''}`}
                data-tip={
                  cloudVerified
                    ? 'A cloud response was verified this session'
                    : configured
                      ? 'Firebase configured; no cloud response yet'
                      : 'Firebase is not configured'
                }
              >
                <i className="dot" />
                {cloudVerified
                  ? 'Cloud verified'
                  : configured
                    ? 'Cloud standby'
                    : 'Cloud offline'}
              </span>
            </div>
            <button
              className="secondary proofButton"
              aria-label="Proof of Privacy"
              onClick={() => navigate('ledger')}
              disabled={busy}
            >
              <ShieldCheck size={16} />
              <span>Proof of Privacy</span>
            </button>
            <button
              className="iconButton"
              onClick={toggleTheme}
              aria-label={dark ? 'Use light theme' : 'Use dark theme'}
            >
              {dark ? <Sun size={17} /> : <Moon size={17} />}
            </button>
            <button
              className="iconButton"
              aria-label="Clear session"
              onClick={clear}
              disabled={busy}
            >
              <RotateCcw size={16} />
            </button>
          </div>
        </header>
        {children}
        <footer className="dashboardFooter">
          <span>
            <LockKeyhole size={13} /> No document storage · no tracking
          </span>
          <span>Firebase AI Logic · Apache-2.0</span>
        </footer>
      </div>
    </div>
  );
}
