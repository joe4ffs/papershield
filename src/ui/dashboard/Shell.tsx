import { useEffect, useRef, useState, type ReactNode } from 'react';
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
} from 'lucide-react';
import { BrandMark } from '../components/BrandMark';
import { pages, type Page } from './navigation';
const groups: { title: string; items: Page[] }[] = [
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
  const [collapsed, setCollapsed] = useState(false);
  const [mobile, setMobile] = useState(false);
  const sidebarRef = useRef<HTMLElement>(null);
  const menuRef = useRef<HTMLButtonElement>(null);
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
        <button
          className="sidebarBrand"
          onClick={() => {
            navigate('overview');
            setMobile(false);
          }}
          disabled={busy}
          aria-label="PaperShield Confidential intelligence overview"
        >
          <BrandMark />
          <span>
            PaperShield <small>Confidential intelligence</small>
          </span>
        </button>
        <button
          className="mobileClose iconButton"
          aria-label="Close navigation"
          onClick={() => setMobile(false)}
        >
          <X size={20} />
        </button>
        <nav aria-label="Workspace navigation">
          {groups.map((group) => (
            <div className="navGroup" key={group.title}>
              <p>{group.title}</p>
              {group.items.map((id) => {
                const Icon = icons[id];
                return (
                  <button
                    key={id}
                    className="navItem"
                    title={pages[id]}
                    aria-label={pages[id]}
                    aria-current={page === id ? 'page' : undefined}
                    disabled={busy}
                    onClick={() => {
                      navigate(id);
                      setMobile(false);
                    }}
                  >
                    <Icon size={18} />
                    <span>{pages[id]}</span>
                  </button>
                );
              })}
            </div>
          ))}
        </nav>
        <div className="sidebarBottom">
          <span>
            <LockKeyhole size={16} />
            <span>
              Held in this tab.
              <br />
              <small>Cleared when you leave.</small>
            </span>
          </span>
          <button
            className="iconButton collapseControl"
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            onClick={() => setCollapsed(!collapsed)}
          >
            {collapsed ? (
              <PanelLeftOpen size={18} />
            ) : (
              <PanelLeftClose size={18} />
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
              <Menu size={20} />
            </button>
            <span>Private workspace</span>
            <span aria-hidden="true">/</span>
            <strong>{pages[page]}</strong>
          </div>
          <div className="headerActions">
            <button
              className="proofButton"
              aria-label="Proof of Privacy"
              onClick={() => navigate('ledger')}
              disabled={busy}
            >
              <ShieldCheck size={17} />
              <span>Proof of Privacy</span>
            </button>
            <button
              className="iconButton"
              onClick={toggleTheme}
              aria-label={dark ? 'Use light theme' : 'Use dark theme'}
            >
              {dark ? <Sun size={18} /> : <Moon size={18} />}
            </button>
            <button
              className="iconButton"
              aria-label="Clear session"
              onClick={clear}
              disabled={busy}
            >
              <RotateCcw size={17} />
            </button>
          </div>
        </header>
        {children}
        <footer className="dashboardFooter">
          <span>
            <LockKeyhole size={13} /> No document storage · no tracking
          </span>
          <span>Firebase AI Logic / Apache-2.0</span>
        </footer>
      </div>
    </div>
  );
}
