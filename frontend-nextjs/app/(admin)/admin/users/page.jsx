'use client';
import { useState, useEffect } from 'react';
import Sidebar from '@/components/Sidebar';
import { authAPI } from '@/services/api';

const ROLE_CLS = { admin: 'badge-red', provider: 'badge-blue', client: 'badge-green' };

export default function AdminUsers() {
  const [users,   setUsers]   = useState([]);
  const [loading, setLoading] = useState(true);
  const [search,  setSearch]  = useState('');
  const [filter,  setFilter]  = useState('all');

  useEffect(() => {
    authAPI.getUsers({ limit: 100 })
      .then(r => setUsers(Array.isArray(r.data) ? r.data : r.data?.users || []))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const filtered = users.filter(u => {
    const matchSearch = !search || u.email?.toLowerCase().includes(search.toLowerCase()) || u.full_name?.toLowerCase().includes(search.toLowerCase());
    const matchFilter = filter === 'all' || u.role === filter;
    return matchSearch && matchFilter;
  });

  const changeRole = async (id, role) => {
    await authAPI.updateUserRole(id, role).catch(() => {});
    setUsers(prev => prev.map(u => u.id === id ? { ...u, role } : u));
  };

  const deleteUser = async (id) => {
    if (!confirm('Supprimer cet utilisateur ?')) return;
    await authAPI.deleteUser(id).catch(() => {});
    setUsers(prev => prev.filter(u => u.id !== id));
  };

  return (
    <div className="flex min-h-screen bg-background">
      <Sidebar />
      <main className="ml-64 flex-1 px-8 py-8">
        <div className="mb-6">
          <h1 className="font-display text-2xl font-black text-on-surface">Gestion des utilisateurs</h1>
          <p className="text-on-surface-variant text-sm mt-1">{users.length} utilisateur{users.length > 1 ? 's' : ''} enregistré{users.length > 1 ? 's' : ''}</p>
        </div>

        <div className="flex items-center gap-3 mb-6">
          <div className="relative flex-1 max-w-xs">
            <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-on-surface-variant text-base">search</span>
            <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Rechercher par nom ou email…" className="input-field pl-10 py-2.5 text-sm" />
          </div>
          {['all', 'client', 'provider', 'admin'].map(r => (
            <button key={r} onClick={() => setFilter(r)}
              className={`px-4 py-2 rounded-xl text-sm font-semibold transition-all capitalize ${filter === r ? 'bg-primary text-white shadow-sm' : 'bg-white border border-outline text-on-surface-variant hover:text-on-surface'}`}>
              {r === 'all' ? 'Tous' : r === 'provider' ? 'Prestataires' : r === 'client' ? 'Clients' : 'Admins'}
            </button>
          ))}
        </div>

        {loading ? (
          <div className="flex justify-center py-20"><div className="w-8 h-8 border-2 border-secondary border-t-transparent rounded-full animate-spin" /></div>
        ) : (
          <div className="table-wrapper">
            <table className="w-full">
              <thead>
                <tr>{['Nom', 'Email', 'Rôle', 'Statut', 'Inscrit le', 'Actions'].map(h => <th key={h} className="th">{h}</th>)}</tr>
              </thead>
              <tbody>
                {filtered.map(u => (
                  <tr key={u.id} className="tr-hover">
                    <td className="td font-semibold">{u.full_name || '—'}</td>
                    <td className="td text-on-surface-variant">{u.email}</td>
                    <td className="td"><span className={ROLE_CLS[u.role] || 'badge-gray'}>{u.role}</span></td>
                    <td className="td"><span className={u.is_active ? 'badge-green' : 'badge-gray'}>{u.is_active ? 'Actif' : 'Inactif'}</span></td>
                    <td className="td text-xs">{u.created_at ? new Date(u.created_at).toLocaleDateString('fr-FR') : '—'}</td>
                    <td className="td">
                      <div className="flex items-center gap-2">
                        <select value={u.role} onChange={e => changeRole(u.id, e.target.value)}
                          className="text-xs border border-outline rounded-lg px-2 py-1 bg-white">
                          <option value="client">Client</option>
                          <option value="provider">Prestataire</option>
                          <option value="admin">Admin</option>
                        </select>
                        <button onClick={() => deleteUser(u.id)} className="p-1.5 text-error hover:bg-error/10 rounded-lg transition-colors">
                          <span className="material-symbols-outlined text-sm">delete</span>
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {filtered.length === 0 && (
              <div className="py-10 text-center text-on-surface-variant">Aucun utilisateur trouvé</div>
            )}
          </div>
        )}
      </main>
    </div>
  );
}
