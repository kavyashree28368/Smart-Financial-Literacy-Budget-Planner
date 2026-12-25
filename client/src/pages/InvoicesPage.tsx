
import React, { useCallback, useEffect, useState } from 'react';
import {
  Receipt,
  Download,
  Printer,
  Share2,
  Plus,
  Trash2,
  Info,
} from 'lucide-react';
import { jsPDF } from 'jspdf';
import { api } from '../services/api';
import { formatDate, formatINR } from '../utils/format';
import { useAuth } from '../context/AuthContext';
import { BrandLogo } from '../components/BrandLogo';
import type { GroceryItem, Invoice } from '../types';

export function InvoicesPage() {
  const { user } = useAuth();

  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [groceryItems, setGroceryItems] = useState<GroceryItem[]>([]);
  const [selected, setSelected] = useState<Invoice | null>(null);

  const [customerName, setCustomerName] = useState(user?.name || '');
  const [taxRate, setTaxRate] = useState('');
  const [delivery, setDelivery] = useState('');
  const [discount, setDiscount] = useState('');

  const [shareMsg, setShareMsg] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    try {
      setError('');

      const [invRes, grocRes] = await Promise.all([
        api.get<{ invoices: Invoice[] }>('/invoices'),
        api.get<{ items: GroceryItem[] }>('/grocery'),
      ]);

      const loadedInvoices = invRes.invoices || [];
      setInvoices(loadedInvoices);
      setGroceryItems(grocRes.items || []);

      setSelected((current) => {
        if (!current) return loadedInvoices[0] || null;

        return (
          loadedInvoices.find((inv) => inv.id === current.id) || null
        );
      });
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to load invoices. Please try again.'
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    const handleFocus = () => {
      load();
    };

    window.addEventListener('focus', handleFocus);

    return () => {
      window.removeEventListener('focus', handleFocus);
    };
  }, [load]);

  const handleGenerateFromGrocery = async (
    e: React.FormEvent
  ) => {
    e.preventDefault();

    if (groceryItems.length === 0) {
      setError('Please add grocery items before generating an invoice.');
      return;
    }

    try {
      setError('');

      const items = groceryItems.map((g) => ({
        name: g.name,
        quantity: g.quantity,
        unit: g.unit,
        unit_price: g.unit_price,
        total: Number((g.quantity * g.unit_price).toFixed(2)),
      }));

      const subtotal = items.reduce((sum, item) => sum + item.total, 0);

      const tax = Number(
        ((subtotal * (Number(taxRate) || 0)) / 100).toFixed(2)
      );

      const deliveryCharge = Number(delivery) || 0;
      const discountAmount = Number(discount) || 0;

      if (
        tax < 0 ||
        deliveryCharge < 0 ||
        discountAmount < 0 ||
        discountAmount > subtotal + tax + deliveryCharge
      ) {
        setError('Please enter valid tax, delivery and discount values.');
        return;
      }

      const res = await api.post<{ invoice: Invoice }>('/invoices', {
        customer_name: customerName.trim() || user?.name || 'Customer',
        customer_email: user?.email || '',
        items,
        tax,
        delivery_charge: deliveryCharge,
        discount: discountAmount,
      });

      setSelected(res.invoice);
      await load();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to generate invoice.'
      );
    }
  };

  const handleDownloadPDF = (inv: Invoice) => {
    const doc = new jsPDF();

    doc.setFontSize(18);
    doc.setTextColor(46, 158, 122);
    doc.text('Smart Financial Literacy & Budget Planner', 14, 20);

    doc.setFontSize(11);
    doc.setTextColor(80);
    doc.text(
      'Digital Grocery Invoice (Record Only - Not a Payment Receipt)',
      14,
      27
    );

    doc.setTextColor(15);
    doc.text(`Invoice #: ${inv.invoice_number}`, 14, 38);
    doc.text(`Date: ${formatDate(inv.created_at)}`, 14, 45);
    doc.text(
      `Customer: ${inv.customer_name} (${inv.customer_email})`,
      14,
      52
    );

    let y = 66;

    doc.setFontSize(10);
    doc.text('Item', 14, y);
    doc.text('Qty', 110, y);
    doc.text('Unit Price', 135, y);
    doc.text('Total', 175, y);

    y += 6;

    inv.items.forEach((it) => {
      if (y > 265) {
        doc.addPage();
        y = 20;
      }

      doc.text(it.name.slice(0, 42), 14, y);
      doc.text(`${it.quantity} ${it.unit}`, 110, y);
      doc.text(`INR ${it.unit_price}`, 135, y);
      doc.text(`INR ${it.total}`, 175, y);

      y += 7;
    });

    y += 6;

    doc.text(`Subtotal: INR ${inv.subtotal}`, 135, y);
    doc.text(`Tax: INR ${inv.tax}`, 135, y + 6);
    doc.text(`Delivery: INR ${inv.delivery_charge}`, 135, y + 12);
    doc.text(`Discount: -INR ${inv.discount}`, 135, y + 18);

    doc.setFontSize(12);
    doc.text(`Grand Total: INR ${inv.grand_total}`, 135, y + 26);

    doc.save(`${inv.invoice_number}.pdf`);
  };

  const handleShare = async (inv: Invoice) => {
    const summary = `Invoice ${inv.invoice_number} for ${inv.customer_name}: Grand Total ${formatINR(inv.grand_total)}`;

    if (navigator.share) {
      await navigator.share({
        title: inv.invoice_number,
        text: summary,
      }).catch(() => {});
    } else if (navigator.clipboard) {
      await navigator.clipboard.writeText(summary);
      setShareMsg('Invoice summary copied to clipboard!');

      setTimeout(() => setShareMsg(''), 3000);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      setError('');

      await api.delete(`/invoices/${id}`);

      if (selected?.id === id) {
        setSelected(null);
      }

      await load();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to delete invoice.'
      );
    }
  };

  return (
    <div className="space-y-6">
      <div className="no-print">
        <h1 className="text-2xl font-bold flex items-center gap-2">
          <Receipt className="w-6 h-6 text-[#2E9E7A]" />
          Grocery Bill Generator
        </h1>

        <p className="text-sm text-slate-500 dark:text-slate-400">
          Generate digital grocery invoices from your Smart Grocery Planner list.
        </p>
      </div>

      <div className="p-3.5 rounded-2xl bg-sky-50 dark:bg-sky-950/30 border border-sky-200 dark:border-sky-800 text-xs flex items-center gap-2 text-sky-800 dark:text-sky-300 no-print">
        <Info className="w-4 h-4 shrink-0" />
        <span>
          <strong>Digital Record Notice:</strong> Generated invoices are
          planning and budgeting records only, not live online store
          orders or payment gateway transactions.
        </span>
      </div>

      {error && (
        <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/30 text-rose-600 text-sm">
          {error}
        </div>
      )}

      {/* Generate Invoice Form */}
      <form
        onSubmit={handleGenerateFromGrocery}
        className="card-fintech p-5 space-y-3 no-print"
      >
        <div className="font-bold text-sm flex items-center gap-2">
          <Plus className="w-4 h-4 text-[#2E9E7A]" />
          Generate Invoice from Current Grocery List ({groceryItems.length} items)
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-3">
          <input
            type="text"
            value={customerName}
            onChange={(e) => setCustomerName(e.target.value)}
            placeholder="Customer Name"
            className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
          />

          <input
            type="number"
            min="0"
            value={taxRate}
            onChange={(e) => setTaxRate(e.target.value)}
            placeholder="Tax %"
            className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
          />

          <input
            type="number"
            min="0"
            value={delivery}
            onChange={(e) => setDelivery(e.target.value)}
            placeholder="Delivery (₹)"
            className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
          />

          <input
            type="number"
            min="0"
            value={discount}
            onChange={(e) => setDiscount(e.target.value)}
            placeholder="Discount (₹)"
            className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
          />

          <button
            type="submit"
            disabled={loading || groceryItems.length === 0}
            className="px-4 py-2 rounded-xl bg-[#2E9E7A] hover:bg-[#248264] text-white text-sm font-bold cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
          >
            Generate Invoice
          </button>
        </div>

        {groceryItems.length === 0 && (
          <p className="text-xs text-slate-500">
            Add grocery items in Grocery Planner before generating an invoice.
          </p>
        )}
      </form>

      {/* Invoice List and Preview */}
      <div className="grid lg:grid-cols-3 gap-5">
        <div className="card-fintech p-4 space-y-2 no-print">
          <h3 className="font-bold text-sm px-1">Saved Invoices</h3>

          {loading ? (
            <p className="text-sm text-slate-500 p-3">
              Loading invoices...
            </p>
          ) : invoices.length === 0 ? (
            <div className="text-center py-8 text-sm text-slate-500">
              <Receipt className="w-8 h-8 mx-auto mb-2 opacity-50" />
              <p className="font-semibold">No invoices yet</p>
              <p className="text-xs mt-1">
                Your generated invoices will appear here.
              </p>
            </div>
          ) : (
            invoices.map((inv) => (
              <div
                key={inv.id}
                onClick={() => setSelected(inv)}
                className={`p-3 rounded-xl border cursor-pointer flex items-center justify-between ${
                  selected?.id === inv.id
                    ? 'border-[#2E9E7A] bg-[#E3F5EC]/40 dark:bg-emerald-950/30'
                    : 'border-slate-100 dark:border-slate-800'
                }`}
              >
                <div>
                  <div className="font-bold text-xs">
                    {inv.invoice_number}
                  </div>

                  <div className="text-[11px] text-slate-500">
                    {formatDate(inv.created_at)} • {formatINR(inv.grand_total)}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleDelete(inv.id);
                  }}
                  className="p-1 text-rose-500 hover:bg-rose-50 rounded cursor-pointer"
                  aria-label="Delete invoice"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))
          )}
        </div>

        {/* Invoice Preview */}
        {selected && (
          <div className="lg:col-span-2 card-fintech p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 dark:border-slate-800 pb-4">
              <div className="flex items-center gap-3">
                <BrandLogo size={42} />

                <div>
                  <div className="font-bold text-base">
                    Smart Budget Planner
                  </div>

                  <div className="text-xs text-slate-500">
                    Digital Grocery Invoice
                  </div>
                </div>
              </div>

              <div className="text-right text-xs">
                <div className="font-bold text-sm">
                  {selected.invoice_number}
                </div>

                <div className="text-slate-500">
                  {formatDate(selected.created_at)}
                </div>
              </div>
            </div>

            <div className="text-xs space-y-0.5">
              <div className="text-slate-500">Billed To:</div>
              <div className="font-bold text-sm">
                {selected.customer_name}
              </div>
              <div className="text-slate-500">
                {selected.customer_email}
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="text-xs text-slate-500 border-b border-slate-100 dark:border-slate-800">
                  <tr>
                    <th className="py-2">Item</th>
                    <th className="py-2">Qty</th>
                    <th className="py-2">Unit Price</th>
                    <th className="py-2 text-right">Total</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {selected.items.map((it, idx) => (
                    <tr key={idx}>
                      <td className="py-2 font-medium">{it.name}</td>
                      <td className="py-2">
                        {it.quantity} {it.unit}
                      </td>
                      <td className="py-2">
                        {formatINR(it.unit_price)}
                      </td>
                      <td className="py-2 text-right font-semibold">
                        {formatINR(it.total)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="border-t border-slate-100 dark:border-slate-800 pt-3 space-y-1 text-sm max-w-xs ml-auto">
              <div className="flex justify-between">
                <span className="text-slate-500">Subtotal</span>
                <span>{formatINR(selected.subtotal)}</span>
              </div>

              <div className="flex justify-between">
                <span className="text-slate-500">Tax</span>
                <span>{formatINR(selected.tax)}</span>
              </div>

              <div className="flex justify-between">
                <span className="text-slate-500">Delivery</span>
                <span>{formatINR(selected.delivery_charge)}</span>
              </div>

              <div className="flex justify-between text-emerald-600">
                <span>Discount</span>
                <span>-{formatINR(selected.discount)}</span>
              </div>

              <div className="flex justify-between font-bold text-base pt-2 border-t border-slate-100 dark:border-slate-800">
                <span>Grand Total</span>
                <span className="text-[#2E9E7A]">
                  {formatINR(selected.grand_total)}
                </span>
              </div>
            </div>

            {shareMsg && (
              <div className="text-xs text-[#2E9E7A] font-semibold">
                {shareMsg}
              </div>
            )}

            <div className="flex flex-wrap gap-2 pt-2 no-print">
              <button
                type="button"
                onClick={() => handleDownloadPDF(selected)}
                className="px-4 py-2 rounded-xl bg-[#2E9E7A] text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
              >
                <Download className="w-4 h-4" />
                Download PDF
              </button>

              <button
                type="button"
                onClick={() => window.print()}
                className="px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
              >
                <Printer className="w-4 h-4" />
                Print
              </button>

              <button
                type="button"
                onClick={() => handleShare(selected)}
                className="px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
              >
                <Share2 className="w-4 h-4" />
                Share
              </button>
            </div>
          </div>
        )}

        {!loading && !selected && invoices.length === 0 && (
          <div className="lg:col-span-2 card-fintech p-6 flex flex-col items-center justify-center text-center min-h-64">
            <Receipt className="w-12 h-12 text-slate-300 mb-3" />
            <h3 className="font-bold">No invoice selected</h3>
            <p className="text-sm text-slate-500 mt-1">
              Your invoice preview will appear here after you generate your first invoice.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
