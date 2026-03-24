import { useLocation } from 'react-router-dom'
import { Card, CardContent } from '@/components/ui/card'
import { Construction } from 'lucide-react'

const PAGE_TITLES: Record<string, string> = {
  '/assets': 'Asset-Management',
  '/schutzbedarf': 'Schutzbedarfsfeststellung',
  '/bsi-bausteine': 'BSI-Bausteine',
  '/dora': 'DORA-Anforderungen',
  '/massnahmen': 'Maßnahmen',
  '/kontrollen': 'Kontrollen',
  '/risiken': 'Risikomanagement',
  '/dienstleister': 'ICT-Dienstleister',
  '/incidents': 'DORA-Incidents',
  '/bcm': 'Business Continuity Management',
  '/audit-findings': 'Audit-Findings',
  '/kpis': 'KPIs & Metriken',
}

export function PlaceholderPage() {
  const location = useLocation()
  const title = PAGE_TITLES[location.pathname] ?? 'Seite'

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">{title}</h1>
        <p className="text-sm text-muted-foreground">
          Dieses Modul wird als nächstes implementiert.
        </p>
      </div>
      <Card>
        <CardContent className="flex flex-col items-center justify-center py-16">
          <Construction className="mb-4 h-12 w-12 text-muted-foreground" />
          <p className="text-lg font-medium text-muted-foreground">
            {title} — In Entwicklung
          </p>
          <p className="mt-2 text-sm text-muted-foreground">
            Dieses Modul wird demnächst verfügbar sein.
          </p>
        </CardContent>
      </Card>
    </div>
  )
}
