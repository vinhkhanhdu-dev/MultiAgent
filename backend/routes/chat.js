import { Router } from 'express';
import Conversation from '../models/Conversation.js';
import Message from '../models/Message.js';
import Order from '../models/Order.js';
import { streamChatResponse } from '../services/openaiService.js';

const router = Router();

/* ─── Conversations ──────────────────────────────────────────────── */

router.get('/conversations', async (_req, res) => {
  try {
    const conversations = await Conversation.find().sort({ updatedAt: -1 }).limit(100);
    res.json(conversations);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/conversations', async (req, res) => {
  try {
    const conversation = await Conversation.create({
      title: req.body.title || 'Khách hàng mới',
      customerName: req.body.customerName || '',
    });
    res.status(201).json(conversation);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.patch('/conversations/:id', async (req, res) => {
  try {
    const conversation = await Conversation.findByIdAndUpdate(
      req.params.id,
      { $set: req.body },
      { new: true }
    );
    if (!conversation) return res.status(404).json({ error: 'Not found' });
    res.json(conversation);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.delete('/conversations/:id', async (req, res) => {
  try {
    await Promise.all([
      Conversation.findByIdAndDelete(req.params.id),
      Message.deleteMany({ conversationId: req.params.id }),
    ]);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

/* ─── Messages ───────────────────────────────────────────────────── */

router.get('/conversations/:id/messages', async (req, res) => {
  try {
    const messages = await Message.find({ conversationId: req.params.id }).sort({ createdAt: 1 });
    res.json(messages);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/conversations/:id/messages', async (req, res) => {
  const { content } = req.body;
  const conversationId = req.params.id;

  if (!content?.trim()) return res.status(400).json({ error: 'content is required' });

  try {
    // 1. Get conversation to retrieve lastResponseId (OpenAI conversation state)
    const conversation = await Conversation.findById(conversationId);
    if (!conversation) return res.status(404).json({ error: 'Conversation not found' });

    const previousResponseId = conversation.lastResponseId || null;
    const isFirstMessage = !previousResponseId;

    // 2. Persist user message for display
    await Message.create({ conversationId, role: 'user', content });

    // 3. Setup Server-Sent Events
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders();

    const sendEvent = (data) => res.write(`data: ${JSON.stringify(data)}\n\n`);

    // 4. Stream via multi-agent flow:
    //    Router (intent + tool) → Main Agent (streams reply with optional RAG)
    await streamChatResponse(
      content,
      previousResponseId,
      conversationId,
      // onEvent: receives routing / tool_used / chunk events
      (event) => sendEvent(event),
      // onDone: persist assistant reply + update conversation
      async (newResponseId, fullText) => {
        const saved = await Message.create({
          conversationId,
          role: 'assistant',
          content: fullText,
        });

        const update = {
          lastResponseId: newResponseId,
          $inc: { messageCount: 2 },
          updatedAt: new Date(),
        };
        if (isFirstMessage) {
          update.title = content.length > 60 ? content.slice(0, 60) + '…' : content;
        }
        await Conversation.findByIdAndUpdate(conversationId, update);

        sendEvent({ type: 'done', message: saved });
        res.end();
      }
    );
  } catch (err) {
    console.error('Chat error:', err);
    try {
      res.write(`data: ${JSON.stringify({ type: 'error', error: err.message })}\n\n`);
      res.end();
    } catch (_) {}
  }
});

/* ─── Orders ─────────────────────────────────────────────────────── */

router.get('/orders', async (_req, res) => {
  try {
    const orders = await Order.find().sort({ createdAt: -1 }).limit(100);
    res.json(orders);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.patch('/orders/:id', async (req, res) => {
  try {
    const order = await Order.findByIdAndUpdate(
      req.params.id,
      { $set: req.body },
      { new: true }
    );
    if (!order) return res.status(404).json({ error: 'Order not found' });
    res.json(order);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

export default router;
