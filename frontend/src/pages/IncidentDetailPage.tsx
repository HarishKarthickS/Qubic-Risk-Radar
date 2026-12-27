import { Link, useParams, useSearchParams } from 'react-router-dom'
import { ArrowLeft, FileSearch } from 'lucide-react'
import { useIncidentDetail, useUpdateIncident } from '../api/hooks/useIncidents'
import { requestError, requestStatus } from '../api/client'
import { IncidentBadges, IncidentTime } from '../components/incidents/IncidentCard'
import type { IncidentStatus } from '../types'
import './IncidentDesk.css'

export default function IncidentDetailPage() {
    const { id } = useParams()
    const [search] = useSearchParams()
    const { data: incident, isPending, isFetching, error, refetch } = useIncidentDetail(id)
    const update = useUpdateIncident()
    const unavailable = requestStatus(error) === 404 || requestStatus(error) === 422
    const actions: { label: string; status: IncidentStatus }[] = []

    if (incident?.status === 'open') actions.push({ label: 'Acknowledge', status: 'acknowledged' })
    if (incident && ['open', 'acknowledged', 'investigating'].includes(incident.status)) {
        actions.push({ label: 'Resolve incident', status: 'resolved' })
    }

    return (
        <section className="desk">
            <Link className="desk-back" to={{ pathname: '/incidents', search: search.toString() }}>
                <ArrowLeft size={16} aria-hidden="true" /> Back to incident queue
            </Link>
            {isPending && <div className="desk-panel"><p className="desk-message" role="status">Loading incident…</p></div>}
            {!!error && (
                <div className="desk-panel desk-message desk-error" role="alert">
                    <h1>{unavailable ? 'Incident unavailable' : 'Could not load incident'}</h1>
                    <p>{unavailable ? 'The incident could not be found in this workspace.' : requestError(error, 'The incident service did not respond. Please retry.')}</p>
                    {!unavailable && <button type="button" className="desk-button" disabled={isFetching} onClick={() => void refetch()}>Try again</button>}
                </div>
            )}
            {incident && !unavailable && (
                <>
                    <header className="desk-dossier desk-panel">
                        <IncidentBadges severity={incident.severity} status={incident.status} />
                        <h1>{incident.title}</h1>
                        {incident.description && <p>{incident.description}</p>}
                        {actions.length > 0 && <div className="desk-actions">
                            {actions.map((action) => (
                                <button key={action.status} type="button" className={`desk-button ${action.status === 'resolved' ? 'desk-button-primary' : ''}`}
                                    disabled={update.isPending}
                                    onClick={() => update.mutate({ id: incident.id, status: action.status })}>
                                    {update.isPending && update.variables?.status === action.status ? 'Saving…' : action.label}
                                </button>
                            ))}
                        </div>}
                        {update.isError && <p className="desk-error" role="alert">{requestError(update.error, 'The status could not save. Please retry.')}</p>}
                        {update.isSuccess && <p role="status">Status saved.</p>}
                    </header>
                    <div className="desk-detail-grid">
                        <section className="desk-panel">
                            <div className="desk-panel-header"><h2>Incident record</h2></div>
                            <dl className="desk-facts">
                                <div><dt>Incident ID</dt><dd><code>{incident.id}</code></dd></div>
                                <div><dt>Rule type</dt><dd>{incident.type}</dd></div>
                                {incident.protocol && <div><dt>Protocol</dt><dd>{incident.protocol}</dd></div>}
                                {incident.contract_address && <div><dt>Contract</dt><dd><code>{incident.contract_address}</code></dd></div>}
                                {incident.primary_wallet && <div><dt>Primary wallet</dt><dd><code>{incident.primary_wallet}</code></dd></div>}
                                <div><dt>First seen</dt><dd><IncidentTime value={incident.first_seen_at} /></dd></div>
                                <div><dt>Last seen</dt><dd><IncidentTime value={incident.last_seen_at} /></dd></div>
                            </dl>
                        </section>
                        <section className="desk-panel">
                            <div className="desk-panel-header"><h2>Event evidence</h2><span>{incident.related_events.length} linked</span></div>
                            {incident.related_events.length > 0 ? (
                                <ol className="desk-evidence">
                                    {incident.related_events.map((event) => (
                                        <li key={event.id}>
                                            <strong>{event.event_name ?? 'Unnamed event'}</strong>
                                            <IncidentTime value={event.timestamp} />
                                            <span>Transaction</span>
                                            <code>{event.tx_hash ?? 'Hash unavailable'}</code>
                                        </li>
                                    ))}
                                </ol>
                            ) : (
                                <div className="desk-message">
                                    <FileSearch size={24} aria-hidden="true" />
                                    <p>No normalized events are linked to this incident.</p>
                                </div>
                            )}
                        </section>
                    </div>
                </>
            )}
        </section>
    )
}
