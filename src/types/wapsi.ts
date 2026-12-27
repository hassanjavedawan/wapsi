export interface CommitEntry {
  id: string;
  author: string;
  timestamp: string;
  message: string;
  files: string[];
  branch?: string;
}

export interface ChatMessage {
  id: string;
  channel: string;
  thread?: string;
  author: string;
  timestamp: string;
  text: string;
}

export interface TaskUpdate {
  id: string;
  author: string;
  timestamp: string;
  title: string;
  status: string;
  update: string;
}

export interface RawProjectData {
  id: string;
  name: string;
  userName: string;
  lastActivityLabel: string;
  lastActivityIso: string;
  daysAway: number;
  hint: string;
  commits: CommitEntry[];
  messages: ChatMessage[];
  tasks: TaskUpdate[];
}

export interface SourceClaim {
  text: string;
  source_id: string;
}

export interface AwayItem {
  text: string;
  severity: 'critical' | 'info';
  source_id: string;
}

export interface ReopenItem {
  label: string;
  source_id: string;
}

export interface WapsiCard {
  project_name: string;
  last_activity: string;
  days_away: number;
  where_you_left_off: SourceClaim;
  open_question: SourceClaim | null;
  while_you_were_away: AwayItem[];
  next_step: SourceClaim;
  reopen: ReopenItem[];
}

export interface GenerateCardPayload {
  projectName?: string;
  userName?: string;
  daysAway: number;
  gitLog: string;
  chatMessages: string;
  taskUpdates: string;
  lastActivity?: string;
}

export interface ResolvedSource {
  id: string;
  kind: 'commit' | 'chat' | 'task' | 'raw';
  title: string;
  subtitle?: string;
  body: string;
  files?: string[];
  contextMessages?: ChatMessage[];
  highlightedMessageId?: string;
}
