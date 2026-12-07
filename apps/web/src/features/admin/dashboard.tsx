'use client';

import Link from 'next/link';
import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  APPLICATION_STATUSES,
  getPack,
  type ApplicationStatus,
  type PackId,
} from '@visago/shared-types';
import { getAdminSession } from '@/lib/admin-auth';
import type {
  AdminApplicationListItem,
  AdminFilters,
  AdminStatusCounters,
} from '@/lib/admin-types';
import { adminApiClient } from '@/lib/api-client';
import { MOCK_ADVISORS } from '@/lib/mock/admin-data';
import { useMessages } from '@/lib/use-messages';

const PAGE_SIZE = 10;

function emptyCounters(): Record<ApplicationStatus, number> {
  return APPLICATION_STATUSES.reduce<Record<ApplicationStatus, number>>(
    (acc, status) => {
      acc[status] = 0;
      return acc;
    },
    {} as Record<ApplicationStatus, number>,
  );
}

function statusPillClass(status: ApplicationStatus): string {
  if (status === 'COMPLETED') return 'status-pill status-done';
  if (status === 'ACTION_REQUIRED' || status === 'CLOSED') return 'status-pill status-action';
  return 'status-pill';
}

function verdictClass(verdict: AdminApplicationListItem['aiVerdict']): string {
  if (verdict === 'PROBLEM') return 'admin-verdict admin-verdict-problem';
  if (verdict === 'WARNING') return 'admin-verdict admin-verdict-warning';
  if (verdict === 'OK') return 'admin-verdict admin-verdict-ok';
  return 'admin-verdict';
}

export function AdminDashboard() {
  const { locale, messages } = useMessages();
  const copy = messages.admin.dashboard;
  const statusLabels = messages.admin.statuses;
  const verdicts = messages.admin.verdicts;
  const [status, setStatus] = useState<ApplicationStatus | ''>('');
  const [packId, setPackId] = useState<PackId | ''>('');
  const [advisorId, setAdvisorId] = useState('');
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [assignedToMe, setAssignedToMe] = useState(false);
  const [sort, setSort] = useState<'date_desc' | 'date_asc'>('date_desc');
  const [items, setItems] = useState<readonly AdminApplicationListItem[]>([]);
  const [counters, setCounters] = useState<AdminStatusCounters>(emptyCounters());
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState('');

  const session = useMemo(() => getAdminSession(), []);
  const isAdvisor = session?.role === 'ADVISOR';

  const readFilter = useCallback(
    (cursor: string | null): AdminFilters => ({
      status: status || undefined,
      packId: packId || undefined,
      advisorId: advisorId || undefined,
      search: search || undefined,
      from: from || undefined,
      to: to || undefined,
      assignedToMe: assignedToMe || undefined,
      sort,
      cursor: cursor ?? undefined,
      limit: PAGE_SIZE,
    }),
    [status, packId, advisorId, search, from, to, assignedToMe, sort],
  );

  const loadPage = useCallback(
    async (cursor: string | null, replace: boolean) => {
      const actor = getAdminSession();
      if (!actor) return;
      setError('');
      if (replace) setLoading(true);
      else setLoadingMore(true);
      try {
        const result = await adminApiClient.listApplications(readFilter(cursor), actor);
        setItems((previous) =>
          replace ? result.items : [...previous, ...result.items],
        );
        setCounters(result.counters);
        setNextCursor(result.nextCursor);
      } catch (cause) {
        setError(cause instanceof Error ? cause.message : copy.error);
        if (replace) setItems([]);
      } finally {
        setLoading(false);
        setLoadingMore(false);
      }
    },
    [copy.error, readFilter],
  );

  useEffect(() => {
    void loadPage(null, true);
  }, [loadPage]);

  function handleSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const next = searchInput.trim();
    if (next === search) void loadPage(null, true);
    else setSearch(next);
  }

  function handleReset() {
    setStatus('');
    setPackId('');
    setAdvisorId('');
    setSearchInput('');
    setSearch('');
    setFrom('');
    setTo('');
    setAssignedToMe(false);
    setSort('date_desc');
  }

  const dateFormatter = useMemo(
    () =>
      new Intl.DateTimeFormat(locale === 'ar' ? 'ar-MA' : locale === 'en' ? 'en-GB' : 'fr-MA', {
        dateStyle: 'medium',
      }),
    [locale],
  );

  const totalShown = items.length;

  return (
    <div className="admin-dashboard">
      <div className="admin-dashboard-heading">
        <div>
          <p className="eyebrow">{copy.eyebrow}</p>
          <h2 className="admin-dashboard-title">{copy.title}</h2>
          <p className="admin-muted">{copy.subtitle}</p>
        </div>
        <p className="admin-muted admin-counter" aria-live="polite">
          {totalShown} {copy.totalLabel}
        </p>
      </div>

      <section aria-labelledby="admin-counters-title" className="admin-counters">
        <h3 className="admin-section-title" id="admin-counters-title">
          {copy.countersTitle}
        </h3>
        <div className="admin-counter-grid">
          {APPLICATION_STATUSES.map((candidate) => (
            <button
              aria-pressed={status === candidate}
              className={`admin-counter-card${status === candidate ? ' is-active' : ''}`}
              key={candidate}
              onClick={() => setStatus((current) => (current === candidate ? '' : candidate))}
              type="button"
            >
              <span>{statusLabels[candidate]}</span>
              <strong>{counters[candidate] ?? 0}</strong>
            </button>
          ))}
        </div>
      </section>

      <form className="admin-card admin-filters" onSubmit={handleSearch}>
        <h3 className="admin-section-title">{copy.filtersTitle}</h3>
        <div className="admin-filter-grid">
          <div className="admin-field">
            <label htmlFor="admin-filter-status">{copy.status}</label>
            <select
              id="admin-filter-status"
              onChange={(event) => setStatus(event.target.value as ApplicationStatus | '')}
              value={status}
            >
              <option value="">{copy.allStatuses}</option>
              {APPLICATION_STATUSES.map((candidate) => (
                <option key={candidate} value={candidate}>
                  {statusLabels[candidate]}
                </option>
              ))}
            </select>
          </div>
          <div className="admin-field">
            <label htmlFor="admin-filter-pack">{copy.pack}</label>
            <select
              id="admin-filter-pack"
              onChange={(event) => setPackId(event.target.value as PackId | '')}
              value={packId}
            >
              <option value="">{copy.allPacks}</option>
              {(['standard', 'premium', 'gold'] as const).map((candidate) => (
                <option key={candidate} value={candidate}>
                  {getPack(candidate).shortName}
                </option>
              ))}
            </select>
          </div>
          <div className="admin-field">
            <label htmlFor="admin-filter-advisor">{copy.advisor}</label>
            <select
              id="admin-filter-advisor"
              onChange={(event) => setAdvisorId(event.target.value)}
              value={advisorId}
            >
              <option value="">{copy.allAdvisors}</option>
              {MOCK_ADVISORS.map((advisor) => (
                <option key={advisor.id} value={advisor.id}>
                  {advisor.name}
                </option>
              ))}
            </select>
          </div>
          <div className="admin-field">
            <label htmlFor="admin-filter-from">{copy.dateFrom}</label>
            <input
              id="admin-filter-from"
              onChange={(event) => setFrom(event.target.value)}
              type="date"
              value={from}
            />
          </div>
          <div className="admin-field">
            <label htmlFor="admin-filter-to">{copy.dateTo}</label>
            <input
              id="admin-filter-to"
              onChange={(event) => setTo(event.target.value)}
              type="date"
              value={to}
            />
          </div>
          <div className="admin-field admin-search-field">
            <label htmlFor="admin-search">{copy.searchLabel}</label>
            <input
              id="admin-search"
              onChange={(event) => setSearchInput(event.target.value)}
              placeholder={copy.searchPlaceholder}
              type="search"
              value={searchInput}
            />
          </div>
          <div className="admin-field">
            <label htmlFor="admin-filter-sort">{copy.sortLabel}</label>
            <select
              id="admin-filter-sort"
              onChange={(event) => setSort(event.target.value as 'date_desc' | 'date_asc')}
              value={sort}
            >
              <option value="date_desc">{copy.sortDesc}</option>
              <option value="date_asc">{copy.sortAsc}</option>
            </select>
          </div>
        </div>
        <div className="admin-filter-actions">
          {isAdvisor && (
            <label className="admin-checkbox" htmlFor="admin-assigned-to-me">
              <input
                checked={assignedToMe}
                id="admin-assigned-to-me"
                onChange={(event) => setAssignedToMe(event.target.checked)}
                type="checkbox"
              />
              {copy.assignedToMe}
            </label>
          )}
          <button className="button button-primary" type="submit">
            {copy.searchButton}
          </button>
          <button className="button button-outline" onClick={handleReset} type="button">
            {copy.reset}
          </button>
        </div>
      </form>

      {loading ? (
        <div aria-busy="true" aria-label={copy.loading} className="admin-card admin-table-card">
          <p className="admin-muted" role="status">
            {copy.loading}
          </p>
          <div className="admin-skeleton-list" aria-hidden="true">
            {[0, 1, 2, 3, 4].map((row) => (
              <span className="admin-skeleton" key={row} />
            ))}
          </div>
        </div>
      ) : error ? (
        <div className="admin-card admin-state" role="alert">
          <p>{error || copy.error}</p>
          <button className="button button-primary" onClick={() => void loadPage(null, true)} type="button">
            {copy.retry}
          </button>
        </div>
      ) : items.length === 0 ? (
        <div className="admin-card admin-state">
          <p>{copy.empty}</p>
        </div>
      ) : (
        <>
          <div className="admin-card admin-table-card">
            <table className="admin-table">
              <caption className="admin-visually-hidden">{copy.cardsLabel}</caption>
              <thead>
                <tr>
                  <th scope="col">{copy.table.reference}</th>
                  <th scope="col">{copy.table.client}</th>
                  <th scope="col">{copy.table.pack}</th>
                  <th scope="col">{copy.table.status}</th>
                  <th scope="col">{copy.table.advisor}</th>
                  <th scope="col">{copy.table.verdict}</th>
                  <th scope="col">{copy.table.date}</th>
                  <th scope="col">
                    <span className="admin-visually-hidden">{copy.open}</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {items.map((item) => (
                  <tr key={item.id}>
                    <td>
                      <bdi className="ltr-isolate" dir="ltr">
                        {item.reference}
                      </bdi>
                    </td>
                    <td>{item.applicantName}</td>
                    <td>{getPack(item.packId).shortName}</td>
                    <td>
                      <span className={statusPillClass(item.status)}>
                        {statusLabels[item.status]}
                      </span>
                    </td>
                    <td>{item.advisorName ?? copy.unassigned}</td>
                    <td>
                      <span className={verdictClass(item.aiVerdict)}>
                        {item.aiVerdict ? verdicts[item.aiVerdict] : '—'}
                      </span>
                    </td>
                    <td>
                      <bdi className="ltr-isolate" dir="ltr">
                        {dateFormatter.format(new Date(item.createdAt))}
                      </bdi>
                    </td>
                    <td>
                      <Link
                        className="admin-row-link"
                        href={`/${locale}/admin/dossiers/${item.id}`}
                      >
                        {copy.open}
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <ul aria-label={copy.cardsLabel} className="admin-card-list">
            {items.map((item) => (
              <li className="admin-mobile-card admin-card" key={item.id}>
                <div className="admin-mobile-card-head">
                  <bdi className="ltr-isolate" dir="ltr">
                    {item.reference}
                  </bdi>
                  <span className={statusPillClass(item.status)}>
                    {statusLabels[item.status]}
                  </span>
                </div>
                <p>{item.applicantName}</p>
                <p className="admin-muted">
                  {getPack(item.packId).shortName} · {item.advisorName ?? copy.unassigned}
                </p>
                <div className="admin-mobile-card-foot">
                  <span className={verdictClass(item.aiVerdict)}>
                    {item.aiVerdict ? verdicts[item.aiVerdict] : '—'}
                  </span>
                  <Link className="admin-row-link" href={`/${locale}/admin/dossiers/${item.id}`}>
                    {copy.open}
                  </Link>
                </div>
              </li>
            ))}
          </ul>
        </>
      )}

      {!loading && nextCursor && (
        <div className="admin-load-more">
          <button
            className="button button-outline"
            disabled={loadingMore}
            onClick={() => void loadPage(nextCursor, false)}
            type="button"
          >
            {loadingMore ? copy.loading : copy.loadMore}
          </button>
        </div>
      )}
    </div>
  );
}
