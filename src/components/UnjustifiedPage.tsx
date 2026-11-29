import {useMemo, useState} from 'react';
import {Filter, FilterX} from 'lucide-react';
import {formatDisplayDate} from '../storage';
import {ClubMember, WorkshopSession} from '../types';

export interface FlaggedPerson {
  member: ClubMember;
  missedSessions: Array<{
    workshopId: string;
    date: string;
    reason: string;
  }>;
}

export function computeUnjustifiedMembers(
  members: ClubMember[],
  workshops: WorkshopSession[],
): FlaggedPerson[] {
  const memberMap = new Map<string, ClubMember>();
  for (const m of members) {
    memberMap.set(m.id, m);
  }

  const missedByMember = new Map<
    string,
    Array<{workshopId: string; date: string; reason: string}>
  >();

  for (const workshop of workshops) {
    for (const [memberId, entry] of Object.entries(workshop.entries)) {
      if (entry.status === 'absent' && !entry.justified) {
        const list = missedByMember.get(memberId) ?? [];
        list.push({
          workshopId: workshop.id,
          date: workshop.date,
          reason: entry.reason.trim(),
        });
        missedByMember.set(memberId, list);
      }
    }
  }

  const list: FlaggedPerson[] = [];
  for (const [memberId, missedSessions] of missedByMember.entries()) {
    if (missedSessions.length >= 1) {
      const member = memberMap.get(memberId);
      if (member) {
        list.push({
          member,
          missedSessions: [...missedSessions].sort((a, b) =>
            b.date.localeCompare(a.date),
          ),
        });
      }
    }
  }

  return list.sort(
    (a, b) => b.missedSessions.length - a.missedSessions.length,
  );
}

interface UnjustifiedPageProps {
  unjustifiedMembers: FlaggedPerson[];
}

export function UnjustifiedPage({unjustifiedMembers}: UnjustifiedPageProps) {
  const [showAll, setShowAll] = useState(false);
  const [expandedKey, setExpandedKey] = useState<string | null>(null);

  const visibleMembers = useMemo(() => {
    if (showAll) return unjustifiedMembers;
    return unjustifiedMembers.filter((item) => item.missedSessions.length > 3);
  }, [unjustifiedMembers, showAll]);

  const totalMissed = visibleMembers.reduce(
    (sum, item) => sum + item.missedSessions.length,
    0,
  );

  return (
    <div className="h-full flex flex-col min-h-0 gap-4">
      <div className="flex items-center justify-between gap-4 shrink-0">
        <h1 className="text-2xl font-bold tracking-tight text-[#4A152C]">
          3+ Unjustified Absences
        </h1>

        <button
          type="button"
          onClick={() => setShowAll((prev) => !prev)}
          aria-label={
            showAll
              ? 'Filter to 3+ absences only'
              : 'Show all members with 1+ absences'
          }
          title={
            showAll
              ? 'Filter to 3+ absences only'
              : 'Show all members with 1+ absences'
          }
          className={`w-9 h-9 rounded-[2px] border flex items-center justify-center transition-colors shrink-0 cursor-pointer ${
            showAll
              ? 'bg-white border-[#C24172]/25 text-[#4A152C] hover:bg-[#FCEAF0]'
              : 'bg-[#C24172] border-[#C24172] text-white hover:bg-[#A83460]'
          }`}
        >
          {showAll ? (
            <FilterX className="w-4 h-4" />
          ) : (
            <Filter className="w-4 h-4" />
          )}
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 shrink-0">
        <div className="card-surface rounded-[3px] p-4">
          <div className="text-xs font-medium text-[#8C4A64]">
            {showAll ? 'Members' : 'Flagged Members'}
          </div>
          <div className="mt-1.5 text-3xl font-bold font-mono tabular-nums text-red-700">
            {visibleMembers.length}
          </div>
        </div>

        <div className="card-surface rounded-[3px] p-4">
          <div className="text-xs font-medium text-[#8C4A64]">
            Total Missed Workshops
          </div>
          <div className="mt-1.5 text-3xl font-bold font-mono tabular-nums text-[#4A152C]">
            {totalMissed}
          </div>
        </div>
      </div>

      <section className="card-surface rounded-[3px] flex-1 min-h-0 flex flex-col overflow-hidden">
        <div className="flex-1 min-h-0 overflow-y-auto bg-white">
          {visibleMembers.length > 0 && (
            <table className="w-full text-left border-collapse">
              <thead className="sticky top-0 z-10 bg-[#FCEAF0]">
                <tr className="border-b-2 border-[#C24172]/30 divide-x divide-[#C24172]/12 text-xs font-semibold text-[#4A152C]">
                  <th className="py-2.5 px-5">Member</th>
                  <th className="py-2.5 px-4">Group</th>
                  <th className="py-2.5 px-4">Role</th>
                  <th className="py-2.5 px-4 text-right">Count</th>
                  <th className="py-2.5 px-5">Missed Dates</th>
                </tr>
              </thead>
              <tbody className="text-sm">
                {visibleMembers.map(({member, missedSessions}) => (
                  <tr
                    key={member.id}
                    className="border-b-2 border-[#C24172]/35 divide-x divide-[#C24172]/10 align-middle"
                  >
                    <td className="py-3 px-5 font-semibold text-[#4A152C]">
                      {member.name}
                    </td>
                    <td className="py-3 px-4 text-xs text-[#8C4A64]">
                      {member.group === 'board' ? 'Executive Board' : 'Members'}
                    </td>
                    <td className="py-3 px-4 text-xs font-medium text-[#4A152C]">
                      {member.role}
                    </td>
                    <td className="py-3 px-4 text-right font-mono font-bold tabular-nums text-red-700">
                      {missedSessions.length}
                    </td>
                    <td className="p-0">
                      <div className="divide-y divide-[#C24172]/12">
                        {missedSessions.map((missed, idx) => {
                          const key = `${member.id}-${missed.workshopId}-${idx}`;
                          const isExpanded = expandedKey === key;

                          return (
                            <button
                              key={key}
                              type="button"
                              onClick={() =>
                                setExpandedKey(isExpanded ? null : key)
                              }
                              className="w-full text-left px-4 py-2.5 hover:bg-[#FDF6F8] transition-colors cursor-pointer block"
                            >
                              <div className="flex items-center justify-between gap-4">
                                <span className="font-mono text-xs font-semibold tabular-nums text-[#4A152C]">
                                  {missed.date}
                                </span>
                                <span className="text-xs text-[#8C4A64]">
                                  {formatDisplayDate(missed.date)}
                                </span>
                              </div>
                              {isExpanded && (
                                <div className="mt-1.5 pt-1.5 border-t border-[#C24172]/10 text-xs text-[#4A152C]">
                                  {missed.reason || 'No reason recorded'}
                                </div>
                              )}
                            </button>
                          );
                        })}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </section>
    </div>
  );
}
