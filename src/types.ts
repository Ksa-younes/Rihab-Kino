export type MemberGroup = 'board' | 'members';

export interface ClubMember {
  id: string;
  name: string;
  phone: string;
  group: MemberGroup;
  role: string;
  inWorkshop: boolean;
}

export type AttendanceStatus = 'present' | 'absent' | 'unmarked';

export interface AttendanceEntry {
  memberId: string;
  status: AttendanceStatus;
  reason: string;
  justified: boolean;
}

export interface WorkshopSession {
  id: string;
  date: string; // YYYY-MM-DD
  entries: Record<string, AttendanceEntry>;
  createdAt: string;
}

export interface ClubState {
  members: ClubMember[];
  roles: string[];
  workshops: WorkshopSession[];
}

export type ActivePage = 'workshops' | 'unjustified' | 'settings';
