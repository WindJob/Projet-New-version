import React, { useState } from 'react';
import styled from 'styled-components';
import { colors } from '../theme/colors';
import { typography } from '../theme/typography';
import { spacing } from '../theme/spacing';
import { animations } from '../theme/animations';
import { shadows, borderRadius } from '../theme/elevation';

/**
 * Composant Input - Professionnel et accessible
 */

const InputWrapper = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${spacing[2]};
  width: 100%;
`;

const Label = styled.label`
  font-size: ${typography.fontSize.sm};
  font-weight: ${typography.fontWeight.medium};
  color: ${colors.text.primary};
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: ${spacing[1]};
`;

const InputBase = styled.input`
  width: 100%;
  padding: ${spacing[3]} ${spacing[4]};
  font-family: ${typography.fontFamily.body};
  font-size: ${typography.fontSize.base};
  color: ${colors.text.primary};
  background: ${colors.background.primary};
  border: 1.5px solid ${colors.border.light};
  border-radius: ${borderRadius.lg};
  transition: ${animations.transitions.colors()};
  outline: none;

  &::placeholder {
    color: ${colors.text.tertiary};
  }

  &:hover {
    border-color: ${colors.border.main};
  }

  &:focus {
    border-color: ${colors.primary[500]};
    box-shadow: 0 0 0 3px ${colors.primary[50]};
  }

  &:disabled {
    background: ${colors.neutral[50]};
    color: ${colors.text.disabled};
    cursor: not-allowed;
  }

  &:invalid {
    border-color: ${colors.error.main};

    &:focus {
      box-shadow: 0 0 0 3px ${colors.error.light};
    }
  }
`;

const TextArea = styled.textarea`
  width: 100%;
  padding: ${spacing[3]} ${spacing[4]};
  font-family: ${typography.fontFamily.body};
  font-size: ${typography.fontSize.base};
  color: ${colors.text.primary};
  background: ${colors.background.primary};
  border: 1.5px solid ${colors.border.light};
  border-radius: ${borderRadius.lg};
  transition: ${animations.transitions.colors()};
  outline: none;
  resize: vertical;
  min-height: 100px;

  &::placeholder {
    color: ${colors.text.tertiary};
  }

  &:hover {
    border-color: ${colors.border.main};
  }

  &:focus {
    border-color: ${colors.primary[500]};
    box-shadow: 0 0 0 3px ${colors.primary[50]};
  }

  &:disabled {
    background: ${colors.neutral[50]};
    color: ${colors.text.disabled};
    cursor: not-allowed;
  }
`;

const HelperText = styled.span`
  font-size: ${typography.fontSize.xs};
  color: ${colors.text.secondary};
  margin-top: ${spacing[1]};
`;

const ErrorText = styled(HelperText)`
  color: ${colors.error.main};
`;

const Input = React.forwardRef(
  (
    {
      label,
      type = 'text',
      placeholder,
      helperText,
      error,
      required = false,
      disabled = false,
      multiline = false,
      rows = 4,
      ...props
    },
    ref
  ) => {
    const [focused, setFocused] = useState(false);

    const Component = multiline ? TextArea : InputBase;

    return (
      <InputWrapper>
        {label && (
          <Label>
            {label}
            {required && <span style={{ color: colors.error.main }}>*</span>}
          </Label>
        )}
        <Component
          ref={ref}
          type={type}
          placeholder={placeholder}
          disabled={disabled}
          required={required}
          rows={multiline ? rows : undefined}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          {...props}
        />
        {error && <ErrorText>{error}</ErrorText>}
        {helperText && !error && <HelperText>{helperText}</HelperText>}
      </InputWrapper>
    );
  }
);

Input.displayName = 'Input';

export default Input;

