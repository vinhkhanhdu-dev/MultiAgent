import React, { useState, useEffect, useCallback } from 'react';
import Sidebar from './components/Sidebar.jsx';
import ChatWindow from './components/ChatWindow.jsx';
import {
  getConversations,
  getMessages,
  createConversation,
  deleteConversation,
} from './services/api.js';

export default function App() {
  const [conversations, setConversations] = useState([]);
  const [activeId, setActiveId] = useState(null);
  const [activeConv, setActiveConv] = useState(null);
  const [messages, setMessages] = useState([]);
  const [loadingMsgs, setLoadingMsgs] = useState(false);

  // Load conversation list
  const loadConversations = useCallback(async () => {
    try {
      const data = await getConversations();
      setConversations(data);
      // Keep activeConv in sync (status may have changed)
      if (activeId) {
        const updated = data.find((c) => c._id === activeId);
        if (updated) setActiveConv(updated);
      }
    } catch (err) {
      console.error(err);
    }
  }, [activeId]);

  useEffect(() => {
    loadConversations();
  }, []);

  // Select conversation and load its messages
  const handleSelect = async (id) => {
    if (id === activeId) return;
    setActiveId(id);
    setMessages([]);
    setLoadingMsgs(true);
    const conv = conversations.find((c) => c._id === id);
    setActiveConv(conv || null);
    try {
      const msgs = await getMessages(id);
      setMessages(msgs);
    } catch (err) {
      console.error(err);
    } finally {
      setLoadingMsgs(false);
    }
  };

  // Create new conversation and auto-select it
  const handleCreate = async () => {
    try {
      const conv = await createConversation();
      setConversations((prev) => [conv, ...prev]);
      setActiveId(conv._id);
      setActiveConv(conv);
      setMessages([]);
    } catch (err) {
      console.error(err);
    }
  };

  // Delete conversation
  const handleDelete = async (id) => {
    try {
      await deleteConversation(id);
      setConversations((prev) => prev.filter((c) => c._id !== id));
      if (activeId === id) {
        setActiveId(null);
        setActiveConv(null);
        setMessages([]);
      }
    } catch (err) {
      console.error(err);
    }
  };

  // Called after a message round-trip or status update
  const handleConversationUpdate = (updatedConv) => {
    loadConversations();
    if (updatedConv) setActiveConv(updatedConv);
  };

  return (
    <div className="app-layout">
      <Sidebar
        conversations={conversations}
        activeId={activeId}
        onSelect={handleSelect}
        onCreate={handleCreate}
        onDelete={handleDelete}
      />

      <main className="main-area">
        {loadingMsgs ? (
          <div className="chat-empty">
            <div className="spinner" />
            <p>Đang tải tin nhắn…</p>
          </div>
        ) : (
          <ChatWindow
            conversation={activeConv}
            messages={messages}
            setMessages={setMessages}
            onConversationUpdate={handleConversationUpdate}
          />
        )}
      </main>
    </div>
  );
}
