/**
 * ChecklistTab — ID Documents & Reentry Task Tracker
 *
 * Reads:  `checklist` array passed in from App.tsx (live onSnapshot of `users/{uid}/checklist`)
 * Writes: adds, updates status on, and deletes documents in `users/{uid}/checklist`
 */
import React, { useState } from 'react';
import { motion } from 'motion/react';
import { addDoc, collection, deleteDoc, doc, updateDoc } from 'firebase/firestore';
import { CheckCircle2, Circle, Plus } from 'lucide-react';
import { db } from '../firebase';
import { ChecklistItem } from '../types';
import { Badge, Button, Card, cn } from '../components/ui';

interface ChecklistTabProps {
  checklist: ChecklistItem[];
  userId: string;
}

export function ChecklistTab({ checklist, userId }: ChecklistTabProps) {
  // Local form state for adding a new document or task
  const [newItem, setNewItem] = useState('');
  const [category, setCategory] = useState<ChecklistItem['category']>('ID');

  // Saves a new checklist item to Firestore under users/{userId}/checklist
  const addItem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newItem.trim()) return;

    await addDoc(collection(db, 'users', userId, 'checklist'), {
      userId,
      title: newItem,
      status: 'pending',
      category,
      notes: '',
    });

    setNewItem('');
  };

  // Cycles an item's status: pending -> in-progress -> completed -> pending
  const toggleStatus = async (item: ChecklistItem) => {
    const nextStatus: ChecklistItem['status'] =
      item.status === 'pending'
        ? 'in-progress'
        : item.status === 'in-progress'
        ? 'completed'
        : 'pending';

    await updateDoc(doc(db, 'users', userId, 'checklist', item.id), {
      status: nextStatus,
    });
  };

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-6">
      {/* Add-item form */}
      <Card className="p-6">
        <form onSubmit={addItem} className="flex flex-col sm:flex-row gap-3">
          <input
            type="text"
            value={newItem}
            onChange={(e) => setNewItem(e.target.value)}
            placeholder="Add document or task (e.g. Birth Certificate)"
            className="flex-1 px-4 py-2 rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 placeholder:text-gray-400 focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none"
          />
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value as ChecklistItem['category'])}
            className="px-4 py-2 rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100"
          >
            <option value="ID">ID Documents</option>
            <option value="Benefits">Benefits</option>
            <option value="Legal">Legal</option>
            <option value="Other">Other</option>
          </select>
          <Button type="submit">
            <Plus className="w-5 h-5 mr-1" /> Add
          </Button>
        </form>
      </Card>

      {/* Checklist items */}
      <div className="space-y-3">
        {checklist.map((item) => (
          <Card key={item.id} className="p-4 flex items-center gap-4">
            <button
              onClick={() => toggleStatus(item)}
              className={cn(
                'flex-shrink-0 transition-colors',
                item.status === 'completed'
                  ? 'text-green-600 dark:text-green-400'
                  : 'text-gray-300 dark:text-gray-600 hover:text-indigo-400'
              )}
              aria-label={`Mark ${item.title} as next status`}
            >
              {item.status === 'completed' ? (
                <CheckCircle2 className="w-8 h-8" />
              ) : (
                <Circle className="w-8 h-8" />
              )}
            </button>

            <div className="flex-1">
              <p
                className={cn(
                  'font-semibold text-gray-900 dark:text-gray-100',
                  item.status === 'completed' && 'text-gray-400 dark:text-gray-500 line-through'
                )}
              >
                {item.title}
              </p>
              <div className="flex gap-2 mt-1">
                <Badge
                  variant={
                    item.category === 'ID'
                      ? 'info'
                      : item.category === 'Benefits'
                      ? 'success'
                      : 'default'
                  }
                >
                  {item.category}
                </Badge>
                <span className="text-xs text-gray-400 dark:text-gray-500 capitalize">
                  {item.status.replace('-', ' ')}
                </span>
              </div>
            </div>

            <Button
              variant="ghost"
              size="sm"
              onClick={() => deleteDoc(doc(db, 'users', userId, 'checklist', item.id))}
            >
              Delete
            </Button>
          </Card>
        ))}
      </div>
    </motion.div>
  );
}