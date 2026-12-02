import type { Messages } from './types';

/** id — Bahasa Indonesia; черновой перевод до вычитки носителем (см. docs/ui/PLATFORM-UI-REDESIGN-DECISIONS.md, п. 26). */
export const id: Messages = {
  monitoring: {
    title: 'Pemantauan', hint: 'Tanda terima insiden tersimpan untuk server terkelola, bukan umpan peringatan langsung.',
    coverageUnknown: 'Cakupan pemantauan saat ini belum diketahui.',
    loading: 'Memuat tanda terima insiden…', unavailable: 'Tanda terima insiden tersimpan tidak tersedia.',
    empty: 'Tidak ada tanda terima insiden di halaman ini. Ini tidak membuktikan sistem sehat.',
    pages: 'Halaman insiden', table: 'Tanda terima insiden tersimpan',
    columns: { binding: 'Organisasi / Server', state: 'Status tersimpan', severity: 'Keparahan', opened: 'Waktu dibuka', resolved: 'Waktu diselesaikan', recorded: 'Dicatat oleh CP', updated: 'Pembaruan terakhir yang tersimpan' },
    states: { open: 'Dicatat sebagai terbuka', resolved: 'Dicatat sebagai selesai' },
    severity: { info: 'Informasi', warning: 'Peringatan', critical: 'Kritis' },
  },
  operationsFeed: {
    snapshot: 'Halaman {page} · Dibaca {time}',
  },
  platformOverview: {
    title: 'Ringkasan platform', lead: 'Inventaris pelanggan dan infrastruktur. Ketersediaan memerlukan bukti terpisah.',
    refresh: 'Muat ulang', loading: 'Memuat inventaris platform…', unavailable: 'Inventaris platform tidak tersedia. Kesehatan sistem belum dikonfirmasi.',
    observedAt: 'Diamati {time}', stale: 'Snapshot sudah kedaluwarsa. Muat ulang sebelum mengambil keputusan.', inventoryOnly: 'Snapshot inventaris, bukan pemeriksaan kesehatan',
    organizations: 'Organisasi aktif', organizationStates: 'Ditangguhkan: {suspended} · Diarsipkan: {archived}', openClients: 'Buka pelanggan',
    hosts: 'Host dalam layanan', freshAgents: 'Laporan agen terbaru: {count} · Dipensiunkan: {retired}', openHosts: 'Buka infrastruktur',
    clouds: 'Deployment Cloud aktif', cloudStates: 'Pemeliharaan: {maintenance} · Observasi generasi saat ini yang terbaru: {fresh}',
    coverageTitle: 'Cakupan bukti', coverageHint: 'Sumber ini belum terhubung ke ringkasan. Data yang tidak ada bukan berarti sehat atau tanpa masalah.',
    unknown: 'Tidak diketahui', operationCounts: 'Operasi: antre {queued}, berjalan {running}, diblokir {blocked}. Riwayat kegagalan tersimpan: {failed}.',
    coverage: { runtime_health: 'Ketersediaan Cloud dan host', backups: 'Cadangan terverifikasi dan pemulihan', releases: 'Product / Platform Stable dan build', test_environments: 'Lingkungan pengujian internal', monitoring: 'Insiden infrastruktur' },
  },
  platformRegistry: {
    lead: 'Organisasi pelanggan dan akses ke server mereka.', filters: 'Status organisasi', empty: 'Tidak ada organisasi yang cocok dengan filter ini.', back: 'Semua organisasi',
    controls: 'Filter organisasi', search: 'Nama atau kode organisasi', find: 'Cari', sort: 'Urutkan berdasarkan', created: 'Tanggal pembuatan', order: 'Urutan', ascending: 'Menaik', descending: 'Menurun',
    pageSummary: 'Halaman {page} · Menampilkan {count} dari {total} organisasi yang cocok', pages: 'Halaman organisasi', previous: 'Sebelumnya', next: 'Berikutnya',
    readError: 'Halaman tidak tersedia atau kursor telah kedaluwarsa. Muat ulang untuk kembali ke halaman pertama.',
  },
  app: {
    productName: 'Plice',
  },
  nav: {
    mobileLabel: 'Navigasi seluler',
    skipContent: 'Lewati ke konten',
    organizations: 'Organisasi',
    managementGroup: 'Alat platform',
    platformGroup: 'Platform',
    landmarkLabel: 'Navigasi utama',
    openMenu: 'Buka menu',
    closeMenu: 'Tutup menu',
  },
  shell: {
    language: 'Bahasa antarmuka',
    languages: { ru: 'Русский', en: 'English', id: 'Bahasa Indonesia' },
    profile: 'Profil',
    modeTitle: 'Mode platform',
    modeText: 'Anda bertindak atas nama platform. Data semua organisasi terlihat; tindakan dicatat dalam log audit.',
  },
  session: {
    loading: 'Memeriksa sesi Anda…',
    unavailable: 'Layanan sesi tidak tersedia. Coba lagi nanti.',
    verified: 'Email terverifikasi',
    notVerified: 'Email belum terverifikasi',
  },
  organizations: {
    registry: 'Organisasi',
    loading: 'Memuat organisasi…',
    name: 'Nama organisasi',
  },
  organizationStatuses: { active: 'Aktif', suspended: 'Ditangguhkan', archived: 'Diarsipkan' },
  servers: {
    filterAll: 'Semua',
  },
  implementation: {
    reload: 'Muat ulang',
  },
};
