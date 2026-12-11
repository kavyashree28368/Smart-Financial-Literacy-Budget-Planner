import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ShoppingCart,
  Wand2,
  Plus,
  Trash2,
  CheckCircle2,
  AlertTriangle,
  Receipt,
  ShieldAlert,
  Store,
} from 'lucide-react';
import { api } from '../services/api';
import { formatINR } from '../utils/format';
import type { GroceryItem } from '../types';

interface GroceryResponse {
  items: GroceryItem[];
  summary: {
    budget: number;
    subtotal: number;
    tax: number;
    delivery_charge: number;
    discount: number;
    grand_total: number;
    remaining_budget: number;
    budget_exceeded: boolean;
  };
  alternatives: Array<{ suggestion: string; estimated_saving: number }>;
  price_comparison: Array<{
    item: string;
    localKirana: number;
    dmart: number;
    onlineMart: number;
  }>;
}

export function GroceryPlannerPage() {
  const [data, setData] = useState<GroceryResponse | null>(null);
  const [budget, setBudget] = useState('1500');
  const [period, setPeriod] = useState<'daily' | 'weekly' | 'monthly'>('weekly');
  const [familyMembers, setFamilyMembers] = useState('1');
  const [preference, setPreference] = useState<'balanced' | 'vegetarian' | 'student_budget' | 'high_protein'>('student_budget');

  // Add item form
  const [name, setName] = useState('');
  const [qty, setQty] = useState('1');
  const [unit, setUnit] = useState('kg');
  const [unitPrice, setUnitPrice] = useState('');

  const load = async (b = budget) => {
    const res = await api.get<GroceryResponse>(`/grocery?budget=${Number(b) || 1500}`);
    setData(res);
  };

  useEffect(() => {
    load();
  }, []);

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    await api.post('/grocery/generate', {
      period,
      family_members: Number(familyMembers) || 1,
      available_budget: Number(budget) || 1500,
      preference,
    });
    await load();
  };

  const handleAddItem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || Number(unitPrice) < 0) return;
    await api.post('/grocery', {
      name: name.trim(),
      quantity: Number(qty) || 1,
      unit,
      unit_price: Number(unitPrice) || 0,
      plan_period: period,
    });
    setName('');
    setQty('1');
    setUnitPrice('');
    await load();
  };

  const togglePurchased = async (item: GroceryItem) => {
    await api.patch(`/grocery/${item.id}`, { purchased: !item.purchased });
    await load();
  };

  const deleteItem = async (id: string) => {
    await api.delete(`/grocery/${id}`);
    await load();
  };

  if (!data) return <div className="h-48 card-fintech animate-pulse" />;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Smart Grocery Planner</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Generate lists by family size & budget. All sample prices are labelled as{' '}
            <strong>Demo Prices (₹)</strong>.
          </p>
        </div>
        <div className="flex gap-2">
          <Link
            to="/expiry"
            className="px-3.5 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-semibold flex items-center gap-1.5"
          >
            <ShieldAlert className="w-4 h-4 text-[#2E9E7A]" /> Expiry Checker
          </Link>
          <Link
            to="/invoices"
            className="px-3.5 py-2 rounded-xl bg-[#2E9E7A] text-white text-xs font-semibold flex items-center gap-1.5"
          >
            <Receipt className="w-4 h-4" /> Generate Bill
          </Link>
        </div>
      </div>

      {/* Generator */}
      <form onSubmit={handleGenerate} className="card-fintech p-5 space-y-3">
        <h2 className="font-bold text-sm flex items-center gap-2">
          <Wand2 className="w-4 h-4 text-[#2E9E7A]" />
          Auto-Generate Smart Grocery List
        </h2>
        <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-3">
          <select
            value={period}
            onChange={(e) => setPeriod(e.target.value as 'daily' | 'weekly' | 'monthly')}
            className="px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
          >
            <option value="daily">Daily List</option>
            <option value="weekly">Weekly List</option>
            <option value="monthly">Monthly List</option>
          </select>
          <input
            type="number"
            min="1"
            max="20"
            value={familyMembers}
            onChange={(e) => setFamilyMembers(e.target.value)}
            placeholder="Family Members"
            className="px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
          />
          <input
            type="number"
            min="100"
            value={budget}
            onChange={(e) => {
              setBudget(e.target.value);
              load(e.target.value);
            }}
            placeholder="Available Budget (₹)"
            className="px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
          />
          <select
            value={preference}
            onChange={(e) => setPreference(e.target.value as typeof preference)}
            className="px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
          >
            <option value="student_budget">Student Budget</option>
            <option value="balanced">Balanced</option>
            <option value="vegetarian">Vegetarian</option>
            <option value="high_protein">High Protein</option>
          </select>
          <button
            type="submit"
            className="px-4 py-2.5 rounded-xl bg-[#2E9E7A] hover:bg-[#248264] text-white text-sm font-bold cursor-pointer"
          >
            Generate List
          </button>
        </div>
      </form>

      {/* Budget Exceeded Alternatives */}
      {data.summary.budget_exceeded && (
        <div className="card-fintech p-4 bg-amber-50 dark:bg-amber-950/30 border-amber-200 dark:border-amber-800 space-y-2">
          <div className="font-bold text-sm text-amber-800 dark:text-amber-300 flex items-center gap-2">
            <AlertTriangle className="w-4 h-4" />
            Grocery Budget Exceeded by {formatINR(Math.abs(data.summary.remaining_budget))} —
            Affordable Alternatives:
          </div>
          <ul className="list-disc pl-5 text-xs space-y-1 text-amber-900 dark:text-amber-200">
            {data.alternatives.map((alt, i) => (
              <li key={i}>
                {alt.suggestion} (Save ~{formatINR(alt.estimated_saving)})
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="grid lg:grid-cols-3 gap-5">
        {/* Grocery List & Add Form */}
        <div className="lg:col-span-2 card-fintech p-5 space-y-4">
          <form onSubmit={handleAddItem} className="grid sm:grid-cols-5 gap-2">
            <input
              type="text"
              placeholder="Item name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              className="sm:col-span-2 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs"
            />
            <input
              type="number"
              min="0.5"
              step="0.5"
              placeholder="Qty"
              value={qty}
              onChange={(e) => setQty(e.target.value)}
              className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs"
            />
            <input
              type="number"
              min="1"
              placeholder="Unit Price (₹)"
              value={unitPrice}
              onChange={(e) => setUnitPrice(e.target.value)}
              required
              className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs"
            />
            <button
              type="submit"
              className="px-3 py-2 rounded-xl bg-[#2E9E7A] text-white text-xs font-bold flex items-center justify-center gap-1 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" /> Add
            </button>
          </form>

          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {data.items.map((item) => (
              <div key={item.id} className="py-3 flex items-center justify-between gap-3">
                <button
                  onClick={() => togglePurchased(item)}
                  className="flex items-center gap-3 text-left cursor-pointer"
                >
                  <CheckCircle2
                    className={`w-5 h-5 shrink-0 ${
                      item.purchased ? 'text-[#2E9E7A]' : 'text-slate-300 dark:text-slate-600'
                    }`}
                  />
                  <div>
                    <div
                      className={`text-sm font-semibold ${
                        item.purchased ? 'line-through text-slate-400' : ''
                      }`}
                    >
                      {item.name}
                    </div>
                    <div className="text-xs text-slate-500">
                      {item.quantity} {item.unit} × {formatINR(item.unit_price)}{' '}
                      <span className="px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-[10px]">
                        Demo Price
                      </span>
                    </div>
                  </div>
                </button>
                <div className="flex items-center gap-3">
                  <span className="font-bold text-sm">
                    {formatINR(item.quantity * item.unit_price)}
                  </span>
                  <button
                    onClick={() => deleteItem(item.id)}
                    className="p-1.5 rounded-lg hover:bg-rose-50 text-rose-500 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Summary Card */}
        <div className="card-fintech p-5 space-y-3 h-fit">
          <h3 className="font-bold text-base flex items-center gap-2">
            <ShoppingCart className="w-4 h-4 text-[#2E9E7A]" />
            Bill Summary (Demo ₹)
          </h3>
          <div className="space-y-2 text-sm">
            <div className="flex justify-between">
              <span className="text-slate-500">Subtotal</span>
              <span>{formatINR(data.summary.subtotal)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Taxes (5% GST)</span>
              <span>{formatINR(data.summary.tax)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Delivery Charge</span>
              <span>{formatINR(data.summary.delivery_charge)}</span>
            </div>
            <div className="flex justify-between text-emerald-600">
              <span>Discount</span>
              <span>-{formatINR(data.summary.discount)}</span>
            </div>
            <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex justify-between font-bold text-base">
              <span>Final Total</span>
              <span className="text-[#2E9E7A]">{formatINR(data.summary.grand_total)}</span>
            </div>
            <div className="flex justify-between text-xs font-semibold">
              <span>Remaining Budget</span>
              <span className={data.summary.budget_exceeded ? 'text-rose-600' : 'text-emerald-600'}>
                {formatINR(data.summary.remaining_budget)}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Grocery Price Comparison Across Shops */}
      <div className="card-fintech p-5 space-y-3">
        <h3 className="font-bold text-base flex items-center gap-2">
          <Store className="w-4 h-4 text-[#2E9E7A]" />
          Grocery Price Comparison Across Shops (Demo Prices in ₹)
        </h3>
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="text-xs text-slate-500 border-b border-slate-100 dark:border-slate-800">
              <tr>
                <th className="py-2">Product</th>
                <th className="py-2">Local Kirana</th>
                <th className="py-2">DMart / Wholesale</th>
                <th className="py-2">Online Mart</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {data.price_comparison.map((row) => {
                const min = Math.min(row.localKirana, row.dmart, row.onlineMart);
                return (
                  <tr key={row.item}>
                    <td className="py-2.5 font-medium">{row.item}</td>
                    <td className={row.localKirana === min ? 'font-bold text-[#2E9E7A]' : ''}>
                      {formatINR(row.localKirana)}
                    </td>
                    <td className={row.dmart === min ? 'font-bold text-[#2E9E7A]' : ''}>
                      {formatINR(row.dmart)}
                    </td>
                    <td className={row.onlineMart === min ? 'font-bold text-[#2E9E7A]' : ''}>
                      {formatINR(row.onlineMart)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
