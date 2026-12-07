/**
 * CareerTab — AI Career Assistant (Resume Descriptions & Cover Letters)
 *
 * Reads/Writes: No direct Firestore reads or writes. Uses the Google Gemini API
 *               to generate reentry-friendly resume bullet points and cover letters.
 */
import React, { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { GoogleGenAI } from '@google/genai';
import ReactMarkdown from 'react-markdown';
import { Check, Copy, FileText, Loader2, Sparkles } from 'lucide-react';
import { Button, Card, cn } from '../components/ui';
import { getGeminiApiKey } from '../lib/gemini';

export function CareerTab() {
  // User input and generation options
  const [prompt, setPrompt] = useState('');
  const [industry, setIndustry] = useState('Construction');
  const [type, setType] = useState<'resume' | 'cover-letter'>('resume');

  // AI output and UI feedback state
  const [result, setResult] = useState('');
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);

  // Calls Gemini to draft a resume job description or cover letter
  const generateAid = async () => {
    if (!prompt.trim()) return;
    setLoading(true);
    setResult('');

    try {
      const ai = new GoogleGenAI({ apiKey: getGeminiApiKey() });
      const model = 'gemini-3-flash-preview';

      const systemInstruction = `You are a career coach specializing in helping people with reentry after incarceration. 
      Your goal is to help them write professional, honest, and compelling content for their ${type}. 
      Focus on transferable skills, reliability, and a positive future outlook. 
      Tailor the language to the ${industry} industry. 
      Keep the tone professional yet encouraging. 
      Do not mention incarceration unless specifically asked to help explain a gap in a positive way.`;

      const userPrompt =
        type === 'resume'
          ? `Help me write a professional job description for my resume. I worked as a ${prompt} in the ${industry} industry. Focus on my responsibilities and achievements.`
          : `Help me write a short, professional cover letter for a ${prompt} position in the ${industry} industry. Here are some details about my background: ${prompt}`;

      const response = await ai.models.generateContent({
        model,
        contents: userPrompt,
        config: { systemInstruction },
      });

      setResult(response.text || 'No response from AI.');
    } catch (err) {
      console.error('AI Generation failed', err);
      setResult("Sorry, I couldn't generate that right now. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  // Copies the generated text to the user's clipboard
  const copyToClipboard = () => {
    navigator.clipboard.writeText(result);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-6">
      {/* Input card */}
      <Card className="p-6">
        <div className="flex items-center gap-3 mb-6">
          <div className="p-2 bg-indigo-100 dark:bg-indigo-950/60 rounded-lg">
            <Sparkles className="w-6 h-6 text-indigo-600 dark:text-indigo-400" />
          </div>
          <div>
            <h3 className="text-xl font-bold text-gray-900 dark:text-gray-100">
              AI Career Assistant
            </h3>
            <p className="text-sm text-gray-500 dark:text-gray-400">
              Get help with your resume and cover letters.
            </p>
          </div>
        </div>

        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Industry
              </label>
              <select
                value={industry}
                onChange={(e) => setIndustry(e.target.value)}
                className="w-full px-4 py-2 rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100"
              >
                <option value="Construction">Construction</option>
                <option value="Hospitality">Hospitality / Food Service</option>
                <option value="Logistics">Logistics / Warehouse</option>
                <option value="Manufacturing">Manufacturing</option>
                <option value="Retail">Retail</option>
                <option value="Other">Other</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                What do you need?
              </label>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setType('resume')}
                  className={cn(
                    'flex-1 py-2 rounded-lg border text-sm font-medium transition-all',
                    type === 'resume'
                      ? 'bg-indigo-600 text-white border-indigo-600 shadow-sm'
                      : 'bg-white dark:bg-gray-800 text-gray-600 dark:text-gray-300 border-gray-200 dark:border-gray-700 hover:border-indigo-300 dark:hover:border-indigo-500'
                  )}
                >
                  Resume Help
                </button>
                <button
                  type="button"
                  onClick={() => setType('cover-letter')}
                  className={cn(
                    'flex-1 py-2 rounded-lg border text-sm font-medium transition-all',
                    type === 'cover-letter'
                      ? 'bg-indigo-600 text-white border-indigo-600 shadow-sm'
                      : 'bg-white dark:bg-gray-800 text-gray-600 dark:text-gray-300 border-gray-200 dark:border-gray-700 hover:border-indigo-300 dark:hover:border-indigo-500'
                  )}
                >
                  Cover Letter
                </button>
              </div>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              {type === 'resume' ? 'Job Title or Skills' : 'Tell me about your experience'}
            </label>
            <textarea
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              className="w-full px-4 py-2 rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 placeholder:text-gray-400 focus:ring-2 focus:ring-indigo-500 outline-none"
              rows={3}
              placeholder={
                type === 'resume'
                  ? 'e.g. Forklift Operator, Customer Service'
                  : 'e.g. I have 2 years of experience in landscaping and I am very reliable...'
              }
            />
          </div>

          <Button
            onClick={generateAid}
            disabled={loading || !prompt.trim()}
            className="w-full py-3 gap-2"
          >
            {loading ? (
              <Loader2 className="w-5 h-5 animate-spin" />
            ) : (
              <Sparkles className="w-5 h-5" />
            )}
            {loading ? 'Generating...' : `Generate ${type === 'resume' ? 'Description' : 'Letter'}`}
          </Button>
        </div>
      </Card>

      {/* AI result card */}
      <AnimatePresence>
        {result && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 20 }}
          >
            <Card className="p-6 bg-white dark:bg-gray-900 border-indigo-100 dark:border-indigo-900 shadow-md relative group">
              <div className="flex justify-between items-center mb-4">
                <h4 className="font-bold text-gray-900 dark:text-gray-100 flex items-center gap-2">
                  <FileText className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
                  AI Suggestion
                </h4>
                <button
                  onClick={copyToClipboard}
                  className="p-2 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-lg transition-colors text-gray-500 dark:text-gray-400 flex items-center gap-1 text-xs"
                >
                  {copied ? (
                    <Check className="w-4 h-4 text-green-600 dark:text-green-400" />
                  ) : (
                    <Copy className="w-4 h-4" />
                  )}
                  {copied ? 'Copied!' : 'Copy'}
                </button>
              </div>

              <div className="prose prose-indigo dark:prose-invert max-w-none text-gray-700 dark:text-gray-200 text-sm leading-relaxed">
                <ReactMarkdown>{result}</ReactMarkdown>
              </div>

              <div className="mt-6 pt-4 border-t border-gray-100 dark:border-gray-800 flex items-center gap-2 text-[10px] text-gray-400 uppercase tracking-widest font-bold">
                <Sparkles className="w-3 h-3" />
                Powered by Gemini AI
              </div>
            </Card>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}