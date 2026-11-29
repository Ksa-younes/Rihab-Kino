import {useEffect, useMemo, useRef, useState} from 'react';
import {ArrowRight, Monitor} from 'lucide-react';
import {SettingsPage} from './components/SettingsPage';
import {Sidebar} from './components/Sidebar';
import {
  computeUnjustifiedMembers,
  UnjustifiedPage,
} from './components/UnjustifiedPage';
import {WorkshopsPage} from './components/WorkshopsPage';
import {
  addMemberToSupabase,
  addRoleToSupabase,
  clearSessionPassword,
  createId,
  DEFAULT_STATE,
  deleteMemberFromSupabase,
  deleteRoleFromSupabase,
  deleteWorkshopFromSupabase,
  getSessionPassword,
  loadClubStateFromSupabase,
  saveWorkshopToSupabase,
  setSessionPassword,
  SupabaseAuthBlockedError,
  updateMemberInSupabase,
} from './storage';
import {
  ActivePage,
  ClubMember,
  ClubState,
  MemberGroup,
  WorkshopSession,
} from './types';

export default function App() {
  const [unlocked, setUnlocked] = useState(() => Boolean(getSessionPassword()));
  const [passcode, setPasscode] = useState('');
  const [passcodeError, setPasscodeError] = useState(false);
  const [state, setState] = useState<ClubState>(DEFAULT_STATE);
  const [activePage, setActivePage] = useState<ActivePage>('workshops');
  const dbQueueRef = useRef<Promise<void>>(Promise.resolve());
  const mutationEpochRef = useRef(0);
  const unlockingRef = useRef(false);

  const handleBlocked = () => {
    clearSessionPassword();
    setState(DEFAULT_STATE);
    setUnlocked(false);
    setPasscode('');
    setPasscodeError(true);
  };

  const enqueueDb = (task: () => Promise<void>) => {
    mutationEpochRef.current += 1;
    dbQueueRef.current = dbQueueRef.current
      .then(task)
      .catch((err) => {
        if (err instanceof SupabaseAuthBlockedError) {
          handleBlocked();
          return;
        }
        console.error('Supabase sync failed:', err);
      });
  };

  const refreshFromSupabase = () => {
    if (!getSessionPassword()) {
      handleBlocked();
      return;
    }
    const requestEpoch = ++mutationEpochRef.current;
    dbQueueRef.current = dbQueueRef.current
      .then(async () => {
        const loaded = await loadClubStateFromSupabase();
        if (mutationEpochRef.current === requestEpoch) {
          setState(loaded);
        }
      })
      .catch((err) => {
        if (err instanceof SupabaseAuthBlockedError) {
          handleBlocked();
          return;
        }
        console.error('Failed to load data from Supabase:', err);
      });
  };

  useEffect(() => {
    if (getSessionPassword()) {
      refreshFromSupabase();
    }
  }, []);

  const handleSelectPage = (page: ActivePage) => {
    setActivePage(page);
    refreshFromSupabase();
  };

  const allUnjustifiedMembers = useMemo(
    () => computeUnjustifiedMembers(state.members, state.workshops),
    [state.members, state.workshops],
  );

  const strictFlaggedCount = useMemo(
    () =>
      allUnjustifiedMembers.filter((item) => item.missedSessions.length > 3)
        .length,
    [allUnjustifiedMembers],
  );

  const handleSaveWorkshop = (session: WorkshopSession) => {
    setState((prev) => {
      const exists = prev.workshops.some((w) => w.id === session.id);
      if (exists) {
        return {
          ...prev,
          workshops: prev.workshops.map((w) =>
            w.id === session.id ? session : w,
          ),
        };
      }
      return {
        ...prev,
        workshops: [session, ...prev.workshops],
      };
    });
    enqueueDb(() => saveWorkshopToSupabase(session));
  };

  const handleDeleteWorkshop = (workshopId: string) => {
    setState((prev) => ({
      ...prev,
      workshops: prev.workshops.filter((w) => w.id !== workshopId),
    }));
    enqueueDb(() => deleteWorkshopFromSupabase(workshopId));
  };

  const handleAddMember = (
    name: string,
    phone: string,
    group: MemberGroup,
    role: string,
  ) => {
    const newMember: ClubMember = {
      id: createId('m'),
      name,
      phone,
      group,
      role,
      inWorkshop: true,
    };
    setState((prev) => ({
      ...prev,
      members: [...prev.members, newMember],
    }));
    enqueueDb(() => addMemberToSupabase(newMember));
  };

  const handleUpdateMember = (id: string, patch: Partial<ClubMember>) => {
    setState((prev) => ({
      ...prev,
      members: prev.members.map((m) => (m.id === id ? {...m, ...patch} : m)),
    }));
    enqueueDb(() => updateMemberInSupabase(id, patch));
  };

  const handleDeleteMember = (id: string) => {
    setState((prev) => ({
      ...prev,
      members: prev.members.filter((m) => m.id !== id),
    }));
    enqueueDb(() => deleteMemberFromSupabase(id));
  };

  const handleAddRole = (roleName: string) => {
    const exists = state.roles.some(
      (r) => r.toLowerCase() === roleName.toLowerCase(),
    );
    if (exists) return;

    setState((prev) => {
      const alreadyExists = prev.roles.some(
        (r) => r.toLowerCase() === roleName.toLowerCase(),
      );
      if (alreadyExists) return prev;
      return {
        ...prev,
        roles: [...prev.roles, roleName],
      };
    });
    enqueueDb(() => addRoleToSupabase(roleName));
  };

  const handleDeleteRole = (roleName: string) => {
    setState((prev) => ({
      ...prev,
      roles: prev.roles.filter((r) => r !== roleName),
    }));
    enqueueDb(() => deleteRoleFromSupabase(roleName));
  };

  return (
    <>
      <div className="lg:hidden h-screen w-screen flex flex-col items-center justify-center bg-white text-black p-6 text-center gap-3">
        <Monitor className="w-8 h-8 text-black" strokeWidth={1.5} />
        <p className="text-sm font-normal text-black">
          This platform is available on desktop computers only.
        </p>
      </div>

      {!unlocked ? (
        <div className="hidden lg:flex h-screen w-screen items-center justify-center bg-[#FDF6F8]">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (unlockingRef.current) return;
              if (!passcode) {
                setPasscodeError(true);
                return;
              }
              unlockingRef.current = true;
              setSessionPassword(passcode);
              try {
                const loaded = await loadClubStateFromSupabase();
                mutationEpochRef.current += 1;
                setState(loaded);
                setUnlocked(true);
                setPasscode('');
                setPasscodeError(false);
              } catch (err) {
                console.error('Unlock check failed:', err);
                clearSessionPassword();
                setState(DEFAULT_STATE);
                setUnlocked(false);
                setPasscodeError(true);
                setPasscode('');
              } finally {
                unlockingRef.current = false;
              }
            }}
            className="flex items-center gap-2"
          >
            <input
              type="password"
              inputMode="numeric"
              autoFocus
              aria-label="Passcode"
              value={passcode}
              onChange={(e) => {
                setPasscode(e.target.value);
                if (passcodeError) setPasscodeError(false);
              }}
              className={`w-56 px-3.5 py-2.5 rounded-[2px] border bg-white text-center font-mono text-sm tracking-[0.25em] text-[#4A152C] focus:outline-none transition-colors ${
                passcodeError
                  ? 'border-red-600 focus:border-red-600'
                  : 'border-[#C24172]/30 focus:border-[#C24172]'
              }`}
            />
            <button
              type="submit"
              aria-label="Unlock"
              className="h-[42px] px-4 rounded-[2px] bg-[#C24172] text-white hover:bg-[#A83460] transition-colors flex items-center justify-center cursor-pointer"
            >
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>
        </div>
      ) : (
        <div className="hidden lg:flex h-screen w-screen overflow-hidden bg-[#FDF6F8] text-[#4A152C]">
          <Sidebar
            activePage={activePage}
            onSelectPage={handleSelectPage}
            flaggedCount={strictFlaggedCount}
          />

      <main className="flex-1 min-w-0 h-full overflow-hidden p-6">
        <div className="max-w-[1280px] mx-auto h-full flex flex-col min-h-0">
          {activePage === 'workshops' && (
            <WorkshopsPage
              members={state.members}
              workshops={state.workshops}
              onSaveWorkshop={handleSaveWorkshop}
              onDeleteWorkshop={handleDeleteWorkshop}
            />
          )}

          {activePage === 'unjustified' && (
            <UnjustifiedPage unjustifiedMembers={allUnjustifiedMembers} />
          )}

          {activePage === 'settings' && (
            <SettingsPage
              members={state.members}
              roles={state.roles}
              onAddMember={handleAddMember}
              onUpdateMember={handleUpdateMember}
              onDeleteMember={handleDeleteMember}
              onAddRole={handleAddRole}
              onDeleteRole={handleDeleteRole}
            />
            )}
          </div>
        </main>
        </div>
      )}
    </>
  );
}
