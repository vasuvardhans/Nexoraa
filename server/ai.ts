import { GoogleGenAI, Type, ThinkingLevel } from '@google/genai';
import type { ExtractedIntent } from '../src/types.ts';

let geminiClient: GoogleGenAI | null = null;

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') return null;
  if (!geminiClient) {
    geminiClient = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
  }
  return geminiClient;
}

function getGroqKey(): string | null {
  const groqKey = process.env.GROQ_API_KEY?.trim();
  if (!groqKey || groqKey === 'MY_GROQ_API_KEY') return null;
  return groqKey;
}

async function callGroqJson<T>(systemPrompt: string, userPrompt: string): Promise<T | null> {
  const groqKey = getGroqKey();
  if (!groqKey) return null;

  const candidateModels = [
    process.env.GROQ_MODEL?.trim(),
    'llama-3.1-8b-instant',
    'openai/gpt-oss-20b',
    'llama-3.3-70b-versatile',
  ].filter((m): m is string => Boolean(m));

  let lastError: Error | null = null;
  for (const model of candidateModels) {
    const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${groqKey}`,
      },
      body: JSON.stringify({
        model,
        response_format: { type: 'json_object' },
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPrompt },
        ],
      }),
    });

    if (response.ok) {
      const payload = (await response.json()) as {
        choices?: { message?: { content?: string } }[];
      };
      const content = payload.choices?.[0]?.message?.content;
      if (!content) {
        throw new Error('Groq API returned an empty response.');
      }
      return safeParseAiJson<T>(content);
    }

    const errText = await response.text();
    lastError = new Error(`Groq API error (${response.status}): ${errText.slice(0, 180)}`);
    if (response.status !== 404) {
      break;
    }
  }

  throw lastError ?? new Error('Groq API request failed.');
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function safeParseAiJson<T>(raw: string): T {
  const trimmed = raw.trim();
  const unfenced = trimmed
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();
  return JSON.parse(unfenced) as T;
}

function isTransientGeminiError(err: unknown): boolean {
  const msg = err instanceof Error ? err.message : String(err);
  return (
    msg.includes('503') ||
    msg.includes('UNAVAILABLE') ||
    msg.includes('high demand') ||
    msg.includes('overloaded') ||
    msg.includes('429') ||
    msg.includes('RESOURCE_EXHAUSTED') ||
    msg.includes('500') ||
    msg.includes('INTERNAL') ||
    msg.includes('fetch failed') ||
    msg.includes('ECONNRESET') ||
    msg.includes('ETIMEDOUT')
  );
}

function formatReadableAiError(err: unknown, fallbackMessage: string): string {
  const raw = err instanceof Error ? err.message : String(err);
  try {
    const parsed = JSON.parse(raw) as { error?: { message?: string } };
    if (parsed?.error?.message) {
      return parsed.error.message;
    }
  } catch {
    // Raw message is already plain text
  }
  return raw || fallbackMessage;
}

async function generateGeminiContentWithRetry(
  ai: GoogleGenAI,
  params: {
    contents: string;
    systemInstruction: string;
    responseMimeType?: string;
    responseSchema?: Record<string, unknown>;
  }
): Promise<string> {
  const attempts: { model: string; useLowThinking: boolean; delayBeforeMs: number }[] = [
    { model: 'gemini-4-hydrogen', useLowThinking: true, delayBeforeMs: 0 },
    { model: 'gemini-4-hydrogen', useLowThinking: true, delayBeforeMs: 650 },
    { model: 'gemini-3.5-flash-lite', useLowThinking: false, delayBeforeMs: 250 },
  ];

  let lastErr: unknown = null;
  for (const attempt of attempts) {
    if (attempt.delayBeforeMs > 0) {
      await sleep(attempt.delayBeforeMs);
    }
    try {
      const config: Record<string, unknown> = {
        systemInstruction: params.systemInstruction,
      };
      if (attempt.useLowThinking) {
        config.thinkingConfig = { thinkingLevel: ThinkingLevel.LOW };
      }
      if (params.responseMimeType) {
        config.responseMimeType = params.responseMimeType;
      }
      if (params.responseSchema) {
        config.responseSchema = params.responseSchema;
      }

      const response = await ai.models.generateContent({
        model: attempt.model,
        contents: params.contents,
        config,
      });
      const text = response.text?.trim();
      if (text) return text;
    } catch (err) {
      lastErr = err;
      if (!isTransientGeminiError(err)) {
        break;
      }
    }
  }

  throw new Error(formatReadableAiError(lastErr, 'The service is temporarily busy. Please try again in a moment.'));
}

export async function extractOpportunityIntent(naturalPrompt: string): Promise<ExtractedIntent> {
  const cleaned = naturalPrompt.trim();
  if (cleaned.length < 10) {
    throw new Error('Please describe your goal in at least 10 characters so we can draft the skills and details.');
  }

  const systemInstruction = `You help users write clear collaboration posts on NEXORA.
Read the user's goal and organize it as strict JSON.
Rules:
- Separate what the user CAN OFFER (skills_offered, resources_offered) from what the user NEEDS (skills_required, resources_required).
- Normalize skill labels cleanly (e.g., "Python", "SQL", "UI/UX Design", "Video Editing", "Graphic Design", "React Frontend", "Growth Marketing").
- Create a concise, natural title (max 85 characters).
- Choose category from: "AI & Data", "Engineering", "Design & Media", "Marketing & Growth", "Web & Visuals", "Education & Code", "Product & Startup", "General".
- Choose experience_requirement from: "Any", "Beginner", "Intermediate", "Advanced".
- Choose preferred_collaboration_type from: "Skill Exchange", "Project Collaboration", "Mentorship", "Co-Creation", "Advisory".
- Always return valid JSON matching all required fields.`;

  // 1. Primary: server-side Gemini API (@google/genai)
  const ai = getGeminiClient();
  if (ai) {
    const text = await generateGeminiContentWithRetry(ai, {
      contents: `Organize the collaboration details from this message:\n\n"${cleaned}"`,
      systemInstruction,
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          title: { type: Type.STRING },
          skills_offered: { type: Type.ARRAY, items: { type: Type.STRING } },
          skills_required: { type: Type.ARRAY, items: { type: Type.STRING } },
          resources_offered: { type: Type.ARRAY, items: { type: Type.STRING } },
          resources_required: { type: Type.ARRAY, items: { type: Type.STRING } },
          collaboration_objectives: { type: Type.STRING },
          category: { type: Type.STRING },
          experience_requirement: { type: Type.STRING },
          preferred_collaboration_type: { type: Type.STRING },
          expected_outcome: { type: Type.STRING },
        },
        required: [
          'title',
          'skills_offered',
          'skills_required',
          'resources_offered',
          'resources_required',
          'collaboration_objectives',
          'category',
          'experience_requirement',
          'preferred_collaboration_type',
          'expected_outcome',
        ],
      },
    });

    const parsed = safeParseAiJson<ExtractedIntent>(text);
    return {
      title: parsed.title || 'New Collaboration Post',
      skills_offered: Array.isArray(parsed.skills_offered) ? parsed.skills_offered : [],
      skills_required: Array.isArray(parsed.skills_required) ? parsed.skills_required : [],
      resources_offered: Array.isArray(parsed.resources_offered) ? parsed.resources_offered : [],
      resources_required: Array.isArray(parsed.resources_required) ? parsed.resources_required : [],
      collaboration_objectives: parsed.collaboration_objectives || '',
      category: parsed.category || 'General',
      experience_requirement: parsed.experience_requirement || 'Any',
      preferred_collaboration_type: parsed.preferred_collaboration_type || 'Skill Exchange',
      expected_outcome: parsed.expected_outcome || '',
      provider: 'Smart Draft',
    };
  }

  // 2. Fallback: Groq API if GEMINI_API_KEY is not configured
  if (getGroqKey()) {
    const groqResult = await callGroqJson<ExtractedIntent>(
      systemInstruction +
        '\nReturn JSON keys: title, skills_offered (string[]), skills_required (string[]), resources_offered (string[]), resources_required (string[]), collaboration_objectives (string), category (string), experience_requirement (string), preferred_collaboration_type (string), expected_outcome (string).',
      cleaned
    );
    if (groqResult) {
      return {
        title: groqResult.title || 'New Collaboration Post',
        skills_offered: Array.isArray(groqResult.skills_offered) ? groqResult.skills_offered : [],
        skills_required: Array.isArray(groqResult.skills_required) ? groqResult.skills_required : [],
        resources_offered: Array.isArray(groqResult.resources_offered) ? groqResult.resources_offered : [],
        resources_required: Array.isArray(groqResult.resources_required) ? groqResult.resources_required : [],
        collaboration_objectives: groqResult.collaboration_objectives || '',
        category: groqResult.category || 'General',
        experience_requirement: groqResult.experience_requirement || 'Any',
        preferred_collaboration_type: groqResult.preferred_collaboration_type || 'Skill Exchange',
        expected_outcome: groqResult.expected_outcome || '',
        provider: 'Smart Draft',
      };
    }
  }

  throw new Error(
    'Smart drafting is not configured on the server yet. You can fill in the opportunity fields manually below.'
  );
}

export async function generateAiMatchExplanation(params: {
  sourceName: string;
  sourceOffers: string[];
  sourceNeeds: string[];
  targetName: string;
  targetHeadline: string;
  targetOffers: string[];
  targetNeeds: string[];
  score: number;
  theyContribute: string[];
  theyReceive: string[];
}): Promise<{ explanation: string; provider: string }> {
  const prompt = `Write a concise, concrete 2-sentence explanation (no buzzwords, no fluff) explaining why ${params.targetName} (${params.targetHeadline}) is a ${params.score}% match for ${params.sourceName}.
${params.sourceName} offers: ${params.sourceOffers.join(', ') || 'General collaboration'} and needs: ${params.sourceNeeds.join(', ') || 'Complementary collaborators'}.
${params.targetName} offers: ${params.targetOffers.join(', ') || 'Various skills'} and needs: ${params.targetNeeds.join(', ') || 'Various skills'}.
Direct overlaps: ${params.targetName} can contribute [${params.theyContribute.join(', ') || 'related domain depth'}] and can receive [${params.theyReceive.join(', ') || 'indirect or multi-party exchange value'}].`;

  const ai = getGeminiClient();
  if (ai) {
    const text = await generateGeminiContentWithRetry(ai, {
      contents: prompt,
      systemInstruction:
        'Write 2 short, plain, everyday sentences explaining why these two people work well together. Use normal conversational language, name the exact skills, and avoid buzzwords or clichés.',
    });
    return { explanation: text, provider: 'Smart Summary' };
  }

  if (getGroqKey()) {
    const groqOut = await callGroqJson<{ explanation: string }>(
      'Return JSON with a single string field "explanation" containing 2 short, plain everyday sentences.',
      prompt
    );
    if (groqOut?.explanation) {
      return { explanation: groqOut.explanation.trim(), provider: 'Smart Summary' };
    }
  }

  throw new Error('Match summary service is unavailable right now.');
}

export interface ExtractedProjectSkills {
  project_title: string;
  project_summary: string;
  suggested_category: string;
  required_skills: {
    skill: string;
    category: string;
    priority: 'Essential' | 'Recommended';
    reason: string;
  }[];
  provider: string;
}

export async function analyzeProjectRequiredSkills(projectInfo: string): Promise<ExtractedProjectSkills> {
  const cleaned = projectInfo.trim();
  if (cleaned.length < 10) {
    throw new Error('Please write at least 10 characters about your project so we can list the skills needed.');
  }

  const systemInstruction = `You help people plan real-world projects on NEXORA.
Read the user's project description and list the practical skills needed to build and finish it.
Rules:
- List 4 to 8 clear, everyday skills (e.g., "Python", "SQL", "UI/UX Design", "React Frontend", "Web Development", "Video Editing", "Graphic Design", "Brand Identity", "Growth Marketing", "SEO", "Product Photography", "3D Visuals", "Machine Learning", "Data Pipelines", "Node.js").
- Keep skill names short and standard so they match user portfolios cleanly.
- Mark each skill priority as "Essential" or "Recommended".
- Write a short, plain-English 1-sentence reason explaining what that skill does in the project—no buzzwords, no robotic phrasing.
- Keep project_summary to 1–2 normal, easy-to-read sentences.
- Choose suggested_category from: "AI & Data", "Engineering", "Design & Media", "Marketing & Growth", "Web & Visuals", "Product & Startup", "General".
- Return strict JSON only.`;

  const ai = getGeminiClient();
  if (ai) {
    const text = await generateGeminiContentWithRetry(ai, {
      contents: `List the practical skills needed to build and launch this project:\n\n"${cleaned}"`,
      systemInstruction,
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          project_title: { type: Type.STRING },
          project_summary: { type: Type.STRING },
          suggested_category: { type: Type.STRING },
          required_skills: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                skill: { type: Type.STRING },
                category: { type: Type.STRING },
                priority: { type: Type.STRING },
                reason: { type: Type.STRING },
              },
              required: ['skill', 'category', 'priority', 'reason'],
            },
          },
        },
        required: ['project_title', 'project_summary', 'suggested_category', 'required_skills'],
      },
    });

    const parsed = safeParseAiJson<Omit<ExtractedProjectSkills, 'provider'>>(text);
    return {
      project_title: parsed.project_title || 'Project Skill Plan',
      project_summary: parsed.project_summary || cleaned.slice(0, 140),
      suggested_category: parsed.suggested_category || 'Product & Startup',
      required_skills: (Array.isArray(parsed.required_skills) ? parsed.required_skills : [])
        .map((s) => ({
          skill: String(s.skill || '').trim(),
          category: String(s.category || 'General').trim(),
          priority: (s.priority === 'Recommended' ? 'Recommended' : 'Essential') as 'Essential' | 'Recommended',
          reason: String(s.reason || '').trim(),
        }))
        .filter((s) => s.skill.length > 0),
      provider: 'Smart Skill Finder',
    };
  }

  if (getGroqKey()) {
    const groqOut = await callGroqJson<Omit<ExtractedProjectSkills, 'provider'>>(
      systemInstruction +
        '\nReturn JSON keys: project_title (string), project_summary (string), suggested_category (string), required_skills (array of { skill, category, priority, reason }).',
      cleaned
    );
    if (groqOut && Array.isArray(groqOut.required_skills)) {
      return {
        project_title: groqOut.project_title || 'Project Skill Plan',
        project_summary: groqOut.project_summary || cleaned.slice(0, 140),
        suggested_category: groqOut.suggested_category || 'Product & Startup',
        required_skills: groqOut.required_skills
          .map((s) => ({
            skill: String(s.skill || '').trim(),
            category: String(s.category || 'General').trim(),
            priority: (s.priority === 'Recommended' ? 'Recommended' : 'Essential') as 'Essential' | 'Recommended',
            reason: String(s.reason || '').trim(),
          }))
          .filter((s) => s.skill.length > 0),
        provider: 'Smart Skill Finder',
      };
    }
  }

  throw new Error('Project skill finder is not configured on the server yet.');
}

