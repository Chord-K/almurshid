
import { GoogleGenAI, Type } from "@google/genai";
import { Transaction } from "../types";

const getAI = () => new GoogleGenAI({ apiKey: process.env.API_KEY });

export const scanReceipt = async (base64Image: string): Promise<Partial<Transaction> | null> => {
  try {
    const ai = getAI();
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: {
        parts: [
          {
            inlineData: {
              mimeType: 'image/jpeg',
              data: base64Image,
            },
          },
          {
            text: `You are an expert at reading retail receipts. 
            Analyze the provided image (which may be in English, Arabic, or both).
            Extract these details with high accuracy:
            - merchant: Clean business name (remove branch numbers, addresses, or phone numbers found at the top).
            - total: The final total amount (handle comma/dot separators correctly).
            - subtotal: Amount before tax/VAT.
            - tax: VAT or tax amount (return 0 if not found).
            - date: Convert any date format found into ISO YYYY-MM-DD.
            - categoryId: Choose best fit from [housing, food, transport, health, loans, entertainment, shopping, education, subscriptions, travel, taxes, miscellaneous].
            
            Return strictly a raw JSON object only.`,
          },
        ],
      },
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            merchant: { type: Type.STRING },
            total: { type: Type.NUMBER },
            subtotal: { type: Type.NUMBER },
            tax: { type: Type.NUMBER },
            date: { type: Type.STRING },
            categoryId: { type: Type.STRING },
          },
          required: ["merchant", "total", "subtotal", "tax", "date", "categoryId"]
        }
      }
    });

    const data = JSON.parse(response.text || '{}');
    return {
      merchant: data.merchant,
      amount: data.total,
      subtotal: data.subtotal,
      tax: data.tax,
      date: data.date,
      categoryId: data.categoryId,
    };
  } catch (error) {
    console.error("Scanning error:", error);
    return null;
  }
};

export const generateInsights = async (transactions: Transaction[], language: string) => {
  try {
    const ai = getAI();
    // Sort transactions by date to show history
    const sorted = [...transactions].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
    const historySummary = sorted.slice(0, 30).map(t => `${t.date} - ${t.merchant}: ${t.amount} (${t.categoryId})`).join('; ');
    
    const prompt = `Act as a senior financial advisor and awareness specialist. 
    Analyze this user's expense logs: ${historySummary}. 
    Focus on:
    1. Categories where spending has significantly increased recently.
    2. Areas of consistent, healthy spending.
    3. Warnings about lifestyle inflation or missed saving opportunities.
    
    Provide exactly 3 specific, constructive, and highly intelligent insights in ${language === 'ar' ? 'Arabic' : 'English'}.
    The tone should be professional yet encouraging.
    Format your response as a JSON array of objects with 'title' and 'message' keys.`;

    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              title: { type: Type.STRING },
              message: { type: Type.STRING }
            },
            required: ["title", "message"]
          }
        }
      }
    });

    return JSON.parse(response.text || '[]');
  } catch (error) {
    console.error("Insight error:", error);
    return [];
  }
};
