/**
 * FaultNova - Centralized Branding Configuration
 * 
 * Single source of truth for product name, taglines, category, and metadata.
 */

export const BRANDING = {
  APP_NAME: 'FaultNova',
  APP_SHORT_NAME: 'FaultNova',
  CATEGORY: 'AI-Powered Software Testing & Verification Platform',
  PRIMARY_TAGLINE: 'Discover Failures. Build Resilience.',
  SECONDARY_DESCRIPTION: 'Intelligent Testing. Autonomous Discovery.',
  DESCRIPTION: 'FaultNova is an AI-powered autonomous software testing and verification platform.',
  VERSION: '1.0.0',
  BUILD_HASH: 'c8f94e2',
  COPYRIGHT: `Copyright © 2026 FaultNova Project Contributors.`,
} as const;

export type BrandingConfig = typeof BRANDING;
