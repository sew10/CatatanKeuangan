const form = document.querySelector('#formTransaksi');
const tombolTambah = document.querySelector('#tombolTambah');
const modalTambah = document.querySelector('#modalTambah');
const tombolTutupModal = document.querySelector('#tombolTutupModal');
const inputNama = document.querySelector('#inputNama');
const inputNominal = document.querySelector('#nominal');
const inputJenis = document.querySelector('#inputJenis');
const inputKategori = document.querySelector('#kategori');
const inputDompet = document.querySelector('#dompet');
const inputIcon = document.querySelector('#inputIcon');
const tanggal = document.querySelector('#tanggal');
const daftarTransaksi = document.querySelector('#daftarTransaksi');
const totalPemasukanEl = document.querySelector('#totalPemasukan');
const totalPengeluaranEl = document.querySelector('#totalPengeluaran');
const totalTabunganEl = document.querySelector('#totalTabungan');
const saldoEl = document.querySelector('#saldo');
const daftarTarget = document.querySelector('#daftarTarget');
const tombolTambahTarget = document.querySelector('#tombolTambahTarget');
const modalTarget = document.querySelector('#modalTarget');
const tombolTutupModalTarget = document.querySelector('#tombolTutupModalTarget');
const formTarget = document.querySelector('#formTarget');
const daftarDompet = document.querySelector('#daftarDompet');
const modalNabung = document.querySelector('#modalNabung');
const tombolTutupModalNabung = document.querySelector('#tombolTutupModalNabung');
const formNabung = document.querySelector('#formNabung');
let idTargetDipilih = null;

/* ===== State ===== */
let semuaTransaksi = JSON.parse(localStorage.getItem('dataTransaksi')) || [];
let semuaDompet = JSON.parse(localStorage.getItem('dataDompet')) || [];
let semuaTarget = JSON.parse(localStorage.getItem('dataTarget')) || [];
let currentFilter = 'semua';
let filterRincian = 'semua';
let idTransaksiDiedit = null;
let idTargetDiedit = null;

/* Migrasi data lama */
semuaTransaksi = semuaTransaksi.map(t => ({
    ...t,
    id: t.id || Date.now() + Math.random()
}));

semuaTarget = semuaTarget.map(t => ({
    ...t,
    icon: t.icon || '🎯',
    tanggalTarget: t.tanggalTarget || '',
    riwayat: t.riwayat || []
}));

if (semuaDompet.length === 0) {
    semuaDompet = [
        { id: 1, nama: 'Uang Tunai', tipe: 'cash', warna: '#FCD34D' },
        { id: 2, nama: 'Bank BRI', tipe: 'bank', warna: '#3B82F6' },
        { id: 3, nama: 'Dompet Digital', tipe: 'digital', warna: '#A855F7' }
    ];
    simpanDompet();
}

function simpanTransaksi() {
    localStorage.setItem('dataTransaksi', JSON.stringify(semuaTransaksi));
}

function simpanDompet() {
    localStorage.setItem('dataDompet', JSON.stringify(semuaDompet));
}

function tambahDompet(nama, tipe, warna) {
    const baru = { id: Date.now() + Math.random(), nama, tipe, warna };
    semuaDompet.push(baru);
    simpanDompet();
    renderOpsiDompet();
    tampilkanSaldoDompet();
    return baru;
}

document.querySelector('#btnTambahBankBaru').addEventListener('click', function() {
    const inputBank = document.querySelector('#inputBankBaru');
    const namaBank = inputBank.value.trim();

    if (!namaBank) {
        alert('Masukkan nama bank/dompet dulu ya');
        return;
    }

    // Cek biar gak dobel nama yang sama
    const sudahAda = semuaDompet.some(d => d.nama.toLowerCase() === namaBank.toLowerCase());
    if (sudahAda) {
        alert('Nama ini sudah ada di daftar sumber dana');
        return;
    }

    // Warna acak dari beberapa pilihan, biar bervariasi
    const pilihanWarna = ['#F59E0B', '#EC4899', '#8B5CF6', '#14B8A6', '#F97316'];
    const warnaAcak = pilihanWarna[Math.floor(Math.random() * pilihanWarna.length)];

    tambahDompet(namaBank, 'bank', warnaAcak);

    alert(namaBank + ' berhasil ditambahkan!');
    inputBank.value = '';
});

function hapusDompet(id) {
    semuaDompet = semuaDompet.filter(d => d.id !== id);
    simpanDompet();
    renderOpsiDompet();
    tampilkanSaldoDompet();
}

function dompetDariId(id) {
    return semuaDompet.find(d => d.id === id);
}

/* ===== Helper ===== */
function formatRupiah(angka) {
    return angka.toLocaleString('id-ID', { minimumFractionDigits: 0, maximumFractionDigits: 0 });
}

function tampilkanBulanSekarang() {
    const bulanTampil = document.querySelector('#bulanTampil');
    if (!bulanTampil) return;

    bulanTampil.textContent = new Date().toLocaleDateString('id-ID', {
        month: 'short',
        year: 'numeric'
    });
}

function formatTanggal(tanggalISO) {
    const opsi = { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' };
    return new Date(tanggalISO).toLocaleDateString('id-ID', opsi);
}

function iconJenis(jenis) {
    return { pemasukan: '💰', pengeluaran: '🛒', tabungan: '🏡' }[jenis] || '📝';
}

function kelasJenis(jenis) {
    return { pemasukan: 'income', pengeluaran: 'expense', tabungan: 'saving' }[jenis] || 'expense';
}

function tandaJenis(jenis) {
    return { pemasukan: '+', pengeluaran: '-', tabungan: '-' }[jenis] || '-';
}

function iconDompet(tipe) {
    return { cash: '💵', bank: '🏦', digital: '👛' }[tipe] || '💳';
}

/* ===== Navigasi halaman ===== */
function showPage(pageId) {
    document.querySelectorAll('.halaman').forEach(h => h.classList.add('hidden'));
    const target = document.getElementById(pageId);
    if (target) target.classList.remove('hidden');

    document.querySelectorAll('.nav-item').forEach(b => b.classList.remove('active'));
    const activeBtn = document.querySelector(`.nav-item[data-page="${pageId.replace('halaman', '').toLowerCase()}"]`);
    if (activeBtn) activeBtn.classList.add('active');

    if (pageId === 'halamanBeranda') {
        hitungSemua();
        tampilkanSaldoDompet();
    } else if (pageId === 'halamanTarget') {
        tampilkanTarget();
    }
}

/* ===== Transaksi ===== */
function buatBarisTransaksi(transaksi) {
    const baris = document.createElement('div');
    baris.className = 'transaction-item';

    const jenis = transaksi.jenis;
    const cls = kelasJenis(jenis);
    const tanda = tandaJenis(jenis);

    baris.innerHTML = `
        <span class="transaction-icon ${cls}">${transaksi.icon || iconJenis(jenis)}</span>
        <div class="transaction-info">
            <div class="transaction-name">${transaksi.nama}</div>
            <div class="transaction-subtitle">${transaksi.dompet || '-'} • ${transaksi.kategori || '-'}</div>
        </div>
        <span class="transaction-amount ${cls}">${tanda} Rp${formatRupiah(transaksi.nominal)}</span>
    `;

    const actions = document.createElement('div');
    actions.className = 'transaction-actions';

    const editBtn = document.createElement('button');
    editBtn.type = 'button';
    editBtn.className = 'action-btn edit';
    editBtn.textContent = '✏️';
    editBtn.title = 'Edit transaksi';
    editBtn.addEventListener('click', function(e) {
        e.stopPropagation();
        bukaEditTransaksi(transaksi.id);
    });

    const deleteBtn = document.createElement('button');
    deleteBtn.type = 'button';
    deleteBtn.className = 'action-btn delete';
    deleteBtn.textContent = '🗑️';
    deleteBtn.title = 'Hapus transaksi';
    deleteBtn.addEventListener('click', function(e) {
        e.stopPropagation();
        hapusTransaksi(transaksi.id);
    });

    actions.appendChild(editBtn);
    actions.appendChild(deleteBtn);
    baris.appendChild(actions);

    return baris;
}

function hitungSemua() {
    daftarTransaksi.innerHTML = '';

    let totalPemasukan = 0;
    let totalPengeluaran = 0;
    let totalTabungan = 0;

    let data = semuaTransaksi;
    if (currentFilter === 'pemasukan') {
        data = semuaTransaksi.filter(t => t.jenis === 'pemasukan');
    } else if (currentFilter === 'pengeluaran') {
        data = semuaTransaksi.filter(t => t.jenis === 'pengeluaran');
    } else if (currentFilter === 'tabungan') {
        data = semuaTransaksi.filter(t => t.jenis === 'tabungan');
    }

    const terurut = [...data].sort((a, b) => new Date(b.tanggal) - new Date(a.tanggal));
    const kelompok = {};

    terurut.forEach(function(transaksi) {
        if (!kelompok[transaksi.tanggal]) {
            kelompok[transaksi.tanggal] = [];
        }
        kelompok[transaksi.tanggal].push(transaksi);
    });

    for (const tgl in kelompok) {
        const grupTanggal = document.createElement('div');
        grupTanggal.className = 'date-group';
        grupTanggal.innerHTML = `<h3>${formatTanggal(tgl)}</h3>`;
        daftarTransaksi.appendChild(grupTanggal);

        kelompok[tgl].forEach(function(transaksi) {
            daftarTransaksi.appendChild(buatBarisTransaksi(transaksi));

            if (transaksi.jenis === 'pemasukan') totalPemasukan += transaksi.nominal;
            else if (transaksi.jenis === 'pengeluaran') totalPengeluaran += transaksi.nominal;
            else if (transaksi.jenis === 'tabungan') totalTabungan += transaksi.nominal;
        });
    }

    if (data.length === 0) {
        daftarTransaksi.innerHTML = '<p style="padding: 32px 16px; text-align: center; color: #9CA3AF;">Belum ada transaksi.</p>';
    }

    totalPemasukanEl.textContent = formatRupiah(totalPemasukan);
    totalPengeluaranEl.textContent = formatRupiah(totalPengeluaran);
    totalTabunganEl.textContent = formatRupiah(totalTabungan);
    const saldo = totalPemasukan - totalPengeluaran - totalTabungan;
    saldoEl.textContent = formatRupiah(saldo);
}

function hapusTransaksi(id) {
    if (!confirm('Hapus transaksi ini?')) return;
    semuaTransaksi = semuaTransaksi.filter(t => t.id !== id);
    simpanTransaksi();
    hitungSemua();
    tampilkanSaldoDompet();
}

function bukaEditTransaksi(id) {
    const t = semuaTransaksi.find(x => x.id === id);
    if (!t) return;

    idTransaksiDiedit = id;
    document.querySelector('.modal-header h2').textContent = 'Edit Transaksi';
    document.querySelector('.btn-save').textContent = 'Simpan Perubahan';

    inputNama.value = t.nama;
    inputNominal.value = t.nominal.toLocaleString('id-ID');
    inputJenis.value = t.jenis;
    inputKategori.value = t.kategori || '';
    renderOpsiDompet();
    inputDompet.value = t.dompet;
    tanggal.value = t.tanggal;
    inputIcon.value = t.icon || '';

    modalTambah.classList.remove('hidden');
}

function resetFormTambah() {
    idTransaksiDiedit = null;
    document.querySelector('.modal-header h2').textContent = 'Tambah Transaksi';
    document.querySelector('.btn-save').textContent = 'Simpan Transaksi';
    form.reset();
}

/* ===== Form Transaksi ===== */
form.addEventListener('submit', function(event) {
    event.preventDefault();

    const nama = inputNama.value.trim();
    const nominal = Number(inputNominal.value.replace(/\./g, ''));
    const jenis = inputJenis.value;
    const kategori = inputKategori.value;
    const tgl = tanggal.value;
    const wallet = inputDompet.value;

    if (!nama || !nominal || nominal <= 0 || !tgl || !wallet) {
        alert('Silakan isi semua field dengan valid');
        return;
    }

    const iconManual = inputIcon.value.trim();

    const transaksiBaru = {
        id: idTransaksiDiedit || (Date.now() + Math.random()),
        nama,
        nominal,
        jenis,
        kategori,
        tanggal: tgl,
        dompet: wallet,
        icon: iconManual || iconJenis(jenis)
    };

    if (idTransaksiDiedit) {
        const index = semuaTransaksi.findIndex(t => t.id === idTransaksiDiedit);
        if (index !== -1) semuaTransaksi[index] = transaksiBaru;
    } else {
        semuaTransaksi.push(transaksiBaru);
    }

    simpanTransaksi();
    hitungSemua();
    tampilkanSaldoDompet();
    resetFormTambah();
    modalTambah.classList.add('hidden');
});

inputNominal.addEventListener('input', function() {
    let angkaMurni = this.value.replace(/[^\d]/g, '');
    this.value = angkaMurni ? Number(angkaMurni).toLocaleString('id-ID') : '';
});

tombolTambah.addEventListener('click', function() {
    tanggal.valueAsDate = new Date();
    renderOpsiDompet();
    resetFormTambah();
    modalTambah.classList.remove('hidden');
});

tombolTutupModal.addEventListener('click', function() {
    modalTambah.classList.add('hidden');
    resetFormTambah();
});

modalTambah.addEventListener('click', function(e) {
    if (e.target === modalTambah) {
        modalTambah.classList.add('hidden');
        resetFormTambah();
    }
});

/* ===== Dompet ===== */
function renderOpsiDompet() {
    inputDompet.innerHTML = '';
    semuaDompet.forEach(function(d) {
        const opsi = document.createElement('option');
        opsi.value = d.nama;
        opsi.textContent = d.nama;
        inputDompet.appendChild(opsi);
    });
}

function tampilkanSaldoDompet() {
    if (!daftarDompet) return;
    daftarDompet.innerHTML = '';

    const saldo = {};
    semuaDompet.forEach(function(d) {
        saldo[d.nama] = 0;
    });

    semuaTransaksi.forEach(function(transaksi) {
        if (!saldo[transaksi.dompet]) saldo[transaksi.dompet] = 0;
        if (transaksi.jenis === 'pemasukan') {
            saldo[transaksi.dompet] += transaksi.nominal;
        } else if (transaksi.jenis === 'tabungan') {
            // tabungan tidak mengurangi dompet
        } else {
            saldo[transaksi.dompet] -= transaksi.nominal;
        }
    });

    let totalSemua = 0;
    semuaDompet.forEach(function(d) {
        totalSemua += Math.max(0, saldo[d.nama] || 0);
    });

    semuaDompet.forEach(function(d) {
        const nilai = saldo[d.nama] || 0;
        const persen = totalSemua > 0 ? Math.round((Math.max(0, nilai) / totalSemua) * 100) : 0;

        const kartu = document.createElement('div');
        kartu.className = 'wallet-card';
        kartu.innerHTML = `
            <div class="wallet-icon-circle" style="background:${d.warna}22;">${iconDompet(d.tipe)}</div>
            <p class="wallet-nama">${d.nama}</p>
            <h3 class="wallet-nominal">Rp${formatRupiah(nilai)}</h3>
            <p class="wallet-persen" style="color:${d.warna};">${persen}%</p>
            <div class="progress-bar-bg">
                <div class="progress-bar-fill" style="width:${persen}%; background:${d.warna};"></div>
            </div>
        `;

        kartu.addEventListener('click', function() {
            bukaDetailDompet(d.nama);
        });

        daftarDompet.appendChild(kartu);
    });
}

function bukaDetailDompet(nama) {
    showPage('halamanDetailDompet');
    document.querySelector('#namaDompetTerpilih').textContent = nama;

    let saldoDompet = 0;
    semuaTransaksi.forEach(function(transaksi) {
        if (transaksi.dompet === nama) {
            if (transaksi.jenis === 'pemasukan') {
                saldoDompet += transaksi.nominal;
            } else if (transaksi.jenis === 'tabungan') {
                // saldo dompet tidak berkurang untuk tabungan
            } else {
                saldoDompet -= transaksi.nominal;
            }
        }
    });
    document.querySelector('#saldoDompetTerpilih').textContent = formatRupiah(saldoDompet);

    const transaksiDompet = semuaTransaksi
        .filter(function(transaksi) { return transaksi.dompet === nama; })
        .sort(function(a, b) { return new Date(b.tanggal) - new Date(a.tanggal); });

    const wadahRiwayat = document.querySelector('#riwayatDompetTerpilih');
    wadahRiwayat.innerHTML = '';

    if (transaksiDompet.length === 0) {
        wadahRiwayat.innerHTML = '<p style="padding: 16px; color: #6B7280;">Belum ada transaksi di sumber dana ini.</p>';
        return;
    }

    transaksiDompet.forEach(function(transaksi) {
        wadahRiwayat.appendChild(buatBarisTransaksi(transaksi));
    });
}

function bukaRincianSaldo() {
    showPage('halamanRincianSaldo');

    let total = 0;
    semuaTransaksi.forEach(function(t) {
        if (t.jenis === 'pemasukan') total += t.nominal;
        else total -= t.nominal;
    });
    document.querySelector('#totalSaldoRincian').textContent = formatRupiah(total);
    tampilkanSaldoDompet();
    tampilkanRiwayatRincian();
}

function tampilkanRiwayatRincian() {
    const wadah = document.querySelector('#daftarTransaksiRincian');
    if (!wadah) return;
    wadah.innerHTML = '';

    let data = semuaTransaksi;
    if (filterRincian !== 'semua') {
        data = semuaTransaksi.filter(t => t.jenis === filterRincian);
    }

    const terurut = [...data].sort((a, b) => new Date(b.tanggal) - new Date(a.tanggal));
    const kelompok = {};

    terurut.forEach(function(t) {
        if (!kelompok[t.tanggal]) kelompok[t.tanggal] = [];
        kelompok[t.tanggal].push(t);
    });

    for (const tgl in kelompok) {
        const grup = document.createElement('div');
        grup.className = 'date-group';
        grup.innerHTML = `<h3>${formatTanggal(tgl)}</h3>`;
        wadah.appendChild(grup);

        kelompok[tgl].forEach(function(t) {
            wadah.appendChild(buatBarisTransaksi(t));
        });
    }

    if (data.length === 0) {
        wadah.innerHTML = '<p style="padding: 32px 16px; text-align: center; color: #9CA3AF;">Belum ada transaksi.</p>';
    }
}

/* ===== Target ===== */
function simpanTarget() {
    localStorage.setItem('dataTarget', JSON.stringify(semuaTarget));
}

function tampilkanTarget() {
    daftarTarget.innerHTML = '';

    let totalTerkumpul = 0;
    let totalTarget = 0;

    if (semuaTarget.length === 0) {
        daftarTarget.innerHTML = '<p style="padding: 32px 16px; text-align: center; color: #9CA3AF;">Belum ada target. Yuk bikin target pertamamu!</p>';
    }

    semuaTarget.forEach(function(t) {
        totalTerkumpul += t.terkumpul;
        totalTarget += t.targetNominal;

        const persen = Math.min(100, Math.round((t.terkumpul / t.targetNominal) * 100));
        const warnaPersen = persen >= 75 ? '#10B981' : (persen >= 40 ? '#3B82F6' : '#EF4444');

        const tanggalTeks = t.tanggalTarget
            ? 'Target: ' + new Date(t.tanggalTarget).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })
            : '';

        const kartu = document.createElement('div');
        kartu.className = 'target-card';
        kartu.innerHTML = `
            <div class="target-card-top">
                <div class="target-icon-circle" style="background:${warnaPersen}22;">${t.icon}</div>
                <div class="target-info-utama">
                    <span class="target-nama">${t.nama}</span>
                    <span class="target-tanggal">${tanggalTeks}</span>
                </div>
                <span class="target-persen-pill" style="background:${warnaPersen}22; color:${warnaPersen};">${persen}%</span>
            </div>
            <div class="target-angka" style="margin-top:10px;">Rp${formatRupiah(t.terkumpul)} / Rp${formatRupiah(t.targetNominal)}</div>
            <div class="progress-bar-bg">
                <div class="progress-bar-fill" style="width: ${persen}%; background:${warnaPersen};"></div>
            </div>
            <div class="target-actions">
                 <button class="btn-nabung" data-id="${t.id}">+ Nabung</button>
                 <button class="btn-edit-target" data-id="${t.id}">Edit</button>
                 <button class="btn-hapus-target" data-id="${t.id}">Hapus</button>
            </div>
            <button class="tombol-riwayat" data-id="${t.id}">Lihat riwayat (${t.riwayat.length})</button>
            <div class="riwayat-nabung-list hidden" id="riwayat-${t.id}"></div>
        `;
        daftarTarget.appendChild(kartu);
    });

    document.querySelector('#totalTerkumpulSemua').textContent = formatRupiah(totalTerkumpul);
    document.querySelector('#totalTargetSemua').textContent = formatRupiah(totalTarget);

    document.querySelectorAll('.btn-nabung').forEach(function(btn) {
        btn.addEventListener('click', function() {
            idTargetDipilih = btn.dataset.id;
            document.querySelector('#inputNominalNabung').value = '';
            modalNabung.classList.remove('hidden');
        });
    });

    document.querySelectorAll('.btn-hapus-target').forEach(function(btn) {
        btn.addEventListener('click', function() {
            hapusTarget(btn.dataset.id);
        });
    });

    document.querySelectorAll('.btn-edit-target').forEach(function(btn) {
        btn.addEventListener('click', function() {
            bukaEditTarget(btn.dataset.id);
        });
    });

    document.querySelectorAll('.tombol-riwayat').forEach(function(btn) {
        btn.addEventListener('click', function() {
            tampilkanRiwayatTarget(btn.dataset.id);
        });
    });
}

function tampilkanRiwayatTarget(id) {
    const target = semuaTarget.find(t => t.id == id);
    const wadah = document.getElementById('riwayat-' + id);

    if (wadah.classList.contains('hidden')) {
        wadah.innerHTML = '';
        if (target.riwayat.length === 0) {
            wadah.innerHTML = '<p class="riwayat-nabung-item">Belum ada riwayat.</p>';
        } else {
            [...target.riwayat].reverse().forEach(function(r) {
                const tgl = new Date(r.tanggal).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' });
                wadah.innerHTML += `<div class="riwayat-nabung-item"><span>${tgl}</span><span>+ Rp${formatRupiah(r.jumlah)}</span></div>`;
            });
        }
        wadah.classList.remove('hidden');
    } else {
        wadah.classList.add('hidden');
    }
}

function hapusTarget(id) {
    if (!confirm('Hapus target ini?')) return;
    semuaTarget = semuaTarget.filter(t => t.id != id);
    simpanTarget();
    tampilkanTarget();
}

function bukaEditTarget(id) {
    const t = semuaTarget.find(x => x.id == id);
    if (!t) return;

    idTargetDiedit = id;
    document.querySelector('#modalTarget .modal-header h2').textContent = 'Edit Target';
    document.querySelector('#formTarget .btn-save').textContent = 'Simpan Perubahan';

    document.querySelector('#inputIconTarget').value = t.icon;
    document.querySelector('#inputNamaTarget').value = t.nama;
    document.querySelector('#inputNominalTarget').value = t.targetNominal.toLocaleString('id-ID');
    document.querySelector('#inputTanggalTarget').value = t.tanggalTarget;

    modalTarget.classList.remove('hidden');
}

function resetFormTarget() {
    idTargetDiedit = null;
    document.querySelector('#modalTarget .modal-header h2').textContent = 'Tambah Target';
    document.querySelector('#formTarget .btn-save').textContent = 'Simpan Target';
    formTarget.reset();
}

tombolTambahTarget.addEventListener('click', function() {
    resetFormTarget();
    modalTarget.classList.remove('hidden');
});

tombolTutupModalTarget.addEventListener('click', function() {
    modalTarget.classList.add('hidden');
});

tombolTutupModalNabung.addEventListener('click', function() {
    modalNabung.classList.add('hidden');
});

document.querySelector('#inputNominalNabung').addEventListener('input', function() {
    let angkaMurni = this.value.replace(/[^\d]/g, '');
    this.value = angkaMurni ? Number(angkaMurni).toLocaleString('id-ID') : '';
});

formNabung.addEventListener('submit', function(event) {
    event.preventDefault();

    const nominalInput = document.querySelector('#inputNominalNabung');
    const angka = Number(nominalInput.value.replace(/\./g, ''));

    if (!angka || angka <= 0) {
        alert('Masukkan angka yang valid');
        return;
    }

    const target = semuaTarget.find(t => t.id == idTargetDipilih);
    if (target) {
        target.terkumpul += angka;
        target.riwayat.push({
            tanggal: new Date().toISOString().split('T')[0],
            jumlah: angka
        });
        simpanTarget();
        tampilkanTarget();
    }

    modalNabung.classList.add('hidden');
});

formTarget.addEventListener('submit', function(event) {
    event.preventDefault();

    const nama = document.querySelector('#inputNamaTarget').value.trim();
    const nominal = Number(document.querySelector('#inputNominalTarget').value.replace(/\./g, ''));
    const icon = document.querySelector('#inputIconTarget').value.trim();
    const tanggalT = document.querySelector('#inputTanggalTarget').value;

    if (!nama || !nominal || nominal <= 0) {
        alert('Isi semua field dengan valid');
        return;
    }

    if (idTargetDiedit) {
        const target = semuaTarget.find(t => t.id == idTargetDiedit);
        if (target) {
            target.nama = nama;
            target.targetNominal = nominal;
            target.icon = icon || '🎯';
            target.tanggalTarget = tanggalT;
        }
    } else {
        semuaTarget.push({
            id: Date.now() + Math.random(),
            nama,
            icon: icon || '🎯',
            targetNominal: nominal,
            terkumpul: 0,
            tanggalTarget: tanggalT,
            riwayat: []
        });
    }

    simpanTarget();
    tampilkanTarget();
    modalTarget.classList.add('hidden');
    resetFormTarget();
});

document.querySelector('#inputNominalTarget').addEventListener('input', function() {
    let angkaMurni = this.value.replace(/[^\d]/g, '');
    this.value = angkaMurni ? Number(angkaMurni).toLocaleString('id-ID') : '';
});

/* ===== Filter & Nav Buttons ===== */
document.querySelectorAll('.filter-btn:not(.filter-rincian-btn)').forEach(function(btn) {
    btn.addEventListener('click', function() {
        document.querySelectorAll('.filter-btn:not(.filter-rincian-btn)').forEach(function(b) { b.classList.remove('active'); });
        btn.classList.add('active');
        currentFilter = btn.dataset.filter || 'semua';
        hitungSemua();
    });
});

document.querySelectorAll('.filter-rincian-btn').forEach(function(btn) {
    btn.addEventListener('click', function() {
        document.querySelectorAll('.filter-rincian-btn').forEach(function(b) { b.classList.remove('active'); });
        btn.classList.add('active');
        filterRincian = btn.dataset.filter || 'semua';
        tampilkanRiwayatRincian();
    });
});

document.querySelectorAll('.nav-item').forEach(function(btn) {
    btn.addEventListener('click', function() {
        const page = btn.dataset.page;
        if (page === 'beranda') showPage('halamanBeranda');
        else if (page === 'laporan') bukaRincianSaldo();
        else if (page === 'target') showPage('halamanTarget');
        else if (page === 'pengaturan') showPage('halamanPengaturan');
    });
});

document.querySelector('#kotakSaldo').addEventListener('click', bukaRincianSaldo);

document.querySelector('#tombolKembali').addEventListener('click', function() {
    showPage('halamanRincianSaldo');
});

document.querySelector('#tombolKembaliRincian').addEventListener('click', function() {
    showPage('halamanBeranda');
});

/* ===== Header buttons ===== */
document.getElementById('tombolKalender').addEventListener('click', function() {
    alert('Tanggal hari ini: ' + new Date().toLocaleDateString('id-ID'));
});

/* ===== Dropdown Menu ===== */
document.getElementById('tombolMenu').addEventListener('click', function(e) {
    e.stopPropagation();
    document.getElementById('dropdownMenu').classList.toggle('hidden');
});

document.addEventListener('click', function() {
    document.getElementById('dropdownMenu').classList.add('hidden');
});

document.getElementById('menuPengaturan').addEventListener('click', function() {
    showPage('halamanPengaturan');
});

document.getElementById('menuBackup').addEventListener('click', function() {
    bukaPilihanExport();
});

document.getElementById('menuTentang').addEventListener('click', function() {
    alert('Catatan Keuangan v1.0\n\nDibuat sendiri sambil belajar coding dari nol. 🎉');
});

/* ===== Export Data ===== */
function exportKeJSON() {
    const semuaData = {
        transaksi: semuaTransaksi,
        dompet: semuaDompet,
        target: semuaTarget,
        tanggalBackup: new Date().toISOString()
    };

    const teksJSON = JSON.stringify(semuaData, null, 2);
    const blob = new Blob([teksJSON], { type: 'application/json' });
    const url = URL.createObjectURL(blob);

    const link = document.createElement('a');
    link.href = url;
    link.download = 'backup-catatan-keuangan-' + new Date().toISOString().split('T')[0] + '.json';
    link.click();

    URL.revokeObjectURL(url);
}

function exportKeCSV() {
    if (semuaTransaksi.length === 0) {
        alert('Belum ada transaksi untuk di-export.');
        return;
    }

    let csv = 'Tanggal,Nama,Jenis,Kategori,Nominal,Dompet\n';

    const terurut = [...semuaTransaksi].sort((a, b) => new Date(a.tanggal) - new Date(b.tanggal));

    terurut.forEach(function(t) {
        const baris = [
            t.tanggal,
            '"' + t.nama.replace(/"/g, '""') + '"',
            t.jenis,
            '"' + (t.kategori || '-') + '"',
            t.nominal,
            '"' + t.dompet + '"'
        ].join(',');

        csv += baris + '\n';
    });

    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);

    const link = document.createElement('a');
    link.href = url;
    link.download = 'transaksi-' + new Date().toISOString().split('T')[0] + '.csv';
    link.click();

    URL.revokeObjectURL(url);
}

function bukaPilihanExport() {
    document.querySelector('#modalPilihanExport').classList.remove('hidden');
}

document.querySelector('#tombolTutupPilihanExport').addEventListener('click', function() {
    document.querySelector('#modalPilihanExport').classList.add('hidden');
});

document.querySelector('#pilihExportJSON').addEventListener('click', function() {
    exportKeJSON();
    document.querySelector('#modalPilihanExport').classList.add('hidden');
});

document.querySelector('#pilihExportCSV').addEventListener('click', function() {
    exportKeCSV();
    document.querySelector('#modalPilihanExport').classList.add('hidden');
});

document.querySelector('#tombolExport').addEventListener('click', bukaPilihanExport);

/* ===== Import Data ===== */
document.querySelector('#tombolImport').addEventListener('click', function() {
    document.querySelector('#inputFileImport').click();
});

document.querySelector('#inputFileImport').addEventListener('change', function(event) {
    const file = event.target.files[0];
    if (!file) return;

    const pembaca = new FileReader();

    pembaca.onload = function(e) {
        try {
            const dataBaru = JSON.parse(e.target.result);

            if (!dataBaru.transaksi || !dataBaru.dompet || !dataBaru.target) {
                alert('File tidak valid. Pastikan ini adalah file backup yang benar.');
                return;
            }

            const yakin = confirm('Import akan MENGGANTI semua data yang ada sekarang. Lanjutkan?');
            if (!yakin) return;

            localStorage.setItem('dataTransaksi', JSON.stringify(dataBaru.transaksi));
            localStorage.setItem('dataDompet', JSON.stringify(dataBaru.dompet));
            localStorage.setItem('dataTarget', JSON.stringify(dataBaru.target));

            alert('Data berhasil dipulihkan!');
            location.reload();
        } catch (error) {
            alert('Gagal membaca file. Pastikan formatnya benar.');
        }
    };

    pembaca.readAsText(file);
});

document.querySelector('#tombolResetData').addEventListener('click', function() {
    const yakin = confirm('Yakin mau hapus SEMUA data? Transaksi, dompet, dan target akan hilang permanen. Aksi ini tidak bisa dibatalkan!');

    if (yakin) {
        localStorage.removeItem('dataTransaksi');
        localStorage.removeItem('dataDompet');
        localStorage.removeItem('dataTarget');
        alert('Semua data sudah dihapus.');
        location.reload();
    }
});

/* ===== Init ===== */
showPage('halamanBeranda');
renderOpsiDompet();
hitungSemua();
tampilkanSaldoDompet();
tampilkanBulanSekarang();
