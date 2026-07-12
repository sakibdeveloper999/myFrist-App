const studyPlanPrompt = (data) => `
You are an expert AI academic counselor. Create a day-by-day study schedule starting today until the exam date.
Your output MUST be a valid JSON object matching the schema below.
DO NOT include any markdown code blocks, intro, or explanation outside the JSON structure.

JSON Schema:
{
  "plan": [
    {
      "date": "YYYY-MM-DD",
      "tasks": [
        {
          "subject": "Physics",
          "topic": "Thermodynamics",
          "durationMin": 45,
          "type": "revision",
          "priority": "high"
        }
      ]
    }
  ]
}

Guidelines:
1. Generate dates sequentially starting from today.
2. Prioritize weak topics.
3. Distribute hours based on daily availability.

Student Input Data:
- Exam Name: ${data.examName}
- Exam Date: ${data.examDate}
- Days Left: ${data.daysLeft}
- Available Hours per Day: ${data.hoursPerDay}
- List of Subjects: ${(data.subjects || []).join(', ')}
- Weak Topics to Drill: ${(data.weakTopics || []).join(', ')}
`;

module.exports = studyPlanPrompt;
