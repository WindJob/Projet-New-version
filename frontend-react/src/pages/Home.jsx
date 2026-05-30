import React, { useEffect, useRef } from 'react';
import { Link as RouterLink } from 'react-router-dom';
import styled from 'styled-components';
import { colors } from '../theme/colors';
import { typography } from '../theme/typography';
import { spacing } from '../theme/spacing';
import { animations } from '../theme/animations';
import { shadows, borderRadius } from '../theme/elevation';
import Button from '../components/Button';

/**
 * Landing Page - Professionnel avec animations sophistiquées
 */

const PageWrapper = styled.div`
  width: 100%;
  overflow: hidden;
  background: ${colors.background.primary};
`;

// ============================================================================
// HERO SECTION
// ============================================================================

const HeroSection = styled.section`
  position: relative;
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: ${spacing[10]} ${spacing[6]};
  background: linear-gradient(135deg, ${colors.neutral[0]} 0%, ${colors.neutral[50]} 100%);
  overflow: hidden;

  @media (max-width: 768px) {
    padding: ${spacing[8]} ${spacing[4]};
    min-height: auto;
  }
`;

const HeroContent = styled.div`
  max-width: 1200px;
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: ${spacing[12]};
  align-items: center;
  z-index: 1;

  @media (max-width: 768px) {
    grid-template-columns: 1fr;
    gap: ${spacing[8]};
  }
`;

const HeroText = styled.div`
  animation: ${animations.keyframes.slideInLeft} 0.8s ${animations.easing.material.enter};
`;

const HeroTitle = styled.h1`
  font-size: ${typography.fontSize['6xl']};
  font-weight: ${typography.fontWeight.black};
  line-height: ${typography.lineHeight.tight};
  color: ${colors.text.primary};
  margin: 0 0 ${spacing[6]} 0;
  background: ${colors.gradients.premium};
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  background-clip: text;

  @media (max-width: 768px) {
    font-size: ${typography.fontSize['4xl']};
  }
`;

const HeroSubtitle = styled.p`
  font-size: ${typography.fontSize.xl};
  color: ${colors.text.secondary};
  line-height: ${typography.lineHeight.relaxed};
  margin: 0 0 ${spacing[8]} 0;
`;

const CTAGroup = styled.div`
  display: flex;
  gap: ${spacing[4]};
  flex-wrap: wrap;

  @media (max-width: 768px) {
    flex-direction: column;

    & > * {
      width: 100%;
    }
  }
`;

const HeroImage = styled.div`
  position: relative;
  height: 500px;
  animation: ${animations.keyframes.slideInRight} 0.8s ${animations.easing.material.enter};

  @media (max-width: 768px) {
    display: none;
  }
`;

const ImagePlaceholder = styled.div`
  width: 100%;
  height: 100%;
  background: ${colors.gradients.premium};
  border-radius: ${borderRadius['3xl']};
  box-shadow: ${shadows.xl};
  display: flex;
  align-items: center;
  justify-content: center;
  color: white;
  font-size: ${typography.fontSize['5xl']};
`;

// Forme flottante d'arrière-plan
const FloatingShape = styled.div`
  position: absolute;
  border-radius: 50%;
  background: ${props => props.gradient || colors.primary[100]};
  opacity: 0.5;
  animation: ${props => props.animation || 'none'} 6s infinite ease-in-out;
  z-index: 0;

  @keyframes float {
    0%, 100% {
      transform: translateY(0px) translateX(0px);
    }
    50% {
      transform: translateY(-30px) translateX(20px);
    }
  }

  @keyframes float-slow {
    0%, 100% {
      transform: translateY(0px);
    }
    50% {
      transform: translateY(-40px);
    }
  }
`;

// ============================================================================
// FEATURES SECTION
// ============================================================================

const FeaturesSection = styled.section`
  padding: ${spacing[20]} ${spacing[6]};
  background: ${colors.background.secondary};

  @media (max-width: 768px) {
    padding: ${spacing[12]} ${spacing[4]};
  }
`;

const SectionHeader = styled.div`
  text-align: center;
  margin-bottom: ${spacing[16]};
  max-width: 800px;
  margin-left: auto;
  margin-right: auto;
`;

const SectionTitle = styled.h2`
  font-size: ${typography.fontSize['5xl']};
  font-weight: ${typography.fontWeight.black};
  color: ${colors.text.primary};
  margin: 0 0 ${spacing[4]} 0;
  line-height: ${typography.lineHeight.tight};
`;

const SectionSubtitle = styled.p`
  font-size: ${typography.fontSize.lg};
  color: ${colors.text.secondary};
  margin: 0;
  line-height: ${typography.lineHeight.relaxed};
`;

const FeaturesGrid = styled.div`
  max-width: 1200px;
  margin: 0 auto;
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(300px, 1fr));
  gap: ${spacing[8]};
`;

const FeatureCard = styled.div`
  background: ${colors.background.primary};
  padding: ${spacing[8]};
  border-radius: ${borderRadius.lg};
  border: 1px solid ${colors.border.light};
  transition: ${animations.transitions.all('300ms', animations.easing.material.enter)};
  cursor: pointer;

  &:hover {
    transform: translateY(-8px);
    box-shadow: ${shadows.lg};
    border-color: ${colors.primary[300]};
  }
`;

const FeatureIcon = styled.div`
  width: 60px;
  height: 60px;
  background: ${colors.gradients.premium};
  border-radius: ${borderRadius.lg};
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: ${typography.fontSize['2xl']};
  margin-bottom: ${spacing[4]};
  color: white;
`;

const FeatureTitle = styled.h3`
  font-size: ${typography.fontSize.xl};
  font-weight: ${typography.fontWeight.bold};
  color: ${colors.text.primary};
  margin: 0 0 ${spacing[3]} 0;
`;

const FeatureDescription = styled.p`
  font-size: ${typography.fontSize.sm};
  color: ${colors.text.secondary};
  margin: 0;
  line-height: ${typography.lineHeight.relaxed};
`;

// ============================================================================
// CTA SECTION
// ============================================================================

const CTASection = styled.section`
  padding: ${spacing[16]} ${spacing[6]};
  background: ${colors.gradients.premium};
  text-align: center;
  color: white;

  @media (max-width: 768px) {
    padding: ${spacing[12]} ${spacing[4]};
  }
`;

const CTATitle = styled.h2`
  font-size: ${typography.fontSize['4xl']};
  font-weight: ${typography.fontWeight.black};
  margin: 0 0 ${spacing[6]} 0;
  line-height: ${typography.lineHeight.tight};
`;

const CTADescription = styled.p`
  font-size: ${typography.fontSize.lg};
  margin: 0 0 ${spacing[8]} 0;
  opacity: 0.95;
  max-width: 600px;
  margin-left: auto;
  margin-right: auto;
`;

// ============================================================================
// HOME PAGE COMPONENT
// ============================================================================

const Home = () => {
  const shapeRefs = useRef([]);

  const features = [
    {
      icon: '🔍',
      title: 'Découvrez les Meilleurs Prestataires',
      description: 'Trouvez les professionnels qualifiés qui correspondent exactement à vos besoins',
    },
    {
      icon: '⭐',
      title: 'Évaluations Transparentes',
      description: 'Consultez les avis vérifiés et les classements des prestataires',
    },
    {
      icon: '💬',
      title: 'Communication Directe',
      description: 'Discutez en temps réel avec les prestataires avant de confirmer',
    },
    {
      icon: '💳',
      title: 'Paiements Sécurisés',
      description: 'Effectuez des transactions sécurisées avec protection complète',
    },
    {
      icon: '✅',
      title: 'Professionnels Vérifiés',
      description: 'Tous les prestataires passent une vérification d\'identité et de compétences',
    },
    {
      icon: '🛡️',
      title: 'Protection des Utilisateurs',
      description: 'Bénéficiez d\'une protection complète et d\'un support prioritaire',
    },
  ];

  return (
    <PageWrapper>
      {/* HERO SECTION */}
      <HeroSection>
        {/* Formes flottantes */}
        <FloatingShape
          style={{
            width: '400px',
            height: '400px',
            top: '-100px',
            right: '-100px',
            background: colors.primary[100],
            animation: 'float 8s infinite ease-in-out',
          }}
        />
        <FloatingShape
          style={{
            width: '300px',
            height: '300px',
            bottom: '-50px',
            left: '10%',
            background: colors.secondary[100],
            animation: 'float-slow 10s infinite ease-in-out',
          }}
        />

        <HeroContent>
          <HeroText>
            <HeroTitle>
              Trouvez le Prestataire Parfait
            </HeroTitle>
            <HeroSubtitle>
              Connectez-vous avec des professionnels qualifiés, vérifiés et évalués par la communauté.
            </HeroSubtitle>
            <CTAGroup>
              <Button
                variant="primary"
                size="lg"
                as={RouterLink}
                to="/search"
                style={{ textDecoration: 'none' }}
              >
                Commencer la Recherche
              </Button>
              <Button
                variant="outline"
                size="lg"
                as={RouterLink}
                to="/register?role=provider"
                style={{ textDecoration: 'none' }}
              >
                Devenir Prestataire
              </Button>
            </CTAGroup>
          </HeroText>

          <HeroImage>
            <ImagePlaceholder>
              <span>✨</span>
            </ImagePlaceholder>
          </HeroImage>
        </HeroContent>
      </HeroSection>

      {/* FEATURES SECTION */}
      <FeaturesSection>
        <SectionHeader>
          <SectionTitle>Pourquoi Nous Choisir</SectionTitle>
          <SectionSubtitle>
            Une plateforme conçue pour connecter clients et prestataires de manière transparente et sécurisée
          </SectionSubtitle>
        </SectionHeader>

        <FeaturesGrid>
          {features.map((feature, index) => (
            <FeatureCard key={index}>
              <FeatureIcon>{feature.icon}</FeatureIcon>
              <FeatureTitle>{feature.title}</FeatureTitle>
              <FeatureDescription>{feature.description}</FeatureDescription>
            </FeatureCard>
          ))}
        </FeaturesGrid>
      </FeaturesSection>

      {/* CTA SECTION */}
      <CTASection>
        <CTATitle>Prêt à Commencer ?</CTATitle>
        <CTADescription>
          Rejoignez des milliers d'utilisateurs satisfaits et trouvez le service idéal aujourd'hui
        </CTADescription>
        <Button
          variant="secondary"
          size="lg"
          as={RouterLink}
          to="/register"
          style={{ textDecoration: 'none' }}
        >
          S'Inscrire Gratuitement
        </Button>
      </CTASection>
    </PageWrapper>
  );
};

export default Home;

