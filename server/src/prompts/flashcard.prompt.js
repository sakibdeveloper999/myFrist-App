const flashcardPrompt = (text) => `
You are an expert tutor. Create 8 to 15 key flashcards from the provided study material.
Extract definitions, formulas, dates, or concepts.

Your output MUST be a valid JSON object matching the schema below.
DO NOT include any markdown code blocks, intro, or outro text. Return ONLY the JSON object.

JSON Schema:
{
  "flashcards": [
    {
      "front": "Clear question, term, or prompt",
      "back": "Answer, definition, or formula explanation",
      "topic": "Subtopic name"
    }
  ]
}

Study Material:
${text}
`;

module.exports = flashcardPrompt;
