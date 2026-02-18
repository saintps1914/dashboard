'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { getSessionRole } from '@/lib/auth';
import type { PublicUser, WidgetToggles } from '@/lib/userStore';

interface UserWithId extends PublicUser {
  id: string;
}

export default function UserSettingsPage() {
  const router = useRouter();
  const [users, setUsers] = useState<UserWithId[]>([]);
  const [originalUsers, setOriginalUsers] = useState<UserWithId[]>([]); // Original state for comparison
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [generatedCredentials, setGeneratedCredentials] = useState<{ email: string; password: string }[]>([]);

  useEffect(() => {
    if (getSessionRole() !== 'admin') {
      router.replace('/dashboard');
      return;
    }

    const fetchUsers = async () => {
      try {
        const res = await fetch('/api/users');
        const data = await res.json();
        if (!res.ok) {
          throw new Error(data.error || 'Failed to load users');
        }
        const loadedUsers = data.users || [];
        setUsers(loadedUsers);
        setOriginalUsers(JSON.parse(JSON.stringify(loadedUsers))); // Deep copy
      } catch (err) {
        console.error(err);
        setError('Failed to load users');
      } finally {
        setLoading(false);
      }
    };

    fetchUsers();
  }, [router]);

  // Check if there are unsaved changes
  const hasUnsavedChanges = () => {
    return JSON.stringify(users) !== JSON.stringify(originalUsers);
  };

  const handleToggleChange = (userId: string, field: keyof WidgetToggles, value: boolean) => {
    setError(null);
    setMessage(null);

    // Update local state only (don't save yet)
    setUsers((prev) =>
      prev.map((u) => {
        if (u.id === userId) {
          return {
            ...u,
            widgets: {
              ...u.widgets,
              [field]: value,
            } as WidgetToggles,
          };
        }
        return u;
      })
    );
  };

  const handleSaveAll = async () => {
    setSaving(true);
    setError(null);
    setMessage(null);

    try {
      // Save each user that has changes
      const changedUsers = users.filter((user, index) => {
        const original = originalUsers[index];
        return original && JSON.stringify(user.widgets) !== JSON.stringify(original.widgets);
      });

      if (changedUsers.length === 0) {
        setMessage('No changes to save');
        setSaving(false);
        return;
      }

      // Save all changed users
      const savePromises = changedUsers.map(async (user) => {
        const res = await fetch('/api/users', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ id: user.id, widgets: user.widgets }),
        });

        const data = await res.json();

        if (!res.ok || !data.success) {
          throw new Error(data.error || `Failed to update user ${user.name}`);
        }

        return data.user;
      });

      await Promise.all(savePromises);

      // Update original state to match current
      setOriginalUsers(JSON.parse(JSON.stringify(users)));
      setMessage(`Successfully saved changes for ${changedUsers.length} user(s)`);
    } catch (err: any) {
      console.error(err);
      setError(err.message || 'Failed to save changes');
    } finally {
      setSaving(false);
    }
  };

  const handleReset = () => {
    setUsers(JSON.parse(JSON.stringify(originalUsers))); // Reset to original
    setError(null);
    setMessage(null);
  };

  const handleSyncUsers = async () => {
    setSyncing(true);
    setError(null);
    setMessage(null);
    setGeneratedCredentials([]);

    try {
      const res = await fetch('/api/users/sync', {
        method: 'POST',
      });
      const data = await res.json();

      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Failed to sync users');
      }

      setMessage(`Imported ${data.imported} users`);
      if (Array.isArray(data.generatedCredentials)) {
        setGeneratedCredentials(data.generatedCredentials);
      }

      const usersRes = await fetch('/api/users');
      const usersData = await usersRes.json();
      if (usersRes.ok) {
        const loadedUsers = usersData.users || [];
        setUsers(loadedUsers);
        setOriginalUsers(JSON.parse(JSON.stringify(loadedUsers))); // Update original state
      }
    } catch (err: any) {
      console.error(err);
      setError(err.message || 'Failed to sync users');
    } finally {
      setSyncing(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-gray-600">Loading users...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between mb-6">
          <h1 className="text-2xl font-semibold text-gray-800">User Settings</h1>
          <button
            onClick={() => router.push('/dashboard')}
            className="text-sm text-gray-600 hover:text-gray-900"
          >
            Back to Dashboard
          </button>
        </div>

        <div className="mb-4 flex items-center justify-between gap-4 flex-wrap">
          <div className="flex items-center gap-3">
            <button
              onClick={handleSyncUsers}
              disabled={syncing}
              className="inline-flex items-center px-4 py-2 bg-blue-600 text-white text-sm font-medium rounded-lg shadow-sm hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {syncing ? 'Syncing...' : 'Sync Users from LeadConnector'}
            </button>
            
            {hasUnsavedChanges() && (
              <>
                <button
                  onClick={handleSaveAll}
                  disabled={saving}
                  className="inline-flex items-center px-4 py-2 bg-green-600 text-white text-sm font-medium rounded-lg shadow-sm hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {saving ? 'Saving...' : 'Save Changes'}
                </button>
                <button
                  onClick={handleReset}
                  disabled={saving}
                  className="inline-flex items-center px-4 py-2 bg-gray-300 text-gray-700 text-sm font-medium rounded-lg shadow-sm hover:bg-gray-400 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Reset
                </button>
                <span className="text-sm text-orange-600 font-medium">
                  ⚠️ You have unsaved changes
                </span>
              </>
            )}
          </div>
          <p className="text-xs text-gray-500">
            Users are stored locally in <code>data/users.json</code>. Generated passwords are appended to <code>data/generated_credentials.txt</code>.
          </p>
        </div>

        {error && (
          <div className="mb-4 bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-sm">
            {error}
          </div>
        )}

        {message && (
          <div className="mb-4 bg-green-50 border border-green-200 text-green-700 px-4 py-3 rounded-lg text-sm">
            {message}
          </div>
        )}

        {generatedCredentials.length > 0 && (
          <div className="mb-6 bg-yellow-50 border border-yellow-200 text-yellow-800 px-4 py-3 rounded-lg text-sm">
            <p className="font-semibold mb-2">Generated Credentials (copy and save them):</p>
            <div className="overflow-x-auto">
              <table className="min-w-full text-sm">
                <thead>
                  <tr>
                    <th className="px-2 py-1 text-left font-medium">Email / Username</th>
                    <th className="px-2 py-1 text-left font-medium">Password</th>
                  </tr>
                </thead>
                <tbody>
                  {generatedCredentials.map((cred, idx) => (
                    <tr key={idx} className="border-t border-yellow-200">
                      <td className="px-2 py-1 font-mono text-xs">{cred.email}</td>
                      <td className="px-2 py-1 font-mono text-xs">{cred.password}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        <div className="bg-white rounded-lg shadow border border-gray-200 overflow-hidden">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Name</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Email</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Role</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Manager Tasks Overview</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Specialist Tasks</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Sales Daily Report</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {users.map((user) => (
                <tr key={user.id} className="hover:bg-gray-50">
                  <td className="px-4 py-3 text-sm text-gray-900">{user.name}</td>
                  <td className="px-4 py-3 text-sm text-gray-700">{user.email}</td>
                  <td className="px-4 py-3 text-sm font-medium text-gray-700">
                    <span
                      className={
                        user.role === 'admin'
                          ? 'inline-flex px-2 py-1 text-xs font-semibold rounded-full bg-purple-100 text-purple-800'
                          : 'inline-flex px-2 py-1 text-xs font-semibold rounded-full bg-gray-100 text-gray-800'
                      }
                    >
                      {user.role}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-sm text-gray-700">
                    <input
                      type="checkbox"
                      checked={user.widgets.managerTasks}
                      onChange={(e) => handleToggleChange(user.id, 'managerTasks', e.target.checked)}
                    />
                  </td>
                  <td className="px-4 py-3 text-sm text-gray-700">
                    <input
                      type="checkbox"
                      checked={user.widgets.specialistTasks}
                      onChange={(e) => handleToggleChange(user.id, 'specialistTasks', e.target.checked)}
                    />
                  </td>
                  <td className="px-4 py-3 text-sm text-gray-700">
                    <input
                      type="checkbox"
                      checked={user.widgets.salesReport}
                      onChange={(e) => handleToggleChange(user.id, 'salesReport', e.target.checked)}
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
