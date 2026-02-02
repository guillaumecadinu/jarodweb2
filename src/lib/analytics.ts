import { supabase } from '@/integrations/supabase/client';
import type { Json } from '@/integrations/supabase/types';

// Simple session ID for grouping events
const getSessionId = (): string => {
  let sessionId = sessionStorage.getItem('analytics_session');
  if (!sessionId) {
    sessionId = crypto.randomUUID();
    sessionStorage.setItem('analytics_session', sessionId);
  }
  return sessionId;
};

// Core tracking function - logs directly to Supabase
const trackEvent = async (eventName: string, properties: Record<string, unknown> = {}) => {
  try {
    const { error } = await supabase.from('analytics_events').insert([{
      event_name: eventName,
      device: (properties.device as string) || 'unknown',
      properties: properties as Json,
      session_id: getSessionId(),
      user_agent: navigator.userAgent,
    }]);
    
    if (error) {
      console.warn('Analytics event failed:', error.message);
    } else {
      console.log(`📊 Event tracked: ${eventName}`, properties);
    }
  } catch (err) {
    console.warn('Analytics tracking error:', err);
  }
};

// Initialize analytics (no-op now, kept for compatibility)
export const initAnalytics = () => {
  console.log('Supabase analytics initialized');
};

// ============================================
// Mobile CRO Tracking Events
// ============================================

export const trackMobileHeroView = () => {
  trackEvent('mobile_hero_viewed', { device: 'mobile', section: 'hero' });
};

export const trackMobileEmailFocus = () => {
  trackEvent('mobile_email_focus', { device: 'mobile', action: 'email_field_focused' });
};

export const trackMobileEmailSubmit = (success: boolean, email?: string) => {
  trackEvent('mobile_email_submit', {
    device: 'mobile',
    success,
    email_domain: email?.split('@')[1] || 'unknown',
  });
};

export const trackMobileEmailSuccess = () => {
  trackEvent('mobile_email_success', { device: 'mobile', conversion: true });
};

export const trackMobileCTAView = (location: string) => {
  trackEvent('mobile_cta_viewed', { device: 'mobile', location });
};

export const trackMobileBannerDismiss = () => {
  trackEvent('mobile_banner_dismissed', { device: 'mobile' });
};

// ============================================
// General Tracking Events
// ============================================

export const trackPageView = (page: string, isMobile: boolean) => {
  trackEvent('page_view', { page, device: isMobile ? 'mobile' : 'desktop' });
};

export const identifyUser = (userId: string, traits?: Record<string, unknown>) => {
  trackEvent('user_identified', { user_id: userId, ...traits });
};

export const resetUser = () => {
  sessionStorage.removeItem('analytics_session');
};

// ============================================
// Funnel Tracking Events (Phase 1)
// ============================================

export const trackSignupStarted = () => {
  trackEvent('signup_started', { step: 'auth_page_viewed' });
};

export const trackSignupCompleted = (method: 'email' | 'google') => {
  trackEvent('signup_completed', { method });
};

export const trackFirstImport = () => {
  trackEvent('first_import', { milestone: true });
};

export const trackFirstInvoice = () => {
  trackEvent('first_invoice', { milestone: true });
};
