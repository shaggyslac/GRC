import { useState } from 'react'
import { Outlet, NavLink } from 'react-router-dom'
import { cn } from '@/lib/utils'
import {
  LayoutDashboard,
  Server,
  ShieldCheck,
  Flame,
  AlertTriangle,
  ClipboardCheck,
  BarChart3,
  FileWarning,
  Activity,
  ChevronLeft,
  ChevronRight,
  Shield,
  BookOpen,
  Landmark,
} from 'lucide-react'

interface NavItem {
  label: string
  path: string
  icon: React.ElementType
  group: string
}

// BSI 200-2 Flow as navigation structure (6 phases)
const navItems: NavItem[] = [
  // Phase overview
  { label: 'Dashboard', path: '/', icon: LayoutDashboard, group: 'Übersicht' },

  // Phase 1: Strukturanalyse — asset inventory, hierarchy, dependencies
  { label: 'Assets & Prozesse', path: '/assets', icon: Server, group: '① Strukturanalyse' },

  // Phase 2: Schutzbedarfsfeststellung — impact matrix, justification, CIF, inheritance
  { label: 'Bewertung', path: '/schutzbedarf', icon: ShieldCheck, group: '② Schutzbedarfsfeststellung' },
  { label: 'Heatmap & CIF', path: '/heatmap', icon: Flame, group: '② Schutzbedarfsfeststellung' },

  // Phase 3: Modellierung — two catalogs: BSI building blocks + DORA requirements
  { label: 'BSI-Bausteine', path: '/bsi-bausteine', icon: BookOpen, group: '③ Modellierung' },
  { label: 'DORA-Anforderungen', path: '/dora-anforderungen', icon: Landmark, group: '③ Modellierung' },

  // Phase 4: Grundschutz-Check — measures + controls (Soll-Ist-Vergleich)
  { label: 'Maßnahmen', path: '/massnahmen', icon: ClipboardCheck, group: '④ Grundschutz-Check' },
  { label: 'Kontrollen', path: '/kontrollen', icon: Activity, group: '④ Grundschutz-Check' },

  // Phase 5: Risikoanalyse — supplementary risk analysis for elevated protection needs
  { label: 'Risiken', path: '/risiken', icon: AlertTriangle, group: '⑤ Risikoanalyse' },

  // Phase 6: Betrieb & Reporting — ongoing operations
  { label: 'Incidents', path: '/incidents', icon: FileWarning, group: '⑥ Betrieb & Reporting' },
  { label: 'Audit & BCM', path: '/audit-bcm', icon: Shield, group: '⑥ Betrieb & Reporting' },
  { label: 'KPIs', path: '/kpis', icon: BarChart3, group: '⑥ Betrieb & Reporting' },
]

// Group nav items preserving insertion order
function groupNavItems(items: NavItem[]): [string, NavItem[]][] {
  const groups = new Map<string, NavItem[]>()
  for (const item of items) {
    const existing = groups.get(item.group)
    if (existing) {
      existing.push(item)
    } else {
      groups.set(item.group, [item])
    }
  }
  return Array.from(groups.entries())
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
          {grouped.map(([group, items]) => (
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
