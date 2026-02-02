import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { BarChart3, TrendingUp, Users, MousePointer2, Mail, RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { supabase } from '@/integrations/supabase/client';
import { Skeleton } from '@/components/ui/skeleton';

interface EventStats {
  event_name: string;
  count: number;
}

interface DailyStats {
  date: string;
  count: number;
}

interface FunnelStep {
  name: string;
  label: string;
  count: number;
  percentage: number;
}

const AnalyticsDashboard = () => {
  const [loading, setLoading] = useState(true);
  const [topEvents, setTopEvents] = useState<EventStats[]>([]);
  const [dailyVolume, setDailyVolume] = useState<DailyStats[]>([]);
  const [funnel, setFunnel] = useState<FunnelStep[]>([]);
  const [totalEvents, setTotalEvents] = useState(0);
  const [lastRefresh, setLastRefresh] = useState<Date>(new Date());

  const fetchAnalytics = async () => {
    setLoading(true);
    try {
      // Fetch top events (last 7 days)
      const sevenDaysAgo = new Date();
      sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

      // Use service role via edge function to read analytics
      const { data: eventsData, error } = await supabase.functions.invoke('get-analytics-summary');

      if (error) {
        console.error('Error fetching analytics:', error);
        return;
      }

      if (eventsData) {
        setTopEvents(eventsData.topEvents || []);
        setDailyVolume(eventsData.dailyVolume || []);
        setFunnel(eventsData.funnel || []);
        setTotalEvents(eventsData.totalEvents || 0);
      }

      setLastRefresh(new Date());
    } catch (err) {
      console.error('Analytics fetch error:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAnalytics();
  }, []);

  const funnelColors = [
    'bg-blue-500',
    'bg-cyan-500', 
    'bg-green-500',
    'bg-emerald-500',
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-semibold text-foreground flex items-center gap-2">
            <BarChart3 className="w-5 h-5 text-primary" />
            Analytics Dashboard
          </h2>
          <p className="text-sm text-muted-foreground">
            Dernière mise à jour : {lastRefresh.toLocaleTimeString('fr-FR')}
          </p>
        </div>
        <Button variant="outline" size="sm" onClick={fetchAnalytics} disabled={loading}>
          <RefreshCw className={`w-4 h-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
          Actualiser
        </Button>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Events (7 jours)</CardDescription>
            <CardTitle className="text-2xl">
              {loading ? <Skeleton className="h-8 w-20" /> : totalEvents.toLocaleString()}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center text-sm text-muted-foreground">
              <TrendingUp className="w-4 h-4 mr-1 text-green-500" />
              Tracking actif
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Types d'events</CardDescription>
            <CardTitle className="text-2xl">
              {loading ? <Skeleton className="h-8 w-16" /> : topEvents.length}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center text-sm text-muted-foreground">
              <MousePointer2 className="w-4 h-4 mr-1" />
              Events distincts
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Moyenne/jour</CardDescription>
            <CardTitle className="text-2xl">
              {loading ? (
                <Skeleton className="h-8 w-16" />
              ) : (
                Math.round(totalEvents / 7).toLocaleString()
              )}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center text-sm text-muted-foreground">
              <Users className="w-4 h-4 mr-1" />
              Sur 7 jours
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Mobile Conversion Funnel */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg flex items-center gap-2">
            <Mail className="w-5 h-5" />
            Funnel Mobile → Email
          </CardTitle>
          <CardDescription>
            Taux de conversion du tunnel de capture email mobile
          </CardDescription>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="space-y-4">
              {[1, 2, 3, 4].map(i => (
                <Skeleton key={i} className="h-12 w-full" />
              ))}
            </div>
          ) : funnel.length > 0 ? (
            <div className="space-y-3">
              {funnel.map((step, index) => (
                <div key={step.name} className="relative">
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-sm font-medium">{step.label}</span>
                    <span className="text-sm text-muted-foreground">
                      {step.count} ({step.percentage.toFixed(1)}%)
                    </span>
                  </div>
                  <div className="h-8 bg-muted rounded-lg overflow-hidden">
                    <div
                      className={`h-full ${funnelColors[index % funnelColors.length]} transition-all duration-500`}
                      style={{ width: `${step.percentage}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-muted-foreground text-center py-8">
              Aucune donnée de funnel disponible
            </p>
          )}
        </CardContent>
      </Card>

      {/* Top Events */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Top 10 Events</CardTitle>
          <CardDescription>Events les plus fréquents sur 7 jours</CardDescription>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="space-y-3">
              {[1, 2, 3, 4, 5].map(i => (
                <Skeleton key={i} className="h-8 w-full" />
              ))}
            </div>
          ) : topEvents.length > 0 ? (
            <div className="space-y-2">
              {topEvents.slice(0, 10).map((event, index) => (
                <div
                  key={event.event_name}
                  className="flex items-center justify-between py-2 px-3 rounded-lg bg-muted/50"
                >
                  <div className="flex items-center gap-3">
                    <span className="text-sm font-medium text-muted-foreground w-6">
                      #{index + 1}
                    </span>
                    <span className="text-sm font-mono">{event.event_name}</span>
                  </div>
                  <span className="text-sm font-semibold">{event.count.toLocaleString()}</span>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-muted-foreground text-center py-8">
              Aucun event enregistré sur les 7 derniers jours
            </p>
          )}
        </CardContent>
      </Card>

      {/* Daily Volume */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Volume quotidien</CardTitle>
          <CardDescription>Nombre d'events par jour</CardDescription>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="flex items-end gap-2 h-32">
              {[1, 2, 3, 4, 5, 6, 7].map(i => (
                <Skeleton key={i} className="flex-1 h-full" />
              ))}
            </div>
          ) : dailyVolume.length > 0 ? (
            <div className="flex items-end gap-2 h-32">
              {dailyVolume.map((day) => {
                const maxCount = Math.max(...dailyVolume.map(d => d.count));
                const height = maxCount > 0 ? (day.count / maxCount) * 100 : 0;
                return (
                  <div key={day.date} className="flex-1 flex flex-col items-center gap-1">
                    <span className="text-xs text-muted-foreground">{day.count}</span>
                    <div
                      className="w-full bg-primary rounded-t transition-all duration-500"
                      style={{ height: `${Math.max(height, 4)}%` }}
                    />
                    <span className="text-xs text-muted-foreground">
                      {new Date(day.date).toLocaleDateString('fr-FR', { weekday: 'short' })}
                    </span>
                  </div>
                );
              })}
            </div>
          ) : (
            <p className="text-sm text-muted-foreground text-center py-8">
              Aucune donnée de volume disponible
            </p>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default AnalyticsDashboard;
