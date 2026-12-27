import type { Incident } from '../../types'


interface SeverityBadgeProps {
    severity: Incident['severity']
    className?: string
}

export default function SeverityBadge({ severity, className }: SeverityBadgeProps) {
    const baseClasses = 'inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium'

    const severityClasses: Record<string, string> = {
        CRITICAL: 'bg-critical-100 text-critical-700',
        WARNING: 'bg-warning-100 text-warning-700',
        INFO: 'bg-info-100 text-info-700',
    }

    return (
        <span className={[baseClasses, severityClasses[severity], className].filter(Boolean).join(' ')}>
            {severity}
        </span>
    )
}
