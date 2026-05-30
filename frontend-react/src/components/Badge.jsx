import React from 'react';
import styled from 'styled-components';
import { colors } from '../theme/colors';
import { typography } from '../theme/typography';
import { spacing } from '../theme/spacing';
import { borderRadius } from '../theme/elevation';

/**
 * Composant Badge - Pour les tags, statuts, etc.
 */

const BadgeBase = styled.span`
  display: inline-flex;
  align-items: center;
  gap: ${spacing[1]};
  padding: ${spacing[1]} ${spacing[2]};
  border-radius: ${borderRadius.full};
  font-size: ${typography.fontSize.xs};
  font-weight: ${typography.fontWeight.semibold};
  white-space: nowrap;
`;

const variants = {
  primary: styled(BadgeBase)`
    background: ${colors.primary[100]};
    color: ${colors.primary[700]};
  `,
  secondary: styled(BadgeBase)`
    background: ${colors.secondary[100]};
    color: ${colors.secondary[700]};
  `,
  success: styled(BadgeBase)`
    background: ${colors.success.light};
    color: ${colors.success.dark};
  `,
  warning: styled(BadgeBase)`
    background: ${colors.warning.light};
    color: ${colors.warning.dark};
  `,
  error: styled(BadgeBase)`
    background: ${colors.error.light};
    color: ${colors.error.dark};
  `,
  neutral: styled(BadgeBase)`
    background: ${colors.neutral[200]};
    color: ${colors.neutral[700]};
  `,
};

const Badge = ({ variant = 'primary', children, icon: Icon }) => {
  const Component = variants[variant] || variants.primary;

  return (
    <Component>
      {Icon && <Icon size="1em" />}
      {children}
    </Component>
  );
};

export default Badge;

