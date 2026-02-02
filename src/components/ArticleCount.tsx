import React, { useMemo } from 'react';
import { InterventionLine } from '@/types/billing';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from 'recharts';

interface ArticleCountProps {
  interventions: InterventionLine[];
}

const COLORS_CUIVRE = ['#d97706', '#b45309', '#92400e', '#78350f', '#f59e0b'];
const COLORS_FIBRE = ['#0284c7', '#0369a1', '#075985', '#0c4a6e', '#0ea5e9'];

export function ArticleCount({ interventions }: ArticleCountProps) {
  const articleCounts = useMemo(() => {
    const counts: Record<string, { count: number; sector: string }> = {};
    
    interventions.forEach((intervention) => {
      if (intervention.extractedArticle && intervention.validationStatus === 'OK') {
        if (!counts[intervention.extractedArticle]) {
          counts[intervention.extractedArticle] = { count: 0, sector: intervention.sector || 'cuivre' };
        }
        counts[intervention.extractedArticle].count++;
      }
    });
    
    return Object.entries(counts)
      .sort((a, b) => b[1].count - a[1].count || a[0].localeCompare(b[0]));
  }, [interventions]);

  const chartData = useMemo(() => {
    return articleCounts.map(([name, info], index) => ({
      name,
      value: info.count,
      sector: info.sector,
      color: info.sector === 'fibre' 
        ? COLORS_FIBRE[index % COLORS_FIBRE.length]
        : COLORS_CUIVRE[index % COLORS_CUIVRE.length]
    }));
  }, [articleCounts]);

  const totalArticles = articleCounts.reduce((sum, [, info]) => sum + info.count, 0);

  if (articleCounts.length === 0) return null;

  return (
    <div className="bg-card rounded-2xl border border-border p-4 space-y-4">
      <div className="flex items-center gap-2">
        <div className="w-1 h-5 bg-gradient-to-b from-primary to-primary/50 rounded-full" />
        <h4 className="text-sm font-bold text-primary uppercase tracking-wide">
          Répartition des articles
          <span className="text-xs font-normal text-muted-foreground normal-case ml-2">({totalArticles} total)</span>
        </h4>
      </div>
      
      {/* Chart and legend in a row */}
      <div className="flex flex-col md:flex-row items-start gap-6">
        {/* Pie Chart - directly visible */}
        <div className="w-full md:w-48 h-40 flex-shrink-0">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={chartData}
                cx="50%"
                cy="50%"
                innerRadius={35}
                outerRadius={60}
                paddingAngle={2}
                dataKey="value"
                label={({ cx, cy, midAngle, innerRadius, outerRadius, percent }) => {
                  if (percent < 0.05) return null;
                  const RADIAN = Math.PI / 180;
                  const radius = innerRadius + (outerRadius - innerRadius) * 0.5;
                  const x = cx + radius * Math.cos(-midAngle * RADIAN);
                  const y = cy + radius * Math.sin(-midAngle * RADIAN);
                  return (
                    <text x={x} y={y} fill="white" textAnchor="middle" dominantBaseline="central" className="text-[10px] font-bold drop-shadow-sm">
                      {`${(percent * 100).toFixed(0)}%`}
                    </text>
                  );
                }}
                labelLine={false}
              >
                {chartData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={entry.color} className="cursor-pointer hover:opacity-80 transition-opacity" />
                ))}
              </Pie>
              <Tooltip
                content={({ active, payload }) => {
                  if (active && payload && payload.length) {
                    const data = payload[0].payload;
                    return (
                      <div className="bg-popover border border-border rounded-md px-2 py-1 shadow-md">
                        <p className="text-xs font-medium">{data.name}</p>
                        <p className="text-xs text-muted-foreground">
                          {data.value} ({((data.value / totalArticles) * 100).toFixed(1)}%)
                        </p>
                      </div>
                    );
                  }
                  return null;
                }}
              />
            </PieChart>
          </ResponsiveContainer>
        </div>
        
        {/* Article badges */}
        <div className="flex-1 flex flex-wrap gap-2 items-start content-start">
          {articleCounts.map(([article, info]) => (
            <span key={article} className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-background border border-border/50 shadow-sm">
              <span className={`w-2 h-2 rounded-full ${info.sector === 'fibre' ? 'bg-sky-500' : 'bg-amber-500'}`} />
              <span className="font-medium text-sm">{article}</span>
              <span className="font-bold text-foreground text-sm">{info.count}</span>
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}
