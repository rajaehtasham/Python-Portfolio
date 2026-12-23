import { useState, useEffect, useRef } from 'react';
import { Paperclip, Smile, Send, X, FileText } from 'lucide-react';

const EMOJI_CHOICES = ['😀', '🎉', '🔥', '❤️', '👍', '👏', '🚀', '💯', '🤝', '✨', '😅', '🙌'];

export function MessageComposer({
  onSend,
  onTypingChange,
  replyingTo,
  editingMessage,
  onCancelReplyOrEdit,
}) {
  const [text, setText] = useState('');
  const [selectedFile, setSelectedFile] = useState(null);
  const [showEmojis, setShowEmojis] = useState(false);
  const fileInputRef = useRef(null);
  const typingTimerRef = useRef(null);
  const isTypingRef = useRef(false);

  useEffect(() => {
    if (editingMessage) {
      setText(editingMessage.content);
      setSelectedFile(null);
    }
  }, [editingMessage]);

  useEffect(() => {
    return () => {
      if (typingTimerRef.current) clearTimeout(typingTimerRef.current);
    };
  }, []);

  const handleTextChange = (e) => {
    const value = e.target.value;
    setText(value);

    if (onTypingChange) {
      if (value.trim() && !isTypingRef.current) {
        isTypingRef.current = true;
        onTypingChange(true);
      }
      if (typingTimerRef.current) clearTimeout(typingTimerRef.current);
      typingTimerRef.current = setTimeout(() => {
        if (isTypingRef.current) {
          isTypingRef.current = false;
          onTypingChange(false);
        }
      }, 1500);
    }
  };

  const handleSubmit = async (e) => {
    e?.preventDefault();
    if (!text.trim() && !selectedFile) return;
    if (isTypingRef.current) {
      isTypingRef.current = false;
      onTypingChange?.(false);
    }
    const fileToSend = selectedFile;
    const textToSend = text;
    setText('');
    setSelectedFile(null);
    setShowEmojis(false);
    await onSend(textToSend, fileToSend);
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit();
    }
  };

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (file) {
      setSelectedFile(file);
    }
    e.target.value = '';
  };

  return (
    <div className="border-t border-[#EAECF0] dark:border-[#1D2939] bg-white dark:bg-[#101828] px-3 sm:px-5 py-3 relative">
      {(replyingTo || editingMessage) && (
        <div className="mb-2.5 px-3 py-2 rounded-xl bg-[#F7F8FC] dark:bg-[#182230] border-l-2 border-[#4361EE] flex items-center justify-between gap-2">
          <div className="min-w-0">
            <p className="text-[11px] font-semibold text-[#4361EE]">
              {editingMessage
                ? 'Editing message'
                : `Replying to ${replyingTo.sender_name}`}
            </p>
            <p className="text-xs text-[#667085] dark:text-[#98A2B3] truncate">
              {(editingMessage || replyingTo).content}
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              onCancelReplyOrEdit();
              if (editingMessage) setText('');
            }}
            aria-label="Cancel action"
            className="p-1 text-[#667085] hover:text-[#101828] dark:hover:text-white cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {selectedFile && (
        <div className="mb-2.5 px-3 py-2 rounded-xl bg-[#F7F8FC] dark:bg-[#182230] border border-[#EAECF0] dark:border-[#1D2939] flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <FileText className="w-4 h-4 text-[#4361EE] shrink-0" />
            <span className="text-xs font-medium truncate">{selectedFile.name}</span>
            <span className="text-[11px] text-[#667085] shrink-0">
              {Math.max(1, Math.round(selectedFile.size / 1024))} KB
            </span>
          </div>
          <button
            type="button"
            onClick={() => setSelectedFile(null)}
            aria-label="Remove attachment"
            className="p-1 text-[#667085] hover:text-[#F04438] cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {showEmojis && (
        <div className="absolute bottom-16 left-4 bg-white dark:bg-[#182230] border border-[#EAECF0] dark:border-[#1D2939] rounded-xl shadow-lg p-2 grid grid-cols-6 gap-1 z-30">
          {EMOJI_CHOICES.map((emoji) => (
            <button
              key={emoji}
              type="button"
              onClick={() => setText((prev) => `${prev}${emoji}`)}
              className="w-8 h-8 rounded-lg hover:bg-[#F7F8FC] dark:hover:bg-[#1D2939] flex items-center justify-center text-base cursor-pointer"
            >
              {emoji}
            </button>
          ))}
        </div>
      )}

      <form onSubmit={handleSubmit} className="flex items-end gap-2">
        <input
          ref={fileInputRef}
          type="file"
          className="hidden"
          onChange={handleFileChange}
        />
        {!editingMessage && (
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            aria-label="Attach file"
            title="Attach file"
            className="p-2.5 rounded-xl text-[#667085] dark:text-[#98A2B3] hover:text-[#101828] dark:hover:text-white hover:bg-[#F7F8FC] dark:hover:bg-[#182230] transition-colors cursor-pointer shrink-0"
          >
            <Paperclip className="w-4 h-4" />
          </button>
        )}

        <button
          type="button"
          onClick={() => setShowEmojis((v) => !v)}
          aria-label="Insert emoji"
          title="Emoji picker"
          className="p-2.5 rounded-xl text-[#667085] dark:text-[#98A2B3] hover:text-[#101828] dark:hover:text-white hover:bg-[#F7F8FC] dark:hover:bg-[#182230] transition-colors cursor-pointer shrink-0"
        >
          <Smile className="w-4 h-4" />
        </button>

        <textarea
          rows={1}
          value={text}
          onChange={handleTextChange}
          onKeyDown={handleKeyDown}
          placeholder={editingMessage ? 'Edit your message...' : 'Write a message...'}
          aria-label="Message input"
          className="flex-1 resize-none max-h-32 px-3.5 py-2.5 text-sm rounded-xl bg-[#F7F8FC] dark:bg-[#182230] border border-[#EAECF0] dark:border-[#1D2939] text-[#101828] dark:text-white placeholder:text-[#667085] focus:outline-none focus:ring-2 focus:ring-[#4361EE]/30 focus:border-[#4361EE]"
        />

        <button
          type="submit"
          disabled={!text.trim() && !selectedFile}
          aria-label="Send message"
          className="p-2.5 rounded-xl bg-[#4361EE] hover:bg-[#3651D4] text-white disabled:opacity-45 transition-colors cursor-pointer disabled:cursor-not-allowed shrink-0"
        >
          <Send className="w-4 h-4" />
        </button>
      </form>
    </div>
  );
}
