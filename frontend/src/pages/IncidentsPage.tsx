import { useSearchParams, Link } from 'react-router-dom'
import { Activity, ArrowLeft, ArrowRight, RefreshCw, Search } from 'lucide-react'
import { useIncidents } from '../api/hooks/useIncidents'
import { requestError } from '../api/client'
import IncidentCard from '../components/incidents/IncidentCard'
import './IncidentDesk.css'

const severities = ['CRITICAL', 'HIGH', 'MEDIUM', 'WARNING', 'LOW', 'INFO']
const statuses = ['open', 'acknowledged', 'investigating', 'resolved', 'closed']
const pageSize = 20

export default function IncidentsPage() {
    const [params, setParams] = useSearchParams()
    const term = (params.get('q') ?? '').slice(0, 120).trim()
    const severity = severities.find((item) => item === params.get('severity')) ?? ''
    const status = statuses.find((item) => item === params.get('status')) ?? ''
    const requestedPage = Number(params.get('page'))
    const page = Number.isInteger(requestedPage) && requestedPage > 0 && requestedPage <= 100000 ? requestedPage : 1
    const activeFilters = !!(term || severity || status)
    const { data, isPending, isFetching, error, refetch } = useIncidents({
        q: term || undefined, severity: severity || undefined, status: status || undefined, page, page_size: pageSize,
    })
    const lastPage = Math.max(1, Math.ceil((data?.total ?? 0) / pageSize))

    function update(key: string, value: string) {
        const next = new URLSearchParams(params)
        if (value) next.set(key, value)
        else next.delete(key)
        if (key !== 'page') next.delete('page')
        setParams(next)
    }

    return (
        <section className="desk">
            <header className="desk-header">
                <div>
                    <h1>Incident desk</h1>
                    <p>Review rule matches and follow the evidence from your Qubic feeds.</p>
                </div>
                <button type="button" className="desk-button" disabled={isFetching} onClick={() => void refetch()}>
                    <RefreshCw size={15} aria-hidden="true" /> Refresh
                </button>
            </header>
            <div className="desk-filter">
                <form key={term} className="desk-search" onSubmit={(event) => {
                    event.preventDefault()
                    update('q', String(new FormData(event.currentTarget).get('q') ?? '').trim())
                }}>
                    <label htmlFor="incident-search">Search incidents</label>
                    <div>
                        <Search size={17} aria-hidden="true" />
                        <input id="incident-search" name="q" defaultValue={term} maxLength={120} placeholder="Title, type, protocol or wallet" />
                        <button type="submit" className="desk-button">Search</button>
                    </div>
                </form>
                <label className="desk-select">Severity
                    <select value={severity} onChange={(event) => update('severity', event.target.value)}>
                        <option value="">All severities</option>
                        {severities.map((item) => <option key={item} value={item}>{item.toLowerCase()}</option>)}
                    </select>
                </label>
                <label className="desk-select">Status
                    <select value={status} onChange={(event) => update('status', event.target.value)}>
                        <option value="">All statuses</option>
                        {statuses.map((item) => <option key={item} value={item}>{item}</option>)}
                    </select>
                </label>
                {activeFilters && <button type="button" className="desk-button" onClick={() => setParams({})}>Clear filters</button>}
            </div>

            <section className="desk-panel" aria-label="Incident queue" aria-busy={isPending || isFetching}>
                <div className="desk-panel-header">
                    <h2>Incident queue</h2>
                    <span aria-live="polite">{data ? `${data.total.toLocaleString()} ${data.total === 1 ? 'incident' : 'incidents'}` : ''}</span>
                </div>
                {!!error && <div className="desk-message desk-error" role="alert">
                    <p>{requestError(error, data ? 'The queue could not refresh. Showing the last loaded results.' : 'The incident queue could not load.')}</p>
                    <button className="desk-button" onClick={() => void refetch()} disabled={isFetching}>Try again</button>
                </div>}
                {isPending && <p className="desk-message" role="status">Loading incident queue…</p>}
                {data && (data.incidents.length > 0 ? (
                    <ul className="desk-queue">
                        {data.incidents.map((incident) => <IncidentCard key={incident.id} incident={incident} returnSearch={params.toString()} />)}
                    </ul>
                ) : (
                    <div className="desk-message">
                        <Activity size={25} aria-hidden="true" />
                        <h3>{data.total > 0 ? 'This page is empty' : activeFilters ? 'No matching incidents' : 'The queue is empty'}</h3>
                        {data.total > 0
                            ? <button type="button" className="desk-button" onClick={() => update('page', String(lastPage))}>Go to page {lastPage}</button>
                            : activeFilters
                                ? <p>Try a different search or clear your filters.</p>
                                : <p>Rule matches from connected feeds will appear here. <Link to="/webhooks">Manage webhooks</Link></p>}
                    </div>
                ))}
                {data && data.total > 0 && (page > 1 || lastPage > 1) && (
                    <footer className="desk-pager">
                        <button className="desk-button" disabled={page <= 1} onClick={() => update('page', page === 2 ? '' : String(page - 1))}>
                            <ArrowLeft size={15} aria-hidden="true" /> Previous
                        </button>
                        <span>Page {page} of {lastPage}</span>
                        <button className="desk-button" disabled={page >= lastPage} onClick={() => update('page', String(page + 1))}>
                            Next <ArrowRight size={15} aria-hidden="true" />
                        </button>
                    </footer>
                )}
            </section>
        </section>
    )
}
