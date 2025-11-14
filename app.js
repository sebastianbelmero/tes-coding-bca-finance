document.addEventListener('DOMContentLoaded', () => {
    const ROLES = {
        KONSUMEN: 'Konsumen',
        SALES_DEALER: 'Sales Dealer',
        MARKETING: 'Marketing',
        ATASAN_MARKETING: 'Atasan Marketing',
        ADMIN_BACKOFFICE: 'Admin Backoffice'
    };

    const STATUSES = {
        DRAFT: { text: 'Draft', color: 'gray-500', icon: 'fa-pencil-alt' },
        SUBMITTED: { text: 'Submitted to Internal', color: 'blue-500', icon: 'fa-paper-plane' },
        APPROVED: { text: 'Approved', color: 'green-600', icon: 'fa-check-circle' },
        REJECTED: { text: 'Rejected', color: 'red-600', icon: 'fa-times-circle' },
        DOC_PRINTED: { text: 'Dokumen Dicetak', color: 'purple-600', icon: 'fa-print' },
        FUND_DISBURSED: { text: 'Dana Cair', color: 'yellow-500', icon: 'fa-money-bill-wave' }
    };

    let currentUserRole = null;
    let applications = [];

    const appContent = document.getElementById('app-content');
    const roleSelector = document.getElementById('role-selector');
    const modal = document.getElementById('modal');
    const modalTitle = document.getElementById('modal-title');
    const closeModalBtn = document.getElementById('close-modal-btn');
    const submissionForm = document.getElementById('submission-form');

    const getApplications = () => {
        const data = localStorage.getItem('creditApplications');
        return data ? JSON.parse(data) : [];
    };

    const saveApplications = (apps) => {
        localStorage.setItem('creditApplications', JSON.stringify(apps));
    };

    const generateId = () => `APP-${Date.now()}-${Math.floor(Math.random() * 1000)}`;

    const toNumber = (value) => {
        const parsed = Number(value);
        return Number.isNaN(parsed) ? 0 : parsed;
    };

    const openModal = () => {
        submissionForm.reset();
        modalTitle.textContent = 'Form Pengajuan Kredit Baru';
        modal.style.display = 'flex';
    };

    const closeModal = () => {
        modal.style.display = 'none';
    };

    const renderApp = () => {
        appContent.innerHTML = '';
        updateRoleButtons();

        if (!currentUserRole) {
            appContent.innerHTML = '<p class="text-center text-gray-500">Pilih peran di atas untuk memulai simulasi.</p>';
            return;
        }

        switch (currentUserRole) {
            case ROLES.KONSUMEN:
                renderKonsumenDashboard();
                break;
            case ROLES.SALES_DEALER:
                renderSalesDealerDashboard();
                break;
            case ROLES.MARKETING:
                renderMarketingDashboard();
                break;
            case ROLES.ATASAN_MARKETING:
                renderAtasanMarketingDashboard();
                break;
            case ROLES.ADMIN_BACKOFFICE:
                renderAdminBackofficeDashboard();
                break;
            default:
                appContent.innerHTML = '<p class="text-center text-gray-500">Peran tidak dikenal.</p>';
        }
    };

    const updateRoleButtons = () => {
        roleSelector.innerHTML = '';
        Object.values(ROLES).forEach((role) => {
            const button = document.createElement('button');
            button.textContent = role;
            button.className = 'role-btn py-2 px-4 rounded-lg transition duration-200 border border-gray-300 hover:bg-blue-100';
            if (role === currentUserRole) {
                button.classList.add('active');
            }
            button.addEventListener('click', () => {
                currentUserRole = role;
                renderApp();
            });
            roleSelector.appendChild(button);
        });
    };

    const createApplicationCard = (app, actionsHtml = '') => {
        const statusInfo = STATUSES[app.status] || STATUSES.DRAFT;
        return `
            <div class="border rounded-lg p-4 shadow-sm bg-white hover:shadow-md transition-all">
                <div class="flex justify-between items-center mb-3">
                    <span class="font-semibold text-lg">${app.konsumen.nama} (${app.konsumen.nik})</span>
                    <span class="text-sm font-medium text-${statusInfo.color} py-1 px-3 rounded-full bg-gray-100">
                        <i class="fas ${statusInfo.icon} mr-1"></i> ${statusInfo.text}
                    </span>
                </div>
                <p class="text-gray-600">${app.kendaraan.merk} ${app.kendaraan.model} (${app.kendaraan.warna})</p>
                <p class="text-gray-600 text-sm">Sales: ${app.salesDealerId}</p>
                <p class="text-gray-800 font-semibold mt-2">Harga: Rp ${new Intl.NumberFormat('id-ID').format(app.kendaraan.harga || 0)}</p>
                <div class="mt-4 pt-4 border-t border-gray-200">
                    ${actionsHtml}
                </div>
            </div>
        `;
    };

    const renderApplicationList = (title, appList, getActions = null) => {
        if (appList.length === 0) {
            return `<p class="text-gray-500 text-center">${title}: Tidak ada data.</p>`;
        }

        const cardsHtml = appList
            .map((app) => {
                const actionsHtml = getActions ? getActions(app) : '';
                return createApplicationCard(app, actionsHtml);
            })
            .join('');

        return `
            <h2 class="text-2xl font-bold text-gray-800 mb-4">${title} (${appList.length})</h2>
            <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                ${cardsHtml}
            </div>
        `;
    };

    const renderKonsumenDashboard = () => {
        appContent.innerHTML = `
            <h2 class="text-2xl font-bold text-gray-800 mb-4">Lacak Status Pengajuan Anda</h2>
            <div class="flex gap-4 mb-6">
                <input type="number" id="nik-search" placeholder="Masukkan NIK Anda" class="flex-grow p-3 border rounded-lg shadow-sm">
                <button id="search-btn" class="bg-blue-600 hover:bg-blue-700 text-white font-bold py-3 px-6 rounded-lg transition duration-200">
                    <i class="fas fa-search mr-2"></i>Cari
                </button>
            </div>
            <div id="status-result" class="bg-gray-50 p-6 rounded-lg hidden"></div>
        `;

        document.getElementById('search-btn').addEventListener('click', () => {
            const nik = document.getElementById('nik-search').value;
            const resultDiv = document.getElementById('status-result');
            if (!nik) {
                resultDiv.innerHTML = '<p class="text-red-600">Silakan masukkan NIK.</p>';
                resultDiv.classList.remove('hidden');
                return;
            }

            const foundApp = applications.find((app) => app.konsumen.nik === nik);

            if (foundApp) {
                const statusInfo = STATUSES[foundApp.status];
                resultDiv.innerHTML = `
                    <h3 class="text-xl font-semibold mb-2">Hasil untuk NIK: ${nik}</h3>
                    <p><strong>Nama:</strong> ${foundApp.konsumen.nama}</p>
                    <p><strong>Kendaraan:</strong> ${foundApp.kendaraan.merk} ${foundApp.kendaraan.model}</p>
                    <p class="mt-4 text-lg"><strong>Status:</strong>
                        <span class="font-bold text-${statusInfo.color}">
                            <i class="fas ${statusInfo.icon} mr-1"></i> ${statusInfo.text}
                        </span>
                    </p>
                `;
            } else {
                resultDiv.innerHTML = `<p class="text-gray-600">Pengajuan dengan NIK ${nik} tidak ditemukan.</p>`;
            }
            resultDiv.classList.remove('hidden');
        });
    };

    const renderSalesDealerDashboard = () => {
        const myDrafts = applications.filter((app) => app.salesDealerId === 'Sales-01' && app.status === 'DRAFT');
        const mySubmitted = applications.filter((app) => app.salesDealerId === 'Sales-01' && app.status !== 'DRAFT');

        appContent.innerHTML = `
            <div class="flex justify-between items-center mb-6">
                <h2 class="text-2xl font-bold text-gray-800">Dashboard Sales Dealer</h2>
                <button id="new-submission-btn" class="bg-green-600 hover:bg-green-700 text-white font-bold py-2 px-5 rounded-lg transition duration-200">
                    <i class="fas fa-plus mr-2"></i>Buat Pengajuan Baru
                </button>
            </div>
            <div class="mb-6">
                ${renderApplicationList('Draft Saya', myDrafts, (app) => `
                    <button data-id="${app.id}" class="action-btn bg-blue-500 hover:bg-blue-600 text-white py-1 px-3 rounded-md text-sm" data-action="submit">
                        <i class="fas fa-paper-plane mr-1"></i> Submit ke Marketing
                    </button>
                    <button data-id="${app.id}" class="action-btn bg-red-500 hover:bg-red-600 text-white py-1 px-3 rounded-md text-sm ml-2" data-action="delete">
                        <i class="fas fa-trash mr-1"></i> Hapus
                    </button>
                `)}
            </div>
            <div>
                ${renderApplicationList('Pengajuan Terkirim Saya', mySubmitted)}
            </div>
        `;

        document.getElementById('new-submission-btn').addEventListener('click', openModal);
    };

    const renderMarketingDashboard = () => {
        const forReview = applications.filter((app) => app.status === 'DRAFT');

        appContent.innerHTML = `
            <h2 class="text-2xl font-bold text-gray-800 mb-6">Dashboard Marketing</h2>
            <div class="mb-6">
                ${renderApplicationList('Review Pengajuan dari Sales', forReview, (app) => `
                    <button data-id="${app.id}" class="action-btn bg-blue-500 hover:bg-blue-600 text-white py-1 px-3 rounded-md text-sm" data-action="submit">
                        <i class="fas fa-paper-plane mr-1"></i> Submit ke Atasan
                    </button>
                `)}
            </div>
        `;
    };

    const renderAtasanMarketingDashboard = () => {
        const forApproval = applications.filter((app) => app.status === 'SUBMITTED');

        appContent.innerHTML = `
            <h2 class="text-2xl font-bold text-gray-800 mb-6">Dashboard Atasan Marketing</h2>
            <div>
                ${renderApplicationList('Pengajuan untuk Persetujuan', forApproval, (app) => `
                    <button data-id="${app.id}" class="action-btn bg-green-500 hover:bg-green-600 text-white py-1 px-3 rounded-md text-sm" data-action="approve">
                        <i class="fas fa-check mr-1"></i> Approve
                    </button>
                    <button data-id="${app.id}" class="action-btn bg-red-500 hover:bg-red-600 text-white py-1 px-3 rounded-md text-sm ml-2" data-action="reject">
                        <i class="fas fa-times mr-1"></i> Reject
                    </button>
                `)}
            </div>
        `;
    };

    const renderAdminBackofficeDashboard = () => {
        const approved = applications.filter((app) => app.status === 'APPROVED');
        const printed = applications.filter((app) => app.status === 'DOC_PRINTED');
        const disbursed = applications.filter((app) => app.status === 'FUND_DISBURSED');

        appContent.innerHTML = `
            <h2 class="text-2xl font-bold text-gray-800 mb-6">Dashboard Admin Backoffice</h2>
            <div class="mb-6">
                ${renderApplicationList('Disetujui (Cetak Dokumen)', approved, (app) => `
                    <button data-id="${app.id}" class="action-btn bg-purple-500 hover:bg-purple-600 text-white py-1 px-3 rounded-md text-sm" data-action="print_doc">
                        <i class="fas fa-print mr-1"></i> Cetak Dokumen PO & Kontrak
                    </button>
                `)}
            </div>
            <div class="mb-6">
                ${renderApplicationList('Dokumen Dicetak (Cairkan Dana)', printed, (app) => `
                    <button data-id="${app.id}" class="action-btn bg-yellow-500 hover:bg-yellow-600 text-black py-1 px-3 rounded-md text-sm" data-action="disburse_fund">
                        <i class="fas fa-money-bill-wave mr-1"></i> Cairkan Dana ke Dealer
                    </button>
                `)}
            </div>
            <div class="mb-6">
                ${renderApplicationList('Dana Sudah Cair', disbursed)}
            </div>
        `;
    };

    submissionForm.addEventListener('submit', (e) => {
        e.preventDefault();

        const newApplication = {
            id: generateId(),
            status: 'DRAFT',
            salesDealerId: 'Sales-01',
            konsumen: {
                nama: document.getElementById('konsumen-nama').value,
                nik: document.getElementById('konsumen-nik').value,
                tglLahir: document.getElementById('konsumen-tgl-lahir').value,
                statusPerkawinan: document.getElementById('konsumen-status-perkawinan').value,
                pasangan: document.getElementById('konsumen-pasangan').value
            },
            kendaraan: {
                merk: document.getElementById('kendaraan-merk').value,
                model: document.getElementById('kendaraan-model').value,
                tipe: document.getElementById('kendaraan-tipe').value,
                warna: document.getElementById('kendaraan-warna').value,
                harga: toNumber(document.getElementById('kendaraan-harga').value)
            },
            pinjaman: {
                asuransi: document.getElementById('pinjaman-asuransi').value,
                downPayment: toNumber(document.getElementById('pinjaman-dp').value),
                lamaKredit: toNumber(document.getElementById('pinjaman-lama-kredit').value),
                angsuran: toNumber(document.getElementById('pinjaman-angsuran').value)
            }
        };

        applications.push(newApplication);
        saveApplications(applications);
        closeModal();
        renderApp();
    });

    closeModalBtn.addEventListener('click', closeModal);

    appContent.addEventListener('click', (e) => {
        const button = e.target.closest('.action-btn');
        if (!button) return;

        const { id, action } = button.dataset;
        const appIndex = applications.findIndex((app) => app.id === id);
        if (appIndex === -1) return;

        let newStatus = null;

        switch (action) {
            case 'submit':
                newStatus = 'SUBMITTED';
                break;
            case 'delete':
                if (confirm('Apakah Anda yakin ingin menghapus draft ini?')) {
                    applications.splice(appIndex, 1);
                }
                break;
            case 'approve':
                newStatus = 'APPROVED';
                break;
            case 'reject':
                newStatus = 'REJECTED';
                break;
            case 'print_doc':
                newStatus = 'DOC_PRINTED';
                break;
            case 'disburse_fund':
                newStatus = 'FUND_DISBURSED';
                break;
            default:
                break;
        }

        if (newStatus) {
            applications[appIndex].status = newStatus;
        }

        saveApplications(applications);
        renderApp();
    });

    const initializeApp = () => {
        applications = getApplications();
        renderApp();
    };

    initializeApp();
});
