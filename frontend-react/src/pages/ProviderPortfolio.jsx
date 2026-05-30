import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useSelector } from 'react-redux';
import Sidebar from '../components/Sidebar';
import { contentAPI, userAPI } from '../services/api';

// ── helpers ────────────────────────────────────────────────────────────────────

const readAsDataUrl = (file) =>
  new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = (e) => resolve(e.target.result);
    r.onerror = reject;
    r.readAsDataURL(file);
  });

const formatSize = (bytes) => {
  if (!bytes) return '';
  if (bytes < 1024) return `${bytes} o`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} Ko`;
  return `${(bytes / 1024 / 1024).toFixed(1)} Mo`;
};

const SKILL_LEVELS = ['Débutant', 'Intermédiaire', 'Avancé', 'Expert'];

// ── PDF/Image upload zone ──────────────────────────────────────────────────────

function UploadZone({ accept, label, hint, value, onChange, icon = 'upload_file' }) {
  const inputRef = useRef(null);
  const [dragging, setDragging] = useState(false);

  const handleFile = useCallback((file) => {
    if (!file) return;
    onChange(file);
  }, [onChange]);

  return (
    <div>
      <label className="block text-sm font-bold text-on-surface mb-1.5">{label}</label>
      <div
        onClick={() => inputRef.current?.click()}
        onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => { e.preventDefault(); setDragging(false); handleFile(e.dataTransfer.files[0]); }}
        className={`relative border-2 rounded-xl p-5 text-center cursor-pointer transition-all ${
          dragging
            ? 'border-primary-container bg-primary-container/5 scale-[1.01]'
            : value
            ? 'border-secondary/40 bg-secondary/5'
            : 'border-dashed border-slate-200 hover:border-primary-container/40 hover:bg-primary-container/5'
        }`}
      >
        {value ? (
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-red-50 border border-red-100 flex items-center justify-center shrink-0">
              <span className="material-symbols-outlined text-red-400 text-xl" style={{ fontVariationSettings: "'FILL' 1" }}>
                {accept?.includes('pdf') ? 'picture_as_pdf' : 'image'}
              </span>
            </div>
            <div className="flex-1 min-w-0 text-left">
              <p className="text-sm font-bold text-on-surface truncate">{value.name}</p>
              <p className="text-xs text-slate-400">{formatSize(value.size)}</p>
            </div>
            <button
              type="button"
              onClick={(e) => { e.stopPropagation(); onChange(null); }}
              className="p-1.5 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors"
            >
              <span className="material-symbols-outlined text-base">close</span>
            </button>
          </div>
        ) : (
          <>
            <span className="material-symbols-outlined text-3xl text-slate-300 mb-2 block">{icon}</span>
            <p className="text-sm font-semibold text-slate-500">Cliquez ou glissez un fichier</p>
            {hint && <p className="text-xs text-slate-400 mt-0.5">{hint}</p>}
          </>
        )}
      </div>
      <input
        ref={inputRef}
        type="file"
        accept={accept}
        className="hidden"
        onChange={(e) => handleFile(e.target.files[0] || null)}
      />
    </div>
  );
}

// ── PDF / Image viewer modal ───────────────────────────────────────────────────

function FileViewer({ src, title, type, onClose }) {
  if (!src) return null;
  const isPdf = type === 'pdf';

  const handleDownload = () => {
    const a = document.createElement('a');
    a.href = src;
    a.download = title || (isPdf ? 'document.pdf' : 'image');
    a.click();
  };

  return (
    <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center z-[60] p-4">
      <div className="bg-white rounded-2xl w-full max-w-4xl flex flex-col shadow-2xl overflow-hidden" style={{ height: '88vh' }}>
        {/* Header */}
        <div className="flex items-center gap-3 px-6 py-4 border-b border-slate-100 shrink-0">
          <div className={`w-9 h-9 rounded-xl flex items-center justify-center ${isPdf ? 'bg-red-50' : 'bg-blue-50'}`}>
            <span className={`material-symbols-outlined text-xl ${isPdf ? 'text-red-400' : 'text-blue-400'}`} style={{ fontVariationSettings: "'FILL' 1" }}>
              {isPdf ? 'picture_as_pdf' : 'image'}
            </span>
          </div>
          <div className="flex-1 min-w-0">
            <p className="font-bold text-on-surface text-sm truncate">{title}</p>
            <p className="text-xs text-slate-400">{isPdf ? 'Document PDF' : 'Image'}</p>
          </div>
          <button
            onClick={handleDownload}
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-primary-container border border-primary-container/30 rounded-lg hover:bg-primary-container/5 transition-colors"
          >
            <span className="material-symbols-outlined text-sm">download</span>
            Télécharger
          </button>
          <button onClick={onClose} className="p-2 hover:bg-slate-100 rounded-xl transition-colors ml-1">
            <span className="material-symbols-outlined text-slate-400">close</span>
          </button>
        </div>
        {/* Content */}
        <div className="flex-1 min-h-0 bg-slate-100">
          {isPdf ? (
            <iframe src={src} title={title} className="w-full h-full border-0" />
          ) : (
            <div className="w-full h-full flex items-center justify-center p-4">
              <img src={src} alt={title} className="max-w-full max-h-full object-contain rounded-lg shadow-md" />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// ── main component ─────────────────────────────────────────────────────────────

export default function ProviderPortfolio() {
  const { user } = useSelector((s) => s.auth);

  const [profile, setProfile] = useState(null);
  const [posts, setPosts] = useState([]);
  const [skills, setSkills] = useState([]);
  const [diplomas, setDiplomas] = useState([]);
  const [certs, setCerts] = useState([]);
  const [loading, setLoading] = useState(true);

  // modals
  const [showProjectModal, setShowProjectModal] = useState(false);
  const [showSkillModal, setShowSkillModal] = useState(false);
  const [showDiplomaModal, setShowDiplomaModal] = useState(false);
  const [showCertModal, setShowCertModal] = useState(false);

  // forms
  const [projectForm, setProjectForm] = useState({
    title: '', content: '', category: '', result: '', project_url: '',
    image_file: null, image_url: '',
  });
  const [imageMode, setImageMode] = useState('upload'); // 'upload' | 'url'
  const [skillForm, setSkillForm] = useState({ name: '', level: 'Expert' });
  const [diplomaForm, setDiplomaForm] = useState({ degree: '', school: '', year: '', field: '', pdf_file: null });
  const [certForm, setCertForm] = useState({ name: '', issuer: '', year: '', pdf_file: null });
  const [saving, setSaving] = useState(false);

  // viewer
  const [viewer, setViewer] = useState(null); // { src, title, type }

  useEffect(() => {
    if (!user?.id) return;
    Promise.all([
      userAPI.getProviderByUser(user.id).catch(() => ({ data: null })),
      contentAPI.getPosts({ user_id: user.id }).catch(() => ({ data: [] })),
    ]).then(([pRes, postRes]) => {
      setProfile(pRes.data);
      setPosts(postRes.data || []);
      if (pRes.data?.skills?.length)         setSkills(pRes.data.skills);
      if (pRes.data?.diplomas?.length)        setDiplomas(pRes.data.diplomas);
      if (pRes.data?.certifications?.length)  setCerts(pRes.data.certifications);
    }).finally(() => setLoading(false));
  }, [user?.id]);

  // ── project handlers ─────────────────────────────────────────────────────────

  const handleAddProject = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      let imageUrl = '';
      if (imageMode === 'upload' && projectForm.image_file) {
        imageUrl = await readAsDataUrl(projectForm.image_file);
      } else if (imageMode === 'url' && projectForm.image_url.trim()) {
        imageUrl = projectForm.image_url.trim();
      }

      const res = await contentAPI.createPost({
        title: projectForm.title,
        content: projectForm.content,
        category: projectForm.category,
        result: projectForm.result,
        project_url: projectForm.project_url,
        image_url: imageUrl,
        user_id: user?.id,
        provider_id: user?.id,
      });

      setPosts((prev) => [{
        ...res.data,
        image_url: imageUrl,
        project_url: projectForm.project_url,
      }, ...prev]);

      setShowProjectModal(false);
      setProjectForm({ title: '', content: '', category: '', result: '', project_url: '', image_file: null, image_url: '' });
      setImageMode('upload');
    } catch { /* silent */ }
    setSaving(false);
  };

  const handleDeleteProject = async (id) => {
    if (!window.confirm('Supprimer cette réalisation ?')) return;
    try {
      await contentAPI.deletePost(id);
      setPosts((prev) => prev.filter((p) => p.id !== id));
    } catch { /* silent */ }
  };

  // ── diploma handlers ─────────────────────────────────────────────────────────

  const handleAddDiploma = async (e) => {
    e.preventDefault();
    let pdf_url = '';
    let pdf_name = '';
    if (diplomaForm.pdf_file) {
      pdf_url = await readAsDataUrl(diplomaForm.pdf_file);
      pdf_name = diplomaForm.pdf_file.name;
    }
    setDiplomas((d) => [...d, {
      id: Date.now(),
      degree: diplomaForm.degree,
      school: diplomaForm.school,
      year: diplomaForm.year,
      field: diplomaForm.field,
      pdf_url,
      pdf_name,
    }]);
    setShowDiplomaModal(false);
    setDiplomaForm({ degree: '', school: '', year: '', field: '', pdf_file: null });
  };

  // ── cert handlers ────────────────────────────────────────────────────────────

  const handleAddCert = async (e) => {
    e.preventDefault();
    let pdf_url = '';
    let pdf_name = '';
    if (certForm.pdf_file) {
      pdf_url = await readAsDataUrl(certForm.pdf_file);
      pdf_name = certForm.pdf_file.name;
    }
    setCerts((c) => [...c, {
      id: Date.now(),
      name: certForm.name,
      issuer: certForm.issuer,
      year: certForm.year,
      pdf_url,
      pdf_name,
    }]);
    setShowCertModal(false);
    setCertForm({ name: '', issuer: '', year: '', pdf_file: null });
  };

  const handleAddSkill = (e) => {
    e.preventDefault();
    if (skillForm.name && !skills.includes(skillForm.name))
      setSkills((s) => [...s, skillForm.name]);
    setShowSkillModal(false);
    setSkillForm({ name: '', level: 'Expert' });
  };

  const initials = user?.full_name?.split(' ').map((n) => n[0]).join('').toUpperCase().slice(0, 2) || 'PR';

  // ── render ───────────────────────────────────────────────────────────────────

  return (
    <div className="flex min-h-screen bg-background">
      <Sidebar />

      <main className="ml-64 flex-1 p-8 max-w-5xl">

        {/* ── Profile header ──────────────────────────────────────────────── */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden mb-6">
          <div className="h-32 bg-gradient-to-r from-primary-container via-slate-700 to-slate-800" />
          <div className="px-8 pb-6">
            <div className="flex items-end justify-between -mt-10 mb-4">
              <div className="shrink-0">
                {profile?.avatar_url ? (
                  <img
                    src={profile.avatar_url}
                    alt={user?.full_name}
                    className="w-20 h-20 rounded-2xl object-cover border-4 border-white shadow-lg"
                  />
                ) : (
                  <div className="w-20 h-20 rounded-2xl bg-white border-4 border-white shadow-lg flex items-center justify-center text-primary-container font-display font-black text-2xl">
                    {initials}
                  </div>
                )}
              </div>
              <span className="flex items-center gap-1.5 px-3 py-1.5 bg-secondary/10 text-secondary rounded-full text-xs font-bold border border-secondary/20">
                <span className="material-symbols-outlined text-xs" style={{ fontVariationSettings: "'FILL' 1" }}>verified</span>
                Profil certifié MENWork
              </span>
            </div>
            <h1 className="font-display text-2xl font-black text-on-surface">{user?.full_name || 'Prénom Nom'}</h1>
            <p className="text-base text-slate-600 font-medium mt-0.5">{profile?.title || 'Titre professionnel'}</p>
            <div className="flex flex-wrap items-center gap-4 mt-3 text-xs text-slate-500">
              {profile?.city && (
                <span className="flex items-center gap-1">
                  <span className="material-symbols-outlined text-sm">location_on</span>
                  {profile.city}{profile.country ? `, ${profile.country}` : ''}
                </span>
              )}
              <span className="flex items-center gap-1">
                <span className="material-symbols-outlined text-sm">folder_shared</span>
                {posts.length} réalisation{posts.length > 1 ? 's' : ''}
              </span>
              <span className="flex items-center gap-1">
                <span className="material-symbols-outlined text-sm">school</span>
                {diplomas.length} diplôme{diplomas.length > 1 ? 's' : ''}
              </span>
              <span className="flex items-center gap-1">
                <span className="material-symbols-outlined text-sm">verified_user</span>
                {certs.length} certification{certs.length > 1 ? 's' : ''}
              </span>
            </div>
            {profile?.bio && <p className="mt-4 text-sm text-slate-600 leading-relaxed max-w-2xl">{profile.bio}</p>}
          </div>
        </div>

        {/* ── Compétences ─────────────────────────────────────────────────── */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 mb-6">
          <div className="flex items-center justify-between mb-5">
            <h2 className="font-display font-bold text-on-surface text-lg flex items-center gap-2">
              <span className="material-symbols-outlined text-primary-container">psychology</span>
              Compétences
            </h2>
            <button
              onClick={() => setShowSkillModal(true)}
              className="flex items-center gap-1.5 text-xs font-bold text-primary-container hover:bg-primary-container/5 px-3 py-1.5 rounded-lg transition-colors"
            >
              <span className="material-symbols-outlined text-sm">add</span>Ajouter
            </button>
          </div>
          {skills.length === 0 ? (
            <p className="text-sm text-slate-400 italic">Aucune compétence ajoutée.</p>
          ) : (
            <div className="flex flex-wrap gap-2">
              {skills.map((skill) => (
                <div key={skill} className="group relative flex items-center gap-2 px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm font-semibold text-slate-700 hover:border-primary-container/30 transition-colors">
                  <span className="w-2 h-2 rounded-full bg-secondary" />
                  {skill}
                  <button
                    onClick={() => setSkills((s) => s.filter((sk) => sk !== skill))}
                    className="opacity-0 group-hover:opacity-100 transition-opacity ml-1 text-red-400 hover:text-red-600"
                  >
                    <span className="material-symbols-outlined text-xs">close</span>
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* ── Réalisations ────────────────────────────────────────────────── */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 mb-6">
          <div className="flex items-center justify-between mb-5">
            <h2 className="font-display font-bold text-on-surface text-lg flex items-center gap-2">
              <span className="material-symbols-outlined text-primary-container">work_history</span>
              Réalisations &amp; Projets
            </h2>
            <button
              onClick={() => setShowProjectModal(true)}
              className="flex items-center gap-1.5 text-xs font-bold text-primary-container hover:bg-primary-container/5 px-3 py-1.5 rounded-lg transition-colors"
            >
              <span className="material-symbols-outlined text-sm">add</span>Ajouter
            </button>
          </div>

          {loading ? (
            <div className="text-center py-8"><span className="material-symbols-outlined animate-spin text-3xl text-slate-300">sync</span></div>
          ) : posts.length === 0 ? (
            <div className="text-center py-8 border-2 border-dashed border-slate-200 rounded-xl">
              <span className="material-symbols-outlined text-4xl text-slate-300">folder_open</span>
              <p className="text-sm text-slate-400 mt-2">Aucune réalisation ajoutée</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {posts.map((post) => (
                <div key={post.id} className="group border border-slate-200 rounded-xl overflow-hidden hover:shadow-md transition-all">
                  {/* Image */}
                  <div className="relative h-40 bg-gradient-to-br from-primary-container/15 to-secondary/10 overflow-hidden">
                    {post.image_url ? (
                      <img
                        src={post.image_url}
                        alt={post.title}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center">
                        <span className="material-symbols-outlined text-5xl text-primary-container/20">image</span>
                      </div>
                    )}
                    {/* Overlay actions */}
                    <div className="absolute inset-0 bg-black/0 group-hover:bg-black/30 transition-all flex items-center justify-center gap-2 opacity-0 group-hover:opacity-100">
                      {post.image_url && (
                        <button
                          onClick={() => setViewer({ src: post.image_url, title: post.title, type: 'image' })}
                          className="p-2 bg-white/90 rounded-lg text-slate-700 hover:bg-white transition-colors"
                          title="Voir l'image"
                        >
                          <span className="material-symbols-outlined text-base">zoom_in</span>
                        </button>
                      )}
                      {post.project_url && (
                        <a
                          href={post.project_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={(e) => e.stopPropagation()}
                          className="p-2 bg-white/90 rounded-lg text-slate-700 hover:bg-white transition-colors"
                          title="Voir le projet en ligne"
                        >
                          <span className="material-symbols-outlined text-base">open_in_new</span>
                        </a>
                      )}
                      <button
                        onClick={() => handleDeleteProject(post.id)}
                        className="p-2 bg-white/90 rounded-lg text-red-500 hover:bg-white transition-colors"
                        title="Supprimer"
                      >
                        <span className="material-symbols-outlined text-base">delete</span>
                      </button>
                    </div>
                  </div>

                  <div className="p-4">
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="font-bold text-sm text-on-surface leading-tight">{post.title}</h3>
                      {post.project_url && (
                        <a
                          href={post.project_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="shrink-0 flex items-center gap-1 text-[10px] font-bold text-primary-container hover:underline"
                        >
                          <span className="material-symbols-outlined text-xs">open_in_new</span>
                          Voir
                        </a>
                      )}
                    </div>
                    {post.content && <p className="text-xs text-slate-500 line-clamp-2 mt-1">{post.content}</p>}
                    {post.category && (
                      <span className="inline-block mt-2 text-[10px] font-bold uppercase tracking-wider bg-primary-container/10 text-primary-container px-2 py-0.5 rounded-full">
                        {post.category}
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* ── Diplômes ────────────────────────────────────────────────────── */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 mb-6">
          <div className="flex items-center justify-between mb-5">
            <h2 className="font-display font-bold text-on-surface text-lg flex items-center gap-2">
              <span className="material-symbols-outlined text-primary-container">school</span>
              Diplômes &amp; Formations
            </h2>
            <button
              onClick={() => setShowDiplomaModal(true)}
              className="flex items-center gap-1.5 text-xs font-bold text-primary-container hover:bg-primary-container/5 px-3 py-1.5 rounded-lg transition-colors"
            >
              <span className="material-symbols-outlined text-sm">add</span>Ajouter
            </button>
          </div>
          {diplomas.length === 0 ? (
            <p className="text-sm text-slate-400 italic">Aucun diplôme ajouté.</p>
          ) : (
            <div className="space-y-3">
              {diplomas.map((d) => (
                <div key={d.id} className="group flex items-start gap-4 p-4 rounded-xl border border-slate-100 hover:border-slate-200 hover:bg-slate-50 transition-all">
                  <div className="w-11 h-11 rounded-xl bg-primary-container/10 flex items-center justify-center shrink-0">
                    <span className="material-symbols-outlined text-primary-container">school</span>
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-bold text-on-surface text-sm">{d.degree}</p>
                    <p className="text-xs text-slate-500 mt-0.5">{d.school}</p>
                    <div className="flex items-center gap-3 mt-1 text-xs text-slate-400">
                      {d.field && <span>{d.field}</span>}
                      {d.year && <><span>·</span><span>{d.year}</span></>}
                    </div>
                    {/* PDF badge */}
                    {d.pdf_url ? (
                      <button
                        onClick={() => setViewer({ src: d.pdf_url, title: d.pdf_name || d.degree, type: 'pdf' })}
                        className="mt-2 flex items-center gap-1.5 text-[11px] font-bold text-red-500 hover:text-red-600 bg-red-50 hover:bg-red-100 px-2.5 py-1 rounded-lg transition-colors"
                      >
                        <span className="material-symbols-outlined text-sm" style={{ fontVariationSettings: "'FILL' 1" }}>picture_as_pdf</span>
                        Voir le diplôme PDF
                      </button>
                    ) : (
                      <span className="mt-2 inline-flex items-center gap-1 text-[11px] text-slate-400 italic">
                        <span className="material-symbols-outlined text-xs">upload_file</span>
                        Aucun PDF joint
                      </span>
                    )}
                  </div>
                  <button
                    onClick={() => setDiplomas((list) => list.filter((x) => x.id !== d.id))}
                    className="opacity-0 group-hover:opacity-100 p-1.5 text-red-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-all"
                  >
                    <span className="material-symbols-outlined text-sm">delete</span>
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* ── Certifications ──────────────────────────────────────────────── */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6">
          <div className="flex items-center justify-between mb-5">
            <h2 className="font-display font-bold text-on-surface text-lg flex items-center gap-2">
              <span className="material-symbols-outlined text-primary-container">verified_user</span>
              Certifications &amp; Documents
            </h2>
            <button
              onClick={() => setShowCertModal(true)}
              className="flex items-center gap-1.5 text-xs font-bold text-primary-container hover:bg-primary-container/5 px-3 py-1.5 rounded-lg transition-colors"
            >
              <span className="material-symbols-outlined text-sm">upload_file</span>Ajouter
            </button>
          </div>
          {certs.length === 0 ? (
            <div
              onClick={() => setShowCertModal(true)}
              className="border-2 border-dashed border-slate-200 rounded-xl p-8 text-center cursor-pointer hover:border-primary-container/40 hover:bg-primary-container/5 transition-all"
            >
              <span className="material-symbols-outlined text-4xl text-slate-300">upload_file</span>
              <p className="text-sm text-slate-400 mt-2">Cliquez pour ajouter une certification</p>
            </div>
          ) : (
            <div className="space-y-3">
              {certs.map((c) => (
                <div key={c.id} className="group flex items-center gap-4 p-4 rounded-xl border border-slate-100 hover:border-slate-200 hover:bg-slate-50 transition-all">
                  <div className="w-11 h-11 rounded-xl bg-red-50 border border-red-100 flex items-center justify-center shrink-0">
                    <span className="material-symbols-outlined text-red-400 text-lg" style={{ fontVariationSettings: "'FILL' 1" }}>
                      {c.pdf_url ? 'picture_as_pdf' : 'workspace_premium'}
                    </span>
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-bold text-on-surface text-sm">{c.name}</p>
                    <p className="text-xs text-slate-500">{c.issuer}{c.year ? ` · ${c.year}` : ''}</p>
                    {c.pdf_url ? (
                      <button
                        onClick={() => setViewer({ src: c.pdf_url, title: c.pdf_name || c.name, type: 'pdf' })}
                        className="mt-1.5 flex items-center gap-1.5 text-[11px] font-bold text-red-500 hover:text-red-600 bg-red-50 hover:bg-red-100 px-2.5 py-1 rounded-lg transition-colors"
                      >
                        <span className="material-symbols-outlined text-sm" style={{ fontVariationSettings: "'FILL' 1" }}>picture_as_pdf</span>
                        Voir la certification PDF
                      </button>
                    ) : (
                      <span className="mt-1.5 inline-flex items-center gap-1 text-[11px] text-slate-400 italic">
                        <span className="material-symbols-outlined text-xs">upload_file</span>
                        Aucun PDF joint
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                    <button
                      onClick={() => setCerts((list) => list.filter((x) => x.id !== c.id))}
                      className="p-1.5 text-red-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                    >
                      <span className="material-symbols-outlined text-sm">delete</span>
                    </button>
                  </div>
                </div>
              ))}
              <button
                onClick={() => setShowCertModal(true)}
                className="w-full py-3 border-2 border-dashed border-slate-200 rounded-xl text-sm text-slate-400 font-medium hover:border-primary-container/40 hover:text-primary-container hover:bg-primary-container/5 transition-all"
              >
                + Ajouter une certification
              </button>
            </div>
          )}
        </div>

      </main>

      {/* ══ PDF / Image viewer ════════════════════════════════════════════════ */}
      <FileViewer
        src={viewer?.src}
        title={viewer?.title}
        type={viewer?.type}
        onClose={() => setViewer(null)}
      />

      {/* ══ Project modal ═════════════════════════════════════════════════════ */}
      {showProjectModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl max-w-2xl w-full shadow-2xl overflow-hidden max-h-[92vh] flex flex-col">
            <div className="px-6 py-5 border-b border-slate-100 flex items-center justify-between shrink-0">
              <h2 className="font-display font-bold text-on-surface text-lg">Nouvelle réalisation</h2>
              <button onClick={() => setShowProjectModal(false)} className="p-1.5 hover:bg-slate-100 rounded-lg">
                <span className="material-symbols-outlined text-slate-400">close</span>
              </button>
            </div>

            <form onSubmit={handleAddProject} className="p-6 space-y-5 overflow-y-auto">
              {/* Image upload */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="text-sm font-bold text-on-surface">Image du projet</label>
                  <div className="flex rounded-lg border border-slate-200 overflow-hidden text-xs font-bold">
                    {['upload', 'url'].map((mode) => (
                      <button
                        key={mode}
                        type="button"
                        onClick={() => setImageMode(mode)}
                        className={`px-3 py-1.5 transition-colors ${imageMode === mode ? 'bg-primary-container text-white' : 'text-slate-500 hover:bg-slate-50'}`}
                      >
                        {mode === 'upload' ? 'Fichier' : 'URL'}
                      </button>
                    ))}
                  </div>
                </div>

                {imageMode === 'upload' ? (
                  <UploadZone
                    accept="image/*"
                    label=""
                    hint="PNG, JPG, WebP — max 2 Mo"
                    icon="image"
                    value={projectForm.image_file}
                    onChange={(f) => setProjectForm((p) => ({ ...p, image_file: f }))}
                  />
                ) : (
                  <div className="relative">
                    <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-slate-400">link</span>
                    <input
                      value={projectForm.image_url}
                      onChange={(e) => setProjectForm((p) => ({ ...p, image_url: e.target.value }))}
                      placeholder="https://monsite.com/image.png"
                      className="w-full pl-10 pr-4 py-3 border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-primary-container/30 focus:border-primary-container outline-none"
                    />
                  </div>
                )}
              </div>

              {/* Text fields */}
              {[
                { label: 'Titre du projet *', key: 'title', required: true, placeholder: "Ex : Application mobile Boutique Dakar" },
                { label: 'Catégorie', key: 'category', placeholder: 'Développement web, Design...' },
                { label: 'Résultat obtenu', key: 'result', placeholder: 'Ex : +40% de conversions, livré en 3 semaines' },
              ].map((f) => (
                <div key={f.key}>
                  <label className="block text-sm font-semibold text-on-surface mb-1.5">{f.label}</label>
                  <input
                    value={projectForm[f.key]}
                    onChange={(e) => setProjectForm((p) => ({ ...p, [f.key]: e.target.value }))}
                    required={f.required}
                    placeholder={f.placeholder}
                    className="w-full px-4 py-2.5 border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-primary-container/30 focus:border-primary-container outline-none"
                  />
                </div>
              ))}

              <div>
                <label className="block text-sm font-semibold text-on-surface mb-1.5">Description</label>
                <textarea
                  value={projectForm.content}
                  onChange={(e) => setProjectForm((p) => ({ ...p, content: e.target.value }))}
                  rows={4}
                  placeholder="Contexte du projet, stack technique, défis relevés..."
                  className="w-full px-4 py-2.5 border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-primary-container/30 outline-none resize-none"
                />
              </div>

              {/* Project URL */}
              <div>
                <label className="block text-sm font-semibold text-on-surface mb-1.5">
                  Lien du projet en ligne
                  <span className="ml-1.5 text-[10px] font-normal text-slate-400">(optionnel)</span>
                </label>
                <div className="relative">
                  <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-slate-400">open_in_new</span>
                  <input
                    value={projectForm.project_url}
                    onChange={(e) => setProjectForm((p) => ({ ...p, project_url: e.target.value }))}
                    placeholder="https://monprojet.com"
                    className="w-full pl-10 pr-4 py-2.5 border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-primary-container/30 focus:border-primary-container outline-none"
                  />
                </div>
              </div>

              <div className="flex gap-3 pt-2">
                <button type="button" onClick={() => setShowProjectModal(false)} className="flex-1 py-2.5 border border-slate-200 rounded-xl text-sm font-semibold text-slate-700 hover:bg-slate-50">Annuler</button>
                <button type="submit" disabled={saving} className="flex-1 py-2.5 bg-primary-container text-white rounded-xl text-sm font-bold hover:opacity-90 disabled:opacity-60">
                  {saving ? 'Sauvegarde...' : 'Publier'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ══ Skill modal ═══════════════════════════════════════════════════════ */}
      {showSkillModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl max-w-sm w-full shadow-2xl p-6">
            <h2 className="font-display font-bold text-on-surface text-lg mb-5">Ajouter une compétence</h2>
            <form onSubmit={handleAddSkill} className="space-y-4">
              <div>
                <label className="block text-sm font-semibold mb-1.5">Compétence *</label>
                <input
                  value={skillForm.name}
                  onChange={(e) => setSkillForm((f) => ({ ...f, name: e.target.value }))}
                  required
                  placeholder="React, Figma, Marketing..."
                  className="w-full px-4 py-2.5 border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-primary-container/30 outline-none"
                />
              </div>
              <div>
                <label className="block text-sm font-semibold mb-1.5">Niveau</label>
                <select
                  value={skillForm.level}
                  onChange={(e) => setSkillForm((f) => ({ ...f, level: e.target.value }))}
                  className="w-full px-4 py-2.5 border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-primary-container/30 outline-none"
                >
                  {SKILL_LEVELS.map((l) => <option key={l}>{l}</option>)}
                </select>
              </div>
              <div className="flex gap-3">
                <button type="button" onClick={() => setShowSkillModal(false)} className="flex-1 py-2.5 border border-slate-200 rounded-xl text-sm font-semibold hover:bg-slate-50">Annuler</button>
                <button type="submit" className="flex-1 py-2.5 bg-primary-container text-white rounded-xl text-sm font-bold hover:opacity-90">Ajouter</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ══ Diploma modal ═════════════════════════════════════════════════════ */}
      {showDiplomaModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl max-w-md w-full shadow-2xl overflow-hidden max-h-[92vh] flex flex-col">
            <div className="px-6 py-5 border-b border-slate-100 flex items-center justify-between shrink-0">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-primary-container/10 flex items-center justify-center">
                  <span className="material-symbols-outlined text-primary-container text-lg">school</span>
                </div>
                <h2 className="font-display font-bold text-on-surface text-lg">Ajouter un diplôme</h2>
              </div>
              <button onClick={() => setShowDiplomaModal(false)} className="p-1.5 hover:bg-slate-100 rounded-lg">
                <span className="material-symbols-outlined text-slate-400">close</span>
              </button>
            </div>

            <form onSubmit={handleAddDiploma} className="p-6 space-y-4 overflow-y-auto">
              {[
                { label: 'Intitulé du diplôme *', key: 'degree', ph: 'Ex : Master Informatique', required: true },
                { label: 'Établissement *', key: 'school', ph: "Ex : Université FHB d'Abidjan", required: true },
                { label: 'Domaine', key: 'field', ph: 'Génie logiciel, Finance...' },
                { label: "Année d'obtention", key: 'year', ph: '2022' },
              ].map((f) => (
                <div key={f.key}>
                  <label className="block text-sm font-semibold mb-1.5">{f.label}</label>
                  <input
                    value={diplomaForm[f.key]}
                    onChange={(e) => setDiplomaForm((p) => ({ ...p, [f.key]: e.target.value }))}
                    required={f.required}
                    placeholder={f.ph}
                    className="w-full px-4 py-2.5 border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-primary-container/30 outline-none"
                  />
                </div>
              ))}

              {/* PDF upload */}
              <div className="pt-1">
                <div className="flex items-center gap-2 mb-3">
                  <div className="h-px flex-1 bg-slate-100" />
                  <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Document justificatif</span>
                  <div className="h-px flex-1 bg-slate-100" />
                </div>
                <UploadZone
                  accept=".pdf"
                  label="Diplôme PDF"
                  hint="Glissez votre fichier PDF ici · max 5 Mo"
                  value={diplomaForm.pdf_file}
                  onChange={(f) => setDiplomaForm((p) => ({ ...p, pdf_file: f }))}
                />
              </div>

              <div className="flex gap-3 pt-2">
                <button type="button" onClick={() => setShowDiplomaModal(false)} className="flex-1 py-2.5 border border-slate-200 rounded-xl text-sm font-semibold hover:bg-slate-50">Annuler</button>
                <button type="submit" className="flex-1 py-2.5 bg-primary-container text-white rounded-xl text-sm font-bold hover:opacity-90">Enregistrer</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ══ Certification modal ═══════════════════════════════════════════════ */}
      {showCertModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl max-w-md w-full shadow-2xl overflow-hidden max-h-[92vh] flex flex-col">
            <div className="px-6 py-5 border-b border-slate-100 flex items-center justify-between shrink-0">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-red-50 border border-red-100 flex items-center justify-center">
                  <span className="material-symbols-outlined text-red-400 text-lg" style={{ fontVariationSettings: "'FILL' 1" }}>verified_user</span>
                </div>
                <h2 className="font-display font-bold text-on-surface text-lg">Ajouter une certification</h2>
              </div>
              <button onClick={() => setShowCertModal(false)} className="p-1.5 hover:bg-slate-100 rounded-lg">
                <span className="material-symbols-outlined text-slate-400">close</span>
              </button>
            </div>

            <form onSubmit={handleAddCert} className="p-6 space-y-4 overflow-y-auto">
              {[
                { label: 'Nom de la certification *', key: 'name', ph: 'AWS Solutions Architect', required: true },
                { label: 'Organisme émetteur *', key: 'issuer', ph: 'Amazon, Google, Meta...', required: true },
                { label: 'Année', key: 'year', ph: '2023' },
              ].map((f) => (
                <div key={f.key}>
                  <label className="block text-sm font-semibold mb-1.5">{f.label}</label>
                  <input
                    value={certForm[f.key]}
                    onChange={(e) => setCertForm((p) => ({ ...p, [f.key]: e.target.value }))}
                    required={f.required}
                    placeholder={f.ph}
                    className="w-full px-4 py-2.5 border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-primary-container/30 outline-none"
                  />
                </div>
              ))}

              {/* PDF upload */}
              <div className="pt-1">
                <div className="flex items-center gap-2 mb-3">
                  <div className="h-px flex-1 bg-slate-100" />
                  <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Certificat PDF</span>
                  <div className="h-px flex-1 bg-slate-100" />
                </div>
                <UploadZone
                  accept=".pdf"
                  label="Certification PDF"
                  hint="Glissez votre fichier PDF ici · max 5 Mo"
                  value={certForm.pdf_file}
                  onChange={(f) => setCertForm((p) => ({ ...p, pdf_file: f }))}
                />
              </div>

              <div className="flex gap-3 pt-2">
                <button type="button" onClick={() => setShowCertModal(false)} className="flex-1 py-2.5 border border-slate-200 rounded-xl text-sm font-semibold hover:bg-slate-50">Annuler</button>
                <button type="submit" className="flex-1 py-2.5 bg-primary-container text-white rounded-xl text-sm font-bold hover:opacity-90">Enregistrer</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
