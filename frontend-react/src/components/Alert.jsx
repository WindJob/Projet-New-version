import React, { useEffect, useState } from 'react';
import styled from 'styled-components';
import { colors } from '../theme/colors';
import { typography } from '../theme/typography';
import { spacing } from '../theme/spacing';
import { animations } from '../theme/animations';
import { shadows, borderRadius } from '../theme/elevation';

/**
 * Composant Alert - Notifications et messages
 */

const AlertBase = styled.div`
  display: flex;
  align-items: flex-start;
  gap: ${spacing[4]};
  padding: ${spacing[4]} ${spacing[6]};
  border-radius: ${borderRadius.lg};
  border: 1px solid;
  animation: ${animations.keyframes.slideDown} 0.3s ${animations.easing.material.enter};
`;

const variants = {
  success: styled(AlertBase)`
    background: ${colors.success.light};
    border-color: ${colors.success.main};
    color: ${colors.success.dark};
  `,
  error: styled(AlertBase)`
    background: ${colors.error.light};
    border-color: ${colors.error.main};
    color: ${colors.error.dark};
  `,
  warning: styled(AlertBase)`
    background: ${colors.warning.light};
    border-color: ${colors.warning.main};
    color: ${colors.warning.dark};
  `,
  info: styled(AlertBase)`
    background: ${colors.info.light};
    border-color: ${colors.info.main};
    color: ${colors.info.dark};
  `,
};

const IconWrapper = styled.div`
  font-size: 1.25rem;
  flex-shrink: 0;
  margin-top: 2px;
`;

const ContentWrapper = styled.div`
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: ${spacing[1]};
`;

const Title = styled.div`
  font-weight: ${typography.fontWeight.semibold};
`;

const Message = styled.div`
  font-size: ${typography.fontSize.sm};
  opacity: 0.9;
`;

const CloseButton = styled.button`
  background: none;
  border: none;
  cursor: pointer;
  padding: 0;
  font-size: 1.25rem;
  opacity: 0.7;
  transition: ${animations.transitions.opacity()};
  flex-shrink: 0;

  &:hover {
    opacity: 1;
  }
`;

const Alert = React.forwardRef(
  (
    {
      variant = 'info',
      title,
      message,
      icon = '✓',
      closeable = true,
      autoClose = false,
      autoCloseDuration = 5000,
      onClose,
      children,
      ...props
    },
    ref
  ) => {
    const [visible, setVisible] = useState(true);

    useEffect(() => {
      if (autoClose && visible) {
        const timer = setTimeout(() => {
          setVisible(false);
          onClose?.();
        }, autoCloseDuration);
        return () => clearTimeout(timer);
      }
    }, [autoClose, autoCloseDuration, visible, onClose]);

    if (!visible) return null;

    const Component = variants[variant] || variants.info;

    const handleClose = () => {
      setVisible(false);
      onClose?.();
    };

    return (
      <Component ref={ref} {...props}>
        <IconWrapper>{icon}</IconWrapper>
        <ContentWrapper>
          {title && <Title>{title}</Title>}
          {message && <Message>{message}</Message>}
          {children}
        </ContentWrapper>
        {closeable && (
          <CloseButton onClick={handleClose} aria-label="Fermer">
            ✕
          </CloseButton>
        )}
      </Component>
    );
  }
);

Alert.displayName = 'Alert';

export default Alert;

