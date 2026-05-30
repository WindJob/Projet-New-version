import React, { useState, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import Navbar from '../components/Navbar';

export default function ForgotPassword() {
  const [step, setStep]       = useState(1); // 1=enter email, 2=OTP sent
  const [method, setMethod]   = useState('email'); // 'email' | 'phone'
  const [email, setEmail]     = useState('');
  const [phone, setPhone]     = useState('');
  const [otp, setOtp]         = useState(['', '', '', '', '']);
  const [loading, setLoading] = useState(false);
  const otpRefs = useRef([]);
  const navigate = useNavigate();

  const handleSend = async e => {
    e.preventDefault();
    setLoading(true);
    try {
      await fetch('/api/auth/forgot-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(method === 'email' ? { email } : { phone }),
      });
      setStep(2);
    } finally {
      setLoading(false);
    }
  };

  const handleOtpChange = (idx, val) => {
    const next = [...otp];
    next[idx] = val.replace(/\D/, '').slice(-1);
    setOtp(next);
    if (val && idx < 4) otpRefs.current[idx + 1]?.focus();
  };

  const handleOtpKeyDown = (idx, e) => {
    if (e.key === 'Backspace' && !otp[idx] && idx > 0) {
      otpRefs.current[idx - 1]?.focus();
    }
  };

  return (
    <div className="min-h-screen bg-white">
      <Navbar />

      <div className="pt-24 pb-16 px-4">
        <div className="max-w-lg mx-auto text-center">

          <h1 className="font-display text-4xl font-black text-on-surface mb-6">
            Mot de passe oublié
          </h1>

          {step === 1 && (
            <>
              <p className="text-on-surface-variant mb-8 max-w-md mx-auto">
                {method === 'email'
                  ? 'Entrez votre adresse email et nous vous enverrons un code de vérification vers cette adresse'
                  : 'Entrez votre numéro de Téléphone et nous vous enverrons un code de vérification vers cette adresse'}
              </p>

              {/* Method tabs */}
              <div className="flex justify-center gap-4 mb-6">
                <button
                  onClick={() => setMethod('email')}
                  className={`px-5 py-2 rounded-xl text-sm font-semibold transition-colors ${
                    method === 'email' ? 'bg-primary text-white' : 'text-on-surface-variant hover:text-on-surface border border-outline'
                  }`}
                >
                  Email
                </button>
                <button
                  onClick={() => setMethod('phone')}
                  className={`px-5 py-2 rounded-xl text-sm font-semibold transition-colors ${
                    method === 'phone' ? 'bg-primary text-white' : 'text-on-surface-variant hover:text-on-surface border border-outline'
                  }`}
                >
                  Téléphone
                </button>
              </div>

              <form onSubmit={handleSend} className="max-w-md mx-auto">
                <div className="relative mb-4">
                  <span className="absolute left-4 top-1/2 -translate-y-1/2 material-symbols-outlined text-on-surface-variant text-xl">person</span>
                  <input
                    type={method === 'email' ? 'email' : 'tel'}
                    value={method === 'email' ? email : phone}
                    onChange={e => method === 'email' ? setEmail(e.target.value) : setPhone(e.target.value)}
                    required
                    placeholder={method === 'email' ? 'votre Adresse email' : 'votre Numéro de Téléphone'}
                    className="w-full pl-12 pr-4 py-3.5 border border-outline rounded-xl text-sm text-on-surface placeholder:text-slate-400 focus:outline-none focus:border-teal focus:ring-1 focus:ring-teal bg-white"
                  />
                </div>

                <div className="mb-8 text-left">
                  <Link to="#" className="text-sm text-teal font-semibold hover:underline">
                    Vous n'avez pas accès à vos emails ?
                  </Link>
                </div>

                <div className="flex gap-4">
                  <button
                    type="submit"
                    disabled={loading}
                    className="flex-1 py-4 bg-slate-500 text-white rounded-xl font-bold text-sm hover:bg-slate-600 transition-colors flex items-center justify-center gap-2"
                  >
                    {loading
                      ? <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                      : 'Envoyez le lien'}
                  </button>
                  <button
                    type="button"
                    onClick={() => navigate('/login')}
                    className="flex-1 py-4 bg-secondary text-white rounded-xl font-bold text-sm hover:bg-secondary-light transition-colors"
                  >
                    Retour
                  </button>
                </div>
              </form>
            </>
          )}

          {step === 2 && (
            <>
              <p className="text-on-surface mb-2 max-w-md mx-auto">
                Nous vous avons envoyé un lien de réinitialisation à{' '}
                <strong className="underline">{email || phone}</strong>.{' '}
                Le lien est valide pendant 30 minutes.
              </p>
              <p className="text-teal text-sm font-medium mb-8 max-w-md mx-auto">
                Attention!! vérifier vos spams si le code n'apparaît pas dans votre boîte email
              </p>

              {/* OTP boxes */}
              <div className="flex justify-center gap-3 mb-4">
                {otp.map((digit, idx) => (
                  <input
                    key={idx}
                    ref={el => otpRefs.current[idx] = el}
                    type="text"
                    inputMode="numeric"
                    maxLength={1}
                    value={digit}
                    onChange={e => handleOtpChange(idx, e.target.value)}
                    onKeyDown={e => handleOtpKeyDown(idx, e)}
                    className="w-12 h-14 text-center text-xl font-bold border-2 border-outline rounded-xl focus:outline-none focus:border-primary text-on-surface"
                  />
                ))}
              </div>

              <div className="mb-8">
                <button onClick={() => setStep(1)} className="text-sm text-teal font-semibold hover:underline">
                  Modifier l'adresse email !
                </button>
              </div>

              <div className="max-w-md mx-auto">
                <button
                  onClick={handleSend}
                  disabled={loading}
                  className="w-full py-4 bg-slate-500 text-white rounded-xl font-bold text-sm hover:bg-slate-600 transition-colors flex items-center justify-center gap-2"
                >
                  {loading
                    ? <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    : 'Renvoyer le lien'}
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
