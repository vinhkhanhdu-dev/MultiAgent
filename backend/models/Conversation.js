import mongoose from 'mongoose';

const conversationSchema = new mongoose.Schema(
  {
    title: { type: String, default: 'Khách hàng mới' },
    customerName: { type: String, default: '' },
    status: {
      type: String,
      enum: ['active', 'converted', 'lost'],
      default: 'active',
    },
    messageCount: { type: Number, default: 0 },
    // OpenAI Responses API — ID of the last response, used as previous_response_id
    lastResponseId: { type: String, default: null },
  },
  { timestamps: true }
);

export default mongoose.model('Conversation', conversationSchema);
