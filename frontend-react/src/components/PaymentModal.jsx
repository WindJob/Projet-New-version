import React, { useState, useEffect, useRef, useCallback } from 'react';
import { paymentAPI } from '../services/api';

// Cameroon phone operator detection (mirrors backend logic)
function detectOperator(phone) {
  const digits = phone.replace(/\D/g, '');
  const local = digits.startsWith('237') ? digits.slice(3) : digits;
  const MTN_P = ['670','671','672','673','674','675','676','677','678','679',
                 '650','651','652','653','654','680','681','682','683','684','685'];
  const ORA_P = ['690','691','692','693','694','695','696','697','698','699',
                 '655','656','657','658','659'];
  if (MTN_P.some(p => local.startsWith(p))) return 'mtn';
  if (ORA_P.some(p => local.startsWith(p))) return 'orange';
  return 'unknown';
}

const METHODS = [
  {
    key: 'mtn',
    label: 'MTN Mobile Money',
    sub: 'Paiement instantané par USSD',
    icon: 'phone_android',
    activeBg: 'bg-yellow-50 border-yellow-400',
    idleBg: 'bg-white border-slate-200',
    tag: 'bg-yellow-100 text-yellow-800',
  },
  {
    key: 'orange',
    label: 'Orange Money',
    sub: 'Paiement instantané par USSD',
    icon: 'phone_android',
    activeBg: 'bg-orange-50 border-orange-400',
    idleBg: 'bg-white border-slate-200',
    tag: 'bg-orange-100 text-orange-800',
  },
  {
    key: 'bank',
    label: 'Virement bancaire',
    sub: 'Confirmation sous 24–48h ouvrées',
    icon: 'account_balance',
    activeBg: 'bg-slate-50 border-slate-400',
    idleBg: 'bg-white border-slate-200',
    tag: 'bg-slate-100 text-slate-700',
  },
];

function fmt(n) { return Number(n).toLocaleString('fr-FR'); }

export default function PaymentModal({ plan, amount, billing, userId, onSuccess, onClose }) {
  const [step, setStep] = useState(1);          // 1=method, 2=details, 3=processing, 4=result
  const [method, setMethod] = useState('mtn');
  const [phone, setPhone] = useState('');
  const [operator, setOperator] = useState('unknown');
  const [bankConfig, setBankConfig] = useState(null);
  const [transferRef, setTransferRef] = useState('');
  const [resultStatus, setResultStatus] = useState(null); // 'completed' | 'failed' | 'awaiting_transfer'
  const [error, setError] = useState('');
  const [pollElapsed, setPollElapsed] = useState(0);
  const pollRef = useRef(null);
  const pollCountRef = useRef(0);

  useEffect(() => {
    paymentAPI.getPublicConfig()
      .then(r => setBankConfig(r.data || {}))
      .catch(() => setBankConfig({}));
  }, []);

  useEffect(() => {
    const digits = phone.replace(/\D/g, '');
    setOperator(digits.length >= 9 ? detectOperator(digits) : 'unknown');
  }, [phone]);

  // Cleanup polling on unmount
  useEffect(() => () => { if (pollRef.current) clearInterval(pollRef.current); }, []);

  const startPolling = useCallback((ref) => {
    pollCountRef.current = 0;
    setPollElapsed(0);
    pollRef.current = setInterval(async () => {
      pollCountRef.current += 1;
      setPollElapsed(s => s + 5);
      try {
        const r = await paymentAPI.checkPayment(ref);
        const st = r.data?.status;
        if (st === 'completed' || st === 'failed') {
          clearInterval(pollRef.current);
          setResultStatus(st);
          setStep(4);
          return;
        }
      } catch { /* network hiccup — keep polling */ }
      // Give up after 5 minutes (60 × 5s)
      if (pollCountRef.current >= 60) {
        clearInterval(pollRef.current);
        setResultStatus('failed');
        setStep(4);
      }
    }, 5000);
  }, []);

  const phoneDigits = phone.replace(/\D/g, '');
  const localDigits = phoneDigits.startsWith('237') ? phoneDigits.slice(3) : phoneDigits;
  const phoneValid = localDigits.length === 9;
  const methodMatchesOp = method === 'bank' || (method === 'mtn' && operator === 'mtn') || (method === 'orange' && operator === 'orange');
  const operatorLabel = operator === 'mtn' ? 'MTN' : operator === 'orange' ? 'Orange' : null;
  const activeMethod = METHODS.find(m => m.key === method);

  const handleInitiate = async () => {
    setError('');
    setStep(3);
    const payload = {
      user_id: userId,
      plan_id: plan.dbId ?? plan.id,
      billing_cycle: billing,
      payment_method: method,
      amount,
      currency: 'XAF',
      ...(method !== 'bank' && { phone_number: phoneDigits }),
    };
    try {
      const r = await paymentAPI.initiatePayment(payload);
      const data = r.data;
      if (method === 'bank') {
        setTransferRef(data.transfer_ref || String(data.payment_id));
        setResultStatus('awaiting_transfer');
        setStep(4);
      } else {
        startPolling(data.campay_reference);
      }
    } catch (err) {
      const msg = err.response?.data?.detail || "Erreur lors de l'initiation du paiement.";
      setError(msg);
      setResultStatus('failed');
      setStep(4);
    }
  };

  const handleRetry = () => {
    if (pollRef.current) clearInterval(pollRef.current);
    setStep(1);
    setError('');
    setResultStatus(null);
    setPollElapsed(0);
    pollCountRef.current = 0;
  };

  const mins = Math.floor(pollElapsed / 60);
  const secs = pollElapsed % 60;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden">

        {/* ── Modal header ── */}
        <div className="bg-gradient-to-r from-slate-800 to-slate-700 px-6 py-5 flex items-center justify-between">
          <div>
            <p className="text-white/60 text-xs font-bold uppercase tracking-wider mb-0.5">Paiement sécurisé</p>
            <div className="flex items-baseline gap-2.5">
              <p className="text-white font-black text-lg">{plan.name}</p>
              <span className="text-white/40">·</span>
              <p className="text-white font-black text-lg">{fmt(amount)} FCFA</p>
              <p className="text-white/50 text-xs">/{billing === 'annual' ? 'an' : 'mois'}</p>
            </div>
          </div>
          {step !== 3 && (
            <button onClick={onClose} className="p-2 hover:bg-white/10 rounded-xl text-white/50 transition-colors">
              <span className="material-symbols-outlined">close</span>
            </button>
          )}
        </div>

        <div className="p-6">

          {/* ── Step 1 : choose method ── */}
          {step === 1 && (
            <>
              <h3 className="font-bold text-on-surface text-sm mb-4">Mode de paiement</h3>
              <div className="space-y-2.5 mb-6">
                {METHODS.map(m => (
                  <label
                    key={m.key}
                    className={`flex items-center gap-3.5 p-4 border-2 rounded-xl cursor-pointer transition-all ${
                      method === m.key ? m.activeBg : m.idleBg
                    }`}
                  >
                    <input
                      type="radio"
                      name="pay-method"
                      value={m.key}
                      checked={method === m.key}
                      onChange={() => setMethod(m.key)}
                      className="accent-primary-container"
                    />
                    <span className={`material-symbols-outlined text-xl ${method === m.key ? 'text-primary-container' : 'text-slate-400'}`}>
                      {m.icon}
                    </span>
                    <div className="flex-1">
                      <p className={`font-bold text-sm ${method === m.key ? 'text-on-surface' : 'text-slate-600'}`}>{m.label}</p>
                      <p className="text-xs text-slate-400 mt-0.5">{m.sub}</p>
                    </div>
                  </label>
                ))}
              </div>
              <button
                onClick={() => setStep(2)}
                className="w-full py-3.5 bg-primary-container text-white rounded-xl font-black hover:opacity-90 transition-opacity"
              >
                Continuer
                <span className="material-symbols-outlined text-base align-middle ml-1">arrow_forward</span>
              </button>
            </>
          )}

          {/* ── Step 2 : details ── */}
          {step === 2 && (
            <>
              <button
                onClick={() => setStep(1)}
                className="flex items-center gap-1.5 text-xs text-slate-400 hover:text-slate-600 mb-4 transition-colors"
              >
                <span className="material-symbols-outlined text-sm">arrow_back</span>
                Retour
              </button>

              {/* Mobile Money flow */}
              {method !== 'bank' ? (
                <>
                  <div className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold mb-4 ${activeMethod?.tag}`}>
                    <span className="material-symbols-outlined text-sm">{activeMethod?.icon}</span>
                    {activeMethod?.label}
                  </div>

                  <h3 className="font-bold text-on-surface text-sm mb-1">Numéro Mobile Money</h3>
                  <p className="text-xs text-slate-400 mb-3">
                    Ce numéro recevra la demande de confirmation USSD.
                  </p>

                  <div className="relative mb-2">
                    <div className="absolute left-3.5 top-1/2 -translate-y-1/2 flex items-center gap-2">
                      <span className="text-xs font-bold text-slate-500">🇨🇲 +237</span>
                      <span className="w-px h-4 bg-slate-200" />
                    </div>
                    <input
                      type="tel"
                      value={phone}
                      onChange={e => setPhone(e.target.value)}
                      placeholder="6XX XX XX XX"
                      className="w-full pl-24 pr-14 py-3.5 border-2 border-slate-200 rounded-xl text-sm font-semibold focus:border-primary-container focus:outline-none transition-colors"
                    />
                    {operatorLabel && (
                      <span className={`absolute right-3 top-1/2 -translate-y-1/2 text-[11px] font-black px-2 py-0.5 rounded-full ${operator === 'mtn' ? 'bg-yellow-100 text-yellow-700' : 'bg-orange-100 text-orange-700'}`}>
                        {operatorLabel}
                      </span>
                    )}
                  </div>

                  {/* Operator mismatch */}
                  {phoneValid && !methodMatchesOp && (
                    <div className="flex items-start gap-2 text-xs text-amber-700 bg-amber-50 border border-amber-200 rounded-lg p-2.5 mb-3">
                      <span className="material-symbols-outlined text-sm shrink-0 mt-0.5" style={{ fontVariationSettings: "'FILL' 1" }}>warning</span>
                      Ce numéro semble appartenir à {operatorLabel || 'un autre opérateur'}. Changez de méthode ou utilisez le bon numéro.
                    </div>
                  )}

                  <div className="flex items-start gap-2 text-xs text-slate-400 bg-slate-50 rounded-lg p-3 mb-5">
                    <span className="material-symbols-outlined text-sm shrink-0 mt-0.5">info</span>
                    Vous recevrez une notification USSD. Composez votre code PIN Mobile Money pour valider le paiement.
                  </div>

                  <button
                    onClick={handleInitiate}
                    disabled={!phoneValid || !methodMatchesOp}
                    className="w-full py-3.5 bg-primary-container text-white rounded-xl font-black hover:opacity-90 disabled:opacity-40 disabled:cursor-not-allowed transition-all"
                  >
                    Payer {fmt(amount)} FCFA
                  </button>
                </>
              ) : (
                // Bank transfer flow
                <>
                  <h3 className="font-bold text-on-surface text-sm mb-1">Coordonnées bancaires</h3>
                  <p className="text-xs text-slate-400 mb-4">
                    Effectuez un virement vers ce compte. Votre abonnement sera activé après vérification.
                  </p>

                  {bankConfig === null ? (
                    <div className="bg-slate-50 rounded-xl p-5 text-center text-xs text-slate-400 mb-4">
                      Chargement des coordonnées…
                    </div>
                  ) : (
                    <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 mb-4 space-y-2.5">
                      {[
                        ['Banque',       bankConfig.bank_name],
                        ['Titulaire',    bankConfig.bank_holder],
                        ['N° de compte', bankConfig.bank_account],
                        ['RIB / Clé',    bankConfig.bank_rib],
                        ['SWIFT / BIC',  bankConfig.bank_swift],
                        ['Agence',       bankConfig.bank_branch],
                      ].filter(([, v]) => v).map(([label, value]) => (
                        <div key={label} className="flex items-center justify-between">
                          <span className="text-xs text-slate-400 font-medium">{label}</span>
                          <span className="text-xs font-bold text-on-surface">{value}</span>
                        </div>
                      ))}
                      <div className="pt-2 border-t border-slate-200 flex items-center justify-between">
                        <span className="text-xs text-slate-400 font-medium">Montant</span>
                        <span className="text-sm font-black text-on-surface">{fmt(amount)} XAF</span>
                      </div>
                    </div>
                  )}

                  <div className="flex items-start gap-2 text-xs text-amber-700 bg-amber-50 border border-amber-200 rounded-lg p-3 mb-5">
                    <span className="material-symbols-outlined text-sm shrink-0 mt-0.5" style={{ fontVariationSettings: "'FILL' 1" }}>schedule</span>
                    L'activation sera effectuée manuellement sous 24–48h ouvrées après réception du virement.
                  </div>

                  <button
                    onClick={handleInitiate}
                    className="w-full py-3.5 bg-primary-container text-white rounded-xl font-black hover:opacity-90 transition-opacity"
                  >
                    J'ai noté les coordonnées — Enregistrer ma demande
                  </button>
                </>
              )}
            </>
          )}

          {/* ── Step 3 : processing / polling ── */}
          {step === 3 && (
            <div className="py-6 text-center">
              <div className="w-16 h-16 rounded-full bg-primary-container/10 flex items-center justify-center mx-auto mb-5">
                <div className="w-9 h-9 border-[3px] border-primary-container border-t-transparent rounded-full animate-spin" />
              </div>
              <h3 className="font-black text-on-surface text-lg mb-2">Paiement en cours…</h3>
              <p className="text-slate-500 text-sm mb-1">
                {method === 'mtn'
                  ? 'Vérifiez votre téléphone MTN et composez votre PIN.'
                  : 'Vérifiez votre téléphone Orange et confirmez le paiement.'}
              </p>
              <p className="text-slate-400 text-xs mt-1">
                Attente : {mins > 0 ? `${mins}m ` : ''}{secs}s
              </p>
              {pollElapsed >= 60 && (
                <div className="mt-5 text-xs text-slate-400 bg-slate-50 rounded-lg p-3 text-left">
                  Si vous n'avez pas reçu la notification USSD, vérifiez que votre téléphone est allumé et que votre solde Mobile Money est suffisant.
                </div>
              )}
            </div>
          )}

          {/* ── Step 4 : result ── */}
          {step === 4 && (
            <div className="py-4 text-center">

              {resultStatus === 'completed' && (
                <>
                  <div className="w-16 h-16 rounded-full bg-secondary/10 flex items-center justify-center mx-auto mb-5">
                    <span className="material-symbols-outlined text-4xl text-secondary" style={{ fontVariationSettings: "'FILL' 1" }}>check_circle</span>
                  </div>
                  <h3 className="font-black text-on-surface text-xl mb-2">Paiement réussi !</h3>
                  <p className="text-slate-500 text-sm mb-6">
                    Votre forfait <strong>{plan.name}</strong> est maintenant actif.
                  </p>
                  <button
                    onClick={onSuccess}
                    className="w-full py-3.5 bg-secondary text-white rounded-xl font-black hover:opacity-90 transition-opacity"
                  >
                    Accéder à mon forfait
                  </button>
                </>
              )}

              {resultStatus === 'awaiting_transfer' && (
                <>
                  <div className="w-16 h-16 rounded-full bg-amber-50 flex items-center justify-center mx-auto mb-5">
                    <span className="material-symbols-outlined text-4xl text-amber-500" style={{ fontVariationSettings: "'FILL' 1" }}>pending</span>
                  </div>
                  <h3 className="font-black text-on-surface text-xl mb-2">Demande enregistrée</h3>
                  <p className="text-slate-500 text-sm mb-3">
                    Effectuez le virement en mentionnant cette référence dans le libellé :
                  </p>
                  <div className="bg-slate-100 rounded-xl p-3 mb-2 font-mono text-base font-black text-on-surface tracking-widest break-all">
                    {transferRef}
                  </div>
                  <p className="text-xs text-slate-400 mb-6">
                    Votre abonnement sera activé sous 24–48h ouvrées après vérification du virement.
                  </p>
                  <button
                    onClick={onClose}
                    className="w-full py-3.5 bg-primary-container text-white rounded-xl font-black hover:opacity-90 transition-opacity"
                  >
                    Compris
                  </button>
                </>
              )}

              {resultStatus === 'failed' && (
                <>
                  <div className="w-16 h-16 rounded-full bg-red-50 flex items-center justify-center mx-auto mb-5">
                    <span className="material-symbols-outlined text-4xl text-red-500" style={{ fontVariationSettings: "'FILL' 1" }}>cancel</span>
                  </div>
                  <h3 className="font-black text-on-surface text-xl mb-2">Paiement échoué</h3>
                  <p className="text-slate-500 text-sm mb-2">
                    {error || "Le paiement n'a pas pu être traité."}
                  </p>
                  <p className="text-slate-400 text-xs mb-6">
                    Vérifiez votre solde et réessayez, ou choisissez un autre mode de paiement.
                  </p>
                  <div className="flex gap-3">
                    <button
                      onClick={handleRetry}
                      className="flex-1 py-3 bg-primary-container text-white rounded-xl font-bold hover:opacity-90 transition-opacity"
                    >
                      Réessayer
                    </button>
                    <button
                      onClick={onClose}
                      className="flex-1 py-3 border-2 border-slate-200 text-slate-500 rounded-xl font-bold hover:border-slate-300 transition-colors"
                    >
                      Annuler
                    </button>
                  </div>
                </>
              )}
            </div>
          )}

        </div>

        {/* Security footer */}
        {step <= 2 && (
          <div className="px-6 pb-5 flex items-center justify-center gap-2 text-xs text-slate-400">
            <span className="material-symbols-outlined text-sm" style={{ fontVariationSettings: "'FILL' 1" }}>lock</span>
            Paiement 100% sécurisé · Données chiffrées · Sans engagement
          </div>
        )}
      </div>
    </div>
  );
}
