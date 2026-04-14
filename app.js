
const employees = {
    'SIS001': { name: 'Nabil Irsyad', jurusan: 'RPL', avatar: 'NI', color: 'from-blue-500 to-cyan-500' },
    'SIS002': { name: 'Nawaf', jurusan: 'RPL', avatar: 'N', color: 'from-pink-500 to-rose-500' },
    'SIS003': { name: 'Kyla gibly', jurusan: 'RPL', avatar: 'KG', color: 'from-emerald-500 to-teal-500' },
    'SIS004': { name: 'Perlita', jurusan: 'RPL', avatar: 'P', color: 'from-purple-500 to-violet-500' },
    'SIS005': { name: 'Hendy', jurusan: 'RPL', avatar: 'H', color: 'from-amber-500 to-orange-500' },
    'SIS006': { name: 'Bilal', jurusan: 'RPL', avatar: 'B', color: 'from-indigo-500 to-blue-500' },
    'SIS007': { name: 'Ridwan Badru', jurusan: 'RPL', avatar: 'RB', color: 'from-red-500 to-pink-500' },
    'SIS008': { name: 'Risda Aulia', jurusan: 'RPL', avatar: 'RA', color: 'from-teal-500 to-cyan-500' },
    'SIS009': { name: 'Syaputri Awaliah', jurusan: 'RPL', avatar: 'SA', color: 'from-fuchsia-500 to-purple-500' },
    'SIS010': { name: 'Rasya Aulia', jurusan: 'RPL', avatar: 'RA', color: 'from-lime-500 to-green-500' }
};

let html5QrCode;
let isScanning = false;
let attendanceData = JSON.parse(localStorage.getItem('attendanceDataV2')) || [];
let lastScannedCode = null;
let lastScanTime = 0;
let currentGeneratedId = '';
let currentScanMode = 'masuk'; // 'masuk' or 'pulang'

// Initialize
document.addEventListener('DOMContentLoaded', () => {
    createParticles();
    updateClock();
    setInterval(updateClock, 1000);
    loadAttendanceData();
    getCameras();
    renderAttendanceList();
    updateStatistics();
    
    // Set default date for rekap
    document.getElementById('rekap-date').valueAsDate = new Date();
    loadRekap();
});

// Page Navigation
function showPage(page) {
    document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
    document.getElementById(`page-${page}`).classList.add('active');
    
    document.getElementById('nav-scan').classList.toggle('nav-active', page === 'scan');
    document.getElementById('nav-generate').classList.toggle('nav-active', page === 'generate');
    document.getElementById('nav-rekap').classList.toggle('nav-active', page === 'rekap');
    
    if (page === 'generate' && isScanning) {
        stopScanner();
    }
    
    if (page === 'rekap') {
        loadRekap();
    }
}

// Scan Mode Toggle
function setScanMode(mode) {
    currentScanMode = mode;
    document.getElementById('mode-masuk').classList.toggle('active', mode === 'masuk');
    document.getElementById('mode-pulang').classList.toggle('active', mode === 'pulang');
    
    const badge = document.getElementById('scan-mode-badge');
    if (mode === 'masuk') {
        badge.textContent = 'MASUK';
        badge.className = 'px-3 py-1 rounded-full text-xs font-bold bg-emerald-500/20 text-emerald-400 border border-emerald-500/30';
    } else {
        badge.textContent = 'PULANG';
        badge.className = 'px-3 py-1 rounded-full text-xs font-bold bg-blue-500/20 text-blue-400 border border-blue-500/30';
    }
}

// Create Floating Particles
function createParticles() {
    const container = document.getElementById('particles');
    for (let i = 0; i < 50; i++) {
        const particle = document.createElement('div');
        particle.className = 'particle';
        particle.style.left = Math.random() * 100 + '%';
        particle.style.animationDelay = Math.random() * 20 + 's';
        particle.style.animationDuration = (15 + Math.random() * 10) + 's';
        container.appendChild(particle);
    }
}

// Clock
function updateClock() {
    const now = new Date();
    const timeStr = now.toLocaleTimeString('id-ID', { hour12: false });
    const dateStr = now.toLocaleDateString('id-ID', { 
        weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' 
    });
    
    document.getElementById('clock').textContent = timeStr;
    document.getElementById('date').textContent = dateStr;
}

// Camera Setup
async function getCameras() {
    try {
        const devices = await Html5Qrcode.getCameras();
        const select = document.getElementById('camera-select');
        
        if (devices && devices.length) {
            select.innerHTML = '<option value="">📷 Kamera Default</option>';
            devices.forEach((device, index) => {
                const option = document.createElement('option');
                option.value = device.id;
                option.text = `📹 ${device.label || `Kamera ${index + 1}`}`;
                select.appendChild(option);
            });
        }
    } catch (err) {
        console.error('Camera error:', err);
    }
}

// Start Scanner
async function startScanner() {
    const cameraId = document.getElementById('camera-select').value;
    
    try {
        html5QrCode = new Html5Qrcode("reader");
        
        const config = {
            fps: 10,
            qrbox: { width: 250, height: 250 },
            aspectRatio: 1.0
        };

        const cameraConfig = cameraId ? { deviceId: { exact: cameraId } } : { facingMode: "environment" };

        await html5QrCode.start(cameraConfig, config, onScanSuccess, onScanFailure);
        
        isScanning = true;
        updateUIState('online');
        
    } catch (err) {
        showToast('error', 'Gagal Memulai Scanner', err.message);
    }
}

// Stop Scanner
async function stopScanner() {
    if (html5QrCode && isScanning) {
        await html5QrCode.stop();
        isScanning = false;
        updateUIState('offline');
    }
}

// Update UI State
function updateUIState(state) {
    const startBtn = document.getElementById('btn-start');
    const stopBtn = document.getElementById('btn-stop');
    const overlay = document.getElementById('overlay-offline');
    const scanLine = document.getElementById('scan-line');
    const statusDot = document.getElementById('status-dot');
    const statusText = document.getElementById('status-text');

    if (state === 'online') {
        startBtn.classList.add('hidden');
        stopBtn.classList.remove('hidden');
        overlay.classList.add('hidden');
        scanLine.classList.remove('hidden');
        statusDot.className = 'w-3 h-3 rounded-full bg-green-400 shadow-lg shadow-green-400/50 animate-pulse';
        statusText.textContent = 'Online';
        statusText.className = 'text-sm font-medium text-green-400';
    } else {
        startBtn.classList.remove('hidden');
        stopBtn.classList.add('hidden');
        overlay.classList.remove('hidden');
        scanLine.classList.add('hidden');
        statusDot.className = 'w-3 h-3 rounded-full bg-red-500 shadow-lg shadow-red-500/50';
        statusText.textContent = 'Offline';
        statusText.className = 'text-sm font-medium text-red-400';
    }
}

// Scan Handlers
function onScanSuccess(decodedText) {
    const now = Date.now();
    if (decodedText === lastScannedCode && (now - lastScanTime) < 3000) return;
    
    lastScannedCode = decodedText;
    lastScanTime = now;
    
    if (currentScanMode === 'masuk') {
        processAttendanceMasuk(decodedText);
    } else {
        processAttendancePulang(decodedText);
    }
    
    showScanSuccess();
    playBeep();
}

function onScanFailure(error) {
    // Silent fail
}

// Process Absensi Masuk
function processAttendanceMasuk(id) {
    const now = new Date();
    const timeStr = now.toLocaleTimeString('id-ID', { hour12: false });
    const today = now.toDateString();
    
    const existingIndex = attendanceData.findIndex(record => 
        record.id === id && new Date(record.timestamp).toDateString() === today
    );

    let statusMasuk = 'Hadir';
    const hour = now.getHours();
    const minute = now.getMinutes();
    if (hour > 8 || (hour === 8 && minute > 15)) statusMasuk = 'Terlambat';

    const employee = employees[id];
    if (!employee) {
        showToast('error', 'ID Tidak Ditemukan', `${id} tidak terdaftar dalam sistem`);
        return;
    }

    const record = {
        id, 
        name: employee.name, 
        jurusan: employee.jurusan,
        avatar: employee.avatar, 
        color: employee.color,
        jamMasuk: timeStr,
        jamPulang: null,
        statusMasuk: statusMasuk,
        statusPulang: null,
        timestamp: now.toISOString(),
        date: today
    };

    if (existingIndex >= 0) {
        // Update hanya jam masuk jika sudah ada
        attendanceData[existingIndex].jamMasuk = timeStr;
        attendanceData[existingIndex].statusMasuk = statusMasuk;
        showToast('info', 'Jam Masuk Diperbarui', `${employee.name} - ${statusMasuk}`);
    } else {
        attendanceData.unshift(record);
        showToast('success', 'Absensi Masuk Berhasil', `${employee.name} ${statusMasuk.toLowerCase()}`);
    }

    saveAttendanceData();
    renderAttendanceList();
    updateStatistics();
    showRecentActivity('masuk', employee.name, statusMasuk, timeStr);
}

// Process Absensi Pulang
function processAttendancePulang(id) {
    const now = new Date();
    const timeStr = now.toLocaleTimeString('id-ID', { hour12: false });
    const today = now.toDateString();
    
    const existingIndex = attendanceData.findIndex(record => 
        record.id === id && new Date(record.timestamp).toDateString() === today
    );

    const employee = employees[id];
    if (!employee) {
        showToast('error', 'ID Tidak Ditemukan', `${id} tidak terdaftar dalam sistem`);
        return;
    }

    if (existingIndex < 0) {
        showToast('warning', 'Belum Absen Masuk', `${employee.name} belum melakukan absensi masuk hari ini`);
        return;
    }

    const record = attendanceData[existingIndex];
    
    // Hitung total jam kerja
    const jamMasuk = record.jamMasuk;
    const totalJam = calculateWorkingHours(jamMasuk, timeStr);
    
    // Tentukan status pulang (cepat/pulang/pulang)
    let statusPulang = 'pulang';
    const hour = now.getHours();
    if (hour < 11) statusPulang = 'Pulang Cepat';
    else if (hour >= 12) statusPulang = 'Pulang';

    record.jamPulang = timeStr;
    record.statusPulang = statusPulang;

    showToast('success', 'Absensi Pulang Berhasil', `${employee.name} Status Pulang`);

    saveAttendanceData();
    renderAttendanceList();
    updateStatistics();
    showRecentActivity('pulang', employee.name, statusPulang, timeStr);
}

// Calculate Working Hours
function calculateWorkingHours(masuk, pulang) {
    const [masukHour, masukMin] = masuk.split(':').map(Number);
    const [pulangHour, pulangMin] = pulang.split(':').map(Number);
    
    let totalMinutes = (pulangHour * 60 + pulangMin) - (masukHour * 60 + masukMin);
    if (totalMinutes < 0) totalMinutes += 24 * 60; // Handle overnight
    
    const hours = Math.floor(totalMinutes / 60);
    const minutes = totalMinutes % 60;
    
    return `${hours}j ${minutes}m`;
}

// Calculate Working Hours Decimal (for display)
function calculateWorkingHoursDecimal(masuk, pulang) {
    if (!masuk || !pulang) return 0;
    
    const [masukHour, masukMin] = masuk.split(':').map(Number);
    const [pulangHour, pulangMin] = pulang.split(':').map(Number);
    
    let totalMinutes = (pulangHour * 60 + pulangMin) - (masukHour * 60 + masukMin);
    if (totalMinutes < 0) totalMinutes += 24 * 60;
    
    return (totalMinutes / 60).toFixed(1);
}

function processManualInput() {
    const input = document.getElementById('manual-input');
    const id = input.value.trim().toUpperCase();
    if (id) {
        if (currentScanMode === 'masuk') {
            processAttendanceMasuk(id);
        } else {
            processAttendancePulang(id);
        }
        input.value = '';
        playBeep();
    }
}

// Visual Effects
function showScanSuccess() {
    const overlay = document.getElementById('overlay-success');
    overlay.classList.remove('hidden');
    overlay.classList.add('flex');
    
    setTimeout(() => {
        overlay.classList.add('hidden');
        overlay.classList.remove('flex');
    }, 1500);
}

function playBeep() {
    const audio = document.getElementById('beep-sound');
    audio.currentTime = 0;
    audio.play().catch(() => {});
}

// Toast Notification
function showToast(type, title, message) {
    const container = document.getElementById('toast-container');
    
    const toast = document.createElement('div');
    toast.className = `pointer-events-auto transform transition-all duration-300 translate-x-full`;
    
    let icon, colors;
    switch(type) {
        case 'success':
            icon = 'fa-check-circle';
            colors = 'from-green-500 to-emerald-600';
            break;
        case 'error':
            icon = 'fa-exclamation-circle';
            colors = 'from-red-500 to-rose-600';
            break;
        case 'warning':
            icon = 'fa-exclamation-triangle';
            colors = 'from-amber-500 to-orange-600';
            break;
        default:
            icon = 'fa-info-circle';
            colors = 'from-blue-500 to-cyan-600';
    }
    
    toast.innerHTML = `
        <div class="bg-gradient-to-r ${colors} text-white px-6 py-4 rounded-2xl shadow-2xl mb-3 flex items-center gap-4 min-w-[300px] border border-white/20">
            <div class="w-10 h-10 rounded-full bg-white/20 flex items-center justify-center flex-shrink-0">
                <i class="fas ${icon} text-xl"></i>
            </div>
            <div class="flex-1">
                <h4 class="font-bold text-sm">${title}</h4>
                <p class="text-xs text-white/90 mt-0.5">${message}</p>
            </div>
            <button onclick="this.parentElement.parentElement.remove()" class="text-white/70 hover:text-white">
                <i class="fas fa-times"></i>
            </button>
        </div>
    `;
    
    container.appendChild(toast);
    
    // Animate in
    setTimeout(() => {
        toast.classList.remove('translate-x-full');
    }, 10);
    
    // Auto remove
    setTimeout(() => {
        toast.classList.add('translate-x-full');
        setTimeout(() => toast.remove(), 300);
    }, 4000);
}

// Save & Load Data
function saveAttendanceData() {
    localStorage.setItem('attendanceDataV2', JSON.stringify(attendanceData));
    document.getElementById('last-updated').innerHTML = `
        <i class="fas fa-sync-alt text-green-400"></i>
        <span>Terakhir update: ${new Date().toLocaleTimeString('id-ID')}</span>
    `;
}

function loadAttendanceData() {
    const saved = localStorage.getItem('attendanceDataV2');
    if (saved) {
        attendanceData = JSON.parse(saved);
    }
}

// Render Attendance List
function renderAttendanceList() {
    const tbody = document.getElementById('attendance-list');
    const today = new Date().toDateString();
    
    const todayRecords = attendanceData.filter(record => 
        new Date(record.timestamp).toDateString() === today
    );
    
    if (todayRecords.length === 0) {
        tbody.innerHTML = `
            <tr id="empty-state">
                <td colspan="7" class="px-6 py-16 text-center">
                    <div class="flex flex-col items-center gap-4">
                        <div class="w-24 h-24 rounded-full bg-gradient-to-br from-gray-700 to-gray-900 flex items-center justify-center animate-pulse">
                            <i class="fas fa-inbox text-4xl text-gray-600"></i>
                        </div>
                        <div>
                            <p class="text-gray-400 text-lg font-medium">Belum ada data absensi</p>
                            <p class="text-gray-600 text-sm mt-1">Scan barcode untuk memulai pencatatan</p>
                        </div>
                    </div>
                </td>
            </tr>
        `;
        return;
    }
    
    tbody.innerHTML = todayRecords.map((record, index) => {
        const emp = employees[record.id] || { avatar: '??', color: 'from-gray-500 to-gray-600' };
        const jam = record.jamMasuk && record.jamPulang 
            ? calculateWorkingHours(record.jamMasuk, record.jamPulang)
            : '-';
        
        let statusBadge = '';
        if (record.statusMasuk === 'Terlambat') {
            statusBadge = `<span class="badge-terlambat px-3 py-1 rounded-full text-xs font-bold text-white">Terlambat</span>`;
        } else if (record.statusMasuk === 'Hadir') {
            statusBadge = `<span class="badge-hadir px-3 py-1 rounded-full text-xs font-bold text-white">Hadir</span>`;
        }
        
        let pulangBadge = '';
        if (record.jamPulang) {
            if (record.statusPulang === 'Pulang') {
                pulangBadge = `<span class="px-3 py-1 rounded-full text-xs font-bold text-white bg-gradient-to-r from-purple-500 to-pink-500">pulang</span>`;
            } else if (record.statusPulang === 'Pulang Cepat') {
                pulangBadge = `<span class="px-3 py-1 rounded-full text-xs font-bold text-white bg-gradient-to-r from-amber-500 to-orange-500">Cepat</span>`;
            } else {
                pulangBadge = `<span class="badge-pulang px-3 py-1 rounded-full text-xs font-bold text-white">Normal</span>`;
            }
        }
        
        return `
            <tr class="group hover:bg-white/5 transition-all">
                <td class="px-4 py-4 text-gray-400">${index + 1}</td>
                <td class="px-4 py-4 font-mono text-blue-400">${record.id}</td>
                <td class="px-4 py-4">
                    <div class="flex items-center gap-3">
                        <div class="w-10 h-10 rounded-full bg-gradient-to-br ${emp.color} flex items-center justify-center text-white font-bold text-sm shadow-lg">
                            ${emp.avatar}
                        </div>
                        <div>
                            <div class="font-semibold text-white">${record.name}</div>
                            <div class="text-xs text-gray-500">${record.jurusan}</div>
                        </div>
                    </div>
                </td>
                <td class="px-4 py-4 text-center">
                    <div class="text-white font-mono">${record.jamMasuk || '-'}</div>
                    ${statusBadge}
                </td>
                <td class="px-4 py-4 text-center">
                    <div class="text-white font-mono">${record.jamPulang || '-'}</div>
                    ${pulangBadge}
                </td>
                <td class="px-4 py-4 text-center">
                    <button onclick="deleteRecord('${record.id}')" class="text-red-400 hover:text-red-300 transition-colors p-2 hover:bg-red-500/10 rounded-lg">
                        <i class="fas fa-trash-alt"></i>
                    </button>
                </td>
            </tr>
        `;
    }).join('');
}

function deleteRecord(id) {
    if (confirm('Hapus data ini?')) {
        const today = new Date().toDateString();
        attendanceData = attendanceData.filter(record => 
            !(record.id === id && new Date(record.timestamp).toDateString() === today)
        );
        saveAttendanceData();
        renderAttendanceList();
        updateStatistics();
        showToast('success', 'Data Dihapus', 'Record berhasil dihapus');
    }
}

// Update Statistics
function updateStatistics() {
    const today = new Date().toDateString();
    const todayRecords = attendanceData.filter(record => 
        new Date(record.timestamp).toDateString() === today
    );
    
    const sudahMasuk = todayRecords.filter(r => r.jamMasuk).length;
    const sudahPulang = todayRecords.filter(r => r.jamPulang).length;
    
    document.getElementById('stat-masuk').textContent = sudahMasuk;
    document.getElementById('stat-pulang').textContent = sudahPulang;
}

// Show Recent Activity
function showRecentActivity(type, name, status, time,) {
    const panel = document.getElementById('recent-panel');
    const title = document.getElementById('recent-title');
    const content = document.getElementById('recent-content');
    const timeDisplay = document.getElementById('recent-time');
    
    panel.classList.remove('hidden');
    
    if (type === 'masuk') {
        title.textContent = 'Absensi Masuk Berhasil';
        content.innerHTML = `<span class="text-white font-semibold">${name}</span> <span class="text-gray-400">• ${status}</span>`;
        panel.className = 'glass-card rounded-3xl p-6 border-l-4 border-emerald-500 slide-in mt-6';
    } else {
        title.textContent = 'Absensi Pulang Berhasil';
        content.innerHTML = `<span class="text-white font-semibold">${name}</span> <span class="text-gray-400">• ${status}</span>`;
        panel.className = 'glass-card rounded-3xl p-6 border-l-4 border-blue-500 slide-in mt-6';
    }
    
    timeDisplay.textContent = time;
    
    // Hide after 5 seconds
    setTimeout(() => {
        panel.classList.add('hidden');
    }, 5000);
}

// Export Data
function exportData() {
    const today = new Date().toDateString();
    const todayRecords = attendanceData.filter(record => 
        new Date(record.timestamp).toDateString() === today
    );
    
    if (todayRecords.length === 0) {
        showToast('warning', 'Tidak Ada Data', 'Belum ada data untuk diexport');
        return;
    }
    
    let csv = 'No,Nipd,Nama,jurusan,Jam Masuk,Status Masuk,Jam Pulang,Status Pulang\\n';
    todayRecords.forEach((record, index) => {
        csv += `${index + 1},${record.nipd},${record.name},${record.jurusan},${record.jamMasuk || ''},${record.statusMasuk || ''},${record.jamPulang || ''},${record.statusPulang || ''}\\n`;
    });
    
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `absensi-${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    
    showToast('success', 'Export Berhasil', 'Data berhasil diexport ke CSV');
}

// Clear All Data
function clearAllData() {
    if (confirm('Hapus semua data absensi hari ini?')) {
        const today = new Date().toDateString();
        attendanceData = attendanceData.filter(record => 
            new Date(record.timestamp).toDateString() !== today
        );
        saveAttendanceData();
        renderAttendanceList();
        updateStatistics();
        showToast('success', 'Data Dihapus', 'Semua data hari ini telah dihapus');
    }
}

// Generator Functions
function selectEmployee(id, name, jurusan) {
    document.getElementById('gen-id').value = id;
    document.getElementById('gen-name').value = name;
    document.getElementById('gen-jurusan').value = jurusan;
    updatePreview();
    generateBarcode();
}

function updatePreview() {
    const id = document.getElementById('gen-id').value;
    const name = document.getElementById('gen-name').value;
    const jurusan = document.getElementById('gen-jurusan').value;
    
    if (id && name) {
        document.getElementById('preview-name').textContent = name;
        document.getElementById('preview-id').textContent = `ID: ${id}`;
        document.getElementById('preview-jurusan').textContent = jurusan;
    }
}

function generateBarcode() {
    const id = document.getElementById('gen-id').value.trim();
    const name = document.getElementById('gen-name').value.trim();
    
    if (!id || !name) {
        showToast('error', 'Data Tidak Lengkap', 'Harap isi NIPD dan Nama Siswa');
        return;
    }
    
    currentGeneratedId = id;
    
    // Show preview, hide empty state
    document.getElementById('preview-container').classList.remove('hidden');
    document.getElementById('preview-empty').classList.add('hidden');
    
    // Generate QR Code
    const qrContainer = document.getElementById('qrcode-display');
    qrContainer.innerHTML = '';
    new QRCode(qrContainer, {
        text: id,
        width: 200,
        height: 200,
        colorDark: '#1e293b',
        colorLight: '#f8fafc',
        correctLevel: QRCode.CorrectLevel.H
    });
    
    // Generate 1D Barcode
    JsBarcode('#barcode-display', id, {
        format: 'CODE128',
        lineColor: '#1e293b',
        background: '#ffffff',
        width: 2,
        height: 80,
        displayValue: true,
        fontSize: 16,
        font: 'monospace'
    });
    
    showToast('success', 'Barcode Generated', `Barcode untuk ${name} berhasil dibuat`);
}

function downloadQR() {
    const canvas = document.querySelector('#qrcode-display canvas');
    if (canvas) {
        const link = document.createElement('a');
        link.download = `qr-${currentGeneratedId}.png`;
        link.href = canvas.toDataURL();
        link.click();
        showToast('success', 'Downloaded', 'QR Code berhasil didownload');
    }
}

function downloadBarcode() {
    const svg = document.getElementById('barcode-display');
    if (svg) {
        const serializer = new XMLSerializer();
        const svgData = serializer.serializeToString(svg);
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');
        const img = new Image();
        
        img.onload = function() {
            canvas.width = img.width;
            canvas.height = img.height;
            ctx.drawImage(img, 0, 0);
            const link = document.createElement('a');
            link.download = `barcode-${currentGeneratedId}.png`;
            link.href = canvas.toDataURL();
            link.click();
            showToast('success', 'Downloaded', 'Barcode berhasil didownload');
        };
        
        img.src = 'data:image/svg+xml;base64,' + btoa(svgData);
    }
}

// Rekap Functions
function loadRekap() {
    const dateInput = document.getElementById('rekap-date').value;
    if (!dateInput) return;
    
    const selectedDate = new Date(dateInput).toDateString();
    const filteredData = attendanceData.filter(record => 
        new Date(record.timestamp).toDateString() === selectedDate
    );
    
    // Update summary
    const total = Object.keys(employees).length;
    const masuk = filteredData.filter(r => r.jamMasuk).length;
    const pulang = filteredData.filter(r => r.jamPulang).length;
    const terlambat = filteredData.filter(r => r.statusMasuk === 'Terlambat').length;
    
    document.getElementById('rekap-total').textContent = total;
    document.getElementById('rekap-masuk').textContent = masuk;
    document.getElementById('rekap-pulang').textContent = pulang;
    document.getElementById('rekap-terlambat').textContent = terlambat;
    
    // Render table
    const tbody = document.getElementById('rekap-list');
    if (filteredData.length === 0) {
        tbody.innerHTML = `
            <tr>
                <td colspan="6" class="px-6 py-12 text-center text-gray-500">
                    Tidak ada data untuk tanggal ini
                </td>
            </tr>
        `;
        return;
    }
    
    tbody.innerHTML = filteredData.map((record, index) => {
        const totalJam = record.jamMasuk && record.jamPulang 
            ? calculateWorkingHoursDecimal(record.jamMasuk, record.jamPulang)
            : '-';
        
        let statusClass = 'text-gray-400';
        let statusText = 'Belum Absen';
        
        if (record.jamPulang) {
            statusClass = 'text-blue-400';
            statusText = 'Hadir';
        } else if (record.jamMasuk) {
            statusClass = 'text-emerald-400';
            statusText = 'Masuk';
        }
        
        return `
            <tr class="hover:bg-white/5 transition-all">
                <td class="px-6 py-4 text-gray-400">${index + 1}</td>
                <td class="px-6 py-4">
                    <div class="font-semibold text-white">${record.name}</div>
                    <div class="text-xs text-gray-500">${record.id} • ${record.jurusan}</div>
                </td>
                <td class="px-6 py-4 text-center font-mono text-emerald-400">${record.jamMasuk || '-'}</td>
                <td class="px-6 py-4 text-center font-mono text-blue-400">${record.jamPulang || '-'}</td>
                <td class="px-6 py-4 text-center">
                    <span class="${statusClass} font-semibold text-sm">${statusText}</span>
                </td>
            </tr>
        `;
    }).join('');
}

function exportRekap() {
    const dateInput = document.getElementById('rekap-date').value;
    if (!dateInput) {
        showToast('warning', 'Pilih Tanggal', 'Silakan pilih tanggal terlebih dahulu');
        return;
    }
    
    const selectedDate = new Date(dateInput).toDateString();
    const filteredData = attendanceData.filter(record => 
        new Date(record.timestamp).toDateString() === selectedDate
    );
    
    if (filteredData.length === 0) {
        showToast('warning', 'Tidak Ada Data', 'Tidak ada data untuk tanggal ini');
        return;
    }
    
    let csv = 'Rekap Absensi Tanggal: ' + dateInput + '\\n\\n';
    csv += 'No,Nipd,Nama,Jurusan,Jam Masuk,Jam Pulang,Status\\n';
    
    filteredData.forEach((record, index) => {
        const Jam = record.jamMasuk && record.jamPulang 
            ? calculateWorkingHoursDecimal(record.jamMasuk, record.jamPulang)
            : '';
        let status = 'Belum Absen';
        if (record.jamPulang) status = 'Hadir';
        else if (record.jamMasuk) status = 'Masuk';
        
        csv += `${index + 1},${record.nipd},${record.name},${record.jurusan},${record.jamMasuk || ''},${record.jamPulang || ''},${status}\\n`;
    });
    
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `rekap-absensi-${dateInput}.csv`;
    a.click();
    
    showToast('success', 'Export Berhasil', 'Rekap berhasil diexport');
}