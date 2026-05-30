import React from 'react';
import styled from 'styled-components';
import { colors } from '../theme/colors';
import { typography } from '../theme/typography';
import { spacing } from '../theme/spacing';
import { animations } from '../theme/animations';
import { shadows, borderRadius } from '../theme/elevation';

/**
 * Composant Card - Conteneur professionnel avec hiérarchie de profondeur
 */

const CardBase = styled.div`
  background: ${colors.background.primary};
  border-radius: ${borderRadius.lg};
  border: 1px solid ${colors.border.light};
  transition: ${animations.transitions.all()};
  overflow: hidden;

  &:hover {
    box-shadow: ${shadows.md};
    border-color: ${colors.border.main};
  }
`;

const CardHeader = styled.div`
  padding: ${spacing[6]};
  border-bottom: 1px solid ${colors.border.light};
  background: ${props => props.gradient ? colors.gradients.light : 'transparent'};
`;

const CardTitle = styled.h2`
  font-size: ${typography.fontSize['2xl']};
  font-weight: ${typography.fontWeight.bold};
  color: ${colors.text.primary};
  margin: 0;
  line-height: ${typography.lineHeight.tight};
`;

const CardSubtitle = styled.p`
  font-size: ${typography.fontSize.sm};
  color: ${colors.text.secondary};
  margin: ${spacing[2]} 0 0;
`;

const CardContent = styled.div`
  padding: ${spacing[6]};
`;

const CardFooter = styled.div`
  padding: ${spacing[6]};
  border-top: 1px solid ${colors.border.light};
  background: ${colors.background.secondary};
  display: flex;
  gap: ${spacing[4]};
  justify-content: flex-end;

  @media (max-width: 640px) {
    flex-direction: column;

    & > * {
      width: 100%;
    }
  }
`;

const Card = React.forwardRef(
  (
    {
      children,
      header,
      title,
      subtitle,
      footer,
      gradient = false,
      interactive = false,
      ...props
    },
    ref
  ) => {
    const Component = interactive ? styled(CardBase)`
      cursor: pointer;
      
      &:hover {
        transform: translateY(-4px);
        box-shadow: ${shadows.lg};
      }
    ` : CardBase;

    return (
      <Component ref={ref} {...props}>
        {(header || title) && (
          <CardHeader gradient={gradient}>
            {title && (
              <>
                <CardTitle>{title}</CardTitle>
                {subtitle && <CardSubtitle>{subtitle}</CardSubtitle>}
              </>
            )}
            {header}
          </CardHeader>
        )}

        {children && <CardContent>{children}</CardContent>}

        {footer && <CardFooter>{footer}</CardFooter>}
      </Component>
    );
  }
);

Card.displayName = 'Card';

export default Card;

