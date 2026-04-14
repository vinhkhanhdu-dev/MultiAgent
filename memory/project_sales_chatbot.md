---
name: Sales chatbot fullstack project
description: Fullstack AI sales chatbot — Node.js backend + React frontend, MongoDB Atlas
type: project
---

Project is a sales chatbot for closing deals (tư vấn bán hàng chốt đơn).

**Stack:**
- Backend: Node.js + Express (ESM), `@anthropic-ai/sdk`, Mongoose
- Frontend: React 18 + Vite (port 5173), no CSS framework
- DB: MongoDB Atlas (credentials in backend/.env)

**Root:** `c:/Users/KVHM/Desktop/chatbot-fullstack-ai-dashboard/`

**Backend structure:**
- `backend/server.js` — Express app, CORS, MongoDB connect
- `backend/models/Conversation.js` — title, customerName, status (active/converted/lost), messageCount
- `backend/models/Message.js` — conversationId, role, content
- `backend/services/claudeService.js` — `streamChatResponse()` using `claude-opus-4-6` with adaptive thinking + SSE streaming
- `backend/routes/chat.js` — REST endpoints + SSE stream for messages

**Frontend structure:**
- `frontend/src/App.jsx` — root layout, conversation state
- `frontend/src/components/Sidebar.jsx` — conversation list with status badges
- `frontend/src/components/ChatWindow.jsx` — messages + streaming indicator + status dropdown
- `frontend/src/services/api.js` — fetch wrappers + ReadableStream SSE parser

**API routes:**
- GET/POST/PATCH/DELETE `/api/conversations`
- GET `/api/conversations/:id/messages`
- POST `/api/conversations/:id/messages` — SSE stream

**How to run:**
```
cd backend && npm install && node server.js
cd frontend && npm install && npm run dev
```

**Why:** MongoDB Atlas already set up by user (credentials in .env).
