/**
 * BenefitsTab — Benefits & Renewal Tracker (SNAP, Medicaid, etc.)
 *
 * Reads:  `benefits` array passed in from App.tsx (live onSnapshot of `users/{uid}/benefits`)
 * Writes: adds, updates status on, and deletes documents in `users/{uid}/benefits`
 */
import React, { useState } from 'react';
import { motion } from 'motion/react';
import { addDoc, collection, deleteDoc, doc, updateDoc } from 'firebase/firestore';
import { format, parseISO } from 'date-fns';
import { Calendar, Plus } from 'lucide-react';
import { db } from '../firebase';
import { Benefit } from '../types';
import { Badge, Button, Card } from '../components/ui';

interface BenefitsTabProps {
  benefits: Benefit[];
  userId: string;
}

export function BenefitsTab({ benefits, userId }: BenefitsTabProps) {
  // Controls whether the "Add Benefit" form is visible
  const [showAdd, setShowAdd] = useState(false);

  // Local form state for creating a new benefit entry
  const [formData, setFormData] = useState({
    name: '',
    status: 'eligible' as Benefit['status'],
    renewalDate: '',
    notes: '',
  });

  // Saves a new benefit to Firestore under users/{userId}/benefits
  const addBenefit = async (e: React.FormEvent) => {
    e.preventDefault();
    await addDoc(collection(db, 'users', userId, 'benefits'), { ...formData, userId });
    setShowAdd(false);
    setFormData({ name: '', status: 'eligible', renewalDate: '', notes: '' });
  };

  // Updates a benefit's status (eligible -> applied -> active / denied / expired)
  const updateStatus = async (id: string, status: Benefit['status']) => {
    await updateDoc(doc(db, 'users', userId, 'benefits', id), { status });
  };

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-6">
      {/* Header + toggle button for the add form */}
      <div className="flex justify-between items-center">
        <h3 className="text-xl font-bold text-gray-900 dark:text-gray-100">Benefits Tracking</h3>
        <Button onClick={() => setShowAdd(!showAdd)}>
          <Plus className="w-5 h-5 mr-1" /> Add Benefit
        </Button>
      </div>

      {/* Collapsible add-benefit form */}
      {showAdd && (
        <Card className="p-6">
          <form onSubmit={addBenefit} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Benefit Name
              </label>
              <input
                required
                type="text"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                className="w-full px-4 py-2 rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 placeholder:text-gray-400"
                placeholder="e.g. SNAP, Medicaid"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Status
              </label>
              <select
                value={formData.status}
                onChange={(e) =>
                  setFormData({ ...formData, status: e.target.value as Benefit['status'] })
                }
                className="w-full px-4 py-2 rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100"
              >
                <option value="eligible">Eligible</option>
                <option value="applied">Applied</option>
                <option value="active">Active</option>
                <option value="denied">Denied</option>
                <option value="expired">Expired</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Renewal Date
              </label>
              <input
                type="date"
                value={formData.renewalDate}
                onChange={(e) => setFormData({ ...formData, renewalDate: e.target.value })}
                className="w-full px-4 py-2 rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Notes
              </label>
              <textarea
                value={formData.notes}
                onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                className="w-full px-4 py-2 rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100"
                rows={2}
              />
            </div>

            <div className="sm:col-span-2 flex justify-end gap-3">
              <Button variant="secondary" type="button" onClick={() => setShowAdd(false)}>
                Cancel
              </Button>
              <Button type="submit">Save Benefit</Button>
            </div>
          </form>
        </Card>
      )}

      {/* Benefit cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {benefits.map((benefit) => (
          <Card key={benefit.id} className="p-5">
            <div className="flex justify-between items-start mb-3">
              <div>
                <h4 className="font-bold text-gray-900 dark:text-gray-100 text-lg">
                  {benefit.name}
                </h4>
                {benefit.renewalDate && (
                  <p className="text-sm text-gray-500 dark:text-gray-400 flex items-center gap-1">
                    <Calendar className="w-4 h-4" /> Renewal:{' '}
                    {format(parseISO(benefit.renewalDate), 'MMM d, yyyy')}
                  </p>
                )}
              </div>
              <Badge
                variant={
                  benefit.status === 'active'
                    ? 'success'
                    : benefit.status === 'denied'
                    ? 'warning'
                    : 'info'
                }
              >
                {benefit.status}
              </Badge>
            </div>

            {benefit.notes && (
              <p className="text-sm text-gray-500 dark:text-gray-400 mb-4 italic">
                "{benefit.notes}"
              </p>
            )}

            <div className="flex flex-wrap gap-2 items-center">
              <select
                value={benefit.status}
                onChange={(e) => updateStatus(benefit.id, e.target.value as Benefit['status'])}
                className="text-xs px-2 py-1 rounded border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100"
              >
                <option value="eligible">Eligible</option>
                <option value="applied">Applied</option>
                <option value="active">Active</option>
                <option value="denied">Denied</option>
                <option value="expired">Expired</option>
              </select>

              <Button
                variant="ghost"
                size="sm"
                className="text-xs"
                onClick={() => deleteDoc(doc(db, 'users', userId, 'benefits', benefit.id))}
              >
                Delete
              </Button>
            </div>
          </Card>
        ))}

        {benefits.length === 0 && (
          <div className="md:col-span-2 text-center py-12 bg-white dark:bg-gray-900 rounded-xl border border-dashed border-gray-300 dark:border-gray-700">
            <p className="text-gray-500 dark:text-gray-400">No benefits tracked yet.</p>
          </div>
        )}
      </div>
    </motion.div>
  );
}