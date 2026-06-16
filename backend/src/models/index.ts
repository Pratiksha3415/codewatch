import mongoose, { Schema, Document, Model } from 'mongoose';
import bcrypt from 'bcryptjs';


// ============================================================
// USER SCHEMA
// ============================================================

export interface IUserDocument extends Document {
  email: string;
  password?: string;
  name: string;
  avatar?: string;
  role: 'developer' | 'team_lead' | 'admin';
  googleId?: string;
  githubId?: string;
  githubAccessToken?: string;
  githubUsername?: string;
  isEmailVerified: boolean;
  isActive: boolean;
  emailVerificationToken?: string;
passwordResetToken?: string;
passwordResetExpires?: Date;
refreshTokens?: string[];
  lastLoginAt?: Date;
  comparePassword(candidatePassword: string): Promise<boolean>;
}

const UserSchema = new Schema<IUserDocument>(
  {
    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^\S+@\S+\.\S+$/, 'Invalid email format'],
    },
    password: {
      type: String,
      minlength: [8, 'Password must be at least 8 characters'],
      select: false,
    },
    name: { type: String, required: true, trim: true, maxlength: 100 },
    avatar: { type: String },
    role: {
      type: String,
      enum: ['developer', 'team_lead', 'admin'],
      default: 'developer',
    },
    googleId: { type: String, sparse: true },
    githubId: { type: String, sparse: true },
    githubAccessToken: { type: String, select: false },
    githubUsername: { type: String },
    isEmailVerified: { type: Boolean, default: false },
    isActive: { type: Boolean, default: true },
    emailVerificationToken: { type: String},
    passwordResetToken: { type: String, select: false },
    passwordResetExpires: { type: Date, select: false },
    refreshTokens: [{ type: String, select: false }],
    lastLoginAt: { type: Date },
  },
  { timestamps: true }
);

UserSchema.index({ email: 1 });
UserSchema.index({ googleId: 1 });
UserSchema.index({ githubId: 1 });
UserSchema.index({ role: 1 });
UserSchema.index({ createdAt: -1 });

UserSchema.pre('save', async function (next) {
  if (!this.isModified('password') || !this.password) return next();
  const salt = await bcrypt.genSalt(12);
  this.password = await bcrypt.hash(this.password, salt);
  next();
});

UserSchema.methods.comparePassword = async function (candidatePassword: string): Promise<boolean> {
  if (!this.password) return false;
  return bcrypt.compare(candidatePassword, this.password);
};

UserSchema.set('toJSON', {
  transform: (_doc, ret) => {
    delete ret.password;
    delete ret.refreshTokens;
    delete ret.emailVerificationToken;
    delete ret.passwordResetToken;
    delete ret.passwordResetExpires;
    return ret;
  },
});

export const User: Model<IUserDocument> = mongoose.model('User', UserSchema);

// ============================================================
// PROJECT SCHEMA
// ============================================================

export interface IProjectDocument extends Document {
  name: string;
  description?: string;
  owner: mongoose.Types.ObjectId;
  members: Array<{ user: mongoose.Types.ObjectId; role: string }>;
  languages: [{
  type: string
}];
  repositoryUrl?: string;
  githubRepoId?: string;
  defaultBranch?: string;
  totalScans: number;
  lastScanAt?: Date;
  qualityScore?: number;
  securityScore?: number;
  isArchived: boolean;
}

const ProjectSchema = new Schema<IProjectDocument>(
  {
    name: {
      type: String,
      required: [true, 'Project name is required'],
      trim: true,
      maxlength: [100, 'Name cannot exceed 100 characters'],
    },
    description: { type: String, maxlength: 500 },
    owner: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    members: [
      {
        user: { type: Schema.Types.ObjectId, ref: 'User' },
        role: { type: String, enum: ['developer', 'team_lead', 'admin'], default: 'developer' },
      },
    ],
    languages: [{ type: String, enum: ['javascript', 'typescript', 'java', 'python'] }],
    repositoryUrl: { type: String },
    githubRepoId: { type: String },
    defaultBranch: { type: String, default: 'main' },
    totalScans: { type: Number, default: 0 },
    lastScanAt: { type: Date },
    qualityScore: { type: Number, min: 0, max: 100 },
    securityScore: { type: Number, min: 0, max: 100 },
    isArchived: { type: Boolean, default: false },
  },
  { timestamps: true }
);

ProjectSchema.index({ owner: 1 });
ProjectSchema.index({ 'members.user': 1 });
ProjectSchema.index({ createdAt: -1 });
ProjectSchema.index({ name: 'text', description: 'text' });

export const Project: Model<IProjectDocument> = mongoose.model('Project', ProjectSchema);

// ============================================================
// SCAN SCHEMA
// ============================================================

export interface IScanDocument extends Document {
  project: mongoose.Types.ObjectId;
  initiatedBy: mongoose.Types.ObjectId;
  status: 'pending' | 'running' | 'completed' | 'failed';
  branch?: string;
  commitHash?: string;
  filesScanned: number;
  linesScanned: number;
  duration?: number;
  uploadedFileKey?: string;
  scores: {
    security: number;
    performance: number;
    maintainability: number;
    readability: number;
    overall: number;
  };
  summary: {
    totalIssues: number;
    critical: number;
    high: number;
    medium: number;
    low: number;
    bugs: number;
    vulnerabilities: number;
    codeSmells: number;
    duplications: number;
  };
  aiReview?: {
    summary: string;
    codeSmells: string[];
    refactoringSuggestions: string[];
    performanceImprovements: string[];
    securityRecommendations: string[];
    bestPractices: string[];
    maintainabilityScore: number;
    readabilityScore: number;
    performanceScore: number;
  };
  errorMessage?: string;
  startedAt?: Date;
  completedAt?: Date;
}

const ScanSchema = new Schema<IScanDocument>(
  {
    project: { type: Schema.Types.ObjectId, ref: 'Project', required: true },
    initiatedBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    status: {
      type: String,
      enum: ['pending', 'running', 'completed', 'failed'],
      default: 'pending',
    },
    branch: { type: String },
    commitHash: { type: String },
    filesScanned: { type: Number, default: 0 },
    linesScanned: { type: Number, default: 0 },
    duration: { type: Number },
    uploadedFileKey: { type: String },
    scores: {
      security: { type: Number, default: 0, min: 0, max: 100 },
      performance: { type: Number, default: 0, min: 0, max: 100 },
      maintainability: { type: Number, default: 0, min: 0, max: 100 },
      readability: { type: Number, default: 0, min: 0, max: 100 },
      overall: { type: Number, default: 0, min: 0, max: 100 },
    },
    summary: {
      totalIssues: { type: Number, default: 0 },
      critical: { type: Number, default: 0 },
      high: { type: Number, default: 0 },
      medium: { type: Number, default: 0 },
      low: { type: Number, default: 0 },
      bugs: { type: Number, default: 0 },
      vulnerabilities: { type: Number, default: 0 },
      codeSmells: { type: Number, default: 0 },
      duplications: { type: Number, default: 0 },
    },
    aiReview: {
      summary: String,
      codeSmells: [String],
      refactoringSuggestions: [String],
      performanceImprovements: [String],
      securityRecommendations: [String],
      bestPractices: [String],
      maintainabilityScore: Number,
      readabilityScore: Number,
      performanceScore: Number,
    },
    errorMessage: { type: String },
    startedAt: { type: Date },
    completedAt: { type: Date },
  },
  { timestamps: true }
);

ScanSchema.index({ project: 1, createdAt: -1 });
ScanSchema.index({ initiatedBy: 1 });
ScanSchema.index({ status: 1 });
ScanSchema.index({ createdAt: -1 });

export const Scan: Model<IScanDocument> = mongoose.model('Scan', ScanSchema);

// ============================================================
// ISSUE SCHEMA
// ============================================================

export interface IIssueDocument extends Document {
  scan: mongoose.Types.ObjectId;
  project: mongoose.Types.ObjectId;
  type: 'bug' | 'security' | 'performance' | 'maintainability' | 'style';
  category: string;
  severity: 'critical' | 'high' | 'medium' | 'low' | 'info';
  title: string;
  description: string;
  filePath: string;
  lineStart: number;
  lineEnd?: number;
  column?: number;
  codeSnippet?: string;
  suggestion?: string;
  isResolved: boolean;
  resolvedBy?: mongoose.Types.ObjectId;
  resolvedAt?: Date;
}

const IssueSchema = new Schema<IIssueDocument>(
  {
    scan: { type: Schema.Types.ObjectId, ref: 'Scan', required: true },
    project: { type: Schema.Types.ObjectId, ref: 'Project', required: true },
    type: {
      type: String,
      enum: ['bug', 'security', 'performance', 'maintainability', 'style'],
      required: true,
    },
    category: { type: String, required: true },
    severity: {
      type: String,
      enum: ['critical', 'high', 'medium', 'low', 'info'],
      required: true,
    },
    title: { type: String, required: true, maxlength: 200 },
    description: { type: String, required: true },
    filePath: { type: String, required: true },
    lineStart: { type: Number, required: true },
    lineEnd: { type: Number },
    column: { type: Number },
    codeSnippet: { type: String, maxlength: 2000 },
    suggestion: { type: String, maxlength: 1000 },
    isResolved: { type: Boolean, default: false },
    resolvedBy: { type: Schema.Types.ObjectId, ref: 'User' },
    resolvedAt: { type: Date },
  },
  { timestamps: true }
);

IssueSchema.index({ scan: 1 });
IssueSchema.index({ project: 1, severity: 1 });
IssueSchema.index({ project: 1, type: 1 });
IssueSchema.index({ project: 1, isResolved: 1 });
IssueSchema.index({ createdAt: -1 });

export const Issue: Model<IIssueDocument> = mongoose.model('Issue', IssueSchema);

// ============================================================
// REPOSITORY SCHEMA
// ============================================================

export interface IRepositoryDocument extends Document {
  project: mongoose.Types.ObjectId;
  owner: mongoose.Types.ObjectId;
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
  lastSyncAt?: Date;
}

const RepositorySchema = new Schema<IRepositoryDocument>(
  {
    project: { type: Schema.Types.ObjectId, ref: 'Project', required: true },
    owner: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    githubRepoId: { type: String, required: true, unique: true },
    name: { type: String, required: true },
    fullName: { type: String, required: true },
    description: { type: String },
    url: { type: String, required: true },
    cloneUrl: { type: String, required: true },
    defaultBranch: { type: String, default: 'main' },
    isPrivate: { type: Boolean, default: false },
    language: { type: String },
    branches: [{ type: String }],
    lastSyncAt: { type: Date },
  },
  { timestamps: true }
);

RepositorySchema.index({ project: 1 });
RepositorySchema.index({ owner: 1 });
RepositorySchema.index({ githubRepoId: 1 });

export const Repository: Model<IRepositoryDocument> = mongoose.model('Repository', RepositorySchema);

// ============================================================
// REPORT SCHEMA
// ============================================================

export interface IReportDocument extends Document {
  scan: mongoose.Types.ObjectId;
  project: mongoose.Types.ObjectId;
  generatedBy: mongoose.Types.ObjectId;
  title: string;
  fileUrl: string;
  fileKey: string;
  fileSize: number;
  format: 'pdf' | 'html' | 'json';
}

const ReportSchema = new Schema<IReportDocument>(
  {
    scan: { type: Schema.Types.ObjectId, ref: 'Scan', required: true },
    project: { type: Schema.Types.ObjectId, ref: 'Project', required: true },
    generatedBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    title: { type: String, required: true },
    fileUrl: { type: String, required: true },
    fileKey: { type: String, required: true },
    fileSize: { type: Number, required: true },
    format: { type: String, enum: ['pdf', 'html', 'json'], default: 'pdf' },
  },
  { timestamps: true }
);

ReportSchema.index({ project: 1, createdAt: -1 });
ReportSchema.index({ scan: 1 });

export const Report: Model<IReportDocument> = mongoose.model('Report', ReportSchema);

// ============================================================
// NOTIFICATION SCHEMA
// ============================================================

export interface INotificationDocument extends Document {
  user: mongoose.Types.ObjectId;
  type: 'scan_started' | 'scan_completed' | 'new_vulnerability' | 'new_bug' | 'report_ready';
  title: string;
  message: string;
  data?: Record<string, unknown>;
  isRead: boolean;
}

const NotificationSchema = new Schema<INotificationDocument>(
  {
    user: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    type: {
      type: String,
      enum: ['scan_started', 'scan_completed', 'new_vulnerability', 'new_bug', 'report_ready'],
      required: true,
    },
    title: { type: String, required: true },
    message: { type: String, required: true },
    data: { type: Schema.Types.Mixed },
    isRead: { type: Boolean, default: false },
  },
  { timestamps: true }
);

NotificationSchema.index({ user: 1, isRead: 1 });
NotificationSchema.index({ user: 1, createdAt: -1 });
// Auto-delete notifications older than 30 days
NotificationSchema.index({ createdAt: 1 }, { expireAfterSeconds: 30 * 24 * 60 * 60 });

export const Notification: Model<INotificationDocument> = mongoose.model('Notification', NotificationSchema);
