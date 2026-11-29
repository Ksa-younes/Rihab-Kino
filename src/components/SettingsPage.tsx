import {FormEvent, useState} from 'react';
import {
  ArrowLeftRight,
  Check,
  Pencil,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import {ClubMember, MemberGroup} from '../types';

interface SettingsPageProps {
  members: ClubMember[];
  roles: string[];
  onAddMember: (
    name: string,
    phone: string,
    group: MemberGroup,
    role: string,
  ) => void;
  onUpdateMember: (id: string, patch: Partial<ClubMember>) => void;
  onDeleteMember: (id: string) => void;
  onAddRole: (roleName: string) => void;
  onDeleteRole: (roleName: string) => void;
}

export function SettingsPage({
  members,
  roles,
  onAddMember,
  onUpdateMember,
  onDeleteMember,
  onAddRole,
  onDeleteRole,
}: SettingsPageProps) {
  const [newName, setNewName] = useState('');
  const [newPhone, setNewPhone] = useState('');
  const [newGroup, setNewGroup] = useState<MemberGroup>('members');
  const [newRole, setNewRole] = useState(roles[0] ?? 'Member');
  const [newRoleInput, setNewRoleInput] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingName, setEditingName] = useState('');
  const [editingPhoneId, setEditingPhoneId] = useState<string | null>(null);
  const [editingPhone, setEditingPhone] = useState('');

  const boardMembers = members
    .filter((m) => m.group === 'board')
    .sort((a, b) => a.name.localeCompare(b.name));

  const generalMembers = members
    .filter((m) => m.group === 'members')
    .sort((a, b) => a.name.localeCompare(b.name));

  const roleUsageCount = (roleName: string) =>
    members.filter((m) => m.role === roleName).length;

  const handleAddPerson = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = newName.trim();
    if (!trimmed) return;
    onAddMember(trimmed, newPhone.trim(), newGroup, newRole || 'Member');
    setNewName('');
    setNewPhone('');
  };

  const handleCreateRole = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = newRoleInput.trim();
    if (!trimmed) return;
    onAddRole(trimmed);
    setNewRole(trimmed);
    setNewRoleInput('');
  };

  const startEdit = (person: ClubMember) => {
    setEditingId(person.id);
    setEditingName(person.name);
  };

  const saveEdit = (id: string) => {
    const trimmed = editingName.trim();
    if (trimmed) {
      onUpdateMember(id, {name: trimmed});
    }
    setEditingId(null);
    setEditingName('');
  };

  const startEditPhone = (person: ClubMember) => {
    setEditingPhoneId(person.id);
    setEditingPhone(person.phone ?? '');
  };

  const saveEditPhone = (id: string) => {
    onUpdateMember(id, {phone: editingPhone.trim()});
    setEditingPhoneId(null);
    setEditingPhone('');
  };

  const renderGroupTable = (
    title: string,
    list: ClubMember[],
    targetGroup: MemberGroup,
  ) => (
    <section className="card-surface rounded-[3px] flex flex-col min-h-0 overflow-hidden">
      <div className="px-4 py-3 border-b border-[#C24172]/15 flex items-center justify-between shrink-0 bg-white">
        <h2 className="text-sm font-bold text-[#4A152C]">{title}</h2>
        <span className="font-mono text-xs tabular-nums text-[#8C4A64]">
          {list.length}
        </span>
      </div>

      <div className="flex-1 min-h-0 overflow-y-auto bg-white">
        {list.length > 0 && (
          <table className="w-full text-left border-collapse">
            <thead className="sticky top-0 z-10 bg-[#FCEAF0]">
              <tr className="border-b border-[#C24172]/20 divide-x divide-[#C24172]/12 text-xs font-semibold text-[#4A152C]">
                <th className="py-2 px-4">Name</th>
                <th className="py-2 px-3">Phone</th>
                <th className="py-2 px-3">Role</th>
                <th className="py-2 px-3">Workshops</th>
                <th className="py-2 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="text-sm">
              {list.map((person) => {
                const isEditing = editingId === person.id;
                const roleOptions = roles.includes(person.role)
                  ? roles
                  : [person.role, ...roles];

                return (
                  <tr
                    key={person.id}
                    className="border-b border-[#C24172]/15 divide-x divide-[#C24172]/10 hover:bg-[#FDF6F8] transition-colors"
                  >
                    <td className="py-2.5 px-4">
                      {isEditing ? (
                        <div className="flex items-center gap-1.5">
                          <input
                            type="text"
                            value={editingName}
                            onChange={(e) => setEditingName(e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') saveEdit(person.id);
                              if (e.key === 'Escape') setEditingId(null);
                            }}
                            autoFocus
                            className="w-full max-w-[200px] px-2.5 py-1 rounded-[2px] border border-[#C24172] bg-white text-sm text-[#4A152C] focus:outline-none"
                          />
                          <button
                            type="button"
                            aria-label="Save name"
                            onClick={() => saveEdit(person.id)}
                            className="p-1.5 rounded-[2px] bg-[#C24172] text-white cursor-pointer"
                          >
                            <Check className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            aria-label="Cancel edit"
                            onClick={() => setEditingId(null)}
                            className="p-1.5 rounded-[2px] border border-[#C24172]/20 bg-white text-[#4A152C] cursor-pointer"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ) : (
                        <div className="flex items-center gap-1.5">
                          <span className="font-semibold text-[#4A152C]">
                            {person.name}
                          </span>
                          <button
                            type="button"
                            aria-label={`Edit ${person.name}`}
                            onClick={() => startEdit(person)}
                            className="p-1 rounded-[2px] text-[#8C4A64] hover:text-[#4A152C] hover:bg-[#FCEAF0] cursor-pointer"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      )}
                    </td>

                    <td className="py-2.5 px-3">
                      {editingPhoneId === person.id ? (
                        <input
                          type="tel"
                          value={editingPhone}
                          onChange={(e) => setEditingPhone(e.target.value)}
                          onBlur={() => saveEditPhone(person.id)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') saveEditPhone(person.id);
                            if (e.key === 'Escape') {
                              setEditingPhoneId(null);
                              setEditingPhone('');
                            }
                          }}
                          autoFocus
                          placeholder="06..."
                          className="w-32 px-2 py-1 rounded-[2px] border border-[#C24172] bg-white font-mono text-xs tabular-nums text-[#4A152C] focus:outline-none"
                        />
                      ) : (
                        <button
                          type="button"
                          onClick={() => startEditPhone(person)}
                          className="text-left font-mono text-xs tabular-nums text-[#4A152C] hover:text-[#C24172] cursor-pointer"
                        >
                          {person.phone ? (
                            person.phone
                          ) : (
                            <span className="text-[#8C4A64]/60 font-sans">
                              Add phone
                            </span>
                          )}
                        </button>
                      )}
                    </td>

                    <td className="py-2.5 px-3">
                      <select
                        aria-label={`Role for ${person.name}`}
                        value={person.role}
                        onChange={(e) =>
                          onUpdateMember(person.id, {role: e.target.value})
                        }
                        className="px-2.5 py-1 rounded-[2px] border border-[#C24172]/20 bg-white text-xs font-medium text-[#4A152C] focus:outline-none focus:border-[#C24172]"
                      >
                        {roleOptions.map((role) => (
                          <option key={role} value={role}>
                            {role}
                          </option>
                        ))}
                      </select>
                    </td>

                    <td className="py-2.5 px-3">
                      <button
                        type="button"
                        onClick={() =>
                          onUpdateMember(person.id, {
                            inWorkshop: !person.inWorkshop,
                          })
                        }
                        className={`px-2.5 py-1 rounded-[2px] border text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                          person.inWorkshop
                            ? 'bg-[#C24172] border-[#C24172] text-white'
                            : 'bg-white border-[#C24172]/20 text-[#8C4A64] hover:text-[#4A152C]'
                        }`}
                      >
                        {person.inWorkshop ? 'Included' : 'Excluded'}
                      </button>
                    </td>

                    <td className="py-2.5 px-4 text-right">
                      <div className="inline-flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() =>
                            onUpdateMember(person.id, {
                              group:
                                targetGroup === 'board' ? 'members' : 'board',
                            })
                          }
                          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[2px] border border-[#C24172]/20 bg-white text-xs font-medium text-[#4A152C] hover:bg-[#FCEAF0] transition-colors whitespace-nowrap cursor-pointer"
                        >
                          <ArrowLeftRight className="w-3.5 h-3.5" />
                          <span>
                            {targetGroup === 'board'
                              ? 'To Members'
                              : 'To Board'}
                          </span>
                        </button>

                        <button
                          type="button"
                          aria-label={`Remove ${person.name}`}
                          onClick={() => onDeleteMember(person.id)}
                          className="p-1.5 rounded-[2px] border border-[#C24172]/20 bg-white text-[#8C4A64] hover:text-red-700 hover:border-red-300 hover:bg-red-50 transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>
    </section>
  );

  return (
    <div className="h-full flex flex-col min-h-0 gap-4">
      <div className="flex items-center justify-between gap-4 shrink-0">
        <h1 className="text-2xl font-bold tracking-tight text-[#4A152C]">
          Settings
        </h1>
      </div>

      {/* Pinned Add Person Bar */}
      <section className="card-surface rounded-[3px] p-4 shrink-0">
        <form
          onSubmit={handleAddPerson}
          className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end"
        >
          <div className="sm:col-span-4">
            <label
              htmlFor="person-name"
              className="block text-xs font-semibold text-[#8C4A64] mb-1"
            >
              Add Person
            </label>
            <input
              id="person-name"
              type="text"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="Full name..."
              className="w-full px-3 py-2 rounded-[2px] border border-[#C24172]/25 bg-white text-sm text-[#4A152C] placeholder:text-[#8C4A64]/55 focus:outline-none focus:border-[#C24172]"
            />
          </div>

          <div className="sm:col-span-2">
            <label
              htmlFor="person-phone"
              className="block text-xs font-semibold text-[#8C4A64] mb-1"
            >
              Phone
            </label>
            <input
              id="person-phone"
              type="tel"
              value={newPhone}
              onChange={(e) => setNewPhone(e.target.value)}
              placeholder="06..."
              className="w-full px-3 py-2 rounded-[2px] border border-[#C24172]/25 bg-white font-mono text-sm tabular-nums text-[#4A152C] placeholder:text-[#8C4A64]/55 focus:outline-none focus:border-[#C24172]"
            />
          </div>

          <div className="sm:col-span-2">
            <label
              htmlFor="person-group"
              className="block text-xs font-semibold text-[#8C4A64] mb-1"
            >
              Group
            </label>
            <select
              id="person-group"
              value={newGroup}
              onChange={(e) => setNewGroup(e.target.value as MemberGroup)}
              className="w-full px-3 py-2 rounded-[2px] border border-[#C24172]/25 bg-white text-sm text-[#4A152C] focus:outline-none focus:border-[#C24172]"
            >
              <option value="board">Executive Board</option>
              <option value="members">Members</option>
            </select>
          </div>

          <div className="sm:col-span-2">
            <label
              htmlFor="person-role"
              className="block text-xs font-semibold text-[#8C4A64] mb-1"
            >
              Role
            </label>
            <select
              id="person-role"
              value={newRole}
              onChange={(e) => setNewRole(e.target.value)}
              className="w-full px-3 py-2 rounded-[2px] border border-[#C24172]/25 bg-white text-sm text-[#4A152C] focus:outline-none focus:border-[#C24172]"
            >
              {roles.map((role) => (
                <option key={role} value={role}>
                  {role}
                </option>
              ))}
            </select>
          </div>

          <div className="sm:col-span-2">
            <button
              type="submit"
              className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-[2px] bg-[#C24172] text-white text-sm font-medium hover:bg-[#A83460] transition-colors whitespace-nowrap cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Add</span>
            </button>
          </div>
        </form>
      </section>

      {/* Locked-Height Split */}
      <div className="flex-1 min-h-0 grid grid-cols-1 xl:grid-cols-12 gap-4">
        <div className="xl:col-span-8 grid grid-rows-2 gap-4 min-h-0 h-full">
          {renderGroupTable('Executive Board', boardMembers, 'board')}
          {renderGroupTable('Members', generalMembers, 'members')}
        </div>

        <section className="xl:col-span-4 card-surface rounded-[3px] flex flex-col min-h-0 h-full overflow-hidden">
          <div className="px-4 py-3 border-b border-[#C24172]/15 flex items-center justify-between shrink-0 bg-white">
            <h2 className="text-sm font-bold text-[#4A152C]">Club Roles</h2>
            <span className="font-mono text-xs tabular-nums text-[#8C4A64]">
              {roles.length}
            </span>
          </div>

          <form
            onSubmit={handleCreateRole}
            className="px-4 py-3 border-b border-[#C24172]/12 flex gap-2 shrink-0 bg-[#FDF6F8]"
          >
            <input
              type="text"
              value={newRoleInput}
              onChange={(e) => setNewRoleInput(e.target.value)}
              placeholder="New role..."
              className="flex-1 min-w-0 px-3 py-1.5 rounded-[2px] border border-[#C24172]/25 bg-white text-sm text-[#4A152C] placeholder:text-[#8C4A64]/55 focus:outline-none focus:border-[#C24172]"
            />
            <button
              type="submit"
              className="px-3.5 py-1.5 rounded-[2px] bg-[#C24172] text-white text-xs font-medium hover:bg-[#A83460] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Add Role
            </button>
          </form>

          <div className="flex-1 min-h-0 overflow-y-auto">
            <table className="w-full text-left border-collapse">
              <thead className="sticky top-0 z-10 bg-[#FCEAF0]">
                <tr className="border-b border-[#C24172]/20 divide-x divide-[#C24172]/12 text-xs font-semibold text-[#4A152C]">
                  <th className="py-2 px-4">Role</th>
                  <th className="py-2 px-3 text-right">Assigned</th>
                  <th className="py-2 px-4 text-right">Remove</th>
                </tr>
              </thead>
              <tbody className="text-sm">
                {roles.map((role) => (
                  <tr
                    key={role}
                    className="border-b border-[#C24172]/15 divide-x divide-[#C24172]/10 hover:bg-[#FDF6F8]"
                  >
                    <td className="py-2.5 px-4 font-medium text-[#4A152C]">
                      {role}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono text-xs tabular-nums text-[#8C4A64]">
                      {roleUsageCount(role)}
                    </td>
                    <td className="py-2.5 px-4 text-right">
                      {roles.length > 1 && (
                        <button
                          type="button"
                          aria-label={`Remove role ${role}`}
                          onClick={() => onDeleteRole(role)}
                          className="p-1 rounded-[2px] text-[#8C4A64] hover:text-red-700 hover:bg-red-50 transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </div>
  );
}
