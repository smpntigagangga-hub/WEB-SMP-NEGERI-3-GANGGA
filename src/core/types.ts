export type SchoolLevel = 'SD' | 'SMP' | 'SMA' | 'SMK' | 'MTs' | 'MA';

export type RoleCode =
  | 'super_admin'
  | 'admin_sekolah'
  | 'editor'
  | 'operator'
  | 'panitia_ppdb';

export type PpdbStatus =
  | 'Menunggu verifikasi'
  | 'Perlu perbaikan dokumen'
  | 'Terverifikasi'
  | 'Lulus seleksi'
  | 'Tidak lulus'
  | 'Daftar ulang';

export interface SchoolIdentity {
  id: number;
  name: string;
  level: SchoolLevel;
  npsn: string;
  accreditation: string;
  tagline: string;
  logoUrl: string;
  faviconUrl: string;
  primaryColor: string;
  accentColor: string;
  darkColor: string;
  address: string;
  phone: string;
  email: string;
  website: string;
  mapEmbedUrl: string;
  principalName: string;
  principalNip: string;
  principalPhotoUrl: string;
  principalGreeting: string;
  facebookUrl: string;
  instagramUrl: string;
  youtubeUrl: string;
  tiktokUrl: string;
  updatedAt: string;
}

export interface WebsiteSettings {
  schoolId: number;
  seoTitle: string;
  seoDescription: string;
  seoKeywords: string;
  ogImageUrl: string;
  maintenanceMode: boolean;
  footerCopyright: string;
  academicYear: string;
  googleAnalyticsId: string;
}

export interface SchoolProfileContent {
  schoolId: number;
  overview: string;
  history: string;
  vision: string;
  mission: string[];
  organizationStructure: {
    position: string;
    name: string;
    department: string;
  }[];
  principalProfile: {
    education: string;
    careerSummary: string;
    motto: string;
  };
  academicProgram: string;
  curriculumSummary: string;
}

export interface RoleDefinition {
  id: number;
  code: RoleCode;
  name: string;
  description: string;
}

export interface UserAccount {
  id: number;
  schoolId: number;
  name: string;
  email: string;
  passwordHash: string;
  roleCode: RoleCode;
  status: 'Aktif' | 'Nonaktif';
  lastLoginAt: string;
}

export interface LoginAttempt {
  email: string;
  attemptedAt: number;
  success: boolean;
}

export interface MenuItem {
  id: number;
  schoolId: number;
  parentId: number | null;
  label: string;
  targetPage: string;
  sortOrder: number;
  isActive: boolean;
}

export interface CmsPage {
  id: number;
  schoolId: number;
  slug: string;
  title: string;
  content: string;
  seoDescription: string;
  status: 'Published' | 'Draft';
  updatedAt: string;
}

export interface SliderItem {
  id: number;
  schoolId: number;
  title: string;
  subtitle: string;
  imageUrl: string;
  ctaLabel: string;
  ctaTarget: string;
  sortOrder: number;
  isActive: boolean;
}

export interface NewsCategory {
  id: number;
  schoolId: number;
  name: string;
  slug: string;
}

export interface NewsArticle {
  id: number;
  schoolId: number;
  categoryId: number;
  title: string;
  slug: string;
  excerpt: string;
  content: string;
  thumbnailUrl: string;
  authorName: string;
  status: 'Published' | 'Draft' | 'Scheduled';
  publishedAt: string;
  views: number;
  seoTitle: string;
  seoDescription: string;
}

export interface AnnouncementItem {
  id: number;
  schoolId: number;
  title: string;
  category: string;
  content: string;
  publishedAt: string;
  expiresAt: string;
  isPinned: boolean;
}

export interface AgendaItem {
  id: number;
  schoolId: number;
  title: string;
  type: 'Kegiatan Sekolah' | 'Kalender Pendidikan';
  startDate: string;
  endDate: string;
  location: string;
  description: string;
}

export interface TeacherItem {
  id: number;
  schoolId: number;
  nip: string;
  nuptk: string;
  name: string;
  gender: 'L' | 'P';
  subject: string;
  education: string;
  employmentStatus: 'PNS' | 'PPPK' | 'GTY' | 'Honorer';
  email: string;
  phone: string;
}

export interface StaffItem {
  id: number;
  schoolId: number;
  nip: string;
  nuptk: string;
  name: string;
  gender: 'L' | 'P';
  position: string;
  unit: string;
  employmentStatus: 'PNS' | 'PPPK' | 'PTT';
  phone: string;
}

export interface ClassRoomItem {
  id: number;
  schoolId: number;
  code: string;
  name: string;
  gradeLevel: string;
  major: string;
  homeroomTeacher: string;
  capacity: number;
  studentCount: number;
  academicYear: string;
}

export interface StudentItem {
  id: number;
  schoolId: number;
  nisn: string;
  nis: string;
  name: string;
  gender: 'L' | 'P';
  className: string;
  gradeLevel: string;
  major: string;
  status: 'Aktif' | 'Lulus' | 'Mutasi';
  parentPhone: string;
}

export interface AchievementItem {
  id: number;
  schoolId: number;
  title: string;
  studentOrTeam: string;
  category: 'Akademik' | 'Non-Akademik' | 'Olahraga' | 'Seni' | 'Riset & Teknologi';
  level: 'Kabupaten/Kota' | 'Provinsi' | 'Nasional' | 'Internasional';
  rank: string;
  year: number;
  organizer: string;
  photoUrl: string;
}

export interface ExtracurricularItem {
  id: number;
  schoolId: number;
  name: string;
  coach: string;
  schedule: string;
  location: string;
  memberCount: number;
  description: string;
}

export interface FacilityItem {
  id: number;
  schoolId: number;
  code: string;
  name: string;
  category: 'Ruang Belajar' | 'Laboratorium' | 'Perpustakaan' | 'Olahraga' | 'Penunjang';
  quantity: number;
  condition: 'Baik' | 'Rusak Ringan' | 'Perlu Perbaikan';
  capacity: number;
  notes: string;
}

export interface GalleryPhoto {
  id: number;
  albumId: number;
  title: string;
  imageUrl: string;
  thumbnailUrl: string;
  caption: string;
  uploadedAt: string;
}

export interface GalleryAlbum {
  id: number;
  schoolId: number;
  title: string;
  description: string;
  coverUrl: string;
  eventDate: string;
  photos: GalleryPhoto[];
}

export interface VideoItem {
  id: number;
  schoolId: number;
  title: string;
  youtubeUrl: string;
  youtubeId: string;
  category: string;
  publishedAt: string;
  description: string;
}

export interface DocumentItem {
  id: number;
  schoolId: number;
  title: string;
  category: 'Kurikulum' | 'PPDB' | 'Tata Tertib' | 'Surat Edaran' | 'Formulir';
  fileName: string;
  fileSize: string;
  downloads: number;
  uploadedAt: string;
  description: string;
}

export interface PpdbPeriod {
  id: number;
  schoolId: number;
  academicYear: string;
  title: string;
  isOpen: boolean;
  startDate: string;
  endDate: string;
  announcementDate: string;
  reregistrationDate: string;
  totalQuota: number;
  tracks: {
    name: string;
    quota: number;
    description: string;
  }[];
  requirements: string[];
  scheduleSteps: {
    phase: string;
    dateRange: string;
    detail: string;
  }[];
}

export interface PpdbDocument {
  id: number;
  applicantId: number;
  docType: 'Kartu Keluarga' | 'Akta Kelahiran' | 'Rapor / SKL' | 'Pas Foto' | 'Piagam Prestasi';
  fileName: string;
  uploadedAt: string;
  verified: boolean;
}

export interface PpdbApplicant {
  id: number;
  schoolId: number;
  periodId: number;
  registrationNumber: string;
  pin: string;
  fullName: string;
  nisn: string;
  gender: 'L' | 'P';
  birthPlace: string;
  birthDate: string;
  originSchool: string;
  track: string;
  averageScore: number;
  parentName: string;
  phone: string;
  address: string;
  status: PpdbStatus;
  verificationNotes: string;
  reregisteredAt: string | null;
  createdAt: string;
  documents: PpdbDocument[];
}

export interface VisitorLog {
  date: string;
  pageViews: number;
  uniqueVisitors: number;
  mobilePercent: number;
  topPage: string;
}

export interface ActivityLog {
  id: number;
  schoolId: number;
  userName: string;
  roleCode: RoleCode;
  action: string;
  module: string;
  detail: string;
  createdAt: string;
}

export interface PortalDatabase {
  schemaVersion: string;
  school: SchoolIdentity;
  settings: WebsiteSettings;
  profile: SchoolProfileContent;
  roles: RoleDefinition[];
  users: UserAccount[];
  loginAttempts: LoginAttempt[];
  menus: MenuItem[];
  pages: CmsPage[];
  sliders: SliderItem[];
  newsCategories: NewsCategory[];
  news: NewsArticle[];
  announcements: AnnouncementItem[];
  agendas: AgendaItem[];
  teachers: TeacherItem[];
  staff: StaffItem[];
  classes: ClassRoomItem[];
  students: StudentItem[];
  achievements: AchievementItem[];
  extracurriculars: ExtracurricularItem[];
  facilities: FacilityItem[];
  galleries: GalleryAlbum[];
  videos: VideoItem[];
  documents: DocumentItem[];
  ppdbPeriod: PpdbPeriod;
  ppdbApplicants: PpdbApplicant[];
  visitorLogs: VisitorLog[];
  activityLogs: ActivityLog[];
}

export type AdminMenuId =
  | 'dashboard'
  | 'identitas'
  | 'profil'
  | 'halaman'
  | 'menu'
  | 'slider'
  | 'berita'
  | 'kategori_berita'
  | 'pengumuman'
  | 'agenda'
  | 'guru'
  | 'tendik'
  | 'siswa'
  | 'kelas'
  | 'prestasi'
  | 'ekskul'
  | 'sarpras'
  | 'galeri_foto'
  | 'galeri_video'
  | 'dokumen'
  | 'ppdb'
  | 'pengguna'
  | 'statistik'
  | 'pengaturan'
  | 'backup'
  | 'audit_log';
