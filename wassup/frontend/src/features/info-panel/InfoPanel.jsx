import { useState, useEffect } from 'react';
import {
  X,
  BellOff,
  Bell,
  Pin,
  Archive,
  FileText,
  Image as ImageIcon,
  Users,
  Search,
  UserMinus,
  Pencil,
  Check,
} from 'lucide-react';
import { Avatar } from '@/components/ui/Avatar';

export function InfoPanel({
  conversation,
  currentUserId,
  onClose,
  onTogglePin,
  onToggleMute,
  onToggleArchive,
  onUpdateGroup,
  onRemoveMember,
}) {
  const [infoQuery, setInfoQuery] = useState('');
  const [isEditingGroup, setIsEditingGroup] = useState(false);
  const [groupName, setGroupName] = useState(conversation?.name || '');
  const [groupDesc, setGroupDesc] = useState(conversation?.bio || '');

  useEffect(() => {
    setIsEditingGroup(false);
    setGroupName(conversation?.name || '');
    setGroupDesc(conversation?.bio || '');
  }, [conversation?.id, conversation?.name, conversation?.bio]);

  if (!conversation) return null;

  const isGroup = conversation.type === 'group';
  const isGroupAdmin =
    isGroup && (conversation.my_role === 'owner' || conversation.my_role === 'admin');

  const q = infoQuery.trim().toLowerCase();
  const filteredMembers = (conversation.members || []).filter(
    (m) =>
      !q ||
      m.display_name?.toLowerCase().includes(q) ||
      m.full_display_name?.toLowerCase().includes(q) ||
      m.username?.toLowerCase().includes(q)
  );
  const filteredMedia = (conversation.shared_media || []).filter(
    (m) => !q || (m.name || m.attachment_name || '').toLowerCase().includes(q)
  );
  const filteredDocs = (conversation.shared_docs || []).filter(
    (d) => !q || (d.name || d.attachment_name || '').toLowerCase().includes(q)
  );

  const handleSaveGroup = async (e) => {
    e.preventDefault();
    if (!groupName.trim()) return;
    await onUpdateGroup?.(conversation.id, {
      name: groupName.trim(),
      description: groupDesc.trim(),
    });
    setIsEditingGroup(false);
  };

  return (
    <aside className="w-full md:w-72 lg:w-80 shrink-0 h-full bg-white dark:bg-[#101828] border-l border-[#EAECF0] dark:border-[#1D2939] flex flex-col overflow-y-auto">
      <div className="px-4 py-3.5 border-b border-[#EAECF0] dark:border-[#1D2939] flex items-center justify-between">
        <h3 className="text-sm font-semibold text-[#101828] dark:text-white">
          Conversation Info
        </h3>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close info panel"
          className="p-1.5 rounded-lg text-[#667085] hover:text-[#101828] dark:hover:text-white hover:bg-[#F2F4F7] dark:hover:bg-[#1D2939] cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Profile Summary */}
      <div className="p-5 border-b border-[#EAECF0] dark:border-[#1D2939] text-center">
        <div className="flex justify-center mb-3">
          <Avatar
            src={conversation.avatar_url}
            name={conversation.name}
            isOnline={conversation.is_online}
            showStatus={conversation.type === 'direct'}
            size="xl"
          />
        </div>

        {isEditingGroup ? (
          <form onSubmit={handleSaveGroup} className="space-y-2 text-left mt-2">
            <input
              type="text"
              value={groupName}
              onChange={(e) => setGroupName(e.target.value)}
              placeholder="Group name"
              className="w-full px-3 py-1.5 text-xs rounded-lg bg-[#F7F8FC] dark:bg-[#182230] border border-[#EAECF0] dark:border-[#1D2939]"
            />
            <textarea
              rows={2}
              value={groupDesc}
              onChange={(e) => setGroupDesc(e.target.value)}
              placeholder="Description"
              className="w-full px-3 py-1.5 text-xs rounded-lg bg-[#F7F8FC] dark:bg-[#182230] border border-[#EAECF0] dark:border-[#1D2939]"
            />
            <div className="flex justify-end gap-1.5">
              <button
                type="button"
                onClick={() => setIsEditingGroup(false)}
                className="px-2.5 py-1 text-xs rounded-lg text-[#667085] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-2.5 py-1 text-xs rounded-lg bg-[#4361EE] text-white inline-flex items-center gap-1 cursor-pointer"
              >
                <Check className="w-3 h-3" />
                Save
              </button>
            </div>
          </form>
        ) : (
          <>
            <div className="inline-flex items-center gap-1.5 justify-center">
              <h4 className="text-base font-semibold text-[#101828] dark:text-white">
                {conversation.name}
              </h4>
              {isGroupAdmin && (
                <button
                  type="button"
                  onClick={() => setIsEditingGroup(true)}
                  aria-label="Edit group info"
                  className="p-1 rounded-md text-[#667085] hover:text-[#4361EE] cursor-pointer"
                >
                  <Pencil className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
            <p className="text-xs text-[#667085] dark:text-[#98A2B3] mt-0.5">
              {conversation.handle}
            </p>
            {conversation.bio && (
              <p className="text-xs text-[#667085] dark:text-[#98A2B3] mt-2.5 leading-relaxed">
                {conversation.bio}
              </p>
            )}
          </>
        )}

        {/* Quick actions */}
        <div className="grid grid-cols-3 gap-2 mt-4">
          <button
            type="button"
            onClick={() => onToggleMute?.(conversation.id)}
            className={`flex flex-col items-center gap-1 p-2 rounded-xl border text-[11px] font-medium transition-colors cursor-pointer ${
              conversation.is_muted
                ? 'border-[#4361EE] bg-[#4361EE]/10 text-[#4361EE]'
                : 'border-[#EAECF0] dark:border-[#1D2939] text-[#667085] dark:text-[#98A2B3] hover:bg-[#F7F8FC] dark:hover:bg-[#182230]'
            }`}
          >
            {conversation.is_muted ? (
              <Bell className="w-4 h-4" />
            ) : (
              <BellOff className="w-4 h-4" />
            )}
            <span>{conversation.is_muted ? 'Unmute' : 'Mute'}</span>
          </button>

          <button
            type="button"
            onClick={() => onTogglePin?.(conversation.id)}
            className={`flex flex-col items-center gap-1 p-2 rounded-xl border text-[11px] font-medium transition-colors cursor-pointer ${
              conversation.is_pinned
                ? 'border-[#4361EE] bg-[#4361EE]/10 text-[#4361EE]'
                : 'border-[#EAECF0] dark:border-[#1D2939] text-[#667085] dark:text-[#98A2B3] hover:bg-[#F7F8FC] dark:hover:bg-[#182230]'
            }`}
          >
            <Pin className="w-4 h-4" />
            <span>{conversation.is_pinned ? 'Unpin' : 'Pin'}</span>
          </button>

          <button
            type="button"
            onClick={() => onToggleArchive?.(conversation.id)}
            className={`flex flex-col items-center gap-1 p-2 rounded-xl border text-[11px] font-medium transition-colors cursor-pointer ${
              conversation.is_archived
                ? 'border-[#4361EE] bg-[#4361EE]/10 text-[#4361EE]'
                : 'border-[#EAECF0] dark:border-[#1D2939] text-[#667085] dark:text-[#98A2B3] hover:bg-[#F7F8FC] dark:hover:bg-[#182230]'
            }`}
          >
            <Archive className="w-4 h-4" />
            <span>{conversation.is_archived ? 'Restore' : 'Archive'}</span>
          </button>
        </div>
      </div>

      {/* Searchable conversation details */}
      <div className="p-4 border-b border-[#EAECF0] dark:border-[#1D2939]">
        <div className="relative">
          <Search className="w-3.5 h-3.5 text-[#667085] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={infoQuery}
            onChange={(e) => setInfoQuery(e.target.value)}
            placeholder="Filter media, files & members..."
            className="w-full pl-8 pr-3 py-1.5 text-xs rounded-lg bg-[#F7F8FC] dark:bg-[#182230] border border-[#EAECF0] dark:border-[#1D2939] text-[#101828] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#4361EE]/30"
          />
        </div>
      </div>

      <div className="p-4 space-y-5">
        {/* Members */}
        <div>
          <div className="flex items-center justify-between mb-2.5">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#101828] dark:text-white">
              <Users className="w-3.5 h-3.5 text-[#667085]" />
              Members ({filteredMembers.length})
            </span>
          </div>
          <div className="space-y-2">
            {filteredMembers.map((member) => {
              const label = member.full_display_name || member.display_name || member.username;
              const canRemove =
                isGroup &&
                onRemoveMember &&
                ((isGroupAdmin && member.role !== 'owner') || member.id === currentUserId);
              return (
                <div key={member.id} className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <Avatar
                      src={member.avatar_url}
                      name={label}
                      isOnline={member.is_online}
                      showStatus
                      size="xs"
                    />
                    <div className="min-w-0">
                      <p className="text-xs font-medium text-[#101828] dark:text-white truncate">
                        {label}
                        {member.role && member.role !== 'member' && (
                          <span className="ml-1.5 text-[10px] text-[#4361EE] font-semibold uppercase">
                            {member.role}
                          </span>
                        )}
                      </p>
                      <p className="text-[11px] text-[#667085] dark:text-[#98A2B3] truncate">
                        @{member.username}
                      </p>
                    </div>
                  </div>
                  {canRemove && (
                    <button
                      type="button"
                      onClick={() => onRemoveMember(conversation.id, member.id)}
                      title={member.id === currentUserId ? 'Leave group' : 'Remove member'}
                      className="p-1 text-[#667085] hover:text-[#F04438] cursor-pointer"
                    >
                      <UserMinus className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Shared Media */}
        <div>
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#101828] dark:text-white mb-2.5">
            <ImageIcon className="w-3.5 h-3.5 text-[#667085]" />
            Shared Media ({filteredMedia.length})
          </span>
          {filteredMedia.length === 0 ? (
            <p className="text-xs text-[#667085] dark:text-[#98A2B3]">
              No shared images yet.
            </p>
          ) : (
            <div className="grid grid-cols-2 gap-2">
              {filteredMedia.map((item) => (
                <a
                  key={item.id}
                  href={item.url || item.attachment_url}
                  target="_blank"
                  rel="noreferrer"
                  className="rounded-lg overflow-hidden border border-[#EAECF0] dark:border-[#1D2939] bg-[#F7F8FC] dark:bg-[#182230] block"
                >
                  <img
                    src={item.url || item.attachment_url}
                    alt={item.name || item.attachment_name}
                    className="w-full h-20 object-cover"
                    loading="lazy"
                  />
                </a>
              ))}
            </div>
          )}
        </div>

        {/* Shared Documents */}
        <div>
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#101828] dark:text-white mb-2.5">
            <FileText className="w-3.5 h-3.5 text-[#667085]" />
            Shared Documents ({filteredDocs.length})
          </span>
          {filteredDocs.length === 0 ? (
            <p className="text-xs text-[#667085] dark:text-[#98A2B3]">
              No shared documents yet.
            </p>
          ) : (
            <div className="space-y-2">
              {filteredDocs.map((doc) => (
                <a
                  key={doc.id}
                  href={doc.url || doc.attachment_url || '#'}
                  target="_blank"
                  rel="noreferrer"
                  className="flex items-center gap-2.5 p-2 rounded-lg border border-[#EAECF0] dark:border-[#1D2939] bg-[#F7F8FC] dark:bg-[#182230] hover:border-[#4361EE]/40"
                >
                  <div className="w-8 h-8 rounded-lg bg-[#4361EE]/10 text-[#4361EE] flex items-center justify-center shrink-0">
                    <FileText className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-medium text-[#101828] dark:text-white truncate">
                      {doc.name || doc.attachment_name}
                    </p>
                    <p className="text-[11px] text-[#667085] dark:text-[#98A2B3]">
                      {doc.size || `${Math.max(1, Math.round((doc.attachment_size || 0) / 1024))} KB`}
                    </p>
                  </div>
                </a>
              ))}
            </div>
          )}
        </div>
      </div>
    </aside>
  );
}
