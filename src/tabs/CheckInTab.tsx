/**
 * CheckInTab — Daily Progress Log & Support Sharing
 *
 * Reads:  `checkins` array (live onSnapshot of `users/{uid}/checkins`) and `profile`
 *         (for sponsor/caseworker email addresses) passed in from App.tsx
 * Writes: adds new daily check-in documents to `users/{uid}/checkins`
 */
import React, { useState } from 'react';
import { motion } from 'motion/react';
import { addDoc, collection } from 'firebase/firestore';
import { format, parseISO } from 'date-fns';
import { ClipboardCheck } from 'lucide-react';
import { db } from '../firebase';
import { CheckIn, UserProfile } from '../types';
import { Badge, Button, Card, cn } from '../components/ui';

interface CheckInTabProps {
  checkins: CheckIn[];
  userId: string;
  profile: UserProfile | null;
}

export function CheckInTab({ checkins, userId, profile }: CheckInTabProps) {
  // Local form state for today's check-in
  const [mood, setMood] = useState('Good');
  const [challenges, setChallenges] = useState('');
  const [successes, setSuccesses] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Saves a new daily check-in to Firestore under users/{userId}/checkins
  const submitCheckin = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      await addDoc(collection(db, 'users', userId, 'checkins'), {
        userId,
        timestamp: new Date().toISOString(),
        mood,
        challenges,
        successes,
      });
      setMood('Good');
      setChallenges('');
      setSuccesses('');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Opens the user's email app pre-filled with a check-in summary for their sponsor or caseworker
  const shareCheckin = (log: CheckIn, target: 'sponsor' | 'caseworker') => {
    const email = target === 'sponsor' ? profile?.sponsorEmail : profile?.caseworkerEmail;
    if (!email) {
      alert(`Please set your ${target} email in Settings first.`);
      return;
    }

    const subject = `Reentry Progress Update - ${format(parseISO(log.timestamp), 'MMM d')}`;
    const body = `Hello,\n\nHere is my check-in for ${format(
      parseISO(log.timestamp),
      'MMMM d, yyyy'
    )}:\n\nMood: ${log.mood}\nSuccesses: ${log.successes || 'None reported'}\nChallenges: ${
      log.challenges || 'None reported'
    }\n\nSent via Second Start App.`;

    window.location.href = `mailto:${email}?subject=${encodeURIComponent(
      subject
    )}&body=${encodeURIComponent(body)}`;
  };

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-6">
      {/* Daily check-in form */}
      <Card className="p-6">
        <h3 className="text-xl font-bold text-gray-900 dark:text-gray-100 mb-6">
          Daily Progress Log
        </h3>
        <form onSubmit={submitCheckin} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              How are you feeling today?
            </label>
            <div className="flex flex-wrap gap-2">
              {['Great', 'Good', 'Okay', 'Struggling'].map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setMood(m)}
                  className={cn(
                    'flex-1 min-w-[80px] py-2 rounded-lg border transition-all text-sm font-medium',
                    mood === m
                      ? 'bg-indigo-600 text-white border-indigo-600 shadow-md'
                      : 'bg-white dark:bg-gray-800 text-gray-600 dark:text-gray-300 border-gray-200 dark:border-gray-700 hover:border-indigo-300 dark:hover:border-indigo-500'
                  )}
                >
                  {m}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              What went well today?
            </label>
            <textarea
              value={successes}
              onChange={(e) => setSuccesses(e.target.value)}
              className="w-full px-4 py-2 rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 placeholder:text-gray-400 focus:ring-2 focus:ring-indigo-500 outline-none"
              rows={2}
              placeholder="e.g. Made it to my appointment on time"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              Any challenges or needs?
            </label>
            <textarea
              value={challenges}
              onChange={(e) => setChallenges(e.target.value)}
              className="w-full px-4 py-2 rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 placeholder:text-gray-400 focus:ring-2 focus:ring-indigo-500 outline-none"
              rows={2}
              placeholder="e.g. Need help with transport for tomorrow"
            />
          </div>

          <Button type="submit" disabled={isSubmitting} className="w-full py-3 text-lg font-bold">
            {isSubmitting ? 'Saving...' : 'Submit Check-In'}
          </Button>
        </form>
      </Card>

      {/* Past check-in logs */}
      <div className="space-y-4">
        <h4 className="font-bold text-gray-900 dark:text-gray-100 flex items-center gap-2">
          <ClipboardCheck className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
          Previous Logs
        </h4>

        {checkins.map((log) => (
          <Card key={log.id} className="p-5">
            <div className="flex justify-between items-center mb-3">
              <span className="text-sm font-bold text-indigo-600 dark:text-indigo-400">
                {format(parseISO(log.timestamp), 'MMMM d, yyyy')}
              </span>
              <Badge
                variant={
                  log.mood === 'Great'
                    ? 'success'
                    : log.mood === 'Struggling'
                    ? 'warning'
                    : 'default'
                }
              >
                {log.mood}
              </Badge>
            </div>

            <div className="space-y-2 mb-4">
              {log.successes && (
                <div className="p-2 bg-green-50 dark:bg-green-950/40 rounded border border-green-100 dark:border-green-900 text-sm text-green-800 dark:text-green-300">
                  <span className="font-bold">Success:</span> {log.successes}
                </div>
              )}
              {log.challenges && (
                <div className="p-2 bg-red-50 dark:bg-red-950/40 rounded border border-red-100 dark:border-red-900 text-sm text-red-800 dark:text-red-300">
                  <span className="font-bold">Challenge:</span> {log.challenges}
                </div>
              )}
            </div>

            <div className="flex gap-2 pt-2 border-t border-gray-100 dark:border-gray-800">
              <Button
                variant="ghost"
                size="sm"
                className="text-xs flex-1 gap-1"
                onClick={() => shareCheckin(log, 'sponsor')}
              >
                Send to Sponsor
              </Button>
              <Button
                variant="ghost"
                size="sm"
                className="text-xs flex-1 gap-1"
                onClick={() => shareCheckin(log, 'caseworker')}
              >
                Send to Caseworker
              </Button>
            </div>
          </Card>
        ))}

        {checkins.length === 0 && (
          <div className="text-center py-12 bg-white dark:bg-gray-900 rounded-xl border border-dashed border-gray-300 dark:border-gray-700">
            <p className="text-gray-500 dark:text-gray-400">
              No logs yet. Start your first check-in above.
            </p>
          </div>
        )}
      </div>
    </motion.div>
  );
}