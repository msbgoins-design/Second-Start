/**
 * JobsTab — Job-Lead Pipeline & Follow-Up Tracker
 *
 * Reads:  `jobLeads` array passed in from App.tsx (live onSnapshot of `users/{uid}/jobLeads`)
 * Writes: adds, updates status/followUpDate on, and deletes documents in `users/{uid}/jobLeads`
 */
import React, { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import { addDoc, collection, deleteDoc, doc, updateDoc } from 'firebase/firestore';
import { format, isAfter, parseISO } from 'date-fns';
import { AlertCircle, Plus } from 'lucide-react';
import { db } from '../firebase';
import { JobLead } from '../types';
import { Badge, Button, Card } from '../components/ui';

interface JobsTabProps {
  jobLeads: JobLead[];
  userId: string;
}

export function JobsTab({ jobLeads, userId }: JobsTabProps) {
  // Controls whether the "Add Job Lead" form is visible
  const [showAdd, setShowAdd] = useState(false);

  // Local form state for creating a new job lead
  const [formData, setFormData] = useState({
    company: '',
    position: '',
    status: 'new' as JobLead['status'],
    notes: '',
  });

  // Filter and sort controls for the job-lead list
  const [filterStatus, setFilterStatus] = useState<JobLead['status'] | 'all'>('all');
  const [sortBy, setSortBy] = useState<'company' | 'position'>('company');

  // Saves a new job lead to Firestore under users/{userId}/jobLeads
  const addLead = async (e: React.FormEvent) => {
    e.preventDefault();
    await addDoc(collection(db, 'users', userId, 'jobLeads'), { ...formData, userId });
    setShowAdd(false);
    setFormData({ company: '', position: '', status: 'new', notes: '' });
  };

  // Updates a lead's pipeline status (new -> applied -> interviewing -> hired/rejected)
  const updateStatus = async (id: string, status: JobLead['status']) => {
    await updateDoc(doc(db, 'users', userId, 'jobLeads', id), { status });
  };

  // Saves a follow-up reminder date on an applied job lead
  const setFollowUp = async (id: string, date: string) => {
    await updateDoc(doc(db, 'users', userId, 'jobLeads', id), { followUpDate: date });
  };

  // Applies the active status filter and alphabetical sort without mutating the original prop
  const filteredAndSortedLeads = useMemo(() => {
    let result = [...jobLeads];

    if (filterStatus !== 'all') {
      result = result.filter((lead) => lead.status === filterStatus);
    }

    result.sort((a, b) => {
      const valA = (a[sortBy] || '').toLowerCase();
      const valB = (b[sortBy] || '').toLowerCase();
      if (valA < valB) return -1;
      if (valA > valB) return 1;
      return 0;
    });

    return result;
  }, [jobLeads, filterStatus, sortBy]);

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-6">
      {/* Header + toggle button for the add form */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <h3 className="text-xl font-bold text-gray-900 dark:text-gray-100">Job Search Tracker</h3>
        <Button onClick={() => setShowAdd(!showAdd)}>
          <Plus className="w-5 h-5 mr-1" /> Add Job Lead
        </Button>
      </div>

      {/* Filter & sort bar */}
      <Card className="p-4 bg-gray-50 dark:bg-gray-900/60 border-dashed">
        <div className="flex flex-wrap gap-4 items-center">
          <div className="flex items-center gap-2">
            <label className="text-sm font-medium text-gray-600 dark:text-gray-300">Filter:</label>
            <select
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value as JobLead['status'] | 'all')}
              className="text-sm px-3 py-1.5 rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100"
            >
              <option value="all">All Statuses</option>
              <option value="new">New</option>
              <option value="applied">Applied</option>
              <option value="interviewing">Interviewing</option>
              <option value="hired">Hired</option>
              <option value="rejected">Rejected</option>
            </select>
          </div>

          <div className="flex items-center gap-2">
            <label className="text-sm font-medium text-gray-600 dark:text-gray-300">Sort by:</label>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as 'company' | 'position')}
              className="text-sm px-3 py-1.5 rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100"
            >
              <option value="company">Company</option>
              <option value="position">Position</option>
            </select>
          </div>

          <div className="text-xs text-gray-500 dark:text-gray-400 ml-auto">
            Showing {filteredAndSortedLeads.length} leads
          </div>
        </div>
      </Card>

      {/* Collapsible add-job-lead form */}
      {showAdd && (
        <Card className="p-6">
          <form onSubmit={addLead} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Company
              </label>
              <input
                required
                type="text"
                value={formData.company}
                onChange={(e) => setFormData({ ...formData, company: e.target.value })}
                className="w-full px-4 py-2 rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Position
              </label>
              <input
                required
                type="text"
                value={formData.position}
                onChange={(e) => setFormData({ ...formData, position: e.target.value })}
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
              <Button type="submit">Save Lead</Button>
            </div>
          </form>
        </Card>
      )}

      {/* Job lead cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {filteredAndSortedLeads.map((lead) => (
          <Card key={lead.id} className="p-5">
            <div className="flex justify-between items-start mb-3">
              <div>
                <h4 className="font-bold text-gray-900 dark:text-gray-100 text-lg">
                  {lead.position}
                </h4>
                <p className="text-gray-600 dark:text-gray-400">{lead.company}</p>
              </div>
              <Badge variant={lead.status === 'hired' ? 'success' : 'info'}>{lead.status}</Badge>
            </div>

            {lead.notes && (
              <p className="text-sm text-gray-500 dark:text-gray-400 mb-4 italic">"{lead.notes}"</p>
            )}

            <div className="flex flex-wrap gap-2 items-center">
              <select
                value={lead.status}
                onChange={(e) => updateStatus(lead.id, e.target.value as JobLead['status'])}
                className="text-xs px-2 py-1 rounded border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100"
              >
                <option value="new">New</option>
                <option value="applied">Applied</option>
                <option value="interviewing">Interviewing</option>
                <option value="hired">Hired</option>
                <option value="rejected">Rejected</option>
              </select>

              {lead.status === 'applied' && (
                <div className="flex items-center gap-2">
                  <span className="text-[10px] font-bold text-gray-400 uppercase">Follow-up:</span>
                  <input
                    type="date"
                    value={lead.followUpDate || ''}
                    onChange={(e) => setFollowUp(lead.id, e.target.value)}
                    className="text-xs px-2 py-1 rounded border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100"
                  />
                </div>
              )}

              <Button
                variant="ghost"
                size="sm"
                className="text-xs"
                onClick={() => deleteDoc(doc(db, 'users', userId, 'jobLeads', lead.id))}
              >
                Delete
              </Button>
            </div>

            {/* Overdue follow-up alert */}
            {lead.followUpDate &&
              isAfter(new Date(), parseISO(lead.followUpDate)) &&
              lead.status === 'applied' && (
                <div className="mt-3 p-2 bg-red-50 dark:bg-red-950/50 border border-red-100 dark:border-red-900 rounded text-xs text-red-700 dark:text-red-300 flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 flex-shrink-0" />
                  Follow-up was scheduled for {format(parseISO(lead.followUpDate), 'MMM d')}. Time
                  to reach out!
                </div>
              )}
          </Card>
        ))}

        {filteredAndSortedLeads.length === 0 && (
          <div className="md:col-span-2 text-center py-12 bg-white dark:bg-gray-900 rounded-xl border border-dashed border-gray-300 dark:border-gray-700">
            <p className="text-gray-500 dark:text-gray-400">
              No job leads found matching your criteria.
            </p>
          </div>
        )}
      </div>
    </motion.div>
  );
}