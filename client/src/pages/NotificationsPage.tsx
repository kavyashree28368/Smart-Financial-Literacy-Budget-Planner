import React, { useEffect, useState } from 'react';
import { Bell, CheckCheck, Trash2, AlertTriangle, AlertOctagon, Info, CheckCircle2 } from 'lucide-react';
import { api } from '../services/api';
import { formatDate } from '../utils/format';
import type { NotificationItem } from '../types';

export function NotificationsPage() {
  const [items, setItems] = useState<NotificationItem[]>([]);

  const load = async () => {
    const res = await api.get<{ notifications: NotificationItem[] }>('/notifications');
    setItems(res.notifications);
  };

  useEffect(() => {
    load();
  }, []);

  const markRead = async (id: string) => {
    await api.patch(`/notifications/${id}/read`);
    await load();
  };

  const markAllRead = async () => {
    await api.post('/notifications/mark-all-read');
    await load();
  };

  const remove = async (id: string) => {
    await api.delete(`/notifications/${id}`);
    await load();
  };

  const iconMap = {
    danger: AlertOctagon,
    warning: AlertTriangle,
    success: CheckCircle2,
    info: Info,
  };

  return (
    <div className="max-w-3xl mx-auto space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <Bell className="w-6 h-6 text-[#2E9E7A]" />
            Notification Center
          </h1>
          <p className="text-sm text-slate-500">
            Budget alerts, bill reminders, expiring products, and savings milestones.
          </p>
        </div>
        <button
          onClick={markAllRead}
          className="px-3.5 py-2 rounded-xl bg-[#E3F5EC] dark:bg-emerald-950 text-[#1D7A5C] dark:text-emerald-300 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
        >
          <CheckCheck className="w-4 h-4" /> Mark All Read
        </button>
      </div>

      <div className="space-y-3">
        {items.length === 0 ? (
          <div className="card-fintech p-8 text-center text-sm text-slate-500">
            You are all caught up! No notifications.
          </div>
        ) : (
          items.map((n) => {
            const Icon = iconMap[n.severity] || Info;
            return (
              <div
                key={n.id}
                className={`card-fintech p-4 flex items-start justify-between gap-3 ${
                  !n.is_read ? 'border-l-4 border-l-[#2E9E7A]' : 'opacity-80'
                }`}
              >
                <div className="flex items-start gap-3">
                  <Icon
                    className={`w-5 h-5 mt-0.5 shrink-0 ${
                      n.severity === 'danger'
                        ? 'text-rose-500'
                        : n.severity === 'warning'
                        ? 'text-amber-500'
                        : n.severity === 'success'
                        ? 'text-[#2E9E7A]'
                        : 'text-sky-500'
                    }`}
                  />
                  <div>
                    <div className="font-bold text-sm">{n.title}</div>
                    <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">{n.message}</p>
                    <div className="text-[10px] text-slate-400 mt-1">{formatDate(n.created_at)}</div>
                  </div>
                </div>
                <div className="flex items-center gap-1.5">
                  {!n.is_read && (
                    <button
                      onClick={() => markRead(n.id)}
                      className="px-2.5 py-1 rounded-lg bg-[#E3F5EC] text-[#1D7A5C] text-[11px] font-semibold cursor-pointer"
                    >
                      Read
                    </button>
                  )}
                  <button
                    onClick={() => remove(n.id)}
                    className="p-1.5 rounded-lg hover:bg-rose-50 text-rose-500 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
