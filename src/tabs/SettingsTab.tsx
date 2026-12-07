/**
 * SettingsTab — Profile, Curfew Time, Support Contacts, Home Location & Sign Out
 *
 * Reads:  `profile` object passed in from App.tsx (live onSnapshot of `users/{uid}`)
 * Writes: updates `curfewTime`, `sponsorEmail`, `caseworkerEmail`, and `homeLocation`
 *         on the user's root document (`users/{uid}`)
 */
import React, { useState } from 'react';
import { motion } from 'motion/react';
import { doc, updateDoc } from 'firebase/firestore';
import { signOut } from 'firebase/auth';
import { Clock, MapPin } from 'lucide-react';
import { auth, db } from '../firebase';
import { UserProfile } from '../types';
import { Button, Card } from '../components/ui';

interface SettingsTabProps {
  profile: UserProfile | null;
  userId: string;
}

export function SettingsTab({ profile, userId }: SettingsTabProps) {
  // Local form state initialized from the user's Firestore profile
  const [curfew, setCurfew] = useState(profile?.curfewTime || '');
  const [sponsor, setSponsor] = useState(profile?.sponsorEmail || '');
  const [caseworker, setCaseworker] = useState(profile?.caseworkerEmail || '');
  const [saving, setSaving] = useState(false);

  // Saves curfew time and support contact emails to users/{userId}
  const saveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    await updateDoc(doc(db, 'users', userId), {
      curfewTime: curfew,
      sponsorEmail: sponsor,
      caseworkerEmail: caseworker,
    });
    setSaving(false);
  };

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-6">
      {/* Account & reentry settings form */}
      <Card className="p-6">
        <h3 className="text-xl font-bold text-gray-900 dark:text-gray-100 mb-6">
          Account Settings
        </h3>
        <form onSubmit={saveSettings} className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Curfew Time
              </label>
              <div className="relative">
                <Clock className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                <input
                  type="time"
                  value={curfew}
                  onChange={(e) => setCurfew(e.target.value)}
                  className="w-full pl-10 pr-4 py-2 rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100"
                />
              </div>
              <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                We'll alert you 60 minutes before this time.
              </p>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Display Name
              </label>
              <input
                disabled
                type="text"
                value={profile?.displayName || ''}
                className="w-full px-4 py-2 rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800/60 text-gray-500 dark:text-gray-400"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Sponsor Email
              </label>
              <input
                type="email"
                value={sponsor}
                onChange={(e) => setSponsor(e.target.value)}
                className="w-full px-4 py-2 rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 placeholder:text-gray-400"
                placeholder="sponsor@example.com"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Caseworker Email
              </label>
              <input
                type="email"
                value={caseworker}
                onChange={(e) => setCaseworker(e.target.value)}
                className="w-full px-4 py-2 rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 placeholder:text-gray-400"
                placeholder="caseworker@example.com"
              />
            </div>

            {/* Home location saved via browser geolocation for curfew-safe routing */}
            <div className="sm:col-span-2">
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Home Location
              </label>
              <div className="flex items-center gap-3">
                <div className="flex-1 p-3 bg-gray-50 dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 text-sm text-gray-600 dark:text-gray-300">
                  {profile?.homeLocation
                    ? `Saved: ${profile.homeLocation.lat.toFixed(4)}, ${profile.homeLocation.lng.toFixed(4)}`
                    : 'No home location set'}
                </div>
                <Button
                  type="button"
                  variant="secondary"
                  onClick={() => {
                    navigator.geolocation.getCurrentPosition((pos) => {
                      updateDoc(doc(db, 'users', userId), {
                        homeLocation: {
                          lat: pos.coords.latitude,
                          lng: pos.coords.longitude,
                        },
                      });
                    });
                  }}
                >
                  <MapPin className="w-4 h-4 mr-2" />
                  Set Current as Home
                </Button>
              </div>
              <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                Used for curfew-safe routing directions.
              </p>
            </div>
          </div>

          <div className="flex justify-end">
            <Button type="submit" disabled={saving}>
              {saving ? 'Saving...' : 'Save Changes'}
            </Button>
          </div>
        </form>
      </Card>

      {/* Sign out section */}
      <Card className="p-6 border-red-100 dark:border-red-900/60 bg-red-50 dark:bg-red-950/30">
        <h4 className="text-red-900 dark:text-red-200 font-bold mb-2">Danger Zone</h4>
        <p className="text-red-700 dark:text-red-300 text-sm mb-4">
          Once you sign out, you'll need to log back in to access your data.
        </p>
        <Button variant="danger" onClick={() => signOut(auth)}>
          Sign Out of Second Start
        </Button>
      </Card>
    </motion.div>
  );
}