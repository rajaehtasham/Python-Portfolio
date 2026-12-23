import { useState } from 'react';
import {
  Reply,
  SmilePlus,
  Pencil,
  Trash2,
  Check,
  CheckCheck,
  FileText,
  Download,
} from 'lucide-react';
import { Avatar } from '@/components/ui/Avatar';
import { formatTime } from '@/utils/dateFormat';

const QUICK_EMOJIS = ['👍', '❤️', '🔥', '👏', '😂', '🚀'];

export function MessageBubble({
  message,
  isOwn,
  showSenderName,
  onReply,
  onEdit,
  onDelete,
  onToggleReaction,
}) {
  const [showEmojiRow, setShowEmojiRow] = useState(false);
  const replyData = message.reply_to_detail || message.reply_to;
  const isEdited = message.is_edited ?? message.edited;
  const isDeleted = Boolean(message.is_deleted);

  return (
    <div
      className={`group flex items-end gap-2 ${
        isOwn ? 'justify-end' : 'justify-start'
      }`}
    >
      {!isOwn && (
        <Avatar
          src={message.sender?.avatar_url}
          name={message.sender_name}
          size="xs"
          className="mb-1 hidden sm:inline-flex"
        />
      )}

      <div
        className={`relative max-w-[82%] sm:max-w-[70%] flex flex-col ${
          isOwn ? 'items-end' : 'items-start'
        }`}
      >
        {!isDeleted && (
          <div
            className={`absolute -top-7 ${
              isOwn ? 'right-0' : 'left-0'
            } opacity-0 group-hover:opacity-100 focus-within:opacity-100 transition-opacity z-20 flex items-center gap-0.5 bg-white dark:bg-[#182230] border border-[#EAECF0] dark:border-[#1D2939] rounded-lg shadow-md p-0.5`}
          >
            <button
              type="button"
              onClick={() => setShowEmojiRow((v) => !v)}
              title="React"
              className="p-1.5 rounded-md text-[#667085] hover:text-[#4361EE] hover:bg-[#F7F8FC] dark:hover:bg-[#1D2939] cursor-pointer"
            >
              <SmilePlus className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => onReply(message)}
              title="Reply"
              className="p-1.5 rounded-md text-[#667085] hover:text-[#4361EE] hover:bg-[#F7F8FC] dark:hover:bg-[#1D2939] cursor-pointer"
            >
              <Reply className="w-3.5 h-3.5" />
            </button>
            {isOwn && (
              <>
                <button
                  type="button"
                  onClick={() => onEdit(message)}
                  title="Edit"
                  className="p-1.5 rounded-md text-[#667085] hover:text-[#101828] dark:hover:text-white hover:bg-[#F7F8FC] dark:hover:bg-[#1D2939] cursor-pointer"
                >
                  <Pencil className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => onDelete(message.id)}
                  title="Delete"
                  className="p-1.5 rounded-md text-[#667085] hover:text-[#F04438] hover:bg-[#F7F8FC] dark:hover:bg-[#1D2939] cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </>
            )}
          </div>
        )}

        {showEmojiRow && !isDeleted && (
          <div className="mb-1 flex items-center gap-1 bg-white dark:bg-[#182230] border border-[#EAECF0] dark:border-[#1D2939] rounded-full px-2 py-1 shadow-md z-30">
            {QUICK_EMOJIS.map((emoji) => (
              <button
                key={emoji}
                type="button"
                onClick={() => {
                  onToggleReaction(message.id, emoji);
                  setShowEmojiRow(false);
                }}
                className="hover:scale-125 transition-transform text-sm px-0.5 cursor-pointer"
              >
                {emoji}
              </button>
            ))}
          </div>
        )}

        <div
          className={`px-3.5 py-2.5 rounded-2xl shadow-2xs text-sm leading-relaxed break-words ${
            isDeleted
              ? 'bg-[#F2F4F7] dark:bg-[#182230] text-[#667085] dark:text-[#98A2B3] italic border border-[#EAECF0] dark:border-[#1D2939]'
              : isOwn
              ? 'bg-[#4361EE] text-white rounded-br-sm'
              : 'bg-white dark:bg-[#182230] text-[#101828] dark:text-[#F9FAFB] border border-[#EAECF0] dark:border-[#1D2939] rounded-bl-sm'
          }`}
        >
          {showSenderName && !isOwn && (
            <p className="text-[11px] font-semibold text-[#4361EE] dark:text-[#7A92FF] mb-0.5">
              {message.sender_name}
            </p>
          )}

          {replyData && typeof replyData === 'object' && !isDeleted && (
            <div
              className={`mb-1.5 px-2.5 py-1.5 rounded-lg border-l-2 text-xs ${
                isOwn
                  ? 'bg-white/15 border-white/70 text-white/90'
                  : 'bg-[#F7F8FC] dark:bg-[#101828] border-[#4361EE] text-[#667085] dark:text-[#98A2B3]'
              }`}
            >
              <p className="font-semibold text-[11px]">{replyData.sender_name}</p>
              <p className="truncate">{replyData.content}</p>
            </div>
          )}

          {!isDeleted && message.attachment_type === 'image' && message.attachment_url && (
            <a
              href={message.attachment_url}
              target="_blank"
              rel="noreferrer"
              className="block mb-2 rounded-xl overflow-hidden border border-black/10"
            >
              <img
                src={message.attachment_url}
                alt={message.attachment_name || 'Shared image'}
                className="max-h-64 w-auto object-cover"
              />
            </a>
          )}

          {!isDeleted && message.attachment_type === 'document' && message.attachment_url && (
            <a
              href={message.attachment_url}
              target="_blank"
              rel="noreferrer"
              className={`flex items-center gap-2.5 p-2.5 rounded-xl mb-1.5 border ${
                isOwn
                  ? 'bg-white/15 border-white/25 text-white'
                  : 'bg-[#F7F8FC] dark:bg-[#101828] border-[#EAECF0] dark:border-[#1D2939] text-[#101828] dark:text-white'
              }`}
            >
              <FileText className="w-4 h-4 shrink-0" />
              <div className="min-w-0 flex-1">
                <p className="text-xs font-medium truncate">
                  {message.attachment_name || 'Document'}
                </p>
                <p className="text-[10px] opacity-80">
                  {Math.max(1, Math.round((message.attachment_size || 0) / 1024))} KB
                </p>
              </div>
              <Download className="w-3.5 h-3.5 shrink-0 opacity-80" />
            </a>
          )}

          {message.content && <p className="whitespace-pre-wrap">{message.content}</p>}

          <div
            className={`mt-1 flex items-center justify-end gap-1 text-[10px] ${
              isDeleted
                ? 'text-[#667085]'
                : isOwn
                ? 'text-white/75'
                : 'text-[#667085] dark:text-[#98A2B3]'
            }`}
          >
            {isEdited && !isDeleted && <span>(edited)</span>}
            <span>{formatTime(message.created_at)}</span>
            {isOwn && !isDeleted && (
              <span aria-label={message.status || 'sent'}>
                {message.status === 'read' ? (
                  <CheckCheck className="w-3.5 h-3.5 text-white" />
                ) : (
                  <Check className="w-3.5 h-3.5 text-white/80" />
                )}
              </span>
            )}
          </div>
        </div>

        {!isDeleted && message.reactions?.length > 0 && (
          <div className="flex flex-wrap gap-1 mt-1">
            {message.reactions.map((r) => (
              <button
                key={r.emoji}
                type="button"
                onClick={() => onToggleReaction(message.id, r.emoji)}
                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs border transition-colors cursor-pointer ${
                  r.me
                    ? 'bg-[#4361EE]/10 border-[#4361EE]/30 text-[#4361EE]'
                    : 'bg-white dark:bg-[#182230] border-[#EAECF0] dark:border-[#1D2939] text-[#667085] dark:text-[#98A2B3]'
                }`}
              >
                <span>{r.emoji}</span>
                <span className="text-[11px] font-medium">{r.count}</span>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
