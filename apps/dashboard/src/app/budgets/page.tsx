'use client';

import { useState } from 'react';
import { mockBudgets, formatPrice } from '@/lib/mock-data';
import type { BudgetData } from '@/lib/mock-data';

export default function BudgetsPage() {
  const [budgets] = useState<BudgetData[]>(mockBudgets);
  const [showForm, setShowForm] = useState(false);
  const [formName, setFormName] = useState('');
  const [formLimit, setFormLimit] = useState('');
  const [formCategory, setFormCategory] = useState('electronics');

  const totalBudget = budgets.find((b) => b.category === 'total');
  const categoryBudgets = budgets.filter((b) => b.category !== 'total');

  function getBarClass(percent: number): string {
    if (percent >= 100) return 'danger';
    if (percent >= 80) return 'warning';
    return 'green';
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setShowForm(false);
    setFormName('');
    setFormLimit('');
  }

  return (
    <div className="page-container">
      <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <div>
          <h1 className="page-title">Budgets</h1>
          <p className="page-subtitle">Track and manage your monthly spending limits</p>
        </div>
        <button className="btn btn-primary" onClick={() => setShowForm(!showForm)}>
          <PlusIcon /> New Budget
        </button>
      </div>

      {/* New budget form */}
      {showForm && (
        <form className="alert-form" onSubmit={handleSubmit} style={{ marginBottom: 28 }}>
          <div className="alert-form-title">Create Budget</div>
          <div className="alert-form-grid">
            <div className="form-group" style={{ marginBottom: 0 }}>
              <label className="form-label">Budget Name</label>
              <input
                className="input"
                type="text"
                placeholder="e.g. Gadgets"
                value={formName}
                onChange={(e) => setFormName(e.target.value)}
                required
              />
            </div>
            <div className="form-group" style={{ marginBottom: 0 }}>
              <label className="form-label">Category</label>
              <select
                className="input"
                value={formCategory}
                onChange={(e) => setFormCategory(e.target.value)}
              >
                <option value="electronics">Electronics</option>
                <option value="fashion">Fashion</option>
                <option value="home">Home & Kitchen</option>
                <option value="beauty">Beauty</option>
                <option value="books">Books</option>
                <option value="other">Other</option>
              </select>
            </div>
            <div className="form-group" style={{ marginBottom: 0 }}>
              <label className="form-label">Monthly Limit (Rupees)</label>
              <input
                className="input"
                type="number"
                placeholder="e.g. 10000"
                value={formLimit}
                onChange={(e) => setFormLimit(e.target.value)}
                required
                min="100"
              />
            </div>
          </div>
          <div style={{ marginTop: 16, display: 'flex', gap: 12 }}>
            <button type="submit" className="btn btn-primary">Create Budget</button>
            <button type="button" className="btn btn-secondary" onClick={() => setShowForm(false)}>Cancel</button>
          </div>
        </form>
      )}

      {/* Overall budget */}
      {totalBudget && (
        <div className="section">
          <div className="section-title">Monthly Overview</div>
          <div className="budget-card" style={{ borderColor: getBarClass(totalBudget.spent / totalBudget.limit * 100) === 'danger' ? 'rgba(239, 68, 68, 0.3)' : 'var(--border)' }}>
            <div className="budget-header">
              <div>
                <div className="budget-name">{totalBudget.name}</div>
                <div className="budget-amounts">
                  {formatPrice(totalBudget.spent)} of {formatPrice(totalBudget.limit)}
                </div>
              </div>
              <div className="budget-percentage" style={{
                color: getBarClass(totalBudget.spent / totalBudget.limit * 100) === 'danger'
                  ? 'var(--danger)'
                  : getBarClass(totalBudget.spent / totalBudget.limit * 100) === 'warning'
                    ? 'var(--warning)'
                    : 'var(--accent)',
              }}>
                {Math.round((totalBudget.spent / totalBudget.limit) * 100)}%
              </div>
            </div>
            <div className="budget-bar" style={{ height: 12 }}>
              <div
                className={`budget-bar-fill ${getBarClass((totalBudget.spent / totalBudget.limit) * 100)}`}
                style={{ width: `${Math.min(100, (totalBudget.spent / totalBudget.limit) * 100)}%` }}
              />
            </div>
            <div style={{ marginTop: 12, display: 'flex', justifyContent: 'space-between', fontSize: 13, color: 'var(--text-secondary)' }}>
              <span>Remaining: {formatPrice(Math.max(0, totalBudget.limit - totalBudget.spent))}</span>
              <span>{new Date().toLocaleDateString('en-IN', { month: 'long', year: 'numeric' })}</span>
            </div>
          </div>
        </div>
      )}

      {/* Category budgets */}
      <div className="section">
        <div className="section-title">Category Budgets</div>
        {categoryBudgets.map((budget) => {
          const percent = Math.round((budget.spent / budget.limit) * 100);
          const barClass = getBarClass(percent);
          return (
            <div key={budget.id} className="budget-card">
              <div className="budget-header">
                <div>
                  <div className="budget-name">{budget.name}</div>
                  <div className="budget-amounts">
                    {formatPrice(budget.spent)} of {formatPrice(budget.limit)}
                  </div>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                  <div className="budget-percentage" style={{
                    color: barClass === 'danger' ? 'var(--danger)' : barClass === 'warning' ? 'var(--warning)' : 'var(--accent)',
                  }}>
                    {percent}%
                  </div>
                  <button className="btn btn-sm btn-ghost">Edit</button>
                </div>
              </div>
              <div className="budget-bar">
                <div
                  className={`budget-bar-fill ${barClass}`}
                  style={{ width: `${Math.min(100, percent)}%` }}
                />
              </div>
              {percent >= 80 && percent < 100 && (
                <div style={{ marginTop: 8, fontSize: 12, color: 'var(--warning)', display: 'flex', alignItems: 'center', gap: 6 }}>
                  <WarningIcon /> Approaching limit - {formatPrice(budget.limit - budget.spent)} remaining
                </div>
              )}
              {percent >= 100 && (
                <div style={{ marginTop: 8, fontSize: 12, color: 'var(--danger)', display: 'flex', alignItems: 'center', gap: 6 }}>
                  <AlertCircleIcon /> Budget exceeded by {formatPrice(budget.spent - budget.limit)}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

function PlusIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
      <path d="M8 3v10M3 8h10" />
    </svg>
  );
}

function WarningIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M7 1L1 13h12L7 1z" /><path d="M7 5v3" /><circle cx="7" cy="10.5" r="0.5" fill="currentColor" />
    </svg>
  );
}

function AlertCircleIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="7" cy="7" r="6" /><path d="M7 4v3" /><circle cx="7" cy="9.5" r="0.5" fill="currentColor" />
    </svg>
  );
}
