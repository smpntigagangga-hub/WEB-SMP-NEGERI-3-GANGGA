import React, { useState } from 'react';
import { Bold, Italic, List, Plus, Trash2 } from 'lucide-react';
import { compressImageFile } from '../../core/imageCompress';
import { usePortalStore } from '../../core/store';
import { ASSET_HERO_CAMPUS, ASSET_OLYMPIAD } from '../../core/seedData';
import type { NewsArticle } from '../../core/types';
import { slugify, splitTopLevelMenus } from '../../core/validators';

interface AdminCmsModulesProps {
  mode: 'halaman' | 'menu' | 'slider' | 'berita' | 'kategori_berita' | 'pengumuman' | 'agenda';
}

export const AdminCmsModules: React.FC<AdminCmsModulesProps> = ({ mode }) => {
  const { db, currentUser, updateDb, showToast } = usePortalStore();

  // Berita state
  const [newsTitle, setNewsTitle] = useState('');
  const [newsCatId, setNewsCatId] = useState<number>(db.newsCategories[0]?.id ?? 1);
  const [newsStatus, setNewsStatus] = useState<NewsArticle['status']>('Published');
  const [newsExcerpt, setNewsExcerpt] = useState('');
  const [newsContent, setNewsContent] = useState('');
  const [newsThumb, setNewsThumb] = useState(ASSET_OLYMPIAD);

  // Category state
  const [catName, setCatName] = useState('');

  // Announcement state
  const [annTitle, setAnnTitle] = useState('');
  const [annCat, setAnnCat] = useState('Akademik');
  const [annContent, setAnnContent] = useState('');

  // Agenda state
  const [agTitle, setAgTitle] = useState('');
  const [agType, setAgType] = useState<'Kegiatan Sekolah' | 'Kalender Pendidikan'>('Kegiatan Sekolah');
  const [agStart, setAgStart] = useState('2026-08-17');
  const [agLoc, setAgLoc] = useState('Kampus Sekolah');

  // Menu state
  const [menuLabel, setMenuLabel] = useState('');
  const [menuTarget, setMenuTarget] = useState('profil');
  const [menuParent, setMenuParent] = useState<string>('');

  // Page state
  const [pageTitle, setPageTitle] = useState('');
  const [pageContent, setPageContent] = useState('');

  // Slider state
  const [sliderTitle, setSliderTitle] = useState('');
  const [sliderSub, setSliderSub] = useState('');

  if (mode === 'berita') {
    const insertTag = (tag: string) => {
      if (tag === 'b') setNewsContent((c) => `${c}<strong>teks tebal</strong>`);
      if (tag === 'i') setNewsContent((c) => `${c}<em>teks miring</em>`);
      if (tag === 'ul') setNewsContent((c) => `${c}<ul><li>Poin pertama</li><li>Poin kedua</li></ul>`);
    };

    const handleCreateNews = (e: React.FormEvent) => {
      e.preventDefault();
      if (!newsTitle.trim() || !newsContent.trim()) return;
      const nextId = Math.max(0, ...db.news.map((n) => n.id)) + 1;
      const article: NewsArticle = {
        id: nextId,
        schoolId: db.school.id,
        categoryId: newsCatId,
        title: newsTitle.trim(),
        slug: slugify(newsTitle),
        excerpt: newsExcerpt.trim() || newsContent.replace(/<[^>]+>/g, '').slice(0, 140),
        content: newsContent.includes('<') ? newsContent : `<p>${newsContent}</p>`,
        thumbnailUrl: newsThumb,
        authorName: currentUser?.name ?? 'Editor Sekolah',
        status: newsStatus,
        publishedAt: new Date().toISOString().slice(0, 10),
        views: 1,
        seoTitle: newsTitle.trim(),
        seoDescription: newsExcerpt.trim() || newsTitle.trim(),
      };
      updateDb(
        (prev) => ({ ...prev, news: [article, ...prev.news] }),
        { action: 'TAMBAH', module: 'Berita', detail: `Menambahkan berita "${article.title}" (${article.status}).` },
      );
      setNewsTitle('');
      setNewsExcerpt('');
      setNewsContent('');
      showToast('success', 'Berita baru berhasil disimpan.');
    };

    return (
      <div className="space-y-6">
        <form onSubmit={handleCreateNews} className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
          <h2 className="text-base font-bold text-slate-900">Tulis Berita Baru (Rich Text & SEO)</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="md:col-span-2">
              <label htmlFor="news-title" className="block text-xs font-semibold text-slate-700 mb-1">
                Judul Berita *
              </label>
              <input
                id="news-title"
                type="text"
                required
                value={newsTitle}
                onChange={(e) => setNewsTitle(e.target.value)}
                placeholder="Judul berita sekolah..."
                className="w-full h-10 px-3 text-sm border border-slate-300 rounded-lg"
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label htmlFor="news-cat" className="block text-xs font-semibold text-slate-700 mb-1">
                  Kategori
                </label>
                <select
                  id="news-cat"
                  value={newsCatId}
                  onChange={(e) => setNewsCatId(Number(e.target.value))}
                  className="w-full h-10 px-2 text-sm border border-slate-300 rounded-lg"
                >
                  {db.newsCategories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="news-status" className="block text-xs font-semibold text-slate-700 mb-1">
                  Status
                </label>
                <select
                  id="news-status"
                  value={newsStatus}
                  onChange={(e) => setNewsStatus(e.target.value as NewsArticle['status'])}
                  className="w-full h-10 px-2 text-sm border border-slate-300 rounded-lg"
                >
                  <option value="Published">Published</option>
                  <option value="Draft">Draft</option>
                  <option value="Scheduled">Scheduled</option>
                </select>
              </div>
            </div>
          </div>

          <div>
            <label htmlFor="news-excerpt" className="block text-xs font-semibold text-slate-700 mb-1">
              Ringkasan & Meta Description SEO
            </label>
            <input
              id="news-excerpt"
              type="text"
              value={newsExcerpt}
              onChange={(e) => setNewsExcerpt(e.target.value)}
              placeholder="Ringkasan singkat 1–2 kalimat..."
              className="w-full h-10 px-3 text-sm border border-slate-300 rounded-lg"
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label htmlFor="news-body" className="text-xs font-semibold text-slate-700">
                Isi Berita (HTML / Rich Text) *
              </label>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => insertTag('b')}
                  className="px-2 py-1 border border-slate-200 rounded text-xs hover:bg-slate-100 cursor-pointer"
                  aria-label="Sisipkan teks tebal"
                >
                  <Bold className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => insertTag('i')}
                  className="px-2 py-1 border border-slate-200 rounded text-xs hover:bg-slate-100 cursor-pointer"
                  aria-label="Sisipkan teks miring"
                >
                  <Italic className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => insertTag('ul')}
                  className="px-2 py-1 border border-slate-200 rounded text-xs hover:bg-slate-100 cursor-pointer"
                  aria-label="Sisipkan daftar"
                >
                  <List className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
            <textarea
              id="news-body"
              rows={4}
              required
              value={newsContent}
              onChange={(e) => setNewsContent(e.target.value)}
              placeholder="Tulis isi artikel berita..."
              className="w-full p-3 text-sm border border-slate-300 rounded-lg"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <input
              type="file"
              accept="image/*"
              onChange={async (e) => {
                const f = e.target.files?.[0];
                if (!f) return;
                try {
                  const dataUrl = await compressImageFile(f, { maxDimension: 900, quality: 0.76 });
                  setNewsThumb(dataUrl);
                } catch (err) {
                  showToast('error', err instanceof Error ? err.message : 'Gagal memproses gambar.');
                }
              }}
              className="text-xs text-slate-600"
            />
            <button
              type="submit"
              className="h-10 px-5 rounded-lg text-sm font-semibold text-white inline-flex items-center gap-1.5 cursor-pointer"
              style={{ backgroundColor: 'var(--school-primary)' }}
            >
              <Plus className="w-4 h-4" />
              Simpan Berita
            </button>
          </div>
        </form>

        <div className="bg-white border border-slate-200 rounded-xl overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                <th className="py-3 px-4">Judul</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4">Tanggal</th>
                <th className="py-3 px-4 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {db.news.map((n) => (
                <tr key={n.id}>
                  <td className="py-3 px-4 font-semibold text-slate-900">{n.title}</td>
                  <td className="py-3 px-4 text-xs font-semibold text-blue-700">{n.status}</td>
                  <td className="py-3 px-4 text-xs font-mono-num text-slate-500">{n.publishedAt}</td>
                  <td className="py-3 px-4 text-right">
                    <button
                      type="button"
                      aria-label={`Hapus berita ${n.title}`}
                      onClick={() => {
                        updateDb(
                          (prev) => ({ ...prev, news: prev.news.filter((x) => x.id !== n.id) }),
                          { action: 'HAPUS', module: 'Berita', detail: `Menghapus berita "${n.title}".` },
                        );
                        showToast('info', 'Berita dihapus.');
                      }}
                      className="text-red-600 hover:text-red-800 p-1.5 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  if (mode === 'kategori_berita') {
    const addCat = (e: React.FormEvent) => {
      e.preventDefault();
      if (!catName.trim()) return;
      const nextId = Math.max(0, ...db.newsCategories.map((c) => c.id)) + 1;
      updateDb(
        (prev) => ({
          ...prev,
          newsCategories: [
            ...prev.newsCategories,
            { id: nextId, schoolId: prev.school.id, name: catName.trim(), slug: slugify(catName) },
          ],
        }),
        { action: 'TAMBAH', module: 'Kategori Berita', detail: `Menambahkan kategori "${catName}".` },
      );
      setCatName('');
      showToast('success', 'Kategori berita ditambahkan.');
    };

    return (
      <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
        <h2 className="text-base font-bold text-slate-900">Manajemen Kategori Berita</h2>
        <form onSubmit={addCat} className="flex gap-3">
          <input
            type="text"
            required
            value={catName}
            onChange={(e) => setCatName(e.target.value)}
            placeholder="Nama kategori baru..."
            className="flex-1 h-10 px-3 text-sm border border-slate-300 rounded-lg"
          />
          <button
            type="submit"
            className="h-10 px-4 rounded-lg text-sm font-semibold text-white cursor-pointer"
            style={{ backgroundColor: 'var(--school-primary)' }}
          >
            Tambah Kategori
          </button>
        </form>
        <div className="divide-y divide-slate-100 border border-slate-200 rounded-lg">
          {db.newsCategories.map((c) => (
            <div key={c.id} className="px-4 py-3 flex items-center justify-between text-sm">
              <div>
                <span className="font-semibold text-slate-900">{c.name}</span>{' '}
                <span className="text-xs font-mono-num text-slate-400">/{c.slug}</span>
              </div>
              <button
                type="button"
                aria-label={`Hapus kategori ${c.name}`}
                onClick={() =>
                  updateDb((prev) => ({
                    ...prev,
                    newsCategories: prev.newsCategories.filter((x) => x.id !== c.id),
                  }))
                }
                className="text-red-600 hover:text-red-800 cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (mode === 'menu') {
    const split = splitTopLevelMenus(db.menus, 8);
    const topMenus = db.menus.filter((m) => m.parentId === null);

    const addMenu = (e: React.FormEvent) => {
      e.preventDefault();
      if (!menuLabel.trim()) return;
      const nextId = Math.max(0, ...db.menus.map((m) => m.id)) + 1;
      updateDb(
        (prev) => ({
          ...prev,
          menus: [
            ...prev.menus,
            {
              id: nextId,
              schoolId: prev.school.id,
              parentId: menuParent ? Number(menuParent) : null,
              label: menuLabel.trim(),
              targetPage: menuTarget,
              sortOrder: prev.menus.length + 1,
              isActive: true,
            },
          ],
        }),
        { action: 'TAMBAH', module: 'Manajemen Menu', detail: `Menambahkan menu "${menuLabel}".` },
      );
      setMenuLabel('');
      showToast('success', 'Menu navigasi baru berhasil ditambahkan.');
    };

    return (
      <div className="space-y-6">
        <div className="bg-blue-50 border border-blue-200 rounded-xl p-4 text-xs text-blue-900">
          <strong>Aturan Otomatis Baris 2 Desktop:</strong> Saat ini terdapat{' '}
          <span className="font-mono-num font-bold">{split.primary.length + split.overflow.length}</span>{' '}
          menu tingkat atas aktif. 8 menu pertama tampil rata 1 baris, dan{' '}
          <span className="font-mono-num font-bold">{split.overflow.length}</span> menu selebihnya (
          {split.overflow.map((o) => o.label).join(', ') || 'tidak ada'}) otomatis masuk ke dropdown{' '}
          <strong>“Lainnya”</strong>.
        </div>

        <form onSubmit={addMenu} className="bg-white border border-slate-200 rounded-xl p-5 grid grid-cols-1 sm:grid-cols-4 gap-3">
          <input
            type="text"
            required
            value={menuLabel}
            onChange={(e) => setMenuLabel(e.target.value)}
            placeholder="Label menu baru..."
            className="h-10 px-3 text-sm border border-slate-300 rounded-lg"
          />
          <select
            value={menuTarget}
            onChange={(e) => setMenuTarget(e.target.value)}
            className="h-10 px-3 text-sm border border-slate-300 rounded-lg"
          >
            {[
              'beranda',
              'profil',
              'sejarah',
              'visi-misi',
              'akademik',
              'guru-tendik',
              'berita',
              'pengumuman',
              'agenda',
              'prestasi',
              'ekstrakurikuler',
              'sarpras',
              'galeri-foto',
              'galeri-video',
              'download',
              'ppdb',
              'kontak',
            ].map((t) => (
              <option key={t} value={t}>
                Halaman: {t}
              </option>
            ))}
          </select>
          <select
            value={menuParent}
            onChange={(e) => setMenuParent(e.target.value)}
            className="h-10 px-3 text-sm border border-slate-300 rounded-lg"
          >
            <option value="">Tingkat Atas (Parent)</option>
            {topMenus.map((m) => (
              <option key={m.id} value={m.id}>
                Submenu dari: {m.label}
              </option>
            ))}
          </select>
          <button
            type="submit"
            className="h-10 px-4 rounded-lg text-sm font-semibold text-white cursor-pointer"
            style={{ backgroundColor: 'var(--school-primary)' }}
          >
            Tambah Menu
          </button>
        </form>

        <div className="bg-white border border-slate-200 rounded-xl overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                <th className="py-3 px-4">Label Menu</th>
                <th className="py-3 px-4">Tingkat</th>
                <th className="py-3 px-4">Target Halaman</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {db.menus.map((m) => (
                <tr key={m.id}>
                  <td className="py-2.5 px-4 font-semibold text-slate-900">
                    {m.parentId ? `↳ ${m.label}` : m.label}
                  </td>
                  <td className="py-2.5 px-4 text-xs text-slate-500">
                    {m.parentId ? 'Submenu' : 'Utama'}
                  </td>
                  <td className="py-2.5 px-4 font-mono-num text-xs text-slate-600">/{m.targetPage}</td>
                  <td className="py-2.5 px-4">
                    <button
                      type="button"
                      onClick={() =>
                        updateDb((prev) => ({
                          ...prev,
                          menus: prev.menus.map((x) =>
                            x.id === m.id ? { ...x, isActive: !x.isActive } : x,
                          ),
                        }))
                      }
                      className={`text-xs font-semibold cursor-pointer ${
                        m.isActive ? 'text-emerald-700' : 'text-slate-400'
                      }`}
                    >
                      {m.isActive ? 'Aktif' : 'Nonaktif'}
                    </button>
                  </td>
                  <td className="py-2.5 px-4 text-right">
                    <button
                      type="button"
                      aria-label={`Hapus menu ${m.label}`}
                      onClick={() =>
                        updateDb((prev) => ({
                          ...prev,
                          menus: prev.menus.filter((x) => x.id !== m.id && x.parentId !== m.id),
                        }))
                      }
                      className="text-red-600 hover:text-red-800 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  if (mode === 'halaman') {
    const addPage = (e: React.FormEvent) => {
      e.preventDefault();
      if (!pageTitle.trim()) return;
      const nextId = Math.max(0, ...db.pages.map((p) => p.id)) + 1;
      updateDb(
        (prev) => ({
          ...prev,
          pages: [
            ...prev.pages,
            {
              id: nextId,
              schoolId: prev.school.id,
              slug: slugify(pageTitle),
              title: pageTitle.trim(),
              content: `<p>${pageContent.trim() || 'Konten halaman dinamis sekolah.'}</p>`,
              seoDescription: pageTitle.trim(),
              status: 'Published',
              updatedAt: new Date().toISOString().slice(0, 10),
            },
          ],
        }),
        { action: 'TAMBAH', module: 'Manajemen Halaman', detail: `Membuat halaman "${pageTitle}".` },
      );
      setPageTitle('');
      setPageContent('');
      showToast('success', 'Halaman dinamis baru ditambahkan.');
    };

    return (
      <div className="space-y-6">
        <form onSubmit={addPage} className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
          <h2 className="text-base font-bold text-slate-900">Buat Halaman CMS Baru</h2>
          <input
            type="text"
            required
            value={pageTitle}
            onChange={(e) => setPageTitle(e.target.value)}
            placeholder="Judul halaman..."
            className="w-full h-10 px-3 text-sm border border-slate-300 rounded-lg"
          />
          <textarea
            rows={3}
            value={pageContent}
            onChange={(e) => setPageContent(e.target.value)}
            placeholder="Isi halaman..."
            className="w-full p-3 text-sm border border-slate-300 rounded-lg"
          />
          <button
            type="submit"
            className="h-10 px-4 rounded-lg text-sm font-semibold text-white cursor-pointer"
            style={{ backgroundColor: 'var(--school-primary)' }}
          >
            Simpan Halaman
          </button>
        </form>
        <div className="bg-white border border-slate-200 rounded-xl divide-y divide-slate-100">
          {db.pages.map((p) => (
            <div key={p.id} className="p-4 flex items-center justify-between gap-4">
              <div>
                <div className="text-sm font-bold text-slate-900">{p.title}</div>
                <div className="text-xs font-mono-num text-slate-500">/{p.slug} · {p.status}</div>
              </div>
              <button
                type="button"
                aria-label={`Hapus halaman ${p.title}`}
                onClick={() =>
                  updateDb((prev) => ({ ...prev, pages: prev.pages.filter((x) => x.id !== p.id) }))
                }
                className="text-red-600 cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (mode === 'slider') {
    const addSlider = (e: React.FormEvent) => {
      e.preventDefault();
      if (!sliderTitle.trim()) return;
      const nextId = Math.max(0, ...db.sliders.map((s) => s.id)) + 1;
      updateDb(
        (prev) => ({
          ...prev,
          sliders: [
            ...prev.sliders,
            {
              id: nextId,
              schoolId: prev.school.id,
              title: sliderTitle.trim(),
              subtitle: sliderSub.trim() || prev.school.tagline,
              imageUrl: ASSET_HERO_CAMPUS,
              ctaLabel: 'Selengkapnya',
              ctaTarget: 'profil',
              sortOrder: prev.sliders.length + 1,
              isActive: true,
            },
          ],
        }),
        { action: 'TAMBAH', module: 'Slider / Banner', detail: `Menambahkan slide "${sliderTitle}".` },
      );
      setSliderTitle('');
      setSliderSub('');
      showToast('success', 'Slide banner beranda ditambahkan.');
    };

    return (
      <div className="space-y-6">
        <form onSubmit={addSlider} className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
          <h2 className="text-base font-bold text-slate-900">Tambah Slide Hero Banner</h2>
          <input
            type="text"
            required
            value={sliderTitle}
            onChange={(e) => setSliderTitle(e.target.value)}
            placeholder="Judul utama banner..."
            className="w-full h-10 px-3 text-sm border border-slate-300 rounded-lg"
          />
          <input
            type="text"
            value={sliderSub}
            onChange={(e) => setSliderSub(e.target.value)}
            placeholder="Subjudul singkat..."
            className="w-full h-10 px-3 text-sm border border-slate-300 rounded-lg"
          />
          <button
            type="submit"
            className="h-10 px-4 rounded-lg text-sm font-semibold text-white cursor-pointer"
            style={{ backgroundColor: 'var(--school-primary)' }}
          >
            Tambah Slide
          </button>
        </form>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {db.sliders.map((s) => (
            <div key={s.id} className="bg-white border border-slate-200 rounded-xl p-4 flex items-start justify-between gap-4">
              <div>
                <div className="text-sm font-bold text-slate-900">{s.title}</div>
                <div className="text-xs text-slate-500 mt-1">{s.subtitle}</div>
              </div>
              <button
                type="button"
                aria-label={`Hapus slider ${s.title}`}
                onClick={() =>
                  updateDb((prev) => ({
                    ...prev,
                    sliders: prev.sliders.filter((x) => x.id !== s.id),
                  }))
                }
                className="text-red-600 cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (mode === 'pengumuman') {
    const addAnn = (e: React.FormEvent) => {
      e.preventDefault();
      if (!annTitle.trim()) return;
      const nextId = Math.max(0, ...db.announcements.map((a) => a.id)) + 1;
      updateDb(
        (prev) => ({
          ...prev,
          announcements: [
            {
              id: nextId,
              schoolId: prev.school.id,
              title: annTitle.trim(),
              category: annCat,
              content: annContent.trim() || annTitle.trim(),
              publishedAt: new Date().toISOString().slice(0, 10),
              expiresAt: '2026-12-31',
              isPinned: true,
            },
            ...prev.announcements,
          ],
        }),
        { action: 'TAMBAH', module: 'Pengumuman', detail: `Menerbitkan pengumuman "${annTitle}".` },
      );
      setAnnTitle('');
      setAnnContent('');
      showToast('success', 'Pengumuman baru diterbitkan.');
    };

    return (
      <div className="space-y-6">
        <form onSubmit={addAnn} className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
          <h2 className="text-base font-bold text-slate-900">Terbitkan Pengumuman Resmi</h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <input
              type="text"
              required
              value={annTitle}
              onChange={(e) => setAnnTitle(e.target.value)}
              placeholder="Judul pengumuman..."
              className="sm:col-span-2 h-10 px-3 text-sm border border-slate-300 rounded-lg"
            />
            <select
              value={annCat}
              onChange={(e) => setAnnCat(e.target.value)}
              className="h-10 px-3 text-sm border border-slate-300 rounded-lg"
            >
              <option value="Akademik">Akademik</option>
              <option value="PPDB">PPDB</option>
              <option value="Kesiswaan">Kesiswaan</option>
            </select>
          </div>
          <textarea
            rows={3}
            value={annContent}
            onChange={(e) => setAnnContent(e.target.value)}
            placeholder="Isi pengumuman..."
            className="w-full p-3 text-sm border border-slate-300 rounded-lg"
          />
          <button
            type="submit"
            className="h-10 px-4 rounded-lg text-sm font-semibold text-white cursor-pointer"
            style={{ backgroundColor: 'var(--school-primary)' }}
          >
            Terbitkan Pengumuman
          </button>
        </form>
        <div className="bg-white border border-slate-200 rounded-xl divide-y divide-slate-100">
          {db.announcements.map((a) => (
            <div key={a.id} className="p-4 flex items-center justify-between gap-4">
              <div>
                <div className="text-xs text-blue-700 font-semibold">{a.category}</div>
                <div className="text-sm font-bold text-slate-900">{a.title}</div>
              </div>
              <button
                type="button"
                aria-label={`Hapus pengumuman ${a.title}`}
                onClick={() =>
                  updateDb((prev) => ({
                    ...prev,
                    announcements: prev.announcements.filter((x) => x.id !== a.id),
                  }))
                }
                className="text-red-600 cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>
      </div>
    );
  }

  // Agenda & Kalender
  const addAgenda = (e: React.FormEvent) => {
    e.preventDefault();
    if (!agTitle.trim()) return;
    const nextId = Math.max(0, ...db.agendas.map((a) => a.id)) + 1;
    updateDb(
      (prev) => ({
        ...prev,
        agendas: [
          {
            id: nextId,
            schoolId: prev.school.id,
            title: agTitle.trim(),
            type: agType,
            startDate: agStart,
            endDate: agStart,
            location: agLoc,
            description: agTitle.trim(),
          },
          ...prev.agendas,
        ],
      }),
      { action: 'TAMBAH', module: 'Agenda', detail: `Menambahkan agenda "${agTitle}".` },
    );
    setAgTitle('');
    showToast('success', 'Agenda / Kalender Pendidikan ditambahkan.');
  };

  return (
    <div className="space-y-6">
      <form onSubmit={addAgenda} className="bg-white border border-slate-200 rounded-xl p-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
        <input
          type="text"
          required
          value={agTitle}
          onChange={(e) => setAgTitle(e.target.value)}
          placeholder="Nama kegiatan..."
          className="lg:col-span-2 h-10 px-3 text-sm border border-slate-300 rounded-lg"
        />
        <select
          value={agType}
          onChange={(e) => setAgType(e.target.value as typeof agType)}
          className="h-10 px-3 text-sm border border-slate-300 rounded-lg"
        >
          <option value="Kegiatan Sekolah">Kegiatan Sekolah</option>
          <option value="Kalender Pendidikan">Kalender Pendidikan</option>
        </select>
        <input
          type="date"
          value={agStart}
          onChange={(e) => setAgStart(e.target.value)}
          className="h-10 px-3 text-sm border border-slate-300 rounded-lg"
        />
        <button
          type="submit"
          className="h-10 px-4 rounded-lg text-sm font-semibold text-white cursor-pointer"
          style={{ backgroundColor: 'var(--school-primary)' }}
        >
          Tambah Agenda
        </button>
      </form>
      <div className="bg-white border border-slate-200 rounded-xl divide-y divide-slate-100">
        {db.agendas.map((a) => (
          <div key={a.id} className="p-4 flex items-center justify-between gap-4">
            <div>
              <div className="text-xs text-slate-500">
                {a.type} · {a.startDate} · {a.location}
              </div>
              <div className="text-sm font-bold text-slate-900">{a.title}</div>
            </div>
            <button
              type="button"
              aria-label={`Hapus agenda ${a.title}`}
              onClick={() =>
                updateDb((prev) => ({ ...prev, agendas: prev.agendas.filter((x) => x.id !== a.id) }))
              }
              className="text-red-600 cursor-pointer"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
};
