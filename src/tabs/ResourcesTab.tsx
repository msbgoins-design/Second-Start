/**
 * ResourcesTab — Reentry Guides, Local Resource Finder, and AI Reentry Assistant
 *
 * Reads/Writes: No direct Firestore reads or writes. Uses the Google Gemini API
 *               (with Google Maps grounding for local resources) and optional browser geolocation.
 */
import React, { useState } from 'react';
import { motion } from 'motion/react';
import { GoogleGenAI } from '@google/genai';
import ReactMarkdown from 'react-markdown';
import {
  BookOpen,
  Briefcase,
  ChevronRight,
  DollarSign,
  ExternalLink,
  Heart,
  Loader2,
  Map as MapIcon,
  MapPin,
  MessageSquare,
  Scale,
  Search,
  Send,
  Sparkles,
} from 'lucide-react';
import { Button, Card, cn } from '../components/ui';
import { getGeminiApiKey } from '../lib/gemini';

export function ResourcesTab() {
  // Controls which sub-tab is active inside Resources
  const [subTab, setSubTab] = useState<'finder' | 'chat' | 'guides'>('guides');

  // Local Resource Finder state
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResult, setSearchResult] = useState('');
  const [groundingChunks, setGroundingChunks] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);

  // Reentry AI Assistant chat state
  const [chatMessages, setChatMessages] = useState<{ role: 'user' | 'model'; text: string }[]>([]);
  const [chatInput, setChatInput] = useState('');
  const [chatLoading, setChatLoading] = useState(false);

  // Calls Gemini with Google Maps grounding to find nearby reentry resources
  const findResources = async () => {
    if (!searchQuery.trim()) return;
    setLoading(true);
    setSearchResult('');
    setGroundingChunks([]);

    try {
      const ai = new GoogleGenAI({ apiKey: getGeminiApiKey() });

      // Ask for browser location if available; fall back to general search if denied
      let location = null;
      try {
        const pos = await new Promise<GeolocationPosition>((resolve, reject) => {
          navigator.geolocation.getCurrentPosition(resolve, reject);
        });
        location = { latitude: pos.coords.latitude, longitude: pos.coords.longitude };
      } catch (e) {
        console.warn('Location access denied, using general search');
      }

      const response = await ai.models.generateContent({
        model: 'gemini-3-flash-preview',
        contents: `Find local resources for: ${searchQuery}. Provide names, descriptions, and addresses if available.`,
        config: {
          tools: [{ googleMaps: {} }],
          toolConfig: {
            retrievalConfig: {
              latLng: location,
            },
          },
        },
      });

      setSearchResult(response.text || 'No resources found.');
      setGroundingChunks(response.candidates?.[0]?.groundingMetadata?.groundingChunks || []);
    } catch (err) {
      console.error('Resource search failed', err);
      setSearchResult('Failed to search for resources. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  // Sends a message to the Reentry AI Assistant chat
  const sendChatMessage = async () => {
    if (!chatInput.trim() || chatLoading) return;
    const userMsg = chatInput;
    setChatInput('');
    setChatMessages((prev) => [...prev, { role: 'user', text: userMsg }]);
    setChatLoading(true);

    try {
      const ai = new GoogleGenAI({ apiKey: getGeminiApiKey() });
      const chat = ai.chats.create({
        model: 'gemini-3-flash-preview',
        config: {
          systemInstruction:
            "You are a supportive reentry assistant for the 'Second Start' app. Your goal is to provide practical, encouraging advice for people returning from incarceration. Help them with questions about jobs, housing, legal aid, and mental health. Keep responses concise and actionable.",
        },
      });

      const response = await chat.sendMessage({ message: userMsg });
      setChatMessages((prev) => [
        ...prev,
        { role: 'model', text: response.text || 'I am not sure how to answer that.' },
      ]);
    } catch (err) {
      console.error('Chat failed', err);
      setChatMessages((prev) => [
        ...prev,
        { role: 'model', text: "Sorry, I'm having trouble connecting right now." },
      ]);
    } finally {
      setChatLoading(false);
    }
  };

  // Static reentry guide cards
  const guides = [
    {
      title: 'Financial Literacy 101',
      desc: 'Learn how to open a bank account, build credit, and manage your first paychecks.',
      icon: <DollarSign className="w-5 h-5 text-green-600 dark:text-green-400" />,
      category: 'Finance',
    },
    {
      title: 'Legal Aid Resources',
      desc: 'Finding pro-bono lawyers and understanding your rights regarding background checks.',
      icon: <Scale className="w-5 h-5 text-blue-600 dark:text-blue-400" />,
      category: 'Legal',
    },
    {
      title: 'Mental Health Support',
      desc: 'Coping with the transition, finding support groups, and accessing therapy.',
      icon: <Heart className="w-5 h-5 text-red-600 dark:text-red-400" />,
      category: 'Health',
    },
    {
      title: 'Digital Skills for Work',
      desc: 'Mastering email, online applications, and basic office software.',
      icon: <Briefcase className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />,
      category: 'Skills',
    },
  ];

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-6">
      {/* Sub-tab switcher */}
      <div className="flex bg-white dark:bg-gray-900 p-1 rounded-xl border border-gray-200 dark:border-gray-800 shadow-sm">
        <button
          onClick={() => setSubTab('guides')}
          className={cn(
            'flex-1 py-2 rounded-lg text-sm font-medium transition-all flex items-center justify-center gap-2',
            subTab === 'guides'
              ? 'bg-indigo-600 text-white shadow-sm'
              : 'text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800'
          )}
        >
          <BookOpen className="w-4 h-4" /> Guides
        </button>
        <button
          onClick={() => setSubTab('finder')}
          className={cn(
            'flex-1 py-2 rounded-lg text-sm font-medium transition-all flex items-center justify-center gap-2',
            subTab === 'finder'
              ? 'bg-indigo-600 text-white shadow-sm'
              : 'text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800'
          )}
        >
          <MapIcon className="w-4 h-4" /> Resource Finder
        </button>
        <button
          onClick={() => setSubTab('chat')}
          className={cn(
            'flex-1 py-2 rounded-lg text-sm font-medium transition-all flex items-center justify-center gap-2',
            subTab === 'chat'
              ? 'bg-indigo-600 text-white shadow-sm'
              : 'text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800'
          )}
        >
          <MessageSquare className="w-4 h-4" /> AI Assistant
        </button>
      </div>

      {/* Sub-tab 1: Reentry Guides */}
      {subTab === 'guides' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {guides.map((guide, idx) => (
            <Card
              key={idx}
              className="p-5 hover:border-indigo-300 dark:hover:border-indigo-700 transition-colors cursor-pointer group"
            >
              <div className="flex items-start gap-4">
                <div className="p-3 bg-gray-50 dark:bg-gray-800 rounded-xl group-hover:bg-indigo-50 dark:group-hover:bg-indigo-950/60 transition-colors">
                  {guide.icon}
                </div>
                <div className="flex-1">
                  <div className="flex justify-between items-center mb-1">
                    <span className="text-[10px] font-bold uppercase tracking-widest text-gray-400">
                      {guide.category}
                    </span>
                    <ChevronRight className="w-4 h-4 text-gray-300 dark:text-gray-600 group-hover:text-indigo-400 transition-colors" />
                  </div>
                  <h4 className="font-bold text-gray-900 dark:text-gray-100 mb-1">{guide.title}</h4>
                  <p className="text-sm text-gray-500 dark:text-gray-400 leading-relaxed">
                    {guide.desc}
                  </p>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* Sub-tab 2: Local Resource Finder */}
      {subTab === 'finder' && (
        <div className="space-y-6">
          <Card className="p-6">
            <h3 className="text-lg font-bold text-gray-900 dark:text-gray-100 mb-4">
              Find Local Help
            </h3>
            <div className="flex gap-2">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && findResources()}
                  placeholder="e.g. Legal aid, food banks, clinics..."
                  className="w-full pl-10 pr-4 py-2 rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 placeholder:text-gray-400 focus:ring-2 focus:ring-indigo-500 outline-none"
                />
              </div>
              <Button onClick={findResources} disabled={loading}>
                {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Search'}
              </Button>
            </div>
          </Card>

          {searchResult && (
            <Card className="p-6">
              <div className="prose prose-indigo dark:prose-invert max-w-none text-sm text-gray-700 dark:text-gray-200">
                <ReactMarkdown>{searchResult}</ReactMarkdown>
              </div>

              {groundingChunks.length > 0 && (
                <div className="mt-6 pt-6 border-t border-gray-100 dark:border-gray-800">
                  <h5 className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-3">
                    Verified Locations
                  </h5>
                  <div className="space-y-2">
                    {groundingChunks.map(
                      (chunk, idx) =>
                        chunk.maps && (
                          <a
                            key={idx}
                            href={chunk.maps.uri}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-800 rounded-lg hover:bg-indigo-50 dark:hover:bg-indigo-950/60 transition-colors text-sm font-medium text-indigo-600 dark:text-indigo-400"
                          >
                            <span className="flex items-center gap-2">
                              <MapPin className="w-4 h-4" />
                              {chunk.maps.title}
                            </span>
                            <ExternalLink className="w-4 h-4" />
                          </a>
                        )
                    )}
                  </div>
                </div>
              )}
            </Card>
          )}
        </div>
      )}

      {/* Sub-tab 3: Reentry AI Assistant */}
      {subTab === 'chat' && (
        <Card className="flex flex-col h-[600px]">
          <div className="p-4 border-b border-gray-100 dark:border-gray-800 bg-gray-50/50 dark:bg-gray-900/50">
            <h3 className="font-bold text-gray-900 dark:text-gray-100 flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
              Reentry Assistant
            </h3>
            <p className="text-xs text-gray-500 dark:text-gray-400">
              Ask me anything about your transition.
            </p>
          </div>

          <div className="flex-1 overflow-y-auto p-4 space-y-4">
            {chatMessages.length === 0 && (
              <div className="text-center py-12">
                <div className="w-12 h-12 bg-indigo-50 dark:bg-indigo-950/60 rounded-full flex items-center justify-center mx-auto mb-4">
                  <MessageSquare className="w-6 h-6 text-indigo-600 dark:text-indigo-400" />
                </div>
                <p className="text-sm text-gray-500 dark:text-gray-400 max-w-[200px] mx-auto">
                  Hello! I'm here to help you navigate your reentry journey. How can I assist you
                  today?
                </p>
              </div>
            )}

            {chatMessages.map((msg, idx) => (
              <div
                key={idx}
                className={cn('flex', msg.role === 'user' ? 'justify-end' : 'justify-start')}
              >
                <div
                  className={cn(
                    'max-w-[80%] p-3 rounded-2xl text-sm',
                    msg.role === 'user'
                      ? 'bg-indigo-600 text-white rounded-tr-none'
                      : 'bg-gray-100 dark:bg-gray-800 text-gray-800 dark:text-gray-100 rounded-tl-none'
                  )}
                >
                  <ReactMarkdown>{msg.text}</ReactMarkdown>
                </div>
              </div>
            ))}

            {chatLoading && (
              <div className="flex justify-start">
                <div className="bg-gray-100 dark:bg-gray-800 p-3 rounded-2xl rounded-tl-none">
                  <Loader2 className="w-4 h-4 text-indigo-600 dark:text-indigo-400 animate-spin" />
                </div>
              </div>
            )}
          </div>

          <div className="p-4 border-t border-gray-100 dark:border-gray-800">
            <div className="flex gap-2">
              <input
                type="text"
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && sendChatMessage()}
                placeholder="Type your message..."
                className="flex-1 px-4 py-2 rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 placeholder:text-gray-400 focus:ring-2 focus:ring-indigo-500 outline-none"
              />
              <Button onClick={sendChatMessage} disabled={chatLoading || !chatInput.trim()}>
                <Send className="w-4 h-4" />
              </Button>
            </div>
          </div>
        </Card>
      )}
    </motion.div>
  );
}