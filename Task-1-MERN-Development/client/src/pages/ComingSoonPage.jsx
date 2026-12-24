import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  BarChart3,
  CheckCircle2,
  Code2,
  FolderKanban,
  Sparkles,
} from 'lucide-react';

const MODULE_CONFIG = {
  dsa: {
    icon: Code2,
    title: 'DSA Problem Tracker',
    description:
      'Log solved problems across LeetCode, Codeforces, and GeeksforGeeks with topic tags, difficulty breakdowns, and spaced-repetition revision reminders.',
    features: [
      'Problem CRUD with platform, link & notes',
      'Difficulty & topic filtering (Arrays, DP, Graphs)',
      'Auto-syncs solved counts to Daily Goals',
      'Revision queue for bookmarked hard problems',
    ],
  },
  projects: {
    icon: FolderKanban,
    title: 'Project Portfolio Tracker',
    description:
      'Organize personal and academic engineering projects from concept to deployment with milestones, tech stack tags, and live repository links.',
    features: [
      'Project stages: Idea, Building, Shipped',
      'Tech stack tagging & GitHub/demo links',
      'Milestone checklists & progress bars',
      'Connected directly to Active Projects KPI',
    ],
  },
  analytics: {
    icon: BarChart3,
    title: 'Consistency & Prep Analytics',
    description:
      'Visualize your coding momentum over weeks and months with streaks, topic mastery breakdowns, and task completion velocity charts.',
    features: [
      'GitHub-style daily activity heatmap',
      'Weekly DSA & task completion trendlines',
      'Topic-wise strength & gap radar',
      'Longest streak & placement readiness summary',
    ],
  },
};

export default function ComingSoonPage({ moduleKey = 'dsa' }) {
  const config = MODULE_CONFIG[moduleKey] || MODULE_CONFIG.dsa;
  const Icon = config.icon;

  return (
    <div className="card coming-soon-card">
      <div className="coming-soon-icon">
        <Icon size={28} />
      </div>
      <div className="badge badge-in-progress" style={{ marginBottom: 14 }}>
        <Sparkles size={12} />
        Scheduled for Phase 2
      </div>
      <h2>{config.title}</h2>
      <p>{config.description}</p>

      <div className="coming-soon-features">
        {config.features.map((feat) => (
          <div key={feat} className="coming-soon-feature">
            <CheckCircle2 size={15} color="var(--primary)" style={{ flexShrink: 0 }} />
            <span>{feat}</span>
          </div>
        ))}
      </div>

      <div style={{ display: 'flex', justifyContent: 'center', gap: 10, flexWrap: 'wrap' }}>
        <Link to="/dashboard" className="btn btn-primary">
          <ArrowLeft size={15} />
          Back to Dashboard
        </Link>
        <Link to="/tasks" className="btn btn-secondary">
          Open Tasks Board
        </Link>
      </div>
    </div>
  );
}
