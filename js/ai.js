// js/ai.js
// Gemini API Integration

export const AI = (() => {

    const API_KEY = import.meta.env.VITE_GEMINI_API_KEY;
    // Use flash for speed, standard for quality
    const MODEL = 'gemini-2.0-flash';
    const API_URL = `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent?key=${API_KEY}`;

    /**
     * Call Gemini API with structured JSON schema request
     */
    async function callGemini(prompt, systemInstruction = "You are an educational AI assistant.") {
        if (!API_KEY) {
            throw new Error("Gemini API key is missing. Check .env file.");
        }

        try {
            const response = await fetch(API_URL, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    contents: [{
                        parts: [{ text: prompt }]
                    }],
                    systemInstruction: {
                        parts: [{ text: systemInstruction }]
                    },
                    generationConfig: {
                        temperature: 0.7,
                        responseMimeType: "application/json"
                    }
                })
            });

            if (!response.ok) {
                const errText = await response.text();
                throw new Error(`API Error: ${response.status} - ${errText}`);
            }

            const data = await response.json();
            const textContent = data.candidates[0].content.parts[0].text;
            
            return JSON.parse(textContent);

        } catch (error) {
            console.error("Gemini Error:", error);
            throw error;
        }
    }

    /**
     * Generate a quiz based on topic and difficulty
     */
    async function generateQuiz(topic, difficulty, count = 5, context = "") {
        const prompt = `
Generate a ${count}-question multiple choice quiz on the topic of "${topic}".
The difficulty level should be ${difficulty} (1=easy, 2=medium, 3=hard).
Additional Context/Instructions: ${context || "None"}

Return ONLY valid JSON matching this schema exactly:
{
  "title": "Generated Quiz Title",
  "questions": [
    {
      "id": "q1",
      "type": "mcq",
      "question": "The question text here?",
      "options": ["Option A", "Option B", "Option C", "Option D"],
      "correctAnswers": [index of correct option (0-3)],
      "difficulty": ${difficulty},
      "explanation": "Brief explanation of why the answer is correct."
    }
  ]
}`;

        return await callGemini(prompt, "You are an expert professor generating high-quality university-level quiz questions.");
    }

    /**
     * Generate personalized study recommendations based on weak topics
     */
    async function getRecommendations(weakTopics) {
        if (!weakTopics || weakTopics.length === 0) return [];
        
        const topicsStr = weakTopics.join(", ");
        const prompt = `
A student is struggling with the following topics: ${topicsStr}.
Provide exactly 3 specific, actionable study recommendations to help them improve.

Return ONLY valid JSON matching this schema exactly:
[
  {
    "type": "video" | "notes" | "practice",
    "title": "Title of resource or activity",
    "description": "Brief description of how it helps."
  }
]`;

        return await callGemini(prompt, "You are an academic advisor creating personalized learning paths.");
    }

    /**
     * Analyze class performance and find insights
     */
    async function analyzeClassPerformance(topicData) {
        const prompt = `
Analyze this class performance data: ${JSON.stringify(topicData)}
Identify the top 2 areas of concern and provide 1 teaching recommendation.

Return ONLY valid JSON matching this schema exactly:
{
  "concerns": ["Concern 1", "Concern 2"],
  "teachingRecommendation": "Recommendation text"
}`;
        return await callGemini(prompt, "You are an expert teaching assistant analyzing class data.");
    }

    return {
        generateQuiz,
        getRecommendations,
        analyzeClassPerformance
    };
})();
