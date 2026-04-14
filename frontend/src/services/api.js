const BASE = '/api';

/* ─── Conversations ──────────────────────────────────────────── */

export async function getConversations() {
  const res = await fetch(`${BASE}/conversations`);
  if (!res.ok) throw new Error('Không thể tải danh sách hội thoại');
  return res.json();
}

export async function createConversation(data = {}) {
  const res = await fetch(`${BASE}/conversations`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error('Không thể tạo hội thoại mới');
  return res.json();
}

export async function updateConversation(id, data) {
  const res = await fetch(`${BASE}/conversations/${id}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error('Không thể cập nhật hội thoại');
  return res.json();
}

export async function deleteConversation(id) {
  const res = await fetch(`${BASE}/conversations/${id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error('Không thể xóa hội thoại');
  return res.json();
}

/* ─── Messages ───────────────────────────────────────────────── */

export async function getMessages(conversationId) {
  const res = await fetch(`${BASE}/conversations/${conversationId}/messages`);
  if (!res.ok) throw new Error('Không thể tải tin nhắn');
  return res.json();
}

/**
 * Send a user message and stream the assistant response.
 * @param {string} conversationId
 * @param {string} content
 * @param {(chunk: string) => void}   onChunk   – called for each streamed text delta
 * @param {(msg: object) => void}     onDone    – called with the saved assistant message
 * @param {(event: object) => void}   onStatus  – called for routing/tool_used status events
 */
export async function sendMessage(conversationId, content, onChunk, onDone, onStatus) {
  const res = await fetch(`${BASE}/conversations/${conversationId}/messages`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ content }),
  });

  if (!res.ok) throw new Error('Không thể gửi tin nhắn');

  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;

    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split('\n');
    buffer = lines.pop(); // keep incomplete line

    for (const line of lines) {
      if (!line.startsWith('data: ')) continue;
      try {
        const event = JSON.parse(line.slice(6));
        if (event.type === 'chunk') onChunk(event.text);
        else if (event.type === 'done') onDone(event.message);
        else if (event.type === 'error') throw new Error(event.error);
        else if (event.type === 'routing' || event.type === 'tool_used') onStatus?.(event);
      } catch (e) {
        if (e.message !== 'Unexpected end of JSON input') throw e;
      }
    }
  }
}
