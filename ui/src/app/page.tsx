'use client';

import { FormEvent, useEffect, useMemo, useState } from 'react';

const API_URL = process.env.NEXT_PUBLIC_API_URL ??
  (typeof window !== 'undefined'
    ? `${window.location.protocol}//${window.location.hostname}:4001`
    : 'http://localhost:4001');

const EDUCATION_LEVELS = [
  { value: 'high_school', label: 'High School' },
  { value: 'bachelor', label: 'Bachelor' },
  { value: 'master', label: 'Master' },
  { value: 'phd', label: 'PhD' },
  { value: 'other', label: 'Other' },
];

type User = {
  id: string;
  name: string;
  age: number;
  city: string;
  educationLevel: string;
  goals: string[];
  score_selfGrowth: number;
  compatibilityScore?: number;
  created_at?: string;
};

const DEFAULT_FORM = {
  name: '',
  age: 27,
  city: '',
  educationLevel: 'bachelor',
  goals: 'career,health,creativity',
  score_selfGrowth: 60,
};

function parseGoals(value: string) {
  return value
    .split(',')
    .map((goal) => goal.trim())
    .filter(Boolean);
}

function formatDate(value?: string) {
  if (!value) return '-';
  return new Date(value).toLocaleString('en-US', { dateStyle: 'medium', timeStyle: 'short' });
}

export default function Home() {
  const [users, setUsers] = useState<User[]>([]);
  const [selectedUserId, setSelectedUserId] = useState('');
  const [matches, setMatches] = useState<User[]>([]);
  const [form, setForm] = useState(DEFAULT_FORM);
  const [loading, setLoading] = useState(false);
  const [notification, setNotification] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  const totalUsers = users.length;
  const latestUser = useMemo(() => users[0], [users]);

  useEffect(() => {
    fetchUsers();
  }, []);

  useEffect(() => {
    if (selectedUserId) {
      fetchMatches(selectedUserId);
    } else {
      setMatches([]);
    }
  }, [selectedUserId]);

  async function fetchUsers() {
    setLoading(true);
    setError(null);

    try {
      const response = await fetch(`${API_URL}/users`);
      if (!response.ok) throw new Error('Unable to load users');
      const data: User[] = await response.json();
      setUsers(data);
      if (!selectedUserId && data.length > 0) {
        setSelectedUserId(data[0].id);
      }
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  }

  async function createUser(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setError(null);
    setFormError(null);

    try {
      const normalizedName = form.name.trim();
      const normalizedCity = form.city.trim();
      const normalizedGoals = parseGoals(form.goals);
      const normalizedAge = Number(form.age);
      const normalizedScore = Number(form.score_selfGrowth);

      if (!normalizedName) {
        setFormError('Please enter a name.');
        setLoading(false);
        return;
      }
      if (!normalizedCity) {
        setFormError('Please enter a city.');
        setLoading(false);
        return;
      }
      if (!Number.isInteger(normalizedAge) || normalizedAge < 0) {
        setFormError('Age must be a non-negative integer.');
        setLoading(false);
        return;
      }
      if (normalizedGoals.length === 0) {
        setFormError('Please add at least one goal.');
        setLoading(false);
        return;
      }
      if (!Number.isInteger(normalizedScore) || normalizedScore < 0 || normalizedScore > 100) {
        setFormError('Self-growth score must be between 0 and 100.');
        setLoading(false);
        return;
      }

      const payload = {
        name: normalizedName,
        age: normalizedAge,
        city: normalizedCity,
        educationLevel: form.educationLevel,
        goals: normalizedGoals,
        score_selfGrowth: normalizedScore,
      };

      const response = await fetch(`${API_URL}/users`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        const body = await response.json();
        throw new Error(body?.error || 'Could not create user');
      }

      const created: User = await response.json();
      setNotification(`User ${created.name} created successfully.`);
      setForm(DEFAULT_FORM);
      await fetchUsers();
      setSelectedUserId(created.id);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  }

  async function fetchMatches(userId: string) {
    if (!userId) return;
    setLoading(true);
    setError(null);

    try {
      const response = await fetch(`${API_URL}/users/${userId}/match`);
      if (!response.ok) throw new Error('Unable to load matches');
      const payload = await response.json();
      setMatches(payload.matches ?? []);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-[radial-gradient(circle_at_top_left,_rgba(59,130,246,0.18),_transparent_25%),radial-gradient(circle_at_bottom_right,_rgba(56,189,248,0.14),_transparent_25%),#020617] text-slate-100">
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <header className="mb-8 rounded-3xl border border-white/10 bg-white/5 p-8 shadow-glass backdrop-blur-xl">
          <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <p className="text-sm uppercase tracking-[0.4em] text-cyan-300/80">Prestige Club Lab</p>
              <h1 className="mt-3 text-4xl font-semibold tracking-tight text-white sm:text-5xl">User matching experiment</h1>
              <p className="mt-4 max-w-2xl text-slate-300 sm:text-lg">A polished test UI for the Prestige Club matching service. Create users, view the dataset, and explore top compatibility matches in lab mode.</p>
            </div>
            <div className="grid gap-4 sm:grid-cols-3">
              <div className="rounded-3xl border border-white/10 bg-slate-900/80 p-5 shadow-sm">
                <p className="text-sm text-slate-400">Total users</p>
                <p className="mt-3 text-3xl font-semibold text-white">{totalUsers}</p>
              </div>
              <div className="rounded-3xl border border-white/10 bg-slate-900/80 p-5 shadow-sm">
                <p className="text-sm text-slate-400">Selected user</p>
                <p className="mt-3 text-3xl font-semibold text-white">{selectedUserId ? 'Ready' : 'None'}</p>
              </div>
              <div className="rounded-3xl border border-white/10 bg-slate-900/80 p-5 shadow-sm">
                <p className="text-sm text-slate-400">Latest visitor</p>
                <p className="mt-3 text-xl font-semibold text-white">{latestUser?.name ?? 'No users yet'}</p>
              </div>
            </div>
          </div>
        </header>

        {notification ? (
          <div className="mb-6 rounded-3xl border border-emerald-500/20 bg-emerald-500/10 p-4 text-emerald-100 shadow-sm">
            {notification}
          </div>
        ) : null}

        {formError ? (
          <div className="mb-6 rounded-3xl border border-amber-500/20 bg-amber-500/10 p-4 text-amber-100 shadow-sm">
            {formError}
          </div>
        ) : null}

        {error ? (
          <div className="mb-6 rounded-3xl border border-rose-500/20 bg-rose-500/10 p-4 text-rose-100 shadow-sm">
            {error}
          </div>
        ) : null}

        <div className="grid gap-6 xl:grid-cols-[1.1fr_0.9fr]">
          <section className="space-y-6 rounded-3xl border border-white/10 bg-slate-900/80 p-6 shadow-glass">
            <div className="flex items-center justify-between gap-4">
              <div>
                <p className="text-sm text-cyan-300/80">Experiment Control</p>
                <h2 className="mt-2 text-2xl font-semibold text-white">Create a test user</h2>
              </div>
              <div className="rounded-2xl bg-slate-800/90 px-4 py-2 text-sm text-slate-300">Lab mode interface</div>
            </div>

            <form className="grid gap-4" onSubmit={createUser}>
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="space-y-2 text-sm text-slate-300">
                  Name
                  <input
                    required
                    value={form.name}
                    onChange={(event) => setForm({ ...form, name: event.target.value })}
                    className="w-full rounded-2xl border border-white/10 bg-slate-950/90 px-4 py-3 text-white outline-none transition focus:border-cyan-300/70"
                    placeholder="Enter name"
                  />
                </label>
                <label className="space-y-2 text-sm text-slate-300">
                  City
                  <input
                    required
                    value={form.city}
                    onChange={(event) => setForm({ ...form, city: event.target.value })}
                    className="w-full rounded-2xl border border-white/10 bg-slate-950/90 px-4 py-3 text-white outline-none transition focus:border-cyan-300/70"
                    placeholder="Enter city"
                  />
                </label>
              </div>

              <div className="grid gap-4 sm:grid-cols-3">
                <label className="space-y-2 text-sm text-slate-300">
                  Age
                  <input
                    type="number"
                    min={16}
                    value={form.age}
                    onChange={(event) => setForm({ ...form, age: Number(event.target.value) })}
                    className="w-full rounded-2xl border border-white/10 bg-slate-950/90 px-4 py-3 text-white outline-none transition focus:border-cyan-300/70"
                  />
                </label>
                <label className="space-y-2 text-sm text-slate-300">
                  Education level
                  <select
                    value={form.educationLevel}
                    onChange={(event) => setForm({ ...form, educationLevel: event.target.value })}
                    className="w-full rounded-2xl border border-white/10 bg-slate-950/90 px-4 py-3 text-white outline-none transition focus:border-cyan-300/70"
                  >
                    {EDUCATION_LEVELS.map((item) => (
                      <option key={item.value} value={item.value}>
                        {item.label}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="space-y-2 text-sm text-slate-300">
                  Self-growth score
                  <input
                    type="range"
                    min={0}
                    max={100}
                    step={1}
                    value={form.score_selfGrowth}
                    onChange={(event) => setForm({ ...form, score_selfGrowth: Number(event.target.value) })}
                    className="w-full"
                  />
                  <div className="text-right text-sm text-slate-300">{form.score_selfGrowth}</div>
                </label>
              </div>

              <label className="space-y-2 text-sm text-slate-300">
                Goals (comma separated)
                <input
                    required
                  placeholder="career, health, creativity"
                />
              </label>

              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <p className="text-sm text-slate-400">Use this panel to simulate matching data quickly.</p>
                <button
                  type="submit"
                  disabled={loading}
                  className="inline-flex items-center justify-center rounded-3xl bg-cyan-400 px-6 py-3 text-sm font-semibold text-slate-950 transition hover:bg-cyan-300 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {loading ? 'Saving...' : 'Create user'}
                </button>
              </div>
            </form>
          </section>

          <section className="space-y-6 rounded-3xl border border-white/10 bg-slate-900/80 p-6 shadow-glass">
            <div>
              <p className="text-sm text-cyan-300/80">Match Explorer</p>
              <h2 className="mt-2 text-2xl font-semibold text-white">Inspect compatibility</h2>
            </div>
            <div className="grid gap-4">
              <label className="space-y-2 text-sm text-slate-300">
                Choose a user
                <select
                  value={selectedUserId}
                  onChange={(event) => setSelectedUserId(event.target.value)}
                  className="w-full rounded-2xl border border-white/10 bg-slate-950/90 px-4 py-3 text-white outline-none transition focus:border-cyan-300/70"
                >
                  <option value="">Select a user</option>
                  {users.map((user) => (
                    <option key={user.id} value={user.id}>
                      {user.name} · {user.city} · {user.age}y
                    </option>
                  ))}
                </select>
              </label>
              <div className="rounded-3xl border border-white/10 bg-slate-950/80 p-5 shadow-sm">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <p className="text-sm text-slate-400">Top 3 compatible users</p>
                    <p className="mt-1 text-lg font-semibold text-white">Match score preview</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => selectedUserId && fetchMatches(selectedUserId)}
                    className="rounded-3xl bg-white/10 px-4 py-2 text-sm text-slate-200 transition hover:bg-white/20 disabled:opacity-50"
                    disabled={!selectedUserId || loading}
                  >
                    Refresh
                  </button>
                </div>
                {matches.length === 0 ? (
                  <p className="mt-6 text-sm text-slate-400">Choose a user to view top matches.</p>
                ) : (
                  <div className="mt-6 space-y-4">
                    {matches.map((match, index) => (
                      <div key={match.id} className="rounded-3xl border border-white/10 bg-slate-800/80 p-4">
                        <div className="flex items-center justify-between gap-4">
                          <div>
                            <p className="text-sm text-cyan-300">Match {index + 1}</p>
                            <p className="mt-1 text-lg font-semibold text-white">{match.name}</p>
                          </div>
                          <span className="rounded-full bg-cyan-400/15 px-3 py-1 text-sm text-cyan-100">Score preview</span>
                        </div>
                        <div className="mt-3 grid gap-3 sm:grid-cols-3">
                          <div className="rounded-2xl bg-slate-900/90 p-3 text-sm text-slate-300">
                            <p className="font-semibold text-white">City</p>
                            <p>{match.city}</p>
                          </div>
                          <div className="rounded-2xl bg-slate-900/90 p-3 text-sm text-slate-300">
                            <p className="font-semibold text-white">Goals</p>
                            <p>{match.goals.join(', ') || '—'}</p>
                          </div>
                          <div className="rounded-2xl bg-slate-900/90 p-3 text-sm text-slate-300">
                            <p className="font-semibold text-white">Score</p>
                            <p>{match.compatibilityScore?.toFixed(1) ?? 'N/A'}</p>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </section>
        </div>

        <section className="mt-8 rounded-3xl border border-white/10 bg-slate-900/80 p-6 shadow-glass">
          <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <p className="text-sm text-cyan-300/80">Dataset</p>
              <h2 className="mt-2 text-2xl font-semibold text-white">Live users table</h2>
              <p className="mt-2 text-sm text-slate-400">Refresh the dataset to inspect new test users and verify the matching flow.</p>
            </div>
            <button
              onClick={fetchUsers}
              className="inline-flex items-center justify-center rounded-3xl bg-cyan-400 px-6 py-3 text-sm font-semibold text-slate-950 transition hover:bg-cyan-300"
            >
              Refresh users
            </button>
          </div>

          <div className="mt-6 overflow-hidden rounded-3xl border border-white/10 bg-slate-950/80">
            <table className="min-w-full border-separate border-spacing-0 text-left text-sm text-slate-300">
              <thead className="bg-slate-950/90 text-slate-400">
                <tr>
                  <th className="px-5 py-4">Name</th>
                  <th className="px-5 py-4">City</th>
                  <th className="px-5 py-4">Age</th>
                  <th className="px-5 py-4">Growth</th>
                  <th className="px-5 py-4">Goals</th>
                  <th className="px-5 py-4">Created</th>
                </tr>
              </thead>
              <tbody>
                {users.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-5 py-10 text-center text-slate-500">No users found. Create a user to get started.</td>
                  </tr>
                ) : (
                  users.map((user) => (
                    <tr key={user.id} className="border-t border-white/10 hover:bg-white/5">
                      <td className="px-5 py-4 font-medium text-white">{user.name}</td>
                      <td className="px-5 py-4">{user.city}</td>
                      <td className="px-5 py-4">{user.age}</td>
                      <td className="px-5 py-4">{user.score_selfGrowth}</td>
                      <td className="px-5 py-4 max-w-[18rem] truncate">{user.goals.join(', ')}</td>
                      <td className="px-5 py-4">{formatDate(user.created_at)}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </div>
  );
}
