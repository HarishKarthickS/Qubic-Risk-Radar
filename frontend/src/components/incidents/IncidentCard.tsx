import { Link } from 'react-router-dom'
import { ArrowUpRight } from 'lucide-react'
import type { Incident } from '../../types'

const utcDate = new Intl.DateTimeFormat('en', {
    dateStyle: 'medium', timeStyle: 'short', timeZone: 'UTC',
})

export function IncidentTime({ value }: { value: string }) {
    const iso = /(?:Z|[+-]\d{2}:\d{2})$/i.test(value) ? value : `${value}Z`
    const date = new Date(iso)
    return Number.isNaN(date.getTime())
        ? <>Unavailable</>
        : <time dateTime={iso}>{utcDate.format(date)} UTC</time>
}

export function IncidentBadges({ severity, status }: Pick<Incident, 'severity' | 'status'>) {
    return (
        <div className="desk-badges">
            <span className="desk-badge" data-severity={severity.toUpperCase()}>{severity.toLowerCase()}</span>
            <span className="desk-badge" data-status={status}>{status.replace(/_/g, ' ')}</span>
        </div>
    )
}

export default function IncidentCard({ incident, returnSearch }: { incident: Incident; returnSearch: string }) {
    return (
        <li>
            <Link to={{ pathname: `/incidents/${incident.id}`, search: returnSearch }} className="desk-entry">
                <div className="desk-entry-text">
                    <strong>{incident.title}</strong>
                    <span>{[incident.type, incident.protocol].filter(Boolean).join(' · ')}</span>
                </div>
                <IncidentBadges severity={incident.severity} status={incident.status} />
                <div className="desk-entry-time"><IncidentTime value={incident.first_seen_at} /></div>
                <ArrowUpRight size={17} aria-hidden="true" />
            </Link>
        </li>
    )
}
