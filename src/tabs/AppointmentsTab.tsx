/**
 * AppointmentsTab — Schedule & Appointments Tracker (Parole Officer, Job, Medical, Other)
 *
 * Reads:  `appointments` array passed in from App.tsx (live onSnapshot of `users/{uid}/appointments`)
 * Writes: adds and deletes documents in `users/{uid}/appointments`
 */
import React, { useState } from 'react';
import { motion } from 'motion/react';
import { addDoc, collection, deleteDoc, doc } from 'firebase/firestore';
import { format, parseISO } from 'date-fns';
import { Clock, MapPin, Plus } from 'lucide-react';
import { db } from '../firebase';
import { Appointment } from '../types';
import { Badge, Button, Card } from '../components/ui';

interface AppointmentsTabProps {
  appointments: Appointment[];
  userId: string;
}

export function AppointmentsTab({ appointments, userId }: AppointmentsTabProps) {
  // Controls whether the "New Appointment" form is visible
  const [showAdd, setShowAdd] = useState(false);

  // Local form state for creating a new appointment
  const [formData, setFormData] = useState({
    title: '',
    startTime: '',
    location: '',
    type: 'PO' as Appointment['type'],
  });

  // Saves a new appointment to Firestore under users/{userId}/appointments
  const addAppointment = async (e: React.FormEvent) => {
    e.preventDefault();
    await addDoc(collection(db, 'users', userId, 'appointments'), {
      ...formData,
      userId,
      startTime: new Date(formData.startTime).toISOString(),
    });
    setShowAdd(false);
    setFormData({ title: '', startTime: '', location: '', type: 'PO' });
  };

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-6">
      {/* Header + toggle button for the add form */}
      <div className="flex justify-between items-center">
        <h3 className="text-xl font-bold text-gray-900 dark:text-gray-100">Your Schedule</h3>
        <Button onClick={() => setShowAdd(!showAdd)}>
          <Plus className="w-5 h-5 mr-1" /> New Appointment
        </Button>
      </div>

      {/* Collapsible add-appointment form */}
      {showAdd && (
        <Card className="p-6">
          <form onSubmit={addAppointment} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Title
              </label>
              <input
                required
                type="text"
                value={formData.title}
                onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                className="w-full px-4 py-2 rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 placeholder:text-gray-400"
                placeholder="e.g. Meeting with PO"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Date & Time
              </label>
              <input
                required
                type="datetime-local"
                value={formData.startTime}
                onChange={(e) => setFormData({ ...formData, startTime: e.target.value })}
                className="w-full px-4 py-2 rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Type
              </label>
              <select
                value={formData.type}
                onChange={(e) =>
                  setFormData({ ...formData, type: e.target.value as Appointment['type'] })
                }
                className="w-full px-4 py-2 rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100"
              >
                <option value="PO">Parole Officer</option>
                <option value="Job">Job Interview</option>
                <option value="Medical">Medical</option>
                <option value="Other">Other</option>
              </select>
            </div>

            <div className="sm:col-span-2">
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Location
              </label>
              <input
                type="text"
                value={formData.location}
                onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                className="w-full px-4 py-2 rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 placeholder:text-gray-400"
                placeholder="Address or Online"
              />
            </div>

            <div className="sm:col-span-2 flex justify-end gap-3">
              <Button variant="secondary" type="button" onClick={() => setShowAdd(false)}>
                Cancel
              </Button>
              <Button type="submit">Save Appointment</Button>
            </div>
          </form>
        </Card>
      )}

      {/* List of scheduled appointments */}
      <div className="space-y-4">
        {appointments.map((app) => (
          <Card key={app.id} className="p-4 flex flex-col sm:flex-row sm:items-center gap-4">
            {/* Month / Day badge */}
            <div className="w-16 h-16 bg-indigo-50 dark:bg-indigo-950/60 rounded-xl flex flex-col items-center justify-center text-indigo-600 dark:text-indigo-300 border border-indigo-100 dark:border-indigo-900 flex-shrink-0">
              <span className="text-xs font-bold uppercase">
                {format(parseISO(app.startTime), 'MMM')}
              </span>
              <span className="text-xl font-bold">
                {format(parseISO(app.startTime), 'd')}
              </span>
            </div>

            {/* Title, type badge, time, and optional location */}
            <div className="flex-1">
              <div className="flex items-center gap-2">
                <p className="font-bold text-gray-900 dark:text-gray-100">{app.title}</p>
                <Badge
                  variant={
                    app.type === 'PO' ? 'warning' : app.type === 'Job' ? 'success' : 'default'
                  }
                >
                  {app.type}
                </Badge>
              </div>
              <div className="flex flex-wrap gap-4 mt-1 text-sm text-gray-500 dark:text-gray-400">
                <span className="flex items-center gap-1">
                  <Clock className="w-4 h-4" /> {format(parseISO(app.startTime), 'h:mm a')}
                </span>
                {app.location && (
                  <span className="flex items-center gap-1">
                    <MapPin className="w-4 h-4" /> {app.location}
                  </span>
                )}
              </div>
            </div>

            <Button
              variant="ghost"
              size="sm"
              onClick={() => deleteDoc(doc(db, 'users', userId, 'appointments', app.id))}
            >
              Remove
            </Button>
          </Card>
        ))}

        {appointments.length === 0 && (
          <p className="text-center py-10 text-gray-500 dark:text-gray-400">
            No appointments scheduled.
          </p>
        )}
      </div>
    </motion.div>
  );
}