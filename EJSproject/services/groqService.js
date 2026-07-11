const Groq = require("groq-sdk");
const Conversation = require("../models/ConversationSchema");
const fs = require("fs");
const path = require("path");


const systemPrompt = fs.readFileSync(
  path.join(__dirname, "../prompts/voiceAssistantPrompt.txt"),
  "utf8",
);

const groq = new Groq({
  apiKey: process.env.API_KEY,
});
async function askGroq(userId, prompt) {
const totalMessages = await Conversation.countDocuments({ userId });
if (totalMessages >= 40) {
  const oldMessages = await Conversation.find({ userId })
    .sort({ createdAt: 1 })
    .limit(totalMessages - 39);

  const ids = oldMessages.map((msg) => msg._id);

  await Conversation.deleteMany({
    _id: { $in: ids },
  });
}

    const history = await Conversation.find({ userId })
        .sort({ createdAt: 1 })
        .limit(20);

    const messages = [
        {
            role: "system",
            content: systemPrompt,
        },

        ...history.map(msg => ({
            role: msg.role,
            content: msg.content
        })),

        {
            role: "user",
            content: prompt
        }
    ];

    // Save user message
    await Conversation.create({
        userId,
        role: "user",
        content: prompt
    });

    const completion = await groq.chat.completions.create({
        model: "llama-3.3-70b-versatile",
        messages
    });

    const reply = completion.choices[0].message.content;

    // Save assistant reply
    await Conversation.create({
        userId,
        role: "assistant",
        content: reply
    });

    return reply;
}

module.exports = askGroq;
