import React, { useCallback, useEffect, useState } from 'react';
import { Plus, Filter, Pencil, Trash2, Calendar, List, Layers } from 'lucide-react';
import { getReadingsRequest, deleteReadingRequest } from '../services/readingService';
import { getApiErrorMessage } from '../services/api';
import { TIME_SLOTS } from '../utils/constants';
import { formatDisplayDate, getTodayDateString } from '../utils/dateUtils';
import { GlucoseStatusBadge, TimeSlotBadge } from '../components/GlucoseBadge';
import EmptyState from '../components/EmptyState';
import LoadingSpinner from '../components/LoadingSpinner';
import AlertBanner from '../components/AlertBanner';
import ReadingModal from '../components/ReadingModal';
import ConfirmDialog from '../components/ConfirmDialog';

export default function ReadingsPage() {
  const today = getTodayDateString();

  const [readings, setReadings] = useState([]);
  const [groupedByDay, setGroupedByDay] = useState([]);
  const [loading, setLoading] = useState(true);
  const [banner, setBanner] = useState(null);

  const [dateFilter, setDateFilter] = useState('');
  const [slotFilter, setSlotFilter] = useState('');
  const [viewMode, setViewMode] = useState('grouped'); // 'grouped' | 'table'

  const [modalOpen, setModalOpen] = useState(false);
  const [editingReading, setEditingReading] = useState(null);
  const [deletingTarget, setDeletingTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadReadings = useCallback(async () => {
    setLoading(true);
    try {
      const res = await getReadingsRequest({
        date: dateFilter || undefined,
        time_slot: slotFilter || undefined,
      });
      setReadings(res.data.readings || []);
      setGroupedByDay(res.data.groupedByDay || []);
    } catch (err) {
      setBanner({ type: 'error', message: getApiErrorMessage(err, 'Failed to load readings.') });
    } finally {
      setLoading(false);
    }
  }, [dateFilter, slotFilter]);

  useEffect(() => {
    loadReadings();
  }, [loadReadings]);

  function openAddModal() {
    setEditingReading(null);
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
      await loadReadings();
    } catch (err) {
      setBanner({ type: 'error', message: getApiErrorMessage(err, 'Failed to delete reading.') });
    } finally {
      setDeleting(false);
    }
  }

  const hasActiveFilters = Boolean(dateFilter || slotFilter);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            Reading History
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Browse, filter, edit, or remove your saved blood glucose readings.
          </p>
        </div>
        <button type="button" onClick={openAddModal} className="btn-primary self-start sm:self-auto">
          <Plus className="h-4 w-4" />
          Add Reading
        </button>
      </div>

      {banner ? (
        <AlertBanner type={banner.type} message={banner.message} onDismiss={() => setBanner(null)} />
      ) : null}

      {/* Filter & View Bar */}
      <div className="card p-4 sm:p-5">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div className="grid flex-1 grid-cols-1 gap-3 sm:grid-cols-3">
            <div>
              <label htmlFor="filter-date" className="mb-1 flex items-center gap-1.5 text-xs font-medium text-slate-600">
                <Calendar className="h-3.5 w-3.5" />
                Filter by date
              </label>
              <input
                id="filter-date"
                type="date"
                max={today}
                value={dateFilter}
                onChange={(e) => setDateFilter(e.target.value)}
                className="input-field py-2"
              />
            </div>

            <div>
              <label htmlFor="filter-slot" className="mb-1 flex items-center gap-1.5 text-xs font-medium text-slate-600">
                <Filter className="h-3.5 w-3.5" />
                Time slot
              </label>
              <select
                id="filter-slot"
                value={slotFilter}
                onChange={(e) => setSlotFilter(e.target.value)}
                className="input-field py-2"
              >
                <option value="">All slots</option>
                {TIME_SLOTS.map((slot) => (
                  <option key={slot.value} value={slot.value}>
                    {slot.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-end">
              {hasActiveFilters ? (
                <button
                  type="button"
                  onClick={() => {
                    setDateFilter('');
                    setSlotFilter('');
                  }}
                  className="btn-secondary w-full py-2 sm:w-auto"
                >
                  Clear filters
                </button>
              ) : (
                <p className="pb-2.5 text-xs text-slate-400">
                  {readings.length} {readings.length === 1 ? 'reading' : 'readings'} total
                </p>
              )}
            </div>
          </div>

          <div className="inline-flex self-start rounded-xl border border-slate-200 bg-slate-50 p-1">
            <button
              type="button"
              onClick={() => setViewMode('grouped')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                viewMode === 'grouped'
                  ? 'bg-white text-violet-700 shadow-sm'
                  : 'text-slate-500 hover:text-slate-700'
              }`}
            >
              <Layers className="h-3.5 w-3.5" />
              By Day
            </button>
            <button
              type="button"
              onClick={() => setViewMode('table')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                viewMode === 'table'
                  ? 'bg-white text-violet-700 shadow-sm'
                  : 'text-slate-500 hover:text-slate-700'
              }`}
            >
              <List className="h-3.5 w-3.5" />
              Table
            </button>
          </div>
        </div>
      </div>

      {/* Readings Content */}
      {loading ? (
        <LoadingSpinner label="Loading readings..." />
      ) : readings.length === 0 ? (
        <div className="card p-6">
          <EmptyState
            title={hasActiveFilters ? 'No matching readings' : 'No readings yet'}
            description={
              hasActiveFilters
                ? 'Try clearing or adjusting your date and time slot filters.'
                : 'Start tracking your blood glucose by adding your first reading.'
            }
            actionLabel={hasActiveFilters ? 'Clear Filters' : 'Add Reading'}
            onAction={() => {
              if (hasActiveFilters) {
                setDateFilter('');
                setSlotFilter('');
              } else {
                openAddModal();
              }
            }}
          />
        </div>
      ) : viewMode === 'grouped' ? (
        <div className="space-y-4">
          {groupedByDay.map((group) => {
            const avg = (
              group.readings.reduce((sum, r) => sum + r.glucose_value, 0) / group.readings.length
            ).toFixed(1);

            return (
              <section key={group.date} className="card overflow-hidden">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 bg-gradient-to-r from-pink-50/50 to-violet-50/50 px-5 py-3.5">
                  <h2 className="text-sm font-semibold text-slate-900">
                    {formatDisplayDate(group.date)}
                  </h2>
                  <div className="flex items-center gap-3 text-xs text-slate-600">
                    <span>
                      <strong className="text-slate-800">{group.count}</strong> / 4 logged
                    </span>
                    <span className="h-3 w-px bg-slate-200" />
                    <span>
                      Avg: <strong className="text-violet-700">{avg}</strong> mg/dL
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-3 p-5 sm:grid-cols-2 lg:grid-cols-4">
                  {group.readings.map((reading) => (
                    <div
                      key={reading.id}
                      className="flex flex-col justify-between rounded-xl border border-slate-100 bg-white p-4 shadow-card transition hover:border-violet-200"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <TimeSlotBadge slot={reading.time_slot} />
                        <div className="flex items-center gap-0.5">
                          <button
                            type="button"
                            onClick={() => openEditModal(reading)}
                            aria-label="Edit reading"
                            className="rounded-lg p-1 text-slate-400 hover:bg-violet-50 hover:text-violet-600"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeletingTarget(reading)}
                            aria-label="Delete reading"
                            className="rounded-lg p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                      <div className="mt-3 flex items-baseline gap-1.5">
                        <span className="text-2xl font-bold text-slate-900">{reading.glucose_value}</span>
                        <span className="text-xs text-slate-400">mg/dL</span>
                      </div>
                      <div className="mt-2">
                        <GlucoseStatusBadge value={reading.glucose_value} />
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            );
          })}
        </div>
      ) : (
        <div className="card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[600px] text-left text-sm">
              <thead className="border-b border-slate-100 bg-slate-50/70">
                <tr className="text-xs font-medium uppercase tracking-wide text-slate-500">
                  <th className="px-5 py-3.5">Date</th>
                  <th className="px-5 py-3.5">Time Slot</th>
                  <th className="px-5 py-3.5">Glucose Value</th>
                  <th className="px-5 py-3.5">Status</th>
                  <th className="px-5 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {readings.map((reading) => (
                  <tr key={reading.id} className="transition hover:bg-slate-50/60">
                    <td className="px-5 py-3.5 font-medium text-slate-700">
                      {formatDisplayDate(reading.reading_date)}
                    </td>
                    <td className="px-5 py-3.5">
                      <TimeSlotBadge slot={reading.time_slot} />
                    </td>
                    <td className="px-5 py-3.5">
                      <span className="font-semibold text-slate-900">{reading.glucose_value}</span>{' '}
                      <span className="text-xs text-slate-400">mg/dL</span>
                    </td>
                    <td className="px-5 py-3.5">
                      <GlucoseStatusBadge value={reading.glucose_value} />
                    </td>
                    <td className="px-5 py-3.5 text-right">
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
        </div>
      )}

      <ReadingModal
        open={modalOpen}
        editingReading={editingReading}
        defaultDate={dateFilter || today}
        onClose={() => setModalOpen(false)}
        onSaved={(_, message) => {
          setBanner({ type: 'success', message: message || 'Reading saved successfully.' });
          loadReadings();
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
