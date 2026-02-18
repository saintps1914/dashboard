'use client';

import { useState, useEffect } from 'react';
import Widget from './Widget';

type TabType = 'totals' | 'all' | 'overdue' | 'dueToday';

interface Task {
  clientName: string;
  taskTitle: string;
  dueDate: string;
}

interface Totals {
  openTasks: number;
  overdue: number;
  dueToday: number;
  oldestOverdue: number;
  completedYesterday: number;
}

export default function SpecialistTasksWidget() {
  const [activeTab, setActiveTab] = useState<TabType>('totals');
  const [tasks, setTasks] = useState<Task[]>([]);
  const [totals, setTotals] = useState<Totals>({
    openTasks: 0,
    overdue: 0,
    dueToday: 0,
    oldestOverdue: 0,
    completedYesterday: 0,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchData = async (tab: TabType) => {
    try {
      setLoading(true);
      setError(null);

      if (tab === 'totals') {
        const res = await fetch('/api/tasks/data?type=specialist&filter=totals');
        const result = await res.json();

        if (!res.ok || !result.success) {
          if (result.error === 'No tasks mapping for this user') {
            setError('No tasks mapping for this user');
            setTotals({
              openTasks: 0,
              overdue: 0,
              dueToday: 0,
              oldestOverdue: 0,
              completedYesterday: 0,
            });
            return;
          }
          throw new Error(result.error || 'Failed to load totals');
        }

        setTotals(result.data || totals);
      } else {
        const res = await fetch(`/api/tasks/data?type=specialist&filter=${tab}`);
        const result = await res.json();

        if (!res.ok || !result.success) {
          if (result.error === 'No tasks mapping for this user') {
            setError('No tasks mapping for this user');
            setTasks([]);
            return;
          }
          throw new Error(result.error || 'Failed to load tasks');
        }

        setTasks(result.data || []);
      }
    } catch (err: any) {
      console.error('Error fetching specialist tasks:', err);
      setError(err.message || 'Failed to load tasks');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData(activeTab);
  }, [activeTab]);

  const tabs: { id: TabType; label: string }[] = [
    { id: 'totals', label: 'Totals' },
    { id: 'all', label: 'All Tasks' },
    { id: 'overdue', label: 'Overdue' },
    { id: 'dueToday', label: 'Due Today' },
  ];

  const TotalsContent = () => {
    if (loading) {
      return (
        <div className="flex items-center justify-center py-8">
          <div className="text-gray-600">Loading...</div>
        </div>
      );
    }

    if (error) {
      return (
        <div className="flex items-center justify-center py-8">
          <div className="text-red-600 text-sm">{error}</div>
        </div>
      );
    }

    return (
      <div className="space-y-4">
        <div className="grid grid-cols-2 gap-4">
          <div className="bg-gray-50 rounded-lg p-4">
            <div className="text-sm text-gray-600 mb-1">Open Tasks</div>
            <div className="text-2xl font-bold text-gray-900">{totals.openTasks}</div>
          </div>
          <div className="bg-gray-50 rounded-lg p-4">
            <div className="text-sm text-gray-600 mb-1">Overdue</div>
            <div className="text-2xl font-bold text-red-600">{totals.overdue}</div>
          </div>
          <div className="bg-gray-50 rounded-lg p-4">
            <div className="text-sm text-gray-600 mb-1">Due Today</div>
            <div className="text-2xl font-bold text-yellow-600">{totals.dueToday}</div>
          </div>
          <div className="bg-gray-50 rounded-lg p-4">
            <div className="text-sm text-gray-600 mb-1">Oldest Overdue</div>
            <div className="text-2xl font-bold text-gray-900">{totals.oldestOverdue} days</div>
          </div>
        </div>
        <div className="bg-gray-50 rounded-lg p-4">
          <div className="text-sm text-gray-600 mb-1">Completed Yesterday</div>
          <div className="text-2xl font-bold text-green-600">{totals.completedYesterday}</div>
        </div>
      </div>
    );
  };

  const TasksTable = () => {
    if (loading) {
      return (
        <div className="flex items-center justify-center py-8">
          <div className="text-gray-600">Loading tasks...</div>
        </div>
      );
    }

    if (error) {
      return (
        <div className="flex items-center justify-center py-8">
          <div className="text-red-600 text-sm">{error}</div>
        </div>
      );
    }

    if (tasks.length === 0) {
      return (
        <div className="flex items-center justify-center py-8">
          <div className="text-gray-600 text-sm">No tasks found</div>
        </div>
      );
    }

    return (
      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50 sticky top-0">
            <tr>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Client Name
              </th>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Task Title
              </th>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Due Date
              </th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {tasks.map((task, index) => (
              <tr key={index} className="hover:bg-gray-50">
                <td className="px-4 py-3 whitespace-nowrap text-sm font-medium text-gray-900">
                  {task.clientName}
                </td>
                <td className="px-4 py-3 text-sm text-gray-700">
                  {task.taskTitle}
                </td>
                <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-700">
                  {task.dueDate}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  };

  const Content = () => (
    <div className="space-y-4">
      {/* Tabs */}
      <div className="border-b border-gray-200">
        <nav className="-mb-px flex space-x-4">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`py-2 px-4 text-sm font-medium border-b-2 transition ${
                activeTab === tab.id
                  ? 'border-blue-500 text-blue-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </nav>
      </div>

      {/* Tab Content */}
      <div>
        {activeTab === 'totals' ? <TotalsContent /> : <TasksTable />}
      </div>
    </div>
  );

  // Expose refresh function via window for sync buttons
  useEffect(() => {
    (window as any).refreshSpecialistTasks = () => fetchData(activeTab);
    return () => {
      delete (window as any).refreshSpecialistTasks;
    };
  }, [activeTab]);

  return (
    <Widget title="Specialist Tasks" expandedContent={<Content />}>
      <Content />
    </Widget>
  );
}
