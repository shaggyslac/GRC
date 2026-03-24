import { useState } from 'react'
import { Outlet, NavLink } from 'react-router-dom'
import { cn } from '@grc/shared/lib/utils'
import {
  LayoutDashboard,
  Server,
  ShieldCheck,
  AlertTriangle,
  ClipboardCheck,
  BarChart3,
  FileWarning,
  Building2,
  Activity,
  ChevronLeft,
  ChevronRight,
  Shield,
} from 'lucide-react'

interface NavItem {
  label: string
  path: string
  icon: React.ElementType
  group: string
}

const navItems: NavItem[] = [
  { label: 'Dashboard', path: '/', icon: LayoutDashboard, group: 'Übersicht' },
  { label: 'Assets', path: '/assets', icon: Server, group: 'Strukturanalyse' },
  { label: 'Schutzbedarf', path: '/schutzbedarf', icon: ShieldCheck, group: 'Strukturanalyse' },
  { label: 'BSI-Bausteine', path: '/bsi-bausteine', icon: Shield, group: 'Kataloge' },
  { label: 'DORA', path: '/dora', icon: FileWarning, group: 'Kataloge' },
  { label: 'Maßnahmen', path: '/massnahmen', icon: ClipboardCheck, group: 'Compliance' },
  { label: 'Kontrollen', path: '/kontrollen', icon: Activity, group: 'Compliance' },
  { label: 'Risiken', path: '/risiken', icon: AlertTriangle, group: 'Risikomanagement' },
  { label: 'Dienstleister', path: '/dienstleister', icon: Building2, group: 'DORA' },
  { label: 'Incidents', path: '/incidents', icon: FileWarning, group: 'DORA' },
  { label: 'BCM', path: '/bcm', icon: Activity, group: 'BCM' },
  { label: 'Audit-Findings', path: '/audit-findings', icon: FileWarning, group: 'Audit' },
  { label: 'KPIs', path: '/kpis', icon: BarChart3, group: 'Reporting' },
]

// Group nav items
function groupNavItems(items: NavItem[]): Record<string, NavItem[]> {
  const groups: Record<string, NavItem[]> = {}
  for (const item of items) {
    if (!groups[item.group]) {
      groups[item.group] = []
    }
    groups[item.group].push(item)
  }
  return groups
}

export function AppLayout() {
  const [collapsed, setCollapsed] = useState(false)
  const grouped = groupNavItems(navItems)

  return (
    <div className="flex h-screen overflow-hidden">
      {/* Sidebar */}
      <aside
        className={cn(
          'flex flex-col border-r bg-sidebar-bg transition-all duration-300',
          collapsed ? 'w-16' : 'w-64'
        )}
      >
        {/* Logo */}
        <div className="flex h-16 items-center border-b px-4">
          <Shield className="h-7 w-7 shrink-0 text-primary" />
          {!collapsed && (
            <span className="ml-3 text-lg font-bold text-foreground">
              GRC-Tool
            </span>
          )}
        </div>

        {/* Navigation */}
        <nav className="flex-1 overflow-y-auto px-2 py-4">
          {Object.entries(grouped).map(([group, items]) => (
            <div key={group} className="mb-4">
              {!collapsed && (
                <span className="mb-1 block px-3 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                  {group}
                </span>
              )}
              {items.map((item) => (
                <NavLink
                  key={item.path}
                  to={item.path}
                  end={item.path === '/'}
                  className={({ isActive }) =>
                    cn(
                      'mb-0.5 flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors',
                      isActive
                        ? 'bg-sidebar-accent text-sidebar-primary'
                        : 'text-muted-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground'
                    )
                  }
                  title={collapsed ? item.label : undefined}
                >
                  <item.icon className="h-4 w-4 shrink-0" />
                  {!collapsed && <span>{item.label}</span>}
                </NavLink>
              ))}
            </div>
          ))}
        </nav>

        {/* Collapse toggle */}
        <div className="border-t p-2">
          <button
            onClick={() => setCollapsed(!collapsed)}
            className="flex w-full items-center justify-center rounded-lg p-2 text-muted-foreground transition-colors hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
          >
            {collapsed ? (
              <ChevronRight className="h-4 w-4" />
            ) : (
              <ChevronLeft className="h-4 w-4" />
            )}
          </button>
        </div>
      </aside>

      {/* Main content */}
      <main className="flex-1 overflow-y-auto bg-background">
        <div className="mx-auto max-w-7xl p-6">
          <Outlet />
        </div>
      </main>
    </div>
  )
}
