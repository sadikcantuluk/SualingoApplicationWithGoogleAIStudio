
import { GoogleGenAI, Type, Modality } from "@google/genai";
import { EvaluationResponse } from "../types";

const API_KEY = process.env.API_KEY || '';

// Initialize the client
const ai = new GoogleGenAI({ apiKey: API_KEY });

/**
 * Generates an avatar image using Gemini 3 Pro Image Preview.
 */
export const generateAvatarImage = async (gender: string): Promise<string | null> => {
  try {
    let prompt = "";
    
    if (gender === 'Male') {
        prompt = `Create a friendly, neutral, semi-realistic male avatar for a language learning app.
The avatar should have a clean, modern, illustrated style with soft lighting and smooth shading.
The character must NOT resemble any real person or celebrity.
Features: mid-20s to mid-30s male, warm smile, friendly eyes, short neat hair, light stubble optional.
Clothing: simple crew-neck T-shirt in a calming blue color.
Background: plain, soft gradient, minimalistic.
Style: modern flat illustration mixed with subtle 3D depth.
Composition: chest-up portrait, centered.
Expression: friendly, encouraging, approachable.
Use vibrant but soft colors. High quality, 1k resolution.`;
    } else {
        prompt = `Create a friendly, neutral, semi-realistic female avatar for a language learning app.
Use a clean, modern illustrated style with soft lighting and smooth shading.
The avatar must NOT resemble any real person or celebrity.
Features: female, mid-20s to mid-30s, friendly expression, warm eyes, shoulder-length hair (brown or black).
Clothing: simple rounded-neck top in soft purple or teal.
Background: minimalistic soft gradient.
Style: modern flat illustration with gentle 3D depth.
Composition: chest-up portrait, centered.
Expression: warm, positive, encouraging.
Colors should be soft, inviting, and friendly. High quality, 1k resolution.`;
    }

    const response = await ai.models.generateContent({
      model: 'gemini-3-pro-image-preview',
      contents: {
        parts: [{ text: prompt }]
      },
      config: {
        imageConfig: {
          aspectRatio: "1:1",
          imageSize: "1K"
        }
      }
    });

    for (const part of response.candidates?.[0]?.content?.parts || []) {
      if (part.inlineData) {
        return `data:image/png;base64,${part.inlineData.data}`;
      }
    }
    return null;
  } catch (error) {
    console.error("Avatar generation failed:", error);
    return null;
  }
};

/**
 * Generates Text-to-Speech audio STREAM using Gemini 2.5 Flash TTS.
 * Returns an AsyncGenerator that yields Base64 audio chunks.
 */
export async function* generateTTSStream(
  text: string, 
  gender: string, 
  language: string,
  voiceName?: string
): AsyncGenerator<string> {
  try {
    // Use provided voice or default based on gender
    const voice = voiceName || (gender === 'Female' ? 'Kore' : 'Puck'); 

    console.log(`[TTS] Starting stream for: "${text.substring(0, 50)}..." with voice: ${voice}`);
    const startTime = Date.now();

    const responseStream = await ai.models.generateContentStream({
      model: "gemini-2.5-flash-preview-tts",
      contents: [{ parts: [{ text: text }] }],
      config: {
        responseModalities: [Modality.AUDIO],
        speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: { voiceName: voice }
          },
        },
      },
    });

    console.log(`[TTS] Stream created in ${Date.now() - startTime}ms`);
    
    let chunkCount = 0;
    for await (const chunk of responseStream) {
        const audioData = chunk.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
        if (audioData) {
            chunkCount++;
            if (chunkCount === 1) {
              console.log(`[TTS] First audio chunk received in ${Date.now() - startTime}ms`);
            }
            yield audioData;
        }
    }
    
    console.log(`[TTS] Stream complete: ${chunkCount} chunks in ${Date.now() - startTime}ms`);
  } catch (error: any) {
    console.error("[TTS] Stream failed:", error);
    
    // Check for quota errors
    const errorMessage = error?.message || '';
    if (errorMessage.includes('429') || 
        errorMessage.includes('quota') || 
        errorMessage.includes('RESOURCE_EXHAUSTED') ||
        errorMessage.includes('limit: 0')) {
      throw new Error('QUOTA_EXCEEDED');
    }
    throw error;
  }
}

/**
 * Translates text from one language to another using Gemini 2.5 Flash.
 */
export const translateText = async (text: string, fromLang: string, toLang: string): Promise<string> => {
    try {
        const prompt = `Translate the following "${fromLang}" text to "${toLang}". Output ONLY the translated text, no other commentary. Text: "${text}"`;
        
        const response = await ai.models.generateContent({
            model: "gemini-2.5-flash",
            contents: prompt,
        });

        return response.text?.trim() || "";
    } catch (error) {
        console.error("Translation failed:", error);
        return "Translation unavailable.";
    }
};

/**
 * Analyzes pronunciation by sending audio/transcript to Gemini.
 */
export const analyzePronunciation = async (
  nativeLang: string,
  learningLang: string,
  sentence: string,
  userAudioBase64: string,
  gender: string
): Promise<EvaluationResponse | null> => {
  try {
    console.log("=== Starting Pronunciation Analysis ===");
    console.log("Sentence:", sentence);
    console.log("Languages:", nativeLang, "->", learningLang);
    console.log("Audio base64 length:", userAudioBase64?.length || 0);
    
    if (!userAudioBase64 || userAudioBase64.length < 100) {
      console.error("Audio data is too short or missing!");
      return {
        evaluation: {
          score: 0,
          issues: ["No audio recorded"],
          examples: [],
          tips: "Please speak into the microphone.",
          repetition_suggestions: [],
          message: "No audio detected. Try recording again."
        }
      };
    }

    const prompt = `Evaluate pronunciation of "${sentence}" in ${learningLang}.

Return JSON only:
{"score":85,"message":"Good!","tips":"Keep practicing!"}

- score: 0-100
- message: brief feedback in ${nativeLang}
- tips: one pronunciation tip in ${nativeLang}`;

    console.log("Sending request to Gemini...");
    const startTime = Date.now();

    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: {
        parts: [
          { text: prompt },
          {
            inlineData: {
              mimeType: "audio/webm",
              data: userAudioBase64
            }
          }
        ]
      },
      config: {
        responseMimeType: "application/json",
        temperature: 0.1,
        maxOutputTokens: 500,
        candidateCount: 1
      }
    });

    const elapsed = Date.now() - startTime;
    console.log(`Gemini responded in ${elapsed}ms`);

    const text = response.text?.trim();
    console.log("Raw response:", text);
    console.log("Full response object:", JSON.stringify(response, null, 2));

    if (!text) {
      console.error("Empty response from Gemini!");
      console.error("Response object:", response);
      
      // Check if response has candidates but empty text
      if (response.candidates && response.candidates.length > 0) {
        const candidate = response.candidates[0];
        console.error("Response has candidates but no text. Blocked?", candidate);
        
        // Check for MAX_TOKENS error
        if (candidate.finishReason === 'MAX_TOKENS') {
          return {
            evaluation: {
              score: 0,
              issues: ["Token limit exceeded"],
              examples: [],
              tips: "The response was cut off due to token limits. This is a temporary issue. Please try again.",
              repetition_suggestions: [],
              message: "Analysis incomplete. Please try again."
            }
          };
        }
      }
      
      return {
        evaluation: {
          score: 0,
          issues: ["No response from API"],
          examples: [],
          tips: "The API returned an empty response. This may be due to:\n1. Audio quality issues\n2. API rate limits\n3. Service availability\n\nPlease try again.",
          repetition_suggestions: [],
          message: "Could not analyze. Please try recording again with clearer audio."
        }
      };
    }

    try {
      const parsed = JSON.parse(text);
      console.log("Parsed JSON:", parsed);
      
      // Handle different response structures
      const data = parsed.evaluation || parsed;
      
      const result: EvaluationResponse = {
        evaluation: {
          score: typeof data.score === 'number' ? data.score : 50,
          issues: [],
          examples: [],
          tips: data.tips || "Keep practicing!",
          repetition_suggestions: [],
          message: data.message || "Good attempt!"
        }
      };
      
      console.log("Final result:", result);
      return result;
      
    } catch (parseError) {
      console.error("JSON parse error:", parseError);
      console.error("Raw text:", text);
      
      // Try to extract data from malformed response
      const scoreMatch = text.match(/"score"\s*:\s*(\d+)/);
      const messageMatch = text.match(/"message"\s*:\s*"([^"]+)"/);
      const tipsMatch = text.match(/"tips"\s*:\s*"([^"]+)"/);
      
      return {
        evaluation: {
          score: scoreMatch ? parseInt(scoreMatch[1]) : 50,
          issues: [],
          examples: [],
          tips: tipsMatch ? tipsMatch[1] : "Keep practicing!",
          repetition_suggestions: [],
          message: messageMatch ? messageMatch[1] : "Good try!"
        }
      };
    }

  } catch (error: any) {
    console.error("=== Analysis Error ===");
    console.error("Error:", error);
    console.error("Message:", error?.message);
    
    // Check for quota/rate limit errors
    const errorMessage = error?.message || '';
    if (errorMessage.includes('429') || 
        errorMessage.includes('quota') || 
        errorMessage.includes('RESOURCE_EXHAUSTED') ||
        errorMessage.includes('limit')) {
      alert('⚠️ Daily Analysis Quota Exceeded\n\nThe pronunciation analysis limit has been reached.\n\nSolutions:\n• Wait until tomorrow (quota resets at midnight UTC)\n• Upgrade billing for higher limits\n• Visit: https://ai.dev/usage?tab=rate-limit');
      
      return {
        evaluation: {
          score: 0,
          issues: ["Quota limit reached"],
          examples: [],
          tips: "Daily analysis limit exceeded. Try again tomorrow.",
          repetition_suggestions: [],
          message: "Analysis unavailable. Quota limit reached."
        }
      };
    }
    
    return {
      evaluation: {
        score: 0,
        issues: ["Error occurred"],
        examples: [],
        tips: "Please check your connection and try again.",
        repetition_suggestions: [],
        message: error?.message?.substring(0, 50) || "Analysis failed. Please try again."
      }
    };
  }
};
