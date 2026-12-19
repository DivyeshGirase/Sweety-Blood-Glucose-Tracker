import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Plus,
  TrendingUp,
  TrendingDown,
  Activity,
  ClipboardCheck,
  ArrowRight,
  BarChart3,
  Pencil,
  Trash2,
} from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { getReadingsRequest, deleteReadingRequest } from '../services/readingService';
import { getDailyReportRequest } from '../services/reportService';
import { getApiErrorMessage } from '../services/api';
import { TIME_SLOTS, MAX_READINGS_PER_DAY } from '../utils/constants';
import { getTodayDateString, formatDisplayDate } from '../utils/dateUtils';
import StatCard from '../components/StatCard';
import { GlucoseStatusBadge, TimeSlotBadge } from '../components/GlucoseBadge';
import EmptyState from '../components/EmptyState';
import LoadingSpinner from '../components/LoadingSpinner';
import AlertBanner from '../components/AlertBanner';
import ReadingModal from '../components/ReadingModal';
import ConfirmDialog from '../components/ConfirmDialog';

export default function DashboardPage() {
  const { user } = useAuth();
  const today = getTodayDateString();

  const [todaySummary, setTodaySummary] = useState({
    highest: null,
    lowest: null,
    average: null,
    totalReadings: 0,
  });
  const [todayReadings, setTodayReadings] = useState([]);
  const [recentReadings, setRecentReadings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [banner, setBanner] = useState(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingReading, setEditingReading] = useState(null);
  const [defaultSlot, setDefaultSlot] = useState('morning');

  const [deletingTarget, setDeletingTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    try {
      const [dailyReportRes, allRes] = await Promise.all([
        getDailyReportRequest(today),
        getReadingsRequest(),
      ]);
      const reportData = dailyReportRes.data;
      setTodaySummary({
        highest: reportData.highest,
        lowest: reportData.lowest,
        average: reportData.average,
        totalReadings: reportData.totalReadings,
      });
      setTodayReadings(reportData.readings || []);
      setRecentReadings((allRes.data.readings || []).slice(0, 6));
    } catch (err) {
      setBanner({ type: 'error', message: getApiErrorMessage(err, 'Failed to load dashboard data.') });
    } finally {
      setLoading(false);
    }
  }, [today]);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const summary = {
    highest: todaySummary.highest,
    lowest: todaySummary.lowest,
    average: todaySummary.average,
    total: todaySummary.totalReadings,
  };
  const usedSlotsMap = new Map(todayReadings.map((r) => [r.time_slot, r]));
  const nextAvailableSlot = TIME_SLOTS.find((slot) => !usedSlotsMap.has(slot.value))?.value || 'morning';

  function openAddModal(slot = nextAvailableSlot) {
    setEditingReading(null);
    setDefaultSlot(slot);
    setModalOpen(true);
  }

  function openEditModal(reading) {
    setEditingReading(reading);
    setModalOpen(true);
  }

  async function handleConfirmDelete() {
    if (!deletingTarget) return;
    setDeleting(true);
    try {
      const res = await deleteReadingRequest(deletingTarget.id);
      setBanner({ type: 'success', message: res.message || 'Reading deleted successfully.' });
      setDeletingTarget(null);
      await loadDashboard();
    } catch (err) {
      setBanner({ type: 'error', message: getApiErrorMessage(err, 'Failed to delete reading.') });
    } finally {
      setDeleting(false);
    }
  }

  const firstName = (user?.name || 'there').split(' ')[0];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            Hello, {firstName}
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Here is your glucose summary for <span className="font-medium text-slate-700">{formatDisplayDate(today)}</span>.
          </p>
        </div>
        <button type="button" onClick={() => openAddModal()} className="btn-primary self-start sm:self-auto">
          <Plus className="h-4 w-4" />
          Quick Add Reading
        </button>
      </div>

      {banner ? (
        <AlertBanner type={banner.type} message={banner.message} onDismiss={() => setBanner(null)} />
      ) : null}

      {loading ? (
        <LoadingSpinner label="Loading your dashboard..." />
      ) : (
        <>
          {/* Today's Summary Cards */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard
              label="Today's Highest"
              value={summary.highest}
              unit="mg/dL"
              subtitle={summary.total ? 'Peak reading today' : 'No readings yet'}
              icon={TrendingUp}
              tone="rose"
            />
            <StatCard
              label="Today's Lowest"
              value={summary.lowest}
              unit="mg/dL"
              subtitle={summary.total ? 'Lowest reading today' : 'No readings yet'}
              icon={TrendingDown}
              tone="sky"
            />
            <StatCard
              label="Today's Average"
              value={summary.average !== null ? summary.average.toFixed(1) : null}
              unit="mg/dL"
              subtitle={summary.total ? 'Rounded to 1 decimal' : 'No readings yet'}
              icon={Activity}
              tone="lavender"
            />
            <StatCard
              label="Readings Today"
              value={`${summary.total} / ${MAX_READINGS_PER_DAY}`}
              subtitle={
                summary.total >= MAX_READINGS_PER_DAY
                  ? 'All daily slots completed'
                  : `${MAX_READINGS_PER_DAY - summary.total} slot(s) remaining`
              }
              icon={ClipboardCheck}
              tone="pink"
            />
          </div>

          {/* Today's 4 Time Slots */}
          <div className="card p-5 sm:p-6">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="text-base font-semibold text-slate-900">Today&apos;s Daily Check-ins</h2>
                <p className="text-xs text-slate-500">Tap any open slot to log a reading quickly.</p>
              </div>
              <Link
                to="/reports"
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-violet-600 hover:text-violet-700"
              >
                <BarChart3 className="h-4 w-4" />
                View Reports
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>

            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {TIME_SLOTS.map((slot) => {
                const reading = usedSlotsMap.get(slot.value);
                return reading ? (
                  <div
                    key={slot.value}
                    className="rounded-xl border border-violet-100 bg-gradient-to-br from-white to-violet-50/40 p-4"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-medium text-slate-500">{slot.label}</span>
                      <button
                        type="button"
                        onClick={() => openEditModal(reading)}
                        aria-label={`Edit ${slot.label} reading`}
                        className="rounded-lg p-1 text-slate-400 transition hover:bg-white hover:text-violet-600"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                    </div>
                    <div className="mt-2 flex items-baseline gap-1">
                      <span className="text-2xl font-bold text-slate-900">{reading.glucose_value}</span>
                      <span className="text-xs text-slate-400">mg/dL</span>
                    </div>
                    <div className="mt-2">
                      <GlucoseStatusBadge value={reading.glucose_value} />
                    </div>
                  </div>
                ) : (
                  <button
                    key={slot.value}
                    type="button"
                    onClick={() => openAddModal(slot.value)}
                    className="flex flex-col items-start justify-between rounded-xl border border-dashed border-slate-200 bg-slate-50/50 p-4 text-left transition hover:border-pink-300 hover:bg-pink-50/40"
                  >
                    <span className="text-xs font-medium text-slate-500">{slot.label}</span>
                    <span className="mt-3 inline-flex items-center gap-1.5 text-sm font-semibold text-pink-600">
                      <Plus className="h-4 w-4" />
                      Add reading
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Recent Readings */}
          <div className="card p-5 sm:p-6">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-semibold text-slate-900">Recent Readings</h2>
                <p className="text-xs text-slate-500">Your latest logged entries across all days.</p>
              </div>
              <Link
                to="/readings"
                className="inline-flex items-center gap-1 text-sm font-semibold text-violet-600 hover:text-violet-700"
              >
                See all
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>

            {recentReadings.length === 0 ? (
              <div className="mt-4">
                <EmptyState
                  title="No readings logged yet"
                  description="Add your first blood glucose reading to begin tracking daily summaries and trends."
                  actionLabel="Add First Reading"
                  onAction={() => openAddModal()}
                />
              </div>
            ) : (
              <div className="mt-4 overflow-x-auto">
                <table className="w-full min-w-[560px] text-left text-sm">
                  <thead>
                    <tr className="border-b border-slate-100 text-xs font-medium uppercase tracking-wide text-slate-400">
                      <th className="pb-3 pr-4">Date</th>
                      <th className="pb-3 pr-4">Time Slot</th>
                      <th className="pb-3 pr-4">Glucose</th>
                      <th className="pb-3 pr-4">Status</th>
                      <th className="pb-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {recentReadings.map((reading) => (
                      <tr key={reading.id} className="transition hover:bg-slate-50/60">
                        <td className="py-3.5 pr-4 font-medium text-slate-700">
                          {formatDisplayDate(reading.reading_date)}
                        </td>
                        <td className="py-3.5 pr-4">
                          <TimeSlotBadge slot={reading.time_slot} />
                        </td>
                        <td className="py-3.5 pr-4">
                          <span className="font-semibold text-slate-900">{reading.glucose_value}</span>{' '}
                          <span className="text-xs text-slate-400">mg/dL</span>
                        </td>
                        <td className="py-3.5 pr-4">
                          <GlucoseStatusBadge value={reading.glucose_value} />
                        </td>
                        <td className="py-3.5 text-right">
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => openEditModal(reading)}
                              aria-label="Edit reading"
                              className="rounded-lg p-1.5 text-slate-400 transition hover:bg-violet-50 hover:text-violet-600"
                            >
                              <Pencil className="h-4 w-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setDeletingTarget(reading)}
                              aria-label="Delete reading"
                              className="rounded-lg p-1.5 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      )}

      <ReadingModal
        open={modalOpen}
        editingReading={editingReading}
        defaultDate={today}
        defaultSlot={defaultSlot}
        onClose={() => setModalOpen(false)}
        onSaved={(_, message) => {
          setBanner({ type: 'success', message: message || 'Reading saved successfully.' });
          loadDashboard();
        }}
      />

      <ConfirmDialog
        open={Boolean(deletingTarget)}
        title="Delete this reading?"
        description={
          deletingTarget
            ? `Remove the ${deletingTarget.glucose_value} mg/dL reading logged for ${formatDisplayDate(deletingTarget.reading_date)}?`
            : ''
        }
        loading={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeletingTarget(null)}
      />
    </div>
  );
}
