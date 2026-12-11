import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ShieldAlert,
  Camera,
  Trash2,
  AlertOctagon,
  Clock,
  CheckCircle2,
  HelpCircle,
  ShoppingCart,
} from 'lucide-react';
import { api } from '../services/api';
import { formatDate } from '../utils/format';
import type { ExpiryProduct, ExpiryStatus } from '../types';

interface ExpiryResponse {
  products: ExpiryProduct[];
  summary: {
    total: number;
    expired: number;
    expiring_soon: number;
    safe: number;
    unknown: number;
  };
}

export function ExpiryCheckerPage() {
  const [data, setData] = useState<ExpiryResponse | null>(null);
  const [filter, setFilter] = useState<'ALL' | ExpiryStatus>('ALL');
  const [name, setName] = useState('');
  const [category, setCategory] = useState('Dairy');
  const [mfgDate, setMfgDate] = useState('');
  const [expDate, setExpDate] = useState('');
  const [batchNumber, setBatchNumber] = useState('');
  const [ocrConfirmed, setOcrConfirmed] = useState(true);
  const [notes, setNotes] = useState('');
  const [ocrText, setOcrText] = useState('');
  const [ocrNotice, setOcrNotice] = useState('');

  const load = async () => {
    const res = await api.get<ExpiryResponse>('/expiry');
    setData(res);
  };

  useEffect(() => {
    load();
  }, []);

  const handleOcrScan = async (file?: File) => {
    const res = await api.post<{
      notice: string;
      extracted: {
        name: string;
        manufacturing_date: string;
        expiry_date: string;
        batch_number: string;
        ocr_confirmed: boolean;
      };
    }>('/expiry/ocr-scan', {
      filename: file?.name || 'product-label.jpg',
      labelText: ocrText,
    });
    setName(res.extracted.name);
    setMfgDate(res.extracted.manufacturing_date);
    setExpDate(res.extracted.expiry_date);
    setBatchNumber(res.extracted.batch_number);
    setOcrConfirmed(false); // Force user confirmation before marking safe
    setOcrNotice(res.notice);
  };

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    await api.post('/expiry', {
      name: name.trim(),
      category,
      manufacturing_date: mfgDate || null,
      expiry_date: expDate || null,
      batch_number: batchNumber,
      ocr_confirmed: expDate ? ocrConfirmed : false,
      notes,
    });
    setName('');
    setMfgDate('');
    setExpDate('');
    setBatchNumber('');
    setNotes('');
    setOcrNotice('');
    setOcrConfirmed(true);
    await load();
  };

  const handleConfirmExpiry = async (id: string) => {
    await api.patch(`/expiry/${id}`, { ocr_confirmed: true });
    await load();
  };

  const handleDelete = async (id: string) => {
    await api.delete(`/expiry/${id}`);
    await load();
  };

  if (!data) return <div className="h-48 card-fintech animate-pulse" />;

  const filtered = data.products.filter((p) => filter === 'ALL' || p.status === filter);

  const statusStyles: Record<ExpiryStatus, { badge: string; icon: typeof AlertOctagon }> = {
    EXPIRED: {
      badge: 'bg-rose-100 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300 border-rose-300',
      icon: AlertOctagon,
    },
    'EXPIRING SOON': {
      badge: 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300 border-amber-300',
      icon: Clock,
    },
    SAFE: {
      badge: 'bg-[#E3F5EC] text-[#1D7A5C] dark:bg-emerald-950/60 dark:text-emerald-300 border-emerald-300',
      icon: CheckCircle2,
    },
    UNKNOWN: {
      badge: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300 border-slate-300',
      icon: HelpCircle,
    },
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <ShieldAlert className="w-6 h-6 text-[#2E9E7A]" />
            Smart Product Expiry Checker
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Scan labels or enter dates manually. Products with missing or unconfirmed dates are
            never marked safe.
          </p>
        </div>
        <Link
          to="/grocery"
          className="px-4 py-2 rounded-xl bg-[#2E9E7A] text-white text-xs font-bold flex items-center gap-1.5 w-fit"
        >
          <ShoppingCart className="w-4 h-4" /> Go to Grocery Planner →
        </Link>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <button
          onClick={() => setFilter('EXPIRED')}
          className="card-fintech p-4 text-left border-l-4 border-l-rose-500 cursor-pointer"
        >
          <div className="text-xs text-slate-500">EXPIRED</div>
          <div className="text-2xl font-bold text-rose-600">{data.summary.expired}</div>
        </button>
        <button
          onClick={() => setFilter('EXPIRING SOON')}
          className="card-fintech p-4 text-left border-l-4 border-l-amber-500 cursor-pointer"
        >
          <div className="text-xs text-slate-500">EXPIRING SOON</div>
          <div className="text-2xl font-bold text-amber-600">{data.summary.expiring_soon}</div>
        </button>
        <button
          onClick={() => setFilter('SAFE')}
          className="card-fintech p-4 text-left border-l-4 border-l-[#2E9E7A] cursor-pointer"
        >
          <div className="text-xs text-slate-500">SAFE</div>
          <div className="text-2xl font-bold text-[#2E9E7A]">{data.summary.safe}</div>
        </button>
        <button
          onClick={() => setFilter('UNKNOWN')}
          className="card-fintech p-4 text-left border-l-4 border-l-slate-400 cursor-pointer"
        >
          <div className="text-xs text-slate-500">UNKNOWN</div>
          <div className="text-2xl font-bold text-slate-600 dark:text-slate-300">
            {data.summary.unknown}
          </div>
        </button>
      </div>

      {/* Add / Scan Form */}
      <form onSubmit={handleAdd} className="card-fintech p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 dark:border-slate-800 pb-3">
          <div className="font-bold text-sm flex items-center gap-2">
            <Camera className="w-4 h-4 text-[#2E9E7A]" />
            Add Product or Scan Label (Simulated OCR)
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <input
              type="file"
              accept="image/*"
              capture="environment"
              onChange={(e) => handleOcrScan(e.target.files?.[0])}
              className="text-xs file:mr-2 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:bg-[#E3F5EC] file:text-[#1D7A5C] file:font-semibold"
            />
            <input
              type="text"
              placeholder="Or paste label text (e.g. 2026-12-10 Batch A12)"
              value={ocrText}
              onChange={(e) => setOcrText(e.target.value)}
              className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs"
            />
            <button
              type="button"
              onClick={() => handleOcrScan()}
              className="px-3 py-1.5 rounded-lg bg-slate-800 dark:bg-slate-700 text-white text-xs font-semibold cursor-pointer"
            >
              Run OCR
            </button>
          </div>
        </div>

        {ocrNotice && (
          <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300 text-xs font-medium">
            {ocrNotice}
          </div>
        )}

        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
          <input
            type="text"
            placeholder="Product name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
            className="px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
          />
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
          >
            <option>Dairy</option>
            <option>Bakery</option>
            <option>Staples</option>
            <option>Beverages</option>
            <option>Condiments</option>
            <option>Medicine</option>
          </select>
          <input
            type="text"
            placeholder="Batch number (optional)"
            value={batchNumber}
            onChange={(e) => setBatchNumber(e.target.value)}
            className="px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
          />
          <div>
            <label className="block text-[11px] text-slate-500 mb-1">Manufacturing Date</label>
            <input
              type="date"
              value={mfgDate}
              onChange={(e) => setMfgDate(e.target.value)}
              className="w-full px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
            />
          </div>
          <div>
            <label className="block text-[11px] text-slate-500 mb-1">Expiry / Best-Before Date</label>
            <input
              type="date"
              value={expDate}
              onChange={(e) => setExpDate(e.target.value)}
              className="w-full px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
            />
          </div>
          <div>
            <label className="block text-[11px] text-slate-500 mb-1">Notes</label>
            <input
              type="text"
              placeholder="Storage notes"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <label className="flex items-center gap-2 text-xs font-semibold cursor-pointer">
            <input
              type="checkbox"
              checked={ocrConfirmed}
              onChange={(e) => setOcrConfirmed(e.target.checked)}
              className="w-4 h-4 accent-[#2E9E7A]"
            />
            I confirm the expiry date above matches the physical product label
          </label>
          <button
            type="submit"
            className="px-5 py-2.5 rounded-xl bg-[#2E9E7A] hover:bg-[#248264] text-white text-sm font-bold cursor-pointer"
          >
            Save Product
          </button>
        </div>
      </form>

      {/* Filter Tabs + Inventory */}
      <div className="flex flex-wrap gap-2">
        {(['ALL', 'EXPIRED', 'EXPIRING SOON', 'SAFE', 'UNKNOWN'] as const).map((st) => (
          <button
            key={st}
            onClick={() => setFilter(st)}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold cursor-pointer ${
              filter === st
                ? 'bg-[#2E9E7A] text-white'
                : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800'
            }`}
          >
            {st}
          </button>
        ))}
      </div>

      <div className="grid md:grid-cols-2 gap-4">
        {filtered.map((p) => {
          const style = statusStyles[p.status];
          const Icon = style.icon;
          return (
            <div key={p.id} className="card-fintech p-5 space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="font-bold text-base">{p.name}</h3>
                  <div className="text-xs text-slate-500">
                    {p.category} {p.batch_number ? `• Batch: ${p.batch_number}` : ''}
                  </div>
                </div>
                <span
                  className={`px-2.5 py-1 rounded-full text-[11px] font-bold border flex items-center gap-1 ${style.badge}`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  {p.status}
                </span>
              </div>

              <div className="text-xs font-semibold p-2.5 rounded-xl bg-[#F2F5F8] dark:bg-slate-800">
                {p.warning_message}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
                <span>
                  Mfg: {formatDate(p.manufacturing_date)} • Exp: {formatDate(p.expiry_date)}
                </span>
                <div className="flex items-center gap-2">
                  {p.expiry_date && !p.ocr_confirmed && (
                    <button
                      onClick={() => handleConfirmExpiry(p.id)}
                      className="px-2.5 py-1 rounded-lg bg-[#2E9E7A] text-white font-semibold cursor-pointer"
                    >
                      Confirm Date
                    </button>
                  )}
                  <button
                    onClick={() => handleDelete(p.id)}
                    className="p-1.5 rounded-lg hover:bg-rose-50 text-rose-500 cursor-pointer"
                    title="Delete Product"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
