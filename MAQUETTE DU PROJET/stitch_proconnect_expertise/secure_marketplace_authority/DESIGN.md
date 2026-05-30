---
name: Secure Marketplace Authority
colors:
  surface: '#f7f9fb'
  surface-dim: '#d8dadc'
  surface-bright: '#f7f9fb'
  surface-container-lowest: '#ffffff'
  surface-container-low: '#f2f4f6'
  surface-container: '#eceef0'
  surface-container-high: '#e6e8ea'
  surface-container-highest: '#e0e3e5'
  on-surface: '#191c1e'
  on-surface-variant: '#45464d'
  inverse-surface: '#2d3133'
  inverse-on-surface: '#eff1f3'
  outline: '#76777d'
  outline-variant: '#c6c6cd'
  surface-tint: '#565e74'
  primary: '#000000'
  on-primary: '#ffffff'
  primary-container: '#131b2e'
  on-primary-container: '#7c839b'
  inverse-primary: '#bec6e0'
  secondary: '#006c49'
  on-secondary: '#ffffff'
  secondary-container: '#6cf8bb'
  on-secondary-container: '#00714d'
  tertiary: '#000000'
  on-tertiary: '#ffffff'
  tertiary-container: '#0d1c2f'
  on-tertiary-container: '#76859b'
  error: '#ba1a1a'
  on-error: '#ffffff'
  error-container: '#ffdad6'
  on-error-container: '#93000a'
  primary-fixed: '#dae2fd'
  primary-fixed-dim: '#bec6e0'
  on-primary-fixed: '#131b2e'
  on-primary-fixed-variant: '#3f465c'
  secondary-fixed: '#6ffbbe'
  secondary-fixed-dim: '#4edea3'
  on-secondary-fixed: '#002113'
  on-secondary-fixed-variant: '#005236'
  tertiary-fixed: '#d5e3fd'
  tertiary-fixed-dim: '#b9c7e0'
  on-tertiary-fixed: '#0d1c2f'
  on-tertiary-fixed-variant: '#3a485c'
  background: '#f7f9fb'
  on-background: '#191c1e'
  surface-variant: '#e0e3e5'
typography:
  h1:
    fontFamily: Manrope
    fontSize: 48px
    fontWeight: '700'
    lineHeight: '1.2'
    letterSpacing: -0.02em
  h2:
    fontFamily: Manrope
    fontSize: 36px
    fontWeight: '700'
    lineHeight: '1.2'
    letterSpacing: -0.01em
  h3:
    fontFamily: Manrope
    fontSize: 24px
    fontWeight: '600'
    lineHeight: '1.3'
    letterSpacing: '0'
  body-lg:
    fontFamily: Inter
    fontSize: 18px
    fontWeight: '400'
    lineHeight: '1.6'
    letterSpacing: '0'
  body-md:
    fontFamily: Inter
    fontSize: 16px
    fontWeight: '400'
    lineHeight: '1.6'
    letterSpacing: '0'
  body-sm:
    fontFamily: Inter
    fontSize: 14px
    fontWeight: '400'
    lineHeight: '1.5'
    letterSpacing: '0'
  label-md:
    fontFamily: Inter
    fontSize: 14px
    fontWeight: '600'
    lineHeight: '1'
    letterSpacing: 0.02em
  label-sm:
    fontFamily: Inter
    fontSize: 12px
    fontWeight: '500'
    lineHeight: '1'
    letterSpacing: 0.04em
  button:
    fontFamily: Inter
    fontSize: 16px
    fontWeight: '600'
    lineHeight: '1'
    letterSpacing: 0.01em
rounded:
  sm: 0.25rem
  DEFAULT: 0.5rem
  md: 0.75rem
  lg: 1rem
  xl: 1.5rem
  full: 9999px
spacing:
  container-max: 1280px
  gutter: 1.5rem
  margin-x: 2rem
  stack-xs: 0.5rem
  stack-md: 1rem
  stack-lg: 2rem
  section-gap: 5rem
---

## Brand & Style

The brand personality of this design system is rooted in **unwavering reliability, expert-level professionalism, and technological foresight**. It is designed to facilitate high-stakes service transactions where trust is the primary currency. The target audience includes enterprise procurement officers and specialized independent professionals who value efficiency and security over decorative trends.

The design style follows a **Modern Corporate** aesthetic with a refined **Tonal Layering** approach. It leverages high-quality whitespace to reduce cognitive load and emphasizes clarity through a "form follows function" philosophy. The visual language conveys security not through heavy barriers, but through precision, structural alignment, and subtle depth that suggests a robust, multi-layered architecture.

## Colors

The palette is anchored by **Deep Slate (Primary)**, a color that evokes the stability of a financial institution. This is complemented by **Emerald Green (Secondary)**, used strategically as a sophisticated accent to signal success, verification, and "go" states.

- **Primary (#0F172A):** Used for core branding, navigation backgrounds, and primary headings to establish authority.
- **Secondary (#10B981):** A high-performance emerald used for primary calls-to-action, status indicators (Active/Verified), and subtle success accents.
- **Neutral High (#F8FAFC):** The foundational canvas color, providing a crisp, airy environment that emphasizes content clarity.
- **Neutral Mids (#64748B):** Professional grays used for secondary text and borders to maintain a low-noise interface.

The color mode is strictly **light**, utilizing high-contrast ratios to ensure accessibility and a clean "paper-like" professional feel.

## Typography

This design system utilizes a dual-font strategy to balance character with utility. **Manrope** is used for headings to provide a modern, refined, and geometric feel that distinguishes the platform's innovative edge. **Inter** is used for all functional text, UI labels, and body copy to ensure maximum readability and a systematic, institutional feel.

Typography should favor generous line heights for long-form content to maintain the "clean" aesthetic. Headlines use slight negative letter spacing to feel tighter and more premium. All labels and functional text should prioritize legibility over stylistic flair.

## Layout & Spacing

The layout philosophy follows a **Fixed Grid** model for desktop to ensure a controlled, premium viewing experience, transitioning to a fluid model for tablets and mobile. A 12-column grid is the standard, with elements typically spanning increments of 3 or 4 columns to create a balanced, asymmetrical rhythm.

Spacing is governed by an 8pt linear scale. **Generous vertical whitespace (Section Gaps)** is essential to separate different types of service offerings and prevent the platform from feeling like a cluttered directory. "Breathing room" is treated as a functional element that increases user trust by allowing for clear information digestion.

## Elevation & Depth

Hierarchy is established through **Ambient Shadows** and **Tonal Layering**. Unlike consumer apps with high-vibrancy shadows, this design system uses "Security Shadows"—long, diffused, and low-opacity (4-8% alpha) with a subtle tint of the primary Navy color. This makes elements feel like they are firmly seated on the surface rather than floating.

Three levels of depth are used:
1.  **Base:** The primary Neutral High surface.
2.  **Raised:** Cards and interactive containers use a subtle 1px border (#E2E8F0) and a soft shadow.
3.  **Overlay:** Modals and dropdowns use a more pronounced shadow and a backdrop blur (12px) to focus the user's attention on secure actions.

## Shapes

The shape language utilizes **Rounded** corners to soften the corporate aesthetic and make the platform feel accessible. While the "Rounded" setting (0.5rem base) is the standard, a hierarchical scaling is applied:
- **Small components (Inputs, Chips):** 0.5rem (rounded-md).
- **Standard Cards & Containers:** 1rem (rounded-lg).
- **Main Hero or Security Banners:** 1.5rem (rounded-xl).

Buttons use the standard 0.5rem corner radius rather than pill shapes to maintain a sense of structural integrity and professional weight.

## Components

- **Buttons:** Primary buttons use the Deep Slate background with white text. The "Success" variant uses the Emerald Green. All buttons have a subtle 1px top-inner highlight to simulate a professional, tactile feel.
- **Input Fields:** Use a white background with a 1px border (#CBD5E1). On focus, the border transitions to Primary Navy with a 3px soft focus ring. Labels are always persistent above the field.
- **Cards:** Cards are the primary vessel for service listings. They feature a white background, a 1.5rem padding, and the "Raised" elevation level. Borders are soft and low-contrast.
- **Chips/Badges:** Used for service categories and "Verified" statuses. "Verified" chips must use a light Emerald tint background with dark Emerald text and a small checkmark icon.
- **Progress Steppers:** Critical for "Service in Progress" workflows. Use a clean, linear design with Primary Navy for completed steps and Neutral Mids for upcoming steps.
- **Security Banners:** High-visibility components for sensitive actions, utilizing a very light blue tint background and a small lock icon to reassure users.