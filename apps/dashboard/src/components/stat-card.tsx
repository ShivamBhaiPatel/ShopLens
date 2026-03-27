'use client';

interface StatCardProps {
  icon: React.ReactNode;
  label: string;
  value: string;
  color?: 'green' | 'blue' | 'warning' | 'danger';
  trend?: { value: string; positive: boolean };
}

export function StatCard({ icon, label, value, color = 'green', trend }: StatCardProps) {
  return (
    <div className="stat-card">
      <div className={`stat-card-icon ${color}`}>{icon}</div>
      <div className="stat-value">{value}</div>
      <div className="stat-label">
        {label}
        {trend && (
          <span style={{
            marginLeft: 8,
            color: trend.positive ? 'var(--accent)' : 'var(--danger)',
            fontSize: 12,
            fontWeight: 600,
          }}>
            {trend.positive ? '+' : ''}{trend.value}
          </span>
        )}
      </div>
    </div>
  );
}
