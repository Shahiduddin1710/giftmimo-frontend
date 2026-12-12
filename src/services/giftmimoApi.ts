import {
  AuthTokens,
  FamilyProfile,
  FamilyProfileType,
  Gift,
  GiftSender,
  MoneyGift,
  MoneySummary,
  Occasion,
  PaginationMeta,
  User,
} from '@/types/api';
import { apiRequest, apiUploadMultipart } from './apiClient';

interface SuccessEnvelope<T> {
  success: true;
  data: T;
  message?: string;
}

interface PaginatedEnvelope<T> {
  success: true;
  data: T[];
  pagination: PaginationMeta;
}

export interface LocalImageAsset {
  uri: string;
  name?: string;
  type?: string;
}

function appendImageToForm(formData: FormData, image: LocalImageAsset) {
  const filename = image.name || `gift_${Date.now()}.jpg`;
  const mimeType = image.type || 'image/jpeg';
  formData.append('image', {
    uri: image.uri,
    name: filename,
    type: mimeType,
  } as unknown as Blob);
}

export const authApi = {
  register(payload: { fullName: string; email: string; password: string }) {
    return apiRequest<
      SuccessEnvelope<{
        requiresEmailVerification: boolean;
        email: string;
        verificationToken: string;
        emailVerificationSent: boolean;
        retryAfterSeconds: number;
        emailConfigured: boolean;
      }>
    >('/auth/register', { method: 'POST', body: payload, auth: false });
  },

  login(payload: { email: string; password: string }) {
    return apiRequest<SuccessEnvelope<{ user: User; tokens: AuthTokens }>>('/auth/login', {
      method: 'POST',
      body: payload,
      auth: false,
    });
  },

  googleSignIn(idToken: string) {
    return apiRequest<
      SuccessEnvelope<{ user: User; tokens: AuthTokens; isNewUser: boolean }>
    >('/auth/google', { method: 'POST', body: { idToken }, auth: false });
  },

  refresh(refreshToken: string) {
    return apiRequest<SuccessEnvelope<{ user: User; tokens: AuthTokens }>>('/auth/refresh', {
      method: 'POST',
      body: { refreshToken },
      auth: false,
    });
  },

  logout(refreshToken: string | null) {
    return apiRequest<SuccessEnvelope<{ loggedOut: boolean }>>('/auth/logout', {
      method: 'POST',
      body: refreshToken ? { refreshToken } : {},
      auth: false,
    });
  },

  resendVerification(email: string) {
    return apiRequest<
      SuccessEnvelope<{
        emailVerificationSent: boolean;
        retryAfterSeconds: number;
        emailConfigured: boolean;
      }>
    >('/auth/resend-verification', { method: 'POST', body: { email }, auth: false });
  },

  changeVerificationEmail(payload: { verificationToken: string; newEmail: string }) {
    return apiRequest<
      SuccessEnvelope<{
        email: string;
        verificationToken: string;
        emailVerificationSent: boolean;
        retryAfterSeconds: number;
        emailConfigured: boolean;
      }>
    >('/auth/change-verification-email', { method: 'POST', body: payload, auth: false });
  },

  verifyEmail(payload: { email: string; otp: string }) {
    return apiRequest<SuccessEnvelope<{ user: User; tokens: AuthTokens }>>(
      '/auth/verify-email',
      {
        method: 'POST',
        body: payload,
        auth: false,
      }
    );
  },

  forgotPassword(email: string) {
    return apiRequest<
      SuccessEnvelope<{ retryAfterSeconds: number; emailConfigured: boolean }>
    >('/auth/forgot-password', {
      method: 'POST',
      body: { email },
      auth: false,
    });
  },

  verifyResetOtp(payload: { email: string; otp: string }) {
    return apiRequest<
      SuccessEnvelope<{ resetToken: string; expiresInSeconds: number }>
    >('/auth/verify-reset-otp', {
      method: 'POST',
      body: payload,
      auth: false,
    });
  },

  resetPassword(payload: { resetToken: string; newPassword: string }) {
    return apiRequest<SuccessEnvelope<{ reset: boolean }>>('/auth/reset-password', {
      method: 'POST',
      body: payload,
      auth: false,
    });
  },
};

export const usersApi = {
  getMe() {
    return apiRequest<SuccessEnvelope<{ user: User }>>('/users/me');
  },

  updateMe(payload: { fullName?: string; onboardingCompleted?: boolean }) {
    return apiRequest<SuccessEnvelope<{ user: User }>>('/users/me', {
      method: 'PATCH',
      body: payload,
    });
  },

  uploadAvatar(image: LocalImageAsset, onProgress?: (fraction: number) => void) {
    const formData = new FormData();
    appendImageToForm(formData, image);
    return apiUploadMultipart<SuccessEnvelope<{ user: User }>>('/users/me/avatar', {
      method: 'POST',
      formData,
      onProgress,
    });
  },

  removeAvatar() {
    return apiRequest<SuccessEnvelope<{ user: User }>>('/users/me/avatar', {
      method: 'DELETE',
    });
  },

  changePassword(payload: { currentPassword: string; newPassword: string }) {
    return apiRequest<SuccessEnvelope<{ updated: boolean }>>('/users/me/change-password', {
      method: 'POST',
      body: payload,
    });
  },

  deleteAccount() {
    return apiRequest<SuccessEnvelope<{ deleted: boolean }>>('/users/me', {
      method: 'DELETE',
    });
  },
};

export const familyApi = {
  list() {
    return apiRequest<SuccessEnvelope<{ profiles: FamilyProfile[] }>>('/family-profiles');
  },

  create(payload: { name: string; type: FamilyProfileType }) {
    return apiRequest<SuccessEnvelope<{ profile: FamilyProfile }>>('/family-profiles', {
      method: 'POST',
      body: payload,
    });
  },

  update(id: string, payload: { name?: string; type?: FamilyProfileType }) {
    return apiRequest<SuccessEnvelope<{ profile: FamilyProfile }>>(`/family-profiles/${id}`, {
      method: 'PATCH',
      body: payload,
    });
  },

  remove(id: string) {
    return apiRequest<SuccessEnvelope<{ deleted: boolean }>>(`/family-profiles/${id}`, {
      method: 'DELETE',
    });
  },
};

export interface OccasionsQueryParams {
  page?: number;
  limit?: number;
  q?: string;
  familyProfileId?: string;
  hasGifts?: 'true' | 'false';
  hasMoney?: 'true' | 'false';
  fromDate?: string;
  toDate?: string;
  sort?: 'newest' | 'oldest' | 'name_asc' | 'most_gifts' | 'highest_money';
}

export const occasionsApi = {
  list(params: OccasionsQueryParams = {}, signal?: AbortSignal) {
    const search = new URLSearchParams();
    if (params.page) search.set('page', String(params.page));
    if (params.limit) search.set('limit', String(params.limit));
    if (params.q) search.set('q', params.q);
    if (params.familyProfileId) search.set('familyProfileId', params.familyProfileId);
    if (params.hasGifts) search.set('hasGifts', params.hasGifts);
    if (params.hasMoney) search.set('hasMoney', params.hasMoney);
    if (params.fromDate) search.set('fromDate', params.fromDate);
    if (params.toDate) search.set('toDate', params.toDate);
    if (params.sort) search.set('sort', params.sort);
    const qs = search.toString();
    return apiRequest<
      SuccessEnvelope<{
        occasions: Occasion[];
        pagination?: PaginationMeta;
      }>
    >(`/occasions${qs ? `?${qs}` : ''}`, { signal });
  },

  getById(id: string, page = 1, limit = 20) {
    return apiRequest<
      SuccessEnvelope<{
        occasion: Occasion;
        gifts: Gift[];
        moneyGifts: MoneyGift[];
        pagination: PaginationMeta;
      }>
    >(`/occasions/${id}?page=${page}&limit=${limit}`);
  },

  create(payload: { name: string; date?: string | null; notes?: string | null; icon?: string | null }) {
    return apiRequest<SuccessEnvelope<{ occasion: Occasion }>>('/occasions', {
      method: 'POST',
      body: payload,
    });
  },

  update(
    id: string,
    payload: { name?: string; date?: string | null; notes?: string | null; icon?: string | null }
  ) {
    return apiRequest<SuccessEnvelope<{ occasion: Occasion }>>(`/occasions/${id}`, {
      method: 'PATCH',
      body: payload,
    });
  },

  remove(id: string) {
    return apiRequest<SuccessEnvelope<{ deleted: boolean }>>(`/occasions/${id}`, {
      method: 'DELETE',
    });
  },
};

export const sendersApi = {
  list(q?: string) {
    const query = q ? `?q=${encodeURIComponent(q)}` : '';
    return apiRequest<SuccessEnvelope<{ senders: GiftSender[] }>>(`/senders${query}`);
  },

  getById(id: string, page = 1, limit = 20) {
    return apiRequest<
      SuccessEnvelope<{
        sender: GiftSender;
        gifts: Gift[];
        pagination: PaginationMeta;
      }>
    >(`/senders/${id}?page=${page}&limit=${limit}`);
  },

  create(payload: { name: string; relationship?: string | null; notes?: string | null }) {
    return apiRequest<SuccessEnvelope<{ sender: GiftSender }>>('/senders', {
      method: 'POST',
      body: payload,
    });
  },

  update(
    id: string,
    payload: { name?: string; relationship?: string | null; notes?: string | null }
  ) {
    return apiRequest<SuccessEnvelope<{ sender: GiftSender }>>(`/senders/${id}`, {
      method: 'PATCH',
      body: payload,
    });
  },

  remove(id: string) {
    return apiRequest<SuccessEnvelope<{ deleted: boolean }>>(`/senders/${id}`, {
      method: 'DELETE',
    });
  },
};

export interface GiftsQueryParams {
  page?: number;
  limit?: number;
  q?: string;
  familyProfileId?: string;
  occasionId?: string;
  senderId?: string;
  category?: string;
  sort?: 'newest' | 'oldest' | 'title_asc';
}

export interface GiftMutationPayload {
  title?: string | null;
  senderName?: string | null;
  senderId?: string | null;
  occasionName?: string | null;
  occasionId?: string | null;
  familyProfileId?: string | null;
  category?: string | null;
  receivedDate?: string;
  notes?: string | null;
}

function buildGiftFormData(payload: GiftMutationPayload, image?: LocalImageAsset | null): FormData {
  const formData = new FormData();
  if (image) {
    appendImageToForm(formData, image);
  }
  const entries: [string, string | null | undefined][] = [
    ['title', payload.title],
    ['senderName', payload.senderName],
    ['senderId', payload.senderId],
    ['occasionName', payload.occasionName],
    ['occasionId', payload.occasionId],
    ['familyProfileId', payload.familyProfileId],
    ['category', payload.category],
    ['receivedDate', payload.receivedDate],
    ['notes', payload.notes],
  ];
  for (const [key, value] of entries) {
    if (value !== undefined) {
      formData.append(key, value === null ? '' : value);
    }
  }
  return formData;
}

export const giftsApi = {
  list(params: GiftsQueryParams = {}, signal?: AbortSignal) {
    const search = new URLSearchParams();
    if (params.page) search.set('page', String(params.page));
    if (params.limit) search.set('limit', String(params.limit));
    if (params.q) search.set('q', params.q);
    if (params.familyProfileId) search.set('familyProfileId', params.familyProfileId);
    if (params.occasionId) search.set('occasionId', params.occasionId);
    if (params.senderId) search.set('senderId', params.senderId);
    if (params.category) search.set('category', params.category);
    if (params.sort) search.set('sort', params.sort);
    const qs = search.toString();
    return apiRequest<PaginatedEnvelope<Gift>>(`/gifts${qs ? `?${qs}` : ''}`, { signal });
  },

  getById(id: string) {
    return apiRequest<SuccessEnvelope<{ gift: Gift }>>(`/gifts/${id}`);
  },

  create(
    payload: GiftMutationPayload,
    image: LocalImageAsset,
    options?: { onProgress?: (fraction: number) => void; signal?: AbortSignal }
  ) {
    const formData = buildGiftFormData(payload, image);
    return apiUploadMultipart<SuccessEnvelope<{ gift: Gift }>>('/gifts', {
      method: 'POST',
      formData,
      onProgress: options?.onProgress,
      signal: options?.signal,
    });
  },

  update(
    id: string,
    payload: GiftMutationPayload,
    image?: LocalImageAsset | null,
    options?: { onProgress?: (fraction: number) => void; signal?: AbortSignal }
  ) {
    if (image) {
      const formData = buildGiftFormData(payload, image);
      return apiUploadMultipart<SuccessEnvelope<{ gift: Gift }>>(`/gifts/${id}`, {
        method: 'PATCH',
        formData,
        onProgress: options?.onProgress,
        signal: options?.signal,
      });
    }

    return apiRequest<SuccessEnvelope<{ gift: Gift }>>(`/gifts/${id}`, {
      method: 'PATCH',
      body: payload,
      signal: options?.signal,
    });
  },

  remove(id: string) {
    return apiRequest<SuccessEnvelope<{ deleted: boolean }>>(`/gifts/${id}`, {
      method: 'DELETE',
    });
  },
};

export interface MoneyQueryParams {
  page?: number;
  limit?: number;
  q?: string;
  familyProfileId?: string;
  occasionId?: string;
  senderName?: string;
  fromDate?: string;
  toDate?: string;
  sort?: 'newest' | 'oldest' | 'amount_desc' | 'amount_asc';
}

export interface MoneyMutationPayload {
  amountPaise?: number;
  amount?: string;
  senderName?: string;
  relationship?: string | null;
  familyProfileId?: string | null;
  recipientName?: string | null;
  occasionId?: string | null;
  occasionName?: string | null;
  receivedDate?: string;
  notes?: string | null;
}

function buildMoneyQueryString(params: MoneyQueryParams = {}): string {
  const search = new URLSearchParams();
  if (params.page) search.set('page', String(params.page));
  if (params.limit) search.set('limit', String(params.limit));
  if (params.q) search.set('q', params.q);
  if (params.familyProfileId) search.set('familyProfileId', params.familyProfileId);
  if (params.occasionId) search.set('occasionId', params.occasionId);
  if (params.senderName) search.set('senderName', params.senderName);
  if (params.fromDate) search.set('fromDate', params.fromDate);
  if (params.toDate) search.set('toDate', params.toDate);
  if (params.sort) search.set('sort', params.sort);
  const qs = search.toString();
  return qs ? `?${qs}` : '';
}

export const moneyApi = {
  summary(params: Omit<MoneyQueryParams, 'page' | 'limit' | 'sort'> = {}, signal?: AbortSignal) {
    return apiRequest<SuccessEnvelope<{ summary: MoneySummary }>>(
      `/money/summary${buildMoneyQueryString(params)}`,
      { signal }
    );
  },

  list(params: MoneyQueryParams = {}, signal?: AbortSignal) {
    return apiRequest<PaginatedEnvelope<MoneyGift>>(
      `/money${buildMoneyQueryString(params)}`,
      { signal }
    );
  },

  getById(id: string) {
    return apiRequest<SuccessEnvelope<{ moneyGift: MoneyGift }>>(`/money/${id}`);
  },

  create(payload: MoneyMutationPayload) {
    return apiRequest<SuccessEnvelope<{ moneyGift: MoneyGift }>>('/money', {
      method: 'POST',
      body: payload,
    });
  },

  update(id: string, payload: MoneyMutationPayload) {
    return apiRequest<SuccessEnvelope<{ moneyGift: MoneyGift }>>(`/money/${id}`, {
      method: 'PATCH',
      body: payload,
    });
  },

  remove(id: string) {
    return apiRequest<SuccessEnvelope<{ deleted: boolean }>>(`/money/${id}`, {
      method: 'DELETE',
    });
  },
};
