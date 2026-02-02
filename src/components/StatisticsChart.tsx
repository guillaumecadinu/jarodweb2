import React, { useMemo } from 'react';
import { 
  AreaChart, 
  Area, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  Legend
} from 'recharts';
import { TrendingUp, TrendingDown, Minus } from 'lucide-react';
import type { InvoiceHistoryEntry } from '@/hooks/useInvoiceHistory';

interface StatisticsChartProps {
  invoices: InvoiceHistoryEntry[];
  type?: 'area' | 'bar' | 'pie';
  period?: 'week' | 'month' | 'year';
}

const COLORS = ['#2563eb', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899'];

export const StatisticsChart: React.FC<StatisticsChartProps> = ({ 
  invoices, 
  type = 'area',
  period = 'month' 
}) => {
  const chartData = useMemo(() => {
    if (!invoices.length) return [];

    const now = new Date();
    const data: { [key: string]: { name: string; revenus: number; factures: number } } = {};

    // Initialize periods
    if (period === 'week') {
      for (let i = 6; i >= 0; i--) {
        const date = new Date(now);
        date.setDate(date.getDate() - i);
        const key = date.toLocaleDateString('fr-FR', { weekday: 'short' });
        data[key] = { name: key, revenus: 0, factures: 0 };
      }
    } else if (period === 'month') {
      for (let i = 29; i >= 0; i--) {
        const date = new Date(now);
        date.setDate(date.getDate() - i);
        const key = date.toLocaleDateString('fr-FR', { day: '2-digit', month: 'short' });
        data[key] = { name: key, revenus: 0, factures: 0 };
      }
    } else {
      for (let i = 11; i >= 0; i--) {
        const date = new Date(now);
        date.setMonth(date.getMonth() - i);
        const key = date.toLocaleDateString('fr-FR', { month: 'short', year: '2-digit' });
        data[key] = { name: key, revenus: 0, factures: 0 };
      }
    }

    // Aggregate invoice data
    invoices.forEach(invoice => {
      const invoiceDate = new Date(invoice.created_at);
      let key: string;

      if (period === 'week') {
        const daysDiff = Math.floor((now.getTime() - invoiceDate.getTime()) / (1000 * 60 * 60 * 24));
        if (daysDiff <= 6) {
          key = invoiceDate.toLocaleDateString('fr-FR', { weekday: 'short' });
        } else return;
      } else if (period === 'month') {
        const daysDiff = Math.floor((now.getTime() - invoiceDate.getTime()) / (1000 * 60 * 60 * 24));
        if (daysDiff <= 29) {
          key = invoiceDate.toLocaleDateString('fr-FR', { day: '2-digit', month: 'short' });
        } else return;
      } else {
        const monthsDiff = (now.getFullYear() - invoiceDate.getFullYear()) * 12 + 
                          (now.getMonth() - invoiceDate.getMonth());
        if (monthsDiff <= 11) {
          key = invoiceDate.toLocaleDateString('fr-FR', { month: 'short', year: '2-digit' });
        } else return;
      }

      if (data[key]) {
        data[key].revenus += invoice.net_amount;
        data[key].factures += 1;
      }
    });

    return Object.values(data);
  }, [invoices, period]);

  const pieData = useMemo(() => {
    if (!invoices.length) return [];
    
    const totals = {
      cuivre: 0,
      fibre: 0,
    };

    invoices.forEach(invoice => {
      const summary = invoice.summary_data as any;
      if (summary?.lots) {
        totals.cuivre += summary.lots.cuivre || 0;
        totals.fibre += summary.lots.fibre || 0;
      }
    });

    return [
      { name: 'Fibre', value: totals.fibre, color: '#2563eb' },
      { name: 'Cuivre', value: totals.cuivre, color: '#f59e0b' },
    ].filter(item => item.value > 0);
  }, [invoices]);

  const stats = useMemo(() => {
    if (!invoices.length) return { total: 0, count: 0, average: 0, trend: 0 };

    const total = invoices.reduce((sum, inv) => sum + inv.net_amount, 0);
    const count = invoices.length;
    const average = total / count;

    // Calculate trend (compare last 7 days to previous 7 days)
    const now = new Date();
    const lastWeek = invoices.filter(inv => {
      const diff = (now.getTime() - new Date(inv.created_at).getTime()) / (1000 * 60 * 60 * 24);
      return diff <= 7;
    });
    const previousWeek = invoices.filter(inv => {
      const diff = (now.getTime() - new Date(inv.created_at).getTime()) / (1000 * 60 * 60 * 24);
      return diff > 7 && diff <= 14;
    });

    const lastWeekTotal = lastWeek.reduce((sum, inv) => sum + inv.net_amount, 0);
    const previousWeekTotal = previousWeek.reduce((sum, inv) => sum + inv.net_amount, 0);
    
    const trend = previousWeekTotal > 0 
      ? ((lastWeekTotal - previousWeekTotal) / previousWeekTotal) * 100 
      : 0;

    return { total, count, average, trend };
  }, [invoices]);

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('fr-FR', {
      style: 'currency',
      currency: 'EUR',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(value);
  };

  const CustomTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      return (
        <div className="bg-card border border-border rounded-xl p-3 shadow-lg">
          <p className="text-sm font-medium text-foreground mb-1">{label}</p>
          {payload.map((entry: any, index: number) => (
            <p key={index} className="text-sm" style={{ color: entry.color }}>
              {entry.name}: {entry.name === 'revenus' ? formatCurrency(entry.value) : entry.value}
            </p>
          ))}
        </div>
      );
    }
    return null;
  };

  if (!invoices.length) {
    return (
      <div className="flex flex-col items-center justify-center h-64 text-muted-foreground">
        <TrendingUp className="w-12 h-12 mb-4 opacity-50" />
        <p>Aucune donnée disponible</p>
        <p className="text-sm">Les statistiques apparaîtront après vos premières factures</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Stats Summary */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-gradient-to-br from-primary/10 to-primary/5 rounded-xl p-4">
          <p className="text-xs text-muted-foreground uppercase tracking-wider">Total Revenus</p>
          <p className="text-2xl font-bold text-foreground mt-1">{formatCurrency(stats.total)}</p>
        </div>
        <div className="bg-gradient-to-br from-success/10 to-success/5 rounded-xl p-4">
          <p className="text-xs text-muted-foreground uppercase tracking-wider">Factures</p>
          <p className="text-2xl font-bold text-foreground mt-1">{stats.count}</p>
        </div>
        <div className="bg-gradient-to-br from-amber-500/10 to-amber-500/5 rounded-xl p-4">
          <p className="text-xs text-muted-foreground uppercase tracking-wider">Moyenne</p>
          <p className="text-2xl font-bold text-foreground mt-1">{formatCurrency(stats.average)}</p>
        </div>
        <div className="bg-gradient-to-br from-sky-500/10 to-sky-500/5 rounded-xl p-4">
          <p className="text-xs text-muted-foreground uppercase tracking-wider">Tendance</p>
          <div className="flex items-center gap-1 mt-1">
            {stats.trend > 0 ? (
              <TrendingUp className="w-5 h-5 text-success" />
            ) : stats.trend < 0 ? (
              <TrendingDown className="w-5 h-5 text-destructive" />
            ) : (
              <Minus className="w-5 h-5 text-muted-foreground" />
            )}
            <p className={`text-2xl font-bold ${
              stats.trend > 0 ? 'text-success' : stats.trend < 0 ? 'text-destructive' : 'text-foreground'
            }`}>
              {stats.trend > 0 ? '+' : ''}{stats.trend.toFixed(1)}%
            </p>
          </div>
        </div>
      </div>

      {/* Chart */}
      <div className="bg-card rounded-2xl border border-border p-6">
        <h3 className="font-semibold text-foreground mb-4">
          Évolution des revenus
        </h3>
        <div className="h-64">
          {type === 'area' && (
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData}>
                <defs>
                  <linearGradient id="colorRevenus" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#2563eb" stopOpacity={0.3}/>
                    <stop offset="95%" stopColor="#2563eb" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
                <XAxis 
                  dataKey="name" 
                  tick={{ fontSize: 12 }}
                  className="text-muted-foreground"
                />
                <YAxis 
                  tick={{ fontSize: 12 }}
                  tickFormatter={(value) => `${value}€`}
                  className="text-muted-foreground"
                />
                <Tooltip content={<CustomTooltip />} />
                <Area 
                  type="monotone" 
                  dataKey="revenus" 
                  stroke="#2563eb" 
                  strokeWidth={2}
                  fillOpacity={1} 
                  fill="url(#colorRevenus)" 
                  name="revenus"
                />
              </AreaChart>
            </ResponsiveContainer>
          )}

          {type === 'bar' && (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
                <XAxis 
                  dataKey="name" 
                  tick={{ fontSize: 12 }}
                  className="text-muted-foreground"
                />
                <YAxis 
                  tick={{ fontSize: 12 }}
                  className="text-muted-foreground"
                />
                <Tooltip content={<CustomTooltip />} />
                <Bar dataKey="factures" fill="#2563eb" radius={[4, 4, 0, 0]} name="factures" />
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>

      {/* Pie Chart for Fibre/Cuivre distribution */}
      {pieData.length > 0 && (
        <div className="bg-card rounded-2xl border border-border p-6">
          <h3 className="font-semibold text-foreground mb-4">
            Répartition Fibre / Cuivre
          </h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={pieData}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={80}
                  paddingAngle={5}
                  dataKey="value"
                  label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                >
                  {pieData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip 
                  formatter={(value: number) => formatCurrency(value)}
                />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}
    </div>
  );
};

export default StatisticsChart;
