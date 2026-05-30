import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useSelector } from 'react-redux';
import Sidebar from '../components/Sidebar';

const SERPAPI_KEY = process.env.REACT_APP_SERPAPI_KEY;

/* ══════════════════════════════════════════════════════════════════════════
   Conversation KB — social exchanges handled locally, zero API call
══════════════════════════════════════════════════════════════════════════ */
const CONVERSATION_KB = [
  {
    patterns: [/^(bonjour|bonsoir|salut|hello|hi\b|hey\b|coucou|bonne? (journée|matinée))/i],
    reply: () => `Bonjour ! Je suis **Mena**, l'assistante IA de MENWork.\n\nJe suis là pour vous aider sur la plateforme ou répondre à toute question générale. Comment puis-je vous être utile ?`,
  },
  {
    patterns: [/^bonne nuit|^bonne soirée/i],
    reply: () => `Bonne nuit ! N'hésitez pas à revenir quand vous le souhaitez.`,
  },
  {
    patterns: [/^(au revoir|bye\b|à bientôt|à plus|ciao|à tout|tchao)/i],
    reply: () => `À bientôt ! N'hésitez pas à revenir si vous avez des questions. 👋`,
  },
  {
    patterns: [/merci|thank/i],
    reply: () => `Avec plaisir ! Y a-t-il autre chose que je puisse faire pour vous ?`,
  },
  {
    patterns: [/qui (es|êtes).*(tu|vous)|comment.*t(u )?appelles?|ton (nom|prénom)|quel.*nom|tu.*appelles? comment/i],
    reply: () => `Je m'appelle **Mena**, l'assistante IA de MENWork.\n\nJe combine une base de connaissance sur la plateforme MENWork et Google AI Mode pour répondre à vos questions — qu'elles concernent MENWork ou n'importe quel autre sujet. Que souhaitez-vous savoir ?`,
  },
  {
    patterns: [/(tu es|t'es|vous êtes|c'est|c'est quoi).*(une? IA|un? bot|robot|programme|logiciel|intelligence artificielle|virtuel)/i, /es.?tu (humain|une? personne|un? humain)/i],
    reply: () => `Oui, je suis **Mena**, une intelligence artificielle.\n\nJe ne suis pas humaine, mais je fais de mon mieux pour vous apporter des réponses utiles et précises. Je peux traiter des questions complexes, chercher des informations via Google AI, et maintenir une conversation cohérente.\n\nQu'est-ce que vous aimeriez savoir ?`,
  },
  {
    patterns: [/que (sais.?tu|peux.?tu) faire|tes (capacités|fonctions|fonctionnalités)|tu es capable de|comment.*(fonctionn|march|travail)/i, /aide.moi|comment.*m.aider|que.*proposes?/i],
    reply: () => `Voici ce que je suis capable de faire :\n\n**Sur MENWork**\n• Expliquer les fonctionnalités de la plateforme\n• Guider sur les missions, certifications, paiements, forfaits\n• Répondre aux questions sur le mode urgence, la messagerie, le portfolio\n\n**Sur n'importe quel sujet**\n• Rechercher des informations via Google AI Mode\n• Expliquer des concepts, résumer des sujets\n• Répondre à des questions factuelles\n\n**En conversation**\n• Discuter, répondre à vos questions, reformuler si besoin\n\nPosez-moi simplement votre question !`,
  },
  {
    patterns: [/comment (tu vas|vous allez|ça va|vas.?tu)/i, /tu vas bien|vous allez bien/i],
    reply: () => `Je suis une IA, donc je fonctionne à plein régime ! Merci de demander. 😊\n\nEt vous, comment puis-je vous aider aujourd'hui ?`,
  },
  {
    patterns: [/(très )?(bien|super|parfait|excellent|génial|bravo|incroyable|impressionnant|c'est (bon|top|cool|nickel|formidable))\b\.?$/i],
    reply: () => `Ravie que ça vous aide ! N'hésitez pas si vous avez d'autres questions.`,
  },
  {
    patterns: [/(je )?(ne )?(comprend|compris|saisit?|vois?)\s*(pas|rien)|(c'est|c est)\s*(quoi|pas clair|flou|complexe)|répète|tu peux répéter|je suis (perdu|confus)|explique(-moi)? (plus|mieux|autrement|davantage)/i],
    reply: (history) => {
      const lastBot = [...history].reverse().find(m => m.role === 'bot' && m.content !== history[0]?.content);
      if (lastBot) {
        return `Bien sûr, laissez-moi reformuler :\n\n${lastBot.content}\n\nEst-ce que c'est plus clair ainsi ? Dites-moi quelle partie vous pose problème.`;
      }
      return `Pas de problème ! Quelle partie vous semble difficile ? Donnez-moi plus de contexte et je reformule autrement.`;
    },
  },
  {
    patterns: [/^(oui|non|ok\b|okay|d'accord|ça marche|c'est bon|compris|entendu|exact(ement)?|tout à fait|absolument)\b\.?$/i],
    reply: () => `D'accord ! Avez-vous d'autres questions ou puis-je vous aider sur autre chose ?`,
  },
  {
    patterns: [/^(ha+|hé+|oh+|ah+|euh+|hmm+|hum+)\b/i],
    reply: () => `Je vous écoute. N'hésitez pas à formuler votre question.`,
  },
  {
    patterns: [/c'est (tout|bon|suffisant)|j'ai (tout|fini|compris|ce qu'il me faut)|plus de questions?/i],
    reply: () => `Parfait ! N'hésitez pas à revenir si vous avez de nouvelles questions. Bonne continuation sur MENWork !`,
  },
  {
    patterns: [/parle.?(moi|nous) de toi|présente.?toi|qui (es|êtes).?tu vraiment|tu.*qui\?/i],
    reply: () => `Je suis **Mena**, l'assistante IA officielle de **MENWork Enterprise**.\n\nMon rôle est de rendre votre expérience sur la plateforme plus fluide. Je peux répondre à des questions sur MENWork, effectuer des recherches générales via Google AI, et maintenir une conversation naturelle avec vous.\n\nJe m'améliore continuellement. Que souhaitez-vous explorer ?`,
  },
];

function matchConversationKB(message, history) {
  const m = message.trim();
  for (const entry of CONVERSATION_KB) {
    if (entry.patterns.some((p) => p.test(m))) {
      return typeof entry.reply === 'function' ? entry.reply(history) : entry.reply;
    }
  }
  return null;
}

/* ══════════════════════════════════════════════════════════════════════════
   Platform KB — MENWork-specific questions
══════════════════════════════════════════════════════════════════════════ */
const PLATFORM_KB = [
  {
    patterns: [/publier.*(mission|offre)/i, /créer.*(mission|offre)/i, /poster.*(mission)/i, /nouvelle mission/i],
    answer: `Pour publier une mission sur MENWork :

1. Cliquez sur **Publier une mission** dans le menu de gauche
2. Donnez un titre clair et une description détaillée de votre besoin
3. Renseignez les compétences requises, le budget et la durée estimée
4. Choisissez le mode de sélection : appel d'offres ou recrutement direct
5. Publiez — les prestataires correspondants reçoivent une notification immédiate

Votre mission est visible par tous les prestataires vérifiés de la plateforme.`,
  },
  {
    patterns: [/postuler/i, /candidater/i, /répondre.*(mission|offre)/i, /soumettre.*proposition/i, /marché.*mission/i],
    answer: `Pour postuler à une mission en tant que prestataire :

1. Ouvrez le **Marché des missions** depuis votre espace
2. Filtrez par catégorie, budget, localisation ou durée
3. Cliquez sur une mission pour lire l'ensemble des détails
4. Soumettez votre proposition avec votre tarif et votre délai de livraison
5. Le client reçoit votre candidature et vous contacte s'il est intéressé

Un profil complet et certifié augmente significativement vos chances de sélection.`,
  },
  {
    patterns: [/certif/i, /vérif/i, /badge.*vérifié/i, /comment.*certifié/i, /obtenir.*certif/i],
    answer: `La certification MENWork est attribuée automatiquement à l'inscription si :

✓ Toutes les informations de profil sont complètes (nom, titre, bio, compétences…)
✓ Les documents obligatoires sont déposés : CNI + certificat professionnel
✓ Les documents sont jugés conformes par notre système de vérification

Un prestataire certifié bénéficie d'un badge visible, d'une meilleure position dans les résultats et inspire plus de confiance aux clients.`,
  },
  {
    patterns: [/paiement/i, /séquestre/i, /transaction/i, /virement/i, /comment.*payer/i, /être payé/i],
    answer: `MENWork sécurise chaque transaction par un système de séquestre :

1. Le client dépose les fonds à la création de la mission
2. Les fonds sont bloqués et sécurisés par MENWork
3. Le prestataire livre son travail et le client valide la livraison
4. Les fonds sont libérés automatiquement au prestataire sous 48h ouvrées

Ce mécanisme protège les deux parties et garantit le paiement du prestataire si le client valide la livraison.`,
  },
  {
    patterns: [/forfait/i, /abonnement/i, /premium/i, /plan\b/i, /tarif.*prestataire/i, /prix.*abonnement/i],
    answer: `MENWork propose plusieurs niveaux d'abonnement pour les prestataires :

**Essentiel** — Gratuit
Accès au marché, 3 propositions par mois, profil basique

**Pro** — Abonnement mensuel
Propositions illimitées, badge Pro, visibilité prioritaire dans les résultats

**Expert** — Abonnement mensuel
Tout Pro + mise en avant sur la page d'accueil, statistiques avancées, support dédié

Consultez la section **Forfaits** dans votre espace pour les tarifs et comparer les offres.`,
  },
  {
    patterns: [/urgence/i, /mode urgence/i, /urgent/i, /prestataire.*proche/i],
    answer: `Le Mode Urgence permet de trouver un prestataire disponible immédiatement :

1. Accédez à **Mode Urgence** dans le menu de navigation
2. La carte localise automatiquement les 15 prestataires les plus proches de vous
3. Filtrez par catégorie de service selon votre besoin
4. Consultez les profils et appelez ou envoyez un message directement

Ce service est conçu pour les interventions rapides nécessitant une réponse immédiate.`,
  },
  {
    patterns: [/message/i, /messagerie/i, /contacter.*prestataire/i, /\bchat\b/i, /conversation/i],
    answer: `La messagerie MENWork centralise toutes vos communications :

• Initiez un contact depuis le profil de n'importe quel prestataire
• Toutes vos conversations sont disponibles dans l'onglet **Messages**
• Partagez des fichiers, devis et documents directement dans le fil de discussion
• Les notifications vous alertent en temps réel à chaque nouveau message`,
  },
  {
    patterns: [/paramètre/i, /modifier.*profil/i, /mettre à jour/i, /changer.*mot de passe/i, /mon compte/i],
    answer: `Pour gérer votre compte et paramètres :

1. Rendez-vous dans **Paramètres** dans la barre de navigation
2. **Profil** : modifiez vos informations personnelles, votre photo, vos coordonnées
3. **Sécurité** : changez votre mot de passe, activez les options de notification
4. **Portfolio** *(prestataires uniquement)* : ajoutez réalisations, documents PDF, vidéos

Toute modification est enregistrée immédiatement après confirmation.`,
  },
  {
    patterns: [/menwork/i, /plateforme/i, /qu.est-ce/i, /c.est quoi\b/i, /présentation.*service/i],
    answer: `**MENWork Enterprise** est une plateforme B2B de mise en relation entre clients et prestataires de services professionnels en Afrique de l'Ouest.

**Pour les clients**
Publiez vos besoins, accédez à des experts certifiés, gérez vos missions et paiements en toute sécurité.

**Pour les prestataires**
Développez votre activité, candidatez à des missions qualifiées, construisez votre réputation professionnelle.

**Engagements**
Vérification rigoureuse des prestataires · Paiements sécurisés par séquestre · Support disponible`,
  },
  {
    patterns: [/avis/i, /évaluation/i, /noter.*prestataire/i, /laisser.*note/i, /étoile/i],
    answer: `Le système d'avis MENWork garantit la transparence :

• À la fin d'une mission, le client peut noter le prestataire de 1 à 5 étoiles
• Un commentaire détaillé accompagne la note
• Les avis sont visibles publiquement sur le profil du prestataire
• La note moyenne influence directement la visibilité dans les recherches

Les prestataires avec de bons avis apparaissent en priorité dans les résultats.`,
  },
  {
    patterns: [/portfolio/i, /réalisation/i, /document.*profil/i, /ajouter.*document/i],
    answer: `Pour enrichir votre portfolio en tant que prestataire :

1. Allez dans **Paramètres → Portfolio & Médias**
2. **Photo de profil** : uploadez une photo professionnelle
3. **Présentation** : rédigez une description détaillée de votre expertise
4. **Réalisations** : ajoutez des images et vidéos de vos projets
5. **Documents** : déposez vos diplômes, certifications et attestations en PDF

Un portfolio complet augmente votre taux de conversion lors des consultations clients.`,
  },
];

function matchPlatformKB(message) {
  const m = message.trim();
  for (const entry of PLATFORM_KB) {
    if (entry.patterns.some((p) => p.test(m))) return entry.answer;
  }
  return null;
}

/* ══════════════════════════════════════════════════════════════════════════
   SerpAPI — Google AI Mode
══════════════════════════════════════════════════════════════════════════ */
async function fetchGoogleAI(query) {
  const params = new URLSearchParams({
    engine:  'google_ai_mode',
    q:       query,
    api_key: SERPAPI_KEY,
    hl:      'fr',
  });
  const res = await fetch(`https://serpapi.com/search.json?${params}`);
  if (!res.ok) throw new Error(`SerpAPI ${res.status}`);
  return res.json();
}

function parseAIResponse(data) {
  if (data.ai_overview?.text_blocks?.length > 0) {
    const paragraphs = [];
    for (const block of data.ai_overview.text_blocks) {
      if (block.type === 'paragraph' || !block.type) {
        const t = block.snippet || block.text || '';
        if (t) paragraphs.push(t);
      } else if (block.type === 'list' && block.items?.length) {
        paragraphs.push(block.items.map((it) => `• ${it.snippet || it.title || it.text || it}`).join('\n'));
      }
    }
    if (paragraphs.length > 0) {
      return { text: paragraphs.join('\n\n'), sources: (data.ai_overview.sources || []).slice(0, 3), engine: 'google_ai' };
    }
  }
  if (data.answer_box?.answer || data.answer_box?.snippet) {
    return { text: data.answer_box.answer || data.answer_box.snippet, sources: [], engine: 'answer_box' };
  }
  if (data.knowledge_graph?.description) {
    return { text: data.knowledge_graph.description, sources: [], engine: 'knowledge_graph' };
  }
  if (data.organic_results?.length > 0) {
    const snippets = data.organic_results.slice(0, 3).map((r) => r.snippet).filter(Boolean);
    const sources  = data.organic_results.slice(0, 3).map((r) => ({ title: r.title, link: r.link }));
    if (snippets.length > 0) return { text: snippets.join('\n\n'), sources, engine: 'organic' };
  }
  return null;
}

/* Build a context-aware search query */
function buildQuery(message, history) {
  const trimmed = message.trim();

  // Short or follow-up message → enrich with recent context
  const isFollowUp =
    trimmed.length < 30 ||
    /^(et|aussi|pourquoi|comment ça|c'est|qu'est-ce|mais|alors|ça|il|elle|ils|elles|parle.?moi|dis.?moi|explique|donne.?moi|c'était|après|ensuite|donc)\b/i.test(trimmed);

  if (isFollowUp && history.length >= 3) {
    const lastUser = [...history].reverse().find((m) => m.role === 'user' && m.content !== message);
    if (lastUser) return `${lastUser.content} ${message}`;
  }
  return message;
}

/* ══════════════════════════════════════════════════════════════════════════
   Rich text renderer
══════════════════════════════════════════════════════════════════════════ */
function RichText({ content }) {
  const renderInline = (text) => {
    const parts = text.split(/(\*\*.*?\*\*)/g);
    return parts.map((p, i) =>
      p.startsWith('**') && p.endsWith('**')
        ? <strong key={i} className="font-semibold text-slate-900">{p.slice(2, -2)}</strong>
        : p
    );
  };

  const lines = content.split('\n');
  const elements = [];
  let i = 0;
  while (i < lines.length) {
    const line = lines[i];
    if (!line.trim()) {
      elements.push(<div key={`sp-${i}`} className="h-1.5" />);
    } else if (/^(\d+)\.\s/.test(line)) {
      const m = line.match(/^(\d+)\.\s+(.*)/);
      elements.push(
        <div key={i} className="flex items-start gap-2 text-sm leading-relaxed text-slate-700">
          <span className="text-emerald-700 font-semibold shrink-0 min-w-[18px] mt-0.5">{m[1]}.</span>
          <span>{renderInline(m[2])}</span>
        </div>
      );
    } else if (/^[•-]\s/.test(line)) {
      elements.push(
        <div key={i} className="flex items-start gap-2 text-sm leading-relaxed text-slate-700">
          <span className="text-emerald-600 shrink-0 mt-1.5 text-[8px]">●</span>
          <span>{renderInline(line.replace(/^[•-]\s/, ''))}</span>
        </div>
      );
    } else if (/^✓\s/.test(line)) {
      elements.push(
        <div key={i} className="flex items-start gap-2 text-sm leading-relaxed text-slate-700">
          <span className="text-emerald-600 shrink-0 font-bold mt-0.5">✓</span>
          <span>{renderInline(line.slice(2))}</span>
        </div>
      );
    } else {
      elements.push(<p key={i} className="text-sm leading-relaxed text-slate-700">{renderInline(line)}</p>);
    }
    i++;
  }
  return <div className="space-y-1">{elements}</div>;
}

/* ══════════════════════════════════════════════════════════════════════════
   Fallback response generator
══════════════════════════════════════════════════════════════════════════ */
function generateFallbackResponse(message) {
  const m = message.toLowerCase().trim();
  if (/météo|temps qu.il|weather|température|pluie|soleil/.test(m))
    return `Pour la météo en temps réel, consultez une application météo ou un moteur de recherche.\n\nJe peux vous aider sur MENWork ou répondre à d'autres questions.`;
  if (/recette|cuisine|plat |cuire|ingrédient/.test(m))
    return `Pour les recettes, je vous recommande Marmiton ou Google.\n\nY a-t-il autre chose que je puisse faire pour vous ?`;
  if (/actualité|breaking news|nouvelles du jour/.test(m))
    return `Pour les actualités en temps réel, consultez un site d'information.\n\nJe peux vous aider sur MENWork ou répondre à des questions générales.`;
  if (/\?/.test(message) || m.length > 20)
    return `Je n'ai pas pu obtenir une réponse précise pour le moment.\n\nPour de meilleurs résultats :\n• Reformulez votre question avec plus de détails\n• Posez une question sur **MENWork** — je réponds instantanément\n• Réessayez dans quelques instants\n\nComment puis-je vous aider autrement ?`;
  return `Je ne suis pas certaine de comprendre votre message. Pouvez-vous le reformuler ?\n\nJe suis **Mena**, l'assistante IA de MENWork — n'hésitez pas à me poser votre question !`;
}

/* ══════════════════════════════════════════════════════════════════════════
   Constants
══════════════════════════════════════════════════════════════════════════ */
const INITIAL_MESSAGE = {
  id: 1,
  role: 'bot',
  content: 'Bonjour ! Je suis **Mena**, l\'assistante IA de MENWork.\n\nJe peux vous aider sur la plateforme — missions, certifications, paiements, forfaits — ou répondre à toute question générale. N\'hésitez pas à me parler naturellement, comme vous le feriez avec un assistant humain.',
  timestamp: new Date().toISOString(),
  engine: 'mena',
};

const SUGGESTIONS = [
  'Comment publier une mission ?',
  'Comment obtenir la certification ?',
  'Comment fonctionnent les paiements ?',
  'Quels sont les forfaits disponibles ?',
  'Explique-moi le mode urgence',
];

/* ══════════════════════════════════════════════════════════════════════════
   ChatbotPage
══════════════════════════════════════════════════════════════════════════ */
export default function ChatbotPage() {
  const { user } = useSelector((s) => s.auth);

  const [leftWidth,   setLeftWidth]  = useState(272);
  const [isDragging,  setIsDragging] = useState(false);
  const bodyRef = useRef(null);

  const [messages,  setMessages]  = useState([INITIAL_MESSAGE]);
  const [input,     setInput]     = useState('');
  const [sending,   setSending]   = useState(false);
  const [aiEngine,  setAiEngine]  = useState(null);

  const messagesEndRef = useRef(null);
  const inputRef       = useRef(null);

  /* ── Resize ── */
  useEffect(() => {
    if (!isDragging) return;
    const onMove = (e) => {
      if (!bodyRef.current) return;
      const rect = bodyRef.current.getBoundingClientRect();
      setLeftWidth(Math.min(Math.max(e.clientX - rect.left, 220), 480));
    };
    const onUp = () => { setIsDragging(false); document.body.style.cursor = ''; document.body.style.userSelect = ''; };
    document.body.style.cursor = 'col-resize';
    document.body.style.userSelect = 'none';
    document.addEventListener('mousemove', onMove);
    document.addEventListener('mouseup', onUp);
    return () => { document.removeEventListener('mousemove', onMove); document.removeEventListener('mouseup', onUp); };
  }, [isDragging]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, sending]);

  /* ── Send ── */
  const sendMessage = useCallback(async (text) => {
    const msg = (text ?? input).trim();
    if (!msg || sending) return;

    setInput('');
    setSending(true);

    const userMsg = { id: Date.now(), role: 'user', content: msg, timestamp: new Date().toISOString() };
    const currentMessages = [...messages, userMsg];
    setMessages(currentMessages);

    if (inputRef.current) inputRef.current.style.height = 'auto';

    try {
      // 1. Conversational layer — greetings, thanks, reactions, etc.
      const convReply = matchConversationKB(msg, currentMessages);
      if (convReply) {
        setAiEngine('mena');
        setMessages((prev) => [...prev, {
          id: Date.now() + 1, role: 'bot', content: convReply,
          timestamp: new Date().toISOString(), engine: 'mena',
        }]);
        return;
      }

      // 2. Platform KB — instant MENWork answers
      const kbAnswer = matchPlatformKB(msg);
      if (kbAnswer) {
        setAiEngine('platform_kb');
        setMessages((prev) => [...prev, {
          id: Date.now() + 1, role: 'bot', content: kbAnswer,
          timestamp: new Date().toISOString(), engine: 'platform_kb',
        }]);
        return;
      }

      // 3. Google AI Mode via SerpAPI
      const query  = buildQuery(msg, currentMessages);
      const data   = await fetchGoogleAI(query);
      const result = parseAIResponse(data);

      if (result?.text?.trim()) {
        setAiEngine(result.engine);
        setMessages((prev) => [...prev, {
          id: Date.now() + 1, role: 'bot',
          content: result.text, sources: result.sources || [],
          timestamp: new Date().toISOString(), engine: result.engine,
        }]);
      } else {
        setMessages((prev) => [...prev, {
          id: Date.now() + 1, role: 'bot',
          content: generateFallbackResponse(msg),
          timestamp: new Date().toISOString(), engine: 'mena',
        }]);
      }
    } catch {
      setMessages((prev) => [...prev, {
        id: Date.now() + 1, role: 'bot',
        content: generateFallbackResponse(msg),
        timestamp: new Date().toISOString(), engine: 'mena',
      }]);
    } finally {
      setSending(false);
      setTimeout(() => inputRef.current?.focus(), 50);
    }
  }, [input, sending, messages]);

  const handleNew = () => {
    setMessages([{ ...INITIAL_MESSAGE, id: Date.now(), timestamp: new Date().toISOString() }]);
    setInput('');
    setAiEngine(null);
    setTimeout(() => inputRef.current?.focus(), 50);
  };

  const userCount  = messages.filter((m) => m.role === 'user').length;

  const engineLabel =
    aiEngine === 'google_ai'  ? 'Google AI Mode' :
    aiEngine === 'platform_kb' ? 'Base MENWork' :
    aiEngine === 'mena'       ? 'Mena IA' :
    'En ligne';

  return (
    <div className="flex h-screen overflow-hidden bg-slate-50">
      <Sidebar />

      <div ref={bodyRef} className="ml-60 flex flex-1 min-h-0 overflow-hidden">

        {/* ── Left panel ── */}
        <aside style={{ width: leftWidth, minWidth: 220, maxWidth: 480 }}
          className="flex flex-col shrink-0 bg-white border-r border-slate-200 overflow-hidden">

          <div className="px-4 py-4 border-b border-slate-100 shrink-0">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-emerald-700 flex items-center justify-center shrink-0">
                  <span className="material-symbols-outlined text-white text-[15px]"
                    style={{ fontVariationSettings: "'FILL' 1" }}>smart_toy</span>
                </div>
                <div>
                  <p className="text-sm font-semibold text-slate-900 leading-none">Mena — Assistant IA</p>
                  <div className="flex items-center gap-1.5 mt-0.5">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                    <span className="text-[10px] text-slate-400">{engineLabel}</span>
                  </div>
                </div>
              </div>
              <button onClick={handleNew} title="Nouvelle conversation"
                className="w-8 h-8 rounded-lg border border-slate-200 flex items-center justify-center text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors">
                <span className="material-symbols-outlined text-[16px]">add</span>
              </button>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto p-4 space-y-6" style={{ scrollbarWidth: 'none' }}>

            {/* Session */}
            <div>
              <p className="text-[10px] font-semibold text-slate-400 uppercase tracking-widest mb-2">Session actuelle</p>
              <div className="flex items-center gap-2.5 p-3 bg-emerald-50 border border-emerald-200 rounded-xl">
                <div className="w-7 h-7 rounded-lg bg-emerald-700 flex items-center justify-center shrink-0">
                  <span className="material-symbols-outlined text-white text-[13px]"
                    style={{ fontVariationSettings: "'FILL' 1" }}>smart_toy</span>
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-semibold text-slate-800 truncate">Mena — MENWork</p>
                  <p className="text-[10px] text-slate-400 truncate">
                    {userCount > 0 ? `${userCount} message${userCount > 1 ? 's' : ''} échangé${userCount > 1 ? 's' : ''}` : 'Nouvelle session'}
                  </p>
                </div>
                <span className="w-2 h-2 rounded-full bg-emerald-500 shrink-0" />
              </div>
            </div>

            {/* Suggestions */}
            <div>
              <p className="text-[10px] font-semibold text-slate-400 uppercase tracking-widest mb-2">Suggestions</p>
              <div className="space-y-1.5">
                {SUGGESTIONS.map((s) => (
                  <button key={s} onClick={() => sendMessage(s)} disabled={sending}
                    className="w-full text-left text-xs text-slate-600 px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-800 transition-all disabled:opacity-50">
                    <span className="material-symbols-outlined text-emerald-500 text-[12px] align-middle mr-1.5">arrow_forward_ios</span>
                    {s}
                  </button>
                ))}
              </div>
            </div>

            {/* Info */}
            <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl">
              <p className="text-[10px] font-semibold text-slate-500 flex items-center gap-1 mb-1.5">
                <span className="material-symbols-outlined text-[12px]" style={{ fontVariationSettings: "'FILL' 1" }}>info</span>
                À propos de Mena
              </p>
              <p className="text-[10px] text-slate-400 leading-relaxed">
                Mena est l'assistante IA de MENWork. Elle répond à vos questions sur la plateforme, maintient une conversation naturelle, et utilise Google AI Mode pour les recherches générales.
              </p>
            </div>
          </div>
        </aside>

        {/* ── Resize divider ── */}
        <div onMouseDown={() => setIsDragging(true)}
          className={`w-px shrink-0 cursor-col-resize transition-colors ${
            isDragging ? 'bg-emerald-400' : 'bg-slate-200 hover:bg-emerald-300'
          }`} />

        {/* ── Main chat ── */}
        <div className="flex-1 flex flex-col min-w-0 overflow-hidden">

          {/* Header */}
          <div className="bg-white border-b border-slate-200 px-6 py-3.5 flex items-center justify-between shrink-0">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-emerald-700 flex items-center justify-center shadow-sm shrink-0">
                <span className="material-symbols-outlined text-white text-base"
                  style={{ fontVariationSettings: "'FILL' 1" }}>smart_toy</span>
              </div>
              <div>
                <p className="font-semibold text-slate-900 text-sm leading-none">Mena — Assistante IA MENWork</p>
                <div className="flex items-center gap-1.5 mt-0.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                  <span className="text-[11px] text-slate-400">
                    {aiEngine === 'google_ai'   ? 'Propulsé par Google AI Mode' :
                     aiEngine === 'platform_kb' ? 'Base de connaissance MENWork' :
                     aiEngine === 'mena'        ? 'Conversation naturelle' :
                     'Disponible · Répond instantanément'}
                  </span>
                </div>
              </div>
            </div>
            <button onClick={handleNew}
              className="flex items-center gap-1.5 px-3 py-1.5 border border-slate-200 rounded-lg text-xs font-medium text-slate-600 hover:bg-slate-50 hover:text-slate-900 transition-colors">
              <span className="material-symbols-outlined text-[14px]">add_comment</span>
              Nouvelle conversation
            </button>
          </div>

          {/* Messages */}
          <div className="flex-1 overflow-y-auto px-6 py-6 space-y-5 min-h-0 bg-slate-50">
            {messages.map((msg) => (
              <div key={msg.id} className={`flex gap-3 ${msg.role === 'user' ? 'flex-row-reverse' : ''}`}>

                <div className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 shadow-sm self-end ${
                  msg.role === 'bot' ? 'bg-emerald-700' : 'bg-slate-200'
                }`}>
                  {msg.role === 'bot' ? (
                    <span className="material-symbols-outlined text-white text-xs"
                      style={{ fontVariationSettings: "'FILL' 1" }}>smart_toy</span>
                  ) : (
                    <span className="text-slate-600 font-semibold text-xs">
                      {user?.full_name?.[0]?.toUpperCase() || 'U'}
                    </span>
                  )}
                </div>

                <div className={`max-w-[78%] flex flex-col gap-1 ${msg.role === 'user' ? 'items-end' : 'items-start'}`}>
                  <div className={`px-4 py-3 rounded-2xl shadow-sm ${
                    msg.role === 'user'
                      ? 'bg-emerald-700 text-white rounded-tr-sm'
                      : msg.error
                        ? 'bg-red-50 border border-red-100 rounded-tl-sm'
                        : 'bg-white border border-slate-200 rounded-tl-sm'
                  }`}>
                    {msg.role === 'user'
                      ? <p className="text-sm text-white leading-relaxed whitespace-pre-wrap">{msg.content}</p>
                      : <RichText content={msg.content} />
                    }
                  </div>

                  {msg.sources?.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 px-1">
                      {msg.sources.map((src, i) => (
                        <a key={i} href={src.link} target="_blank" rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 px-2 py-1 bg-white border border-slate-200 rounded-lg text-[10px] text-slate-500 hover:text-emerald-700 hover:border-emerald-200 transition-colors max-w-[180px]">
                          <span className="material-symbols-outlined text-[11px]">link</span>
                          <span className="truncate">{src.title || src.link}</span>
                        </a>
                      ))}
                    </div>
                  )}

                  <div className={`flex items-center gap-2 px-1 ${msg.role === 'user' ? 'flex-row-reverse' : ''}`}>
                    <span className="text-[10px] text-slate-400">
                      {new Date(msg.timestamp).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}
                    </span>
                    {msg.engine === 'google_ai' && (
                      <span className="text-[9px] font-medium text-slate-300 flex items-center gap-0.5">
                        <span className="material-symbols-outlined text-[10px]">auto_awesome</span>
                        Google AI
                      </span>
                    )}
                    {msg.engine === 'platform_kb' && (
                      <span className="text-[9px] font-medium text-emerald-400 flex items-center gap-0.5">
                        <span className="material-symbols-outlined text-[10px]">verified</span>
                        MENWork
                      </span>
                    )}
                    {msg.engine === 'mena' && (
                      <span className="text-[9px] font-medium text-violet-400 flex items-center gap-0.5">
                        <span className="material-symbols-outlined text-[10px]">psychology</span>
                        Mena
                      </span>
                    )}
                  </div>
                </div>
              </div>
            ))}

            {sending && (
              <div className="flex gap-3">
                <div className="w-8 h-8 rounded-xl bg-emerald-700 flex items-center justify-center shadow-sm self-end">
                  <span className="material-symbols-outlined text-white text-xs"
                    style={{ fontVariationSettings: "'FILL' 1" }}>smart_toy</span>
                </div>
                <div className="bg-white border border-slate-200 rounded-2xl rounded-tl-sm px-4 py-3 shadow-sm">
                  <div className="flex gap-1 items-center h-4">
                    {[0, 1, 2].map((i) => (
                      <div key={i} className="w-2 h-2 rounded-full bg-slate-300 animate-bounce"
                        style={{ animationDelay: `${i * 150}ms` }} />
                    ))}
                  </div>
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Input */}
          <div className="px-6 py-4 border-t border-slate-200 bg-white shrink-0">
            <div className="flex gap-3 items-end bg-slate-50 border border-slate-200 rounded-2xl px-4 py-3 focus-within:bg-white focus-within:border-emerald-400 focus-within:ring-2 focus-within:ring-emerald-100 transition-all">
              <textarea
                ref={inputRef}
                rows={1}
                value={input}
                onChange={(e) => {
                  setInput(e.target.value);
                  e.target.style.height = 'auto';
                  e.target.style.height = Math.min(e.target.scrollHeight, 120) + 'px';
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendMessage(); }
                }}
                placeholder="Écrivez un message…"
                disabled={sending}
                className="flex-1 bg-transparent text-sm text-slate-800 placeholder-slate-400 outline-none resize-none leading-relaxed min-h-[22px]"
                style={{ maxHeight: 120 }}
              />
              <button onClick={() => sendMessage()} disabled={!input.trim() || sending}
                className="w-9 h-9 bg-emerald-700 text-white rounded-xl flex items-center justify-center hover:bg-emerald-800 active:scale-95 transition-all disabled:opacity-30 disabled:cursor-not-allowed shrink-0">
                <span className="material-symbols-outlined text-base" style={{ fontVariationSettings: "'FILL' 1" }}>
                  {sending ? 'hourglass_empty' : 'send'}
                </span>
              </button>
            </div>
            <div className="flex items-center justify-between mt-2 px-1">
              <p className="text-[10px] text-slate-400 flex items-center gap-1">
                <span className="material-symbols-outlined text-[11px]" style={{ fontVariationSettings: "'FILL' 1" }}>lock</span>
                Conversation sécurisée · Shift+Entrée pour saut de ligne
              </p>
              {input.length > 0 && <p className="text-[10px] text-slate-300">{input.length}</p>}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
