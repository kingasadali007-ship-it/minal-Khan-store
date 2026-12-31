import React, { useState, useEffect, useCallback } from 'react';
import {
  collection,
  getDocs,
  doc,
  updateDoc,
  deleteDoc,
  query,
  limit,
} from 'firebase/firestore';
import {
  Mail,
  Phone,
  Trash2,
  Loader2,
  RefreshCw,
  CheckCircle2,
  Clock,
  Inbox,
  AlertTriangle,
} from 'lucide-react';
import { db } from '../../../firebase/config';
import { useAuth } from '../../../context/AuthContext';
import { useToast } from '../../../components/ToastProvider';

export type ContactMessageStatus = 'New' | 'Read' | 'Resolved';

export interface ContactMessageRecord {
  id: string;
  name: string;
  email: string;
  phone?: string;
  subject: string;
  message: string;
  status: ContactMessageStatus;
  createdAt?: unknown;
}

function formatMessageDate(raw: unknown): string {
  if (!raw) return '—';
  try {
    if (typeof raw === 'string') {
      const d = new Date(raw);
      return Number.isNaN(d.getTime()) ? '—' : d.toLocaleString();
    }
    if (typeof raw === 'object' && raw !== null && 'toDate' in raw) {
      const ts = raw as { toDate: () => Date };
      const d = ts.toDate();
      return Number.isNaN(d.getTime()) ? '—' : d.toLocaleString();
    }
  } catch {
    return '—';
  }
  return '—';
}

function messageSortMs(raw: unknown): number {
  if (!raw) return 0;
  try {
    if (typeof raw === 'string') return new Date(raw).getTime() || 0;
    if (typeof raw === 'object' && raw !== null && 'toMillis' in raw) {
      return (raw as { toMillis: () => number }).toMillis() || 0;
    }
  } catch {
    return 0;
  }
  return 0;
}

export const AdminContactMessagesTab: React.FC = () => {
  const { isFirebaseAdmin } = useAuth();
  const { showToast, confirmAction } = useToast();

  const [messages, setMessages] = useState<ContactMessageRecord[]>([]);
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<'All' | ContactMessageStatus>('All');
  const [busyId, setBusyId] = useState<string | null>(null);

  const fetchMessages = useCallback(async () => {
    if (!isFirebaseAdmin) {
      setMessages([]);
      setLoadError('Sign in with your authorized Google admin account to view contact messages.');
      return;
    }
    setLoading(true);
    setLoadError(null);
    try {
      const snap = await getDocs(query(collection(db, 'contact_messages'), limit(100)));
      const list: ContactMessageRecord[] = [];
      snap.forEach((docSnap) => {
        const data = docSnap.data() as Partial<ContactMessageRecord>;
        list.push({
          id: docSnap.id,
          name: data.name || 'Customer',
          email: data.email || '',
          phone: data.phone || '',
          subject: data.subject || 'General Enquiry',
          message: data.message || '',
          status:
            data.status === 'Read' || data.status === 'Resolved' ? data.status : 'New',
          createdAt: data.createdAt,
        });
      });
      list.sort((a, b) => messageSortMs(b.createdAt) - messageSortMs(a.createdAt));
      setMessages(list);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      setLoadError(
        msg.includes('permission') || msg.includes('insufficient')
          ? 'Could not load contact messages due to Firestore permissions. Ensure rules are deployed.'
          : 'No contact messages could be loaded right now. Try refreshing.'
      );
      setMessages([]);
    } finally {
      setLoading(false);
    }
  }, [isFirebaseAdmin]);

  useEffect(() => {
    fetchMessages();
  }, [fetchMessages]);

  const handleStatusChange = async (id: string, nextStatus: ContactMessageStatus) => {
    setBusyId(id);
    try {
      await updateDoc(doc(db, 'contact_messages', id), { status: nextStatus });
      setMessages((prev) =>
        prev.map((m) => (m.id === id ? { ...m, status: nextStatus } : m))
      );
      showToast(`Message marked as ${nextStatus}.`, 'success');
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to update message status.';
      showToast(msg, 'error');
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (id: string) => {
    const ok = await confirmAction({
      title: 'Delete contact message?',
      message: 'This customer message will be permanently removed from Firestore.',
      confirmText: 'Delete',
      danger: true,
    });
    if (!ok) return;
    setBusyId(id);
    try {
      await deleteDoc(doc(db, 'contact_messages', id));
      setMessages((prev) => prev.filter((m) => m.id !== id));
      showToast('Contact message deleted.', 'success');
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to delete message.';
      showToast(msg, 'error');
    } finally {
      setBusyId(null);
    }
  };

  const filtered =
    statusFilter === 'All'
      ? messages
      : messages.filter((m) => m.status === statusFilter);

  const newCount = messages.filter((m) => m.status === 'New').length;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-stone-200">
        <div>
          <h2 className="font-display text-xl font-bold text-[#0A0A0A]">
            Contact Messages
          </h2>
          <p className="text-xs text-stone-500">
            Customer enquiries submitted from the Contact page ({newCount} new).
          </p>
        </div>
        <div className="flex items-center gap-2">
          <div className="flex rounded-xl border border-stone-200 bg-white p-0.5 text-[11px] font-semibold">
            {(['All', 'New', 'Read', 'Resolved'] as const).map((status) => (
              <button
                key={status}
                type="button"
                onClick={() => setStatusFilter(status)}
                className={`px-3 py-1.5 rounded-lg transition-colors cursor-pointer ${
                  statusFilter === status
                    ? 'bg-[#0A0A0A] text-[#F5C7B8]'
                    : 'text-stone-600 hover:text-[#0A0A0A]'
                }`}
              >
                {status}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={fetchMessages}
            disabled={loading}
            className="px-3 py-2 rounded-xl bg-white border border-stone-200 text-xs font-semibold text-[#0A0A0A] hover:border-[#D89682] flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {loadError && (
        <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
          <span>{loadError}</span>
        </div>
      )}

      {loading ? (
        <div className="p-10 text-center text-xs text-stone-500 flex items-center justify-center gap-2">
          <Loader2 className="w-4 h-4 animate-spin text-[#9E5B49]" />
          <span>Loading contact messages…</span>
        </div>
      ) : filtered.length === 0 ? (
        <div className="p-12 bg-white rounded-2xl border border-stone-200 text-center space-y-2">
          <Inbox className="w-8 h-8 text-[#D89682] mx-auto" />
          <p className="text-sm font-semibold text-[#0A0A0A]">No messages yet</p>
          <p className="text-xs text-stone-500">
            {statusFilter === 'All'
              ? 'Customer enquiries submitted through the website will appear here.'
              : `No messages currently marked as "${statusFilter}".`}
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((msg) => {
            const isBusy = busyId === msg.id;
            const badgeClass =
              msg.status === 'Resolved'
                ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                : msg.status === 'Read'
                ? 'bg-stone-100 text-stone-700 border-stone-200'
                : 'bg-[#D89682]/15 text-[#9E5B49] border-[#D89682]/40';

            return (
              <div
                key={msg.id}
                className="bg-white rounded-2xl border border-stone-200 p-5 space-y-3 shadow-xs"
              >
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-bold text-sm text-[#0A0A0A]">{msg.name}</h3>
                      <span
                        className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded border ${badgeClass}`}
                      >
                        {msg.status}
                      </span>
                    </div>
                    <p className="text-xs font-semibold text-[#9E5B49]">{msg.subject}</p>
                    <div className="flex flex-wrap items-center gap-3 text-[11px] text-stone-500">
                      {msg.email && (
                        <span className="inline-flex items-center gap-1">
                          <Mail className="w-3 h-3 text-[#D89682]" />
                          {msg.email}
                        </span>
                      )}
                      {msg.phone && (
                        <span className="inline-flex items-center gap-1">
                          <Phone className="w-3 h-3 text-[#D89682]" />
                          {msg.phone}
                        </span>
                      )}
                      <span className="inline-flex items-center gap-1">
                        <Clock className="w-3 h-3 text-stone-400" />
                        {formatMessageDate(msg.createdAt)}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    {msg.status !== 'Read' && (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleStatusChange(msg.id, 'Read')}
                        className="px-2.5 py-1.5 rounded-lg border border-stone-200 text-[11px] font-semibold text-stone-700 hover:bg-stone-50 cursor-pointer disabled:opacity-50"
                      >
                        Mark Read
                      </button>
                    )}
                    {msg.status !== 'Resolved' && (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleStatusChange(msg.id, 'Resolved')}
                        className="px-2.5 py-1.5 rounded-lg bg-[#0A0A0A] text-[#F5C7B8] text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer disabled:opacity-50"
                      >
                        <CheckCircle2 className="w-3 h-3" />
                        Resolve
                      </button>
                    )}
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => handleDelete(msg.id)}
                      className="p-1.5 rounded-lg text-stone-400 hover:text-rose-600 hover:bg-rose-50 cursor-pointer disabled:opacity-50"
                      aria-label="Delete message"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <p className="text-xs text-stone-700 leading-relaxed whitespace-pre-line bg-[#faf7f2] rounded-xl p-3.5 border border-stone-100">
                  {msg.message}
                </p>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
