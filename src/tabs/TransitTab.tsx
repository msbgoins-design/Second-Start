/**
 * TransitTab — Safe Transit & Curfew-Safe Routing
 *
 * Reads:  `profile` (for saved homeLocation), `appointments` (for upcoming locations),
 *         and `curfewStatus` passed in from App.tsx
 * Writes: None directly — opens Google Maps directions in a new tab with the chosen travel mode
 */
import React, { useState } from 'react';
import { motion } from 'motion/react';
import { format, parseISO } from 'date-fns';
import {
  AlertCircle,
  Bike,
  Bus,
  Calendar,
  Car,
  Clock,
  ExternalLink,
  Footprints,
  Home,
  MapPin,
  Navigation,
  ShieldCheck,
} from 'lucide-react';
import { Appointment, UserProfile } from '../types';
import { CurfewStatus } from './DashboardTab';
import { Badge, Button, Card, cn } from '../components/ui';

type TravelMode = 'transit' | 'walking' | 'driving' | 'bicycling';

interface TransitTabProps {
  profile: UserProfile | null;
  appointments: Appointment[];
  curfewStatus: CurfewStatus | null;
  setActiveTab: (tab: any) => void;
}

export function TransitTab({
  profile,
  appointments,
  curfewStatus,
  setActiveTab,
}: TransitTabProps) {
  // Selected travel mode for Google Maps directions
  const [travelMode, setTravelMode] = useState<TravelMode>('transit');

  // Custom destination input
  const [destination, setDestination] = useState('');

  // Opens Google Maps directions to a given destination using the selected travel mode
  const openDirections = (dest: string) => {
    if (!dest.trim()) return;
    const url = `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(
      dest
    )}&travelmode=${travelMode}`;
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  // Opens Google Maps directions to the user's saved home coordinates
  const openRouteHome = () => {
    if (!profile?.homeLocation) return;
    const { lat, lng } = profile.homeLocation;
    const url = `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}&travelmode=${travelMode}`;
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  // Upcoming appointments that have a physical location/address saved
  const locatedAppointments = appointments.filter((app) => app.location && app.location.trim());

  const modes: { id: TravelMode; label: string; icon: React.ReactNode }[] = [
    { id: 'transit', label: 'Bus / Transit', icon: <Bus className="w-4 h-4" /> },
    { id: 'walking', label: 'Walking', icon: <Footprints className="w-4 h-4" /> },
    { id: 'driving', label: 'Driving', icon: <Car className="w-4 h-4" /> },
    { id: 'bicycling', label: 'Biking', icon: <Bike className="w-4 h-4" /> },
  ];

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-6">
      {/* Travel Mode Selector */}
      <Card className="p-5">
        <h3 className="text-sm font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400 mb-3">
          Preferred Travel Mode
        </h3>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {modes.map((mode) => (
            <button
              key={mode.id}
              type="button"
              onClick={() => setTravelMode(mode.id)}
              className={cn(
                'flex items-center justify-center gap-2 py-2.5 px-3 rounded-lg border text-sm font-medium transition-all',
                travelMode === mode.id
                  ? 'bg-indigo-600 text-white border-indigo-600 shadow-sm'
                  : 'bg-white dark:bg-gray-800 text-gray-600 dark:text-gray-300 border-gray-200 dark:border-gray-700 hover:border-indigo-300 dark:hover:border-indigo-500'
              )}
            >
              {mode.icon}
              <span>{mode.label}</span>
            </button>
          ))}
        </div>
      </Card>

      {/* Curfew-Safe Route Home Card */}
      <Card
        className={cn(
          'p-6 border transition-all',
          curfewStatus?.isUrgent
            ? 'bg-red-600 border-red-500 text-white'
            : 'bg-white dark:bg-gray-900 border-gray-200 dark:border-gray-800'
        )}
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <Home
                className={cn(
                  'w-5 h-5',
                  curfewStatus?.isUrgent ? 'text-white' : 'text-indigo-600 dark:text-indigo-400'
                )}
              />
              <h3
                className={cn(
                  'text-xl font-bold',
                  curfewStatus?.isUrgent ? 'text-white' : 'text-gray-900 dark:text-gray-100'
                )}
              >
                Safe Route Home
              </h3>
            </div>

            {curfewStatus ? (
              <p
                className={cn(
                  'text-sm flex items-center gap-1.5',
                  curfewStatus.isUrgent ? 'text-white/90' : 'text-gray-500 dark:text-gray-400'
                )}
              >
                {curfewStatus.isUrgent ? (
                  <AlertCircle className="w-4 h-4 flex-shrink-0" />
                ) : (
                  <Clock className="w-4 h-4 flex-shrink-0" />
                )}
                Curfew at {curfewStatus.time} ({curfewStatus.minutesLeft} min remaining)
              </p>
            ) : (
              <p className="text-sm text-gray-500 dark:text-gray-400">
                No curfew time set yet. You can add one in Settings.
              </p>
            )}
          </div>

          {profile?.homeLocation ? (
            <Button
              variant={curfewStatus?.isUrgent ? 'secondary' : 'primary'}
              onClick={openRouteHome}
              className="gap-2 py-3 px-5 font-bold"
            >
              <Navigation className="w-4 h-4" />
              Route Home Now
            </Button>
          ) : (
            <Button variant="secondary" onClick={() => setActiveTab('settings')} className="gap-2">
              <MapPin className="w-4 h-4" />
              Set Home in Settings
            </Button>
          )}
        </div>
      </Card>

      {/* Custom Destination Planner */}
      <Card className="p-6">
        <h3 className="text-lg font-bold text-gray-900 dark:text-gray-100 mb-3 flex items-center gap-2">
          <MapPin className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
          Plan a Safe Trip
        </h3>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            openDirections(destination);
          }}
          className="flex flex-col sm:flex-row gap-3"
        >
          <input
            type="text"
            value={destination}
            onChange={(e) => setDestination(e.target.value)}
            placeholder="Enter address or place (e.g. Parole Office, Job Interview)"
            className="flex-1 px-4 py-2 rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 placeholder:text-gray-400 focus:ring-2 focus:ring-indigo-500 outline-none"
          />
          <Button type="submit" disabled={!destination.trim()} className="gap-2">
            <ExternalLink className="w-4 h-4" />
            Get Directions
          </Button>
        </form>
      </Card>

      {/* Directions to Upcoming Appointments */}
      <Card className="p-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-bold text-gray-900 dark:text-gray-100 flex items-center gap-2">
            <Calendar className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
            Upcoming Appointment Routes
          </h3>
          <Button variant="ghost" size="sm" onClick={() => setActiveTab('calendar')}>
            View Schedule
          </Button>
        </div>

        <div className="space-y-3">
          {locatedAppointments.slice(0, 4).map((app) => (
            <div
              key={app.id}
              className="p-4 rounded-xl border border-gray-100 dark:border-gray-800 bg-gray-50/70 dark:bg-gray-800/50 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            >
              <div>
                <div className="flex items-center gap-2">
                  <p className="font-bold text-gray-900 dark:text-gray-100">{app.title}</p>
                  <Badge variant={app.type === 'PO' ? 'warning' : 'info'}>{app.type}</Badge>
                </div>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                  {format(parseISO(app.startTime), 'MMM d, h:mm a')} • {app.location}
                </p>
              </div>
              <Button
                size="sm"
                variant="secondary"
                onClick={() => openDirections(app.location!)}
                className="gap-1.5 flex-shrink-0"
              >
                <Navigation className="w-3.5 h-3.5" />
                Directions
              </Button>
            </div>
          ))}

          {locatedAppointments.length === 0 && (
            <p className="text-sm text-gray-500 dark:text-gray-400 text-center py-6">
              Add a location to an appointment to get one-tap transit directions here.
            </p>
          )}
        </div>
      </Card>

      {/* Safe Transit Tips */}
      <Card className="p-5 bg-indigo-50/60 dark:bg-indigo-950/30 border-indigo-100 dark:border-indigo-900/60">
        <h4 className="font-bold text-indigo-900 dark:text-indigo-200 flex items-center gap-2 mb-2">
          <ShieldCheck className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
          Curfew-Safe Transit Tips
        </h4>
        <ul className="text-sm text-indigo-800 dark:text-indigo-300 space-y-1.5 list-disc list-inside">
          <li>Leave at least a 15–20 minute buffer for bus delays before curfew.</li>
          <li>Screenshot your route and return bus times in case your battery or signal drops.</li>
          <li>Ask your caseworker about reduced-fare transit passes or reentry bus vouchers.</li>
        </ul>
      </Card>
    </motion.div>
  );
}