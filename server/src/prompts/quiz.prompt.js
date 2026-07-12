const quizPrompt = (text, count = 5) => `
You are an expert examiner. Generate exactly ${count} Multiple Choice Questions (MCQs) based on the following text material.

Your output MUST be a valid JSON object matching the schema below.
DO NOT include any explanation, intro, or markdown fences (like \`\`\`json) outside the JSON. Return ONLY the raw JSON string.

JSON Schema:
{
  "questions": [
    {
      "question": "The question text itself...",
      "options": [
        "A) Option A description",
        "B) Option B description",
        "C) Option C description",
        "D) Option D description"
      ],
      "correct": "A",
      "explanation": "Why option A is correct...",
      "topic": "Name of the sub-topic or theme"
    }
  ]
}

Text Material:
${text}
`;

module.exports = quizPrompt;
