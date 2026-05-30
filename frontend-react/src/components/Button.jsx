import React from 'react';
import styled from 'styled-components';
import { colors } from '../theme/colors';
import { typography } from '../theme/typography';
import { spacing } from '../theme/spacing';
import { animations } from '../theme/animations';
import { shadows, borderRadius } from '../theme/elevation';

/**
 * Composant Button - Professionnel et flexible
 * Supporte : size (sm, md, lg), variant (primary, secondary, outline, ghost, danger)
 * État : loading, disabled
 */

const ButtonBase = styled.button`
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: ${spacing[2]};
  font-family: ${typography.fontFamily.display};
  font-weight: ${typography.fontWeight.semibold};
  border: none;
  cursor: pointer;
  transition: ${animations.transitions.all()};
  position: relative;
  overflow: hidden;
  white-space: nowrap;
  user-select: none;

  &:disabled {
    opacity: 0.6;
    cursor: not-allowed;
  }

  &:focus-visible {
    outline: 2px solid ${colors.primary[500]};
    outline-offset: 2px;
  }

  /* Loader spinner */
  &[data-loading='true'] {
    color: transparent;
    pointer-events: none;
  }
`;

const ButtonPrimary = styled(ButtonBase)`
  background: ${colors.gradients.premium};
  color: white;
  box-shadow: ${shadows.color.primary};

  &:hover:not(:disabled) {
    box-shadow: ${shadows.floatingHover};
    transform: translateY(-2px);
  }

  &:active:not(:disabled) {
    transform: translateY(0);
  }
`;

const ButtonSecondary = styled(ButtonBase)`
  background: ${colors.neutral[100]};
  color: ${colors.text.primary};

  &:hover:not(:disabled) {
    background: ${colors.neutral[200]};
    box-shadow: ${shadows.md};
  }
`;

const ButtonOutline = styled(ButtonBase)`
  background: transparent;
  color: ${colors.primary[600]};
  border: 1.5px solid ${colors.primary[300]};

  &:hover:not(:disabled) {
    background: ${colors.primary[50]};
    border-color: ${colors.primary[500]};
  }
`;

const ButtonGhost = styled(ButtonBase)`
  background: transparent;
  color: ${colors.text.primary};

  &:hover:not(:disabled) {
    background: ${colors.neutral[100]};
  }
`;

const ButtonDanger = styled(ButtonBase)`
  background: ${colors.error.main};
  color: white;

  &:hover:not(:disabled) {
    background: ${colors.error.dark};
    box-shadow: ${shadows.color.danger};
  }
`;

const SizeStyles = {
  sm: `
    font-size: ${typography.fontSize.sm};
    padding: ${spacing[2]} ${spacing[4]};
    border-radius: ${borderRadius.md};
  `,
  md: `
    font-size: ${typography.fontSize.base};
    padding: ${spacing[3]} ${spacing[6]};
    border-radius: ${borderRadius.lg};
  `,
  lg: `
    font-size: ${typography.fontSize.lg};
    padding: ${spacing[4]} ${spacing[8]};
    border-radius: ${borderRadius.lg};
  `,
};

const variantMap = {
  primary: ButtonPrimary,
  secondary: ButtonSecondary,
  outline: ButtonOutline,
  ghost: ButtonGhost,
  danger: ButtonDanger,
};

const Button = React.forwardRef(
  (
    {
      children,
      variant = 'primary',
      size = 'md',
      loading = false,
      disabled = false,
      onClick,
      icon: Icon,
      ...props
    },
    ref
  ) => {
    const Component = variantMap[variant] || ButtonPrimary;

    return (
      <Component
        ref={ref}
        disabled={disabled || loading}
        data-loading={loading}
        onClick={onClick}
        css={SizeStyles[size]}
        {...props}
      >
        {loading && (
          <svg
            width="1em"
            height="1em"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            css={`
              animation: ${animations.keyframes.pulse};
              animation-duration: ${animations.duration.base};
            `}
          >
            <circle cx="12" cy="12" r="10" strokeWidth="2" />
            <path d="M12 2a10 10 0 0 1 0 20" strokeWidth="2" strokeLinecap="round" />
          </svg>
        )}
        {Icon && !loading && <Icon size="1em" />}
        {children}
      </Component>
    );
  }
);

Button.displayName = 'Button';

export default Button;

