import { analyticsWorkspaceId } from './analyticsWorkspace.id';
export const id = {
  analyticsWorkspace: analyticsWorkspaceId,
  finance: {
    allEntities: 'Semua badan hukum',
    selectCurrency: 'Pilih mata uang',
    currencyChanged: 'Mata uang berubah. Masukkan kembali jumlahnya.',
    createRequirements: 'Untuk membuat biaya, pilih badan hukum dan mata uang yang aktif.',
    linkInactive: "Tautan tidak aktif",
    unlinked: "Tautan dilepas",
    entityBindingRequired: "Untuk membuat biaya, pilih badan hukum ini pada restoran dengan profil mata uang yang valid.",
    delete: "Hapus draf",
    deleteBody: "Draf akan dibatalkan. Riwayat disimpan dan tidak ada jurnal keuangan yang dibuat.",
    canceled: "Dibatalkan",
    computedAt: "Cuplikan dihitung",
    lastReceivedAt: "Data terakhir diterima",
    uncategorized: "Tanpa kategori",

    errors: {"catalogTooLarge": "Daftar badan hukum terlalu besar untuk dimuat seluruhnya. Hubungi administrator.", "stateConflict": "Status dokumen berubah. Muat ulang sebelum melanjutkan.", "paymentsActive": "Balikkan pembayaran aktif beban ini terlebih dahulu.", "periodClosed": "Periode keuangan ditutup. Pilih tanggal pembukuan yang diizinkan."},
  "title": "Biaya",
  "legalEntities": "Badan hukum",
  "expenses": "Beban",
  "categories": "Kategori beban",
  "accounts": "Akun kas/bank",
  "report": "Laporan beban",
  "create": "Buat",
  "save": "Simpan",
  "edit": "Ubah",
  "archive": "Arsipkan",
  "archiveBody": "Pengarsipan menyimpan dokumen dan riwayat.",
  "active": "Aktif",
  "archived": "Diarsipkan",
  "empty": "Tidak ada catatan",
  "selectEntity": "Pilih badan hukum",
  "entity": "Badan hukum",
  "name": "Nama",
  "legalName": "Nama resmi",
  "country": "Negara (ISO)",
  "email": "Email",
  "address": "Alamat",
  "phone": "Telepon",
  "taxKind": "Jenis nomor pajak",
  "taxValue": "NPWP / nomor pajak",
  "restaurants": "Restoran terhubung",
  "restaurant": "Restoran",
  "linkFrom": "Berlaku sejak",
  "linkTo": "Berlaku hingga (eksklusif)",
  "linkAdd": "Hubungkan restoran",
  "linkClose": "Lepaskan",
  "code": "Kode",
  "group": "Kelompok laba rugi",
  "kind": "Jenis akun",
  "currency": "Mata uang",
  "description": "Deskripsi",
  "reference": "Referensi / nomor dokumen eksternal",
  "externalReference": "Referensi eksternal",
  "bank": "Rekening bank",
  "safe": "Brankas",
  "amount": "Jumlah",
  "recognitionDate": "Tanggal pengakuan",
  "serviceFrom": "Periode layanan dari",
  "serviceTo": "Periode layanan sampai",
  "optionalRestaurant": "Restoran · label opsional",
  "general": "Beban umum badan hukum",
  "contextRequired": "Pilih restoran yang dapat diakses untuk mengelola biaya.",
  "approve": "Setujui",
  "post": "Bukukan",
  "reverse": "Balikkan",
  "pay": "Catat pembayaran",
  "payments": "Pembayaran",
  "paymentDate": "Tanggal pembayaran",
  "accountingDate": "Tanggal pembukuan",
  "reason": "Alasan",
  "reversePayment": "Balikkan pembayaran",
  "paymentNote": "Pencatatan pembayaran mengurangi utang tanpa membuat beban baru.",
  "accrued": "Diakui",
  "paid": "Dibayar",
  "outstanding": "Terutang",
  "reversed": "Dibalik",
  "draft": "Draf",
  "approved": "Disetujui",
  "posted": "Dibukukan",
  "status": "Status",
  "back": "Kembali ke beban",
  "details": "Dokumen beban",
  "manualOnly": "Hanya beban manual tercatat yang disertakan. Ini bukan laba lengkap organisasi.",
  "asOf": "Pembayaran per",
  "dateFrom": "Tanggal usaha dari",
  "dateTo": "Tanggal usaha sampai",
  "dateRangeInvalid": "Periksa rentang tanggal usaha.",
  "invalidAmount": "Masukkan jumlah positif sesuai presisi mata uang.",
  "all": "Semua",
  "next": "Berikutnya",
  "previous": "Sebelumnya",
  "refresh": "Muat ulang",
  "sales": "Penjualan",
  "checks": "Nota",
  "average": "Rata-rata nota",
  "grossSales": "Penjualan bruto",
  "trend": "Tren penjualan",
  "salesMix": "Komposisi penjualan",
  "openReport": "Laporan rinci",
  "sourceCoverage": "Cuplikan peristiwa diterima Cloud. Kelengkapan semua sumber Edge belum dikonfirmasi.",
  "profileIncomplete": "Sebagian data memakai profil mata uang saat ini atau informasi sumber tidak lengkap.",
  "categoryCurrent": "Klasifikasi memakai direktori kategori saat ini.",
  "noProfit": "Laba terkonfirmasi memerlukan HPP dan kelengkapan beban terverifikasi.",
  "correction": "Dokumen koreksi",
  "unknown": "Tidak tersedia",
  "permissions": {
    "delete": "Hapus draf pengeluaran",
    "entitiesView": "Lihat badan hukum",
    "entitiesManage": "Kelola badan hukum",
    "view": "Lihat biaya",
    "manage": "Kelola kategori biaya",
    "capture": "Catat beban",
    "approve": "Setujui beban",
    "post": "Bukukan beban",
    "pay": "Catat pembayaran",
    "reverse": "Balikkan dokumen keuangan"
  },
  "groups": {
    "operating": "Beban operasional",
    "depreciation": "Penyusutan",
    "interest": "Bunga",
    "income_tax": "Pajak penghasilan",
    "other": "Lainnya"
  }
},
  platformAccess: {
  "title": "Akses dari platform",
  "claim": {
    "title": "Hubungkan akun platform",
    "description": "Konfirmasikan bahwa akun platform milik karyawan yang masuk di bawah. Login berikutnya dari platform memakai izin Cloud karyawan ini.",
    "loginDescription": "Masuk dengan kredensial Cloud pribadi karyawan untuk menghubungkan akun platform, atau minta administrator Cloud menyetujui akses.",
    "employee": "Karyawan yang masuk",
    "invalid": "Permintaan tidak ada atau tidak valid. Buka Cloud lagi dari platform.",
    "submit": "Hubungkan ke karyawan ini",
    "submitting": "Menghubungkan…",
    "cancel": "Lanjut tanpa menghubungkan",
    "retryHint": "Hasil harus diperiksa oleh Cloud. Buka Cloud lagi dari platform sebelum mencoba kembali."
  },
  "admin": {
    "description": "Akun platform mendapat akses melalui hubungan eksplisit ke karyawan Cloud yang sudah ada.",
    "reload": "Segarkan akses",
    "pendingTitle": "Permintaan akses tertunda",
    "pendingDescription": "Pilih karyawan secara eksplisit. Alamat email yang sama tidak memberikan akses.",
    "pendingEmpty": "Tidak ada permintaan tertunda",
    "pendingEmptyDescription": "Akun baru muncul setelah membuka Cloud dari platform.",
    "principalUnnamed": "Akun platform tanpa nama",
    "emailUnavailable": "Email tidak tersedia",
    "expires": "Kedaluwarsa",
    "employee": "Karyawan Cloud",
    "selectEmployee": "Pilih karyawan",
    "approve": "Setujui akses",
    "reject": "Tolak permintaan",
    "linksTitle": "Hubungan karyawan aktif",
    "linksDescription": "Izin Cloud berasal dari peran karyawan yang terhubung.",
    "linksEmpty": "Tidak ada hubungan aktif",
    "linksEmptyDescription": "Permintaan yang disetujui muncul di sini.",
    "employeeUnavailable": "Karyawan tidak tersedia",
    "reset": "Hapus hubungan",
    "confirm": "Konfirmasikan",
    "confirmApprove": "Konfirmasikan akses dengan izin karyawan ini:",
    "confirmRevoke": "Konfirmasikan penghapusan permintaan atau hubungan akses. Login platform berikutnya memerlukan persetujuan lagi.",
    "unknownOutcome": "Hasil perintah belum pasti. Segarkan akses sebelum mengirim perintah lain."
  }
},
  sectionPrinters: {
    title: 'Printer',
    edgeOnly: 'Diatur di Edge. Di sini ditampilkan pengaturan terakhir yang disinkronkan.',
    empty: 'Penetapan printer dari Edge belum diterima.',
    inactive: 'nonaktif',
    synced: 'Sinkronisasi terakhir',
  },
  "providerCommission": {
    "refresh": "Perbarui komisi",
    "title": "Komisi penyedia",
    "help": "Komisi mencakup pesanan awal, termasuk tamu yang dipindahkan. Dokumen penyedia yang terverifikasi diutamakan daripada perkiraan. Total tamu, pajak, dan biaya lain yang dipisahkan tetap sama.",
    "unavailable": "Perhitungan komisi belum diatur untuk pesanan ini.",
    "guest_total_minor": "Total tamu",
    "estimated_provider_commission_minor": "Perkiraan",
    "provider_commission_minor": "Komisi berlaku",
    "net_after_extraction_minor": "Bersih setelah pemisahan",
    "confirmed": "Dokumen diverifikasi staf",
    "estimate": "Perkiraan — belum dikonfirmasi",
    "provider": "Penyedia komisi",
    "merchant": "Akun merchant restoran",
    "document": "Referensi dokumen / baris",
    "amount": "Komisi akhir",
    "occurred": "Tanggal konfirmasi penyedia",
    "reason": "Alasan verifikasi",
    "confirm": "Konfirmasi komisi dari dokumen",
    "order": "Pesanan awal",
    "currency": "Mata uang",
    "source": "Asal data",
    "empty": "Belum ada pesanan dengan komisi.",
    "previous": "Sebelumnya",
    "next": "Berikutnya",
    "reportHelp": "Satu baris mencakup pesanan awal dan tamu yang dipindahkan. Komisi tidak menghasilkan penjualan atau pembayaran."
  },
  "settlementReport": {
    "title": "Penjualan dan penyelesaian pembayaran",
    "description": "Setiap nota dihitung sebagai satu penjualan. Pergerakan uang ditampilkan terpisah berdasarkan tanggal operasional. Pembayaran eksternal tidak masuk ke laci kas.",
    "from": "Tanggal operasional dari",
    "to": "Tanggal operasional sampai",
    "refresh": "Perbarui",
    "invalidRange": "Pilih rentang tanggal maksimal 366 hari.",
    "loading": "Memuat penyelesaian pembayaran…",
    "error": "Tidak dapat memuat penyelesaian pembayaran. Coba lagi.",
    "sales": "Penjualan per nota",
    "checks": "nota",
    "pending": "Pengembalian dana penuh yang masih tertunda",
    "empty": "Tidak ada pergerakan uang dalam periode yang dipilih.",
    "currency": "Mata uang",
    "channel": "Saluran",
    "method": "Metode",
    "captured": "Diterima",
    "refunded": "Dikembalikan",
    "voided": "Dibatalkan",
    "net": "Uang bersih",
    "external": "Pembayaran eksternal",
    "restaurant": "Restoran",
    "cashScope": "Pilih semua kasir untuk melihat penyelesaian pembayaran restoran.",
    "archive": "Cloud menampilkan data yang diterima untuk periode yang tersedia dalam arsip peristiwa."
  },
  "app": {
    "title": "Plice Cloud",
    "subtitle": "Pusat pengelolaan",
    "environment": "Lingkungan",
    "apiBase": "Alamat dasar API",
    "status": "Status koneksi",
    "footerInitials": "CM",
    "operatorName": "Pengelola Cloud",
    "syncActive": "Sinkronisasi aktif"
  },
  "profile": {
    "menu": "Profil pengguna",
    "openMenu": "Buka menu profil",
    "closeMenu": "Tutup menu profil",
    "userName": "Pengelola Cloud",
    "rolePlaceholder": "Operator UI Cloud",
    "language": "Bahasa antarmuka",
    "localeSaved": "Bahasa disimpan secara lokal",
    "logout": "Keluar",
    "locales": {
      "en": "Inggris",
      "ru": "Rusia",
      "id": "Bahasa Indonesia"
    }
  },
  "auth": {
    "loading": "Memeriksa sesi…",
    "title": "Masuk ke UI Cloud",
    "subtitle": "Gunakan kredensial pribadi karyawan Anda.",
    "login": "Nama pengguna",
    "password": "Kata sandi",
    "submit": "Masuk",
    "submitting": "Sedang masuk…",
    "invalidCredentials": "Tidak dapat masuk. Periksa kredensial Anda.",
    "changeTitle": "Ubah kata sandi",
    "changeBody": "Anda harus mengubah kata sandi awal sebelum melanjutkan.",
    "currentPassword": "Kata sandi saat ini",
    "newPassword": "Kata sandi baru",
    "changeSubmit": "Simpan kata sandi",
    "passwordChangeError": "Tidak dapat mengubah kata sandi. Periksa data yang dimasukkan."
  },
  "status": {
    "loading": "Memeriksa ketersediaan halaman",
    "ready": "Halaman tersedia",
    "blocked": "Halaman tidak tersedia"
  },
  "timezoneCatalog": {
    "dst": "waktu musim panas",
    "aliases": "Juga: {names}",
    "outside": "di luar direktori",
    "outsideHint": "Zona yang tersimpan tidak ada di direktori. Zona tetap berfungsi; untuk menggantinya, pilih zona dari daftar.",
    "storedAs": "Disimpan sebagai {name}",
    "placeholder": "Cari zona waktu",
    "loadFailed": "Gagal memuat direktori zona waktu"
  },
  "entityLookup": {
    "open": "Buka daftar",
    "create": "Buat entitas baru",
    "details": "Buka detail entitas yang dipilih",
    "clear": "Hapus nilai",
    "search": "Cari",
    "loading": "Memuat…",
    "empty": "Tidak ditemukan",
    "error": "Tidak dapat memuat pilihan",
    "featured": "Pilihan utama",
    "results": "Hasil",
    "selected": "Nilai yang dipilih",
    "unavailable": "Pilihan tidak tersedia"
  },
  "nav": {
    "deliveryServer": "Pengiriman: pengaturan server",
    "main": "Utama",
    "dashboard": "Analisis penjualan",
    "configuration": "Konfigurasi",
    "references": "Referensi",
    "restaurants": "Restoran",
    "restaurantDirectory": "Pengelolaan restoran",
    "edgeSync": "Sinkronisasi POS",
    "catalog": "Katalog",
    "licenses": "Lisensi",
    "paymentMethods": "Metode pembayaran",
    "units": "Satuan",
    "modifiers": "Modifier",
    "integrations": "Integrasi pengiriman",
    "pricingTaxes": "Harga dan pajak",
    "discountsTaxes": "Diskon dan pajak",
    "staffPermissions": "Staf dan akses",
    "floor": "Denah ruang",
    "publications": "Distribusi",
    "inventory": "Stok",
    "inventoryGroup": "Stok",
    "suppliers": "Suplier",
    "reports": "Laporan",
    "printers": "Printer",
    "receiptTemplates": "Templat struk",
    "telegram": "Laporan Telegram",
    "diagnosticsGroup": "Diagnostik",
    "diagnostics": "Diagnostik",
    "locked": "terkunci",
    "lockedHint": "Pilih restoran pada pemilih di atas untuk membuka bagian ini.",
    "openMenu": "Buka menu",
    "closeMenu": "Tutup menu",
    "mobileHint": "Pengelolaan sistem"
  },
  "dashboard": {
    "title": "Dasbor Cloud",
    "pageTitle": "Analisis penjualan",
    "pageDescription": "Dasbor hanya menampilkan blok laporan yang diaktifkan untuk skenario penjualan tiket.",
    "scopedDescription": "Penjualan restoran yang dipilih dalam rentang tanggal operasional tertentu.",
    "multiRestaurantTitle": "Penjualan per restoran",
    "multiRestaurantDescription": "Setiap restoran ditampilkan terpisah; jumlah dalam mata uang berbeda tidak dijumlahkan.",
    "multiRestaurantEmpty": "Tidak ada restoran yang tersedia untuk analitik penjualan.",
    "selectedRestaurant": "Restoran yang dipilih",
    "readinessTitle": "Kesiapan peluncuran",
    "readinessDescription": "Daftar pemeriksaan kesiapan peluncuran restoran. Klik kartu untuk membuka pengaturan terkait.",
    "kpis": {
      "salesOverviewTitle": "KPI penjualan",
      "salesOverviewValue": "direncanakan berikutnya",
      "salesOverviewBody": "Widget KPI tidak lagi digunakan pada dasbor utama.",
      "restaurantScopeTitle": "Cakupan restoran",
      "restaurantSelected": "dipilih",
      "restaurantRequired": "pilihan diperlukan",
      "restaurantScopeBody": "Blok khusus restoran terbuka setelah restoran dipilih pada bilah samping.",
      "publicationTitle": "Publikasi data induk",
      "publicationReady": "titik pemeriksaan tersedia",
      "publicationPending": "belum ada publikasi",
      "publicationBody": "Diagnostik distribusi dan pengiriman dipindahkan dari dasbor utama.",
      "orderCountTitle": "Peristiwa dapur",
      "orderCountValue": "tidak ada halaman",
      "orderCountBody": "Ringkasan KDS hanya tersedia sebagai blok opsional.",
      "averageCheckTitle": "Pergerakan stok",
      "averageCheckValue": "tidak ada halaman",
      "averageCheckBody": "Blok stok tetap opsional dan dinonaktifkan secara bawaan."
    },
    "settings": {
      "button": "Atur blok",
      "title": "Pengaturan dasbor",
      "subtitle": "Pilih periode, titik penjualan, dan blok yang terlihat untuk operator saat ini.",
      "close": "Tutup pengaturan dasbor",
      "period": "Periode",
      "salesPoint": "Titik penjualan",
      "allSalesPoints": "Semua titik penjualan",
      "noSalesPoints": "Titik penjualan tidak ditemukan",
      "blocks": "Blok",
      "blockNames": {
        "categorySales": "Penjualan per kategori",
        "topItems": "Produk terlaris",
        "hourlyRevenue": "Pendapatan rata-rata per jam",
        "cashSessions": "Sesi kas",
        "settlements": "Penjualan dan penyelesaian pembayaran",
        "kitchen": "Peristiwa dapur",
        "stock": "Pergerakan stok",
        "sync": "Sinkronisasi",
        "cost": "Biaya"
      }
    },
    "blocks": {
      "restaurantRequired": "Pilih restoran untuk memuat blok.",
      "quantity": "Jml.",
      "categorySales": {
        "title": "Penjualan per kategori",
        "subtitle": "Kategori, jumlah, dan pendapatan dalam rentang tanggal operasional yang dipilih.",
        "empty": "Tidak ada penjualan kategori dalam rentang yang dipilih."
      },
      "topItems": {
        "title": "Produk terlaris",
        "subtitle": "Produk terlaris berdasarkan jumlah dan pendapatan.",
        "empty": "Data produk terlaris tidak tersedia dalam rentang yang dipilih."
      },
      "hourlyRevenue": {
        "title": "Pendapatan rata-rata per jam",
        "subtitle": "Nilai nota rata-rata berdasarkan jam lokal restoran.",
        "empty": "Data penjualan per jam belum tersedia."
      },
      "settlements": {
        "title": "Penjualan dan penyelesaian pembayaran",
        "subtitle": "Penjualan per nota, uang per saluran dan metode"
      },
      "cashSessions": {
        "title": "Sesi kas",
        "subtitle": "Ringkasan sesi kas dan selisih kas hanya untuk dibaca.",
        "empty": "Tidak ada sesi kas dalam rentang yang dipilih.",
        "stillOpen": "Masih terbuka",
        "noActualCash": "Belum ditutup",
        "unknownSalesPoint": "Tanpa titik penjualan",
        "notClosed": "Belum ditutup",
        "table": {
          "salesPoint": "Titik / sesi",
          "status": "Status",
          "expected": "Diharapkan",
          "actual": "Aktual",
          "activity": "Nota / pesanan",
          "closer": "Ditutup oleh"
        },
        "labels": {
          "difference": "Selisih",
          "checks": "Nota",
          "orders": "Pesanan"
        },
        "statuses": {
          "open": "Buka",
          "opened": "Buka",
          "closed": "Tutup"
        }
      },
      "kitchen": {
        "title": "Peristiwa dapur",
        "subtitle": "Ringkasan KDS per stasiun untuk mode dasbor lengkap.",
        "empty": "Tidak ada peristiwa dapur dalam rentang yang dipilih."
      },
      "stock": {
        "title": "Pergerakan stok",
        "subtitle": "Ringkasan pergerakan stok operasional per item katalog.",
        "empty": "Tidak ada pergerakan stok dalam rentang yang dipilih."
      },
      "sync": {
        "title": "Sinkronisasi",
        "subtitle": "Titik pemeriksaan publikasi terakhir untuk restoran yang dipilih.",
        "empty": "Belum ada publikasi yang dibuat.",
        "version": "Versi",
        "status": "Status"
      },
      "cost": {
        "title": "Biaya",
        "subtitle": "Perkiraan berdasarkan ringkasan pergerakan stok saat ini, tanpa rincian margin atau HPP.",
        "empty": "Data biaya stok tidak tersedia.",
        "metric": "Total biaya stok"
      }
    },
    "readiness": {
      "summary": "Selesai",
      "restaurantSelected": "Restoran dipilih",
      "rolesEmployees": "Peran dan karyawan",
      "floorPlansTables": "Denah ruang dan meja",
      "catalogItems": "Katalog",
      "menuItems": "Menu",
      "modifiers": "Modifier",
      "pricing": "Diskon dan pajak",
      "edgeAssigned": "Edge ditetapkan",
      "publicationExists": "Distribusi tersedia",
      "ready": "Siap",
      "pending": "Perlu tindakan"
    }
  },
  "reports": {
    "pageTitle": "Laporan Cloud",
    "pageDescription": "Laporan dari proyeksi Cloud yang aman, hanya untuk dibaca. Perintah kasir, pencetakan laporan Z, dan penutupan shift tetap dilakukan di Edge.",
    "restaurantRequiredTitle": "Pilih restoran untuk laporan",
    "restaurantRequiredDescription": "Laporan menggunakan proyeksi Cloud khusus restoran dan tidak pernah menggabungkan data restoran berbeda.",
    "salesAnalyticsTitle": "Penjualan restoran",
    "checker": {
      "title": "Aktivasi tiket per pintu masuk",
      "description": "Aktivasi berhasil dan semua upaya validasi yang dikirim dari Edge.",
      "section": "Bagian pintu masuk",
      "activations": "Aktivasi",
      "checks": "Nota",
      "denied": "Ditolak",
      "emptyTitle": "Belum ada aktivasi",
      "emptyDescription": "Data muncul setelah validasi pemeriksa seluler disinkronkan dari Edge."
    },
    "salesAnalyticsDescription": "Penjualan dan pendapatan restoran yang dipilih pada rentang tanggal tersebut.",
    "readOnlyBadge": "proyeksi hanya baca",
    "unknownGroup": "Tanpa grup",
    "actions": {
      "reload": "Muat ulang laporan",
      "retry": "Coba muat lagi"
    },
    "filters": {
      "title": "Filter laporan",
      "dateFrom": "Tanggal dari",
      "dateTo": "Tanggal sampai",
      "operationType": "Jenis operasi",
      "allOperationTypes": "Semua operasi",
      "salesPoint": "Titik penjualan",
      "allSalesPoints": "Semua titik penjualan",
      "salesPointHint": "Memfilter metrik penjualan dalam analitik dan laporan.",
      "shiftId": "ID shift",
      "shiftIdPlaceholder": "Masukkan shift_id",
      "originalShiftId": "ID shift awal",
      "originalShiftIdPlaceholder": "Masukkan original_shift_id",
      "checkId": "ID nota",
      "checkIdPlaceholder": "Masukkan check_id",
      "reset": "Atur ulang"
    },
    "operations": {
      "refund": "Pengembalian dana",
      "cancellation": "Pembatalan"
    },
    "summary": {
      "loaded": "Operasi pada halaman ini",
      "refunds": "Pengembalian dana",
      "cancellations": "Pembatalan",
      "limit": "Batas jumlah data",
      "saleEvents": "Peristiwa penjualan",
      "stockMoves": "Pergerakan stok",
      "avgReady": "Rata-rata mulai → siap"
    },
    "olap": {
      "salesKitchenTitle": "Agregat penjualan / dapur",
      "salesKitchenDescription": "Ringkasan OLAP terbatas dari peristiwa operasional dan pergerakan stok tanpa muatan mentah, HPP, atau margin.",
      "kitchenTimingTitle": "Waktu dapur",
      "kitchenTimingDescription": "Rata-rata perpindahan status KDS per stasiun dalam rentang tanggal operasional yang dipilih.",
      "stockTitle": "Ringkasan pergerakan stok",
      "stockDescription": "Agregat pergerakan stok per item katalog. Jumlah bersih negatif diperbolehkan dan tidak menghalangi penjualan.",
      "groupByBusinessDate": "group_by=business_date",
      "groupByCatalogItem": "group_by=catalog_item",
      "emptyTitle": "Agregat penjualan / dapur kosong",
      "emptyDescription": "Peristiwa penjualan, dapur, dan pergerakan stok terkait muncul setelah alur operasional dijalankan.",
      "emptyTimingTitle": "Data waktu dapur kosong",
      "emptyTimingDescription": "Data muncul setelah peristiwa siklus KDS accepted/start/ready/served.",
      "emptyStockTitle": "Ringkasan pergerakan stok kosong",
      "emptyStockDescription": "Data muncul setelah pemrosesan stok Cloud dan proyeksi pergerakan stok OLAP.",
      "noTimestamp": "Tanpa cap waktu",
      "table": {
        "group": "Grup",
        "saleEvents": "Peristiwa penjualan",
        "kitchenEvents": "Peristiwa dapur",
        "stockMoves": "Pergerakan stok",
        "moves": "Pergerakan",
        "catalogItem": "Item katalog",
        "inQuantity": "Jumlah MASUK",
        "outQuantity": "Jumlah KELUAR",
        "netQuantity": "Jumlah bersih",
        "lastEvent": "Peristiwa terakhir"
      },
      "timing": {
        "acceptReady": "Diterima → siap",
        "startReady": "Mulai → siap",
        "readyServed": "Siap → disajikan",
        "accepted": "diterima",
        "ready": "siap",
        "served": "disajikan"
      }
    },
    "financialOperationsTitle": "Operasi keuangan",
    "financialOperationsDescription": "Proyeksi aman tanpa muatan mentah, snapshot JSON, PIN, token, atau dump permintaan.",
    "emptyTitle": "Operasi keuangan tidak ditemukan",
    "emptyDescription": "Ubah tanggal atau filter. Halaman memuat jumlah data terbatas, bukan seluruh arsip.",
    "noReason": "Alasan tidak diberikan",
    "table": {
      "type": "Jenis",
      "amount": "Jumlah",
      "discount": "Diskon",
      "surcharge": "Biaya tambahan",
      "tax": "Pajak",
      "businessDate": "Tanggal operasional",
      "shift": "Shift",
      "check": "Nota",
      "disposition": "Penanganan",
      "reason": "Alasan",
      "cloudReceived": "Diterima Cloud"
    },
    "pagination": {
      "previous": "Halaman sebelumnya",
      "next": "Halaman berikutnya",
      "range": "Menampilkan {from}–{to}"
    },
    "planned": {
      "badge": "direncanakan berikutnya",
      "salesPointRoute": "Halaman operasi keuangan saat ini belum mendukung filter sales_point_id; direncanakan berikutnya.",
      "salesPointAvailable": "Titik penjualan dimuat; filter halaman direncanakan berikutnya",
      "salesPointEmpty": "Titik penjualan tidak ditemukan; filter halaman direncanakan berikutnya",
      "salesProjection": {
        "title": "KPI lengkap dan metode pembayaran",
        "description": "Ringkasan penjualan, metode pembayaran, dan rincian nota/pembayaran tersedia setelah halaman laporan terbatas dikonfirmasi."
      },
      "employeeShiftProjection": {
        "title": "Shift karyawan",
        "description": "Ringkasan shift hanya menggunakan proyeksi Cloud untuk dibaca, bukan endpoint lokal POS."
      },
      "cashSessionProjection": {
        "title": "Sesi kas",
        "description": "Laporan sesi kas dan laci kas di Cloud hanya untuk dibaca, tanpa kontrol perintah Edge."
      }
    }
  },
  "restaurants": {
    "selectorTitle": "Pemilihan restoran",
    "selectorHint": "Daftar dimuat melalui GET /restaurants.",
    "selectorLabel": "Restoran",
    "selectorPlaceholder": "Pilih restoran",
    "selectorAll": "Semua lokasi / server",
    "selectorGlobalCode": "",
    "sidebarLabel": "Restoran aktif",
    "sidebarRegion": "Mata uang / zona",
    "sidebarLoaded": "Restoran dimuat",
    "selectedLabel": "Restoran aktif",
    "notSelected": "Belum dipilih",
    "actionRequiredTitle": "Pilih restoran untuk bagian ini",
    "actionRequiredBody": "Buka daftar restoran atau buat restoran baru untuk melanjutkan.",
    "openDirectory": "Buka Restoran",
    "createRestaurant": "Buat restoran",
    "addButton": "Tambah restoran",
    "createOutcome": {"accepted": "Restoran telah dibuat, tetapi daftar gagal diperbarui. Muat ulang daftar; jangan buat lagi.", "rejected": "Pembuatan restoran ditolak. Perbaiki penyebabnya dan coba lagi.", "unknown": "Hasil pembuatan restoran belum diketahui. Muat ulang daftar dan periksa apakah restoran sudah muncul. Formulir ini tidak akan mengirim permintaan pembuatan lagi; tutup setelah memeriksa.", "reload": "Muat ulang daftar"},
    "modalCreateTitle": "Restoran baru",
    "modalEditTitle": "Restoran",
    "confirmArchiveTitle": "Arsipkan restoran?",
    "tabLockedHint": "Tersedia setelah restoran dibuat",
    "tabs": {
      "settings": "Pengaturan",
      "sync": "Sinkronisasi dan publikasi"
    },
    "pageTitle": "Restoran",
    "pageDescription": "Pilih restoran di sebelah kiri untuk mengelola bagian dan titik penjualannya. Gunakan ikon pensil untuk membuka pengaturan item.",
    "count": "Jumlah restoran",
    "formTitle": "Kartu restoran",
    "listTitle": "Restoran",
    "listDescription": "Daftar menggunakan data API Cloud yang nyata; pengarsipan adalah perintah terpisah.",
    "empty": "Daftar restoran kosong.",
    "actions": {
      "edit": "Ubah",
      "archive": "Arsipkan"
    },
    "edge": {
      "title": "Perangkat Edge",
      "description": "Tetapkan perangkat Edge ke restoran ini atau buat kode pemasangan.",
      "open": "Buka penetapan Edge",
      "modalTitle": "Edge restoran",
      "diagnosticsTitle": "Diagnostik Edge"
    },
    "status": {
      "active": "Aktif",
      "archived": "Diarsipkan"
    },
    "form": {
      "editLegalEntities": "Ubah badan hukum",
      "legalEntities": "Badan hukum",
      "legalEntitiesHint": "Badan hukum pertama menjadi pilihan awal untuk biaya. Daftar ini boleh kosong.",
      "addLegalEntity": "Tambah badan hukum",
      "defaultLegalEntity": "Pilihan awal",
      "moveLegalEntityUp": "Pindahkan ke atas: {name}",
      "moveLegalEntityDown": "Pindahkan ke bawah: {name}",
      "removeLegalEntity": "Hapus: {name}",
      "legalEntitiesOptional": "Restoran dapat dibuat tanpa badan hukum dan ditautkan nanti.",
      "openLegalEntities": "Buka daftar badan hukum untuk membuatnya",
      "legalEntitiesContactManager": "Minta staf dengan izin pengelolaan badan hukum untuk membuatnya.",
      "noLegalEntities": "Tidak ada badan hukum dengan mata uang restoran ini",
      "legalEntityCurrencyMismatch": "Badan hukum yang dipilih memakai mata uang lain. Hapus pilihan tersebut atau pulihkan mata uang restoran.",

      "name": "Nama",
      "country": "Kode negara",
      "countryPlaceholder": "Pilih negara…",
      "countryLoadFailed": "Daftar negara gagal dimuat. Buka kembali formulir untuk mencoba lagi.",
      "timezone": "Zona waktu",
      "currency": "Mata uang",
      "businessDayMode": "Mode hari operasional",
      "businessDayBoundary": "Batas hari operasional (waktu lokal)",
      "status": "Status",
      "create": "Buat restoran",
      "save": "Simpan perubahan",
      "cancel": "Batal"
    },
    "salesPoints": {
      "title": "Titik penjualan",
      "description": "Setiap titik penjualan milik suatu restoran dan terikat ke satu perangkat Edge yang ditetapkan pada tahap alfa.",
      "empty": "Belum ada titik penjualan yang dibuat.",
      "unassigned": "Edge belum ditetapkan",
      "lockedHint": "Tetapkan perangkat Edge ke restoran ini terlebih dahulu agar pengaturan titik penjualan tersedia.",
      "selectEdge": "Pilih Edge",
      "selectTable": "Pilih meja",
      "fields": {
        "name": "Nama",
        "analyticsTag": "Tag",
        "edge": "Edge",
        "table": "Meja bawaan",
        "status": "Status",
        "actions": "Tindakan",
        "active": "Aktif"
      },
      "actions": {
        "create": "Buat",
        "save": "Simpan"
      },
      "status": {
        "active": "Aktif",
        "inactive": "Tidak aktif"
      }
    },
    "sections": {
      "title": "Titik penjualan dan bagian",
      "description": "Titik penjualan dan bagian restoran (denah ruang, dapur, pintu masuk) dalam satu tabel.",
      "addButton": "Tambah",
      "addSalesPoint": "Titik penjualan",
      "addSection": "Bagian",
      "editSalesPoint": "Titik penjualan",
      "editSection": "Bagian",
      "empty": "Belum ada titik penjualan atau bagian yang dibuat.",
      "selectRestaurantTitle": "Pilih restoran",
      "selectRestaurantBody": "Pilih kartu restoran di sebelah kiri untuk menampilkan titik penjualan dan bagiannya.",
      "badges": {
        "salesPoint": "Titik penjualan"
      },
      "modes": {
        "hall_section": "Ruangan",
        "kitchen_workshop": "Dapur",
        "entrance": "Pintu masuk"
      },
      "status": {
        "active": "Aktif",
        "draft": "Draf"
      },
      "noFloorPlan": "Denah ruang belum ditautkan",
      "noWarehouse": "Gudang belum ditautkan",
      "entranceNotAttached": "Pintu masuk belum ditautkan",
      "preparationPlaceNotAttached": "Tempat persiapan belum ditautkan",
      "openFloor": "Buka denah ruang dan meja",
      "confirmArchiveTitle": "Arsipkan?",
      "toast": {
        "saved": "Perubahan disimpan",
        "activated": "Bagian diaktifkan",
        "archived": "Diarsipkan"
      },
      "actions": {
        "create": "Buat",
        "save": "Simpan",
        "activate": "Aktifkan"
      },
      "form": {
        "name": "Nama",
        "mode": "Mode",
        "floorPlan": "Denah ruang",
        "floorPlanHint": "Hubungan bagian dengan denah ruang.",
        "selectFloorPlan": "Pilih denah ruang",
        "warehouse": "Gudang",
        "warehouseHint": "Wajib sebelum mengaktifkan bagian dapur.",
        "effectiveDate": "Tanggal berlaku",
        "effectiveDateHint": "Biarkan kosong untuk menggunakan tanggal operasional restoran saat ini.",
        "retroactiveWarning": "Perubahan berlaku surut memulai pemrosesan ulang seluruh stok.",
        "selectWarehouse": "Pilih gudang",
        "defaultWarehouse": "bawaan",
        "noWarehouses": "Tidak ada gudang yang tersedia",
        "noWarehousesHint": "Buat gudang restoran terlebih dahulu. Gudang itu akan dipilih untuk bagian ini.",
        "noWarehousesNoPermission": "Tidak ada gudang yang tersedia. Hubungi karyawan yang memiliki izin pengelolaan gudang.",
        "warehouseNamePlaceholder": "Nama gudang",
        "createWarehouse": "Buat gudang",
        "warehouseCreateFailed": "Tidak dapat membuat gudang. Periksa izin Anda dan coba lagi.",
        "entrance": "Pintu masuk",
        "entranceHint": "Wajib sebelum mengaktifkan bagian pintu masuk.",
        "preparationPlace": "Tempat persiapan",
        "preparationPlaceHint": "Item katalog dengan nilai ini diarahkan ke bagian dapur dan dikonsumsi dari gudangnya.",
        "preparationPlaceCreate": "Tambah tempat persiapan",
        "preparationPlaceCreateFailed": "Tidak dapat menambah tempat persiapan. Periksa kode dan coba lagi.",
        "entranceCreate": "Tambah pintu masuk",
        "entranceCreateFailed": "Tidak dapat menambah pintu masuk. Periksa kode dan coba lagi.",
        "selectTag": "Pilih tag",
        "active": "Aktif",
        "activationBlockedFloorPlan": "Bagian ruangan tidak dapat diaktifkan tanpa meja aktif.",
        "activationBlockedTag": "Bagian pintu masuk tidak dapat diaktifkan tanpa tag terkait.",
        "activationBlockedWarehouse": "Bagian dapur tidak dapat diaktifkan tanpa gudang terkait."
      }
    }
  },
  "publications": {
  "applyRejection": {
    "SYNC_PACKAGE_APPLY_FAILED": "POS menolak paket",
    "SYNC_SAME_REVISION_HASH_MISMATCH": "Data POS tidak cocok dengan paket",
    "packageRevision": "Revisi paket",
    "lastApplied": "Revisi terakhir yang diterapkan",
    "lastVerified": "Revisi terakhir yang diverifikasi Cloud",
    "retryScheduled": "POS menjadwalkan percobaan ulang",
    "retryUnscheduled": "POS tidak menjadwalkan percobaan ulang"
  },
  "stream": "Aliran",
  "verification": "Verifikasi status",
  "confirmedAt": "Dikonfirmasi",
  "streamStates": {
    "pending": "Menunggu",
    "offered": "Dikirim",
    "applied": "Diterapkan",
    "verified": "Terverifikasi",
    "failed": "Gagal"
  },
  "verificationStates": {
    "pending": "Menunggu verifikasi",
    "verified": "Cocok",
    "diverged": "Berbeda"
  },

    "title": "Pengiriman data induk",
    "automaticDescription": "Cloud memperbarui paket terbaru secara otomatis setelah penetapan Edge dan perubahan katalog yang dikonfirmasi.",
    "emptyTitle": "Pengiriman belum dibuat",
    "emptyDescription": "Paket terbaru muncul setelah Edge ditetapkan atau pembaruan otomatis pertama berhasil.",
    "deliveryTitle": "Status pengiriman Edge",
    "deliveryDescription": "Status diperbarui dari titik pemeriksaan nyata setiap Edge selama sinkronisasi/exchange.",
    "deliveryEmpty": "Perangkat Edge yang ditetapkan belum terdaftar pada status pengiriman.",
    "noSync": "exchange belum dijalankan",
    "noDeliveryError": "tanpa kesalahan",
    "statusPending": "Menunggu ACK",
    "statusSynced": "Tersinkronisasi",
    "statusError": "Kesalahan pengiriman",
    "fields": {
      "version": "Versi",
      "cloudVersion": "Versi Cloud",
      "status": "Status",
      "publishedAt": "Diterbitkan",
      "updatedAt": "Diperbarui",
      "publishedBy": "Diterbitkan oleh",
      "packageHash": "Hash paket",
      "nodeDeviceId": "ID perangkat node (opsional)",
      "edgeAck": "ACK Edge",
      "lag": "Keterlambatan",
      "error": "Kesalahan",
      "lastSync": "Exchange terakhir",
      "failures": "Kesalahan berturut-turut"
    }
  },
  "edge": {
    "orderSearch": {
      "field": "Cari berdasarkan",
      "number": "Nomor",
      "phone": "Telepon",
      "source": "Sumber / titik penjualan",
      "reason": "Alasan pembatalan",
      "query": "Pencarian",
      "from": "Tanggal mulai",
      "to": "Tanggal akhir",
      "search": "Cari",
      "clear": "Atur ulang",
      "datesRequired": "Nomor berulang setiap tahun: pilih rentang tanggal.",
      "anonymous": "Tanpa data tamu",
      "manual": "Dibuat staf"
    },
    "manualOrders": {
      "lineState": {"active": "Aktif", "cancelled": "Dibatalkan", "voided": "Dianulir", "unknown": "Status tidak tersedia"},
      "title": "Pesanan pengiriman dan ambil sendiri manual",
      "description": "Menampilkan versi pesanan Edge terakhir yang dikonfirmasi Cloud. Perubahan baru mungkin masih disinkronkan.",
      "loading": "Memuat pesanan…",
      "loadingDetail": "Memuat pesanan…",
      "empty": "Belum ada pesanan manual.",
      "more": "Tampilkan lagi",
      "detail": "Detail pesanan manual",
      "revision": "Revisi",
      "lines": "Item",
      "received": "Diterima oleh Cloud",
      "node": "Node Edge",
      "mode": {
        "delivery": "Pengiriman",
        "pickup": "Ambil sendiri"
      },
      "state": {
        "scheduled": "Terjadwal",
        "preparing": "Sedang disiapkan",
        "ready": "Siap",
        "handed_over": "Diserahkan ke kurir",
        "completed": "Selesai",
        "problem": "Masalah",
        "cancelled": "Dibatalkan"
      }
    },
    "externalOrders": {
      "title": "Pesanan pengiriman eksternal",
      "description": "Penerimaan dan fakta pemenuhan Cloud terpisah dari hasil Edge yang dikonfirmasi.",
      "loading": "Memuat pesanan eksternal…",
      "loadingDetail": "Memuat status pesanan…",
      "empty": "Belum ada pesanan eksternal.",
      "more": "Tampilkan lagi",
      "detail": "Status pesanan eksternal",
      "cloudStatus": "Status Cloud",
      "edgeStatus": "Pemenuhan Edge",
      "courierStatus": "Status kurir",
      "syncStatus": "Sinkronisasi",
      "version": "Versi",
      "waiting": "Alasan menunggu",
      "reason": "Kode peninjauan",
      "facts": "Fakta layanan pengiriman",
      "noFacts": "Belum ada fakta layanan pengiriman.",
      "noEdgeState": "Belum ada konfirmasi Edge",
      "noCourierState": "Belum ada informasi kurir",
      "pendingNotice": "Cloud telah menyimpan permintaan. Restoran belum mengonfirmasi penerimaan.",
      "state": {
        "pendingEdge": "Menunggu Edge",
        "pendingOrder": "Menunggu penerimaan pesanan",
        "pending": "Tertunda",
        "awaitingOperator": "Menunggu staf",
        "awaitingPrice": "Menunggu persetujuan harga",
        "awaitingAction": "Menunggu tindakan",
        "accepted": "Diterima oleh restoran",
        "rejected": "Ditolak",
        "cancelled": "Dibatalkan",
        "expired": "Kedaluwarsa",
        "applied": "Diterapkan",
        "reconciliation": "Perlu rekonsiliasi",
        "unknown": "Hasil belum diketahui",
        "diverged": "Tidak sesuai",
        "synced": "Tersinkronisasi",
        "problem": "Masalah",
        "scheduled": "Terjadwal",
        "preparing": "Sedang disiapkan",
        "ready": "Siap",
        "handedOver": "Diserahkan ke kurir",
        "completed": "Selesai",
        "assigned": "Kurir ditetapkan",
        "enRouteToPickup": "Kurir menuju lokasi pengambilan",
        "arrived": "Kurir tiba",
        "unassigned": "Kurir belum ditetapkan",
        "pickedUp": "Diambil",
        "delivered": "Terkirim",
        "edgeOffline": "Edge luring"
      }
    },
    "deliveryAssignment": {
      "title": "Edge pengiriman",
      "description": "Edge untuk permintaan pengiriman dikelola terpisah dari pemasangan perangkat.",
      "state": {
        "unassigned": "Belum ditetapkan",
        "active": "Ditetapkan",
        "fencing": "Mengganti Edge"
      },
      "generation": "Generasi",
      "currentNode": "Edge saat ini",
      "newNode": "Edge baru",
      "selectNode": "Pilih Edge aktif",
      "noEligibleNode": "Restoran ini tidak memiliki Edge aktif lain.",
      "assign": "Tetapkan untuk pengiriman",
      "startFence": "Mulai pergantian Edge",
      "fenceTitle": "Mulai mengganti Edge pengiriman?",
      "fenceWarning": "Edge sebelumnya harus mengonfirmasi bahwa operasinya berhenti. Jika luring, pergantian tetap tertunda dan tidak berpindah otomatis ke Edge lain.",
      "fencePending": "Menunggu konfirmasi berhenti dari Edge sebelumnya. Edge baru belum dapat ditetapkan.",
      "fenceConfirmed": "Edge sebelumnya telah mengonfirmasi bahwa operasinya berhenti. Pilih Edge aktif lain."
    },
    "pageTitle": "Edge dan sinkronisasi",
    "pageDescription": "Perangkat menjadi milik server sampai ditetapkan. Perangkat yang ditetapkan muncul di restoran yang dipilih beserta log sinkronisasi dan data induk yang dikirim.",
    "devicesTitle": "Perangkat belum ditetapkan",
    "restaurantDevicesTitle": "Perangkat restoran",
    "restaurantDevicesHint": "Daftar dimuat dari node Edge milik restoran. Perangkat muncul setelah penetapan langsung atau konfirmasi pemasangan di Edge.",
    "emptyDevicesTitle": "Perangkat tidak ditemukan",
    "emptyDevicesDescription": "GET /devices/unassigned mengembalikan daftar perangkat tertunda yang kosong.",
    "emptyRestaurantDevicesTitle": "Perangkat restoran tidak ditemukan",
    "emptyRestaurantDevicesDescription": "Belum ada node Edge yang ditetapkan ke restoran yang dipilih.",
    "assignAction": "Tetapkan perangkat",
    "assignmentStatus": "Status penetapan",
    "lastSeen": "Koneksi terakhir",
    "notReported": "belum dilaporkan",
    "appVersion": "Versi",
    "versionNotReported": "versi tidak diketahui",
    "noDeviceSelected": "Perangkat belum dipilih",
    "noDeviceSelectedDescription": "Pilih perangkat restoran atau tetapkan perangkat tertunda untuk melihat log sinkronisasi dan data induknya.",
    "pairingTitle": "Kode pemasangan",
    "pairingHint": "Kode hanya ditampilkan segera setelah respons API dan tidak disimpan dalam penyimpanan lokal atau sesi.",
    "generatePairing": "Buat kode pemasangan",
    "pairingVisibleNow": "Nilai kode hanya tersedia dalam sesi layar saat ini.",
    "pairingId": "ID pemasangan",
    "expiresAt": "Kedaluwarsa",
    "hidePairing": "Sembunyikan kode",
    "eventsTitle": "Peristiwa sinkronisasi masuk",
    "emptyEventsTitle": "Peristiwa tidak ditemukan",
    "emptyEventsDescription": "Daftar peristiwa untuk perangkat yang dipilih kosong.",
    "packagesTitle": "Data induk yang dikirim",
    "emptyPackagesTitle": "Paket tidak ditemukan",
    "emptyPackagesDescription": "Tidak ada paket Cloud -> Edge yang disimpan untuk perangkat node yang dipilih.",
    "packages": {
      "stream": "Aliran",
      "version": "Versi",
      "mode": "Mode",
      "updated": "Diperbarui",
      "payload": "Ringkasan muatan",
      "payloadHidden": "muatan disembunyikan"
    },
    "statusBand": {
      "assignedDevices": "Perangkat Edge yang ditetapkan",
      "pendingDevices": "tertunda",
      "deliveryVersion": "Versi pengiriman",
      "lag": "Keterlambatan",
      "lastError": "Kesalahan terakhir",
      "noDelivery": "status pengiriman tidak tersedia"
    },
    "refreshing": "Memperbarui...",
    "status": {
      "pending": "tertunda",
      "assigned": "ditetapkan",
      "rejected": "ditolak",
      "expired": "kedaluwarsa",
      "unassigned": "belum ditetapkan",
      "revoked": "dicabut"
    },
    "terminalNameLabel": "Nama terminal",
    "terminalNamePlaceholder": "Misalnya, Kasir 1",
    "renameTerminal": "Ubah nama terminal",
    "guestsStorageLabel": "Data tamu disimpan di Edge",
    "guestsStorageOnHint": "Salinan lengkap basis data tamu di terminal: pencarian dan pembuatan tamu tetap berfungsi tanpa Cloud.",
    "guestsStorageOffHint": "Data tamu hanya disimpan di Cloud: terminal mencari tamu secara daring dan menggunakan tamu anonim saat luring.",
    "guestsStorageFailed": "Tidak dapat menyimpan pengaturan penyimpanan tamu. Periksa izin pengeditan tamu dan coba lagi.",
    "saveRename": "Simpan nama",
    "deactivate": "Nonaktifkan",
    "reactivate": "Aktifkan kembali",
    "archive": "Arsipkan",
    "cancel": "Batal",
    "lifecycle": {
      "active": "Aktif",
      "deactivated": "Dinonaktifkan",
      "archived": "Diarsipkan"
    },
    "archiveConfirmTitle": "Arsipkan terminal?",
    "archiveConfirmDescription": "Terminal akan dilepas dari restoran, disembunyikan dari daftar secara bawaan, dan tidak tersedia untuk pemasangan ulang. Tindakan ini tidak dapat dibatalkan dari layar ini.",
    "events": {
      "receiptId": "ID tanda terima",
      "eventType": "Jenis peristiwa",
      "deviceId": "ID perangkat",
      "aggregate": "Agregat",
      "occurredAt": "Waktu kejadian",
      "receivedAt": "Waktu diterima Cloud",
      "payloadHash": "SHA256 muatan"
    },
    "gaps": {
      "title": "Celah sinkronisasi",
      "emptyTitle": "Tidak ada urutan yang terputus",
      "emptyDescription": "Tidak ada celah urutan produsen yang terbuka untuk perangkat yang dipilih.",
      "range": "Rentang",
      "status": "Status",
      "continuity": "Kesinambungan",
      "highest": "Tertinggi",
      "contiguous": "Berurutan",
      "incident": "Insiden",
      "diagnostic": "Diagnostik",
      "snapshot": "Snapshot",
      "resolve": "Tombstone",
      "reasonPlaceholder": "Alasan",
      "snapshotCreated": "Snapshot dicatat",
      "resolved": "Celah ditutup dengan tombstone"
    }
  },
  "catalog": {
    "pageTitle": "Pengelolaan katalog",
    "pageDescription": "Katalog tenant disiapkan sebelum penyesuaian menu restoran dibuat. Item, folder, tag, dan perintah tag item tidak memerlukan restoran yang dipilih.",
    "readiness": "Status halaman",
    "blockedTitle": "Bagian sementara tidak tersedia",
    "blockedDescription": "Periksa ketersediaan halaman data induk dan muat ulang bagian ini.",
    "kinds": {
      "dish": "Hidangan",
      "good": "Item stok",
      "semi_finished": "Produk setengah jadi",
      "service": "Layanan"
    },
    "statuses": {
      "draft": "Draf",
      "published": "Diterbitkan",
      "archived": "Diarsipkan"
    },
    "shared": {
      "edit": "Ubah",
      "save": "Simpan",
      "cancel": "Batal",
      "archive": "Arsipkan",
      "archiveConfirm": "Konfirmasikan bahwa Anda ingin mengarsipkan data ini.",
      "noFolder": "Tanpa folder"
    },
    "items": {
      "title": "Item katalog",
      "listTitle": "Daftar item",
      "empty": "Item katalog tidak ditemukan.",
      "actions": {
        "create": "Buat item"
      },
      "stockRoles": {
        "stock_leaf": "Item stok",
        "recipe_required": "Konsumsi berdasarkan resep",
        "non_inventory": "Tanpa pencatatan stok"
      },
      "fields": {
        "name": "Nama",
        "sku": "SKU",
        "skuGenerating": "Sedang membuat…",
        "duplicateNameWarning": "Bahan dengan nama ini sudah ada di organisasi. Periksa SKU dan satuannya. Anda tetap dapat menyimpan.",
        "skuGeneratedHint": "Ditetapkan otomatis oleh penomor dan tidak dapat diubah setelah disimpan.",
        "skuGenerationError": "Tidak dapat memperoleh nomor. Klik \"Buat ulang\" untuk mencoba lagi.",
        "skuRegenerate": "Buat SKU baru",
        "kind": "Jenis",
        "status": "Status",
        "baseUnit": "Satuan",
        "baseUnitAddCustom": "Tambah satuan khusus",
        "baseUnitCustomPlaceholder": "Misalnya: baki",
        "baseUnitCreate": "Tambah satuan",
        "baseUnitCreateFailed": "Tidak dapat menambah satuan. Periksa kode dan coba lagi.",
        "baseUnitWeightGrams": "Berat satuan dasar dalam gram",
        "baseUnitWeightGramsHint": "Nilai referensi untuk berat batch resep. Tidak memengaruhi stok, entri buku stok, atau perhitungan biaya.",
        "baseUnitWeightGramsInvalid": "Masukkan angka positif dengan maksimal 6 angka desimal.",
        "preparationTag": "Tempat persiapan",
        "preparationTagHint": "Tag item katalog untuk perutean dapur: jika cocok dengan tempat persiapan dapur yang aktif, pesanan diarahkan ke dapur tersebut.",
        "preparationTagEmpty": "Belum dipilih",
        "stockRole": "Peran stok",
        "stockRoleHint": "Mengatur konsumsi stok langsung, penguraian resep, atau tanpa pergerakan stok.",
        "stockBaseUnit": "Satuan dasar stok",
        "stockBaseUnitHint": "Cloud menyimpan stok, jumlah buku stok, dan perhitungan biaya item ini dalam satuan ini.",
        "stockBaseUnitRequired": "Pilih satuan",
        "stockBaseUnitUnused": "Tidak digunakan untuk peran yang dipilih",
        "stockBaseUnitInvalid": "Satuan dasar stok aktif diperlukan untuk item stok.",
        "folder": "Folder",
        "accountingCategory": "Tag",
        "accountingCategoryCreate": "Tambah tag",
        "qrConfirmationEnabled": "Konfirmasi QR",
        "validityMode": "Mode masa berlaku",
        "validityExpiresAt": "Berlaku sampai",
        "validityModes": {
          "cash_session": "Sesi kas",
          "business_date": "Tanggal operasional",
          "absolute_date": "Tanggal tertentu"
        }
      }
    },
    "folders": {
      "title": "Folder katalog",
      "listTitle": "Daftar folder",
      "empty": "Folder tidak ditemukan.",
      "actions": {
        "create": "Buat folder"
      },
      "fields": {
        "name": "Nama",
        "parent": "Folder induk",
        "root": "Tingkat utama",
        "sortOrder": "Urutan tampilan",
        "status": "Status"
      }
    },
    "parameters": {
      "title": "Parameter folder",
      "listTitle": "Parameter folder",
      "empty": "Parameter folder tidak ditemukan.",
      "actions": {
        "create": "Buat parameter"
      },
      "fields": {
        "folder": "Folder",
        "selectFolder": "Pilih folder",
        "key": "Kunci parameter",
        "valueType": "Jenis nilai",
        "valueJson": "Nilai JSON",
        "status": "Status"
      }
    },
    "tags": {
      "title": "Tag katalog",
      "listTitle": "Daftar tag",
      "empty": "Tag tidak ditemukan.",
      "actions": {
        "create": "Buat tag"
      },
      "fields": {
        "name": "Nama",
        "code": "Kode",
        "status": "Status"
      }
    },
    "itemTags": {
      "title": "Tag item katalog",
      "commandOnly": "Tempat persiapan ditetapkan ke item katalog dan tetap sama ketika harga atau komposisi menu berubah.",
      "success": "Perintah berhasil dijalankan.",
      "actions": {
        "assign": "Tetapkan tag"
      },
      "fields": {
        "item": "Item katalog",
        "tag": "Tag",
        "selectItem": "Pilih item",
        "selectTag": "Pilih tag"
      },
      "tagBoundToSection": "Tag ditetapkan ke bagian"
    }
  },
  "catalogMenu": {
    "quarantineBadge": "Karantina K",
    "pageTitle": "Katalog",
    "pageDescriptionTenant": "Katalog seluruh tenant: folder, item, layanan.",
    "pageDescriptionRestaurant": "Katalog seluruh tenant; posisi menu terbuka dalam kartu item tanpa membatasi hasil ke restoran aktif.",
    "restaurantDisabledHint": "Tindakan khusus restoran tersembunyi atau tidak tersedia sampai Anda memilih restoran.",
    "archiveTitle": "Arsipkan data ini?",
    "archiveConfirm": "Konfirmasikan bahwa Anda ingin mengarsipkan data ini.",
    "toast": {
      "saved": "Perubahan disimpan",
      "archived": "Data diarsipkan"
    },
    "modes": {
      "catalog": "Hanya katalog",
      "menu": "Hanya menu"
    },
    "search": {
      "label": "Cari",
      "placeholder": "Cari berdasarkan nama, SKU, atau kategori"
    },
    "actions": {
      "new": "Baru",
      "newFolder": "Folder katalog",
      "newItem": "Item katalog",
      "assignTag": "Tetapkan tag",
      "newMenuCategory": "Kategori menu",
      "newMenuItem": "Item menu",
      "sell": "Tawarkan untuk dijual"
    },
    "context": {
      "open": "Buka detail",
      "bulkPriceChange": "Ubah harga massal"
    },
    "saleState": {
      "forSale": "Dijual"
    },
    "empty": {
      "catalogTitle": "Katalog kosong"
    },
    "menuTree": {
      "noCategory": "Tanpa kategori menu"
    },
    "tree": {
      "folders": "Folder katalog",
      "allItems": "Semua item",
      "menuCategories": "Kategori menu",
      "allMenuItems": "Semua item menu"
    },
    "table": {
      "saleState": "Penjualan"
    },
    "availability": {
      "title": "Ketersediaan",
      "always": "Selalu tersedia",
      "windowsHint": "Item hanya tersedia pada hari dan rentang waktu yang dipilih.",
      "addWindow": "Tambah rentang waktu",
      "window": "Rentang waktu",
      "removeWindow": "Hapus rentang waktu",
      "days": "Hari dalam minggu",
      "from": "Dari",
      "to": "Sampai",
      "unsupported": "Skema ketersediaan yang disimpan tidak didukung. Tambah rentang waktu untuk menggantinya dengan format saat ini.",
      "unsupportedShort": "Skema tidak didukung",
      "windowCount": "{count} rentang waktu",
      "dayLabels": {
        "mon": "Sen",
        "tue": "Sel",
        "wed": "Rab",
        "thu": "Kam",
        "fri": "Jum",
        "sat": "Sab",
        "sun": "Min"
      }
    },
    "detail": {
      "emptyTitle": "Pilih node",
      "emptyDescription": "Detail folder, item katalog, atau menu akan muncul di sini.",
      "selectRestaurantForMenu": "Pilih restoran untuk melihat penyesuaian menu atau menawarkan item untuk dijual."
    },
    "nodeKinds": {
      "catalog-folder": "Folder katalog",
      "catalog-item": "Item katalog",
      "menu-category": "Kategori menu",
      "menu-item": "Item menu"
    },
    "dialogTitles": {
      "createFolder": "Folder katalog baru",
      "editFolder": "Edit folder katalog",
      "createItem": "Item katalog baru",
      "editItem": "Edit item katalog",
      "createTag": "Tag baru",
      "editTag": "Ubah tag",
      "assignTag": "Tetapkan tag",
      "createMenuCategory": "Kategori menu baru",
      "editMenuCategory": "Edit kategori menu",
      "createMenuItem": "Item menu baru",
      "editMenuItem": "Edit item menu"
    },
    "workspace": {
      "tabs": {
        "card": "Kartu",
        "recipes": "Resep",
        "menuPositions": "Posisi menu"
      },
      "menuDescription": "Semua item menu tingkat restoran untuk item katalog ini.",
      "routingTagsTitle": "Perutean persiapan dan stok",
      "routingTagsDescription": "Tag item katalog menentukan bagian dapur, rute pencetakan, dan gudang untuk konsumsi. Tag tetap sama saat harga menu berubah.",
      "routingTagsEmpty": "Belum ada tempat persiapan yang ditetapkan.",
      "addToMenu": "Tambah ke menu",
      "restaurant": "Restoran",
      "selectRestaurant": "Pilih restoran",
      "noTaxProfile": "Tanpa profil pajak",
      "emptyTitle": "Item ini belum masuk menu",
      "emptyDescription": "Tambahkan ke satu atau beberapa restoran.",
      "noEligibleRestaurants": "Setiap restoran aktif sudah memiliki item menu untuk item katalog ini.",
      "resultSaved": "dibuat",
      "resultFailed": "gagal",
      "editMenuPosition": "Edit item menu",
      "saveCardFirst": "Simpan kartu item katalog terlebih dahulu.",
      "recipesDescription": "Semua versi resep untuk item ini secara kronologis.",
      "recipesCreateNew": "Kartu resep baru",
      "recipesEmptyTitle": "Belum ada kartu resep",
      "recipesEmptyDescription": "Buat dan tinjau kartu resep di bagian stok.",
      "recipesNoRestaurantTitle": "Pilih restoran",
      "recipesNoRestaurantDescription": "Kartu resep khusus untuk tiap restoran, sehingga riwayat tersedia setelah restoran dipilih."
    },
    "bulkChange": {
      "selectItem": "Pilih item untuk perubahan massal",
      "action": "Perubahan menu",
      "title": "Perubahan menu",
      "description": "Pilih restoran, atur harga dan status penjualan item katalog yang dipilih, serta satu rentang ketersediaan untuk seluruh dokumen. Mata uang mengikuti restoran dan tidak dapat diubah.",
      "priceLabel": "Harga",
      "activeLabel": "Dijual",
      "removeLine": "Hapus dari kelompok",
      "emptySelection": "Tidak ada item untuk restoran yang dipilih.",
      "selectRestaurantHint": "Pilih restoran untuk mengatur harga dan status item yang dipilih.",
      "restaurantRequired": "Pilih restoran untuk dokumen ini.",
      "submit": "Terapkan",
      "applied": "Menu diperbarui"
    }
  },
  "menu": {
    "items": {
      "title": "Item menu",
      "empty": "Item menu tidak ditemukan.",
      "actions": {
        "create": "Buat item"
      },
      "fields": {
        "catalogItem": "Item katalog",
        "selectCatalogItem": "Pilih item katalog",
        "category": "Kategori menu / folder",
        "menuCategory": "Kategori menu / folder",
        "tag": "Tag",
        "tagCreate": "Tambah tag",
        "tagHint": "Label item menu yang disimpan dalam snapshot baris pesanan. Perutean dapur diatur secara terpisah melalui kolom Tempat persiapan pada item katalog.",
        "tagCreateFailed": "Tidak dapat menambah tag. Periksa kode dan coba lagi.",
        "taxProfile": "Profil pajak",
        "name": "Nama",
        "price": "Harga",
        "currency": "Mata uang",
        "status": "Status",
        "runtimeStatus": "Status operasional",
        "station": "Kunci perutean stasiun",
        "availability": "Ketersediaan"
      },
      "runtimeStatuses": {
        "available": "tersedia",
        "unavailable": "tidak tersedia",
        "hidden": "tersembunyi"
      }
    },
    "categories": {
      "title": "Kategori menu",
      "commandOnly": "Pembuatan kategori didukung, tetapi halaman daftar dan pembaruan belum dikonfirmasi. Bagian ini hanya menyediakan formulir perintah.",
      "success": "Kategori dibuat.",
      "actions": {
        "create": "Buat kategori"
      },
      "fields": {
        "name": "Nama",
        "sortOrder": "Urutan"
      }
    }
  },
  "modifiers": {
    "pageTitle": "Modifier",
    "pageDescription": "Grup, pilihan, dan tautan menggunakan halaman data induk yang dikonfirmasi.",
    "blockedTitle": "Halaman modifier tidak tersedia",
    "blockedDescription": "Periksa ketersediaan endpoint modifier, menu, dan katalog.",
    "groups": {
      "title": "Grup modifier",
      "empty": "Grup modifier tidak ditemukan.",
      "actions": {
        "create": "Buat grup"
      },
      "fields": {
        "name": "Nama grup",
        "required": "Grup wajib",
        "minCount": "Minimum",
        "maxCount": "Maksimum"
      }
    },
    "options": {
      "title": "Pilihan modifier",
      "empty": "Pilihan modifier tidak ditemukan.",
      "actions": {
        "create": "Buat pilihan",
        "activate": "Aktifkan"
      },
      "fields": {
        "selectGroup": "Pilih grup",
        "name": "Nama pilihan",
        "priceMinor": "Harga dalam satuan terkecil"
      }
    },
    "bindings": {
      "title": "Tautan modifier",
      "empty": "Tautan tidak ditemukan.",
      "actions": {
        "create": "Buat tautan"
      },
      "fields": {
        "selectGroup": "Pilih grup",
        "selectTarget": "Pilih target"
      },
      "targetTypes": {
        "menu_item": "Item menu",
        "catalog_item": "Item katalog",
        "folder": "Folder",
        "tag": "Tag"
      }
    }
  },
  "pricing": {
    "pageTitle": "Harga, diskon, dan pajak",
    "pageDescription": "Diskon dan biaya tambahan adalah kebijakan harga. Pajak hanya berlaku untuk baris item menu dengan profil pajak yang dipilih.",
    "blockedTitle": "Halaman harga dan pajak tidak tersedia",
    "blockedDescription": "Periksa endpoint harga data induk dan restoran yang dipilih.",
    "tabs": {
      "policies": "Diskon dan biaya tambahan",
      "taxes": "Profil pajak"
    },
    "actions": {
      "close": "Tutup",
      "retry": "Coba muat lagi"
    },
    "assignment": {
      "fallbackContext": "Dalam mode Semua restoran, penetapan diubah untuk restoran cadangan",
      "selectedContext": "Penetapan diubah untuk restoran yang dipilih",
      "enabledFor": "Diaktifkan",
      "disabledFor": "Dinonaktifkan",
      "unavailable": "Tidak ada restoran yang tersedia untuk penetapan"
    },
    "toast": {
      "policyCreated": "Kebijakan dibuat.",
      "policyUpdated": "Kebijakan disimpan.",
      "reordered": "Urutan penerapan diperbarui.",
      "assignmentUpdated": "Penetapan restoran diperbarui.",
      "deliveryFeeUpdated": "Pengaturan biaya pengiriman disimpan.",
      "guestSettlementUpdated": "Mode diskon pembayaran tamu disimpan.",
      "deliveryOrderingUpdated": "Pengaturan pemesanan pengiriman disimpan.",
      "taxProfileCreated": "Profil pajak dibuat.",
      "taxRuleCreated": "Tarif pajak dibuat."
    },
    "guestSettlement": {
      "title": "Pembayaran tamu terpisah",
      "description": "Tamu dipindahkan beserta hidangannya ke pesanan terpisah dan membayar seperti biasa. Pengaturan ini menentukan perlakuan diskon tingkat pesanan.",
      "splitDiscounts": "Bagi diskon secara proporsional",
      "modeProportional": "Mode saat ini: diskon pesanan dibagi antara tamu dan pesanan awal.",
      "modeSourceKeeps": "Mode saat ini: diskon pesanan tetap pada pesanan awal.",
      "exampleProportional": "Aktif: hidangan senilai 1.000, diskon pesanan 100, hidangan tamu senilai 300 — tamu membayar 270, pesanan awal tersisa 630.",
      "exampleSourceKeeps": "Nonaktif: pada contoh yang sama tamu membayar 300 dan pesanan awal 600. Jika hidangan tersisa tidak dapat menanggung diskon, pemindahan ditolak. Pajak dihitung ulang dan selisih ditampilkan kepada staf sebelum konfirmasi.",
      "feesNote": "Dalam kedua mode, biaya dibagi berdasarkan hidangan dan tidak dikenakan dua kali.",
      "save": "Simpan"
    },
    "cancelReasons": {
      "title": "Alasan pembatalan pengiriman",
      "description": "Satu daftar untuk semua restoran. Alasan dipilih saat pesanan dibatalkan, ditolak atau ditandai bermasalah; alasan yang dihentikan tetap ada di riwayat. Keputusan penghapusan stok pada versi ini hanya tanda pada peristiwa: stok tidak dibalik otomatis.",
      "create": "Tambah alasan",
      "edit": "Ubah alasan “{name}”",
      "activate": "Aktifkan kembali “{name}”",
      "deactivate": "Hentikan “{name}”",
      "save": "Simpan",
      "cancel": "Batal",
      "close": "Tutup",
      "active": "Aktif",
      "inactive": "Tidak dipakai",
      "commentRequired": "Wajib",
      "emptyTitle": "Belum ada alasan",
      "emptyDescription": "Tambahkan alasan, jika tidak ruang kerja pengiriman tidak dapat membatalkan atau menolak pesanan.",
      "columns": {
        "name": "Nama",
        "code": "Kode",
        "stock": "Penghapusan",
        "comment": "Komentar",
        "status": "Status",
        "actions": "Tindakan"
      },
      "stock": {
        "no_write_off": "Jangan dihapus",
        "write_off": "Hapus sebagai kerugian",
        "ask": "Staf memutuskan"
      },
      "modal": {
        "createTitle": "Alasan pembatalan baru",
        "editTitle": "Alasan pembatalan"
      },
      "form": {
        "code": "Kode",
        "codeHint": "2–64 karakter: huruf latin kecil, angka, dan “_”. Tidak dapat diubah setelah dibuat.",
        "codeInvalid": "Kode diawali huruf dan hanya berisi huruf latin kecil, angka, dan “_”.",
        "sortOrder": "Urutan tampil",
        "nameRu": "Nama (Rusia)",
        "nameEn": "Nama (Inggris)",
        "nameId": "Nama (Bahasa Indonesia)",
        "stock": "Keputusan penghapusan",
        "stockHint": "“Staf memutuskan” meminta pilihan saat membatalkan.",
        "requiresComment": "Wajibkan komentar staf"
      }
    },
    "deliveryOrdering": {
      "title": "Pemesanan pengiriman dan ambil sendiri",
      "description": "Jadwal, mode, dan waktu persiapan diterbitkan ke server POS restoran. Server POS menentukan apakah pesanan tertentu diterima.",
      "enabled": "Terima pesanan",
      "paused": "Jeda pemesanan",
      "autoAccept": "Terima permintaan otomatis",
      "modes": "Mode:",
      "modeDelivery": "Pengiriman",
      "modePickup": "Ambil sendiri",
      "preparationMinutes": "Waktu persiapan ambil sendiri, menit",
      "notePreparation": "Persiapan dimulai selama waktu ini sebelum waktu siap yang dijanjikan. Perubahan tidak menggeser pesanan yang sudah diterima.",
      "noteAutoAccept": "Penerimaan otomatis hanya berlaku jika harga eksternal sepenuhnya cocok dengan perhitungan; jika tidak, manajer menyetujui permintaan.",
      "notePause": "Jeda menghentikan permintaan baru, termasuk prapesan, tetapi tidak membatalkan pesanan yang diterima.",
      "noteNight": "Rentang lintas tengah malam mengikuti hari mulainya: penutupan hari berikutnya tidak memotong bagian malamnya.",
      "weekly": "Jadwal mingguan",
      "noIntervals": "Belum ada rentang waktu yang diatur.",
      "weekday": "Hari",
      "start": "Mulai",
      "end": "Selesai",
      "remove": "Hapus",
      "addInterval": "Tambah rentang waktu",
      "exceptions": "Pengecualian tanggal",
      "date": "Tanggal",
      "closed": "Tutup sepanjang hari",
      "addException": "Tambah pengecualian",
      "save": "Simpan",
      "alerts": {
        "title": "Penyorotan antrean dan kelebihan beban dapur",
        "description": "Ambang dalam menit (0–1440). Kolom kosong menonaktifkan aturan: ruang kerja pengiriman tidak memakai nilai cadangan dan tidak menyorot pesanan menurut aturan ini.",
        "off": "Nonaktif",
        "fields": {
          "alert_intake_wait_warn_minutes": "Permintaan menunggu keputusan lebih lama dari, menit",
          "alert_release_late_minutes": "Saatnya memasak tetapi belum dirilis lebih lama dari, menit",
          "alert_prepare_warn_minutes": "Sisa waktu sebelum jam siap yang dijanjikan kurang dari, menit",
          "alert_courier_wait_warn_minutes": "Pengiriman siap menunggu kurir lebih lama dari, menit",
          "alert_pickup_wait_warn_minutes": "Ambil sendiri siap menunggu tamu lebih lama dari, menit",
          "alert_handover_overdue_grace_minutes": "Penyerahan terlambat setelah, menit dari waktu yang dijanjikan",
          "prep_override_max_extra_minutes": "Kelebihan beban dapur: tambahan waktu maksimum, menit",
          "prep_override_max_duration_minutes": "Kelebihan beban dapur: durasi maksimum, menit"
        }
      },
      "weekdays": {
        "1": "Senin",
        "2": "Selasa",
        "3": "Rabu",
        "4": "Kamis",
        "5": "Jumat",
        "6": "Sabtu",
        "7": "Minggu"
      },
      "issues": {
        "modesRequired": "Pilih setidaknya satu mode.",
        "preparationRequired": "Atur waktu persiapan.",
        "preparationRange": "Waktu persiapan harus bilangan bulat dari 0 sampai 1440 menit.",
        "intervalsRequired": "Tambah setidaknya satu rentang waktu mingguan.",
        "intervalInvalid": "Periksa rentang waktu: waktu mulai dan selesai harus berbeda.",
        "exceptionInvalid": "Periksa pengecualian: tanggal wajib dan unik, serta hari tutup tidak memiliki rentang waktu.",
        "alertRange": "Ambang antrean dan batas kelebihan beban harus bilangan bulat 0 sampai 1440 menit, atau kosong."
      }
    },
    "deliveryFee": {
      "title": "Biaya pengiriman",
      "description": "Diterapkan otomatis sekali hanya untuk pesanan pengiriman. Ambil sendiri dan pembayaran tamu terpisah tidak dikenai biaya ini.",
      "enabled": "Aktifkan biaya otomatis",
      "policy": "Kebijakan biaya yang diterbitkan",
      "selectPolicy": "Pilih kebijakan",
      "noPolicy": "Buat dan tetapkan kebijakan biaya yang diterbitkan ke restoran ini terlebih dahulu.",
      "save": "Simpan"
    },
    "policies": {
      "title": "Diskon dan biaya tambahan",
      "empty": "Diskon atau biaya tambahan tidak ditemukan.",
      "emptyDescription": "Buat kebijakan pertama tingkat tenant. Penetapan restoran diaktifkan secara terpisah.",
      "orderHint": "Kebijakan baru ditambahkan di akhir urutan bersama. Gunakan panah baris untuk mengubah urutan setelah menyimpan.",
      "kindImmutable": "Jenis kebijakan ditetapkan saat kebijakan dibuat.",
      "calculationModes": {
        "ordered": "Biaya tambahan biasa",
        "named_basis": "Biaya berdasarkan dasar yang dipilih"
      },
      "calculationBases": {
        "before_discounts_before_tax": "Harga tanpa pajak, sebelum diskon",
        "after_discounts_before_tax": "Harga tanpa pajak, setelah diskon",
        "before_discounts_after_tax": "Harga dengan pajak, sebelum diskon",
        "after_discounts_after_tax": "Harga dengan pajak, setelah diskon"
      },
      "feeTaxBehaviors": {
        "none": "Tanpa pajak atas biaya",
        "inherit_line_profile": "Gunakan profil pajak item"
      },
      "validation": {
        "duplicateIndex": "Urutan penerapan harus unik di antara aturan yang belum diarsipkan."
      },
      "actions": {
        "create": "Buat aturan",
        "edit": "Edit kebijakan",
        "moveUp": "Pindah ke atas",
        "moveDown": "Pindah ke bawah"
      },
      "kinds": {
        "discount": "Diskon",
        "surcharge": "Biaya tambahan"
      },
      "amountKinds": {
        "fixed": "Jumlah tetap",
        "percentage": "Persentase"
      },
      "scopes": {
        "line": "Baris",
        "order": "Urutan"
      },
      "labels": {
        "manual": "Penyesuaian manual"
      },
      "columns": {
        "order": "Urutan",
        "policy": "Kebijakan",
        "amount": "Nilai",
        "status": "Status",
        "assignment": "Penetapan"
      },
      "modal": {
        "createTitle": "Kebijakan diskon atau biaya tambahan baru",
        "editTitle": "Edit kebijakan"
      },
      "fields": {
        "name": "Nama",
        "kind": "Jenis kebijakan",
        "scope": "Cakupan",
        "amountKind": "Jenis jumlah",
        "amount": "Jumlah",
        "rate": "Tarif",
        "applicationIndex": "Urutan penerapan",
        "calculationMode": "Mode perhitungan",
        "calculationBasis": "Dasar biaya",
        "feeTaxBehavior": "Pajak atas biaya",
        "status": "Status"
      }
    },
    "taxPackage": {
      "title": "Pajak",
      "description": "Tarif pajak hanya berlaku untuk baris. Jika item menu tidak memiliki profil pajak, item itu tidak dikenai pajak.",
      "profilesTitle": "Profil",
      "success": "Pengaturan pajak disimpan.",
      "invalidJson": "Pengaturan pajak harus berupa daftar terstruktur.",
      "emptyLoaded": "Pengaturan pajak tidak ditemukan.",
      "actions": {
        "load": "Muat",
        "save": "Simpan",
        "createProfile": "Buat profil",
        "createRule": "Buat tarif",
        "assign": "Aktifkan untuk restoran",
        "enable": "Aktifkan",
        "disable": "Nonaktifkan"
      },
      "forms": {
        "profile": "Profil pajak",
        "rule": "Tarif pajak"
      },
      "modal": {
        "createProfileTitle": "Profil pajak baru",
        "createRuleTitle": "Tarif pajak baru"
      },
      "fields": {
        "nodeDeviceId": "ID perangkat node",
        "reason": "Alasan snapshot",
        "taxProfiles": "Profil pajak",
        "taxRules": "Tarif pajak",
        "serviceChargeRules": "Aturan biaya layanan",
        "profileName": "Nama profil",
        "taxExempt": "Bebas pajak",
        "ruleName": "Nama tarif",
        "ratePercent": "Tarif, %",
        "calculationMoment": "Dasar perhitungan",
        "currency": "Mata uang kebijakan",
        "currencyHelp": "Wajib untuk tarif tetap. Dipilih dari mata uang restoran dan tidak dapat diubah setelah dibuat. Kebijakan dengan mata uang tidak dapat ditetapkan ke restoran dengan mata uang berbeda.",
        "noCurrency": "Tanpa mata uang (hanya tarif persentase)",
        "kind": "Jenis tarif",
        "amountPerUnit": "Jumlah per satuan",
        "mode": "Pajak dalam harga",
        "modeHelp": "Mode tidak dapat diubah setelah tarif dibuat. Pajak yang termasuk harga dipisahkan darinya dan tidak meningkatkan total.",
        "priority": "Prioritas",
        "status": "Status"
      },
      "labels": {
        "taxExempt": "bebas pajak",
        "perUnit": "/ satuan",
        "currencyMismatch": "Mata uang kebijakan berbeda dari mata uang restoran: kebijakan tidak dapat ditetapkan ke restoran ini.",
        "fixedNeedsCurrency": "Tarif tetap hanya tersedia untuk kebijakan dengan mata uang.",
        "enabledForRestaurant": "Diaktifkan untuk restoran yang dipilih",
        "notEnabledForRestaurant": "Belum diaktifkan untuk restoran yang dipilih"
      },
      "kinds": {
        "percentage": "Persentase",
        "fixed": "Jumlah tetap per satuan"
      },
      "modes": {
        "exclusive": "Di luar harga",
        "inclusive": "Termasuk dalam harga"
      },
      "moments": {
        "before_discounts_surcharges": "Sebelum diskon dan biaya tambahan",
        "after_discounts_surcharges": "Setelah diskon dan biaya tambahan",
        "final_order_total": "Total akhir baris"
      },
      "emptyProfiles": "Belum ada profil pajak.",
      "emptyProfilesDescription": "Buat profil, lalu tambahkan satu atau beberapa tarif pajak.",
      "emptyRules": "Profil ini belum memiliki tarif.",
      "emptyRulesDescription": "Tambah tarif pajak ke profil yang dipilih."
    }
  },
  "technical": {
    "businessDayModes": {
      "standard": "Hari operasional standar",
      "twentyFourSeven": "Mode 24/7"
    },
    "measurementUnits": {
      "pc": "Buah (pc)",
      "pcs": "Buah (pcs)",
      "portion": "Porsi (portion)",
      "service": "Layanan (service)",
      "g": "Gram (g)",
      "kg": "Kilogram (kg)",
      "ml": "Mililiter (ml)",
      "l": "Liter (l)"
    }
  },
  "staff": {
    "pageTitle": "Peran dan karyawan",
    "pageDescription": "Peran dan karyawan POS Edge tingkat organisasi, dengan akses restoran melalui penetapan.",
    "blockedTitle": "Bagian staf tidak tersedia",
    "blockedDescription": "Peran, karyawan, atau restoran tidak dapat dimuat. Coba lagi.",
    "actions": {
      "retry": "Coba lagi"
    },
    "toast": {
      "employeeCreated": "Karyawan dibuat",
      "employeeUpdated": "Karyawan diperbarui",
      "cloudCredentialsUpdated": "Kredensial Cloud diperbarui",
      "employeeSuspended": "Karyawan dinonaktifkan sementara",
      "employeeActivated": "Karyawan diaktifkan",
      "employeeRestored": "Karyawan dipulihkan dari arsip",
      "employeeArchived": "Karyawan diarsipkan",
      "roleAssigned": "Peran ditetapkan",
      "pinRotated": "PIN diperbarui",
      "roleCreated": "Peran dibuat",
      "roleUpdated": "Peran diperbarui",
      "roleArchived": "Peran diarsipkan"
    },
    "common": {
      "yes": "ya",
      "no": "tidak",
      "cancel": "Batal",
      "save": "Simpan"
    },
    "tabs": {
      "employees": "Karyawan",
      "roles": "Peran dan hak akses"
    },
    "summary": {
      "activeEmployees": "Karyawan aktif",
      "suspendedEmployees": "Dinonaktifkan sementara",
      "pinConfigured": "PIN diatur",
      "activeRoles": "Peran aktif"
    },
    "roles": {
      "title": "Peran",
      "description": "Buka grup untuk melihat izin individual. Sel terisi berarti peran memiliki izin tersebut.",
      "empty": "Peran tidak ditemukan.",
      "emptyTitle": "Belum ada peran",
      "createTitle": "Peran baru",
      "permissionCount": "Jumlah izin",
      "overview": {
        "permissionGroup": "Grup izin",
        "fullAccess": "Akses penuh",
        "employeesShort": "staf"
      },
      "matrix": {
        "name": "Nama",
        "employeeRows": "Karyawan dengan izin yang diwariskan",
        "dictionary": "Kode / nama",
        "searchLabel": "Cari izin",
        "searchPlaceholder": "Kode, nama, atau ID izin",
        "noMatches": "Izin tidak ditemukan"
      },
      "actions": {
        "create": "Buat peran",
        "archive": "Arsipkan peran",
        "rename": "Ubah nama peran",
        "saveName": "Simpan peran",
        "cancelRename": "Batalkan perubahan peran",
        "expandGroup": "Perluas grup",
        "collapseGroup": "Ciutkan grup",
        "grantPermission": "Berikan izin",
        "revokePermission": "Cabut izin"
      },
      "fields": {
        "profile": "Profil peran",
        "customProfile": "Konfigurasi khusus",
        "name": "Nama peran",
        "active": "Peran aktif",
        "permissions": "Izin peran"
      },
      "confirm": {
        "archiveTitle": "Arsipkan peran?",
        "archiveDescription": "Peran tidak lagi tersedia untuk penetapan baru. Tetapkan ulang karyawan saat ini secara terpisah."
      },
      "status": {
        "active": "Aktif",
        "archived": "Diarsipkan"
      }
    },
    "employees": {
      "title": "Karyawan",
      "description": "PIN hanya dikirim dalam perintah pembuatan dan penggantian. UI hanya menampilkan status konfigurasi dan versi kredensial.",
      "createTitle": "Daftarkan karyawan",
      "createDescription": "Buat data karyawan dengan peran. Akses terminal dan Backoffice dapat diatur sekarang atau nanti.",
      "editTitle": "Edit karyawan",
      "editDescription": "Ubah nama, peran, atau akses restoran tanpa menampilkan data kredensial.",
      "empty": "Karyawan tidak ditemukan.",
      "emptyTitle": "Belum ada karyawan",
      "filteredEmptyTitle": "Tidak ada hasil yang cocok",
      "filteredEmptyDescription": "Hapus filter atau pencarian, atau pilih peran lain.",
      "pinConfigured": "PIN",
      "pinReady": "Diatur",
      "pinMissing": "Belum diatur",
      "pinVersion": "Versi PIN",
      "updatedAt": "Diperbarui",
      "snapshotTitle": "Matriks izin karyawan",
      "snapshotDescription": "Snapshot diwariskan dari peran dan hanya untuk dibaca. Penyesuaian khusus karyawan tidak didukung.",
      "permissionCount": "Izin aktif",
      "memberships": "Akses restoran",
      "allRestaurants": "Semua restoran",
      "restaurantsCount": "restoran",
      "noRestaurants": "Restoran aktif tidak ditemukan.",
      "organizationScope": "organization.manage otomatis memberikan akses ke semua restoran saat ini dan mendatang.",
      "searchLabel": "Cari karyawan",
      "searchPlaceholder": "Cari berdasarkan nama, peran, atau ID",
      "noActiveRoles": "Buat atau aktifkan peran terlebih dahulu.",
      "pinHelp": "PIN hanya dikirim bersama perintah pembuatan dan tidak pernah ditampilkan setelah dikirim.",
      edgeSyncHelp: "Perubahan karyawan dikirim ke Edge secara otomatis. Sebelum masuk dengan PIN, periksa apakah konfigurasi sudah dipublikasikan dan diterapkan pada Edge yang dituju.",
      "pinOptionalHelp": "Opsional. Tanpa PIN, karyawan tidak dapat masuk di Edge; atur nanti saat mengedit.",
      "rotatePinHelp": "Biarkan kosong untuk mempertahankan PIN saat ini. Untuk karyawan tanpa PIN, tindakan ini mengatur PIN pertama.",
      "cloudCredentialsHelp": "Isi nama pengguna dan kata sandi bersamaan untuk menetapkan atau mengganti akses Cloud.",
      "cloudCredentialsTitle": "Akses Backoffice (opsional)",
      "cloudCredentialsOptionalHelp": "Atur nama pengguna dan kata sandi bersamaan. Biarkan keduanya kosong untuk mengatur akses nanti saat mengedit.",
      "permissionsShort": "izin",
      "permissionNotice": "Karyawan mewarisi izin POS Edge dari peran yang ditetapkan. RBAC operator Cloud terpisah.",
      "sidecarTitle": "Batas keamanan",
      "sidecarDescription": "Layar ini mengelola izin POS Edge. Layar ini bukan batas otorisasi Cloud produksi dan tidak pernah menampilkan PIN, hash, atau muatan mentah.",
      "filters": {
        "allStatuses": "Semua status",
        "allRoles": "Semua peran",
        "statusLabel": "Filter menurut status",
        "roleLabel": "Filter menurut peran"
      },
      "summary": {
        "statusCard": "Status siklus hidup",
        "total": "Karyawan",
        "pinReady": "PIN siap"
      },
      "actions": {
        "title": "Tindakan",
        "new": "Karyawan baru",
        "create": "Buat karyawan",
        "edit": "Edit karyawan",
        "activate": "Aktifkan",
        "restore": "Pulihkan",
        "suspend": "Nonaktifkan sementara",
        "archive": "Arsipkan karyawan",
        "assignRole": "Tetapkan peran",
        "rotatePin": "Ganti PIN",
        "setPin": "Atur PIN",
        "showSnapshot": "Tampilkan izin",
        "hideSnapshot": "Sembunyikan izin"
      },
      "fields": {
        "name": "Nama",
        "login": "Nama pengguna Cloud",
        "password": "Kata sandi Cloud",
        "role": "Peran",
        "selectRole": "Pilih peran",
        "pin": "PIN",
        "status": "Status",
        "rotatePin": "PIN baru",
        "setPin": "PIN terminal",
        "telegramLogin": "Nama pengguna Telegram"
      },
      "telegramLoginPlaceholder": "@username atau chat_id",
      "telegramLoginHelp": "chat_id bot atau @username untuk laporan penutupan sesi kas. chat_id numerik lebih disarankan.",
      "validation": {
        "cloudCredentials": "Masukkan nama pengguna Cloud dan kata sandi minimal 8 karakter."
      },
      "confirm": {
        "suspendTitle": "Nonaktifkan karyawan sementara?",
        "suspendDescription": "Karyawan kehilangan akses pada pemeriksaan status berikutnya dan dapat diaktifkan kembali nanti.",
        "archiveTitle": "Arsipkan karyawan?",
        "archiveDescription": "Karyawan tidak lagi dapat masuk. Riwayat yang ada dipertahankan."
      },
      "status": {
        "active": "Aktif",
        "suspended": "Dinonaktifkan sementara",
        "archived": "Diarsipkan"
      }
    },
    "roleProfiles": {
      "cashier": "Kasir",
      "senior_cashier": "Kasir senior",
      "waiter": "Pramusaji",
      "manager": "Manajer",
      "general_manager": "Manajer umum",
      "kitchen": "Dapur",
      "hostess": "Penerima tamu",
      "checker": "Pemeriksa pintu masuk",
      "support_admin": "Admin dukungan"
    },
    "permissions": {
      "groups": {
        "organization": "Organisasi",
        "cloud": "Cloud",
        "shift": "Shift karyawan",
        "cash": "Sesi kas",
        "sales": "Penjualan dan pesanan",
        "delivery": "Pengiriman dan ambil sendiri",
        "pricing": "Penetapan harga",
        "payments": "Tagihan awal, pembayaran, dan nota",
        "print": "Pencetakan dan pengaturan Edge",
        "checker": "Pemeriksaan tiket",
        "kitchen": "Dapur dan stok",
        "sync": "Operasi sinkronisasi"
      },
      "items": {
        "organizationManage": "Kelola seluruh organisasi",
        "organizationIntegrations": "Kelola koneksi eksternal",
        "cloudTemplatesManage": "Kelola templat struk Cloud",
        "cloudEdgeDevicesManage": "Pasangkan dan tetapkan perangkat Edge",
        "cloudEmployeePasswordsManage": "Ubah kata sandi karyawan",
        "cloudEmployeesRestore": "Pulihkan karyawan dari arsip",
        "cloudInventoryView": "Lihat dokumen stok",
        "cloudInventoryCapture": "Buat dokumen stok",
        "cloudInventoryApprove": "Setujui dokumen stok",
        "cloudInventoryPost": "Bukukan dokumen stok",
        "cloudInventoryUnpost": "Batalkan pembukuan dokumen stok",
        "cloudInventoryDelete": "Hapus dokumen stok",
        "cloudInventoryWarehousesManage": "Kelola gudang",
        "guestsRead": "Lihat profil tamu",
        "guestsWrite": "Edit profil tamu",
        "employeeShiftOpen": "Buka shift karyawan",
        "employeeShiftClose": "Tutup shift karyawan",
        "employeeShiftViewCurrent": "Lihat shift karyawan saat ini",
        "employeeShiftRecent": "Lihat shift karyawan terbaru",
        "cashSessionOpen": "Buka sesi kas",
        "cashSessionClose": "Tutup sesi kas",
        "cashSessionViewCurrent": "Lihat sesi kas saat ini",
        "cashDrawerEvent": "Catat peristiwa laci kas",
        "shiftSummaryView": "Lihat ringkasan shift",
        "catalogView": "Lihat katalog",
        "floorView": "Lihat denah",
        "menuView": "Lihat menu",
        "orderCreate": "Buat pesanan",
        "orderView": "Lihat pesanan",
        "posGuestsView": "Lihat tamu di POS",
        "posGuestsManage": "Kelola tamu di POS",
        "posGuestsTransfer": "Pindahkan tamu ke tagihan terpisah",
        "posDeliveryCreate": "Buat pesanan pengiriman dan ambil sendiri",
        "posDeliveryPrepOverride": "Tambahan persiapan manual",
        "posDeliveryManage": "Terima permintaan pengiriman dan kelola pemenuhan",
        "posDeliveryPriceApprove": "Setujui harga pengiriman eksternal",
        "posExternalPaymentConfirm": "Konfirmasi pembayaran eksternal dengan alasan",
        "orderAddLine": "Tambah baris pesanan",
        "orderChangeQuantity": "Ubah jumlah",
        "orderVoidLine": "Batalkan baris pesanan",
        "orderClose": "Tutup pesanan",
        "pricingView": "Lihat harga",
        "pricingDiscountApply": "Terapkan diskon",
        "pricingSurchargeApply": "Terapkan biaya tambahan",
        "precheckIssue": "Buat penyelesaian pembayaran",
        "precheckView": "Lihat tagihan awal",
        "precheckReprint": "Cetak ulang tagihan awal",
        "precheckCancelRequest": "Minta pembatalan tagihan awal",
        "precheckCancel": "Batalkan penyelesaian pembayaran",
        "paymentCash": "Terima pembayaran tunai",
        "paymentCardManual": "Terima pembayaran kartu manual",
        "paymentOther": "Terima pembayaran lain",
        "paymentRefund": "Kembalikan pembayaran",
        "checkView": "Lihat nota",
        "checkReprint": "Cetak ulang nota",
        "printStatus": "Lihat antrean cetak",
        "printRetry": "Coba cetak lagi",
        "printRoutingView": "Lihat perutean cetak",
        "printRoutingManage": "Kelola perutean cetak",
        "orderCancelUnconfirmed": "Batalkan pesanan tanpa konfirmasi cetak",
        "checkerUse": "Periksa dan gunakan tiket",
        "kitchenView": "Lihat layar dapur",
        "kitchenStatusChange": "Ubah status dapur",
        "kitchenCatalogView": "Lihat katalog dapur",
        "kitchenRecipeView": "Lihat resep",
        "kitchenRecipeSuggest": "Usulkan perubahan resep",
        "kitchenCatalogSuggest": "Usulkan perubahan katalog",
        "kitchenStockReceipt": "Catat penerimaan stok",
        "kitchenStockInventoryCount": "Catat penghitungan stok",
        "kitchenStockWriteOff": "Catat penghapusan stok",
        "kitchenStockTransfer": "Catat pemindahan gudang",
        "kitchenProductionComplete": "Selesaikan produksi",
        "kitchenStopListView": "Lihat daftar penghentian penjualan",
        "kitchenStopListUpdate": "Perbarui daftar penghentian penjualan",
        "syncView": "Lihat status sinkronisasi",
        "syncRetryFailed": "Coba ulang sinkronisasi gagal",
        "syncGapView": "Lihat celah sinkronisasi",
        "syncGapDiagnose": "Buat diagnostik celah",
        "syncGapResolve": "Tutup celah sinkronisasi"
      }
    }
  },
  "licenses": {
    "pageTitle": "Lisensi",
    "noModulesTitle": "Tidak ada kemampuan yang tersedia",
    "unavailableTitle": "Ketersediaan belum dikonfirmasi",
    "retryDescription": "Muat ulang untuk memeriksa ketersediaan.",
    "pageDescription": "Snapshot terbaru Server Lisensi eksternal menentukan visibilitas bagian berlisensi Cloud dan POS Edge.",
    "emptyTitle": "Snapshot lisensi tidak ditemukan",
    "emptyDescription": "Periksa Server Lisensi, konfigurasi tenant/server, dan ketersediaan endpoint /license/entitlements.",
    "active": "Aktif",
    "notActive": "Tidak tersedia",
    "enabled": "Diaktifkan",
    "disabled": "Dinonaktifkan",
    "refreshCooldown": "Coba lagi setelah",
    "fields": {
      "tenant": "ID tenant",
      "server": "ID server",
      "status": "Status",
      "version": "Versi",
      "modules": "Modul",
      "issuedAt": "Diterbitkan",
      "expiresAt": "Kedaluwarsa"
    },
    "modules": {
      "cloudSubscription": "Backoffice Cloud dan pertukaran data",
      "tableMode": "Denah ruang dan meja",
      "kitchenMode": "Dapur dan stok",
      "waiterSpace": "Akses pramusaji",
      "telegramWorker": "Laporan Telegram",
      "guests": "Tamu",
      "delivery": "Pengiriman dan ambil sendiri",
      "ticketMode": "Tiket dan validasi"
    }
  },
  "floor": {
    "pageTitle": "Denah ruang",
    "pageDescription": "Buat denah ruang dan simpan posisi meja dengan tombol Simpan.",
    "blockedTitle": "Halaman denah tidak tersedia",
    "blockedDescription": "Periksa ketersediaan endpoint data induk denah dan restoran yang dipilih.",
    "shared": {
      "status": "Status",
      "archiveConfirm": "Data tidak lagi tersedia untuk operasi baru. Riwayat tetap disimpan."
    },
    "floorPlans": {
      sections: "Bagian denah",
      sectionsHint: "Pilih setidaknya satu bagian. Bagian teknis disembunyikan; pindahkan bagian yang terpakai melalui editor bagian.",
      sectionOccupied: "Di “{name}”",
      moveHint: "Pemindahan bagian mempertahankan persentase posisi meja. Periksa posisi meja pada denah baru.",

      "title": "Denah ruang",
      "description": "Denah ruang dibuat, diperbarui, dan diarsipkan melalui operasi API yang tersedia.",
      "empty": "Denah ruang tidak ditemukan.",
      "actions": {
        "create": "Buat denah ruang"
      },
      "fields": {
        "name": "Nama denah ruang"
      }
    },
    "tables": {
      "title": "Meja",
      "description": "Setiap meja ditetapkan ke denah ruang yang dimuat; alur manajer tidak memerlukan entri UUID manual.",
      "empty": "Meja tidak ditemukan.",
      "noFloorPlans": "Buat denah ruang aktif terlebih dahulu.",
      "noSections": "Buat bagian ruangan aktif terlebih dahulu.",
      "noFloorPlan": "Tanpa denah ruang",
      "actions": {
        "create": "Buat meja"
      , edit: "Edit meja", reread: "Muat ulang denah", },
      "fields": {
        "floorPlan": "Denah ruang",
        "selectFloorPlan": "Pilih denah ruang",
        "section": "Bagian",
        "selectSection": "Pilih bagian",
        "name": "Nama meja",
        "seats": "Jumlah kursi"
      }
    , layoutReview: "Data diperbarui. Periksa posisi meja dan simpan perubahan.",
    pendingLayouts: "Meja diubah: {count}", },
    "preview": {
      "title": "Pratinjau denah",
      "description": "Pratinjau mengelompokkan meja per denah ruang dan menampilkan kesiapan tanpa menyimpan koordinat.",
      "empty": "Pratinjau muncul setelah denah ruang dibuat.",
      "noTables": "Belum ada meja di denah ruang ini."
    }
  },
  "sections": {
    "blocked": "Bagian ini tersedia setelah restoran dipilih dan kontrak backend dikonfirmasi."
  },
  "ui": {
    "loading": "Memuat data...",
    "retry": "Coba lagi",
    "noDataTitle": "Belum ada data",
    "noDataBody": "Data muncul setelah API terhubung dan berhasil merespons."
  },
  "errors": {
    role: { versionConflict: "Peran telah berubah. Muat ulang daftar sebelum mengedit lagi." },
    platformAccess: {"invalidRequest": "Permintaan akses platform tidak valid.", "unavailable": "Akses platform tidak tersedia. Coba buka Cloud lagi dari platform.", "denied": "Sesi Cloud saat ini tidak dapat melakukan tindakan ini. Masuk dengan kredensial karyawan biasa.", "notFound": "Permintaan atau hubungan tidak tersedia atau telah kedaluwarsa.", "conflict": "Permintaan atau hubungan karyawan berubah. Segarkan akses."},
    sectionPreparationPlaceInUse: "Tempat persiapan ini sudah terhubung ke bagian lain, termasuk draf. Pilih tempat lain atau buka bagian yang ada.",
    menuTaxProfileUnavailable: "Profil pajak item menu tidak tersedia untuk restoran ini. Tetapkan profil yang diterbitkan dengan mata uang yang sesuai atau ubah referensi item sebelum menerbitkan.",
    taxProfileInUse: "Profil pajak ini digunakan oleh item menu. Ubah referensi item yang tercantum sebelum menonaktifkan profil atau penetapannya.",
    taxProfiles: "Profil pajak",
    taxMenuItems: "Item menu",
    sectionOwner: "Pemilik hubungan",
    floorPlanSectionsRequired: "Denah harus memiliki setidaknya satu bagian. Pilih bagian ruangan.",
    floorPlanSectionInUse: "Bagian sudah berada di denah lain. Pindahkan melalui editor bagian atau pilih bagian yang tersedia.",
    floorPlanSectionInvalid: "Hanya bagian ruangan non-default restoran ini yang dapat masuk ke denah. Periksa pilihan.",
    "salesPointFieldsRequired": "Isi nama titik penjualan dan kategori analitik.",
    "salesPointTableInvalid": "Meja default tidak tersedia. Pilih meja aktif di bagian aktif restoran ini.",
    "salesPointEdgeUnassigned": "Terminal belum ditetapkan ke restoran ini. Hubungkan melalui Perangkat lalu pilih kembali.",
    "salesPointEdgeInUse": "Terminal sudah melayani titik penjualan aktif. Pilih terminal lain atau edit titik penjualan yang ada.",
    "salesPointLastActive": "Titik penjualan aktif terakhir tidak dapat dinonaktifkan. Buat titik lain terlebih dahulu.",
    "salesPointOpenCashSession": "Titik penjualan ini memiliki sesi kas terbuka. Tutup sesi pada terminal saat ini sebelum mengubah penetapan atau menonaktifkannya.",
    sectionWarehouseRequired: "Pilih gudang untuk pengurangan stok, lalu aktifkan dapur. Draf dapat disimpan tanpa gudang.",
    warehouseDefaultUnsetForbidden: "Restoran harus memiliki gudang utama. Jadikan gudang aktif lain sebagai gudang utama.",
    warehouseFirstMustBeDefault: "Gudang pertama restoran harus menjadi gudang utama. Aktifkan “Gudang utama”.",
    warehouseInactiveCannotBeDefault: "Gudang tidak aktif tidak dapat menjadi gudang utama. Aktifkan gudang terlebih dahulu.",
    warehouseDefaultChanged: "Operator lain sudah mengubah gudang utama. Muat ulang daftar sebelum mencoba lagi.",
    supportDetails: "Detail untuk dukungan",
    supportCode: "Kode dukungan",
    supportCopy: "Salin kode dukungan",
    supportCopied: "Kode dukungan disalin.",
    supportCopyFailed: "Tidak dapat menyalin. Pilih dan salin kode dukungan secara manual.",
    warehouseCreateApplicationFailed: "Gudang tidak dapat dibuat karena kesalahan aplikasi. Data yang dimasukkan tetap tersimpan di formulir. Hubungi dukungan.",
    mutationResultUnknown: "Hasil tidak dapat diperoleh. Data yang dimasukkan tetap tersimpan. Periksa daftar sebelum mencoba lagi.",
    sectionCreatedWarehouseAssignmentFailed: "Dapur telah dibuat, tetapi gudang belum ditetapkan. Data tetap tersimpan. Periksa gudang yang dipilih dan ulangi penetapan.",
    sectionSavedWarehouseAssignmentFailed: "Dapur telah disimpan, tetapi gudang belum ditetapkan. Data tetap tersimpan. Periksa gudang yang dipilih dan ulangi penetapan.",
    sectionWarehouseAssignmentUnknown: "Dapur telah disimpan, tetapi hasil penetapan gudang belum diketahui. Data tetap tersimpan. Periksa daftar sebelum mencoba lagi.",

    floorLayoutConflict: "Operator lain mengubah tata letak meja. Muat ulang sebelum menyimpan.",
    modifierRevisionConflict: "Operator lain mengubah penetapan atau harga ini. Muat ulang sebelum menyimpan.",

    "auth": { "accessDenied": "Akses ditolak. Periksa izin Anda dan restoran yang dipilih." },
    "currencyInUse": "Mata uang ini digunakan oleh data saat ini atau riwayat.",
    "restaurantCurrencyImmutable": "Mata uang restoran ditetapkan saat pembuatan dan tidak dapat diubah.",
    "restaurantLimitReached": "Server sudah memiliki 50 restoran aktif. Arsipkan restoran sebelum membuat atau memulihkan restoran lain.",
    "restaurantCountryRequired": "Masukkan kode negara ISO dua huruf.",
    "restaurantTimezoneNotInCatalog": "Pilih zona waktu dari direktori.",
    "delivery": {
      "external_order": {
        "external_order_unauthenticated": "Sesi Anda berakhir. Masuk kembali.",
        "external_order_scope_denied": "Anda tidak memiliki izin melihat pesanan eksternal.",
        "external_order_not_found": "Pesanan eksternal tidak ditemukan di restoran ini.",
        "external_order_invalid_cursor": "Halaman pesanan eksternal ini tidak tersedia. Perbarui daftar.",
        "external_order_unavailable": "Pesanan eksternal sementara tidak tersedia."
      },
      "manual_order": {
        "manual_order_unauthenticated": "Sesi Anda berakhir. Masuk kembali.",
        "manual_order_scope_denied": "Anda tidak memiliki izin melihat pesanan manual.",
        "manual_order_not_found": "Pesanan manual tidak ditemukan di restoran ini.",
        "manual_order_invalid_cursor": "Halaman pesanan ini tidak tersedia. Perbarui daftar.",
        "manual_order_unavailable": "Pesanan manual sementara tidak tersedia."
      },
      "assignment": {
        "assignment_unauthenticated": "Sesi Anda berakhir. Masuk kembali.",
        "assignment_scope_denied": "Anda tidak memiliki izin menetapkan Edge pengiriman.",
        "assignment_not_found": "Restoran aktif tidak ditemukan.",
        "assignment_conflict": "Penetapan berubah atau Edge tidak tersedia. Perbarui statusnya.",
        "assignment_invalid": "Parameter penetapan tidak valid.",
        "assignment_payload_too_large": "Permintaan penetapan terlalu besar.",
        "assignment_unavailable": "Penetapan Edge pengiriman sementara tidak tersedia."
      }
    },
    "catalog": {
      "import": {
        "operator_unauthenticated": "Karyawan harus masuk.",
        "scope_denied": "Anda tidak dapat meninjau impor ini.",
        "resource_not_found": "Impor tidak ditemukan untuk restoran ini.",
        "invalid_payload": "Periksa tautan dan kolom yang dipilih.",
        "revision_conflict": "Draf atau menu berubah. Perbarui data.",
        "import_review_blocked": "Publikasi terhalang oleh masalah yang belum diselesaikan.",
        "import_unavailable": "Peninjauan impor sementara tidak tersedia."
      }
    },
    "integrations": {
      "revision_conflict": "Pengaturan callback berubah. Perbarui data.",
      "invalid_payload": "Periksa alamat callback dan kunci penandatanganan.",
      "resource_not_found": "Integrasi tidak ditemukan.",
      "license_entitlement_required": "Langganan Cloud tidak tersedia.",
      "scope_denied": "Anda tidak dapat mengatur integrasi ini.",
      "ingress_unavailable": "Pengaturan integrasi sementara tidak tersedia."
    },
    "unknown": "Terjadi kesalahan tak terduga.",
    "validation": "Data permintaan tidak lolos validasi.",
    "notFound": "Sumber daya yang diminta tidak ditemukan.",
    "conflict": "Konflik status. Perbarui data dan coba lagi.",
    "rateLimited": "Terlalu banyak permintaan. Coba lagi nanti.",
    "server": "Layanan sementara tidak tersedia. Coba lagi nanti.",
    "detailRedacted": "[disembunyikan demi keamanan]",
    "network": {
      "unavailable": "Koneksi jaringan tidak tersedia.",
      "timeout": "Waktu tunggu respons server habis."
    },
    "response": {
      "invalid": "Layanan mengembalikan format respons yang tidak diharapkan."
    },
    "recipe": {
      "draftConflict": "Draf berubah di jendela lain. Muat ulang versi dan coba lagi.",
      "workingVersionExists": "Item sudah memiliki versi resep kerja.",
      "activeVersionChanged": "Versi berlaku berubah. Muat ulang data dan coba lagi.",
      "cycle": "Siklus terdeteksi: resep merujuk dirinya sendiri melalui item setengah jadi bertingkat.",
      "componentDuplicate": "Komponen tercantum dua kali.",
      "componentForbidden": "Komponen atau baris komposisi tidak diizinkan.",
      "versionMissing": "Versi resep tidak ditemukan.",
      "yieldInvalid": "Hasil resep tidak valid.",
      "yieldUnitMismatch": "Satuan hasil resep harus sama dengan satuan item.",
      "unitConversionMissing": "Tidak ada aturan konversi satuan untuk item ini.",
      "costBasisMissing": "Biaya hanya sebagian: beberapa item stok belum memiliki penilaian.",
      "reviewStateConflict": "Versi sudah berada dalam status peninjauan berbeda.",
      "effectiveDateRequired": "Tanggal operasional berlaku belum ditetapkan.",
      "effectiveDateFuture": "Tanggal berlaku di masa depan tidak didukung.",
      "replayEnqueueFailed": "Tidak dapat mengantrekan perhitungan ulang stok. Coba lagi nanti.",
      "nestedVersionMissing": "Item setengah jadi bertingkat belum memiliki versi yang berlaku pada tanggal operasional yang dipilih.",
      "explosionUnavailable": "Penguraian sementara tidak tersedia: komposisi disimpan, biaya belum dihitung.",
      "validation": "Data resep tidak lolos validasi."
    },
    "license": {
      "unavailable": "Server Lisensi tidak tersedia, status tersimpan digunakan.",
      "authRejected": "Server Lisensi menolak kunci akses Cloud ini. Hubungi administrator server.",
      "refreshRateLimited": "Lisensi dapat diperbarui maksimal sekali per menit.",
      "entitlementRequired": "Bagian ini tidak termasuk dalam lisensi saat ini."
    },
    "employee": {
      "restoreForbidden": "Anda tidak memiliki izin memulihkan karyawan ini dari arsip.",
      "validation": "Data karyawan tidak lolos validasi."
    }
  },
  "printers": {
    "conflicts": {
      "title": "Konflik pengaturan printer",
      "revisions": "Edge mengedit revisi {{base}}, sementara Cloud sudah pada revisi {{cloud}}.",
      "chooseCloud": "Pilih Cloud",
      "chooseEdge": "Pilih Edge",
      "explicitMerge": "Simpan penggabungan eksplisit",
      "resolved": "Konflik diselesaikan"
    },
    "pageTitle": "Printer restoran",
    "pageDescription": "Printer ESC/POS milik Cloud untuk restoran yang dipilih. Perubahan dikirim otomatis ke Edge melalui aliran printer mastersync.",
    "close": "Tutup",
    "errorRequired": "Kolom ini wajib diisi",
    "columns": {
      "name": "Nama",
      "connection": "Koneksi",
      "documentTypes": "Dokumen",
      "status": "Status"
    },
    "listTitle": "Printer",
    "editorTitle": "Printer",
    "newPrinter": "Printer baru",
    "savePrinter": "Simpan",
    "deactivate": "Nonaktifkan",
    "empty": "Printer tidak ditemukan",
    "selectPrompt": "Pilih printer untuk diedit",
    "activeBadge": "aktif",
    "inactiveBadge": "dinonaktifkan",
    "saved": "Printer disimpan",
    "deactivated": "Printer dinonaktifkan",
    "errorSave": "Tidak dapat menyimpan printer",
    "restaurantRequiredTitle": "Pilih restoran",
    "restaurantRequiredBody": "Printer milik restoran. Pilih restoran pada bilah samping.",
    "confirmDeactivateTitle": "Nonaktifkan printer ini?",
    "confirmDeactivateBody": "Printer berhenti menerima tugas cetak. Tindakan ini tidak dapat dibatalkan — Anda perlu membuat printer kembali.",
    "form": {
      "name": "Nama printer",
      "type": "Jenis koneksi",
      "address": "Alamat (IP atau jalur perangkat)",
      "port": "Port (TCP)",
      "documentTypes": "Jenis dokumen",
      "codepage": "Pengodean",
      "cpl": "Karakter per baris (CPL)",
      "paperCutType": "Jenis pemotongan"
    },
    "types": {
      "tcp": "TCP/IP",
      "usb": "USB"
    },
    "codepages": {
      "default": "CP437 (bawaan)",
      "cp437": "CP437 (AS/Eropa Barat)",
      "cp866": "CP866 (Sirilik)"
    },
    "paperCuts": {
      "partial": "Sebagian",
      "full": "Penuh"
    },
    "documentTypes": {
      "precheck": "Tagihan awal",
      "check_nonfiscal": "Nota nonfiskal",
      "ticket": "Tiket",
      "kitchen_service": "Pesanan dapur",
      "report": "Laporan",
      "cash_in_out": "Kas masuk/keluar",
      "acceptance": "Penerimaan"
    }
  },
  "telegram": {
    "pageTitle": "Laporan Telegram",
    "pageDescription": "Mengirim laporan penutupan sesi kas melalui Telegram kepada karyawan dengan nama pengguna Telegram dan akses restoran ini.",
    "save": "Simpan",
    "saved": "Pengaturan disimpan",
    "form": {
      "isEnabled": "Aktifkan laporan",
      "botToken": "Token bot",
      "botTokenPlaceholder": "Token dari @BotFather",
      "botTokenConfiguredPlaceholder": "Token diatur - biarkan kosong untuk mempertahankannya",
      "botTokenConfiguredHint": "Token yang disimpan tidak pernah ditampilkan lagi. Masukkan nilai baru hanya untuk menggantinya.",
      "botTokenMissingHint": "Token belum diatur. Laporan tidak dapat dikirim sebelum token diberikan.",
      "messageTemplate": "Templat pesan",
      "messageTemplatePlaceholder": "Biarkan kosong untuk menggunakan templat bawaan",
      "messageTemplateHint": "Placeholder tersedia: {{.RestaurantName}}, {{.SalesPointName}}, {{.SalesPointID}}, {{.BusinessDateLocal}}, {{.OpenedAtLocal}}, {{.ClosedAtLocal}}, {{.GrossAmount}}, {{.RefundAmount}}, {{.NetAmount}}, {{.CheckCount}}, {{.ExpectedCashAmount}}, {{.ActualCashAmount}}, {{.VarianceAmount}}, {{.Currency}}, {{.Incomplete}}."
    }
  },
  "references": {
    "pageTitle": "Referensi",
    "pageDescription": "Referensi sistem Cloud: mata uang, satuan ukur, dan zona waktu yang tersedia dalam antarmuka.",
    "blockedTitle": "Referensi tidak tersedia",
    "blockedDescription": "Mata uang atau satuan ukur tidak dapat dimuat. Coba permintaan lagi.",
    "tabs": {
      "currencies": "Mata uang",
      "measurementUnits": "Satuan ukur",
      "tags": "Tempat persiapan",
      "analyticsCategories": "Tag",
      "numerators": "Penomoran",
      "timezones": "Zona waktu",
      "deliveryCancelReasons": "Alasan pembatalan"
    },
    "columns": {
      "actions": "Tindakan"
    },
    "status": {
      "active": "aktif",
      "inactive": "tidak aktif"
    },
    "actions": {
      "retry": "Coba lagi",
      "create": "Buat",
      "save": "Simpan",
      "cancel": "Batal",
      "close": "Tutup",
      "deactivate": "Nonaktifkan"
    },
    "toast": {
      "currencyCreated": "Mata uang dibuat",
      "currencyUpdated": "Mata uang diperbarui",
      "currencyDeactivated": "Mata uang dinonaktifkan",
      "measurementUnitCreated": "Satuan ukur dibuat",
      "tagCreated": "Tempat persiapan dibuat",
      "tagUpdated": "Tempat persiapan diperbarui",
      "analyticsCategoryCreated": "Tag dibuat",
      "analyticsCategoryUpdated": "Tag diperbarui",
      "numeratorCreated": "Templat penomoran dibuat",
      "numeratorUpdated": "Templat penomoran diperbarui"
    },
    "currency": {
      "title": "Daftar mata uang",
      "description": "Profil format uang tingkat Cloud yang dikirim ke Edge melalui mastersync.",
      "emptyTitle": "Mata uang tidak ditemukan",
      "emptyDescription": "Buat profil mata uang pertama agar dapat dipilih untuk restoran.",
      "preview": "Pratinjau jumlah",
      "identityImmutable": "Kode huruf dan kode numerik tidak dapat diubah setelah dibuat.",
      "columns": {
        "alphaCode": "Kode huruf",
        "numericCode": "Kode numerik",
        "name": "Nama",
        "locale": "Lokal",
        "preview": "Pratinjau",
        "status": "Status"
      },
      "actions": {
        "create": "Mata uang baru",
        "edit": "Edit mata uang {code}"
      },
      "modal": {
        "createTitle": "Mata uang baru",
        "editTitle": "Edit mata uang"
      },
      "confirmDeactivateTitle": "Nonaktifkan mata uang?",
      "confirmDeactivateBody": "Mata uang tidak lagi tersedia untuk penetapan restoran baru. Riwayat yang ada dipertahankan.",
      "form": {
        "alphaCode": "Kode huruf",
        "numericCode": "Kode numerik",
        "displayName": "Nama",
        "symbol": "Simbol",
        "minorUnitDigits": "Angka desimal",
        "locale": "Lokal",
        "currBasicName": "Satuan utama",
        "currAddName": "Satuan pecahan",
        "showAdd": "Tampilkan satuan pecahan",
        "showCurrencyBasicName": "Tampilkan satuan utama"
      }
    },
    "measurementUnits": {
      "title": "Satuan ukur",
      "description": "Referensi tingkat Cloud untuk kolom katalog. Data sistem hanya untuk dibaca; kode khusus dapat ditambahkan.",
      "emptyTitle": "Satuan ukur tidak ditemukan",
      "emptyDescription": "Tambah satuan ukur khusus atau periksa seed standar Cloud.",
      "system": "Sistem",
      "custom": "Khusus",
      "columns": {
        "code": "Kode",
        "source": "Sumber",
        "status": "Status",
        "version": "Versi"
      },
      "actions": {
        "create": "Satuan baru"
      },
      "modal": {
        "createTitle": "Satuan ukur baru"
      },
      "form": {
        "code": "Kode",
        "codeHint": "Kode disimpan di Cloud dan digunakan pemilih katalog."
      }
    },
    "tags": {
      "title": "Daftar tempat persiapan",
      "description": "Nilai tingkat tenant untuk perutean dapur dan konsumsi, serta bagian pintu masuk/tiket.",
      "emptyTitle": "Tempat persiapan tidak ditemukan",
      "emptyDescription": "Buat tempat persiapan pertama sebelum menggunakannya dalam alur katalog dan bagian.",
      "columns": {
        "name": "Nama",
        "code": "Kode",
        "status": "Status"
      },
      "actions": {
        "create": "Tempat persiapan baru",
        "edit": "Edit tempat persiapan {name}"
      },
      "modal": {
        "createTitle": "Tempat persiapan baru",
        "editTitle": "Edit tempat persiapan"
      },
      "form": {
        "name": "Nama",
        "code": "Kode",
        "status": "Status"
      }
    },
    "analyticsCategories": {
      "title": "Tag",
      "description": "Daftar tag keuangan tingkat tenant: digunakan pada item katalog, titik penjualan, dan metode pembayaran.",
      "emptyTitle": "Tag tidak ditemukan",
      "emptyDescription": "Buat tag pertama sebelum memilihnya pada item katalog, titik penjualan, atau metode pembayaran.",
      "columns": {
        "name": "Tag",
        "code": "Kode",
        "status": "Status"
      },
      "actions": {
        "create": "Tag baru",
        "edit": "Ubah tag {name}"
      },
      "modal": {
        "createTitle": "Tag baru",
        "editTitle": "Ubah tag"
      },
      "form": {
        "name": "Nama",
        "code": "Kode",
        "status": "Status"
      }
    },
    "timezones": {
      "title": "Zona waktu",
      "description": "Direktori server hanya untuk dibaca. Setiap entri mengelompokkan zona IANA dengan selisih UTC yang sama; zona dengan waktu musim panas adalah entri terpisah. Restoran menyimpan nama IANA.",
      "empty": "Zona waktu tidak ditemukan",
      "noDst": "Tidak",
      "columns": {
        "offset": "Selisih standar",
        "dst": "Waktu musim panas",
        "primary": "Nama utama",
        "aliases": "Nama tambahan"
      }
    },
    "numerators": {
      "title": "Penomoran SKU/dokumen",
      "description": "Templat SKU dan nomor berdasarkan jenis catatan. Templat global berlaku ketika restoran tidak memiliki penyesuaian.",
      "globalScope": "global",
      "emptyTitle": "Templat penomoran tidak ditemukan",
      "emptyDescription": "Buat templat global untuk suatu jenis entitas agar SKU/nomor dihasilkan otomatis.",
      "columns": {
        "targetType": "Jenis entitas",
        "scope": "Restoran",
        "template": "Templat",
        "resetPolicy": "Pengaturan ulang penghitung",
        "blocks": "Blok nomor",
        "status": "Status"
      },
      "blocksValue": "{size} nomor, ambang {low}",
      "resetPolicies": {
        "never": "tidak pernah",
        "yearly": "tahunan",
        "monthly": "bulanan"
      },
      "actions": {
        "create": "Templat baru",
        "edit": "Edit templat {targetType}"
      },
      "modal": {
        "createTitle": "Templat penomoran baru",
        "editTitle": "Edit templat penomoran"
      },
      "form": {
        "targetType": "Jenis entitas",
        "restaurantId": "ID restoran (penyesuaian)",
        "restaurantIdHint": "Biarkan kosong untuk bawaan global.",
        "template": "Templat",
        financeCounter: 'Gunakan tepat satu penghitung {SEQ:N}, dengan N 1–9. Persingkat templat yang terlalu panjang.',
        financeTemplate: 'Reset tahunan memerlukan {YYYY}; reset bulanan memerlukan {YYYY} dan {MM}. Token restoran dan jenis tidak tersedia.',
          "templateHint": "Placeholder: {SEQ:N} — penghitung dengan nol awal hingga N digit (wajib), {YYYY}/{YY}/{MM} — tanggal penerbitan, {RESTAURANT} — ID restoran. Teks lain tetap dipertahankan, misalnya DISH-{SEQ:5}.",
        "templateHintDelivery": "Placeholder: {SEQ:N} — satu-satunya penghitung (nomor pendek diambil dari nilainya), {RID2} — grup UUID kedua restoran, {TYPE} — D untuk pengiriman dan P untuk ambil sendiri, {YYYY}/{YY}/{MM} — tanggal di zona waktu restoran, {RESTAURANT} — ID restoran. Contoh: {RID2}-{TYPE}-{SEQ:5}.",
        "singleCounter": "Templat pesanan pengiriman memerlukan tepat satu penghitung {SEQ:N}.",
        "blockSize": "Ukuran blok",
        "blockSizeHint": "Berapa nomor berurutan yang dialokasikan Cloud ke server kasir sekaligus (1–100000).",
        "blockSizeInvalid": "Bilangan bulat 1 sampai 100000.",
        "blockLowWater": "Ambang permintaan blok",
        "blockLowWaterHint": "Pada sisa sama dengan atau di bawah nilai ini server kasir meminta blok berikutnya.",
        "lowWaterInvalid": "Bilangan bulat 0 sampai ukuran blok.",
        "resetPolicy": "Pengaturan ulang penghitung",
        "active": "Aktif"
      },
      "preview": {
        "title": "Contoh nomor",
        "orderType": "Jenis pesanan",
        "restaurant": "Restoran untuk contoh",
        "pickRestaurant": "Pilih restoran",
        "restaurantRequired": "Pilih restoran untuk melihat contoh: token {RID2} dan zona waktu diambil darinya.",
        "typeDelivery": "Pengiriman (D)",
        "typePickup": "Ambil sendiri (P)",
        "short": "nomor pendek",
        "empty": "Masukkan templat dengan penghitung {SEQ:N} untuk melihat contoh.",
        "failed": "Tidak dapat membuat contoh. Periksa templat.",
        "note": "Contoh dihitung di server dalam zona waktu restoran dan sama dengan nomor yang akan diterbitkan server kasir. Blok yang sudah diterbitkan mempertahankan templat lama: nomor pesanan tidak berubah setelah diterbitkan."
      }
    }
  },
  "paymentMethods": {
    "pageTitle": "Metode pembayaran",
    "pageDescription": "Daftar metode pembayaran terkelola seluruh tenant. Metode bawaan tunai, kartu, dan lainnya tetap di Edge. Aktivasi metode untuk restoran tertentu diatur terpisah.",
    "directoryTitle": "Metode pembayaran",
    "directoryDescription": "Kode metode terkelola dikirim ke Edge, tetapi penerimaan pembayaran dan penagihan oleh penyedia tidak dilakukan di sini. Pilih restoran pada bilah samping untuk mengaktifkan metodenya.",
    "directoryDescriptionWithRestaurant": "Kode metode terkelola dikirim ke Edge, tetapi penerimaan pembayaran dan penagihan oleh penyedia tidak dilakukan di sini. Atur metode yang aktif untuk restoran yang dipilih.",
    "enabled": "aktif",
    "disabled": "diarsipkan",
    "blockedTitle": "Metode pembayaran tidak tersedia",
    "blockedDescription": "Tidak dapat memuat daftar metode pembayaran. Coba permintaan lagi.",
    "emptyTitle": "Belum ada metode pembayaran terkelola",
    "emptyDescription": "Tambah metode jika tenant memerlukan pilihan selain metode bawaan tunai, kartu, dan lainnya.",
    "codeImmutable": "Kode metode tidak dapat diubah setelah dibuat.",
    "codeHint": "Hanya huruf Latin kecil, angka, dan garis bawah yang diizinkan.",
    "providerUnavailable": "Metode ini memerlukan penyedia pemroses dan tidak tersedia untuk penagihan Edge sampai implementasi pemroses tersedia.",
    "providerRequired": "Penyedia diperlukan",
    "columns": {
      "name": "Nama",
      "code": "Kode",
      "kind": "Jenis",
      "cashDrawer": "Laci kas",
      "provider": "Penyedia",
      "status": "Status",
      "restaurantEnabled": "Diaktifkan untuk restoran",
      "actions": "Tindakan"
    },
    "labels": {
      "yes": "ya",
      "no": "tidak"
    },
    "actions": {
      "create": "Metode baru",
      "edit": "Edit metode {name}",
      "retry": "Coba lagi",
      "save": "Simpan",
      "cancel": "Batal",
      "close": "Tutup",
      "archive": "Arsipkan"
    },
    "modal": {
      "createTitle": "Metode pembayaran baru",
      "editTitle": "Edit metode pembayaran"
    },
    "confirmArchiveTitle": "Arsipkan metode pembayaran?",
    "confirmArchiveBody": "Metode tidak tersedia untuk pembayaran baru, tetapi tetap tersedia untuk klasifikasi riwayat.",
    "toast": {
      "created": "Metode pembayaran dibuat",
      "updated": "Metode pembayaran diperbarui",
      "archived": "Metode pembayaran diarsipkan"
    },
    "validation": {
      "invalidCode": "Gunakan hanya [a-z0-9_].",
      "reservedCode": "cash, card, dan other dicadangkan untuk metode bawaan Edge."
    },
    "kinds": {
      "cash": "Tunai",
      "card": "Kartu",
      "other": "Lainnya"
    },
    "form": {
      "code": "Kode",
      "name": "Nama",
      "kind": "Jenis",
      "sortOrder": "Urutan tampilan",
      "accountingTag": "Tag",
      "providerId": "ID penyedia",
      "affectsCashDrawer": "Memengaruhi laci kas",
      "requiresProvider": "Memerlukan penyedia"
    }
  },
  "suppliers": {
    "pageTitle": "Suplier",
    "pageDescription": "Daftar suplier seluruh tenant dan riwayat harga pembeliannya. Suplier dirujuk dari dokumen pembelian restoran mana pun, menggantikan teks bebas.",
    "blockedTitle": "Suplier tidak tersedia",
    "blockedDescription": "Tidak dapat memuat daftar suplier. Coba permintaan lagi.",
    "directoryTitle": "Suplier",
    "directoryDescription": "Suplier yang diarsipkan tidak tersedia untuk dokumen pembelian baru, tetapi tetap tercatat dalam riwayat dokumen.",
    "emptyTitle": "Belum ada suplier",
    "emptyDescription": "Tambah suplier untuk merujuknya dari dokumen pembelian sebagai pengganti teks bebas.",
    "columns": {
      "name": "Nama",
      "contact": "Kontak",
      "taxId": "ID pajak",
      "status": "Status",
      "actions": "Tindakan"
    },
    "actions": {
      "create": "Suplier baru",
      "edit": "Edit suplier {name}",
      "retry": "Coba lagi",
      "save": "Simpan",
      "cancel": "Batal",
      "close": "Tutup",
      "archive": "Arsipkan"
    },
    "modal": {
      "createTitle": "Suplier baru",
      "editTitle": "Suplier"
    },
    "tabs": {
      "card": "Kartu",
      "priceList": "Daftar harga"
    },
    "confirmArchiveTitle": "Arsipkan suplier ini?",
    "confirmArchiveBody": "Suplier tidak tersedia untuk dokumen pembelian baru. Riwayat dokumen dan jurnal daftar harga tetap utuh.",
    "toast": {
      "created": "Suplier dibuat",
      "updated": "Suplier diperbarui",
      "archived": "Suplier diarsipkan"
    },
    "form": {
      "name": "Nama",
      "legalName": "Nama resmi",
      "taxId": "ID pajak",
      "contactName": "Nama kontak",
      "contactPhone": "Telepon",
      "contactEmail": "Email",
      "notes": "Catatan"
    },
    "priceList": {
      "immutableHint": "Daftar harga adalah jurnal riwayat: perubahan harga menambah baris baru, baris yang ada tidak pernah diedit atau dihapus.",
      "emptyTitle": "Belum ada baris harga",
      "emptyDescription": "Tambah baris pertama untuk memulai jurnal harga pembelian suplier ini.",
      "columns": {
        "effectiveDate": "Tanggal harga",
        "item": "Item",
        "unit": "Satuan",
        "price": "Harga",
        "currency": "Mata uang"
      },
      "form": {
        "item": "Item katalog",
        "itemPlaceholder": "Cari item berdasarkan nama atau SKU",
        "itemSearchEmpty": "Item tidak ditemukan.",
        "currency": "Mata uang",
        "currencyPlaceholder": "Pilih mata uang",
        "price": "Harga per satuan",
        "effectiveDate": "Tanggal harga",
        "add": "Tambah baris"
      },
      "errors": {
        "required": "Pilih item, satuan, dan tanggal.",
        "currencyRequired": "Pilih mata uang.",
        "priceInvalid": "Masukkan harga tidak negatif."
      }
    }
  },
  "inventory": {
    "title": "Akuntansi stok",
    "subtitle": "Dokumen, saldo, dan diagnostik biaya yang aman. Hanya Cloud Inventory Worker yang membuat status buku stok.",
    "create": "Dokumen baru",
    "refresh": "Perbarui",
    "loading": "Memuat data stok…",
    "loadError": "Tidak dapat memuat data stok.",
    "actionError": "Tidak dapat menyelesaikan tindakan dokumen.",
    "validationError": "Periksa kolom dokumen wajib dan gudang.",
    "noPermission": "Anda tidak memiliki izin melihat stok.",
    "failedJobs": "Tugas perhitungan ulang gagal: {count}",
    "readiness": {
      "title": "Konsumsi stok penjualan belum diatur",
      "description": "Tanpa bagian dapur yang lengkap, peristiwa stok penjualan akan gagal. Tidak ada pengalihan ke gudang lain.",
      "workshop": "Bagian dapur aktif tersedia",
      "warehouse": "Gudang ditautkan ke bagian dapur aktif",
      "preparationPlace": "Bagian dapur yang sama memiliki tempat persiapan",
      "hint": "Atur bagian dapur pada “Titik penjualan dan bagian”, lalu tetapkan tempat persiapannya ke item katalog yang disiapkan di sana."
    },
    "tabs": {
      "documents": "Dokumen",
      "costing": "Penilaian stok",
      "movements": "Pergerakan",
      "problems": "Masalah",
      "warehouses": "Gudang",
      "recipes": "Resep"
    },
    "selectWarehouse": "Pilih gudang",
    "destinationWarehouse": "Gudang tujuan",
    "catalogItemId": "ID item katalog",
    "quantity": "Jumlah",
    "unit": "Satuan",
    "unitCost": "Biaya per satuan, satuan terkecil",
    "saveUnposted": "Buat dokumen belum dibukukan",
    "allStatuses": "Semua status",
    "allTypes": "Semua jenis",
    "emptyDocuments": "Dokumen tidak ditemukan.",
    "documentTypes": {
      "PURCHASE": "Penerimaan pembelian",
      "WASTE": "Terbuang",
      "INVENTORY_COUNT": "Penghitungan stok",
      "TRANSFER": "Pemindahan",
      "SALE": "Berita acara penjualan",
      "RETURN": "Pengembalian",
      "PRODUCTION": "Produksi"
    },
    "statuses": {
      "unposted": "Belum dibukukan",
      "posted": "Dibukukan",
      "deleted": "Dihapus"
    },
    "origins": {
      "edge": "Edge",
      "cloud": "Cloud",
      "system": "Sistem"
    },
    "approvals": {
      "none": "Belum disetujui",
      "approved": "Disetujui",
      "system": "Disetujui sistem"
    },
    "documents": {
      "emptyFiltered": "Tidak ada dokumen yang sesuai dengan filter saat ini.",
      "emptyValue": "—",
      "open": "Buka dokumen",
      "noSelectionTitle": "Dokumen belum dipilih",
      "form": {
        "createAction": "Dokumen baru",
        "editAction": "Ubah",
        "createTitle": "Dokumen stok baru",
        "editTitle": "Edit dokumen stok",
        "chooseTypeHint": "Pilih jenis dokumen manual untuk membuka formulir khususnya.",
        "chooseAnotherType": "Pilih jenis lain",
        "closeAria": "Tutup formulir dokumen",
        "cancel": "Batal",
        "createSubmit": "Buat dokumen belum dibukukan",
        "editSubmit": "Simpan perubahan",
        "saving": "Menyimpan…",
        "sourceWarehouse": "Gudang asal",
        "selectDestination": "Pilih gudang tujuan",
        "supplierName": "Suplier",
        "supplierPlaceholder": "Cari suplier berdasarkan nama",
        "supplierCreate": "Buat suplier baru",
        "supplierSearchEmpty": "Suplier tidak ditemukan. Ketik nama untuk membuatnya.",
        "externalNumber": "Nomor eksternal",
        "externalNumberGenerating": "Sedang membuat…",
        "externalNumberGeneratedHint": "Ditetapkan otomatis oleh penomor; Anda dapat mengetik manual atau membuat nomor baru.",
        "externalNumberGenerationError": "Tidak dapat memperoleh nomor. Klik tombol di samping kolom untuk mencoba lagi.",
        "externalNumberRegenerate": "Buat nomor baru",
        "externalDate": "Tanggal dokumen eksternal",
        "currency": "Mata uang",
        "currencyRestaurantHint": "Mata uang restoran, tidak dapat diedit.",
        "reasonCode": "Kode alasan",
        "reasonCodeHint": "Masukkan kode alasan operasional. Daftar alasan otoritatif belum tersedia.",
        "reasonText": "Komentar alasan",
        "linesTitle": "Baris dokumen",
        "linesHint": "Pilih item berdasarkan nama atau SKU; entri UUID manual tidak diperlukan.",
        "countedQuantity": "Jumlah terhitung",
        "unitCostMajor": "Biaya per satuan",
        "lineTotal": "Total baris",
        "rowActions": "Tindakan",
        "itemSearchPlaceholder": "Cari berdasarkan nama atau SKU",
        "itemPickerAria": "Item pada baris {number}",
        "quantityAria": "Jumlah pada baris {number}",
        "unitCostAria": "Biaya per satuan pada baris {number}",
        "removeLineAria": "Hapus baris {number}",
        "selectItem": "Pilih item",
        "addLine": "Tambah baris",
        "noEligibleItems": "Tidak ada item stok yang memenuhi syarat",
        "noEligibleItemsHint": "Item arsip, layanan, dan tanpa stok dikecualikan dari dokumen manual.",
        "noActiveWarehouses": "Tidak ada gudang aktif",
        "noActiveWarehousesHint": "Gudang aktif di restoran saat ini diperlukan untuk membuat atau mengedit dokumen.",
        "loadError": "Tidak dapat memuat data formulir. Draf dokumen belum dikirim.",
        "retryLoad": "Coba muat lagi",
        "submitError": "Tidak dapat menyimpan dokumen. Periksa data dan coba lagi.",
        "conflictError": "Dokumen berubah setelah formulir dibuka. Draf Anda dipertahankan; muat ulang revisi saat ini sebelum mengirim lagi.",
        "reloadDocument": "Muat ulang dokumen",
        "approvalResetTitle": "Batalkan persetujuan aktif?",
        "approvalResetDescription": "Penyimpanan membuat revisi dokumen baru. Persetujuan aktif revisi saat ini dibatalkan, sementara riwayatnya tetap tersedia.",
        "approvalResetConfirm": "Simpan dan batalkan persetujuan",
        "toastCreated": "Dokumen stok dibuat",
        "toastUpdated": "Perubahan disimpan sebagai revisi baru",
        "typeDescriptions": {
          "PURCHASE": "Terima barang suplier dengan biaya pembelian dan mata uang.",
          "WASTE": "Hapus item stok dengan kode alasan wajib.",
          "INVENTORY_COUNT": "Catat stok yang dihitung secara fisik, termasuk jumlah nol.",
          "TRANSFER": "Pindahkan stok antara dua gudang aktif dalam satu restoran."
        },
        "errors": {
          "warehouseRequired": "Pilih gudang aktif.",
          "destinationRequired": "Pilih gudang tujuan.",
          "warehousesDifferent": "Gudang asal dan tujuan harus berbeda.",
          "businessDateRequired": "Pilih tanggal operasional.",
          "supplierRequired": "Pilih suplier dari daftar.",
          "reasonCodeRequired": "Masukkan kode alasan limbah.",
          "linesRequired": "Tambah setidaknya satu baris dokumen.",
          "itemRequired": "Pilih item katalog.",
          "quantityPositive": "Masukkan jumlah desimal lebih dari nol.",
          "quantityNonNegative": "Masukkan jumlah desimal nol atau lebih.",
          "unitRequired": "Masukkan kode satuan.",
          "unitCostInvalid": "Masukkan biaya tidak negatif dengan presisi desimal yang didukung."
        }
      },
      "columns": {
        "date": "Tanggal",
        "type": "Jenis",
        "context": "Konteks",
        "warehouse": "Gudang",
        "origin": "Asal",
        "approval": "Persetujuan",
        "status": "Status",
        "action": "Buka"
      },
      "filters": {
        "search": "Cari pada halaman saat ini",
        "searchPlaceholder": "Nomor, ID, suplier, atau alasan",
        "searchScope": "Pencarian hanya berlaku pada halaman dokumen yang dimuat.",
        "type": "Filter menurut jenis",
        "status": "Filter menurut status",
        "warehouse": "Filter menurut gudang",
        "allWarehouses": "Semua gudang",
        "reset": "Atur ulang"
      },
      "pagination": {
        "previous": "Halaman sebelumnya",
        "next": "Halaman berikutnya",
        "range": "Menampilkan {from}–{to}"
      },
      "summary": {
        "businessDate": "Tanggal operasional",
        "occurredAt": "Waktu peristiwa",
        "revision": "Revisi",
        "supplier": "Suplier",
        "reason": "Alasan"
      },
      "detailTabs": {
        "lines": "Baris",
        "ledger": "Pergerakan",
        "history": "Riwayat"
      },
      "lines": {
        "emptyTitle": "Tidak ada baris dokumen",
        "emptyDescription": "Backend mengembalikan header tanpa baris sumber.",
        "number": "#",
        "item": "Item",
        "cost": "Jumlah dalam satuan terkecil"
      },
      "ledger": {
        "emptyTitle": "Tidak ada pergerakan",
        "emptyDescription": "Dokumen yang belum dibukukan belum membuat baris buku stok.",
        "movement": "Pergerakan"
      },
      "history": {
        "emptyTitle": "Tidak ada riwayat pembukuan",
        "emptyDescription": "Siklus pembukuan/pembalikan muncul setelah pembukuan.",
        "cycle": "Siklus {number}",
        "ledgerRows": "Baris buku stok",
        "actor": "Pelaku",
        "system": "Sistem",
        "reversal": "Pembalikan siklus"
      },
      "technical": {
        "title": "Detail teknis"
      }
    },
    "selectDocument": "Pilih dokumen untuk memeriksa baris dan sumbernya.",
    "origin": "Asal",
    "warehouse": "Gudang",
    "sourceEvent": "Peristiwa sumber",
    "sourceAggregate": "Agregat sumber",
    "check": "Nota",
    "kitchenSection": "Bagian dapur",
    "recipeSnapshot": "Snapshot resep",
    "recipeYield": "Hasil",
    "contentHash": "Hash konten",
    "lines": "Baris dokumen",
    "approve": "Setujui",
    "post": "Bukukan",
    "unpost": "Batalkan pembukuan",
    "delete": "Hapus",
    "confirmUnpost": "Batalkan pembukuan dokumen ini? Baris pembalikan buku stok akan dibuat.",
    "confirmDelete": "Hapus dokumen belum dibukukan ini? Dokumen akan dihapus secara lunak.",
    "postingCycles": "Siklus pembukuan: {count}",
    "balance": "Saldo",
    "costingStatus": "Status perhitungan biaya",
    "costUnknown": "Tidak ada data",
    "costUnknownHint": "Biaya belum terkonfirmasi; laba dan margin tidak tersedia",
    "averageCost": "Biaya rata-rata, satuan terkecil",
    "recalculationJobs": "Tugas perhitungan ulang",
    "emptyJobs": "Tidak ada tugas perhitungan ulang.",
    "movements": {
      "emptyTitle": "Tidak ada pergerakan",
      "emptyDescription": "Tidak ada pergerakan yang sesuai dengan filter yang dipilih.",
      "filters": {
        "dateFrom": "Tanggal dari",
        "dateTo": "Tanggal sampai"
      },
      "columns": {
        "document": "Dokumen sumber"
      }
    },
    "warehouses": {
      "title": "Gudang restoran",
      "summary": "Aktif: {active} · Total: {total}",
      "create": "Buat gudang",
      "createTitle": "Gudang baru",
      "rename": "Ubah nama",
      "renameTitle": "Ubah nama gudang",
      "save": "Simpan",
      "cancel": "Batal",
      "archive": "Arsipkan",
      "archiveTitle": "Arsipkan gudang?",
      "archiveDescription": "“{name}” tidak lagi tersedia untuk operasi baru. Riwayat dokumen dan pergerakan dipertahankan.",
      "makeDefault": "Jadikan bawaan",
      "name": "Nama",
      "default": "Bawaan",
      "defaultYes": "Bawaan",
      "defaultNo": "Tidak",
      "status": "Status",
      "actions": "Tindakan",
      "active": "Aktif",
      "archived": "Diarsipkan",
      "readOnly": "Anda dapat melihat gudang. Izin pengelolaan gudang diperlukan untuk perubahan.",
      "empty": "Belum ada gudang",
      "emptyManageHint": "Buat gudang pertama restoran. Gudang otomatis menjadi aktif dan bawaan.",
      "emptyReadOnlyHint": "Hubungi karyawan dengan izin pengelolaan gudang.",
      "defaultHint": "Gudang bawaan tidak dapat diarsipkan. Tetapkan gudang aktif lain sebagai bawaan terlebih dahulu.",
      "createAsDefault": "Jadikan bawaan",
      "firstIsDefault": "Gudang pertama restoran selalu menjadi gudang bawaan.",
      "currentIsDefault": "Untuk mengganti gudang bawaan, tetapkan gudang aktif lain sebagai bawaan."
    },
    "problems": {
      "title": "Kegagalan pemrosesan stok",
      "description": "Diagnostik aman untuk peristiwa antrean dan dokumen yang tidak dapat diproses Cloud Inventory Worker.",
      "empty": "Tidak ada kegagalan pemrosesan stok.",
      "source": "Sumber",
      "event": "Peristiwa",
      "reason": "Alasan",
      "attempts": "Upaya",
      "failedAt": "Kegagalan terakhir",
      "sources": {
        "event_queue": "Antrean peristiwa",
        "document_processing": "Pemrosesan dokumen"
      }
    },
    "processing": {
      "failed": "Peristiwa stok tidak dapat diproses. Penyelidikan teknis diperlukan.",
      "validation_failed": "Peristiwa stok ditolak karena datanya tidak valid.",
      "sale_kitchen_section_missing": "Penjualan tidak memiliki bagian dapur aktif dengan gudang.",
      "recipe_cycle": "Ketergantungan resep melingkar terdeteksi.",
      "recipe_nested_version_missing": "Resep bertingkat belum memiliki versi yang berlaku.",
      "recipe_unit_conversion_missing": "Aturan konversi satuan bahan belum diatur.",
      "recipe_root_unit_mismatch": "Satuan penjualan tidak sama dengan satuan hasil resep.",
      "recipe_yield_invalid": "Hasil resep tidak valid.",
      "recipe_component_forbidden": "Komponen resep tidak dapat digunakan untuk konsumsi stok."
    },
    "recipes": {
      "loadError": "Tidak dapat memuat resep.",
      "referencesError": "Katalog atau satuan ukur gagal dimuat. Muat ulang atau coba buat resep lagi.",
      "savedRefreshError": "Draf tersimpan. Daftar resep gagal diperbarui. Muat ulang data.",
      "saveConflict": "Resep telah diubah oleh tindakan lain. Muat ulang versi sebelum menyimpan.",
      "actionError": "Tidak dapat menyelesaikan tindakan resep.",
      "noPermission": "Tidak ada izin melihat resep.",
      "noPermissionHint": "Akses diberikan oleh peran dengan izin melihat resep.",
      "search": "Cari berdasarkan item atau SKU",
      "allStates": "Semua status",
      "empty": "Resep tidak ditemukan.",
      "emptyHint": "Katalog restoran belum memiliki hidangan atau produk setengah jadi yang memerlukan resep.",
      "emptyFiltered": "Tidak ada yang sesuai dengan filter.",
      "emptyFilteredHint": "Ubah pencarian atau status untuk melihat item lain.",
      "owner": "Item",
      "kind": "Jenis",
      "current": "Versi saat ini",
      "working": "Versi kerja",
      "yield": "Hasil",
      "updated": "Diperbarui",
      "versions": "Versi",
      "action": "Tindakan",
      "noCurrent": "Tanpa versi saat ini",
      "noWorking": "Tidak ada",
      "noEffectiveDate": "Tanggal berlaku belum ada",
      "open": "Buka",
      "openWorking": "Buka versi kerja",
      "createDraft": "Buat draf",
      "newDraftFrom": "Draf baru dari versi ini",
      "save": "Simpan draf",
      "close": "Tutup",
      "cancel": "Batal",
      "editorTitle": "Resep",
      "versionSelector": "Versi",
      "name": "Nama resep",
      "nameOptionalHint": "Opsional. Jika kosong, nama item katalog digunakan.",
      "selectUnit": "Satuan",
      "selectComponent": "Pilih komponen",
      "searchComponent": "Cari komponen berdasarkan nama atau SKU",
      "componentSearchEmpty": "Komponen yang cocok tidak ditemukan.",
      "createComponent": "Buat item katalog",
      "createComponentTitle": "Item katalog baru",
      "createComponentName": "Nama",
      "createComponentSku": "SKU",
      "createComponentKind": "Jenis item",
      "createComponentKindGood": "Barang",
      "createComponentBaseUnit": "Satuan dasar",
      "createComponentBaseWeight": "Berat satuan dasar, g",
      "createComponentBaseWeightHint": "Digunakan untuk nilai referensi berat hasil batch.",
      "createComponentBaseWeightInvalid": "Masukkan angka positif dengan maksimal 6 angka desimal.",
      "createComponentSave": "Buat",
      "createComponentError": "Tidak dapat membuat item katalog.",
      "component": "Komponen",
      "equivalentQuantity": "Jumlah setara dalam satuan kelipatan dan dasar",
      "addLine": "Tambah baris",
      "removeLine": "Hapus baris",
      "rowActions": "Tindakan",
      "emptyLines": "Resep ini belum memiliki baris komposisi.",
      "lineCost": "Biaya baris",
      "contribution": "Kontribusi biaya",
      "costPreviewCaption": "Perhitungan biaya komponen yang berwenang dari pratinjau stok",
      "totalCost": "Biaya batch",
      "costPerYield": "Biaya per satuan hasil",
      "costBasisIncomplete": "Biaya tidak lengkap: belum semua cabang memiliki penilaian terkonfirmasi",
      "preview": "Validasi",
      "submit": "Kirim untuk ditinjau",
      "submitAfterSave": "Simpan draf terlebih dahulu — status tersimpan yang dikirim.",
      "requestChanges": "Minta perubahan",
      "reject": "Tolak",
      "approve": "Setujui",
      "statusLabel": "Status",
      "statusNew": "Resep baru",
      "effectiveDate": "Berlaku mulai",
      "effectiveDateHint": "Perubahan berlaku untuk seluruh tanggal operasional yang dipilih dan dapat menghitung ulang semua hasil stok sesudahnya.",
      "revision": "Revisi",
      "reason": "Komentar",
      "reasonRequired": "Komentar wajib untuk meminta perubahan atau menolak.",
      "submittedBy": "Dikirim oleh",
      "submittedAt": "Waktu pengiriman",
      "submitReason": "Komentar pengiriman",
      "decisionReason": "Komentar keputusan",
      "reviewAfterSave": "Peninjauan tersedia setelah draf disimpan.",
      "lossHint": "Penyusutan proses bersifat informatif: konsumsi dan biaya menggunakan jumlah bruto.",
      "outputWeight": "Berat hasil batch",
      "outputWeightHint": "Nilai referensi berdasarkan berat satuan dasar komponen. Tidak memengaruhi konsumsi, stok, atau perhitungan biaya.",
      "outputWeightIncomplete": "Perhitungan belum lengkap: beberapa komponen belum memiliki berat satuan dasar atau satuan baris berbeda dari satuan dasar.",
      "gramsShort": "g",
      "explosionEmpty": "Penguraian muncul setelah komposisi divalidasi.",
      "explosionHint": "Konsumsi item stok untuk satu batch penuh. Nilai dihitung oleh stok menggunakan versi yang berlaku pada tanggal operasional yang dipilih.",
      "explosionTree": "Pohon penguraian",
      "explosionLeaves": "Item stok",
      "changesNoBase": "Versi dasar belum dipilih: semua baris dianggap ditambahkan.",
      "changesNone": "Tidak ada perbedaan dari versi dasar.",
      "changesBase": "Versi dasar",
      "changedName": "Nama versi berubah",
      "changedYield": "Hasil berubah",
      "changedEffectiveDate": "Tanggal berlaku berubah",
      "impactTitle": "Dampak stok",
      "impactBody": "Persetujuan memulai perhitungan ulang berurutan atas penjualan, produksi, limbah, penghitungan, saldo, dan biaya terkait hingga status saat ini.",
      "impactEffectiveDate": "Tanggal berlaku",
      "impactCalculation": "Status perhitungan",
      "impactLeaves": "Item stok dalam penguraian",
      "impactPreview": "Hitung dampak",
      "approvedHint": "Versi disetujui. Stok dihitung ulang di latar belakang.",
      "replayJob": "Tugas perhitungan ulang",
      "dirtyFrom": "Hitung ulang mulai",
      "edgeUpdated": "Paket Edge diperbarui: versi berlaku hari ini.",
      "edgeUnchanged": "Paket Edge tidak berubah: versi berlaku di masa lalu.",
      "calculationHint": "Status perhitungan ulang stok restoran.",
      "fullRebuild": "Hitung ulang stok",
      "fullRebuildConfirm": "Mulai perhitungan ulang seluruh stok? Status dan laporan diperbarui setelah tugas latar belakang selesai.",
      "employeeUnavailable": "Karyawan tidak tersedia",
      "confirmCloseTitle": "Tutup tanpa menyimpan?",
      "confirmCloseBody": "Draf memiliki perubahan belum tersimpan. Perubahan akan hilang.",
      "confirmCloseAction": "Tutup tanpa menyimpan",
      "tabs": {
        "composition": "Komposisi",
        "explosion": "Penguraian",
        "changes": "Perubahan",
        "review": "Peninjauan"
      },
      "kinds": {
        "dish": "Hidangan",
        "semi_finished": "Setengah jadi",
        "good": "Bahan baku",
        "service": "Layanan"
      },
      "roles": {
        "stock_leaf": "Item stok",
        "recipe_required": "Memerlukan resep",
        "non_inventory": "Tanpa stok"
      },
      "componentReasons": {
        "owner": "item itu sendiri",
        "service": "layanan tidak diizinkan",
        "dish": "hidangan tidak diizinkan",
        "inactive": "item belum diterbitkan"
      },
      "diff": {
        "added": "Ditambahkan",
        "removed": "Dihapus",
        "changed": "Diubah",
        "lossInformational": "penyusutan berubah (informatif)"
      },
      "errors": {
        "yieldInvalid": "Hasil harus bilangan bulat positif dengan satuan.",
        "effectiveDateRequired": "Pilih tanggal operasional berlaku.",
        "effectiveDateFuture": "Tanggal berlaku di masa depan tidak didukung.",
        "componentRequired": "Pilih komponen.",
        "componentDuplicate": "Komponen sudah digunakan.",
        "quantityInvalid": "Jumlah harus bilangan bulat positif dengan satuan.",
        "lossInvalid": "Penyusutan harus bilangan bulat antara 0 dan 100."
      },
      "calculation": {
        "consistent": "Stok konsisten",
        "queued": "Perhitungan ulang diantrekan",
        "recalculating": "Sedang menghitung ulang",
        "failed": "Perhitungan ulang gagal"
      },
      "loss": "Penyusutan, %",
      "previewValid": "Validasi berhasil tanpa masalah penghalang.",
      "previewInvalid": "Masalah validasi ditemukan: {count}",
      "replayQueued": "Perhitungan ulang stok: {status}, revisi {revision}",
      "states": {
        "attention": "Perlu perhatian",
        "draft": "Draf",
        "review_pending": "Dalam peninjauan",
        "active": "Aktif",
        "missing_active": "Versi aktif belum ada"
      },
      "status": {
        "draft": "Draf",
        "review_pending": "Dalam peninjauan",
        "active": "Aktif",
        "archived": "Diarsipkan"
      }
    }
  },
  "receiptTemplates": {
    "pageTitle": "Templat struk",
    "pageDescription": "Editor templat dokumen (ReceiptLine Level 1). Perubahan langsung berlaku untuk cetakan baru setelah disimpan.",
    "listTitle": "Templat",
    "editorTitle": "Editor templat",
    "previewTitle": "Pratinjau",
    "selectPrompt": "Pilih templat untuk diedit",
    "newTemplate": "Templat baru",
    "saveTemplate": "Simpan",
    "activate": "Terapkan",
    "copyTemplate": "Salin",
    "copySuffix": "salinan",
    "deactivate": "Nonaktifkan",
    "previewRefresh": "Perbarui",
    "previewLoading": "Membuat pratinjau...",
    "previewError": "Kesalahan membuat pratinjau",
    "previewEmpty": "Masukkan teks templat untuk pratinjau",
    "empty": "Templat tidak ditemukan",
    "allTypes": "Semua jenis",
    "appliedBadge": "Diterapkan",
    "defaultBadge": "Bawaan",
    "systemBadge": "Sistem",
    "systemReadOnly": "Templat sistem hanya dapat disalin dan diterapkan",
    "tenantBadge": "Tenant",
    "restaurantBadge": "Restoran",
    "legendTitle": "Panduan ReceiptLine",
    "legendVariables": "{{.field}} - nilai dari konteks cetak",
    "legendEach": "{each:lines}...{/each} - ulangi untuk setiap item daftar",
    "legendIf": "{if:field}...{/if} - blok bersyarat",
    "legendFormat": "{{.amount_minor | money}} - format jumlah",
    "legendQR": "{qr:size=6:...} - kode QR",
    "legendCut": "{cut} - perintah potong",
    "form": {
      "name": "Nama templat",
      "description": "Deskripsi",
      "documentType": "Jenis dokumen",
      "cpl": "Karakter per baris (CPL)",
      "content": "Markup templat (ReceiptLine)",
      "printerClass": "Kelas printer"
    },
    "documentTypes": {
      "precheck": "Tagihan awal",
      "check_nonfiscal": "Nota nonfiskal",
      "ticket": "Tiket",
      "kitchen_service": "Pesanan dapur",
      "report": "Laporan",
      "cash_in_out": "Kas masuk/keluar",
      "acceptance": "Penerimaan"
    },
    "saved": "Templat disimpan",
    "deactivated": "Templat dinonaktifkan",
    "errorSave": "Tidak dapat menyimpan templat",
    "confirmDeactivateTitle": "Nonaktifkan templat ini?",
    "confirmDeactivateBody": "Templat tidak lagi tersedia untuk diterapkan. Tindakan ini tidak dapat dibatalkan."
  },
  "integrations": {
    "connectionsFromHub": "Koneksi agregator dibuat dengan menerima permintaan hub di Pengiriman: pengaturan server. Komisi dan kebijakan pajak diatur di sini.",
    "connectionKinds": {
      "hub": "Melalui hub",
      "legacy": "Lama"
    },
    "connectionKindHints": {
      "hub": "Diterima dari permintaan hub; tidak memiliki kunci sendiri.",
      "legacy": "Koneksi dengan kunci restoran. Kunci seperti ini tidak lagi diterima atau diterbitkan: hanya pencabutan dan penonaktifan yang tersedia."
    },
    "title": "Integrasi pengiriman",
    "description": "Tinjau snapshot menu dan atur notifikasi keluar untuk restoran yang dipilih.",
    "selectRestaurant": "Pilih restoran untuk mengelola integrasi.",
    "imports": "Impor menu",
    "import": "Snapshot sumber",
    "chooseImport": "Pilih impor",
    "noImports": "Belum ada impor",
    "refresh": "Perbarui",
    "source": "Sumber",
    "sourceHash": "SHA-256 sumber",
    "revision": "Revisi draf",
    "baseRevisions": "Revisi dasar menu/harga",
    "currentRevisions": "Revisi menu/harga saat ini",
    "currency": "Mata uang",
    "stale": "Revisi dasar kedaluwarsa. Perbarui dan tinjau keputusan sebelum publikasi. Snapshot sumber tidak berubah.",
    "reviewedRevisions": "Revisi menu/harga yang ditinjau",
    "rebaseReview": "Perbarui revisi dasar",
    "reviewRebased": "Revisi dasar diperbarui. Tinjau keputusan; publikasi memerlukan konfirmasi terpisah.",
    "reloadReview": "Muat ulang peninjauan",
    "reviewReloadRequired": "Perintah mungkin telah tersimpan. Muat ulang peninjauan sebelum perintah berikutnya; perintah tidak diulang otomatis.",
    "rebaseUnsaved": "Ada perubahan yang belum disimpan. Simpan atau muat ulang peninjauan untuk kembali ke keputusan tersimpan.",
    "matchHelp": "Pilih item menu kasir. Item sumber terpisah menggunakan harga saluran; harga kasir tetap sama.",
    "createHelp": "Pilih entitas baru atau yang ada. ID baru dicadangkan saat peninjauan disimpan.",
    "timezone": "Zona waktu",
    "taxInclusion": "Pajak dalam harga sumber",
    "choose": "Pilih",
    "inclusive": "Termasuk dalam harga",
    "exclusive": "Ditambahkan ke harga",
    "decisions": "Entitas dan tautan",
    "issues": "Pertanyaan sebelum publikasi",
    "wholeImport": "seluruh snapshot",
    "blocking": "menghalangi",
    "resolved": "diselesaikan",
    "resolutionNote": "Masukkan keputusan dan alasannya",
    "kind": {
      "category": "Kategori",
      "menu_item": "Item menu",
      "modifier_group": "Grup modifier",
      "modifier_option": "Pilihan modifier"
    },
    "action": "Tindakan",
    "create": "Buat",
    "bind": "Tautkan",
    "bindTo": "Entitas yang ada",
    "name": "Nama",
    "catalogKind": "Jenis katalog",
    "dish": "Hidangan",
    "good": "Barang",
    "service": "Layanan",
    "sku": "SKU",
    "unit": "Satuan ukur",
    "stockRole": "Peran stok",
    "nonInventory": "Tanpa pencatatan stok",
    "standaloneReviewReadOnly": "Rincian item ini tersimpan dalam versi yang ditinjau.",
    "createStandaloneDish": "Buat hidangan tanpa tautan katalog",
    "standaloneApproveConfirm": "Setujui item pengantaran dan simpan untuk diterbitkan?",
    "standaloneApproved": "Disetujui untuk diterbitkan",
    "approveStandalone": "Setujui impor",
    "publishStandalone": "Terbitkan menu",
    "publishStandaloneConfirm": "Terbitkan menu yang disetujui di Cloud? POS yang kompatibel akan menerima menu saat sinkronisasi. POS versi lama tetap memakai menu sebelumnya. Penjualan manual untuk item impor ini belum tersedia.",
    "quarantineMode": "Terbitkan sebagai item karantina eksternal K (tanpa pengaruh stok; hanya untuk restoran tanpa gudang aktif)",
    "routingTags": "Tag perutean dapur (pilih satu atau lebih)",
    "taxProfile": "Profil pajak",
    "runtimeStatus": "Ketersediaan",
    "available": "Tersedia",
    "unavailable": "Tidak tersedia",
    "hidden": "Tersembunyi",
    "priceMinor": "Harga dalam satuan terkecil",
    "sourcePrice": "Harga sumber (satuan terkecil)",
    "sourceHours": "Jam sumber (hari ISO 1–7)",
    "noSourceHours": "belum diberikan",
    "existingPrice": "Harga saat ini (tetap sama)",
    "existingAvailability": "Jadwal menu saat ini",
    "hoursNeedDecision": "Jam sumber memerlukan keputusan: atur rentang mingguan atau sembunyikan item sampai diatur dalam Menu.",
    "availabilityJSON": "Jadwal menu (JSON)",
    "saveReview": "Simpan peninjauan",
    "reviewSaved": "Peninjauan disimpan",
    "approve": "Setujui dan terbitkan",
    "approveConfirm": "Terbitkan entitas dan tautan yang dikonfirmasi dalam satu transaksi?",
    "approved": "Impor diterbitkan di Plice.",
    "published": "Diterbitkan di Plice",
    "publicationBoundary": "Publikasi Plice tidak mengonfirmasi publikasi penyedia atau aktivasi merchant.",
    "commissionTitle": "Harga eksternal: komisi dan urutan pemisahan",
    "commissionHelp": "Harga dari penyedia adalah harga akhir: pajak, komisi, biaya, dan biaya tambahan dipisahkan darinya tanpa menambah total tamu. Perkiraan komisi terlihat dalam laporan dan rincian total pesanan serta tidak dicetak secara bawaan. Perubahan hanya berlaku untuk pesanan baru; komisi yang dikonfirmasi penyedia diutamakan daripada perkiraan.",
    "commissionChooseConnection": "Pilih koneksi integrasi di atas untuk mengatur pengaturan.",
    "commissionRate": "Tarif komisi, %",
    "commissionBasis": "Dasar perhitungan komisi",
    "extractionOrder": "Urutan pemisahan",
    "extractionOrderHelp": "Setiap komponen berikutnya dihitung dari sisa setelah komponen sebelumnya. Diskon pada blok diskon dan biaya tambahan biasa diambil dari sisa pada posisinya dalam urutan.",
    "extractionUp": "Pindah ke atas",
    "extractionDown": "Pindah ke bawah",
    "extractionReset": "Urutan bawaan",
    "extractionBlocks": {
      "tax": "Pajak",
      "commission": "Komisi penyedia",
      "discounts_surcharges": "Diskon dan biaya tambahan biasa (berdasarkan prioritasnya)",
      "named_fees": "Biaya khusus (biaya pengiriman otomatis dan lainnya)"
    },
    "commissionSave": "Simpan pengaturan",
    "commissionSaved": "Pengaturan harga eksternal disimpan.",
    "taxPolicyTitle": "Pajak bawaan untuk menu eksternal",
    "taxPolicyHelp": "Profil pajak yang termasuk harga diterapkan saat impor menu eksternal ke item yang pajaknya belum dikonfirmasi operator. Item menu restoran biasa dan pesanan kasir tetap sama. Tanpa kebijakan, item tersebut menghalangi publikasi.",
    "taxPolicyProfile": "Profil pajak (pajak termasuk harga)",
    "taxPolicyNone": "Belum diatur",
    "taxPolicyNoEligible": "Tidak ada profil yang sesuai: diperlukan profil yang ditetapkan ke restoran dengan pajak hanya termasuk dalam harga.",
    "taxPolicySave": "Simpan kebijakan",
    "taxPolicySaved": "Kebijakan pajak restoran disimpan.",
    "taxDefaultOption": "Bawaan restoran",
    "taxDefaultOptionNone": "Bawaan restoran (kebijakan belum diatur)",
    "taxFromDefault": "Pajak diterapkan dari kebijakan bawaan restoran.",
    "computedIssue": "dihitung otomatis",
    "computedIssues": {
      "TAX_EXCLUSIVE_SOURCE_UNSUPPORTED": "Sumber mengirim harga tanpa pajak. Impor seperti ini tidak didukung: harga tidak dihitung ulang dan pajak tidak pernah ditambahkan di atas harga eksternal. Konfirmasikan \"Termasuk dalam harga\" hanya jika pajak sudah termasuk dalam harga sumber.",
      "TAX_POLICY_REQUIRED": "Item yang dibuat belum memiliki pajak terkonfirmasi dan tidak ada kebijakan restoran yang berlaku. Pilih profil pajak untuk item atau atur kebijakan bawaan.",
      "TAX_PROFILE_NOT_INCLUSIVE": "Profil pajak item tidak sesuai dengan harga eksternal: diperlukan profil yang ditetapkan ke restoran dengan pajak hanya termasuk dalam harga.",
      "REVIEW_REFERENCES_UNAVAILABLE": "Data yang dipilih tidak lagi tersedia atau sesuai. Periksa tautan, satuan, mata uang dan pajak. Catatan tidak dapat mengatasi blokir ini."
    },
    "callbackTitle": "Notifikasi keluar",
    "callbackHelp": "Pengaturan alamat tidak mengaktifkan pengiriman: worker tetap tertutup sampai peluncuran terpisah.",
    "connection": "Tautan integrasi",
    "noConnections": "Belum ada tautan",
    "connectionDisabled": "Tautan dinonaktifkan. Callback tidak dapat diaktifkan.",
    "callbackURL": "Alamat HTTPS",
    "callbackKey": "Kunci penandatanganan",
    "callbackNoKeys": "Penandatanganan notifikasi memerlukan kunci dengan rahasia di lingkungan server. Token yang diterbitkan di bagian ini tidak dapat menandatangani notifikasi.",
    "callbackEnabled": "Aktifkan callback setelah peluncuran worker terpisah",
    "callbackRevision": "Revisi pengaturan",
    "saveCallback": "Simpan pengaturan",
    "callbackSaved": "Pengaturan callback disimpan"
  },
  "workspace": {
    "groups": {
      "work": "Pekerjaan",
      "menu": "Menu",
      "warehouse": "Stok",
      "team": "Tim",
      "settings": "Pengaturan",
      "system": "Sistem"
    },
    "stopList": "Daftar penghentian penjualan",
    "delivery": "Pengiriman",
    "recipes": "Resep",
    "suppliers": "Suplier",
    "roles": "Peran dan hak akses",
    "navigation": "Bagian Cloud",
    "search": "Cari dan navigasi",
    "noResults": "Tanpa hasil",
    "keyboardHint": "↑ ↓ Pilih · Enter Buka · Esc Tutup",
    "notifications": "Notifikasi",
    "noNotifications": "Tidak ada notifikasi yang memerlukan tindakan.",
    "restaurantLoadError": "Tidak dapat memuat restoran. Coba lagi",
    "licenseAttention": "Tinjau status lisensi",
    "lightTheme": "Tema terang",
    "darkTheme": "Tema gelap",
    "logoutError": "Tidak dapat mengakhiri sesi server. Coba keluar lagi.",
    "unsavedTitle": "Perubahan belum disimpan",
    "unsavedBody": "Melanjutkan akan membuang perubahan yang belum disimpan.",
    "discard": "Buang dan lanjutkan",
    "licenseRequired": "Lisensi diperlukan",
    "licenseRequiredBody": "Tinjau lisensi dan modul yang tersedia.",
    "noAccess": "Akses ditolak",
    "noAccessBody": "Bagian atau restoran ini tidak tersedia bagi pengguna saat ini."
  },
  "posBehavior": {
    "title": "Perilaku POS",
    "description": "Pengaturan restoran yang disinkronkan antara Cloud dan terminal POS.",
    "kitchenPrintTiming": "Waktu mencetak tiket dapur",
    "timings": {
      "on_add": "Saat item ditambahkan",
      "on_payment_start": "Saat tagihan diterbitkan",
      "on_order_closed": "Setelah pembayaran penuh"
    },
    "notReported": "Nilai dari POS belum diterima. Selama belum diatur di Cloud, POS memakai nilainya sendiri.",
    "sourceEdge": "Diubah di POS {node} · {time}",
    "sourceCloud": "Diubah di Cloud · {time}",
    "edgePriority": "Perubahan di POS diutamakan: jika POS dan Cloud diubah bersamaan, nilai POS yang dipakai.",
    "roleLayouts": "Tata letak Edge UI berdasarkan peran",
    "roleLayoutsHint": "Setelah masuk dengan PIN, karyawan langsung melihat bagian sesuai perannya. Hak akses karyawan tidak berubah.",
    "save": "Simpan",
    "readOnly": "Hanya karyawan dengan izin pengelolaan organisasi yang dapat mengubah pengaturan ini."
  },
  "hubServer": {
    "description": "Koneksi server ke hub pengiriman: satu token per server Cloud, permintaan hub dan agregator diterima di sini. Bagian ini tidak membuka penerimaan pesanan.",
    "subscriptionInactive": "Langganan Cloud tidak aktif. Melihat, mematikan, menolak, mencabut, dan menonaktifkan tetap tersedia; menyalakan, menerbitkan token, dan menerima permintaan memerlukan langganan.",
    "refresh": "Muat ulang",
    "loadMore": "Tampilkan lagi",
    "created": "Dibuat",
    "cancel": "Batal",
    "unknownValue": "Nilai tidak dikenal",
    "identity": {
      "title": "Pengenal server tidak valid untuk hub",
      "hint": "Pengenal server dan jaringan ditetapkan oleh platform; Cloud tidak menggantinya. Penerbitan token dan machine API tidak tersedia sampai konfigurasi diperbaiki.",
      "issues": {
        "server_id_not_uuidv7": "Pengenal server LICENSE_SERVER_ID bukan UUIDv7.",
        "tenant_id_not_uuidv7": "Pengenal jaringan LICENSE_TENANT_ID bukan UUIDv7.",
        "server_and_tenant_id_not_uuidv7": "Pengenal server dan jaringan LICENSE_SERVER_ID dan LICENSE_TENANT_ID bukan UUIDv7."
      }
    },
    "pending": {
      "description": "Hasil perintah “{action}” tidak diketahui: tidak ada respons. Ulangi perintah yang sama — Cloud tidak akan menjalankannya dua kali — atau muat ulang data dan putuskan kembali.",
      "retry": "Ulangi perintah yang sama",
      "discard": "Muat ulang tanpa mengulang"
    },
    "incoming": {
      "title": "Koneksi hub masuk",
      "hint": "Sakelar utama fitur. Selama mati, hub ditolak pada setiap permintaan; koneksi, token, dan pilihan restoran tetap tersimpan.",
      "label": "Izinkan koneksi hub masuk",
      "enable": "Nyalakan koneksi masuk",
      "disable": "Matikan koneksi masuk",
      "disableTitle": "Matikan koneksi masuk?",
      "disableDescription": "Hub langsung kehilangan akses. Koneksi, token, dan pilihan restoran tetap tersimpan sampai dinyalakan kembali."
    },
    "connections": {
      "title": "Koneksi hub",
      "hint": "Server Cloud terhubung ke hub dengan satu token. Hub mengirim permintaan, Anda memeriksa restoran lalu menerimanya.",
      "create": "Buat koneksi",
      "limitHint": "Sudah ada koneksi aktif. Nonaktifkan untuk membuat yang baru.",
      "enableFirst": "Nyalakan koneksi hub masuk untuk membuat koneksi.",
      "emptyTitle": "Belum ada koneksi hub",
      "emptyDescription": "Buat koneksi: Cloud menerbitkan token yang perlu diberikan kepada hub.",
      "unnamed": "Hub belum mengirim permintaan"
    },
    "connection": {
      "title": "Koneksi terpilih",
      "accept": "Terima permintaan hub",
      "reject": "Tolak permintaan",
      "rejectDescription": "Permintaan ditolak secara permanen dan token berhenti berfungsi. Buat koneksi baru untuk hub lain.",
      "disable": "Nonaktifkan koneksi",
      "disableDescription": "Koneksi dinonaktifkan secara permanen: hub kehilangan akses dan koneksi agregator melaluinya berhenti berfungsi. Riwayat tetap disimpan.",
      "instance": "Instans hub",
      "contracts": "Versi kontrak",
      "requestedAt": "Permintaan diterima",
      "decidedAt": "Keputusan dibuat",
      "id": "ID koneksi",
      "stateHints": {
        "awaiting_request": "Berikan token dan alamat Cloud kepada hub. Setelah itu hub akan mengirim permintaan koneksi.",
        "pending_acceptance": "Hub telah mengirim permintaan. Periksa restoran yang tersedia di bawah lalu terima.",
        "active": "Koneksi aktif: hub melihat restoran yang tersedia dan mengirim permintaan agregator.",
        "rejected": "Permintaan ditolak. Koneksi ditutup, riwayat tetap disimpan.",
        "disabled": "Koneksi dinonaktifkan. Riwayat tetap disimpan."
      }
    },
    "states": {
      "awaiting_request": "Menunggu permintaan",
      "pending_acceptance": "Menunggu keputusan",
      "active": "Aktif",
      "rejected": "Ditolak",
      "disabled": "Nonaktif"
    },
    "credentials": {
      "title": "Token hub",
      "hint": "Cloud hanya menyimpan hash dan menampilkan token sekali. Rotasi terencana: hub mengambil token baru dengan token saat ini. Darurat: token lama langsung dicabut, token baru hanya ditampilkan di sini.",
      "planned": "Rotasi terencana",
      "cancelPlanned": "Batalkan rotasi terencana",
      "plannedSince": "Rotasi terencana menunggu hub sejak",
      "emergency": "Rotasi darurat",
      "emergencyDescription": "Token saat ini langsung dicabut dan hub kehilangan akses sampai menerima token baru. Token baru ditampilkan sekali.",
      "revoke": "Cabut token",
      "revokeDescription": "Token langsung berhenti berfungsi. Permintaan yang sedang berjalan tidak dibatalkan.",
      "revokedAt": "Dicabut"
    },
    "credentialStates": {
      "active": "Aktif",
      "pending_activation": "Menunggu permintaan pertama",
      "revoked": "Dicabut"
    },
    "rotationModes": {
      "initial": "Penerbitan pertama",
      "planned": "Rotasi terencana",
      "emergency": "Rotasi darurat"
    },
    "restaurants": {
      "title": "Restoran untuk hub",
      "hint": "Restoran baru otomatis tersedia bagi hub. Hapus tanda untuk berhenti membagikan restoran; koneksi agregatornya ditangguhkan.",
      "available": "Tersedia untuk hub",
      "include": "Bagikan restoran ke hub",
      "exclude": "Sembunyikan restoran dari hub",
      "archived": "Diarsipkan",
      "notSent": "Tidak dikirim ke hub",
      "empty": "Tidak ada restoran."
    },
    "discoveryIssues": {
      "restaurant_id_not_uuidv7": "ID restoran bukan UUIDv7",
      "name_invalid": "nama tidak valid",
      "timezone_invalid": "zona waktu tidak valid",
      "currency_invalid": "mata uang tidak valid"
    },
    "bindings": {
      "title": "Permintaan koneksi agregator",
      "hint": "Hub meminta untuk menghubungkan agregator ke restoran. Setelah diterima, koneksi muncul di kartu restoran tanpa kunci terpisah.",
      "accept": "Terima",
      "reject": "Tolak permintaan",
      "rejectDescription": "Permintaan ditolak dan koneksi agregator tidak dibuat.",
      "providerRestaurant": "ID toko di penyedia",
      "namespaceUnknown": "Tidak diberikan — namespace tidak diketahui",
      "reviewNamespace": "Saya telah memeriksa restoran, penyedia, lingkungan, akun, dan ID toko di atas. Konfirmasi ini tidak menggantikan verifikasi eksternal penyedia.",
      "empty": "Tidak ada permintaan."
    },
    "bindingStates": {
      "pending": "Menunggu keputusan",
      "accepted": "Diterima",
      "rejected": "Ditolak"
    },
    "audit": {
      "title": "Catatan aktivitas",
      "hint": "Tindakan operator dan hub pada koneksi server, termasuk sakelar utama.",
      "empty": "Belum ada entri.",
      "actorHub": "Pihak hub",
      "actorEmployee": "Karyawan {id}",
      "viaSupport": "melalui dukungan platform",
      "actions": {
        "settings_enabled": "Koneksi masuk dinyalakan",
        "settings_disabled": "Koneksi masuk dimatikan",
        "connection_created": "Koneksi dibuat",
        "connection_requested": "Hub mengirim permintaan",
        "connection_accepted": "Permintaan hub diterima",
        "connection_rejected": "Permintaan hub ditolak",
        "connection_disabled": "Koneksi dinonaktifkan",
        "credential_rotation_requested": "Rotasi terencana diminta",
        "credential_rotation_cancelled": "Rotasi terencana dibatalkan",
        "credential_picked_up": "Hub mengambil token baru",
        "credential_activated": "Token baru diaktifkan",
        "credential_issued": "Token diterbitkan",
        "credential_revoked": "Token dicabut",
        "restaurant_excluded": "Restoran disembunyikan dari hub",
        "restaurant_included": "Restoran dibagikan ke hub",
        "binding_request_created": "Permintaan agregator diterima masuk",
        "binding_request_accepted": "Permintaan agregator disetujui",
        "binding_request_rejected": "Permintaan agregator ditolak"
      }
    },
    "token": {
      "title": "Token hub",
      "warning": "Token ditampilkan sekali dan tidak disimpan di Cloud. Salin sekarang dan berikan kepada hub bersama alamatnya. Token yang hilang tidak dapat dipulihkan — gunakan rotasi darurat.",
      "urlLabel": "Alamat machine API untuk hub",
      "urlHint": "Pastikan hub dapat menjangkau alamat ini dari jaringan luar.",
      "tokenLabel": "Token akses",
      "copy": "Salin",
      "copied": "Tersalin",
      "copyFailed": "Gagal menyalin. Pilih nilainya dan salin secara manual.",
      "saved": "Saya sudah menyimpan token",
      "close": "Tutup",
      "closeTitle": "Tutup tanpa menyimpan token?",
      "closeDescription": "Token tidak akan ditampilkan lagi. Jika belum disimpan, rotasi darurat diperlukan.",
      "closeConfirm": "Tutup dan lupakan token",
      "closeCancel": "Kembali ke token",
      "replayed": "Perintah sudah pernah dijalankan: token ditampilkan sekali dan tidak dapat diterbitkan ulang. Jika belum disimpan, gunakan rotasi darurat."
    },
    "errors": {
      "revision_conflict": "Data berubah di jendela lain. Data dimuat ulang — ulangi tindakan.",
      "idempotency_conflict": "Perintah ini sudah dijalankan dengan data lain. Muat ulang dan ulangi tindakan.",
      "hub_connection_limit_reached": "Sudah ada koneksi hub aktif. Nonaktifkan untuk membuat yang baru.",
      "hub_connection_state_conflict": "Tindakan tidak tersedia pada status koneksi saat ini. Muat ulang data.",
      "integration_binding_duplicate": "Koneksi agregator ini ke restoran sudah diterima.",
      "hub_connections_disabled": "Koneksi hub masuk dimatikan.",
      "hub_connection_pending": "Koneksi hub belum diterima.",
      "license_entitlement_required": "Tindakan memerlukan langganan Cloud yang aktif.",
      "scope_denied": "Izin tidak cukup untuk pengaturan server pengiriman.",
      "ingress_unavailable": "Koneksi server hub tidak tersedia: periksa konfigurasi server atau coba lagi nanti.",
      "invalid_payload": "Cloud menolak perintah. Muat ulang dan ulangi tindakan.",
      "resource_not_found": "Koneksi, restoran, atau permintaan tidak ditemukan. Muat ulang data."
    }
  },
  "restaurantWorkspace": {
    "restaurant": "Restoran",
    "sectionsLabel": "Bagian pengaturan",
    "connected": "Kasir terhubung",
    "saved": "Disimpan. Perubahan akan dikirim ke kasir restoran.",
    "savedScope": "Disimpan",
    "unsaved": "Perubahan belum disimpan",
    "currencyLocked": "Mata uang dipilih saat restoran dibuat dan tidak dapat diubah.",
    "archive": "Arsipkan",
    "archiveConfirm": "Arsipkan restoran? Riwayat penjualan dan stok dipertahankan.",
    "licenseRequired": "Bagian ini memerlukan lisensi",
    "licenseRequiredBody": "Periksa modul aktif di Lisensi.",
    "noAccess": "Akses ditolak",
    "noAccessBody": "Izin pengelolaan organisasi diperlukan untuk mengubah pengaturan ini.",
    "alwaysEnabled": "Selalu aktif",
    "value": "Nilai",
    "enabled": "Diaktifkan",
    "profile": "Profil",
    "otherCurrency": "Mata uang berbeda",
    "assignment": "Penetapan",
    "sourceRevision": "Revisi sumber",
    "replay": "Perhitungan ulang",
    "warehouses": "Gudang",
    "addWarehouse": "Tambah gudang",
    "printersEdgeOwned": "Printer diatur di kasir. Konfigurasinya dapat dilihat di sini.",
    "templateOverrides": "Templat restoran",
    "overrideTemplate": "Sesuaikan templat",
    "networkTemplatesApply": "Semua dokumen menggunakan templat jaringan.",
    "copyNetworkTemplate": "Mulai dari templat jaringan",
    "recipients": "Penerima laporan",
    "noRecipients": "Belum ada penerima. Tambahkan Telegram ke karyawan dengan akses restoran ini.",
    "employee": "Karyawan",
    "role": "Peran",
    "telegram": "Telegram",
    "providers": "Koneksi penyedia",
    "disableProvider": "Nonaktifkan koneksi",
    "keyRevoked": "Dicabut",
    "revokeKey": "Cabut kunci",
    "providerScopes": {
      "integration_read": "Baca restoran, menu, dan metode pembayaran",
      "orders_read": "Baca pesanan dan kejadian",
      "orders_write": "Buat pesanan dan hitung harga",
      "orders_cancel": "Minta pembatalan pesanan",
      "payments_write": "Kirim fakta pembayaran",
      "fulfillment_write": "Kirim fakta pemenuhan dan pengiriman",
      "catalog_import": "Impor menu agregator untuk ditinjau",
      "orders_sync": "Diagnostik sinkronisasi"
    },
    "keyCreated": "Dibuat",
    "keyStorageHash": "Diterbitkan Cloud",
    "keyStorageEnv": "Rahasia di lingkungan server",
    "providerConfirm": "Akses melalui koneksi atau kunci ini akan ditutup. Permintaan berjalan tidak dibatalkan.",
    "sections": {
      "main": "Umum",
      "floor": "Denah ruang",
      "kitchen": "Dapur dan gudang",
      "pos": "Kasir dan titik penjualan",
      "payment": "Pembayaran",
      "pricing": "Diskon dan pajak",
      "delivery": "Pengiriman",
      "print": "Pencetakan",
      "notify": "Notifikasi",
      "sync": "Pengiriman ke kasir"
    },
    "unitTitles": {
      "hall_section": "Bagian pramusaji",
      "kitchen_workshop": "Bagian dapur",
      "entrance": "Titik penjualan dan pintu masuk"
    },
    "providerFields": {
      "service_id": "Layanan",
      "merchant_account_id": "Akun merchant penyedia",
      "provider_environment": "Lingkungan penyedia",
      "scopes": "Tindakan yang diizinkan untuk hub"
    },
    "layout": {
      "x_percent": "X, %",
      "y_percent": "Y, %",
      "width_percent": "Lebar, %",
      "height_percent": "Tinggi, %",
      "shape": "Bentuk",
      "rectangle": "Persegi panjang",
      "circle": "Lingkaran",
      "rotation": "Rotasi, °",
      "invalid": "Periksa posisi, ukuran, dan rotasi: meja harus berada dalam denah. Lingkaran harus memiliki lebar dan tinggi yang sama.",
      "place": "Tempatkan pada denah",
      "instructions": "Pilih meja. Tombol panah memindahkan meja, Alt + panah mengubah ukurannya, Shift menggunakan langkah lebih kecil. Meja dapat diseret.",
      "unplaced": "Belum ditempatkan"
    }
  },
  "ringOperations": {
    "stopList": {
      "title": "Daftar penghentian penjualan",
      "active": "Pembatasan aktif",
      "review": "Permintaan kasir",
      "create": "Tambah pembatasan",
      "item": "Item",
      "reason": "Alasan",
      "source": "Sumber",
      "updated": "Diperbarui",
      "status": "Status",
      "assignee": "Penanggung jawab",
      "noAccess": "Izin pengelolaan organisasi diperlukan.",
      "search": "Cari item atau alasan",
      "allStates": "Semua status",
      "empty": "Belum ada entri",
      "approve": "Setujui",
      "requestChanges": "Minta perubahan",
      "reject": "Tolak",
      "conflict": "Kebijakan konflik",
      "device": "Server kasir",
      "reviewedBy": "Ditinjau oleh",
      "comment": "Komentar peninjauan",
      "unassigned": "Belum ditetapkan",
      "assign": "Simpan penetapan",
      "reasonHint": "Masukkan alasan untuk menolak atau meminta perubahan. Setelah kesalahan, muat ulang detail sebelum tindakan berikutnya.",
      "audit": "Riwayat penetapan",
      "noReason": "Tanpa komentar",
      "noAudit": "Belum ada penetapan",
      "entry": "Pembatasan penjualan",
      "quantityError": "Masukkan jumlah tidak negatif. Jumlah yang disimpan tidak dapat dikosongkan.",
      "activeEntry": "Pembatasan aktif",
      "states": {
        "pending": "Menunggu peninjauan",
        "approved": "Disetujui",
        "rejected": "Ditolak",
        "changes_requested": "Perubahan diminta"
      }
    },
    "analytics": {
      "revenue": "Pendapatan",
      "share": "Porsi"
    },
    "reports": {
      "tabs": {
        "all": "Ringkasan",
        "sales": "Penjualan dan penyelesaian pembayaran",
        "operations": "Pengembalian dana dan pembatalan",
        "kitchen": "Dapur",
        "stock": "Pergerakan stok"
      }
    },
    "licenses": {
      "module": "Modul",
      "code": "Kode",
      "identity": "Identitas lisensi"
    },
    "dashboard": {
      "unavailable": "Pemeriksaan tidak tersedia",
      "open": "Buka bagian"
    },
    "suppliers": {
      "noAccess": "Suplier dan harga pembelian memerlukan izin pengelolaan organisasi.",
      "search": "Cari suplier, kontak, atau ID pajak"
    },
    "delivery": {
      "title": "Pengiriman dan ambil sendiri",
      "manual": "Pesanan manual",
      "external": "Pesanan eksternal",
      "importNoAccess": "Peninjauan impor menu memerlukan izin pengelolaan organisasi.",
      "importEmpty": "Snapshot menu muncul setelah diterima dari penyedia yang terhubung.",
      "proof": "Bukti snapshot",
      "transfer": "Bukti pemindahan",
      "proofStates": {
        "current": "Snapshot saat ini dikonfirmasi",
        "proven": "Dikonfirmasi",
        "missing": "Bukti belum ada",
        "unknown": "Tanpa data"
      },
      "recipient": "Penerima",
      "mode": "Pemenuhan",
      "readyAt": "Siap pada",
      "order": "Urutan"
    }
  },
  "modifierNetwork": {
    "unlimited": "tanpa batas",
    "reloadPrice": "Muat ulang harga dan buang draf",
    "definitions": "Definisi jaringan",
    "restaurant": "Penetapan dan harga",
    "scopeHint": "Grup dan pilihan digunakan bersama di seluruh jaringan. Tetapkan grup ke restoran dan atur harga setiap pilihan sebelum menjualnya.",
    "range": "Jumlah",
    "allGroups": "Semua grup",
    "assigned": "Ditetapkan ke restoran",
    "linkedItem": "Item katalog terkait",
    "noLinkedItem": "Tanpa item terkait",
    "optionHint": "Setiap restoran memiliki harga pilihannya sendiri.",
    "price": "Harga",
    "priceHint": "Pilihan tanpa harga tersimpan tidak tersedia. Anda dapat menyimpan harga nol secara eksplisit.",
    "priceMissing": "Harga belum diatur",
    "available": "Tersedia untuk dijual",
    "selectRestaurant": "Pilih restoran pada header untuk mengubah penetapan, harga, dan tautan.",
    "deletedGroup": "Grup tidak tersedia",
    "deletedTarget": "Target tidak tersedia",
    "targetType": "Jenis target"
  },
  catalogReview: {
  "title": "Menunggu peninjauan",
  "newItem": "Item baru",
  "allStatuses": "Semua status",
  "empty": "Tidak ada usulan",
  "action": "Tindakan",
  "reason": "Alasan",
  "date": "Tanggal",
  "previous": "Sebelumnya",
  "next": "Berikutnya",
  "reviewer": "Manajer",
  "comment": "Komentar",
  "proposed": "Perubahan yang diusulkan",
  "approve": "Setujui",
  "requestChanges": "Minta perbaikan",
  "reject": "Tolak",
  "history": "Riwayat",
  "noHistory": "Belum ada riwayat",
  "statuses": {
    "pending": "Menunggu keputusan",
    "approved": "Disetujui",
    "rejected": "Ditolak",
    "changes_requested": "Perlu perbaikan"
  },
  "actions": {
    "create": "Buat item",
    "update": "Ubah item"
  },
  "auditActions": {
    "assigned": "Manajer ditetapkan",
    "unassigned": "Penetapan dihapus",
    "approved": "Disetujui",
    "rejected": "Ditolak",
    "changes_requested": "Perbaikan diminta"
  },
  "fields": {
    "kind": "Jenis",
    "name": "Nama",
    "sku": "SKU",
    "base_unit": "Satuan ukur",
    "accounting_category": "Tag"
  }
},
  catalogBrowse: {
  "allKinds": "Semua jenis",
  "allStatuses": "Semua status",
  "expand": "Buka folder",
  "collapse": "Tutup folder"
},
  staffRing: {
  "searchRoles": "Cari peran",
  "status": "Status",
  "employeeCount": "Karyawan",
  "editRole": "Edit peran"
},
  receiptRing: {
  "search": "Cari templat",
  "scope": "Cakupan",
  "allScopes": "Semua cakupan",
  "state": "Status",
  "inactive": "Tidak aktif"
},
  pricingNetwork: {
  "reorderPending": "Sebagian urutan telah disimpan. Periksa dan selesaikan pemindahan.",
  "reorderConflict": "Urutan berubah setelah pemindahan dimulai. Baca ulang aturan; status baru tidak ditimpa.",
  "rereadOrder": "Baca ulang urutan",
  "finishReorder": "Selesaikan pemindahan",
  "minorUnits": "unit terkecil mata uang",
  "fixedHint": "Jumlah menggunakan minor units. Penetapan restoran menggunakan presisi mata uang restoran.",
  "selectProfile": "Semua profil",
  "amountKind": "Jenis tarif",
  "percentage": "Persentase",
  "fixed": "Jumlah tetap"
},
  ringInventory: {
  "balances": "Saldo stok",
  "balancesEmpty": "Belum ada saldo stok",
  "recovery": "Perhitungan ulang dan pemulihan",
  "lastMovement": "Pergerakan terakhir",
  "lastSuccess": "Perhitungan berhasil terakhir",
  "affected": "Dokumen / item / gudang",
  "retryTitle": "Ulangi perhitungan?",
  "retryBody": "Tugas akan diantrekan kembali. Saldo dan biaya diperbarui setelah perhitungan selesai. Setelah kesalahan, muat ulang daftar terlebih dahulu.",
  "states": {
    "queued": "Diantrekan",
    "running": "Berjalan",
    "recalculating": "Sedang menghitung ulang",
    "completed": "Selesai",
    "failed": "Gagal",
    "consistent": "Aktual",
    "superseded": "Digantikan",
    "final": "Akhir",
    "estimated": "Perkiraan",
    "frozen": "Dibekukan",
    "needs_recalculation": "Perhitungan ulang diperlukan",
    "posted": "Dibukukan"
  },
  "created": "Dibuat"
},
  referenceBrowse: {
  "family": "Kelompok satuan",
  "canonical": "Satuan dasar",
  "precision": "Angka desimal",
  "dimensions": {
    "mass": "Massa",
    "volume": "Volume",
    "count": "Jumlah",
    "piece": "Jumlah",
    "other": "Lainnya"
  }
},
  common: {
  "yes": "Ya",
  "no": "Tidak",
  "cancel": "Batal",
  "save": "Simpan",
  "saving": "Menyimpan…",
  "loading": "Memuat…",
  "close": "Tutup"
},

  staffRoleFilters: {
  "parentRole": "Peran induk",
  "noParent": "Tanpa peran induk",
  "changeParent": "Ubah hubungan induk",
  "childRoles": "Peran anak",
  "selectedRoles": "Peran dalam tabel",
  "allRoles": "Semua peran",
  "selectRoles": "Pilih peran",
  "relatedRole": "Ditampilkan melalui hubungan dengan peran terpilih",
  "parentLinkHelp": "Hubungan digunakan dalam filter. Izin setiap peran tetap terpisah.",
  "familyHelp": "Pilih peran untuk menampilkannya bersama induk langsung dan peran anaknya.",
  "storageUnavailable": "Pilihan peran tidak dapat disimpan di browser ini. Pilihan berlaku hingga halaman ditutup."
},

  staffAccess: {
  "allGroups": "Semua kelompok izin",
  "chooseGroup": "Kelompok izin",
  "searchPermissions": "Cari izin",
  "matrixHelp": "Pilih izin satu per satu untuk peran baru.",
  "inheritedHelp": "Izin berasal dari peran. Tetapkan peran lain untuk mengubah akses karyawan.",
  "roleMatrix": "Matriks peran dan izin",
  "employeeMatrix": "Izin karyawan",
  "employeeList": "Daftar karyawan",
  "employeeHelp": "Bandingkan izin karyawan di sini. Akses diubah melalui penetapan peran; pengaturan individual tidak tersedia.",
  "roleHelp": "Peran berada di kolom dan grup izin di sebelah kiri. Buka grup lalu klik izin untuk langsung menyimpan perubahan.",
  "unsavedHelp": "Ada perubahan. Simpan setiap peran yang diubah dengan tombol di akhir barisnya.",
  "unsaved": "Belum disimpan",
  "unsavedAssignments": "Peran baru belum ditetapkan. Simpan setiap baris karyawan yang diubah.",
  "savePermissions": "Simpan izin",
  "cancelPermissions": "Batalkan perubahan izin",
  "assignRole": "Tetapkan peran",
  "saveRole": "Simpan peran karyawan",
  "cancelRole": "Batalkan penetapan peran",
  "missingRole": "Peran tidak tersedia",
  "allowed": "Diberikan",
  "denied": "Tidak diberikan",
  "allAllowed": "Semua izin",
  "noneAllowed": "Tanpa izin",
  "otherPermissions": "Izin lain yang dipertahankan",
  "emptyProfile": "Pengaturan khusus",
  "createHelp": "Pilih profil dan sesuaikan izinnya sebelum membuat peran.",
  "renameHelp": "Ubah nama di judul peran dan izin di grup yang dibuka.",
  "editEmployeeHelp": "Ubah nama, peran, akses restoran atau data masuk. Kata sandi atau PIN kosong mempertahankan akses saat ini.",
  "roleInTableHelp": "Pilih peran di formulir karyawan dan simpan untuk menerapkannya.",
  "groups": {
    "organization": "Seluruh organisasi",
    "cloud": "Akses dan pengaturan",
    "shift": "Shift pribadi",
    "cash": "Kasir",
    "sales": "Pesanan",
    "delivery": "Pengiriman dan ambil sendiri",
    "guests": "Tamu",
    "pricing": "Diskon dan biaya tambahan",
    "payments": "Pembayaran dan struk",
    "print": "Pencetakan",
    "checker": "Pemeriksaan tiket",
    "kitchen": "Dapur",
    "recipes": "Resep",
    "inventory": "Stok",
    "sync": "Pertukaran data"
  },
  "items": {
    "recipeView": "Lihat resep",
    "recipeEdit": "Edit resep",
    "recipeSubmit": "Ajukan resep untuk ditinjau",
    "recipeReview": "Tinjau resep",
    "orderDelete": "Hapus pesanan terbuka",
    "orderMenuRefresh": "Perbarui menu dalam pesanan terbuka",
    "discountRemove": "Hapus diskon"
  },
  "hiddenChanges": "Perubahan tersembunyi oleh filter",
  "clearFilters": "Tampilkan semua baris",
  "assignmentPreviewHelp": "Izin baru muncul setelah menyimpan peran."
},
  operationsUx: {
  "tickets": "Tiket",
  "businessDay": "Hari kerja",
  "saleRecords": "Catatan penjualan",
  "advancedFilters": "Cari berdasarkan ID sif atau nota",
  "identifiers": "Tampilkan ID",
  "technical": "Informasi teknis",
  "precheck": "Pranota",
  "salesPointScope": "Berlaku untuk penjualan dan penyelesaian pembayaran.",
  "operationScope": "Hanya berlaku untuk pengembalian dana dan pembatalan.",
  "unknownCatalogItem": "Item tanpa nama",
  "averageCooking": "Rata-rata waktu memasak antarbagian",
  "activityTitle": "Aktivitas restoran per hari",
  "activityDescription": "Jumlah catatan penjualan, dapur, dan stok untuk periode yang dipilih. Satu catatan tidak sama dengan satu item yang terjual.",
  "activityEmptyTitle": "Tidak ada catatan untuk periode ini",
  "activityEmptyDescription": "Pilih periode lain atau tunggu data dari restoran.",
  "cookingDescription": "Waktu memasak dan penyajian per bagian untuk periode yang dipilih.",
  "cookingEmptyTitle": "Belum ada data memasak",
  "cookingEmptyDescription": "Data muncul setelah hidangan disiapkan dan disajikan di restoran.",
  "stockDescription": "Jumlah masuk, keluar, dan perubahan bersih per item. Nilai negatif berarti jumlah keluar melebihi jumlah masuk pada periode ini.",
  "stockEmptyTitle": "Tidak ada pergerakan stok untuk periode ini",
  "stockEmptyDescription": "Pilih periode lain atau tunggu data stok diterima.",
  "operationDescription": "Pengembalian dana dan pembatalan pada periode yang dipilih, beserta jumlah dan alasan setiap transaksi.",
  "operationEmptyDescription": "Pilih periode lain atau reset filter.",
  "ticketDescription": "Aktivasi tiket dan hasil pemeriksaan per pintu masuk untuk periode yang dipilih.",
  "ticketEmptyDescription": "Data muncul setelah tiket diperiksa dan hasil diterima dari restoran."
},
  ux: {
  "networkPricingScope": "Aturan harga dan pajak ini digunakan bersama oleh seluruh jaringan. Pilih penerapannya di pengaturan masing-masing restoran.",
  "refresh": "Perbarui",
  "technicalDetails": "Rincian untuk dukungan",
  "orderContents": "Isi pesanan",
  "item": "Produk",
  "itemUnavailable": "Nama tidak tersedia",
  "quantity": "Kuantitas",
  "unitPrice": "Harga satuan",
  "orderTotal": "Jumlah pesanan",
  "orderContentsUnavailable": "Isi pesanan belum diterima",
  "readOnlyOrder": "Pesanan ini dibuat di kasir. Ubah pesanan dan terima pembayaran di kasir.",
  "editRestaurant": "Ubah pengaturan utama",
  "dashboardBlocksHelp": "Pilih yang ditampilkan dalam analitik. Perubahan langsung disimpan.",
  "employeeUnavailable": "Nama karyawan belum diterima",
  "stopListSources": {
    "cloud": "Dari kantor belakang",
    "edge": "Dari kasir",
    "edgeReview": "Dari kasir, disetujui",
    "other": "Sumber lain"
  },
  "numberingTargets": {
    "catalog_item_dish": "Hidangan",
    "catalog_item_good": "Barang",
    "catalog_item_semi_finished": "Produk setengah jadi",
    "stock_document_purchase": "Dokumen pembelian",
    "stock_document_inventory_count": "Penghitungan stok",
    "stock_document_waste": "Penghapusan stok",
    "stock_document_adjustment": "Penyesuaian stok",
    "stock_document_transfer": "Transfer",
    "finance_expense": 'Biaya',
    "delivery_order": "Pesanan pengiriman dan ambil sendiri"
  },
  "restaurantUnavailable": "Restoran tidak tersedia"
},
};
