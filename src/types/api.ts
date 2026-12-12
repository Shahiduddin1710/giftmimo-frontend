export interface UserStats {
  giftsCount: number;
  occasionsCount: number;
  familyProfilesCount: number;
  sendersCount: number;
  moneyGiftsCount?: number;
}

export interface User {
  id: string;
  email: string;
  fullName: string;
  avatarUrl: string | null;
  emailVerified: boolean;
  onboardingCompleted: boolean;
  hasPassword: boolean;
  createdAt: string;
  stats?: UserStats;
}

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
}

export type FamilyProfileType = 'MYSELF' | 'CHILD' | 'FAMILY' | 'OTHER';

export interface FamilyProfile {
  id: string;
  name: string;
  type: FamilyProfileType;
  giftsCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface OccasionMoneyPreview {
  id: string;
  amountPaise: number;
  senderName: string;
  receivedDate: string;
  familyProfile: {
    id: string;
    name: string;
    type: FamilyProfileType;
  } | null;
}

export interface Occasion {
  id: string;
  name: string;
  date: string | null;
  icon: string | null;
  notes: string | null;
  giftsCount: number;
  moneyCount?: number;
  totalMoneyPaise?: number;
  familyProfiles?: {
    id: string;
    name: string;
    type: FamilyProfileType;
  }[];
  coverThumbnailUrl: string | null;
  giftThumbnails?: string[];
  recentMoneyGifts?: OccasionMoneyPreview[];
  createdAt: string;
  updatedAt: string;
}

export interface GiftSender {
  id: string;
  name: string;
  relationship: string | null;
  notes: string | null;
  giftsCount: number;
  lastGiftedAt: string | null;
  latestGiftThumbnailUrl: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface Gift {
  id: string;
  title: string | null;
  notes: string | null;
  category: string | null;
  receivedDate: string;
  imageUrl: string;
  thumbnailUrl: string;
  imageWidth: number | null;
  imageHeight: number | null;
  sender: {
    id: string;
    name: string;
    relationship: string | null;
  } | null;
  occasion: {
    id: string;
    name: string;
    date: string | null;
    icon: string | null;
  } | null;
  familyProfile: {
    id: string;
    name: string;
    type: FamilyProfileType;
  } | null;
  createdAt: string;
  updatedAt: string;
}

export interface MoneyGift {
  id: string;
  amountPaise: number;
  senderName: string;
  relationship: string | null;
  notes: string | null;
  receivedDate: string;
  occasion: {
    id: string;
    name: string;
    date: string | null;
    icon: string | null;
  } | null;
  familyProfile: {
    id: string;
    name: string;
    type: FamilyProfileType;
  } | null;
  createdAt: string;
  updatedAt: string;
}

export interface MoneyRecipientTotal {
  familyProfileId: string | null;
  name: string;
  type: FamilyProfileType | null;
  totalPaise: number;
  count: number;
}

export interface MoneyRecentSender {
  name: string;
  relationship: string | null;
}

export interface MoneySummary {
  totalPaise: number;
  totalCount: number;
  filteredTotalPaise: number;
  filteredCount: number;
  byRecipient: MoneyRecipientTotal[];
  recentSenders: MoneyRecentSender[];
}

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasMore: boolean;
}

export interface PendingVerification {
  email: string;
  verificationToken: string;
  resendAvailableAt: number;
}

export interface ApiErrorPayload {
  code: string;
  message: string;
  details?: Record<string, unknown> | { field: string; message: string }[];
}
