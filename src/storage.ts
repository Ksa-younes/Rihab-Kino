import {
  AttendanceEntry,
  AttendanceStatus,
  ClubMember,
  ClubState,
  MemberGroup,
  WorkshopSession,
} from './types';

export const DEFAULT_ROLES: string[] = [
  'President',
  'RH',
  'Media',
  'Member',
];

export const DEFAULT_STATE: ClubState = {
  roles: DEFAULT_ROLES,
  members: [],
  workshops: [],
};

const PASSWORD_SESSION_KEY = 'rihab_supabase_password';

const SUPABASE_REST_URL = (
  import.meta.env.VITE_SUPABASE_REST_URL || ''
).replace(/\/+$/, '');
const SUPABASE_PUBLISHABLE_KEY =
  import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY || '';

export class SupabaseAuthBlockedError extends Error {
  constructor(message = 'Request blocked by Supabase policy') {
    super(message);
    this.name = 'SupabaseAuthBlockedError';
  }
}

export function getSessionPassword(): string {
  try {
    return sessionStorage.getItem(PASSWORD_SESSION_KEY) ?? '';
  } catch {
    return '';
  }
}

export function setSessionPassword(password: string): void {
  try {
    sessionStorage.setItem(PASSWORD_SESSION_KEY, password);
  } catch {
    // Ignore storage errors
  }
}

export function clearSessionPassword(): void {
  try {
    sessionStorage.removeItem(PASSWORD_SESSION_KEY);
  } catch {
    // Ignore storage errors
  }
}

interface DbRoleRow {
  name: string;
  sort_order?: number;
  created_at?: string;
}

interface DbMemberRow {
  id: string;
  name: string;
  phone: string | null;
  member_group: string;
  role: string | null;
  in_workshop: boolean | null;
  created_at?: string;
}

interface DbWorkshopRow {
  id: string;
  date: string;
  created_at: string;
}

interface DbAttendanceEntryRow {
  workshop_id: string;
  member_id: string;
  status: string;
  reason: string | null;
  justified: boolean | null;
}

function getHeaders(extra?: Record<string, string>): HeadersInit {
  return {
    apikey: SUPABASE_PUBLISHABLE_KEY,
    password: getSessionPassword(),
    'Content-Type': 'application/json',
    ...extra,
  };
}

function isBlockedResponse(status: number, errorText: string): boolean {
  if (status === 401 || status === 403) {
    return true;
  }
  const lower = errorText.toLowerCase();
  return (
    lower.includes('42501') ||
    lower.includes('row-level security') ||
    lower.includes('permission denied') ||
    lower.includes('unauthorized') ||
    lower.includes('pgrst301') ||
    lower.includes('pgrst302') ||
    lower.includes('invalid password')
  );
}

async function supabaseRequest<T>(
  path: string,
  options: RequestInit = {},
): Promise<T> {
  if (!SUPABASE_REST_URL || !SUPABASE_PUBLISHABLE_KEY) {
    throw new Error('Missing Supabase REST URL or publishable key.');
  }

  const response = await fetch(`${SUPABASE_REST_URL}/${path}`, {
    ...options,
    headers: getHeaders(options.headers as Record<string, string> | undefined),
  });

  if (!response.ok) {
    const errorText = await response.text().catch(() => response.statusText);
    if (isBlockedResponse(response.status, errorText)) {
      throw new SupabaseAuthBlockedError(
        `Supabase blocked request (${response.status}): ${errorText}`,
      );
    }
    throw new Error(`Supabase error (${response.status}): ${errorText}`);
  }

  if (response.status === 204) {
    return undefined as T;
  }

  const text = await response.text();
  if (!text) {
    return undefined as T;
  }

  return JSON.parse(text) as T;
}

function mapMemberFromDb(row: DbMemberRow): ClubMember {
  const group: MemberGroup = row.member_group === 'board' ? 'board' : 'members';
  return {
    id: row.id,
    name: row.name,
    phone: row.phone ?? '',
    group,
    role: row.role ?? 'Member',
    inWorkshop: Boolean(row.in_workshop ?? true),
  };
}

function mapEntryFromDb(row: DbAttendanceEntryRow): AttendanceEntry {
  const status: AttendanceStatus =
    row.status === 'present' || row.status === 'absent'
      ? row.status
      : 'unmarked';

  return {
    memberId: row.member_id,
    status,
    reason: row.reason ?? '',
    justified: Boolean(row.justified ?? false),
  };
}

export async function loadClubStateFromSupabase(): Promise<ClubState> {
  const [roleRows, memberRows, workshopRows, entryRows] = await Promise.all([
    supabaseRequest<DbRoleRow[]>(
      'club_roles?select=name,sort_order,created_at&order=sort_order.asc,created_at.asc',
    ),
    supabaseRequest<DbMemberRow[]>(
      'club_members?select=id,name,phone,member_group,role,in_workshop,created_at&order=created_at.asc',
    ),
    supabaseRequest<DbWorkshopRow[]>(
      'workshops?select=id,date,created_at&order=date.desc,created_at.desc',
    ),
    supabaseRequest<DbAttendanceEntryRow[]>(
      'attendance_entries?select=workshop_id,member_id,status,reason,justified',
    ),
  ]);

  if (
    roleRows.length === 0 &&
    memberRows.length === 0 &&
    workshopRows.length === 0 &&
    entryRows.length === 0
  ) {
    throw new SupabaseAuthBlockedError('Access denied by RLS policy');
  }

  const entriesByWorkshop = new Map<string, Record<string, AttendanceEntry>>();
  for (const row of entryRows) {
    const workshopEntries = entriesByWorkshop.get(row.workshop_id) ?? {};
    workshopEntries[row.member_id] = mapEntryFromDb(row);
    entriesByWorkshop.set(row.workshop_id, workshopEntries);
  }

  const workshops: WorkshopSession[] = workshopRows.map((w) => ({
    id: w.id,
    date: w.date,
    createdAt: w.created_at,
    entries: entriesByWorkshop.get(w.id) ?? {},
  }));

  return {
    roles: roleRows.length > 0 ? roleRows.map((r) => r.name) : DEFAULT_ROLES,
    members: memberRows.map(mapMemberFromDb),
    workshops,
  };
}

export async function saveWorkshopToSupabase(
  session: WorkshopSession,
): Promise<void> {
  await supabaseRequest<void>('workshops?on_conflict=id', {
    method: 'POST',
    headers: {
      Prefer: 'resolution=merge-duplicates,return=minimal',
    },
    body: JSON.stringify({
      id: session.id,
      date: session.date,
      created_at: session.createdAt,
    }),
  });

  const entryRows: DbAttendanceEntryRow[] = Object.values(session.entries).map(
    (entry) => ({
      workshop_id: session.id,
      member_id: entry.memberId,
      status: entry.status,
      reason: entry.reason ?? '',
      justified: Boolean(entry.justified),
    }),
  );

  if (entryRows.length > 0) {
    await supabaseRequest<void>(
      'attendance_entries?on_conflict=workshop_id,member_id',
      {
        method: 'POST',
        headers: {
          Prefer: 'resolution=merge-duplicates,return=minimal',
        },
        body: JSON.stringify(entryRows),
      },
    );
  }
}

export async function deleteWorkshopFromSupabase(
  workshopId: string,
): Promise<void> {
  const encodedId = encodeURIComponent(workshopId);
  await supabaseRequest<void>(
    `attendance_entries?workshop_id=eq.${encodedId}`,
    {
      method: 'DELETE',
    },
  );
  const deleted = await supabaseRequest<DbWorkshopRow[]>(
    `workshops?id=eq.${encodedId}`,
    {
      method: 'DELETE',
      headers: {
        Prefer: 'return=representation',
      },
    },
  );
  if (Array.isArray(deleted) && deleted.length === 0) {
    throw new SupabaseAuthBlockedError('Delete workshop blocked by RLS policy');
  }
}

export async function addMemberToSupabase(member: ClubMember): Promise<void> {
  await supabaseRequest<void>('club_members', {
    method: 'POST',
    headers: {
      Prefer: 'return=minimal',
    },
    body: JSON.stringify({
      id: member.id,
      name: member.name,
      phone: member.phone,
      member_group: member.group,
      role: member.role,
      in_workshop: member.inWorkshop,
    }),
  });
}

export async function updateMemberInSupabase(
  id: string,
  patch: Partial<ClubMember>,
): Promise<void> {
  const body: Record<string, unknown> = {};
  if (patch.name !== undefined) body.name = patch.name;
  if (patch.phone !== undefined) body.phone = patch.phone;
  if (patch.group !== undefined) body.member_group = patch.group;
  if (patch.role !== undefined) body.role = patch.role;
  if (patch.inWorkshop !== undefined) body.in_workshop = patch.inWorkshop;

  if (Object.keys(body).length === 0) return;

  const updated = await supabaseRequest<DbMemberRow[]>(
    `club_members?id=eq.${encodeURIComponent(id)}`,
    {
      method: 'PATCH',
      headers: {
        Prefer: 'return=representation',
      },
      body: JSON.stringify(body),
    },
  );
  if (Array.isArray(updated) && updated.length === 0) {
    throw new SupabaseAuthBlockedError('Update member blocked by RLS policy');
  }
}

export async function deleteMemberFromSupabase(id: string): Promise<void> {
  const deleted = await supabaseRequest<DbMemberRow[]>(
    `club_members?id=eq.${encodeURIComponent(id)}`,
    {
      method: 'DELETE',
      headers: {
        Prefer: 'return=representation',
      },
    },
  );
  if (Array.isArray(deleted) && deleted.length === 0) {
    throw new SupabaseAuthBlockedError('Delete member blocked by RLS policy');
  }
}

export async function addRoleToSupabase(roleName: string): Promise<void> {
  await supabaseRequest<void>('club_roles?on_conflict=name', {
    method: 'POST',
    headers: {
      Prefer: 'resolution=ignore-duplicates,return=minimal',
    },
    body: JSON.stringify({
      name: roleName,
      sort_order: 100,
    }),
  });
}

export async function deleteRoleFromSupabase(roleName: string): Promise<void> {
  const deleted = await supabaseRequest<DbRoleRow[]>(
    `club_roles?name=eq.${encodeURIComponent(roleName)}`,
    {
      method: 'DELETE',
      headers: {
        Prefer: 'return=representation',
      },
    },
  );
  if (Array.isArray(deleted) && deleted.length === 0) {
    throw new SupabaseAuthBlockedError('Delete role blocked by RLS policy');
  }
}

export function getTodayISO(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function formatDisplayDate(isoDate: string): string {
  if (!isoDate) return '';
  const parts = isoDate.split('-').map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return isoDate;
  const [y, m, d] = parts;
  const dateObj = new Date(y, m - 1, d);
  return dateObj.toLocaleDateString('en-GB', {
    weekday: 'short',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export function createId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}
