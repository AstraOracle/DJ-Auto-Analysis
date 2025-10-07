import OpenAI from 'openai';
import dotenv from 'dotenv';

dotenv.config();

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

const sanitizeInput = (text) => {
  if (!text) return text;
  return text.replace(/\d{9,}/g, '[REDACTED]');
};

const safeParseJSON = (jsonString) => {
  try {
    // Remove trailing commas before parsing
    const sanitized = jsonString.replace(/,\s*}/g, '}').replace(/,\s*]/g, ']');
    return JSON.parse(sanitized);
  } catch (err) {
    return null;
  }
};

export const analyzeTrack = async (artist, title, genre = '') => {
  const sanitizedArtist = sanitizeInput(artist);
  const sanitizedTitle = sanitizeInput(title);
  const sanitizedGenre = sanitizeInput(genre);

  const prompt = `
You are a professional DJ and music analyst. Your job is to analyze tracks based on artist, title, and optionally genre. 
Return ONLY a JSON object with these exact fields and no extra text:

{
  "bpm": number (integer, typical for this genre/track),
  "key": string (musical key in standard notation, e.g., "Cmin", "Amaj"),
  "energy": string (one of: "Low", "Medium-Low", "Medium", "Medium-High", "High"),
  "genre": string (primary music genre),
  "confidence": number (0-1, how confident you are in this analysis)
}

Follow these rules for maximum accuracy:
1. BPM: Choose realistic ranges for the genre. Examples: House 115-130, Techno 120-135, Hip-Hop 80-110, Pop 100-130, Rock 90-140.
2. Key: Use standard musical notation. Prefer common keys for the genre.
3. Energy: Reflect intensity. Low=calm, High=very intense.
4. Genre: Infer from artist, title, and common conventions.
5. Confidence: Estimate likelihood your analysis is correct. 1 = highly confident.

Examples:
1. Artist: "Calvin Harris", Title: "Summer", Genre: "House"
Output:
{"bpm":128,"key":"Cmin","energy":"Medium-High","genre":"House","confidence":0.95}

2. Artist: "The Beatles", Title: "Hey Jude", Genre: "Rock"
Output:
{"bpm":72,"key":"Fmaj","energy":"Medium","genre":"Rock","confidence":0.9}

3. Artist: "Daft Punk", Title: "One More Time"
Output:
{"bpm":123,"key":"F#min","energy":"High","genre":"House","confidence":0.95}

Now analyze this track:
Artist: "${sanitizedArtist}"
Title: "${sanitizedTitle}"
Genre: "${sanitizedGenre || ''}"
`;

  let lastError;

  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const completion = await openai.chat.completions.create({
        model: 'gpt-3.5-turbo',
        messages: [
          {
            role: 'system',
            content: 'You are a professional DJ and music analyst. Provide accurate technical analysis of tracks.'
          },
          {
            role: 'user',
            content: prompt
          }
        ],
        temperature: 0.3,
        max_tokens: 500
      });

      const rawContent = completion.choices[0]?.message?.content;
      if (!rawContent) throw new Error('No response from AI service');

      const parsedData = safeParseJSON(rawContent);
      if (!parsedData) throw new Error('Failed to parse AI response as JSON');

      // Validate required fields
      const { bpm, key, energy, genre, confidence } = parsedData;
      if (
        typeof bpm !== 'number' ||
        typeof key !== 'string' ||
        typeof energy !== 'string' ||
        typeof genre !== 'string' ||
        typeof confidence !== 'number'
      ) {
        throw new Error('Invalid response format from AI service');
      }

      return parsedData;
    } catch (error) {
      lastError = error;
      console.warn(`AI analysis attempt ${attempt + 1} failed:`, error.message);

      // Wait with exponential backoff
      if (attempt < 2) {
        await new Promise((resolve) => setTimeout(resolve, 1000 * Math.pow(2, attempt)));
      }
    }
  }

  throw new Error(`AI analysis failed after 3 attempts: ${lastError.message}`);
};
