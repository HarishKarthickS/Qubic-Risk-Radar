import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { apiClient, requestStatus } from '../client'
import type { Incident, IncidentDetail, IncidentStatus } from '../../types'

interface IncidentsListResponse {
    incidents: Incident[]
    total: number
    page: number
    page_size: number
}

interface IncidentFilters {
    q?: string
    severity?: string
    status?: string
    page: number
    page_size: number
}

function retryRequest(failures: number, error: unknown) {
    const status = requestStatus(error)
    return failures < 1 && (!status || status >= 500)
}

export function useIncidents(filters: IncidentFilters) {
    return useQuery({
        queryKey: ['incidents', filters],
        queryFn: async ({ signal }) => {
            const { data } = await apiClient.get<IncidentsListResponse>(
                '/api/incidents', { params: filters, signal }
            )
            return data
        },
        retry: retryRequest,
        refetchInterval: 30000,
    })
}

export function useIncidentDetail(incidentId: string | undefined) {
    return useQuery({
        queryKey: ['incident', incidentId],
        queryFn: async ({ signal }) => {
            const { data } = await apiClient.get<IncidentDetail>(`/api/incidents/${encodeURIComponent(incidentId!)}`, { signal })
            return data
        },
        enabled: !!incidentId,
        retry: retryRequest,
        refetchInterval: 30000,
    })
}

export function useUpdateIncident() {
    const queryClient = useQueryClient()

    return useMutation({
        mutationFn: async ({ id, status }: { id: string; status: IncidentStatus }) => {
            const { data } = await apiClient.patch<Incident>(`/api/incidents/${encodeURIComponent(id)}`, { status })
            return data
        },
        onMutate: ({ id }) => queryClient.cancelQueries({ queryKey: ['incident', id] }),
        onSuccess: (incident) => {
            queryClient.setQueryData<IncidentDetail>(['incident', incident.id], (current) =>
                current && { ...current, ...incident }
            )
            void queryClient.invalidateQueries({ queryKey: ['incidents'] })
        },
    })
}
