'use client';
import { useState } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import Sidebar from '@/components/Sidebar';
import { authAPI } from '@/services/api';
import { setUser } from '@/store/slices/authSlice';

export default function ClientSettings() {
  const { user }  = useSelector(s => s.auth);
  const dispatch  = useDispatch();
  const [form,    setForm]    = useState({ full_name: user?.full_name || '', email: user?.email || '', phone: '' });
  const [pwdForm, setPwdForm] = useState({ current: '', newPwd: '', confirm: '' });
  const [saving,  setSaving]  = useState(false);
  const [msg,     setMsg]     = useState('');
  const [error,   setError]   = useState('');

  const set  = e => setForm(p => ({ ...p, [e.target.name]: e.target.value }));
  const setPwd = e => setPwdForm(p => ({ ...p, [e.target.name]: e.target.value }));

  const saveProfile = async (e) => {
    e.preventDefault();
    setSaving(true); setMsg(''); setError('');
    try {
      await authAPI.updateProfile(user.id, { full_name: form.full_name });
      dispatch(setUser({ ...user, full_name: form.full_name }));
      setMsg('Profil mis à jour avec succès');
    } catch (err) {
      setError(err.response?.data?.detail || 'Erreur lors de la sauvegarde');
    } finally {
      setSaving(false);
    }
  };

  const changePassword = async (e) => {
    e.preventDefault();
    if (pwdForm.newPwd !== pwdForm.confirm) { setError('Les mots de passe ne correspondent pas'); return; }
    setSaving(true); setMsg(''); setError('');
    try {
      await authAPI.changePassword(user.id, { old_password: pwdForm.current, new_password: pwdForm.newPwd });
      setPwdForm({ current: '', newPwd: '', confirm: '' });
      setMsg('Mot de passe modifié avec succès');
    } catch (err) {
      setError(err.response?.data?.detail || 'Erreur lors du changement de mot de passe');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="flex min-h-screen bg-background">
      <Sidebar variant="light" />
      <main className="ml-64 flex-1 px-8 py-8">
        <div className="max-w-2xl">
          <h1 className="font-display text-2xl font-black text-on-surface mb-6">Paramètres du compte</h1>

          {msg   && <div className="flex items-center gap-3 p-3.5 bg-secondary/10 text-secondary rounded-xl text-sm mb-5 border border-secondary/20"><span className="material-symbols-outlined text-base fill-icon">check_circle</span>{msg}</div>}
          {error && <div className="flex items-center gap-3 p-3.5 bg-error-container text-error rounded-xl text-sm mb-5 border border-error/20"><span className="material-symbols-outlined text-base fill-icon">error</span>{error}</div>}

          {/* Profile */}
          <form onSubmit={saveProfile} className="card p-6 mb-5">
            <h2 className="font-bold text-on-surface mb-4 flex items-center gap-2">
              <span className="material-symbols-outlined text-primary fill-icon">manage_accounts</span>
              Informations personnelles
            </h2>
            <div className="space-y-4">
              <div>
                <label className="label">Nom complet</label>
                <input name="full_name" value={form.full_name} onChange={set} className="input-field" />
              </div>
              <div>
                <label className="label">Adresse email</label>
                <input name="email" value={form.email} disabled className="input-field opacity-60 cursor-not-allowed" />
                <p className="text-xs text-on-surface-variant mt-1">L'email ne peut pas être modifié</p>
              </div>
            </div>
            <button type="submit" disabled={saving} className="mt-5 flex items-center gap-2 px-5 py-2.5 bg-primary text-white rounded-xl text-sm font-bold hover:bg-primary-light transition-colors disabled:opacity-60">
              {saving ? <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" /> : <span className="material-symbols-outlined text-base">save</span>}
              Sauvegarder
            </button>
          </form>

          {/* Password */}
          <form onSubmit={changePassword} className="card p-6">
            <h2 className="font-bold text-on-surface mb-4 flex items-center gap-2">
              <span className="material-symbols-outlined text-primary fill-icon">lock</span>
              Changer le mot de passe
            </h2>
            <div className="space-y-4">
              {[
                { name: 'current', label: 'Mot de passe actuel', val: pwdForm.current },
                { name: 'newPwd',  label: 'Nouveau mot de passe', val: pwdForm.newPwd },
                { name: 'confirm', label: 'Confirmer le nouveau mot de passe', val: pwdForm.confirm },
              ].map(f => (
                <div key={f.name}>
                  <label className="label">{f.label}</label>
                  <input name={f.name} type="password" value={f.val} onChange={setPwd} placeholder="••••••••" className="input-field" />
                </div>
              ))}
            </div>
            <button type="submit" disabled={saving} className="mt-5 flex items-center gap-2 px-5 py-2.5 bg-primary text-white rounded-xl text-sm font-bold hover:bg-primary-light transition-colors disabled:opacity-60">
              Changer le mot de passe
            </button>
          </form>
        </div>
      </main>
    </div>
  );
}
