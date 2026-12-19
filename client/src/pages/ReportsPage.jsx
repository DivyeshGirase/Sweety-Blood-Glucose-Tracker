import React, { useCallback, useEffect, useState } from 'react';
import {
  TrendingUp,
  TrendingDown,
  Activity,
  Hash,
  Calendar,
  BarChart3,
} from 'lucide-react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';
import {
  getDailyReportRequest,
  getMonthToDateReportRequest,
  getPreviousMonthlyReportRequest,
} from '../services/reportService';
import { getApiErrorMessage } from '../services/api';
import { EMPTY_REPORT_MESSAGE, TIME_SLOT_MAP } from '../utils/constants';
import {
  getTodayDateString,
  formatDateRange,
  formatDisplayDate,
  formatShortDate,
} from '../utils/dateUtils';
import StatCard from '../components/StatCard';
import { GlucoseStatusBadge, TimeSlotBadge } from '../components/GlucoseBadge';
import EmptyState from '../components/EmptyState';
import LoadingSpinner from '../components/LoadingSpinner';
import AlertBanner from '../components/AlertBanner';

const REPORT_TABS = [
  { id: 'daily', label: 'Daily Report', description: 'Readings & stats for one day' },
  { id: 'month-to-date', label: 'Month-to-Date', description: '1st of month through selected date' },
  { id: 'monthly', label: 'Previous Month', description: 'Full previous calendar month' },
];

export default function ReportsPage() {
  const today = getTodayDateString();
  const [activeTab, setActiveTab] = useState('daily');
  const [selectedDate, setSelectedDate] = useState(today);
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchReport = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      let res;
      if (activeTab === 'daily') {
        res = await getDailyReportRequest(selectedDate);
      } else if (activeTab === 'month-to-date') {
        res = await getMonthToDateReportRequest(selectedDate);
      } else {
        res = await getPreviousMonthlyReportRequest(selectedDate);
      }
      setReport(res.data);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to load report.'));
      setReport(null);
    } finally {
      setLoading(false);
    }
  }, [activeTab, selectedDate]);

  useEffect(() => {
    fetchReport();
  }, [fetchReport]);

  const isDaily = activeTab === 'daily';
  const hasData = report && report.totalReadings > 0;

  const chartData = hasData
    ? isDaily
      ? report.readings.map((r) => ({
          label: TIME_SLOT_MAP[r.time_slot]?.shortLabel || r.time_slot,
          glucose: r.glucose_value,
        }))
      : report.dailyBreakdown.map((day) => ({
          label: formatShortDate(day.reading_date),
          average: day.average,
          highest: day.highest,
          lowest: day.lowest,
        }))
    : [];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">Reports</h1>
          <p className="mt-1 text-sm text-slate-500">
            Analyze your daily, month-to-date, and previous calendar month glucose trends.
          </p>
        </div>

        <div className="w-full sm:w-56">
          <label htmlFor="report-date" className="mb-1 flex items-center gap-1.5 text-xs font-medium text-slate-600">
            <Calendar className="h-3.5 w-3.5" />
            Reference date
          </label>
          <input
            id="report-date"
            type="date"
            max={today}
            value={selectedDate}
            onChange={(e) => {
              if (e.target.value) {
                setSelectedDate(e.target.value);
              }
            }}
            className="input-field py-2"
          />
        </div>
      </div>

      {/* Report Type Tabs */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3" role="tablist" aria-label="Report types">
        {REPORT_TABS.map((tab) => {
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => setActiveTab(tab.id)}
              className={`rounded-2xl border p-4 text-left transition ${
                isActive
                  ? 'border-violet-200 bg-gradient-to-br from-pink-50 to-violet-50 shadow-soft'
                  : 'border-slate-100 bg-white hover:border-violet-100 hover:bg-slate-50/70'
              }`}
            >
              <p className={`text-sm font-semibold ${isActive ? 'text-violet-700' : 'text-slate-800'}`}>
                {tab.label}
              </p>
              <p className="mt-0.5 text-xs text-slate-500">{tab.description}</p>
            </button>
          );
        })}
      </div>

      {error ? <AlertBanner type="error" message={error} onDismiss={() => setError('')} /> : null}

      {loading ? (
        <LoadingSpinner label="Calculating report from database..." />
      ) : report ? (
        <>
          {/* Active Range Pill */}
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-violet-100 bg-white/80 px-5 py-3.5 shadow-card">
            <div className="flex items-center gap-2 text-sm text-slate-700">
              <BarChart3 className="h-4 w-4 text-pink-500" />
              <span className="font-medium">Reporting period:</span>
              <span className="font-semibold text-violet-700">
                {formatDateRange(report.startDate, report.endDate)}
              </span>
            </div>
            <span className="rounded-full bg-violet-50 px-3 py-1 text-xs font-medium text-violet-700">
              Inclusive date range
            </span>
          </div>

          {/* Summary KPI Cards */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard
              label="Highest Reading"
              value={report.highest}
              unit="mg/dL"
              subtitle={hasData ? 'Maximum in period' : 'No data'}
              icon={TrendingUp}
              tone="rose"
            />
            <StatCard
              label="Lowest Reading"
              value={report.lowest}
              unit="mg/dL"
              subtitle={hasData ? 'Minimum in period' : 'No data'}
              icon={TrendingDown}
              tone="sky"
            />
            <StatCard
              label="Average Reading"
              value={report.average !== null ? report.average.toFixed(1) : null}
              unit="mg/dL"
              subtitle={hasData ? 'Rounded to 1 decimal place' : 'No data'}
              icon={Activity}
              tone="lavender"
            />
            <StatCard
              label="Total Readings"
              value={report.totalReadings}
              subtitle={hasData ? 'Readings included' : 'No readings recorded'}
              icon={Hash}
              tone="pink"
            />
          </div>

          {!hasData ? (
            <div className="card p-6">
              <EmptyState
                icon={BarChart3}
                title="No readings for this period"
                description={report.emptyMessage || EMPTY_REPORT_MESSAGE}
              />
            </div>
          ) : (
            <>
              {/* Recharts Trend Chart */}
              <section className="card p-5 sm:p-6">
                <div className="mb-4">
                  <h2 className="text-base font-semibold text-slate-900">
                    {isDaily ? 'Glucose Across Time Slots' : 'Daily Glucose Trend'}
                  </h2>
                  <p className="text-xs text-slate-500">
                    {isDaily
                      ? 'Individual blood glucose readings logged on the selected date (mg/dL).'
                      : 'Daily average, highest, and lowest readings across the selected period (mg/dL).'}
                  </p>
                </div>

                <div className="h-72 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={chartData} margin={{ top: 10, right: 20, left: 0, bottom: 5 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                      <XAxis dataKey="label" tick={{ fill: '#64748B', fontSize: 12 }} />
                      <YAxis
                        domain={['dataMin - 10', 'dataMax + 10']}
                        tick={{ fill: '#64748B', fontSize: 12 }}
                        unit=""
                      />
                      <Tooltip
                        contentStyle={{
                          borderRadius: '12px',
                          border: '1px solid #EDE9FE',
                          boxShadow: '0 4px 16px rgba(15, 23, 42, 0.08)',
                          fontSize: '12px',
                        }}
                      />
                      <Legend wrapperStyle={{ fontSize: '12px' }} />
                      {isDaily ? (
                        <Line
                          type="monotone"
                          dataKey="glucose"
                          name="Glucose (mg/dL)"
                          stroke="#8B5CF6"
                          strokeWidth={3}
                          dot={{ r: 5, fill: '#EC4899', strokeWidth: 2, stroke: '#fff' }}
                          activeDot={{ r: 7 }}
                        />
                      ) : (
                        <>
                          <Line
                            type="monotone"
                            dataKey="average"
                            name="Average"
                            stroke="#8B5CF6"
                            strokeWidth={3}
                            dot={{ r: 4, fill: '#8B5CF6' }}
                          />
                          <Line
                            type="monotone"
                            dataKey="highest"
                            name="Highest"
                            stroke="#EC4899"
                            strokeWidth={2}
                            strokeDasharray="4 4"
                            dot={{ r: 3, fill: '#EC4899' }}
                          />
                          <Line
                            type="monotone"
                            dataKey="lowest"
                            name="Lowest"
                            stroke="#0EA5E9"
                            strokeWidth={2}
                            strokeDasharray="4 4"
                            dot={{ r: 3, fill: '#0EA5E9' }}
                          />
                        </>
                      )}
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </section>

              {/* Individual Readings Table */}
              <section className="card overflow-hidden">
                <div className="border-b border-slate-100 px-5 py-4 sm:px-6">
                  <h2 className="text-base font-semibold text-slate-900">
                    {isDaily ? 'Daily Reading Details' : 'Readings Included in Report'}
                  </h2>
                  <p className="text-xs text-slate-500">
                    Showing all {report.totalReadings}{' '}
                    {report.totalReadings === 1 ? 'reading' : 'readings'} in this period.
                  </p>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[560px] text-left text-sm">
                    <thead className="border-b border-slate-100 bg-slate-50/70">
                      <tr className="text-xs font-medium uppercase tracking-wide text-slate-500">
                        <th className="px-5 py-3">Date</th>
                        <th className="px-5 py-3">Time Slot</th>
                        <th className="px-5 py-3">Glucose Value</th>
                        <th className="px-5 py-3">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {report.readings.map((reading) => (
                        <tr key={reading.id} className="transition hover:bg-slate-50/60">
                          <td className="px-5 py-3.5 font-medium text-slate-700">
                            {formatDisplayDate(reading.reading_date)}
                          </td>
                          <td className="px-5 py-3.5">
                            <TimeSlotBadge slot={reading.time_slot} />
                          </td>
                          <td className="px-5 py-3.5">
                            <span className="font-semibold text-slate-900">
                              {reading.glucose_value}
                            </span>{' '}
                            <span className="text-xs text-slate-400">mg/dL</span>
                          </td>
                          <td className="px-5 py-3.5">
                            <GlucoseStatusBadge value={reading.glucose_value} />
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>
            </>
          )}
        </>
      ) : null}
    </div>
  );
}
