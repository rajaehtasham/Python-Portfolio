import { useState } from 'react';
import { Search, Users, UserPlus, Check } from 'lucide-react';
import { Modal } from '@/components/ui/Modal';
import { Avatar } from '@/components/ui/Avatar';

export function NewConversationModal({
  isOpen,
  onClose,
  users,
  onStartDirect,
  onCreateGroup,
}) {
  const [mode, setMode] = useState('direct'); // direct | group
  const [query, setQuery] = useState('');
  const [groupName, setGroupName] = useState('');
  const [selectedIds, setSelectedIds] = useState([]);

  const filteredUsers = users.filter((u) => {
    const q = query.trim().toLowerCase();
    if (!q) return true;
    return (
      u.display_name.toLowerCase().includes(q) ||
      u.username.toLowerCase().includes(q)
    );
  });

  const toggleMember = (id) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const handleResetAndClose = () => {
    setQuery('');
    setGroupName('');
    setSelectedIds([]);
    setMode('direct');
    onClose();
  };

  const handleCreateGroup = (e) => {
    e.preventDefault();
    if (!groupName.trim() || selectedIds.length === 0) return;
    onCreateGroup(groupName, selectedIds);
    handleResetAndClose();
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={handleResetAndClose}
      title="Start a conversation"
      subtitle="Message a teammate directly or spin up a focused group channel."
    >
      <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-[#F7F8FC] dark:bg-[#182230] border border-[#EAECF0] dark:border-[#1D2939] mb-4">
        <button
          type="button"
          onClick={() => setMode('direct')}
          className={`flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
            mode === 'direct'
              ? 'bg-white dark:bg-[#101828] text-[#101828] dark:text-white shadow-xs'
              : 'text-[#667085] dark:text-[#98A2B3]'
          }`}
        >
          <UserPlus className="w-3.5 h-3.5" />
          Direct message
        </button>
        <button
          type="button"
          onClick={() => setMode('group')}
          className={`flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
            mode === 'group'
              ? 'bg-white dark:bg-[#101828] text-[#101828] dark:text-white shadow-xs'
              : 'text-[#667085] dark:text-[#98A2B3]'
          }`}
        >
          <Users className="w-3.5 h-3.5" />
          New group
        </button>
      </div>

      {mode === 'group' && (
        <div className="mb-3">
          <label className="block text-xs font-medium text-[#101828] dark:text-white mb-1.5">
            Group name
          </label>
          <input
            type="text"
            value={groupName}
            onChange={(e) => setGroupName(e.target.value)}
            placeholder="e.g. Product Launch"
            className="w-full px-3 py-2 text-sm rounded-xl bg-[#F7F8FC] dark:bg-[#182230] border border-[#EAECF0] dark:border-[#1D2939] text-[#101828] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#4361EE]/30 focus:border-[#4361EE]"
          />
        </div>
      )}

      <div className="relative mb-3">
        <Search className="w-4 h-4 text-[#667085] absolute left-3 top-1/2 -translate-y-1/2" />
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search people by name or @username..."
          className="w-full pl-9 pr-3 py-2 text-sm rounded-xl bg-[#F7F8FC] dark:bg-[#182230] border border-[#EAECF0] dark:border-[#1D2939] text-[#101828] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#4361EE]/30 focus:border-[#4361EE]"
        />
      </div>

      <div className="max-h-56 overflow-y-auto space-y-1">
        {filteredUsers.map((user) => {
          const isSelected = selectedIds.includes(user.id);
          return (
            <button
              key={user.id}
              type="button"
              onClick={() => {
                if (mode === 'direct') {
                  onStartDirect(user);
                  handleResetAndClose();
                } else {
                  toggleMember(user.id);
                }
              }}
              className={`w-full flex items-center justify-between p-2.5 rounded-xl transition-colors text-left cursor-pointer ${
                isSelected
                  ? 'bg-[#4361EE]/10 border border-[#4361EE]/30'
                  : 'hover:bg-[#F7F8FC] dark:hover:bg-[#182230] border border-transparent'
              }`}
            >
              <div className="flex items-center gap-3 min-w-0">
                <Avatar
                  name={user.display_name}
                  isOnline={user.is_online}
                  showStatus
                  size="sm"
                />
                <div className="min-w-0">
                  <p className="text-sm font-medium text-[#101828] dark:text-white truncate">
                    {user.display_name}
                  </p>
                  <p className="text-xs text-[#667085] dark:text-[#98A2B3] truncate">
                    @{user.username}
                  </p>
                </div>
              </div>
              {mode === 'group' && (
                <div
                  className={`w-5 h-5 rounded-md border flex items-center justify-center ${
                    isSelected
                      ? 'bg-[#4361EE] border-[#4361EE] text-white'
                      : 'border-[#EAECF0] dark:border-[#344054]'
                  }`}
                >
                  {isSelected && <Check className="w-3.5 h-3.5" />}
                </div>
              )}
            </button>
          );
        })}
        {filteredUsers.length === 0 && (
          <p className="py-6 text-center text-xs text-[#667085] dark:text-[#98A2B3]">
            No matching people found.
          </p>
        )}
      </div>

      {mode === 'group' && (
        <form onSubmit={handleCreateGroup} className="mt-4 pt-3 border-t border-[#EAECF0] dark:border-[#1D2939] flex justify-end gap-2">
          <button
            type="button"
            onClick={handleResetAndClose}
            className="px-3.5 py-2 text-xs font-medium rounded-xl text-[#667085] hover:bg-[#F2F4F7] dark:hover:bg-[#1D2939] cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={!groupName.trim() || selectedIds.length === 0}
            className="px-4 py-2 text-xs font-semibold rounded-xl bg-[#4361EE] hover:bg-[#3651D4] text-white disabled:opacity-45 cursor-pointer disabled:cursor-not-allowed"
          >
            Create group ({selectedIds.length})
          </button>
        </form>
      )}
    </Modal>
  );
}
