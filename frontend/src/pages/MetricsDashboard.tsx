import { useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "../components/ui/card";
import { Activity } from "lucide-react";

interface MetricData {
    [key: string]: number | string;
}

export default function MetricsDashboard() {
    const [metrics, setMetrics] = useState<MetricData>({});
    const [lastUpdate, setLastUpdate] = useState<Date>(new Date());
    const [isConnected, setIsConnected] = useState(false);

    useEffect(() => {
        const eventSource = new EventSource(import.meta.env.VITE_API_URL + "/metrics/stream" || 'http://localhost:3000/metrics/stream');

        eventSource.onopen = () => {
            setIsConnected(true);
        };

        eventSource.onmessage = (event) => {
            try {
                const data = JSON.parse(event.data);
                const metricsText = data.metrics;

                // Parse Prometheus format metrics
                const parsed: MetricData = {};
                const lines = metricsText.split('\n');

                for (const line of lines) {
                    if (line.startsWith('#') || !line.trim()) continue;

                    const parts = line.split(' ');
                    if (parts.length >= 2) {
                        const key = parts[0];
                        const value = parseFloat(parts[1]) || parts[1];
                        parsed[key] = value;
                    }
                }

                setMetrics(parsed);
                setLastUpdate(new Date(data.timestamp));
            } catch (error) {
                console.error('Failed to parse metrics:', error);
            }
        };

        eventSource.onerror = () => {
            setIsConnected(false);
        };

        return () => {
            eventSource.close();
        };
    }, []);

    const formatBytes = (bytes: number) => {
        if (bytes === 0) return '0 B';
        const k = 1024;
        const sizes = ['B', 'KB', 'MB', 'GB'];
        const i = Math.floor(Math.log(bytes) / Math.log(k));
        return Math.round(bytes / Math.pow(k, i) * 100) / 100 + ' ' + sizes[i];
    };

    const formatUptime = (seconds: number) => {
        const days = Math.floor(seconds / 86400);
        const hours = Math.floor((seconds % 86400) / 3600);
        const mins = Math.floor((seconds % 3600) / 60);
        return `${days}d ${hours}h ${mins}m`;
    };

    return (
        <div className="min-h-screen bg-background p-6 md:p-8 space-y-6">
            <header className="flex justify-between items-center border-b pb-6">
                <div className="flex items-center gap-3">
                    <Activity className="w-8 h-8 text-primary" />
                    <div>
                        <h1 className="text-3xl font-bold tracking-tight">System Metrics</h1>
                        <p className="text-sm text-muted-foreground mt-1">
                            Last updated: {lastUpdate.toLocaleTimeString()}
                        </p>
                    </div>
                </div>
                <div className="flex gap-2 items-center">
                    <div className="flex items-center gap-2">
                        <div className={`w-2 h-2 rounded-full ${isConnected ? 'bg-green-500' : 'bg-red-500'}`} />
                        <span className="text-sm text-muted-foreground">
                            {isConnected ? 'Connected' : 'Disconnected'}
                        </span>
                    </div>
                </div>
            </header>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {/* Memory Usage */}
                <Card>
                    <CardHeader>
                        <CardTitle className="text-sm font-medium">Memory Usage</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="space-y-2">
                            <div className="flex justify-between">
                                <span className="text-muted-foreground text-sm">Heap Used:</span>
                                <span className="font-mono text-sm">
                                    {formatBytes(metrics.nodejs_heap_size_used_bytes as number || 0)}
                                </span>
                            </div>
                            <div className="flex justify-between">
                                <span className="text-muted-foreground text-sm">Heap Total:</span>
                                <span className="font-mono text-sm">
                                    {formatBytes(metrics.nodejs_heap_size_total_bytes as number || 0)}
                                </span>
                            </div>
                            <div className="flex justify-between">
                                <span className="text-muted-foreground text-sm">External:</span>
                                <span className="font-mono text-sm">
                                    {formatBytes(metrics.nodejs_external_memory_bytes as number || 0)}
                                </span>
                            </div>
                        </div>
                    </CardContent>
                </Card>

                {/* Process Info */}
                <Card>
                    <CardHeader>
                        <CardTitle className="text-sm font-medium">Process Info</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="space-y-2">
                            <div className="flex justify-between">
                                <span className="text-muted-foreground text-sm">Uptime:</span>
                                <span className="font-mono text-sm">
                                    {formatUptime(metrics.process_uptime_seconds as number || 0)}
                                </span>
                            </div>
                            <div className="flex justify-between">
                                <span className="text-muted-foreground text-sm">CPU User:</span>
                                <span className="font-mono text-sm">
                                    {((metrics.process_cpu_user_seconds_total as number || 0)).toFixed(2)}s
                                </span>
                            </div>
                            <div className="flex justify-between">
                                <span className="text-muted-foreground text-sm">CPU System:</span>
                                <span className="font-mono text-sm">
                                    {((metrics.process_cpu_system_seconds_total as number || 0)).toFixed(2)}s
                                </span>
                            </div>
                        </div>
                    </CardContent>
                </Card>

                {/* Event Loop */}
                <Card>
                    <CardHeader>
                        <CardTitle className="text-sm font-medium">Event Loop</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="space-y-2">
                            <div className="flex justify-between">
                                <span className="text-muted-foreground text-sm">Lag (p50):</span>
                                <span className="font-mono text-sm">
                                    {((metrics.nodejs_eventloop_lag_p50_seconds as number || 0) * 1000).toFixed(2)}ms
                                </span>
                            </div>
                            <div className="flex justify-between">
                                <span className="text-muted-foreground text-sm">Lag (p99):</span>
                                <span className="font-mono text-sm">
                                    {((metrics.nodejs_eventloop_lag_p99_seconds as number || 0) * 1000).toFixed(2)}ms
                                </span>
                            </div>
                        </div>
                    </CardContent>
                </Card>
            </div>

            {/* Raw Metrics */}
            <Card>
                <CardHeader>
                    <CardTitle className="text-sm font-medium">All Metrics</CardTitle>
                </CardHeader>
                <CardContent>
                    <div className="max-h-96 overflow-auto">
                        <table className="w-full text-sm">
                            <thead className="sticky top-0 bg-card">
                                <tr className="border-b">
                                    <th className="text-left py-2 font-medium">Metric</th>
                                    <th className="text-right py-2 font-medium">Value</th>
                                </tr>
                            </thead>
                            <tbody>
                                {Object.entries(metrics).map(([key, value]) => (
                                    <tr key={key} className="border-b border-border/50">
                                        <td className="py-2 font-mono text-xs text-muted-foreground">{key}</td>
                                        <td className="py-2 text-right font-mono text-xs">{value}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </CardContent>
            </Card>
        </div>
    );
}
