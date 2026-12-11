import React, { useEffect, useMemo, useState } from 'react';
import {
  Plus,
  Building2,
  Camera,
  Search,
  Trash2,
  Edit3,
  AlertTriangle,
  CheckCircle2,
  Info,
} from 'lucide-react';
import { api } from '../services/api';
import { formatDate, formatINR } from '../utils/format';
import { useAuth } from '../context/AuthContext';
import type { Expense } from '../types';

const CATEGORIES = [
  'Auto',
  'Food',
  'Groceries',
  'Dining',
  'Transportation',
  'Education',
  'Shopping',
  'Online Shopping',
  'Entertainment',
  'Rent',
  'Utilities',
  'Internet/Mobile',
  'Healthcare',
  'Other',
];

export function ExpensesPage() {
  const { user } = useAuth();
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [tab, setTab] = useState<'manual' | 'bank' | 'ocr'>('manual');
  const [search, setSearch] = useState('');
  const [filterCategory, setFilterCategory] = useState('All');
  const [periodFilter, setPeriodFilter] = useState<'all' | 'daily' | 'weekly' | 'monthly'>('monthly');

  // Form state
  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [amount, setAmount] = useState('');
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [category, setCategory] = useState('Auto');
  const [paymentMethod, setPaymentMethod] = useState('UPI');
  const [description, setDescription] = useState('');
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  // Simulated bank sync & OCR
  const [bankPreview, setBankPreview] = useState<Array<Omit<Expense, 'id' | 'user_id'> & { temp_id: string }>>([]);
  const [bankNotice, setBankNotice] = useState('');
  const [ocrText, setOcrText] = useState('');
  const [ocrDraft, setOcrDraft] = useState<Omit<Expense, 'id' | 'user_id'> | null>(null);
  const [ocrNotice, setOcrNotice] = useState('');

  const loadExpenses = async () => {
    const data = await api.get<{ expenses: Expense[] }>('/expenses');
    setExpenses(data.expenses);
  };

  useEffect(() => {
    loadExpenses();
  }, []);

  const handleSaveManual = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');
    const amt = Number(amount);
    if (!name.trim() || !amt || amt <= 0) {
      setError('Please enter an expense name and a positive amount in ₹.');
      return;
    }

    try {
      if (editingId) {
        await api.patch(`/expenses/${editingId}`, {
          name: name.trim(),
          amount: amt,
          date,
          category,
          payment_method: paymentMethod,
          description,
        });
        setSuccessMsg('Expense updated.');
      } else {
        await api.post('/expenses', {
          name: name.trim(),
          amount: amt,
          date,
          category,
          payment_method: paymentMethod,
          description,
          source: 'manual',
        });
        setSuccessMsg('Expense added and categorized.');
      }
      setEditingId(null);
      setName('');
      setAmount('');
      setDescription('');
      setCategory('Auto');
      await loadExpenses();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save expense');
    }
  };

  const handleLoadBankSync = async () => {
    const data = await api.post<{
      notice: string;
      transactions: Array<Omit<Expense, 'id' | 'user_id'> & { temp_id: string }>;
    }>('/expenses/bank-sync-preview');
    setBankPreview(data.transactions);
    setBankNotice(data.notice);
  };

  const handleImportBankTx = async (tx: Omit<Expense, 'id' | 'user_id'> & { temp_id: string }) => {
    await api.post('/expenses', {
      name: tx.name,
      amount: tx.amount,
      date: tx.date,
      category: tx.category,
      payment_method: tx.payment_method,
      description: tx.description,
      source: 'bank_sync',
    });
    setBankPreview((prev) => prev.filter((p) => p.temp_id !== tx.temp_id));
    setSuccessMsg(`Imported "${tx.name}" (${formatINR(tx.amount)}).`);
    await loadExpenses();
  };

  const handleReceiptUpload = async (file?: File) => {
    const data = await api.post<{
      notice: string;
      extracted: Omit<Expense, 'id' | 'user_id'>;
    }>('/expenses/ocr-receipt-parse', {
      filename: file?.name || 'receipt.jpg',
      rawText: ocrText,
    });
    setOcrDraft(data.extracted);
    setOcrNotice(data.notice);
  };

  const handleConfirmOcrSave = async () => {
    if (!ocrDraft) return;
    await api.post('/expenses', ocrDraft);
    setOcrDraft(null);
    setOcrText('');
    setSuccessMsg('Confirmed OCR expense saved!');
    await loadExpenses();
  };

  const handleDelete = async (id: string) => {
    await api.delete(`/expenses/${id}`);
    await loadExpenses();
  };

  const filtered = useMemo(() => {
    const now = new Date();
    return expenses.filter((e) => {
      const matchesSearch =
        e.name.toLowerCase().includes(search.toLowerCase()) ||
        e.category.toLowerCase().includes(search.toLowerCase()) ||
        e.description.toLowerCase().includes(search.toLowerCase());
      const matchesCat = filterCategory === 'All' || e.category === filterCategory;
      const d = new Date(`${e.date}T00:00:00`);
      const diffDays = (now.getTime() - d.getTime()) / (1000 * 60 * 60 * 24);
      const matchesPeriod =
        periodFilter === 'all' ||
        (periodFilter === 'daily' && diffDays <= 1) ||
        (periodFilter === 'weekly' && diffDays <= 7) ||
        (periodFilter === 'monthly' && diffDays <= 31);
      return matchesSearch && matchesCat && matchesPeriod;
    });
  }, [expenses, search, filterCategory, periodFilter]);

  const totalFiltered = filtered.reduce((s, e) => s + e.amount, 0);
  const totalAll = expenses.reduce((s, e) => s + e.amount, 0);
  const overspending = user ? totalAll > user.spending_limit : false;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Expense Tracking</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Manual entry, simulated bank/card sync, and receipt OCR with confirmation.
          </p>
        </div>
        <div className="card-fintech px-4 py-2.5 text-right">
          <div className="text-xs text-slate-500">Filtered Total ({periodFilter})</div>
          <div className="text-lg font-bold text-[#2E9E7A]">{formatINR(totalFiltered)}</div>
        </div>
      </div>

      {overspending && user && (
        <div className="p-4 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 flex items-center gap-3 text-rose-700 dark:text-rose-300 text-sm">
          <AlertTriangle className="w-5 h-5 shrink-0" />
          <span>
            <strong>Overspending Alert:</strong> Total expenses ({formatINR(totalAll)}) exceed your
            spending limit ({formatINR(user.spending_limit)}).
          </span>
        </div>
      )}

      {successMsg && (
        <div className="p-3 rounded-xl bg-[#E3F5EC] dark:bg-emerald-950/50 text-[#1D7A5C] dark:text-emerald-300 text-xs font-semibold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4" />
          {successMsg}
        </div>
      )}

      {/* Three Input Methods */}
      <div className="card-fintech p-5 space-y-4">
        <div className="flex flex-wrap gap-2 border-b border-slate-100 dark:border-slate-800 pb-3">
          <button
            onClick={() => setTab('manual')}
            className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer ${
              tab === 'manual' ? 'bg-[#2E9E7A] text-white' : 'bg-slate-100 dark:bg-slate-800'
            }`}
          >
            <Plus className="w-4 h-4" /> Manual Entry
          </button>
          <button
            onClick={() => setTab('bank')}
            className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer ${
              tab === 'bank' ? 'bg-[#2E9E7A] text-white' : 'bg-slate-100 dark:bg-slate-800'
            }`}
          >
            <Building2 className="w-4 h-4" /> Bank / Card Sync (Simulated)
          </button>
          <button
            onClick={() => setTab('ocr')}
            className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer ${
              tab === 'ocr' ? 'bg-[#2E9E7A] text-white' : 'bg-slate-100 dark:bg-slate-800'
            }`}
          >
            <Camera className="w-4 h-4" /> Receipt Scanner (OCR)
          </button>
        </div>

        {tab === 'manual' && (
          <form onSubmit={handleSaveManual} className="space-y-3">
            {error && <div className="text-xs text-rose-600 font-medium">{error}</div>}
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
              <input
                type="text"
                placeholder="Expense name (e.g. Metro Pass)"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
                className="px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
              />
              <input
                type="number"
                min="1"
                step="0.01"
                placeholder="Amount (₹)"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                required
                className="px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
              />
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                required
                className="px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
              />
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c === 'Auto' ? 'Auto-Categorize' : c}
                  </option>
                ))}
              </select>
              <select
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value)}
                className="px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
              >
                <option value="UPI">UPI</option>
                <option value="Debit Card">Debit Card</option>
                <option value="Credit Card">Credit Card</option>
                <option value="Cash">Cash</option>
                <option value="Net Banking">Net Banking</option>
              </select>
              <input
                type="text"
                placeholder="Description (optional)"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
              />
            </div>
            <button
              type="submit"
              className="px-5 py-2.5 rounded-xl bg-[#2E9E7A] hover:bg-[#248264] text-white text-sm font-bold cursor-pointer"
            >
              {editingId ? 'Update Expense' : 'Save Expense'}
            </button>
          </form>
        )}

        {tab === 'bank' && (
          <div className="space-y-3">
            <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 text-xs flex items-center gap-2 text-amber-800 dark:text-amber-300">
              <Info className="w-4 h-4 shrink-0" />
              <span>
                <strong>Simulated Bank/Card Integration:</strong> No live bank credentials are used.
                Preview sample UPI/Card feed items and choose which to import.
              </span>
            </div>
            <button
              onClick={handleLoadBankSync}
              className="px-4 py-2 rounded-xl bg-[#2E9E7A] text-white text-xs font-bold cursor-pointer"
            >
              Fetch Simulated Bank Feed
            </button>
            {bankNotice && <p className="text-xs text-slate-500">{bankNotice}</p>}
            <div className="space-y-2">
              {bankPreview.map((tx) => (
                <div
                  key={tx.temp_id}
                  className="p-3 rounded-xl bg-[#F2F5F8] dark:bg-slate-800 flex items-center justify-between gap-3"
                >
                  <div>
                    <div className="font-semibold text-sm">{tx.name}</div>
                    <div className="text-xs text-slate-500">
                      {tx.category} • {tx.payment_method} • {formatDate(tx.date)}
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="font-bold text-sm">{formatINR(tx.amount)}</span>
                    <button
                      onClick={() => handleImportBankTx(tx)}
                      className="px-3 py-1.5 rounded-lg bg-[#2E9E7A] text-white text-xs font-bold cursor-pointer"
                    >
                      Import
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {tab === 'ocr' && (
          <div className="space-y-3">
            <div className="p-3 rounded-xl bg-sky-50 dark:bg-sky-950/30 border border-sky-200 dark:border-sky-800 text-xs flex items-center gap-2 text-sky-800 dark:text-sky-300">
              <Info className="w-4 h-4 shrink-0" />
              <span>
                Upload a receipt image or paste receipt text for simulated OCR extraction. You must
                confirm the extracted fields before saving.
              </span>
            </div>
            <div className="grid sm:grid-cols-2 gap-3">
              <input
                type="file"
                accept="image/*"
                onChange={(e) => handleReceiptUpload(e.target.files?.[0])}
                className="text-xs file:mr-3 file:py-2 file:px-4 file:rounded-xl file:border-0 file:bg-[#E3F5EC] file:text-[#1D7A5C] file:font-semibold"
              />
              <input
                type="text"
                placeholder="Optional: paste receipt line e.g. Cafe Bill ₹180"
                value={ocrText}
                onChange={(e) => setOcrText(e.target.value)}
                className="px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs"
              />
            </div>
            <button
              onClick={() => handleReceiptUpload()}
              className="px-4 py-2 rounded-xl bg-[#2E9E7A] text-white text-xs font-bold cursor-pointer"
            >
              Extract Receipt Fields
            </button>

            {ocrDraft && (
              <div className="p-4 rounded-xl bg-[#F2F5F8] dark:bg-slate-800 space-y-3">
                <div className="text-xs font-bold text-[#2E9E7A]">{ocrNotice}</div>
                <div className="grid sm:grid-cols-3 gap-2">
                  <input
                    value={ocrDraft.name}
                    onChange={(e) => setOcrDraft({ ...ocrDraft, name: e.target.value })}
                    className="px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs"
                  />
                  <input
                    type="number"
                    value={ocrDraft.amount}
                    onChange={(e) => setOcrDraft({ ...ocrDraft, amount: Number(e.target.value) })}
                    className="px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs"
                  />
                  <select
                    value={ocrDraft.category}
                    onChange={(e) => setOcrDraft({ ...ocrDraft, category: e.target.value })}
                    className="px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs"
                  >
                    {CATEGORIES.filter((c) => c !== 'Auto').map((c) => (
                      <option key={c}>{c}</option>
                    ))}
                  </select>
                </div>
                <button
                  onClick={handleConfirmOcrSave}
                  className="px-4 py-2 rounded-xl bg-[#2E9E7A] text-white text-xs font-bold cursor-pointer"
                >
                  Confirm & Save Expense
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Expense History + Search & Filters */}
      <div className="card-fintech p-5 space-y-4">
        <div className="flex flex-col sm:flex-row gap-3 justify-between">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
            <input
              type="text"
              placeholder="Search expenses..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
            />
          </div>
          <div className="flex gap-2">
            <select
              value={filterCategory}
              onChange={(e) => setFilterCategory(e.target.value)}
              className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-semibold"
            >
              <option value="All">All Categories</option>
              {CATEGORIES.filter((c) => c !== 'Auto').map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
            <select
              value={periodFilter}
              onChange={(e) => setPeriodFilter(e.target.value as 'all' | 'daily' | 'weekly' | 'monthly')}
              className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-semibold"
            >
              <option value="daily">Daily</option>
              <option value="weekly">Weekly</option>
              <option value="monthly">Monthly</option>
              <option value="all">All Time</option>
            </select>
          </div>
        </div>

        <div className="divide-y divide-slate-100 dark:divide-slate-800">
          {filtered.length === 0 ? (
            <div className="py-8 text-center text-sm text-slate-500">No matching expenses found.</div>
          ) : (
            filtered.map((e) => (
              <div key={e.id} className="py-3 flex items-center justify-between gap-3">
                <div>
                  <div className="font-semibold text-sm flex items-center gap-2">
                    {e.name}
                    <span className="px-2 py-0.5 rounded-full bg-[#E3F5EC] dark:bg-emerald-950 text-[#1D7A5C] dark:text-emerald-300 text-[10px] font-bold">
                      {e.category}
                    </span>
                    {e.source !== 'manual' && (
                      <span className="px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-[10px] text-slate-500">
                        {e.source === 'bank_sync' ? 'Simulated Bank' : 'OCR'}
                      </span>
                    )}
                  </div>
                  <div className="text-xs text-slate-500 mt-0.5">
                    {formatDate(e.date)} • {e.payment_method}
                    {e.description ? ` • ${e.description}` : ''}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <span className="font-bold text-sm">{formatINR(e.amount)}</span>
                  <button
                    onClick={() => {
                      setTab('manual');
                      setEditingId(e.id);
                      setName(e.name);
                      setAmount(String(e.amount));
                      setDate(e.date);
                      setCategory(e.category);
                      setPaymentMethod(e.payment_method);
                      setDescription(e.description);
                    }}
                    className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 cursor-pointer"
                    title="Edit"
                  >
                    <Edit3 className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => handleDelete(e.id)}
                    className="p-1.5 rounded-lg hover:bg-rose-50 dark:hover:bg-rose-950/40 text-rose-500 cursor-pointer"
                    title="Delete"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
