'use client';

import { useEffect, useState, type FormEvent, type ReactNode } from 'react';
import { useRouter } from 'next/navigation';
import { api, ApiError } from '@/lib/api';
import { useAuth } from '@/hooks/useAuth';
import ImageUploader from '@/components/ImageUploader';
import MatchResultsModal from '@/components/MatchResultsModal';
import Select, { toOptions } from '@/components/Select';
import { buttonClass, cardClass, inputClass, noticeClass, tabClass, tabsClass } from '@/lib/ui';
import type { CreateItemResponse, ItemMeta, ItemType } from '@/types';

function nowLocalInput(): string {
  const d = new Date();
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
  return d.toISOString().slice(0, 16);
}

function Field({
  label,
  htmlFor,
  hint,
  error,
  children,
}: {
  label: string;
  htmlFor?: string;
  hint?: string;
  error?: string;
  children: ReactNode;
}) {
  return (
    <div>
      <label htmlFor={htmlFor} className="mb-1 block text-sm font-medium">
        {label}
      </label>
      {children}
      {error ? (
        <p role="alert" className="mt-1 text-xs text-danger-ink">
          {error}
        </p>
      ) : (
        hint && <p className="mt-1 text-xs text-ink-faint">{hint}</p>
      )}
    </div>
  );
}

type FieldErrors = { category?: string; campusZone?: string; custodyLocation?: string };

export default function ReportForm({ initialType }: { initialType: ItemType }) {
  const router = useRouter();
  const { user, loading } = useAuth();

  const [meta, setMeta] = useState<ItemMeta | null>(null);
  const [type, setType] = useState<ItemType>(initialType);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('');
  const [description, setDescription] = useState('');
  const [campusZone, setCampusZone] = useState('');
  const [custodyLocation, setCustodyLocation] = useState('');
  const [eventDate, setEventDate] = useState(nowLocalInput);
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [secretPrompt, setSecretPrompt] = useState('');
  const [secretAnswer, setSecretAnswer] = useState('');
  const [uploading, setUploading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [result, setResult] = useState<CreateItemResponse | null>(null);

  useEffect(() => {
    if (!loading && !user) router.replace('/login');
  }, [loading, user, router]);

  useEffect(() => {
    if (!user) return;
    api<ItemMeta>('/items/meta')
      .then(setMeta)
      .catch(() => setError('Could not load form options. Please refresh the page.'));
  }, [user]);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);

    const isFound = type === 'FOUND';

    // The dropdowns are custom controls, so the browser's "required" check does not cover them
    const errors: FieldErrors = {};
    if (!category) errors.category = 'Choose a category.';
    if (!campusZone) {
      errors.campusZone = isFound ? 'Choose where you found it.' : 'Choose where you lost it.';
    }
    if (isFound && !custodyLocation) errors.custodyLocation = 'Choose a drop-off point.';
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      const firstId = errors.category ? 'category' : errors.campusZone ? 'zone' : 'custody';
      document.getElementById(firstId)?.focus();
      return;
    }
    setFieldErrors({});

    const prompt = secretPrompt.trim();
    const answer = secretAnswer.trim();

    if (isFound && Boolean(prompt) !== Boolean(answer)) {
      setError('Provide both the verification question and its answer, or leave both empty.');
      return;
    }

    const body: Record<string, unknown> = {
      type,
      title: title.trim(),
      category,
      description: description.trim(),
      campusZone,
      eventDate: new Date(eventDate).toISOString(),
    };
    if (imageUrl) body.imageUrl = imageUrl;
    if (isFound) {
      body.custodyLocation = custodyLocation;
      if (prompt && answer) {
        body.secretPrompt = prompt;
        body.secretAnswer = answer;
      }
    }

    setSubmitting(true);
    try {
      setResult(await api<CreateItemResponse>('/items', { method: 'POST', body }));
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Something went wrong');
    } finally {
      setSubmitting(false);
    }
  }

  if (loading || !user || !meta) {
    return (
      <main className="mx-auto max-w-md px-4 py-10 text-ink-muted">{error ?? 'Loading…'}</main>
    );
  }

  const isFound = type === 'FOUND';

  return (
    <>
      <main className="mx-auto max-w-md px-4 py-8">
        <h1 className="mb-4 text-2xl font-bold">Report an item</h1>

        <div className={`mb-6 ${tabsClass}`} role="group" aria-label="Report type">
          {(['LOST', 'FOUND'] as const).map((t) => (
            <button
              key={t}
              type="button"
              aria-pressed={type === t}
              onClick={() => {
                setType(t);
                setFieldErrors({});
              }}
              className={tabClass(type === t)}
            >
              {t === 'LOST' ? 'I lost something' : 'I found something'}
            </button>
          ))}
        </div>

        {error && (
          <p role="alert" className={`mb-4 ${noticeClass('danger')}`}>
            {error}
          </p>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <Field label="What is it?" htmlFor="title">
            <input
              id="title"
              required
              minLength={3}
              maxLength={100}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Black Dell laptop charger"
              className={inputClass}
            />
          </Field>

          <Field label="Category" htmlFor="category" error={fieldErrors.category}>
            <Select
              id="category"
              value={category}
              onChange={(v) => {
                setCategory(v);
                setFieldErrors((prev) => ({ ...prev, category: undefined }));
              }}
              options={toOptions(meta.categories)}
              placeholder="Select a category"
              invalid={Boolean(fieldErrors.category)}
            />
          </Field>

          <Field
            label="Description"
            htmlFor="description"
            hint="Colour, brand, size, marks. More detail gives better matches."
          >
            <textarea
              id="description"
              required
              minLength={10}
              maxLength={1000}
              rows={4}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className={inputClass}
            />
          </Field>

          <Field
            label={isFound ? 'Where did you find it?' : 'Where did you lose it?'}
            htmlFor="zone"
            error={fieldErrors.campusZone}
          >
            <Select
              id="zone"
              value={campusZone}
              onChange={(v) => {
                setCampusZone(v);
                setFieldErrors((prev) => ({ ...prev, campusZone: undefined }));
              }}
              options={toOptions(meta.campusZones)}
              placeholder="Select a location"
              invalid={Boolean(fieldErrors.campusZone)}
            />
          </Field>

          <Field label={isFound ? 'When did you find it?' : 'When did you lose it?'} htmlFor="date">
            <input
              id="date"
              type="datetime-local"
              required
              max={nowLocalInput()}
              value={eventDate}
              onChange={(e) => setEventDate(e.target.value)}
              className={inputClass}
            />
          </Field>

          <Field label="Photo">
            <ImageUploader
              value={imageUrl}
              onChange={setImageUrl}
              onUploadingChange={setUploading}
            />
          </Field>

          {isFound && (
            <>
              <Field
                label="Where did you hand it in?"
                htmlFor="custody"
                hint="Please hand found items to a desk rather than meeting the owner directly."
                error={fieldErrors.custodyLocation}
              >
                <Select
                  id="custody"
                  value={custodyLocation}
                  onChange={(v) => {
                    setCustodyLocation(v);
                    setFieldErrors((prev) => ({ ...prev, custodyLocation: undefined }));
                  }}
                  options={toOptions(meta.custodyLocations)}
                  placeholder="Select a drop-off point"
                  invalid={Boolean(fieldErrors.custodyLocation)}
                />
              </Field>

              <div className={`${cardClass} space-y-4 p-4`}>
                <p className="text-sm text-ink-muted">
                  <strong className="text-ink">Verification question (recommended).</strong> Ask
                  something only the owner would know. Keep the answer out of the description and
                  photo.
                </p>
                <Field label="Question" htmlFor="prompt">
                  <input
                    id="prompt"
                    maxLength={200}
                    value={secretPrompt}
                    onChange={(e) => setSecretPrompt(e.target.value)}
                    placeholder="e.g. What sticker is on the back?"
                    className={inputClass}
                  />
                </Field>
                <Field label="Answer" htmlFor="answer">
                  <input
                    id="answer"
                    maxLength={100}
                    value={secretAnswer}
                    onChange={(e) => setSecretAnswer(e.target.value)}
                    className={inputClass}
                  />
                </Field>
              </div>
            </>
          )}

          <button
            type="submit"
            disabled={submitting || uploading}
            className={buttonClass('primary', { block: true })}
          >
            {submitting ? 'Submitting…' : uploading ? 'Uploading photo…' : 'Submit report'}
          </button>
        </form>
      </main>

      {result && (
        <MatchResultsModal
          item={result.item}
          matches={result.matches}
          onDone={() => router.push('/')}
        />
      )}
    </>
  );
}