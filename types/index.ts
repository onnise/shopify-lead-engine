export type LeadStatus =
  | "DISCOVERED"
  | "ANALYZING"
  | "ANALYZED"
  | "CONTACTED"
  | "RESPONDED"
  | "MEETING_SCHEDULED"
  | "PROPOSAL_SENT"
  | "NEGOTIATING"
  | "CLOSED_WON"
  | "CLOSED_LOST";

export type EmailType = "COLD" | "FOLLOW_UP_1" | "FOLLOW_UP_2" | "FOLLOW_UP_3" | "BREAKUP";
export type EmailStatus = "DRAFT" | "SCHEDULED" | "SENT" | "OPENED" | "REPLIED" | "BOUNCED";

export interface Lead {
  id: string;
  shopifyUrl: string;
  storeName: string;
  ownerEmail?: string | null;
  ownerName?: string | null;
  niche?: string | null;
  subcategory?: string | null;
  country?: string | null;
  monthlyRevenue?: string | null;
  employeeCount?: number | null;
  platform?: string | null;
  techStack?: string | null;
  socialLinks?: string | null;
  status: LeadStatus;
  score: number;
  tags: string[];
  notes?: string | null;
  source?: string | null;
  discoveredAt: string;
  updatedAt: string;
  analysis?: StoreAnalysis | null;
  outreachEmails?: OutreachEmail[];
  pipelineLead?: PipelineLead | null;
  activities?: Activity[];
}

export interface ScoreDimension {
  label: string;
  score: number;
  icon: string;
  color: string;
}

export interface Finding {
  category: string;
  severity: "critical" | "high" | "medium" | "low";
  title: string;
  description: string;
  impact: string;
  estimatedRevenueLoss?: string;
}

export interface Recommendation {
  priority: 1 | 2 | 3;
  category: string;
  title: string;
  description: string;
  effort: "low" | "medium" | "high";
  impact: "low" | "medium" | "high";
  estimatedLift: string;
  howToFix: string;
}

export interface Opportunity {
  title: string;
  description: string;
  estimatedValue: string;
  timeframe: string;
}

export interface StoreAnalysis {
  id: string;
  leadId: string;
  overallScore: number;
  uxScore: number;
  croScore: number;
  seoScore: number;
  speedScore: number;
  brandingScore: number;
  accessibilityScore: number;
  technicalScore: number;
  pageTitle?: string | null;
  metaDescription?: string | null;
  hasSSL: boolean;
  hasMobileMenu: boolean;
  hasLiveChat: boolean;
  hasReviews: boolean;
  hasUrgency: boolean;
  hasTrustBadges: boolean;
  hasReturnPolicy: boolean;
  hasSearchBar: boolean;
  hasBlog: boolean;
  hasEmailCapture: boolean;
  hasExitIntent: boolean;
  hasUpsells: boolean;
  loadTimeSeconds?: number | null;
  imageCount?: number | null;
  productCount?: number | null;
  detectedApps: string[];
  findings: Finding[];
  recommendations: Recommendation[];
  opportunities: Opportunity[];
  aiSummary?: string | null;
  estimatedRevenueLoss?: string | null;
  analyzedAt: string;
}

export interface OutreachEmail {
  id: string;
  leadId: string;
  subject: string;
  body: string;
  type: EmailType;
  status: EmailStatus;
  sentAt?: string | null;
  openedAt?: string | null;
  repliedAt?: string | null;
  followUpAt?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface PipelineStage {
  id: string;
  name: string;
  order: number;
  color: string;
  description?: string | null;
  leads?: PipelineLead[];
}

export interface PipelineLead {
  id: string;
  leadId: string;
  stageId: string;
  dealValue?: number | null;
  probability?: number | null;
  expectedClose?: string | null;
  notes?: string | null;
  movedAt: string;
  lead?: Lead;
  stage?: PipelineStage;
}

export interface Activity {
  id: string;
  leadId: string;
  type: string;
  title: string;
  description?: string | null;
  metadata?: string | null;
  createdAt: string;
}

export interface Campaign {
  id: string;
  name: string;
  description?: string | null;
  type: string;
  status: string;
  subject?: string | null;
  body?: string | null;
  targetNiche?: string | null;
  targetScore: number;
  sentCount: number;
  openCount: number;
  replyCount: number;
  scheduledAt?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface DashboardStats {
  totalLeads: number;
  analyzedLeads: number;
  contactedLeads: number;
  closedWon: number;
  totalPipelineValue: number;
  avgLeadScore: number;
  emailsSent: number;
  responseRate: number;
  recentLeads: Lead[];
  scoreDistribution: { range: string; count: number }[];
  statusBreakdown: { status: string; count: number }[];
  weeklyActivity: { day: string; leads: number; emails: number }[];
}

export interface AIMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  timestamp: string;
}

export interface DiscoveryConfig {
  niche: string;
  country?: string;
  minScore?: number;
  sources: ("google" | "builtwith" | "shopify_plus" | "product_hunt")[];
  limit: number;
}
