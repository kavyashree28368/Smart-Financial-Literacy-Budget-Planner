
import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ShoppingCart,
  Wand2,
  Plus,
  Trash2,
  CheckCircle2,
  Receipt,
  ShieldAlert,
  AlertCircle,
  RefreshCw,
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
  alternatives: Array<{
    suggestion: string;
    estimated_saving: number;
  }>;
  price_comparison: Array<{
    item: string;
    localKirana: number;
    dmart: number;
    onlineMart: number;
  }>;
}

type Period = 'daily' | 'weekly' | 'monthly';

export function GroceryPlannerPage() {
  const [data, setData] = useState<GroceryResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const [budget, setBudget] = useState('');
  const [period, setPeriod] = useState<Period>('weekly');
  const [familyMembers, setFamilyMembers] = useState('1');

  const [name, setName] = useState('');
  const [qty, setQty] = useState('1');
  const [unit, setUnit] = useState('pcs');
  const [unitPrice, setUnitPrice] = useState('');

  const load = useCallback(async () => {
    try {
      setError('');

      const res = await api.get<GroceryResponse>('/grocery');
      setData(res);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to load your grocery list.'
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleAddItem = async (e: React.FormEvent) => {
    e.preventDefault();

    const price = Number(unitPrice);
    const quantity = Number(qty);

    if (!name.trim()) {
      setError('Please enter a product name.');
      return;
    }

    if (!Number.isFinite(quantity) || quantity <= 0) {
      setError('Please enter a valid quantity.');
      return;
    }

    if (!Number.isFinite(price) || price < 0) {
      setError('Please enter a valid unit price.');
      return;
    }

    try {
      setSaving(true);
      setError('');

      await api.post('/grocery', {
        name: name.trim(),
        quantity,
        unit,
        unit_price: price,
        plan_period: period,
      });

      setName('');
      setQty('1');
      setUnitPrice('');

      await load();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to add grocery item.'
      );
    } finally {
      setSaving(false);
    }
  };

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();

    const availableBudget = Number(budget);

    if (!Number.isFinite(availableBudget) || availableBudget <= 0) {
      setError('Please enter your available grocery budget.');
      return;
    }

    if (
      !Number.isInteger(Number(familyMembers)) ||
      Number(familyMembers) < 1 ||
      Number(familyMembers) > 20
    ) {
      setError('Enter a family size between 1 and 20.');
      return;
    }

    try {
      setSaving(true);
      setError('');

      await api.post('/grocery/generate', {
        period,
        family_members: Number(familyMembers),
        available_budget: availableBudget,
        preference: 'balanced',
        items: [],
      });

      await load();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to prepare your list.'
      );
    } finally {
      setSaving(false);
    }
  };

  const togglePurchased = async (item: GroceryItem) => {
    try {
      setError('');

      await api.patch(`/grocery/${item.id}`, {
        purchased: !item.purchased,
      });

      await load();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to update item.'
      );
    }
  };

  const deleteItem = async (id: string) => {
    try {
      setError('');

      await api.delete(`/grocery/${id}`);
      await load();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to delete item.'
      );
    }
  };

  if (loading) {
    return <div className="h-48 card-fintech animate-pulse" />;
  }

  if (!data) {
    return (
      <div className="card-fintech p-6 space-y-3">
        <p className="text-sm text-rose-500">
          {error || 'Unable to load your grocery planner.'}
        </p>
        <button
          onClick={load}
          className="px-4 py-2 rounded-xl bg-[#2E9E7A] text-white text-sm font-semibold"
        >
          Try Again
        </button>
      </div>
    );
  }

  const subtotal = data.summary.subtotal || 0;
  const total = data.summary.grand_total || 0;
  const availableBudget = Number(budget) || 0;
  const remainingBudget = availableBudget - total;
  const budgetExceeded =
    availableBudget > 0 && remainingBudget < 0;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Smart Grocery Planner</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Create your own grocery list, track purchases and calculate
            your grocery expenses.
          </p>
        </div>

        <div className="flex gap-2">
          <Link
            to="/expiry"
            className="px-3.5 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-semibold flex items-center gap-1.5"
          >
            <ShieldAlert className="w-4 h-4 text-[#2E9E7A]" />
            Expiry Checker
          </Link>

          <Link
            to="/invoices"
            className="px-3.5 py-2 rounded-xl bg-[#2E9E7A] text-white text-xs font-semibold flex items-center gap-1.5"
          >
            <Receipt className="w-4 h-4" />
            Generate Bill
          </Link>
        </div>
      </div>

      {/* Error message */}
      {error && (
        <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900 text-sm text-rose-600 flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          {error}
        </div>
      )}

      {/* Grocery planning settings */}
      <form onSubmit={handleGenerate} className="card-fintech p-5 space-y-4">
        <div>
          <h2 className="font-bold text-sm flex items-center gap-2">
            <Wand2 className="w-4 h-4 text-[#2E9E7A]" />
            Grocery Planning Settings
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            Enter your budget and family details to organise your
            shopping plan.
          </p>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <select
            value={period}
            onChange={(e) => setPeriod(e.target.value as Period)}
            className="px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
          >
            <option value="daily">Daily Plan</option>
            <option value="weekly">Weekly Plan</option>
            <option value="monthly">Monthly Plan</option>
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
            min="1"
            value={budget}
            onChange={(e) => setBudget(e.target.value)}
            placeholder="Your Budget (₹)"
            className="px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
          />

          <button
            type="submit"
            disabled={saving}
            className="px-4 py-2.5 rounded-xl bg-[#2E9E7A] hover:bg-[#248264] disabled:opacity-50 text-white text-sm font-bold flex items-center justify-center gap-2"
          >
            <RefreshCw className={`w-4 h-4 ${saving ? 'animate-spin' : ''}`} />
            Prepare Plan
          </button>
        </div>
      </form>

      {/* Budget warning */}
      {budgetExceeded && (
        <div className="card-fintech p-4 bg-amber-50 dark:bg-amber-950/30 border-amber-200 dark:border-amber-800">
          <p className="text-sm font-semibold text-amber-800 dark:text-amber-300">
            Your grocery expenses exceed your entered budget by{' '}
            {formatINR(Math.abs(remainingBudget))}.
          </p>
        </div>
      )}

      <div className="grid lg:grid-cols-3 gap-5">
        {/* Grocery list */}
        <div className="lg:col-span-2 card-fintech p-5 space-y-4">
          <div>
            <h2 className="font-bold text-base">My Grocery List</h2>
            <p className="text-xs text-slate-500 mt-1">
              Add the products and prices from your shopping plan.
            </p>
          </div>

          {/* Add grocery form */}
          <form onSubmit={handleAddItem} className="space-y-3">
            <div className="grid sm:grid-cols-2 gap-2">
              <input
                type="text"
                placeholder="Product name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
                className="px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
              />

              <input
                type="number"
                min="0.01"
                step="any"
                placeholder="Quantity"
                value={qty}
                onChange={(e) => setQty(e.target.value)}
                required
                className="px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
              />

              <select
                value={unit}
                onChange={(e) => setUnit(e.target.value)}
                className="px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
              >
                <option value="pcs">Pieces</option>
                <option value="kg">Kilograms</option>
                <option value="g">Grams</option>
                <option value="L">Litres</option>
                <option value="ml">Millilitres</option>
                <option value="pack">Packets</option>
                <option value="dozen">Dozens</option>
              </select>

              <input
                type="number"
                min="0"
                step="0.01"
                placeholder="Price per unit (₹)"
                value={unitPrice}
                onChange={(e) => setUnitPrice(e.target.value)}
                required
                className="px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
              />
            </div>

            <button
              type="submit"
              disabled={saving}
              className="px-4 py-2.5 rounded-xl bg-[#2E9E7A] hover:bg-[#248264] disabled:opacity-50 text-white text-sm font-bold flex items-center justify-center gap-2"
            >
              <Plus className="w-4 h-4" />
              Add Grocery Item
            </button>
          </form>

          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {data.items.map((item) => (
              <div
                key={item.id}
                className="py-3 flex items-center justify-between gap-3"
              >
                <button
                  type="button"
                  onClick={() => togglePurchased(item)}
                  className="flex items-center gap-3 text-left min-w-0"
                >
                  <CheckCircle2
                    className={`w-5 h-5 shrink-0 ${
                      item.purchased
                        ? 'text-[#2E9E7A]'
                        : 'text-slate-300 dark:text-slate-600'
                    }`}
                  />

                  <div className="min-w-0">
                    <div
                      className={`text-sm font-semibold ${
                        item.purchased
                          ? 'line-through text-slate-400'
                          : ''
                      }`}
                    >
                      {item.name}
                    </div>

                    <div className="text-xs text-slate-500">
                      {item.quantity} {item.unit} ×{' '}
                      {formatINR(item.unit_price)}
                    </div>
                  </div>
                </button>

                <div className="flex items-center gap-3 shrink-0">
                  <span className="font-bold text-sm">
                    {formatINR(item.quantity * item.unit_price)}
                  </span>

                  <button
                    type="button"
                    onClick={() => deleteItem(item.id)}
                    aria-label={`Delete ${item.name}`}
                    className="p-1.5 rounded-lg hover:bg-rose-50 dark:hover:bg-rose-950/30 text-rose-500"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}

            {data.items.length === 0 && (
              <div className="py-10 text-center">
                <ShoppingCart className="w-10 h-10 mx-auto text-slate-300 mb-3" />
                <p className="font-semibold text-sm">
                  Your grocery list is empty
                </p>
                <p className="text-xs text-slate-500 mt-1">
                  Add your first grocery product using the form above.
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Bill summary */}
        <div className="card-fintech p-5 space-y-4 h-fit">
          <h3 className="font-bold text-base flex items-center gap-2">
            <ShoppingCart className="w-4 h-4 text-[#2E9E7A]" />
            My Bill Summary
          </h3>

          <div className="space-y-3 text-sm">
            <div className="flex justify-between">
              <span className="text-slate-500">Total Items</span>
              <span>{data.items.length}</span>
            </div>

            <div className="flex justify-between">
              <span className="text-slate-500">Subtotal</span>
              <span>{formatINR(subtotal)}</span>
            </div>

            <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex justify-between font-bold text-base">
              <span>Final Total</span>
              <span className="text-[#2E9E7A]">
                {formatINR(total)}
              </span>
            </div>

            <div className="flex justify-between text-xs font-semibold">
              <span>Entered Budget</span>
              <span>{availableBudget > 0 ? formatINR(availableBudget) : 'Not set'}</span>
            </div>

            <div className="flex justify-between text-xs font-semibold">
              <span>Remaining Budget</span>
              <span
                className={
                  budgetExceeded
                    ? 'text-rose-600'
                    : 'text-emerald-600'
                }
              >
                {availableBudget > 0
                  ? formatINR(remainingBudget)
                  : 'Not set'}
              </span>
            </div>
          </div>

          
        </div>
      </div>
    </div>
  );
}
