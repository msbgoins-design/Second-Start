/**
 * DashboardTab — Daily Home Dashboard, Personalized Greeting & Curfew Countdown
 *
 * Reads:  `profile`, `appointments`, `jobLeads`, `checkins`, and `curfewStatus`
 *         passed in as props from App.tsx (live Firestore onSnapshot data)
 * Writes: None directly — navigation buttons jump to the relevant tab via `setActiveTab`
 */
import React from 'react';
import { motion } from 'motion/react';
import { format, parseISO } from 'date-fns';
import { AlertCircle, Briefcase, Calendar, ClipboardCheck, Clock, MapPin } from 'lucide-react';
import { Appointment, CheckIn, JobLead, UserProfile } from '../types';
import { Badge, Button, Card, cn } from '../components/ui';

export interface CurfewStatus {
  minutesLeft: number;
  isUrgent: boolean;
  time: string;
}

interface DashboardTabProps {
  profile: UserProfile | null;
  appointments: Appointment[];
  jobLeads: JobLead[];
  checkins: CheckIn[];
  curfewStatus: CurfewStatus | null;
  setActiveTab: (tab: any) => void;
}

export function DashboardTab({
  profile,
  appointments,
  jobLeads,
  checkins,
  curfewStatus,
  setActiveTab,
}: DashboardTabProps) {
  // Pull the user's first name for a warm, personal greeting
  const firstName = profile?.displayName?.trim().split(' ')[0];

  // Leads that have been applied to but don't have a follow-up date scheduled yet
  const unscheduledFollowUps = jobLeads.filter(
    (lead) => lead.status === 'applied' && !lead.followUpDate
  );

  return (
    <motion.div
      key="dashboard"
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -10 }}
      className="space-y-6"
    >
      {/* Personalized Greeting */}
      <div className="px-1">
        <h2 className="text-2xl font-bold text-gray-900 dark:text-gray-100">
          {firstName ? `Welcome back, ${firstName}` : 'Welcome back'}
        </h2>
        <p className="text-sm text-gray-500 dark:text-gray-400 mt-0.5">
          Here is your plan and priorities for today.
        </p>
      </div>

      {/* Curfew Alert Banner (Mobile / Small screens) */}
      {curfewStatus && curfewStatus.isUrgent && (
        <div className="sm:hidden bg-red-600 text-white p-4 rounded-xl shadow-lg flex items-center gap-4">
          <AlertCircle className="w-8 h-8 flex-shrink-0" />
          <div>
            <p className="font-bold">Curfew Approaching</p>
            <p className="text-sm opacity-90">
              You have {curfewStatus.minutesLeft} minutes to reach home by {curfewStatus.time}.
            </p>
          </div>
        </div>
      )}

      {/* Top Grid: Next Appointment, Follow-ups, and Safe Path & Curfew */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Next Appointment */}
        <Card className="p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-bold text-gray-900 dark:text-gray-100 flex items-center gap-2">
              <Calendar className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
              Next Appointment
            </h3>
            <Button variant="ghost" size="sm" onClick={() => setActiveTab('calendar')}>
              View All
            </Button>
          </div>

          {appointments.length > 0 ? (
            <div className="space-y-3">
              <div className="p-3 bg-indigo-50 dark:bg-indigo-950/50 rounded-lg border border-indigo-100 dark:border-indigo-900">
                <p className="font-bold text-indigo-900 dark:text-indigo-100">
                  {appointments[0].title}
                </p>
                <div className="flex items-center gap-4 mt-2 text-sm text-indigo-700 dark:text-indigo-300">
                  <span className="flex items-center gap-1">
                    <Clock className="w-4 h-4" />{' '}
                    {format(parseISO(appointments[0].startTime), 'MMM d, h:mm a')}
                  </span>
                  {appointments[0].location && (
                    <span className="flex items-center gap-1">
                      <MapPin className="w-4 h-4" /> {appointments[0].location}
                    </span>
                  )}
                </div>
              </div>
            </div>
          ) : (
            <p className="text-gray-500 dark:text-gray-400 text-sm py-4 text-center">
              No upcoming appointments.
            </p>
          )}
        </Card>

        {/* Follow-up Reminders */}
        <Card className="p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-bold text-gray-900 dark:text-gray-100 flex items-center gap-2">
              <AlertCircle className="w-5 h-5 text-orange-500" />
              Follow-up Needed
            </h3>
            <Button variant="ghost" size="sm" onClick={() => setActiveTab('jobs')}>
              Jobs
            </Button>
          </div>

          <div className="space-y-3">
            {unscheduledFollowUps.length > 0 ? (
              unscheduledFollowUps.slice(0, 2).map((lead) => (
                <div
                  key={lead.id}
                  className="p-3 bg-orange-50 dark:bg-orange-950/40 rounded-lg border border-orange-100 dark:border-orange-900 flex justify-between items-center gap-2"
                >
                  <div className="overflow-hidden">
                    <p className="font-bold text-orange-900 dark:text-orange-100 truncate">
                      {lead.company}
                    </p>
                    <p className="text-xs text-orange-700 dark:text-orange-300 truncate">
                      {lead.position}
                    </p>
                  </div>
                  <Button size="sm" variant="secondary" onClick={() => setActiveTab('jobs')}>
                    Schedule
                  </Button>
                </div>
              ))
            ) : (
              <p className="text-gray-500 dark:text-gray-400 text-sm py-4 text-center">
                All follow-ups scheduled!
              </p>
            )}
          </div>
        </Card>

        {/* Curfew Countdown & Safe Route Home */}
        <Card className="p-0 border-none shadow-none bg-transparent dark:bg-transparent">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-bold text-gray-900 dark:text-gray-100 flex items-center gap-2 px-1">
              <Clock className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
              Safe Path & Curfew
            </h3>
          </div>

          <div className="space-y-4">
            <div
              className={cn(
                'relative overflow-hidden rounded-2xl p-6 border transition-all',
                curfewStatus?.isUrgent
                  ? 'bg-red-600 border-red-500 text-white shadow-lg shadow-red-200 dark:shadow-red-950/50'
                  : 'bg-white dark:bg-gray-900 border-gray-200 dark:border-gray-800 text-gray-900 dark:text-gray-100 shadow-sm'
              )}
            >
              {curfewStatus?.isUrgent && (
                <motion.div
                  animate={{ opacity: [0.1, 0.3, 0.1] }}
                  transition={{ duration: 2, repeat: Infinity }}
                  className="absolute inset-0 bg-white"
                />
              )}

              <div className="relative z-10">
                <div className="flex justify-between items-start mb-6">
                  <div>
                    <p
                      className={cn(
                        'text-xs font-bold uppercase tracking-widest opacity-70',
                        curfewStatus?.isUrgent ? 'text-white' : 'text-gray-500 dark:text-gray-400'
                      )}
                    >
                      Curfew Status
                    </p>
                    <p className="text-3xl font-black mt-1">
                      {curfewStatus ? `${curfewStatus.minutesLeft}m` : '--'}
                    </p>
                  </div>
                  <div
                    className={cn(
                      'p-2 rounded-xl',
                      curfewStatus?.isUrgent ? 'bg-white/20' : 'bg-indigo-50 dark:bg-indigo-950/60'
                    )}
                  >
                    <Clock
                      className={cn(
                        'w-6 h-6',
                        curfewStatus?.isUrgent ? 'text-white' : 'text-indigo-600 dark:text-indigo-400'
                      )}
                    />
                  </div>
                </div>

                <div className="space-y-3">
                  <div className="flex justify-between text-sm font-medium">
                    <span>Progress to Curfew</span>
                    <span>{curfewStatus?.time || 'Not Set'}</span>
                  </div>
                  <div
                    className={cn(
                      'w-full h-3 rounded-full overflow-hidden',
                      curfewStatus?.isUrgent ? 'bg-white/20' : 'bg-gray-100 dark:bg-gray-800'
                    )}
                  >
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{
                        width: `${Math.max(0, Math.min(100, (curfewStatus?.minutesLeft || 0) / 14.4))}%`,
                      }}
                      className={cn('h-full', curfewStatus?.isUrgent ? 'bg-white' : 'bg-indigo-600')}
                    />
                  </div>
                </div>

                {profile?.homeLocation && (
                  <Button
                    variant={curfewStatus?.isUrgent ? 'secondary' : 'primary'}
                    className="w-full mt-6 gap-2 py-3 font-bold"
                    onClick={() =>
                      window.open(
                        `https://www.google.com/maps/dir/?api=1&destination=${profile.homeLocation?.lat},${profile.homeLocation?.lng}`,
                        '_blank'
                      )
                    }
                  >
                    <MapPin className="w-4 h-4" />
                    Start Safe Route Home
                  </Button>
                )}
              </div>
            </div>
          </div>
        </Card>
      </div>

      {/* Bottom Grid: Recent Job Leads & Daily Check-In shortcut */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card className="p-6 md:col-span-2">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-bold text-gray-900 dark:text-gray-100 flex items-center gap-2">
              <Briefcase className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
              Recent Job Leads
            </h3>
            <Button variant="ghost" size="sm" onClick={() => setActiveTab('jobs')}>
              Job Search
            </Button>
          </div>

          <div className="space-y-3">
            {jobLeads.slice(0, 3).map((lead) => (
              <div
                key={lead.id}
                className="flex items-center justify-between p-3 hover:bg-gray-50 dark:hover:bg-gray-800/60 rounded-lg border border-gray-100 dark:border-gray-800 transition-colors"
              >
                <div>
                  <p className="font-semibold text-gray-900 dark:text-gray-100">{lead.position}</p>
                  <p className="text-sm text-gray-500 dark:text-gray-400">{lead.company}</p>
                </div>
                <Badge
                  variant={
                    lead.status === 'hired'
                      ? 'success'
                      : lead.status === 'rejected'
                      ? 'default'
                      : 'info'
                  }
                >
                  {lead.status}
                </Badge>
              </div>
            ))}
            {jobLeads.length === 0 && (
              <p className="text-gray-500 dark:text-gray-400 text-sm py-4 text-center">
                No job leads yet.
              </p>
            )}
          </div>
        </Card>

        <Card className="p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-bold text-gray-900 dark:text-gray-100 flex items-center gap-2">
              <ClipboardCheck className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
              Check-In
            </h3>
          </div>
          <div className="text-center space-y-4">
            <p className="text-sm text-gray-500 dark:text-gray-400">
              Last check-in:{' '}
              {checkins[0] ? format(parseISO(checkins[0].timestamp), 'MMM d') : 'Never'}
            </p>
            <Button className="w-full" onClick={() => setActiveTab('checkin')}>
              Log Progress
            </Button>
          </div>
        </Card>
      </div>
    </motion.div>
  );
}