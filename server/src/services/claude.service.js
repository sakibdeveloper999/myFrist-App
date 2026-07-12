const Anthropic = require('@anthropic-ai/sdk');

const apiKey = process.env.ANTHROPIC_API_KEY || '';
const isMock = !apiKey || apiKey.startsWith('sk-ant-api03-mock-key');

let client = null;
if (!isMock) {
  try {
    client = new Anthropic({ apiKey });
  } catch (err) {
    console.warn("Failed to initialize Anthropic client, using mock fallback instead:", err.message);
  }
}

// Mock AI Engine for testing
const runMockAI = (systemPrompt, userMsg, streamMode = false, streamRes = null) => {
  const content = userMsg.toLowerCase();
  let reply = "";

  if (systemPrompt.includes('MCQ questions') || content.includes('quiz')) {
    // Generate valid Mock Quiz JSON
    reply = JSON.stringify({
      questions: [
        {
          question: "Which of the following is Newton's second law of motion?",
          options: ["A) F = ma", "B) E = mc²", "C) v = u + at", "D) PV = nRT"],
          correct: "A",
          explanation: "Newton's second law states that the acceleration of an object is directly proportional to the net force acting on it and inversely proportional to its mass, commonly written as F = ma.",
          topic: "Force and Motion"
        },
        {
          question: "What is the SI unit of electric resistance?",
          options: ["A) Volt", "B) Ampere", "C) Ohm", "D) Watt"],
          correct: "C",
          explanation: "Ohm (Ω) is the SI unit of electrical resistance, named after German physicist Georg Ohm.",
          topic: "Electricity"
        },
        {
          question: "Which component of blood carries oxygen to different body parts?",
          options: ["A) White Blood Cells", "B) Red Blood Cells", "C) Platelets", "D) Plasma"],
          correct: "B",
          explanation: "Red blood cells (erythrocytes) contain hemoglobin, which binds to oxygen and carries it throughout the body.",
          topic: "Human Biology"
        }
      ]
    }, null, 2);
  } else if (systemPrompt.includes('flashcards') || content.includes('flashcard')) {
    // Generate valid Mock Flashcard JSON
    reply = JSON.stringify({
      flashcards: [
        {
          front: "What is the acceleration due to gravity on Earth?",
          back: "Approximately 9.8 m/s² directed downwards toward the center of the Earth.",
          topic: "Gravity"
        },
        {
          front: "What is the chemical formula of glucose?",
          back: "C₆H₁₂O₆ - a simple sugar that is an important energy source in living organisms.",
          topic: "Organic Chemistry"
        },
        {
          front: "What are the primary colors of light?",
          back: "Red, Green, and Blue (RGB). Together they combine to form white light.",
          topic: "Optics"
        }
      ]
    }, null, 2);
  } else if (systemPrompt.includes('daily study plan') || content.includes('study-plan') || content.includes('planner')) {
    // Generate valid Mock Study Plan JSON
    const todayStr = new Date().toISOString().split('T')[0];
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    const tomorrowStr = tomorrow.toISOString().split('T')[0];

    reply = JSON.stringify({
      plan: [
        {
          date: todayStr,
          tasks: [
            {
              subject: "Physics",
              topic: "Newton's Laws",
              durationMin: 45,
              type: "reading",
              priority: "high"
            },
            {
              subject: "Chemistry",
              topic: "Chemical Bonds",
              durationMin: 30,
              type: "practice",
              priority: "medium"
            }
          ]
        },
        {
          date: tomorrowStr,
          tasks: [
            {
              subject: "Mathematics",
              topic: "Trigonometry",
              durationMin: 60,
              type: "revision",
              priority: "high"
            }
          ]
        }
      ]
    }, null, 2);
  } else if (content.includes('math') || content.includes('+') || content.includes('x') || content.includes('solve')) {
    reply = `### Mathematical Solution

Let's solve the problem step-by-step:

**Problem Statement:** Find $x$ for the equation $2x + 5 = 15$.

**Step 1:** Subtract $5$ from both sides of the equation to isolate the term with $x$.
$$2x + 5 - 5 = 15 - 5$$
$$2x = 10$$

**Step 2:** Divide both sides by $2$ to solve for $x$.
$$\\frac{2x}{2} = \\frac{10}{2}$$
$$x = 5$$

**Final Answer:**
The solution is $x = 5$.`;
  } else if (content.includes('translate')) {
    reply = "Here is the English/Bangla translation:\n\n**English:** Learning every day makes you smart.\n**Bangla:** প্রতিদিন শেখা আপনাকে বুদ্ধিমান করে তোলে।";
  } else if (content.includes('simplify') || content.includes('notes')) {
    reply = "Here is a simplified summary of the notes:\n\n1. **Core Concept**: Gravity pulls objects together.\n2. **Key Factor**: Mass determines the strength; heavier objects pull harder.\n3. **Application**: Keep calculations clear and use $g = 9.8\\text{ m/s}^2$ for physics on Earth.";
  } else {
    // General chat
    reply = `Hello! I am your AI Study Tutor. As a student in Bangladesh, I am here to help you understand your topics easily.

Since I am running in **Development Mock Mode**, here is a brief math overview to check equations:
We know that force is defined by:
$$F = m \\times a$$
Where:
- $F$ is the Force (Newton)
- $m$ is the Mass (kg)
- $a$ is the Acceleration ($m/s^2$)

What subject or topic would you like to study today? (Physics, Chemistry, Math, Biology, English or Bangla)`;
  }

  if (streamMode && streamRes) {
    streamRes.setHeader('Content-Type', 'text/event-stream');
    streamRes.setHeader('Cache-Control', 'no-cache');
    streamRes.setHeader('Connection', 'keep-alive');

    // Simulate streaming delivery
    const words = reply.split(" ");
    let i = 0;
    const interval = setInterval(() => {
      if (i < words.length) {
        const textChunk = (i === 0 ? "" : " ") + words[i];
        streamRes.write(`data: ${JSON.stringify({ text: textChunk })}\n\n`);
        i++;
      } else {
        clearInterval(interval);
        streamRes.write('data: [DONE]\n\n');
        streamRes.end();
      }
    }, 40);
    return null;
  }

  return reply;
};

// Non-streaming completion (e.g. math, quiz, flashcards, summary)
async function claudeComplete(systemPrompt, userMsg) {
  if (isMock || !client) {
    console.log("[ClaudeService] Using Mock AI (Non-Streaming)");
    return runMockAI(systemPrompt, userMsg);
  }

  try {
    const msg = await client.messages.create({
      model: process.env.CLAUDE_MODEL || 'claude-sonnet-4-20250514',
      max_tokens: 2048,
      system: systemPrompt,
      messages: [{ role: 'user', content: userMsg }]
    });
    return msg.content[0].text;
  } catch (error) {
    console.error("[ClaudeService] Error in claudeComplete, falling back to mock:", error.message);
    return runMockAI(systemPrompt, userMsg);
  }
}

// Streaming completion (e.g. live AI tutor chat)
async function claudeStream(systemPrompt, messages, res) {
  // Convert messages array for API
  // Express expects array of {role: 'user'|'assistant', content: string}
  const lastUserMsg = messages[messages.length - 1]?.content || "";

  if (isMock || !client) {
    console.log("[ClaudeService] Using Mock AI (Streaming)");
    return runMockAI(systemPrompt, lastUserMsg, true, res);
  }

  try {
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');

    const stream = client.messages.stream({
      model: process.env.CLAUDE_MODEL || 'claude-sonnet-4-20250514',
      max_tokens: 1024,
      system: systemPrompt,
      messages: messages.map(m => ({
        role: m.role === 'user' ? 'user' : 'assistant',
        content: m.content
      }))
    });

    stream.on('text', (text) => {
      res.write(`data: ${JSON.stringify({ text })}\n\n`);
    });

    await stream.finalMessage();
    res.write('data: [DONE]\n\n');
    res.end();
  } catch (error) {
    console.error("[ClaudeService] Error in claudeStream, falling back to mock:", error.message);
    return runMockAI(systemPrompt, lastUserMsg, true, res);
  }
}

// Vision image OCR via Claude Vision API
async function claudeVisionOcr(imageBase64, mediaType) {
  if (isMock || !client) {
    console.log("[ClaudeService] Using Mock OCR");
    return `MOCK SCAN EXTRACTED TEXT:
Chapter 4: Work, Energy and Power

1. Work: Work is done when a force acting on a body displaces it.
Formula: W = F * s
Where F is force in Newtons and s is displacement in meters.
SI Unit: Joule (J)

2. Kinetic Energy (KE): The energy possessed by an object due to its motion.
Formula: KE = 0.5 * m * v^2
Where m is mass (kg) and v is velocity (m/s).

3. Potential Energy (PE): The energy stored in an object due to its position or state.
Formula: PE = m * g * h
Where g is 9.8 m/s^2 on Earth, and h is height in meters.`;
  }

  try {
    const response = await client.messages.create({
      model: process.env.CLAUDE_MODEL || 'claude-sonnet-4-20250514',
      max_tokens: 2048,
      messages: [{
        role: 'user',
        content: [
          {
            type: 'image',
            source: {
              type: 'base64',
              media_type: mediaType, // e.g. 'image/jpeg'
              data: imageBase64
            }
          },
          {
            type: 'text',
            text: "Extract all text from this image accurately. Preserve structure (headings, lists, equations). Format math equations clearly. Return plain text only."
          }
        ]
      }]
    });
    return response.content[0].text;
  } catch (error) {
    console.error("[ClaudeService] Error in claudeVisionOcr, falling back to mock:", error.message);
    return `[MOCK FALLBACK] Failed to perform OCR due to API Key issues.
Here is the default text fallback:
W = F * s
KE = 0.5 * m * v^2
PE = m * g * h`;
  }
}

module.exports = { claudeComplete, claudeStream, claudeVisionOcr };
