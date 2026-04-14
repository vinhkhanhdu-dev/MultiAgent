import React, { useEffect, useRef, useState } from 'react';
import { sendMessage, updateConversation } from '../services/api.js';

const STATUS_OPTIONS = [
  { value: 'active', label: '🔵 Đang tư vấn' },
  { value: 'converted', label: '🟢 Đã chốt đơn' },
  { value: 'lost', label: '🔴 Không chốt được' },
];

const TOOL_ICONS = {
  tim_khuyen_mai: '🎁',
  tinh_phi_ship: '🚚',
  tao_don_hang: '📦',
};

function AgentStatusBar({ agentStatus }) {
  if (!agentStatus) return null;
  return (
    <div className="agent-status-bar">
      <span className="agent-status-dot" />
      <span className="agent-status-text">{agentStatus}</span>
    </div>
  );
}

function MessageBubble({ msg }) {
  const isUser = msg.role === 'user';
  return (
    <div className={`bubble-row ${isUser ? 'bubble-user' : 'bubble-bot'}`}>
      {!isUser && <div className="avatar bot-avatar">🤖</div>}
      <div className={`bubble ${isUser ? 'bubble-u' : 'bubble-b'}`}>
        {msg.content.split('\n').map((line, i, arr) => (
          <span key={i}>
            {line}
            {i < arr.length - 1 && <br />}
          </span>
        ))}
        {msg.streaming && <span className="typing-dot" />}
      </div>
      {isUser && <div className="avatar user-avatar">👤</div>}
    </div>
  );
}

export default function ChatWindow({ conversation, messages, setMessages, onConversationUpdate }) {
  const [input, setInput] = useState('');
  const [streaming, setStreaming] = useState(false);
  const [agentStatus, setAgentStatus] = useState(null);
  const bottomRef = useRef(null);
  const textareaRef = useRef(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, agentStatus]);

  useEffect(() => {
    setInput('');
    setAgentStatus(null);
    textareaRef.current?.focus();
  }, [conversation?._id]);

  const handleSend = async () => {
    const text = input.trim();
    if (!text || streaming) return;

    const userMsg = { _id: Date.now() + 'u', role: 'user', content: text };
    const botMsg = { _id: Date.now() + 'b', role: 'assistant', content: '', streaming: true };

    setMessages((prev) => [...prev, userMsg, botMsg]);
    setInput('');
    setStreaming(true);
    setAgentStatus('Đang phân tích ý định...');

    try {
      await sendMessage(
        conversation._id,
        text,
        // onChunk: append streamed text
        (chunk) => {
          setAgentStatus(null); // clear status once streaming starts
          setMessages((prev) =>
            prev.map((m) =>
              m._id === botMsg._id ? { ...m, content: m.content + chunk } : m
            )
          );
        },
        // onDone: replace temp bubble with saved message
        (savedMsg) => {
          setAgentStatus(null);
          setMessages((prev) =>
            prev.map((m) => (m._id === botMsg._id ? { ...savedMsg, streaming: false } : m))
          );
          onConversationUpdate();
        },
        // onStatus: routing / tool_used events
        (event) => {
          if (event.type === 'routing') {
            setAgentStatus('Đang phân tích ý định...');
          } else if (event.type === 'tool_used') {
            const icon = TOOL_ICONS[event.tool] || '⚙️';
            setAgentStatus(`${icon} ${event.label}`);
          }
        }
      );
    } catch (err) {
      setAgentStatus(null);
      setMessages((prev) =>
        prev.map((m) =>
          m._id === botMsg._id
            ? { ...m, content: '⚠️ Lỗi: ' + err.message, streaming: false }
            : m
        )
      );
    } finally {
      setStreaming(false);
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleStatusChange = async (e) => {
    const status = e.target.value;
    const updated = await updateConversation(conversation._id, { status });
    onConversationUpdate(updated);
  };

  if (!conversation) {
    return (
      <div className="chat-empty">
        <div className="chat-empty-icon">💬</div>
        <h2>Chào mừng đến Sales AI</h2>
        <p>Chọn một hội thoại hoặc tạo mới để bắt đầu tư vấn khách hàng</p>
      </div>
    );
  }

  return (
    <div className="chat-window">
      {/* Header */}
      <div className="chat-header">
        <div className="chat-header-info">
          <div className="chat-title">{conversation.title}</div>
          <div className="chat-subtitle">{messages.length} tin nhắn</div>
        </div>
        <div className="chat-header-actions">
          <select
            className="status-select"
            value={conversation.status}
            onChange={handleStatusChange}
          >
            {STATUS_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Messages */}
      <div className="chat-messages">
        {messages.length === 0 && (
          <div className="chat-welcome">
            <div className="welcome-card">
              <p>🎯 Hội thoại đã sẵn sàng!</p>
              <p>Nhập tin nhắn đầu tiên của khách hàng để bắt đầu tư vấn.</p>
            </div>
          </div>
        )}
        {messages.map((msg) => (
          <MessageBubble key={msg._id} msg={msg} />
        ))}
        {/* Agent status indicator shown below last message while processing */}
        {agentStatus && <AgentStatusBar agentStatus={agentStatus} />}
        <div ref={bottomRef} />
      </div>

      {/* Input */}
      <div className="chat-input-area">
        <div className="input-wrapper">
          <textarea
            ref={textareaRef}
            className="chat-input"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Nhập tin nhắn của khách hàng… (Enter để gửi, Shift+Enter xuống dòng)"
            rows={2}
            disabled={streaming}
          />
          <button
            className={`send-btn ${streaming ? 'sending' : ''}`}
            onClick={handleSend}
            disabled={!input.trim() || streaming}
          >
            {streaming ? '⏳' : '➤'}
          </button>
        </div>
        <div className="input-hint">
          {streaming ? '🤖 AI đang soạn trả lời…' : 'Enter để gửi • Shift+Enter xuống dòng'}
        </div>
      </div>
    </div>
  );
}
