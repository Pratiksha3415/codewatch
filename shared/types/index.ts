// ============================================================
// SHARED TYPES - Used by both Frontend and Backend
// ============================================================

export type UserRole = 'developer' | 'team_lead' | 'admin';

export type ScanStatus = 'pending' | 'running' | 'completed' | 'failed';

export type IssueSeverity = 'critical' | 'high' | 'medium' | 'low' | 'info';

export type IssueType =
  | 'bug'
  | 'security'
  | 'performance'
  | 'maintainability'
  | 'style';

export type IssueCategory =
  | 'unused_variable'
  | 'undefined_variable'
  | 'dead_code'
  | 'duplicate_code'
  | 'large_function'
  | 'high_complexity'
  | 'missing_error_handling'
  | 'sql_injection'
  | 'xss'
  | 'csrf'
  | 'hardcoded_secret'
  | 'weak_password'
  | 'missing_validation'
  | 'unsafe_api_call'
  | 'nested_loop'
  | 'n_plus_one'
  | 'memory_leak'
  | 'expensive_operation';

export type SupportedLanguage = 'javascript' | 'typescript' | 'java' | 'python';

// ============================================================
// USER TYPES
// ============================================================

export interface IUser {
  _id: string;
  email: string;
  name: string;
  avatar?: string;
  role: UserRole;
  githubId?: string;
  githubAccessToken?: string;
  isEmailVerified: boolean;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface IAuthTokens {
  accessToken: string;
  refreshToken: string;
}

export interface ILoginRequest {
  email: string;
  password: string;
}

export interface IRegisterRequest {
  name: string;
  email: string;
  password: string;
}

// ============================================================
// PROJECT TYPES
// ============================================================

export interface IProject {
  _id: string;
  name: string;
  description?: string;
  owner: string | IUser;
  members: Array<{ user: string | IUser; role: UserRole }>;
  language: SupportedLanguage[];
  repositoryUrl?: string;
  githubRepoId?: string;
  defaultBranch?: string;
  totalScans: number;
  lastScanAt?: string;
  qualityScore?: number;
  securityScore?: number;
  isArchived: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface ICreateProjectRequest {
  name: string;
  description?: string;
  language: SupportedLanguage[];
  repositoryUrl?: string;
}

// ============================================================
// SCAN TYPES
// ============================================================

export interface IScan {
  _id: string;
  project: string | IProject;
  initiatedBy: string | IUser;
  status: ScanStatus;
  branch?: string;
  commitHash?: string;
  filesScanned: number;
  linesScanned: number;
  duration?: number; // ms
  scores: IQualityScores;
  summary: IScanSummary;
  aiReview?: IAIReview;
  startedAt?: string;
  completedAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface IQualityScores {
  security: number;
  performance: number;
  maintainability: number;
  readability: number;
  overall: number;
}

export interface IScanSummary {
  totalIssues: number;
  critical: number;
  high: number;
  medium: number;
  low: number;
  bugs: number;
  vulnerabilities: number;
  codeSmells: number;
  duplications: number;
}

export interface IAIReview {
  summary: string;
  codeSmells: string[];
  refactoringSuggestions: string[];
  performanceImprovements: string[];
  securityRecommendations: string[];
  bestPractices: string[];
  maintainabilityScore: number;
  readabilityScore: number;
  performanceScore: number;
}

// ============================================================
// ISSUE TYPES
// ============================================================

export interface IIssue {
  _id: string;
  scan: string | IScan;
  project: string | IProject;
  type: IssueType;
  category: IssueCategory;
  severity: IssueSeverity;
  title: string;
  description: string;
  filePath: string;
  lineStart: number;
  lineEnd?: number;
  column?: number;
  codeSnippet?: string;
  suggestion?: string;
  isResolved: boolean;
  resolvedBy?: string | IUser;
  resolvedAt?: string;
  createdAt: string;
}

// ============================================================
// REPOSITORY TYPES
// ============================================================

export interface IRepository {
  _id: string;
  project: string | IProject;
  owner: string | IUser;
  githubRepoId: string;
  name: string;
  fullName: string;
  description?: string;
  url: string;
  cloneUrl: string;
  defaultBranch: string;
  isPrivate: boolean;
  language?: string;
  branches: string[];
  lastSyncAt?: string;
  createdAt: string;
}

// ============================================================
// REPORT TYPES
// ============================================================

export interface IReport {
  _id: string;
  scan: string | IScan;
  project: string | IProject;
  generatedBy: string | IUser;
  title: string;
  fileUrl: string;
  fileSize: number;
  format: 'pdf' | 'html' | 'json';
  createdAt: string;
}

// ============================================================
// NOTIFICATION TYPES
// ============================================================

export interface INotification {
  _id: string;
  user: string | IUser;
  type:
    | 'scan_started'
    | 'scan_completed'
    | 'new_vulnerability'
    | 'new_bug'
    | 'report_ready';
  title: string;
  message: string;
  data?: Record<string, unknown>;
  isRead: boolean;
  createdAt: string;
}

// ============================================================
// API RESPONSE TYPES
// ============================================================

export interface ApiResponse<T = unknown> {
  success: boolean;
  data?: T;
  message?: string;
  errors?: Array<{ field?: string; message: string }>;
  pagination?: IPagination;
}

export interface IPagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasNext: boolean;
  hasPrev: boolean;
}

// ============================================================
// SOCKET EVENT TYPES
// ============================================================

export interface SocketEvents {
  // Server -> Client
  SCAN_STARTED: { scanId: string; projectId: string; projectName: string };
  SCAN_PROGRESS: { scanId: string; progress: number; stage: string };
  SCAN_COMPLETED: { scanId: string; projectId: string; summary: IScanSummary };
  SCAN_FAILED: { scanId: string; error: string };
  NEW_VULNERABILITY: { scanId: string; issue: IIssue };
  NEW_BUG: { scanId: string; issue: IIssue };
  NOTIFICATION: INotification;
  // Client -> Server
  JOIN_PROJECT: { projectId: string };
  LEAVE_PROJECT: { projectId: string };
}

// ============================================================
// ADMIN TYPES
// ============================================================

export interface ISystemAnalytics {
  totalUsers: number;
  totalProjects: number;
  totalScans: number;
  totalIssues: number;
  activeUsersToday: number;
  scansToday: number;
  averageQualityScore: number;
  averageSecurityScore: number;
}
