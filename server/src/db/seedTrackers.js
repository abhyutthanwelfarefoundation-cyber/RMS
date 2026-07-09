import { db } from './index.js';

// Fixed set of 5 trackers. Each column: { key, label, type, options? }
// type is one of: text, date, select
const DEFAULT_TRACKERS = [
  {
    tracker_key: 'daily-calling-sheet',
    name: 'Daily Calling Sheet',
    columns: [
      { key: 'date', label: 'Date', type: 'date' },
      { key: 'name', label: 'Name', type: 'text' },
      { key: 'contact', label: 'Contact', type: 'text' },
      { key: 'location', label: 'Location', type: 'text' },
      { key: 'position', label: 'Position', type: 'text' },
      {
        key: 'status',
        label: 'Status',
        type: 'select',
        options: ['Interested', 'Follow-up', 'Not Interested', 'Selected', 'No Response'],
      },
      { key: 'remark', label: 'Remark', type: 'text' },
    ],
  },
  {
    tracker_key: 'interview-tracker',
    name: 'Interview Tracker',
    columns: [
      { key: 'candidate', label: 'Candidate', type: 'text' },
      { key: 'position', label: 'Position', type: 'text' },
      { key: 'client', label: 'Client', type: 'text' },
      { key: 'interviewDate', label: 'Interview Date', type: 'date' },
      { key: 'round', label: 'Round', type: 'select', options: ['L1', 'L2', 'HR', 'Final'] },
      {
        key: 'status',
        label: 'Status',
        type: 'select',
        options: ['Scheduled', 'Selected', 'Rejected', 'Rescheduled', 'No Show'],
      },
      { key: 'feedback', label: 'Feedback', type: 'text' },
      { key: 'recruiter', label: 'Recruiter', type: 'text' },
    ],
  },
  {
    tracker_key: 'selection-tracker',
    name: 'Selection Tracker',
    columns: [
      { key: 'candidate', label: 'Candidate', type: 'text' },
      { key: 'designation', label: 'Designation', type: 'text' },
      { key: 'city', label: 'City', type: 'text' },
      { key: 'joiningDate', label: 'Joining Date', type: 'date' },
      { key: 'status', label: 'Status', type: 'select', options: ['Active', 'Inactive'] },
      { key: 'recruiter', label: 'Recruiter', type: 'text' },
      { key: 'remark', label: 'Remark', type: 'text' },
    ],
  },
  {
    tracker_key: 'monthly-performance',
    name: 'Monthly Performance',
    columns: [
      { key: 'date', label: 'Date', type: 'date' },
      { key: 'candidate', label: 'Candidate', type: 'text' },
      { key: 'consultant', label: 'Consultant', type: 'text' },
      { key: 'phone', label: 'Phone', type: 'text' },
      { key: 'qualification', label: 'Qualification', type: 'text' },
      { key: 'experience', label: 'Experience', type: 'text' },
      {
        key: 'status',
        label: 'Status',
        type: 'select',
        options: ['Interested', 'Follow-up', 'Not Interested', 'Selected', 'No Response'],
      },
      { key: 'currentCtc', label: 'Current CTC', type: 'text' },
      { key: 'expectedCtc', label: 'Expected CTC', type: 'text' },
    ],
  },
  {
    tracker_key: 'joining-tracker',
    name: 'Joining Tracker',
    columns: [
      { key: 'candidate', label: 'Candidate', type: 'text' },
      { key: 'client', label: 'Client', type: 'text' },
      { key: 'position', label: 'Position', type: 'text' },
      { key: 'recruiter', label: 'Recruiter', type: 'text' },
      { key: 'joiningDate', label: 'Joining Date', type: 'date' },
      { key: 'remark', label: 'Remark', type: 'text' },
    ],
  },
];

export function seedTrackers() {
  const existing = db.prepare('SELECT tracker_key FROM tracker_configs').all();
  const existingKeys = new Set(existing.map((r) => r.tracker_key));

  const insert = db.prepare(
    'INSERT INTO tracker_configs (tracker_key, name, columns) VALUES (?, ?, ?)'
  );

  for (const t of DEFAULT_TRACKERS) {
    if (!existingKeys.has(t.tracker_key)) {
      insert.run(t.tracker_key, t.name, JSON.stringify(t.columns));
    }
  }
}

export const TRACKER_KEYS = DEFAULT_TRACKERS.map((t) => t.tracker_key);
