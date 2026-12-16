import React, { useMemo, useState } from 'react';
import {
  Check,
  Search,
  ShieldCheck,
  Trash2,
  UserPlus,
} from 'lucide-react';
import {
  type AdminInvite,
  type AdminRoleGrant,
  type CitizenAccount,
  normalizeAdminEmail,
} from '../utils/citizenRecords';

interface AdminsManagerProps {
  currentUserEmail: string;
  currentUserUid: string;
  adminRoles: AdminRoleGrant[];
  adminInvites: AdminInvite[];
  citizens: CitizenAccount[];
  onAddAdminByEmail: (email: string) => Promise<void>;
  onPromoteCitizen: (citizen: CitizenAccount) => Promise<void>;
  onRemoveAdmin: (target: {
    email: string;
    uid?: string;
    inviteId?: string;
  }) => Promise<void>;
  busyKey: string | null;
  errorMessage: string | null;
  successMessage: string | null;
}

interface UnifiedAdminEntry {
  key: string;
  email: string;
  uid?: string;
  inviteId?: string;
  displayName?: string;
  yearGroup?: string;
  isActive: boolean;
}

export const AdminsManager: React.FC<AdminsManagerProps> = ({
  currentUserEmail,
  currentUserUid,
  adminRoles,
  adminInvites,
  citizens,
  onAddAdminByEmail,
  onPromoteCitizen,
  onRemoveAdmin,
  busyKey,
  errorMessage,
  successMessage,
}) => {
  const [emailInput, setEmailInput] = useState('');
  const [localError, setLocalError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [confirmRemoveKey, setConfirmRemoveKey] = useState<string | null>(null);

  const ownerEmailLower = currentUserEmail.trim().toLowerCase();

  const citizenByUid = useMemo(() => {
    const map = new Map<string, CitizenAccount>();
    for (const c of citizens) {
      map.set(c.uid, c);
    }
    return map;
  }, [citizens]);

  const citizenByEmail = useMemo(() => {
    const map = new Map<string, CitizenAccount>();
    for (const c of citizens) {
      map.set(c.email.trim().toLowerCase(), c);
    }
    return map;
  }, [citizens]);

  const unifiedAdmins = useMemo<UnifiedAdminEntry[]>(() => {
    const byEmail = new Map<string, UnifiedAdminEntry>();

    for (const role of adminRoles) {
      const emailLower = role.email.trim().toLowerCase();
      if (!emailLower || emailLower === ownerEmailLower) continue;
      const linked = citizenByUid.get(role.uid) ?? citizenByEmail.get(emailLower);
      byEmail.set(emailLower, {
        key: `email:${emailLower}`,
        email: emailLower,
        uid: role.uid,
        displayName: linked?.displayName,
        yearGroup: linked?.yearGroup,
        isActive: true,
      });
    }

    for (const invite of adminInvites) {
      const emailLower = invite.email.trim().toLowerCase();
      if (!emailLower || emailLower === ownerEmailLower) continue;
      const existing = byEmail.get(emailLower);
      const linked = citizenByEmail.get(emailLower);
      if (existing) {
        existing.inviteId = invite.id;
      } else {
        byEmail.set(emailLower, {
          key: `email:${emailLower}`,
          email: emailLower,
          inviteId: invite.id,
          displayName: linked?.displayName,
          yearGroup: linked?.yearGroup,
          isActive: Boolean(linked),
        });
      }
    }

    return Array.from(byEmail.values()).sort((a, b) =>
      a.email.localeCompare(b.email)
    );
  }, [adminRoles, adminInvites, citizenByUid, citizenByEmail, ownerEmailLower]);

  const adminUidSet = useMemo(
    () => new Set(adminRoles.map((r) => r.uid)),
    [adminRoles]
  );
  const adminEmailSet = useMemo(() => {
    const set = new Set<string>([ownerEmailLower]);
    for (const entry of unifiedAdmins) {
      set.add(entry.email);
    }
    return set;
  }, [ownerEmailLower, unifiedAdmins]);

  const promotableCitizens = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return citizens
      .filter((c) => {
        if (c.uid === currentUserUid) return false;
        if (adminUidSet.has(c.uid)) return false;
        if (adminEmailSet.has(c.email.trim().toLowerCase())) return false;
        if (!q) return true;
        return (
          c.displayName.toLowerCase().includes(q) ||
          c.email.toLowerCase().includes(q) ||
          c.yearGroup.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => a.displayName.localeCompare(b.displayName));
  }, [citizens, currentUserUid, adminUidSet, adminEmailSet, searchQuery]);

  const handleSubmitEmail = async (e: React.FormEvent) => {
    e.preventDefault();
    setLocalError(null);

    const normalized = normalizeAdminEmail(emailInput);
    if (!normalized) {
      setLocalError('Please enter a valid email address (for example, example@example.com).');
      return;
    }
    if (normalized === ownerEmailLower) {
      setLocalError('Your account is already the primary administrator.');
      return;
    }
    if (adminEmailSet.has(normalized)) {
      setLocalError(`${normalized} is already listed as an administrator.`);
      return;
    }

    try {
      await onAddAdminByEmail(normalized);
      setEmailInput('');
    } catch (err) {
      setLocalError(
        err instanceof Error
          ? err.message
          : 'Could not add that administrator. Please try again.'
      );
    }
  };

  const activeError = errorMessage || localError;
  const totalAdmins = 1 + unifiedAdmins.length;

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="bg-white border border-stone-300/90 rounded-lg p-6 sm:p-8 flex flex-col lg:flex-row lg:items-end justify-between gap-5">
        <div className="space-y-1 max-w-2xl">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#7F1D1D]">
            Access Control · Primary Owner Only
          </p>
          <h2 className="font-display text-2xl sm:text-3xl font-semibold text-stone-900">
            Manage Administrators
          </h2>
          <p className="text-sm text-stone-600 leading-relaxed">
            Add trusted co-administrators who can open Private Access to update
            citizen records, hand out keycards, manage cabin cards, and edit the
            contract. Only you can add or remove administrators.
          </p>
        </div>
        <p className="font-mono text-xs text-stone-600 tabular-nums whitespace-nowrap shrink-0">
          {totalAdmins} {totalAdmins === 1 ? 'administrator' : 'administrators'}
        </p>
      </div>

      {activeError && (
        <p
          role="alert"
          className="text-xs font-medium text-red-700 bg-red-50 border border-red-200 rounded-md px-4 py-3"
        >
          {activeError}
        </p>
      )}

      {successMessage && (
        <p
          role="status"
          className="text-xs font-medium text-[#14532D] bg-[#F0FDF4] border border-[#14532D]/25 rounded-md px-4 py-3 inline-flex items-center gap-2 w-full"
        >
          <Check className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span>{successMessage}</span>
        </p>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left: Add by Email + Promote Existing Citizens */}
        <div className="lg:col-span-5 space-y-6">
          <form
            onSubmit={handleSubmitEmail}
            className="bg-white border border-stone-300/90 rounded-lg p-6 space-y-4"
          >
            <div className="border-b border-stone-200 pb-3.5">
              <h3 className="text-sm font-semibold text-stone-900">
                Add Administrator by Email
              </h3>
              <p className="mt-1 text-xs text-stone-600 leading-relaxed">
                Works whether they already have an account or not. If they
                haven&rsquo;t signed up yet, they&rsquo;ll get Private Access as
                soon as they sign in with that verified email.
              </p>
            </div>

            <div>
              <label
                htmlFor="add-admin-email"
                className="block text-xs font-semibold text-stone-700 mb-1"
              >
                Email Address
              </label>
              <input
                id="add-admin-email"
                type="email"
                autoComplete="off"
                maxLength={160}
                value={emailInput}
                onChange={(e) => {
                  setEmailInput(e.target.value);
                  if (localError) setLocalError(null);
                }}
                placeholder="example@example.com"
                className="w-full px-3.5 py-2.5 text-sm bg-stone-50 border border-stone-300 rounded-md text-stone-900 placeholder:text-stone-400 focus:outline-none focus:border-[#7F1D1D]"
              />
            </div>

            <button
              type="submit"
              disabled={busyKey === 'add-email'}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-semibold text-white bg-[#7F1D1D] hover:bg-[#691616] disabled:opacity-60 rounded-md transition-colors cursor-pointer whitespace-nowrap"
            >
              <UserPlus className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>
                {busyKey === 'add-email' ? 'Adding...' : 'Add Administrator'}
              </span>
            </button>
          </form>

          {/* Promote Existing Verified Citizen */}
          <div className="bg-white border border-stone-300/90 rounded-lg p-6 space-y-4">
            <div className="border-b border-stone-200 pb-3">
              <h3 className="text-sm font-semibold text-stone-900">
                Promote an Existing Account
              </h3>
              <p className="mt-0.5 text-xs text-stone-500">
                Verified citizen accounts not currently listed as admins.
              </p>
            </div>

            {citizens.length > 5 && (
              <div className="relative">
                <Search
                  className="w-3.5 h-3.5 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search name or email..."
                  className="w-full pl-9 pr-3 py-2 text-xs bg-stone-50 border border-stone-300 rounded-md text-stone-900 placeholder:text-stone-400 focus:outline-none focus:border-[#7F1D1D]"
                />
              </div>
            )}

            {promotableCitizens.length === 0 ? (
              <p className="text-xs text-stone-500 py-3">
                {searchQuery.trim()
                  ? 'No matching citizen accounts.'
                  : 'No other citizen accounts available to promote right now.'}
              </p>
            ) : (
              <ul className="divide-y divide-stone-200 max-h-[300px] overflow-y-auto -mx-2 px-2">
                {promotableCitizens.map((citizen) => {
                  const isPromoting = busyKey === `promote:${citizen.uid}`;
                  return (
                    <li
                      key={citizen.uid}
                      className="py-3 flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-stone-900 truncate">
                          {citizen.displayName}
                        </p>
                        <p className="text-xs text-stone-500 truncate">
                          {citizen.email} · {citizen.yearGroup}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => void onPromoteCitizen(citizen)}
                        disabled={Boolean(busyKey)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-[#7F1D1D] bg-[#FAF6F0] hover:bg-[#F1E9DC] border border-[#7F1D1D]/30 disabled:opacity-60 rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0"
                      >
                        <UserPlus className="w-3 h-3 shrink-0" aria-hidden="true" />
                        <span>{isPromoting ? 'Adding...' : 'Make Admin'}</span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </div>

        {/* Right: Current Administrators List */}
        <div className="lg:col-span-7 bg-white border border-stone-300/90 rounded-lg overflow-hidden">
          <div className="px-6 py-4 border-b border-stone-200 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <ShieldCheck
                className="w-4 h-4 text-[#7F1D1D] shrink-0"
                aria-hidden="true"
              />
              <h3 className="text-xs font-semibold uppercase tracking-wider text-stone-700">
                Authorized Administrators
              </h3>
            </div>
            <span className="font-mono text-xs text-stone-500 tabular-nums">
              {totalAdmins} total
            </span>
          </div>

          <ul className="divide-y divide-stone-200">
            {/* Primary Owner Row */}
            <li className="px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2 bg-[#FAF6F0]">
              <div className="min-w-0">
                <p className="text-sm font-semibold text-stone-900">
                  Primary Administrator (You)
                </p>
                <p className="text-xs text-stone-600 truncate">
                  {currentUserEmail} · Full access &amp; can manage admins
                </p>
              </div>
              <span className="font-mono text-xs font-semibold text-[#7F1D1D] whitespace-nowrap shrink-0">
                Primary Owner
              </span>
            </li>

            {/* Co-Administrators & Pre-Approved Invites */}
            {unifiedAdmins.map((entry) => {
              const isRemoving = busyKey === `remove:${entry.email}`;
              const confirming = confirmRemoveKey === entry.key;
              return (
                <li
                  key={entry.key}
                  className="px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-stone-900 truncate">
                      {entry.displayName || entry.email}
                    </p>
                    <p className="text-xs text-stone-500 truncate">
                      {entry.displayName ? `${entry.email} · ` : ''}
                      {entry.yearGroup ? `${entry.yearGroup} · ` : ''}
                      <span
                        className={
                          entry.isActive
                            ? 'text-[#14532D] font-medium'
                            : 'text-stone-600'
                        }
                      >
                        {entry.isActive
                          ? 'Active co-administrator'
                          : 'Pre-approved · Waiting for verified sign-in'}
                      </span>
                    </p>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {confirming ? (
                      <>
                        <button
                          type="button"
                          onClick={() => {
                            setConfirmRemoveKey(null);
                            void onRemoveAdmin({
                              email: entry.email,
                              uid: entry.uid,
                              inviteId: entry.inviteId,
                            });
                          }}
                          disabled={isRemoving}
                          className="px-3 py-1.5 text-xs font-semibold text-white bg-red-700 hover:bg-red-800 disabled:opacity-60 rounded-md cursor-pointer whitespace-nowrap"
                        >
                          {isRemoving ? 'Removing...' : 'Confirm Remove'}
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmRemoveKey(null)}
                          className="px-2.5 py-1.5 text-xs font-medium text-stone-700 bg-stone-100 hover:bg-stone-200 rounded-md cursor-pointer whitespace-nowrap"
                        >
                          Cancel
                        </button>
                      </>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmRemoveKey(entry.key)}
                        disabled={Boolean(busyKey)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-stone-600 hover:text-red-700 hover:bg-red-50 border border-stone-200 hover:border-red-200 disabled:opacity-60 rounded-md transition-colors cursor-pointer whitespace-nowrap"
                      >
                        <Trash2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                        <span>Remove</span>
                      </button>
                    )}
                  </div>
                </li>
              );
            })}

            {unifiedAdmins.length === 0 && (
              <li className="px-6 py-8 text-center text-xs text-stone-500">
                No additional administrators added yet. Use the form on the left
                to add someone by email or promote an existing citizen account.
              </li>
            )}
          </ul>
        </div>
      </div>
    </div>
  );
};
