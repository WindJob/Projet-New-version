import React from 'react';
import styled from 'styled-components';
import { colors } from '../theme/colors';
import { typography } from '../theme/typography';
import { spacing } from '../theme/spacing';
import { borderRadius } from '../theme/elevation';

/**
 * Composant Avatar - Pour les profils utilisateurs
 */

const AvatarBase = styled.div`
  display: flex;
  align-items: center;
  justify-content: center;
  background: ${props => props.background || colors.gradients.premium};
  border-radius: 50%;
  font-weight: ${typography.fontWeight.bold};
  color: white;
  flex-shrink: 0;
  overflow: hidden;
`;

const sizeMap = {
  xs: `width: 24px; height: 24px; font-size: ${typography.fontSize.xs};`,
  sm: `width: 32px; height: 32px; font-size: ${typography.fontSize.sm};`,
  md: `width: 48px; height: 48px; font-size: ${typography.fontSize.lg};`,
  lg: `width: 64px; height: 64px; font-size: ${typography.fontSize['2xl']};`,
  xl: `width: 96px; height: 96px; font-size: ${typography.fontSize['4xl']};`,
};

const Image = styled.img`
  width: 100%;
  height: 100%;
  object-fit: cover;
`;

const Avatar = ({
  initials = 'U',
  size = 'md',
  src,
  background,
  title = initials,
  ...props
}) => {
  return (
    <AvatarBase
      css={sizeMap[size]}
      background={background}
      title={title}
      {...props}
    >
      {src ? <Image src={src} alt={title} /> : initials}
    </AvatarBase>
  );
};

export default Avatar;

