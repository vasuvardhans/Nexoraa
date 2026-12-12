export type NavTab =
  | 'overview'
  | 'portfolio'
  | 'create-opportunity'
  | 'matches'
  | 'exchanges'
  | 'messages'
  | 'collaborations'
  | 'notifications'
  | 'readme'
  | 'settings';

export interface UserSkill {
  id: number;
  skill_name: string;
  proficiency: 'Beginner' | 'Intermediate' | 'Advanced' | 'Expert' | string;
  years_experience: number;
}

export interface PortfolioProject {
  id: number;
  title: string;
  description: string;
  technologies: string[];
  project_url: string;
  github_url: string;
  created_at?: string;
}

export interface ServiceItem {
  id: number;
  title: string;
  description: string;
  category: string;
  delivery_format: string;
}

export interface UserReview {
  id: number;
  reviewer_id: number;
  reviewer_name: string;
  reviewer_headline: string;
  rating: number;
  comment: string;
  created_at: string;
}

export interface UserProfileBundle {
  id: number;
  email: string;
  full_name: string;
  category: string;
  is_demo: boolean;
  is_verified: boolean;
  onboarding_completed: boolean;
  created_at: string;
  profile: {
    avatar_url: string;
    headline: string;
    location: string;
    profession: string;
    bio: string;
    interests: string[];
    experience_level: string;
    languages: string[];
    preferred_collaboration_type: string;
    looking_for: string[];
  };
  skills: UserSkill[];
  projects: PortfolioProject[];
  services: ServiceItem[];
  opportunities: OpportunityItem[];
  reviews: UserReview[];
  average_rating: number | null;
  completed_collaborations: number;
  profile_completion: number;
  verification_criteria?: { label: string; met: boolean }[];
}

export interface OpportunityItem {
  id: number;
  user_id: number;
  creator_name?: string;
  creator_headline?: string;
  creator_is_demo?: boolean;
  creator_is_verified?: boolean;
  title: string;
  description: string;
  natural_prompt: string;
  skills_offered: string[];
  skills_required: string[];
  resources_offered: string[];
  resources_required: string[];
  collaboration_objectives: string;
  category: string;
  experience_requirement: string;
  preferred_collaboration_type: string;
  expected_outcome: string;
  status: string;
  created_at: string;
}

export interface ExtractedIntent {
  title: string;
  skills_offered: string[];
  skills_required: string[];
  resources_offered: string[];
  resources_required: string[];
  collaboration_objectives: string;
  category: string;
  experience_requirement: string;
  preferred_collaboration_type: string;
  expected_outcome: string;
  provider?: string;
}

export interface MatchScoreBreakdown {
  need_fulfillment: number;
  mutual_reciprocity: number;
  semantic_alignment: number;
  profile_compatibility: number;
}

export interface MatchResult {
  user_id: number;
  full_name: string;
  headline: string;
  category: string;
  location: string;
  experience_level: string;
  preferred_collaboration_type: string;
  is_demo: boolean;
  is_verified: boolean;
  skills_offered: string[];
  services_offered: string[];
  requirements: string[];
  match_score: number;
  breakdown: MatchScoreBreakdown;
  what_they_contribute: string[];
  what_they_receive: string[];
  rationale: string;
  active_opportunity_id: number | null;
  active_opportunity_title: string | null;
}

export interface ExchangeEdge {
  from_user_id: number;
  from_name: string;
  to_user_id: number;
  to_name: string;
  skill_exchanged: string;
  match_type: 'exact' | 'semantic';
  strength: number;
}

export interface DiscoveredCycle {
  cycle_signature: string;
  cycle_length: number;
  is_mutually_beneficial: boolean;
  includes_current_user: boolean;
  average_strength: number;
  participants: {
    user_id: number;
    full_name: string;
    headline: string;
    category: string;
    is_demo: boolean;
    is_verified: boolean;
    gives_skill: string;
    gives_to_name: string;
    gives_to_user_id: number;
    receives_skill: string;
    receives_from_name: string;
    receives_from_user_id: number;
  }[];
  edges: ExchangeEdge[];
  existing_exchange_id: number | null;
  existing_status: string | null;
}

export interface StoredExchangeNetwork {
  id: number;
  cycle_signature: string;
  title: string;
  cycle_length: number;
  status: 'proposed' | 'awaiting_confirmation' | 'accepted' | 'active' | 'completed' | 'cancelled' | string;
  agreement_summary: string;
  created_by: number;
  created_at: string;
  participants: {
    user_id: number;
    full_name: string;
    headline: string;
    is_demo: boolean;
    is_verified: boolean;
    position: number;
    gives_skill: string;
    receives_skill: string;
    gives_to_user_id: number;
    gives_to_name: string;
    receives_from_user_id: number;
    receives_from_name: string;
    confirmed: boolean;
    confirmed_at: string | null;
  }[];
}

export interface CollaborationRequestItem {
  id: number;
  sender_id: number;
  sender_name: string;
  sender_headline: string;
  sender_is_demo: boolean;
  receiver_id: number;
  receiver_name: string;
  receiver_headline: string;
  receiver_is_demo: boolean;
  opportunity_id: number | null;
  title: string;
  message: string;
  proposed_offer: string;
  proposed_need: string;
  status: 'pending' | 'changes_proposed' | 'accepted' | 'rejected' | 'withdrawn' | 'completed' | string;
  proposed_changes: string;
  created_at: string;
  updated_at: string;
}

export interface ConversationSummary {
  partner_id: number;
  partner_name: string;
  partner_headline: string;
  partner_is_demo: boolean;
  partner_is_verified: boolean;
  last_message: string;
  last_message_at: string;
  unread_count: number;
}

export interface MessageItem {
  id: number;
  sender_id: number;
  receiver_id: number;
  collaboration_id: number | null;
  content: string;
  is_read: boolean;
  created_at: string;
}

export interface NotificationItem {
  id: number;
  type: string;
  title: string;
  body: string;
  link_tab: NavTab | string;
  related_id: number | null;
  is_read: boolean;
  created_at: string;
}

export interface DemoAccountPreview {
  id: number;
  email: string;
  full_name: string;
  category: string;
  headline: string;
  offers: string[];
  needs: string[];
  cycle_group: string;
}

export interface ProjectSkillAssessment {
  skill: string;
  category: string;
  priority: 'Essential' | 'Recommended' | string;
  reason: string;
  status: 'covered' | 'missing';
  covered_by_portfolio_skill?: string;
}

export interface BestRatedCandidate {
  user_id: number;
  full_name: string;
  headline: string;
  category: string;
  location: string;
  is_demo: boolean;
  is_verified: boolean;
  average_rating: number | null;
  review_count: number;
  completed_collaborations: number;
  matched_skill: string;
  match_type: 'exact' | 'semantic';
  skill_strength: number;
  proficiency: string;
  years_experience: number;
  offers: string[];
  needs: string[];
  latest_review_snippet: string | null;
}

export interface MissingSkillMatchGroup {
  missing_skill: string;
  category: string;
  priority: string;
  reason: string;
  candidates: BestRatedCandidate[];
}

export interface ProjectGapAnalysisResult {
  project_title: string;
  project_summary: string;
  suggested_category: string;
  provider: string;
  user_portfolio_skills: string[];
  required_skills: ProjectSkillAssessment[];
  covered_skills: ProjectSkillAssessment[];
  missing_skills: MissingSkillMatchGroup[];
}

