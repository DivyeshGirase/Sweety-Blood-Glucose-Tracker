import React, { useEffect, useState } from 'react';
import { X, Save, AlertCircle } from 'lucide-react';
import { GLUCOSE_MIN, GLUCOSE_MAX, TIME_SLOTS } from '../utils/constants';
import { getTodayDateString } from '../utils/dateUtils';
import { validateReadingForm } from '../utils/validation';
import { createReadingRequest, updateReadingRequest } from '../services/readingService';
import { getApiErrorMessage } from '../services/api';

export default function ReadingModal({
  open,
  editingReading = null,
  defaultDate = null,
  defaultSlot = 'morning',
  onClose,
  onSaved,
}) {
  const isEditing = Boolean(editingReading);
  const today = getTodayDateString();

  const [form, setForm] = useState({
    reading_date: defaultDate || today,
    time_slot: defaultSlot,
    glucose_value: '',
  });
  const [fieldErrors, setFieldErrors] = useState({});
  const [apiError, setApiError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!open) return;

    if (editingReading) {
      setForm({
        reading_date: editingReading.reading_date,
        time_slot: editingReading.time_slot,
        glucose_value: String(editingReading.glucose_value),
      });
    } else {
      setForm({
        reading_date: defaultDate || today,
        time_slot: defaultSlot || 'morning',
        glucose_value: '',
      });
    }
    setFieldErrors({});
    setApiError('');
  }, [open, editingReading, defaultDate, defaultSlot, today]);

  if (!open) return null;

  function updateField(field, value) {
    setForm((prev) => ({ ...prev, [field]: value }));
    setFieldErrors((prev) => ({ ...prev, [field]: undefined }));
    setApiError('');
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setApiError('');

    const errors = validateReadingForm(form);
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }

    const payload = {
      client_today: getTodayDateString(),
      reading_date: form.reading_date,
      time_slot: form.time_slot,
      glucose_value: Number(String(form.glucose_value).trim()),
    };

    setSubmitting(true);
    try {
      const response = isEditing
        ? await updateReadingRequest(editingReading.id, payload)
        : await createReadingRequest(payload);
      onSaved?.(response.data.reading, response.message);
      onClose?.();
    } catch (err) {
      setApiError(getApiErrorMessage(err, 'Could not save reading. Please try again.'));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="reading-modal-title"
    >
      <div className="w-full max-w-md rounded-2xl border border-slate-100 bg-white p-6 shadow-xl">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h2 id="reading-modal-title" className="text-lg font-semibold text-slate-900">
              {isEditing ? 'Edit glucose reading' : 'Add glucose reading'}
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Up to 4 readings per day, one for each time slot.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            aria-label="Close modal"
            className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-600"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} noValidate className="mt-5 space-y-4">
          {apiError ? (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-3 text-sm text-rose-700"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{apiError}</span>
            </div>
          ) : null}

          <div>
            <label htmlFor="reading_date" className="mb-1.5 block text-sm font-medium text-slate-700">
              Date
            </label>
            <input
              id="reading_date"
              type="date"
              max={today}
              value={form.reading_date}
              onChange={(e) => updateField('reading_date', e.target.value)}
              className={`input-field ${fieldErrors.reading_date ? 'border-rose-300 focus:border-rose-400 focus:ring-rose-100' : ''}`}
            />
            {fieldErrors.reading_date ? (
              <p className="mt-1 text-xs font-medium text-rose-600">{fieldErrors.reading_date}</p>
            ) : null}
          </div>

          <div>
            <label htmlFor="time_slot" className="mb-1.5 block text-sm font-medium text-slate-700">
              Time slot
            </label>
            <select
              id="time_slot"
              value={form.time_slot}
              onChange={(e) => updateField('time_slot', e.target.value)}
              className={`input-field ${fieldErrors.time_slot ? 'border-rose-300 focus:border-rose-400 focus:ring-rose-100' : ''}`}
            >
              {TIME_SLOTS.map((slot) => (
                <option key={slot.value} value={slot.value}>
                  {slot.label}
                </option>
              ))}
            </select>
            {fieldErrors.time_slot ? (
              <p className="mt-1 text-xs font-medium text-rose-600">{fieldErrors.time_slot}</p>
            ) : null}
          </div>

          <div>
            <label htmlFor="glucose_value" className="mb-1.5 block text-sm font-medium text-slate-700">
              Glucose value (mg/dL)
            </label>
            <input
              id="glucose_value"
              type="number"
              inputMode="numeric"
              min={GLUCOSE_MIN}
              max={GLUCOSE_MAX}
              step="1"
              placeholder="e.g., 112"
              value={form.glucose_value}
              onChange={(e) => updateField('glucose_value', e.target.value)}
              className={`input-field ${fieldErrors.glucose_value ? 'border-rose-300 focus:border-rose-400 focus:ring-rose-100' : ''}`}
            />
            {fieldErrors.glucose_value ? (
              <p className="mt-1 text-xs font-medium text-rose-600">{fieldErrors.glucose_value}</p>
            ) : (
              <p className="mt-1 text-xs text-slate-400">
                Enter a whole number between {GLUCOSE_MIN} and {GLUCOSE_MAX} mg/dL.
              </p>
            )}
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-2">
            <button type="button" onClick={onClose} disabled={submitting} className="btn-secondary">
              Cancel
            </button>
            <button type="submit" disabled={submitting} className="btn-primary">
              <Save className="h-4 w-4" />
              {submitting ? 'Saving...' : isEditing ? 'Update reading' : 'Save reading'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
