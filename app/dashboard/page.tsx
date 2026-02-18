'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { getSessionWidgets, isAuthenticated } from '@/lib/auth';
import Topbar from '@/components/Topbar';
import ManagerTasksWidget from '@/components/ManagerTasksWidget';
import SpecialistTasksWidget from '@/components/SpecialistTasksWidget';
import SalesReportWidget from '@/components/SalesReportWidget';
import type { WidgetToggles } from '@/lib/userStore';

export default function DashboardPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [widgets, setWidgets] = useState<WidgetToggles | null>(null);
  const [syncing, setSyncing] = useState<string | null>(null);
  const [syncMessage, setSyncMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    if (!isAuthenticated()) {
      router.replace('/login');
      return;
    }

    const sessionWidgets = getSessionWidgets();
    setWidgets(
      sessionWidgets ?? {
        managerTasks: true,
        specialistTasks: true,
        salesReport: true,
      },
    );
    setLoading(false);
  }, [router]);

  const handleSync = async (type: 'tasks' | 'contacts' | 'recalculate') => {
    setSyncing(type);
    setSyncMessage(null);

    try {
      if (type === 'tasks') {
        const res = await fetch('/api/tasks/sync', { method: 'POST' });
        const data = await res.json();
        if (data.success) {
          setSyncMessage({ type: 'success', text: `Synced ${data.count} tasks successfully` });
          // Refresh widgets
          if ((window as any).refreshManagerTasks) (window as any).refreshManagerTasks();
          if ((window as any).refreshSpecialistTasks) (window as any).refreshSpecialistTasks();
        } else {
          setSyncMessage({ type: 'error', text: data.error || 'Failed to sync tasks' });
        }
      } else if (type === 'contacts') {
        const res = await fetch('/api/contacts/sync', { method: 'POST' });
        const data = await res.json();
        if (data.success) {
          setSyncMessage({ type: 'success', text: `Synced ${data.count} contacts successfully` });
          // Refresh widgets that use contacts
          if ((window as any).refreshSpecialistTasks) (window as any).refreshSpecialistTasks();
        } else {
          setSyncMessage({ type: 'error', text: data.error || 'Failed to sync contacts' });
        }
      } else if (type === 'recalculate') {
        setSyncMessage({ type: 'success', text: 'Recalculating widgets...' });
        // Refresh all task widgets
        if ((window as any).refreshManagerTasks) (window as any).refreshManagerTasks();
        if ((window as any).refreshSpecialistTasks) (window as any).refreshSpecialistTasks();
        setTimeout(() => {
          setSyncMessage({ type: 'success', text: 'Widgets recalculated' });
        }, 500);
      }
    } catch (error: any) {
      setSyncMessage({ type: 'error', text: error.message || 'Sync failed' });
    } finally {
      setSyncing(null);
      // Clear message after 5 seconds
      setTimeout(() => setSyncMessage(null), 5000);
    }
  };

  if (loading || !widgets) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-gray-600">Loading...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <Topbar />

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Sync Panel */}
        <div className="mb-6 bg-white rounded-lg shadow border border-gray-200 p-4">
          <div className="flex items-center justify-between flex-wrap gap-4">
            <div className="flex items-center gap-3 flex-wrap">
              <button
                onClick={() => handleSync('tasks')}
                disabled={syncing !== null}
                className="inline-flex items-center px-4 py-2 bg-blue-600 text-white text-sm font-medium rounded-lg shadow-sm hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition"
              >
                {syncing === 'tasks' ? 'Syncing...' : 'Sync Tasks (o.xlsx)'}
              </button>
              <button
                onClick={() => handleSync('contacts')}
                disabled={syncing !== null}
                className="inline-flex items-center px-4 py-2 bg-green-600 text-white text-sm font-medium rounded-lg shadow-sm hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed transition"
              >
                {syncing === 'contacts' ? 'Syncing...' : 'Sync Contacts (contacts.xlsx)'}
              </button>
              <button
                onClick={() => handleSync('recalculate')}
                disabled={syncing !== null}
                className="inline-flex items-center px-4 py-2 bg-purple-600 text-white text-sm font-medium rounded-lg shadow-sm hover:bg-purple-700 disabled:opacity-50 disabled:cursor-not-allowed transition"
              >
                {syncing === 'recalculate' ? 'Recalculating...' : 'Recalculate Widgets'}
              </button>
            </div>
            {syncMessage && (
              <div
                className={`px-4 py-2 rounded-lg text-sm ${
                  syncMessage.type === 'success'
                    ? 'bg-green-50 text-green-700 border border-green-200'
                    : 'bg-red-50 text-red-700 border border-red-200'
                }`}
              >
                {syncMessage.text}
              </div>
            )}
          </div>
          <p className="text-xs text-gray-500 mt-3">
            Upload <code>o.xlsx</code> and <code>contacts.xlsx</code> into <code>./data</code> folder and press Sync to load data.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {widgets.managerTasks && <ManagerTasksWidget />}
          {widgets.specialistTasks && <SpecialistTasksWidget />}
          {widgets.salesReport && <SalesReportWidget />}
        </div>
      </main>
    </div>
  );
}
