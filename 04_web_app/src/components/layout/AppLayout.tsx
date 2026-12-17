import { useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import {
  Search,
  LayoutDashboard,
  Upload,
  MessageSquareWarning,
  Lightbulb,
  Settings,
  LogOut,
  Menu,
  X,
  ChevronDown,
  CircleUser,
} from 'lucide-react';
import { cn } from '../../lib/utils';
import { useAuth } from '../../store/appStore';
import { Button } from '../ui/button';
import { GlobalSearch, NotificationsMenu, DemoBanner } from './Topbar';
import { Breadcrumbs } from '../shared/PageParts';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '../ui/dropdown-menu';

const NAV_ITEMS = [
  { to: '/overview', label: 'Overview Dashboard', icon: LayoutDashboard },
  { to: '/uploads', label: 'Upload Reviews', icon: Upload },
  { to: '/analysis', label: 'Feedback Analysis', icon: Search },
  { to: '/pain-points', label: 'Customer Pain Points', icon: MessageSquareWarning },
  { to: '/opportunities', label: 'Product Opportunities', icon: Lightbulb },
];

const BREADCRUMB_TITLES: Record<string, string> = {
  '/overview': 'Overview Dashboard',
  '/uploads': 'Upload Reviews',
  '/analysis': 'Feedback Analysis',
  '/pain-points': 'Customer Pain Points',
  '/opportunities': 'Product Opportunities',
  '/settings': 'Settings',
};

function MobileSidebar({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const { user } = useAuth();
  return (
    <div
      className={cn(
        'fixed inset-0 z-40 lg:hidden',
        open ? 'pointer-events-auto' : 'pointer-events-none'
      )}
    >
      <div
        className={cn(
          'absolute inset-0 bg-black/40 transition-opacity',
          open ? 'opacity-100' : 'opacity-0'
        )}
        onClick={onClose}
      />
      <aside
        className={cn(
          'absolute inset-y-0 left-0 flex w-64 flex-col bg-navy-900 transition-transform',
          open ? 'translate-x-0' : '-translate-x-full'
        )}
      >
        <div className="flex h-14 items-center justify-between border-b border-navy-700 bg-navy-900 px-4">
          <SidebarBrand onDark />
          <Button variant="ghost" size="icon" onClick={onClose} aria-label="Close menu">
            <X className="h-4 w-4" />
          </Button>
        </div>
        <SidebarNav onNavigate={onClose} />
        {user && <SidebarFooter user={user} />}
      </aside>
    </div>
  );
}

function SidebarBrand({ onDark = false }: { onDark?: boolean }) {
  return (
    <Link to="/overview" className="flex items-center gap-2.5">
      <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-navy-900 text-white ring-1 ring-teal-400/60">
        <Search className="h-4 w-4 text-teal-300" strokeWidth={2.5} />
      </span>
      <span className={`text-sm font-semibold tracking-tight ${onDark ? 'text-white' : 'text-foreground'}`}>
        FeedbackLens <span className="text-teal-600">AI</span>
      </span>
    </Link>
  );
}

function SidebarNav({ onNavigate }: { onNavigate?: () => void }) {
  return (
    <nav className="flex-1 space-y-1 overflow-y-auto p-3" aria-label="Main navigation">
      {NAV_ITEMS.map((item) => (
        <NavLink
          key={item.to}
          to={item.to}
          onClick={onNavigate}
          className={({ isActive }) =>
            cn(
              'relative flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors',
              isActive
                ? 'bg-navy-700 text-white'
                : 'text-navy-200 hover:bg-navy-700/60 hover:text-white'
            )
          }
        >
          {({ isActive }) => (
            <>
              {isActive && (
                <span className="absolute left-0 top-1/2 h-5 w-0.5 -translate-y-1/2 rounded-r-full bg-teal-400" />
              )}
              <item.icon className="h-4 w-4 shrink-0" />
              {item.label}
            </>
          )}
        </NavLink>
      ))}
    </nav>
  );
}

function SidebarFooter({ user }: { user: { name: string; email: string; role: string } }) {
  return (
    <div className="border-t border-navy-700 p-3">
      <div className="flex items-center gap-3 rounded-md px-2 py-2">
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-navy-700">
          <CircleUser className="h-4.5 w-4.5 text-navy-200" />
        </span>
        <div className="min-w-0">
          <p className="truncate text-sm font-medium text-white">{user.name}</p>
          <p className="truncate text-xs capitalize text-navy-300">
            {user.role}
          </p>
        </div>
      </div>
      <div className="mt-1 space-y-1">
        <NavLink
          to="/settings"
          className={({ isActive }) =>
            cn(
              'flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium',
              isActive
                ? 'bg-navy-700 text-white'
                : 'text-navy-200 hover:bg-navy-700/60 hover:text-white'
            )
          }
        >
          <Settings className="h-4 w-4" /> Settings
        </NavLink>
        <LogoutButton />
      </div>
    </div>
  );
}

function LogoutButton() {
  const { signOut } = useAuth();
  return (
    <Button
      variant="ghost"
      className="w-full justify-start gap-3 px-3 py-2 text-sm font-medium text-navy-200 hover:bg-navy-700/60 hover:text-white"
      onClick={signOut}
    >
      <LogOut className="h-4 w-4" /> Logout
    </Button>
  );
}

export function AppLayout({ children }: { children: React.ReactNode }) {
  const { user, signOut } = useAuth();
  const location = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);
  const title = BREADCRUMB_TITLES[location.pathname] ?? 'FeedbackLens AI';

  return (
    <div className="flex min-h-screen bg-background">
      {/* Desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col bg-navy-900 lg:flex">
        <div className="flex h-14 items-center border-b border-navy-700 px-4">
          <SidebarBrand onDark />
        </div>
        <SidebarNav />
        {user && <SidebarFooter user={user} />}
      </aside>

      <MobileSidebar open={mobileOpen} onClose={() => setMobileOpen(false)} />

      {/* Main column */}
      <div className="flex min-w-0 flex-1 flex-col lg:pl-64">
        <DemoBanner />
        <header className="sticky top-0 z-20 flex h-14 items-center gap-3 border-b bg-background/95 px-4 backdrop-blur">
          <Button
            variant="ghost"
            size="icon"
            className="lg:hidden"
            onClick={() => setMobileOpen(true)}
            aria-label="Open menu"
          >
            <Menu className="h-5 w-5" />
          </Button>
          <div className="hidden min-w-0 flex-col sm:flex">
            <Breadcrumbs items={[{ label: 'FeedbackLens AI', to: '/overview' }, { label: title }]} />
          </div>
          <div className="min-w-0 sm:hidden">
            <span className="truncate text-sm font-semibold">{title}</span>
          </div>
          <div className="ml-auto flex items-center gap-2">
            <div className="hidden md:block">
              <GlobalSearch />
            </div>
            <NotificationsMenu />
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" className="gap-2 px-2">
                  <span className="flex h-7 w-7 items-center justify-center rounded-full bg-slate-100">
                    <CircleUser className="h-4 w-4 text-slate-500" />
                  </span>
                  <span className="hidden text-sm font-medium sm:inline">
                    {user?.name}
                  </span>
                  <ChevronDown className="h-3.5 w-3.5 text-muted-foreground" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56">
                <DropdownMenuLabel>
                  <p>{user?.name}</p>
                  <p className="text-xs font-normal text-muted-foreground">
                    {user?.email}
                  </p>
                  <p className="mt-1 text-xs font-medium capitalize text-teal-700">
                    Role: {user?.role}
                  </p>
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem asChild>
                  <Link to="/settings">
                    <Settings className="mr-2 h-4 w-4" /> Settings
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuItem onClick={signOut}>
                  <LogOut className="mr-2 h-4 w-4" /> Logout
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6">{children}</main>

        <footer className="border-t px-6 py-3 text-center text-xs text-muted-foreground">
          FeedbackLens AI — interactive prototype. Analytical foundation: Python NLP +
          VADER pipeline and Power BI dashboards.
        </footer>
      </div>
    </div>
  );
}
