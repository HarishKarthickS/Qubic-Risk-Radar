// Common types
export interface Detection {
    id: string;
    severity: 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW' | 'INFO';
    summary: string;
    anomaly_score: number;
    confidence: number;
    primary_category: string;
    sub_categories?: string[];
    scope: string;
    detailed_analysis?: string;
    detected_patterns?: string[];
    risk_factors?: string[];
    recommendations?: string[];
    created_at: string;
}

export type IncidentStatus = 'open' | 'acknowledged' | 'investigating' | 'resolved' | 'closed';

export interface Incident {
    id: string;
    title: string;
    severity: string;
    category: string | null;
    status: string;
    type: string;
    scope: string | null;
    description: string | null;
    protocol: string | null;
    contract_address: string | null;
    primary_wallet: string | null;
    impact_score: number | null;
    urgency: string | null;
    first_seen_at: string;
    last_seen_at: string;
    created_at: string;
}

export interface IncidentDetail extends Incident {
    related_events: { id: string; event_name: string | null; tx_hash: string | null; timestamp: string }[];
}

export interface NetworkHealth {
    total_transactions: number;
    successful_transactions: number;
    failed_transactions: number;
    failure_rate: number;
    unique_contracts: number;
    time_window_hours: number;
}

export interface WhaleActivity {
    total_count: number;
    transfers: {
        id: string;
        from_address: string | null;
        to_address: string | null;
        amount: number;
        token_symbol: string;
        contract: string | null;
        tx_hash: string | null;
        timestamp: string;
    }[];
}

export interface RoutingRule {
    id: string;
    severity: string;
    discord_channel_id?: string;
    telegram_chat_id?: string;
    email_enabled: boolean;
    webhook_url?: string;
    notification_format: string;
    priority: number;
    enabled: boolean;
}

export interface Webhook {
    id: string;
    name: string;
    description?: string;
    alert_id: string;
    webhook_url: string;
    tags: string[];
    webhook_priority: number;
    is_primary: boolean;
    is_active: boolean;
    created_at: string;
}

export interface Report {
    id: string;
    scope: string;
    report_type: string;
    time_range_start: string;
    time_range_end: string;
    total_detections: number;
    critical_count: number;
    high_count: number;
    executive_summary?: string;
    risk_assessment?: string;
    generated_at: string;
}

export interface AnalyticsOverview {
    total_incidents: number;
    incidents_today: number;
    incidents_this_week: number;
    by_severity: Record<string, number>;
    by_category: Record<string, number>;
}
