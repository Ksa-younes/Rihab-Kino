import {useMemo, useState} from 'react';
import {
  AlertCircle,
  Check,
  FileCheck,
  Pencil,
  Plus,
  Save,
  Trash2,
  X,
} from 'lucide-react';
import {createId, formatDisplayDate, getTodayISO} from '../storage';
import {
  AttendanceEntry,
  AttendanceStatus,
  ClubMember,
  MemberGroup,
  WorkshopSession,
} from '../types';

interface WorkshopsPageProps {
  members: ClubMember[];
  workshops: WorkshopSession[];
  onSaveWorkshop: (session: WorkshopSession) => void;
  onDeleteWorkshop: (workshopId: string) => void;
}

export function WorkshopsPage({
  members,
  workshops,
  onSaveWorkshop,
  onDeleteWorkshop,
}: WorkshopsPageProps) {
  const [drawerSession, setDrawerSession] = useState<WorkshopSession | null>(
    null,
  );
  const [drawerMode, setDrawerMode] = useState<'view' | 'edit' | 'new'>('view');
  const [groupFilter, setGroupFilter] = useState<'all' | MemberGroup>('all');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const sortedWorkshops = useMemo(() => {
    return [...workshops].sort((a, b) => {
      if (a.date !== b.date) return b.date.localeCompare(a.date);
      return b.createdAt.localeCompare(a.createdAt);
    });
  }, [workshops]);

  const expectedRosterCount = useMemo(
    () => members.filter((m) => m.inWorkshop).length,
    [members],
  );

  const openNewWorkshop = () => {
    const entries: Record<string, AttendanceEntry> = {};
    for (const m of members) {
      if (m.inWorkshop) {
        entries[m.id] = {
          memberId: m.id,
          status: 'unmarked',
          reason: '',
          justified: false,
        };
      }
    }
    setDrawerSession({
      id: createId('ws'),
      date: getTodayISO(),
      entries,
      createdAt: new Date().toISOString(),
    });
    setDrawerMode('new');
    setGroupFilter('all');
  };

  const openWorkshopRow = (session: WorkshopSession) => {
    setDrawerSession({
      ...session,
      entries: {...session.entries},
    });
    setDrawerMode('view');
    setGroupFilter('all');
  };

  const closeDrawer = () => {
    setDrawerSession(null);
  };

  const drawerRoster = useMemo(() => {
    if (!drawerSession) return [];
    const memberMap = new Map<string, ClubMember>();
    for (const m of members) {
      memberMap.set(m.id, m);
    }

    const ids = new Set<string>();
    for (const m of members) {
      if (m.inWorkshop) ids.add(m.id);
    }
    for (const id of Object.keys(drawerSession.entries)) {
      if (memberMap.has(id)) ids.add(id);
    }

    const list: ClubMember[] = [];
    for (const id of ids) {
      const m = memberMap.get(id);
      if (m) list.push(m);
    }

    return list
      .filter((m) => (groupFilter === 'all' ? true : m.group === groupFilter))
      .sort((a, b) => {
        if (a.group !== b.group) return a.group === 'board' ? -1 : 1;
        return a.name.localeCompare(b.name);
      });
  }, [drawerSession, members, groupFilter]);

  const drawerCounts = useMemo(() => {
    if (!drawerSession) return {present: 0, absent: 0};
    let present = 0;
    let absent = 0;
    for (const entry of Object.values(drawerSession.entries)) {
      if (entry.status === 'present') present += 1;
      if (entry.status === 'absent') absent += 1;
    }
    return {present, absent};
  }, [drawerSession]);

  const updateDraftEntry = (
    memberId: string,
    patch: Partial<AttendanceEntry>,
  ) => {
    setDrawerSession((prev) => {
      if (!prev) return prev;
      const existing = prev.entries[memberId] ?? {
        memberId,
        status: 'unmarked',
        reason: '',
        justified: false,
      };
      return {
        ...prev,
        entries: {
          ...prev.entries,
          [memberId]: {
            ...existing,
            ...patch,
            memberId,
          },
        },
      };
    });
  };

  const toggleDraftStatus = (memberId: string, status: AttendanceStatus) => {
    if (!drawerSession) return;
    const existing = drawerSession.entries[memberId];
    const nextStatus = existing?.status === status ? 'unmarked' : status;
    updateDraftEntry(memberId, {
      status: nextStatus,
      reason: nextStatus === 'absent' ? (existing?.reason ?? '') : '',
      justified: nextStatus === 'absent' ? (existing?.justified ?? false) : false,
    });
  };

  const handleSave = () => {
    if (!drawerSession) return;
    onSaveWorkshop(drawerSession);
    setDrawerSession(null);
  };

  const getWorkshopCounts = (session: WorkshopSession) => {
    let present = 0;
    let absent = 0;
    let unjustified = 0;
    for (const entry of Object.values(session.entries)) {
      if (entry.status === 'present') present += 1;
      if (entry.status === 'absent') {
        absent += 1;
        if (!entry.justified) unjustified += 1;
      }
    }
    return {present, absent, unjustified};
  };

  const latestWorkshop = sortedWorkshops[0] ?? null;
  const latestCounts = latestWorkshop
    ? getWorkshopCounts(latestWorkshop)
    : null;

  return (
    <div className="h-full flex flex-col min-h-0 gap-4 relative">
      {/* Header */}
      <div className="flex items-center justify-between gap-4 shrink-0">
        <h1 className="text-2xl font-bold tracking-tight text-[#4A152C]">
          Workshop Attendance
        </h1>
        <button
          type="button"
          onClick={openNewWorkshop}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-[2px] bg-[#C24172] text-white text-sm font-medium hover:bg-[#A83460] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>Add Workshop</span>
        </button>
      </div>

      {/* Bento Stats Strip (Zero repetition) */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 shrink-0">
        <div className="card-surface rounded-[3px] p-4">
          <div className="text-xs font-medium text-[#8C4A64]">
            Workshops Logged
          </div>
          <div className="mt-1.5 text-3xl font-bold font-mono tabular-nums text-[#4A152C]">
            {workshops.length}
          </div>
        </div>

        <div className="card-surface rounded-[3px] p-4">
          <div className="text-xs font-medium text-[#8C4A64]">
            Active Roster
          </div>
          <div className="mt-1.5 text-3xl font-bold font-mono tabular-nums text-[#4A152C]">
            {expectedRosterCount}
          </div>
        </div>

        <div className="card-surface rounded-[3px] p-4">
          <div className="text-xs font-medium text-[#8C4A64]">
            Latest Present
          </div>
          <div className="mt-1.5 text-3xl font-bold font-mono tabular-nums text-emerald-700">
            {latestCounts ? latestCounts.present : '—'}
          </div>
        </div>
      </div>

      {/* Saved Workshops Table with Crisp Line Dividers */}
      <section className="card-surface rounded-[3px] flex-1 min-h-0 flex flex-col overflow-hidden">
        <div className="px-5 py-3.5 border-b border-[#C24172]/18 flex items-center justify-between shrink-0 bg-white">
          <h2 className="text-base font-bold text-[#4A152C]">
            Workshop History
          </h2>
          <span className="font-mono text-xs tabular-nums text-[#8C4A64]">
            {sortedWorkshops.length}
          </span>
        </div>

        <div className="flex-1 min-h-0 overflow-y-auto bg-white">
          {sortedWorkshops.length > 0 && (
            <table className="w-full text-left border-collapse">
              <thead className="sticky top-0 z-10 bg-[#FCEAF0]">
                <tr className="border-b border-[#C24172]/20 divide-x divide-[#C24172]/12 text-xs font-semibold text-[#4A152C]">
                  <th className="py-2.5 px-5">Date</th>
                  <th className="py-2.5 px-4 text-right">Present</th>
                  <th className="py-2.5 px-4 text-right">Absent</th>
                  <th className="py-2.5 px-4 text-right">Unjustified</th>
                  <th className="py-2.5 px-5 text-right w-28">Delete</th>
                </tr>
              </thead>
              <tbody className="text-sm">
                {sortedWorkshops.map((session) => {
                  const counts = getWorkshopCounts(session);
                  const isConfirming = confirmDeleteId === session.id;

                  return (
                    <tr
                      key={session.id}
                      onClick={() => openWorkshopRow(session)}
                      className="border-b border-[#C24172]/15 divide-x divide-[#C24172]/10 hover:bg-[#FDF6F8] transition-colors cursor-pointer"
                    >
                      <td className="py-3 px-5">
                        <div className="font-mono font-semibold tabular-nums text-[#4A152C]">
                          {session.date}
                        </div>
                        <div className="text-xs text-[#8C4A64]">
                          {formatDisplayDate(session.date)}
                        </div>
                      </td>
                      <td className="py-3 px-4 text-right font-mono font-semibold tabular-nums text-emerald-700">
                        {counts.present}
                      </td>
                      <td className="py-3 px-4 text-right font-mono font-semibold tabular-nums text-red-700">
                        {counts.absent}
                      </td>
                      <td className="py-3 px-4 text-right font-mono font-semibold tabular-nums text-[#4A152C]">
                        {counts.unjustified}
                      </td>
                      <td
                        className="py-3 px-5 text-right"
                        onClick={(e) => e.stopPropagation()}
                      >
                        {!isConfirming ? (
                          <button
                            type="button"
                            aria-label={`Delete workshop ${session.date}`}
                            onClick={() => setConfirmDeleteId(session.id)}
                            className="p-1.5 rounded-[2px] border border-[#C24172]/20 bg-white text-[#8C4A64] hover:text-red-700 hover:border-red-300 hover:bg-red-50 transition-colors cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        ) : (
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => {
                                onDeleteWorkshop(session.id);
                                setConfirmDeleteId(null);
                              }}
                              className="px-2 py-1 rounded-[2px] bg-red-600 text-white text-xs font-medium hover:bg-red-700 cursor-pointer"
                            >
                              Delete
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(null)}
                              className="px-2 py-1 rounded-[2px] border border-[#C24172]/20 bg-white text-xs font-medium text-[#4A152C] cursor-pointer"
                            >
                              Cancel
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      </section>

      {/* Slide-Over Sheet for New / View / Edit Workshop */}
      {drawerSession && (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-[#4A152C]/25"
          onClick={closeDrawer}
        >
          <div
            className="w-full max-w-3xl h-full bg-white border-l border-[#C24172]/25 flex flex-col overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Pinned Sheet Header */}
            <div className="px-6 py-4 border-b border-[#C24172]/18 flex items-center justify-between gap-4 shrink-0 bg-white">
              <div className="flex items-center gap-3 min-w-0">
                <h2 className="text-lg font-bold text-[#4A152C] truncate">
                  {drawerMode === 'new'
                    ? 'New Workshop'
                    : drawerMode === 'edit'
                      ? 'Edit Workshop'
                      : formatDisplayDate(drawerSession.date)}
                </h2>
                <span className="font-mono text-xs tabular-nums text-[#8C4A64]">
                  {drawerSession.date}
                </span>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                {drawerMode === 'view' ? (
                  <>
                    <button
                      type="button"
                      onClick={() => setDrawerMode('edit')}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-[2px] bg-[#C24172] text-white text-xs font-medium hover:bg-[#A83460] transition-colors cursor-pointer"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                      <span>Edit</span>
                    </button>
                    <button
                      type="button"
                      aria-label="Close"
                      onClick={closeDrawer}
                      className="p-2 rounded-[2px] border border-[#C24172]/20 bg-white text-[#4A152C] hover:bg-[#FCEAF0] transition-colors cursor-pointer"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={() => {
                        if (drawerMode === 'edit') {
                          const original = workshops.find(
                            (w) => w.id === drawerSession.id,
                          );
                          if (original) {
                            setDrawerSession({
                              ...original,
                              entries: {...original.entries},
                            });
                          }
                          setDrawerMode('view');
                        } else {
                          closeDrawer();
                        }
                      }}
                      className="px-3.5 py-2 rounded-[2px] border border-[#C24172]/25 bg-white text-xs font-medium text-[#4A152C] hover:bg-[#FCEAF0] transition-colors cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      onClick={handleSave}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-[2px] bg-[#C24172] text-white text-xs font-medium hover:bg-[#A83460] transition-colors cursor-pointer"
                    >
                      <Save className="w-3.5 h-3.5" />
                      <span>Save</span>
                    </button>
                  </>
                )}
              </div>
            </div>

            {/* Pinned Toolbar inside Sheet */}
            <div className="px-6 py-3 border-b border-[#C24172]/15 bg-[#FDF6F8] flex flex-wrap items-center justify-between gap-4 shrink-0">
              {drawerMode === 'view' ? (
                <div className="flex items-center gap-6 text-sm font-mono tabular-nums">
                  <span className="text-emerald-700 font-semibold">
                    Present: {drawerCounts.present}
                  </span>
                  <span className="text-red-700 font-semibold">
                    Absent: {drawerCounts.absent}
                  </span>
                </div>
              ) : (
                <div className="flex items-center gap-3">
                  <input
                    type="date"
                    aria-label="Workshop date"
                    value={drawerSession.date}
                    onChange={(e) => {
                      if (e.target.value) {
                        setDrawerSession((prev) =>
                          prev ? {...prev, date: e.target.value} : prev,
                        );
                      }
                    }}
                    className="px-3 py-1.5 rounded-[2px] border border-[#C24172]/25 bg-white text-xs font-mono tabular-nums text-[#4A152C] focus:outline-none focus:border-[#C24172]"
                  />
                  <span className="text-xs font-semibold text-[#4A152C]">
                    {formatDisplayDate(drawerSession.date)}
                  </span>
                </div>
              )}

              <div className="flex items-center gap-1 p-0.5 bg-[#FCEAF0] border border-[#C24172]/15 rounded-[2px]">
                {(
                  [
                    {id: 'all', label: 'All'},
                    {id: 'board', label: 'Executive Board'},
                    {id: 'members', label: 'Members'},
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setGroupFilter(tab.id)}
                    className={`px-2.5 py-1 text-xs font-medium rounded-[2px] transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      groupFilter === tab.id
                        ? 'bg-[#C24172] text-white'
                        : 'text-[#4A152C] hover:bg-white'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Internally Scrollable Sheet Body */}
            <div className="flex-1 min-h-0 overflow-y-auto bg-white">
              {drawerRoster.length === 0 ? null : drawerMode === 'view' ? (
                <table className="w-full text-left border-collapse">
                  <thead className="sticky top-0 z-10 bg-[#FCEAF0]">
                    <tr className="border-b border-[#C24172]/20 divide-x divide-[#C24172]/12 text-xs font-semibold text-[#4A152C]">
                      <th className="py-2.5 px-5">Member</th>
                      <th className="py-2.5 px-4">Role</th>
                      <th className="py-2.5 px-4">Status</th>
                      <th className="py-2.5 px-5">Reason</th>
                    </tr>
                  </thead>
                  <tbody className="text-sm">
                    {drawerRoster.map((person) => {
                      const entry = drawerSession.entries[person.id];
                      const status: AttendanceStatus =
                        entry?.status ?? 'unmarked';
                      return (
                        <tr
                          key={person.id}
                          className="border-b border-[#C24172]/15 divide-x divide-[#C24172]/10"
                        >
                          <td className="py-3 px-5">
                            <div className="font-semibold text-[#4A152C]">
                              {person.name}
                            </div>
                            <div className="text-xs text-[#8C4A64]">
                              {person.group === 'board'
                                ? 'Executive Board'
                                : 'Members'}
                            </div>
                          </td>
                          <td className="py-3 px-4 text-xs font-medium text-[#4A152C]">
                            {person.role}
                          </td>
                          <td className="py-3 px-4 text-xs font-semibold">
                            {status === 'present' ? (
                              <span className="text-emerald-700">Present</span>
                            ) : status === 'absent' ? (
                              <span className="text-red-700">
                                Absent ·{' '}
                                {entry?.justified ? 'Justified' : 'Not Justified'}
                              </span>
                            ) : (
                              <span className="text-[#8C4A64]">Unmarked</span>
                            )}
                          </td>
                          <td className="py-3 px-5 text-xs text-[#4A152C]">
                            {status === 'absent'
                              ? entry?.reason?.trim() || '—'
                              : '—'}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              ) : (
                <div className="divide-y divide-[#C24172]/15 px-6">
                  {drawerRoster.map((person) => {
                    const entry = drawerSession.entries[person.id];
                    const status: AttendanceStatus =
                      entry?.status ?? 'unmarked';
                    const reason = entry?.reason ?? '';
                    const justified = entry?.justified ?? false;

                    return (
                      <div key={person.id} className="py-3.5">
                        <div className="flex items-center justify-between gap-4">
                          <div className="min-w-0">
                            <div className="text-sm font-semibold text-[#4A152C] truncate">
                              {person.name}
                            </div>
                            <div className="flex items-center gap-2 text-xs text-[#8C4A64] mt-0.5">
                              <span>
                                {person.group === 'board'
                                  ? 'Executive Board'
                                  : 'Members'}
                              </span>
                              <span aria-hidden="true">·</span>
                              <span>{person.role}</span>
                            </div>
                          </div>

                          <div className="flex items-center gap-2 shrink-0">
                            <button
                              type="button"
                              aria-label={`Mark ${person.name} present`}
                              onClick={() =>
                                toggleDraftStatus(person.id, 'present')
                              }
                              className={`w-10 h-10 rounded-[2px] border flex items-center justify-center transition-colors duration-150 cursor-pointer ${
                                status === 'present'
                                  ? 'bg-emerald-600 border-emerald-700 text-white'
                                  : 'bg-white border-[#C24172]/20 text-emerald-700 hover:bg-emerald-50 hover:border-emerald-600'
                              }`}
                            >
                              <Check className="w-4 h-4" strokeWidth={2.5} />
                            </button>

                            <button
                              type="button"
                              aria-label={`Mark ${person.name} absent`}
                              onClick={() =>
                                toggleDraftStatus(person.id, 'absent')
                              }
                              className={`w-10 h-10 rounded-[2px] border flex items-center justify-center transition-colors duration-150 cursor-pointer ${
                                status === 'absent'
                                  ? 'bg-red-600 border-red-700 text-white'
                                  : 'bg-white border-[#C24172]/20 text-red-700 hover:bg-red-50 hover:border-red-600'
                              }`}
                            >
                              <X className="w-4 h-4" strokeWidth={2.5} />
                            </button>
                          </div>
                        </div>

                        {status === 'absent' && (
                          <div className="mt-3 flex flex-wrap items-center gap-2.5 pt-2.5 border-t border-[#C24172]/10">
                            <input
                              type="text"
                              value={reason}
                              onChange={(e) =>
                                updateDraftEntry(person.id, {
                                  status: 'absent',
                                  reason: e.target.value,
                                  justified,
                                })
                              }
                              placeholder="Reason..."
                              className="flex-1 min-w-[200px] px-3 py-1.5 rounded-[2px] border border-[#C24172]/20 bg-white text-sm text-[#4A152C] placeholder:text-[#8C4A64]/55 focus:outline-none focus:border-[#C24172]"
                            />

                            <div className="flex items-center gap-1 p-0.5 bg-[#FCEAF0] border border-[#C24172]/15 rounded-[2px]">
                              <button
                                type="button"
                                onClick={() =>
                                  updateDraftEntry(person.id, {
                                    status: 'absent',
                                    reason,
                                    justified: false,
                                  })
                                }
                                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[2px] text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                                  !justified
                                    ? 'bg-red-600 text-white'
                                    : 'text-[#4A152C] hover:bg-white'
                                }`}
                              >
                                <AlertCircle className="w-3.5 h-3.5" />
                                <span>Not Justified</span>
                              </button>

                              <button
                                type="button"
                                onClick={() =>
                                  updateDraftEntry(person.id, {
                                    status: 'absent',
                                    reason,
                                    justified: true,
                                  })
                                }
                                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[2px] text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                                  justified
                                    ? 'bg-[#C24172] text-white'
                                    : 'text-[#4A152C] hover:bg-white'
                                }`}
                              >
                                <FileCheck className="w-3.5 h-3.5" />
                                <span>Justified</span>
                              </button>
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
