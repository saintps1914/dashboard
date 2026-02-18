'use client';

import { useState, useEffect } from 'react';
import Widget from './Widget';

interface ManagerTask {
  userName: string;
  openTasks: number;
  overdue: number;
  dueToday: number;
  oldestOverdue: number;
  completedYesterday: number;
}

export default function ManagerTasksWidget() {
  const [data, setData] = useState<ManagerTask[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchData = async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await fetch('/api/tasks/data?type=manager');
      const result = await res.json();

      if (!res.ok || !result.success) {
        throw new Error(result.error || 'Failed to load tasks data');
      }

      setData(result.data || []);
    } catch (err: any) {
      console.error('Error fetching manager tasks:', err);
      setError(err.message || 'Failed to load tasks');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const TableContent = () => {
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

    if (data.length === 0) {
      return (
        <div className="flex items-center justify-center py-8">
          <div className="text-gray-600 text-sm">No tasks file found (data/o.xlsx)</div>
        </div>
      );
    }

    return (
      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50 sticky top-0">
            <tr>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                User Name
              </th>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Open Tasks
              </th>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Overdue
              </th>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Due Today
              </th>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Oldest Overdue (days)
              </th>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Completed Yesterday
              </th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {data.map((user, index) => (
              <tr key={index} className="hover:bg-gray-50">
                <td className="px-4 py-3 whitespace-nowrap text-sm font-medium text-gray-900">
                  {user.userName}
                </td>
                <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-700">
                  {user.openTasks}
                </td>
                <td className="px-4 py-3 whitespace-nowrap text-sm">
                  {user.overdue > 0 ? (
                    <span className="px-2 py-1 inline-flex text-xs leading-5 font-semibold rounded-full bg-red-100 text-red-800">
                      {user.overdue}
                    </span>
                  ) : (
                    <span className="text-gray-700">0</span>
                  )}
                </td>
                <td className="px-4 py-3 whitespace-nowrap text-sm">
                  {user.dueToday > 0 ? (
                    <span className="px-2 py-1 inline-flex text-xs leading-5 font-semibold rounded-full bg-yellow-100 text-yellow-800">
                      {user.dueToday}
                    </span>
                  ) : (
                    <span className="text-gray-700">0</span>
                  )}
                </td>
                <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-700">
                  {user.oldestOverdue}
                </td>
                <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-700">
                  {user.completedYesterday}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  };

  // Expose refresh function via window for sync buttons
  useEffect(() => {
    (window as any).refreshManagerTasks = fetchData;
    return () => {
      delete (window as any).refreshManagerTasks;
    };
  }, []);

  return (
    <Widget title="Manager Tasks Overview" expandedContent={<TableContent />}>
      <TableContent />
    </Widget>
  );
}
