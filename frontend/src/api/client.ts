import axios, { type AxiosInstance, type AxiosRequestConfig } from 'axios';
import type { AnalyticsOverview, Detection } from '../types';

const BASE_URL = import.meta.env.VITE_API_URL || '/';

export function requestError(error: unknown, fallback: string) {
    if (!axios.isAxiosError(error)) return fallback;
    const status = error.response?.status;
    if (status === 401) return 'Your session expired. Sign in to continue.';
    if (status === 403) return 'This account cannot access the workspace. Check that your email is verified.';
    if (status && status < 500 && typeof error.response?.data?.detail === 'string') return error.response.data.detail;
    return fallback;
}

export function requestStatus(error: unknown) {
    return axios.isAxiosError(error) ? error.response?.status : undefined;
}

class ApiClient {
    private client: AxiosInstance;

    constructor() {
        this.client = axios.create({
            baseURL: BASE_URL,
            timeout: 15_000,
        });

        // Add auth token interceptor
        this.client.interceptors.request.use((config) => {
            const token = localStorage.getItem('access_token');
            if (token) {
                config.headers.Authorization = `Bearer ${token}`;
            }
            return config;
        });
    }

    get<T>(path: string, options?: AxiosRequestConfig) {
        return this.client.get<T>(path, options);
    }

    post<T>(path: string, body?: unknown, options?: AxiosRequestConfig) {
        return this.client.post<T>(path, body, options);
    }

    patch<T>(path: string, body: unknown) {
        return this.client.patch<T>(path, body);
    }

    // Detections API
    async getDetections(params?: {
        page?: number;
        page_size?: number;
        severity?: string;
        category?: string;
        scope?: string;
        min_anomaly_score?: number;
        days?: number;
    }) {
        const { data } = await this.client.get<Detection[]>('/api/detections', { params: { days: params?.days } });
        const matches = data.filter((item) =>
            (!params?.severity || item.severity === params.severity) &&
            (!params?.category || item.primary_category === params.category)
        );
        const size = params?.page_size ?? matches.length;
        const start = ((params?.page ?? 1) - 1) * size;
        return { detections: matches.slice(start, start + size), total_pages: size ? Math.ceil(matches.length / size) : 0 };
    }

    async getDetection(id: string) {
        const response = await this.client.get(`/api/detections/${id}`);
        return response.data;
    }

    async getDetectionStats() {
        const response = await this.client.get('/api/detections/stats');
        return response.data;
    }

    async submitDetectionFeedback(id: string, feedback: { is_accurate: boolean; feedback_text?: string }) {
        const response = await this.client.post(`/api/detections/${id}/feedback`, feedback);
        return response.data;
    }

    // Routing Rules API
    async getRoutingRules() {
        const response = await this.client.get('/api/routing-rules');
        return response.data;
    }

    async createRoutingRule(rule: any) {
        const response = await this.client.post('/api/routing-rules', rule);
        return response.data;
    }

    async updateRoutingRule(id: string, rule: any) {
        const response = await this.client.put(`/api/routing-rules/${id}`, rule);
        return response.data;
    }

    async deleteRoutingRule(id: string) {
        const response = await this.client.delete(`/api/routing-rules/${id}`);
        return response.data;
    }

    async initDefaultRoutingRules() {
        const response = await this.client.post('/api/routing-rules/init-defaults');
        return response.data;
    }

    // Notification Logs API
    async getNotificationLogs(params?: { limit?: number; offset?: number; channel?: string; status?: string }) {
        const response = await this.client.get('/api/notifications/logs', { params });
        return response.data;
    }

    async getNotificationStats() {
        const response = await this.client.get('/api/notifications/stats');
        return response.data;
    }

    // Webhooks Management API
    async getWebhooks(tag?: string) {
        const response = await this.client.get('/api/webhooks', { params: { tag } });
        return response.data;
    }

    async getWebhook(id: string) {
        const response = await this.client.get(`/api/webhooks/${id}`);
        return response.data;
    }

    async createWebhook(webhook: any) {
        const response = await this.client.post('/api/webhooks', webhook);
        return response.data;
    }

    async updateWebhook(id: string, webhook: any) {
        const response = await this.client.put(`/api/webhooks/${id}`, webhook);
        return response.data;
    }

    async deleteWebhook(id: string) {
        const response = await this.client.delete(`/api/webhooks/${id}`);
        return response.data;
    }

    async regenerateWebhookSecret(id: string) {
        const response = await this.client.post(`/api/webhooks/${id}/regenerate-secret`);
        return response.data;
    }

    async getWebhookTags() {
        const response = await this.client.get('/api/webhooks/tags/list');
        return response.data;
    }

    async getWebhookStats() {
        const response = await this.client.get('/api/webhooks/stats/overview');
        return response.data;
    }

    // Analytics API
    async generateReport(data: { scope?: string; time_range_days?: number; report_type?: string }) {
        const response = await this.client.post('/api/analytics/reports/generate', data);
        return response.data;
    }

    async getReports(params?: { scope?: string; limit?: number }) {
        const response = await this.client.get('/api/analytics/reports', { params });
        return response.data;
    }

    async getReport(id: string) {
        const response = await this.client.get(`/api/analytics/reports/${id}`);
        return response.data;
    }

    async getAnalyticsOverview() {
        const response = await this.client.get<AnalyticsOverview>('/api/analytics/overview');
        return response.data;
    }

    async getSeverityStats(days: number = 7) {
        const response = await this.client.get('/api/analytics/stats/severity', { params: { days } });
        return response.data;
    }

    async getCategoryStats(days: number = 7, limit: number = 10) {
        const response = await this.client.get('/api/analytics/stats/categories', { params: { days, limit } });
        return response.data;
    }

    async getTimelineTrend(days: number = 30) {
        const response = await this.client.get('/api/analytics/trends/timeline', { params: { days } });
        return response.data;
    }
}

export const apiClient = new ApiClient();
export default apiClient;
