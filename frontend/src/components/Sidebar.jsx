import React from 'react';

const STATUS_LABEL = { active: 'Đang tư vấn', converted: 'Đã chốt đơn', lost: 'Không chốt được' };
const STATUS_COLOR = { active: '#3b82f6', converted: '#10b981', lost: '#ef4444' };

function timeAgo(dateStr) {
  const diff = Date.now() - new Date(dateStr).getTime();
  const m = Math.floor(diff / 60000);
  if (m < 1) return 'Vừa xong';
  if (m < 60) return `${m} phút trước`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h} giờ trước`;
  return `${Math.floor(h / 24)} ngày trước`;
}

export default function Sidebar({
  conversations,
  activeId,
  onSelect,
  onCreate,
  onDelete,
}) {
  return (
    <aside className="sidebar">
      <div className="sidebar-header">
        <div className="sidebar-logo">
          <span className="logo-icon">💬</span>
          <span className="logo-text">Sales AI</span>
        </div>
        <button className="btn-new" onClick={onCreate} title="Tạo cuộc trò chuyện mới">
          +
        </button>
      </div>

      <div className="sidebar-search">
        <span className="search-hint">Danh sách hội thoại</span>
      </div>

      <nav className="conversation-list">
        {conversations.length === 0 && (
          <div className="empty-list">
            <p>Chưa có hội thoại nào</p>
            <button className="btn-new-full" onClick={onCreate}>
              Tạo hội thoại mới
            </button>
          </div>
        )}

        {conversations.map((conv) => (
          <div
            key={conv._id}
            className={`conv-item ${activeId === conv._id ? 'active' : ''}`}
            onClick={() => onSelect(conv._id)}
          >
            <div className="conv-main">
              <div className="conv-title">{conv.title}</div>
              <div className="conv-meta">
                <span
                  className="conv-status"
                  style={{ color: STATUS_COLOR[conv.status] }}
                >
                  ● {STATUS_LABEL[conv.status]}
                </span>
                <span className="conv-time">{timeAgo(conv.updatedAt)}</span>
              </div>
            </div>
            <button
              className="conv-delete"
              onClick={(e) => {
                e.stopPropagation();
                if (confirm('Xóa hội thoại này?')) onDelete(conv._id);
              }}
              title="Xóa"
            >
              ×
            </button>
          </div>
        ))}
      </nav>
    </aside>
  );
}
