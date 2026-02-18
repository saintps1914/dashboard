'use client';

import { useState, useEffect } from 'react';
import Widget from './Widget';
import { generateSalesReportData, getCurrentDate } from '@/lib/data-generator';

type PeriodType = 'today' | 'yesterday' | 'week' | 'month';

export default function SalesReportWidget() {
  const [activePeriod, setActivePeriod] = useState<PeriodType>('today');
  const [data, setData] = useState({
    calls: 0,
    answered: 0,
    conversations: 0,
    interestedClients: 0,
    dealsClosed: 0,
    totalContractAmount: 0,
    firstPaymentAmount: 0,
  });

  useEffect(() => {
    setData(generateSalesReportData(activePeriod));
  }, [activePeriod]);

  const periods: { id: PeriodType; label: string }[] = [
    { id: 'today', label: 'Today' },
    { id: 'yesterday', label: 'Yesterday' },
    { id: 'week', label: 'Week' },
    { id: 'month', label: 'Month' },
  ];

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 0,
    }).format(amount);
  };

  const Content = () => (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h3 className="text-lg font-semibold text-gray-800 mb-1">
          Sales Managers Daily Report
        </h3>
        <p className="text-sm text-gray-600">{getCurrentDate()}</p>
      </div>

      {/* Period Tabs */}
      <div className="border-b border-gray-200">
        <nav className="-mb-px flex space-x-4">
          {periods.map((period) => (
            <button
              key={period.id}
              onClick={() => setActivePeriod(period.id)}
              className={`py-2 px-4 text-sm font-medium border-b-2 transition ${
                activePeriod === period.id
                  ? 'border-blue-500 text-blue-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
            >
              {period.label}
            </button>
          ))}
        </nav>
      </div>

      {/* Activity Section */}
      <div>
        <h4 className="text-base font-semibold text-gray-800 mb-3">1️⃣ Activity</h4>
        <div className="grid grid-cols-2 gap-4">
          <div className="bg-blue-50 rounded-lg p-4 border border-blue-100">
            <div className="text-sm text-blue-600 mb-1">Calls</div>
            <div className="text-2xl font-bold text-blue-900">{data.calls}</div>
          </div>
          <div className="bg-green-50 rounded-lg p-4 border border-green-100">
            <div className="text-sm text-green-600 mb-1">Answered</div>
            <div className="text-2xl font-bold text-green-900">{data.answered}</div>
          </div>
          <div className="bg-purple-50 rounded-lg p-4 border border-purple-100">
            <div className="text-sm text-purple-600 mb-1">Conversations</div>
            <div className="text-2xl font-bold text-purple-900">{data.conversations}</div>
          </div>
          <div className="bg-orange-50 rounded-lg p-4 border border-orange-100">
            <div className="text-sm text-orange-600 mb-1">Interested Clients</div>
            <div className="text-2xl font-bold text-orange-900">{data.interestedClients}</div>
          </div>
        </div>
      </div>

      {/* Sales Section */}
      <div>
        <h4 className="text-base font-semibold text-gray-800 mb-3">2️⃣ Sales</h4>
        <div className="grid grid-cols-1 gap-4">
          <div className="bg-indigo-50 rounded-lg p-4 border border-indigo-100">
            <div className="text-sm text-indigo-600 mb-1">Deals Closed</div>
            <div className="text-2xl font-bold text-indigo-900">{data.dealsClosed}</div>
          </div>
          <div className="bg-teal-50 rounded-lg p-4 border border-teal-100">
            <div className="text-sm text-teal-600 mb-1">Total Contract Amount</div>
            <div className="text-2xl font-bold text-teal-900">{formatCurrency(data.totalContractAmount)}</div>
          </div>
          <div className="bg-cyan-50 rounded-lg p-4 border border-cyan-100">
            <div className="text-sm text-cyan-600 mb-1">First Payment Amount</div>
            <div className="text-2xl font-bold text-cyan-900">{formatCurrency(data.firstPaymentAmount)}</div>
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <Widget title="Sales Daily Report" expandedContent={<Content />}>
      <Content />
    </Widget>
  );
}

