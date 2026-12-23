import { useState } from 'react';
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
} from 'lucide-react';
import { Avatar } from '@/components/ui/Avatar';

export function InfoPanel({
  conversation,
  onClose,
  onTogglePin,
  onToggleMute,
  onToggleArchive,
}) {
  const [infoQuery, setInfoQuery] = useState('');

  if (!conversation) return null;

  const q = infoQuery.trim().toLowerCase();
  const filteredMembers = (conversation.members || []).filter(
    (m) =>
      !q ||
      m.display_name?.toLowerCase().includes(q) ||
      m.username?.toLowerCase().includes(q)
  );
  const filteredMedia = (conversation.shared_media || []).filter(
    (m) => !q || m.name.toLowerCase().includes(q)
  );
  const filteredDocs = (conversation.shared_docs || []).filter(
    (d) => !q || d.name.toLowerCase().includes(q)
  );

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
            name={conversation.name}
            isOnline={conversation.is_online}
            showStatus={conversation.type === 'direct'}
            size="xl"
          />
        </div>
        <h4 className="text-base font-semibold text-[#101828] dark:text-white">
          {conversation.name}
        </h4>
        <p className="text-xs text-[#667085] dark:text-[#98A2B3] mt-0.5">
          {conversation.handle}
        </p>
        {conversation.bio && (
          <p className="text-xs text-[#667085] dark:text-[#98A2B3] mt-2.5 leading-relaxed">
            {conversation.bio}
          </p>
        )}

        {/* Quick actions */}
        <div className="grid grid-cols-3 gap-2 mt-4">
          <button
            type="button"
            onClick={() => onToggleMute(conversation.id)}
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
            onClick={() => onTogglePin(conversation.id)}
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
            onClick={() => onToggleArchive(conversation.id)}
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
        {/* Members (especially for groups) */}
        <div>
          <div className="flex items-center justify-between mb-2.5">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#101828] dark:text-white">
              <Users className="w-3.5 h-3.5 text-[#667085]" />
              Members ({filteredMembers.length})
            </span>
          </div>
          <div className="space-y-2">
            {filteredMembers.map((member) => (
              <div key={member.id} className="flex items-center gap-2.5">
                <Avatar
                  name={member.display_name || member.username}
                  isOnline={member.is_online}
                  showStatus
                  size="xs"
                />
                <div className="min-w-0">
                  <p className="text-xs font-medium text-[#101828] dark:text-white truncate">
                    {member.display_name || member.username}
                  </p>
                  <p className="text-[11px] text-[#667085] dark:text-[#98A2B3] truncate">
                    @{member.username}
                  </p>
                </div>
              </div>
            ))}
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
                <div
                  key={item.id}
                  className="rounded-lg overflow-hidden border border-[#EAECF0] dark:border-[#1D2939] bg-[#F7F8FC] dark:bg-[#182230]"
                >
                  <img
                    src={item.url}
                    alt={item.name}
                    className="w-full h-20 object-cover"
                    loading="lazy"
                  />
                </div>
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
                <div
                  key={doc.id}
                  className="flex items-center gap-2.5 p-2 rounded-lg border border-[#EAECF0] dark:border-[#1D2939] bg-[#F7F8FC] dark:bg-[#182230]"
                >
                  <div className="w-8 h-8 rounded-lg bg-[#4361EE]/10 text-[#4361EE] flex items-center justify-center shrink-0">
                    <FileText className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-medium text-[#101828] dark:text-white truncate">
                      {doc.name}
                    </p>
                    <p className="text-[11px] text-[#667085] dark:text-[#98A2B3]">
                      {doc.size} · {doc.date}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </aside>
  );
}
