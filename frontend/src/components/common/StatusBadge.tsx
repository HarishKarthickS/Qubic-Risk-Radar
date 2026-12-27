import type { Incident } from '../../types'


interface StatusBadgeProps {
    status: Incident['status']
    className?: string
}

export default function StatusBadge({ status, className }: StatusBadgeProps) {
    const baseClasses = 'inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium'

    const statusClasses: Record<string, string> = {
        open: 'bg-red-100 text-red-700',
        acknowledged: 'bg-yellow-100 text-yellow-700',
        resolved: 'bg-green-100 text-green-700',
    }

    return (
        <span className={[baseClasses, statusClasses[status], className].filter(Boolean).join(' ')}>
            {status.toUpperCase()}
        </span>
    )
}
