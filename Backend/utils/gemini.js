import { GoogleGenerativeAI } from "@google/generative-ai";
import "dotenv/config";

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

const getGeminiAPIResponse = async (message) => {
    try {
        // Get the generative model
        const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });

        // Generate content
        const result = await model.generateContent(message);
        const response = await result.response;
        const text = response.text();
        
        if (!text || text.trim().length === 0) {
            return "I apologize, but I couldn't generate a response. Please try again.";
        }
        
        return text.trim();
    } catch (err) {
        console.log("Gemini API Error:", err);
        return "I'm sorry, I'm having trouble connecting to the AI service. Please try again later.";
    }
};

export default getGeminiAPIResponse;