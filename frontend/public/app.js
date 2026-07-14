"use strict";
class OmniSuite {
    constructor() {
        this.activeTab = 'dashboard';
        this.activeSubTab = 'inspection';
        this.tasks = [];
        this.inventory = [];
        this.loans = [];
        this.signageAreas = [];
        this.signageItems = [];
        this.activeLocationId = '';
        this.apiBase = 'http://localhost:4567/api';
        this.initEventListeners();
        this.checkDatabaseStatus();
        this.loadSignageFromLocalStorage();
        this.loadView();
    }
    initEventListeners() {
        const navs = ['dashboard', 'tasks', 'inventory', 'shareddrive', 'settings'];
        navs.forEach(tab => {
            const btn = document.getElementById(`nav-${tab}`);
            if (btn) {
                btn.addEventListener('click', () => this.switchTab(tab));
            }
        });
    }
    switchTab(tab) {
        document.querySelectorAll('.nav-btn').forEach(btn => btn.classList.remove('active'));
        const activeBtn = document.getElementById(`nav-${tab}`);
        if (activeBtn)
            activeBtn.classList.add('active');
        const viewTitle = document.getElementById('view-title');
        if (viewTitle) {
            viewTitle.textContent = tab === 'settings' ? 'System Configuration' : tab === 'shareddrive' ? 'Shared Drive Explorer' : tab.charAt(0).toUpperCase() + tab.slice(1) + ' Management';
        }
        this.activeTab = tab;
        this.loadView();
    }
    async fetchWithTimeout(url, options = {}) {
        const { timeout = 1200 } = options;
        const controller = new AbortController();
        const id = setTimeout(() => controller.abort(), timeout);
        try {
            const response = await fetch(url, Object.assign(Object.assign({}, options), { signal: controller.signal }));
            clearTimeout(id);
            return response;
        }
        catch (e) {
            clearTimeout(id);
            throw e;
        }
    }
    async checkDatabaseStatus() {
        try {
            const res = await this.fetchWithTimeout(`${this.apiBase}/db/status`, { timeout: 1000 });
            if (res.ok) {
                const status = await res.json();
                const dot = document.getElementById('db-status-dot');
                const modeText = document.getElementById('db-status-mode');
                const descText = document.getElementById('db-status-desc');
                if (dot && modeText && descText) {
                    if (status.connected) {
                        dot.className = 'status-dot online';
                        modeText.textContent = 'Firestore Sync Active';
                        descText.textContent = 'Connected via Ruby Server';
                    }
                    else {
                        dot.className = 'status-dot offline';
                        modeText.textContent = 'Local Database Mode';
                        descText.textContent = 'Sinatra File Storage';
                    }
                }
            }
            else {
                this.setFallbackStatus();
            }
        }
        catch (e) {
            this.setFallbackStatus();
        }
    }
    setFallbackStatus() {
        const dot = document.getElementById('db-status-dot');
        const modeText = document.getElementById('db-status-mode');
        const descText = document.getElementById('db-status-desc');
        if (dot && modeText && descText) {
            dot.className = 'status-dot offline';
            modeText.textContent = 'Browser Storage Mode';
            descText.textContent = 'Offline Fallback Active';
        }
    }
    async fetchTasks() {
        try {
            const res = await this.fetchWithTimeout(`${this.apiBase}/tasks`, { timeout: 1200 });
            if (res.ok) {
                this.tasks = await res.json();
            }
            else {
                this.loadTasksFromLocalStorage();
            }
        }
        catch (e) {
            this.loadTasksFromLocalStorage();
        }
        return this.tasks;
    }
    loadTasksFromLocalStorage() {
        const saved = localStorage.getItem('omnisuite_tasks');
        if (saved) {
            this.tasks = JSON.parse(saved);
        }
        else {
            const defaultTasks = [
                { id: 'TSK-1001', title: 'Persiapkan Laporan Inventaris Bulanan', project: 'Internal Audit', assignedTo: 'User 1', startDate: '2026-07-14', deadline: '2026-07-21', level: 'biasa', createdAt: '2026-07-14 09:00:00', status: 'Sedang Berjalan', blockers: '' },
                { id: 'TSK-1002', title: 'Update Stok Backdrop Banner CNGR', project: 'Signage Setup', assignedTo: 'User 2', startDate: '2026-07-14', deadline: '2026-07-16', level: 'penting', createdAt: '2026-07-14 09:30:00', status: 'Belum Selesai', blockers: 'Menunggu kiriman vendor' },
                { id: 'TSK-1003', title: 'Audit ID Card Holder & Lanyard PIC', project: 'HR Support', assignedTo: 'User 3', startDate: '2026-07-12', deadline: '2026-07-13', level: 'biasa', createdAt: '2026-07-12 11:00:00', status: 'Selesai', blockers: '' }
            ];
            this.tasks = defaultTasks;
            localStorage.setItem('omnisuite_tasks', JSON.stringify(defaultTasks));
        }
    }
    async fetchInventory() {
        try {
            const res = await this.fetchWithTimeout(`${this.apiBase}/inventory`, { timeout: 1200 });
            if (res.ok) {
                this.inventory = await res.json();
            }
            else {
                this.loadInventoryFromLocalStorage();
            }
        }
        catch (e) {
            this.loadInventoryFromLocalStorage();
        }
        return this.inventory;
    }
    loadInventoryFromLocalStorage() {
        const saved = localStorage.getItem('omnisuite_inventory');
        if (saved) {
            this.inventory = JSON.parse(saved);
        }
        else {
            const defaultInv = [
                { id: 'INV-001', name: 'Backdrop Banner PVC', spec: '3m x 2m PVC', qty: 4, category: 'Signage', status: 'Perlu Ganti' },
                { id: 'INV-002', name: 'Roll-Up Banner Media', spec: '85cm x 200cm', qty: 6, category: 'Signage', status: 'Baik' },
                { id: 'INV-003', name: 'Stiker Helm Safety CNGR', spec: '10cm x 10cm', qty: 120, category: 'Stiker', status: 'Baik' }
            ];
            this.inventory = defaultInv;
            localStorage.setItem('omnisuite_inventory', JSON.stringify(defaultInv));
        }
    }
    async fetchLoans() {
        try {
            const res = await this.fetchWithTimeout(`${this.apiBase}/loans`, { timeout: 1200 });
            if (res.ok) {
                this.loans = await res.json();
            }
            else {
                this.loadLoansFromLocalStorage();
            }
        }
        catch (e) {
            this.loadLoansFromLocalStorage();
        }
        return this.loans;
    }
    loadLoansFromLocalStorage() {
        const saved = localStorage.getItem('omnisuite_loans');
        if (saved) {
            this.loans = JSON.parse(saved);
        }
        else {
            const defaultLoans = [
                { id: 'LN-001', itemId: 'INV-001', itemName: 'Backdrop Banner PVC', borrower: 'User 1', qty: 1, loanDate: '2026-07-14', returnDate: '2026-07-16', status: 'Borrowed', purpose: 'CNGR Anniversary event' }
            ];
            this.loans = defaultLoans;
            localStorage.setItem('omnisuite_loans', JSON.stringify(defaultLoans));
        }
    }
    saveLoansToLocalStorage() {
        localStorage.setItem('omnisuite_loans', JSON.stringify(this.loans));
    }
    loadSignageFromLocalStorage() {
        const savedAreas = localStorage.getItem('omnisuite_signage_areas');
        const savedItems = localStorage.getItem('omnisuite_signage_items');
        if (savedAreas && savedItems) {
            this.signageAreas = JSON.parse(savedAreas);
            this.signageItems = JSON.parse(savedItems);
        }
        else {
            const defaultAreas = [
                {
                    id: 'AR-1',
                    name: 'Factory A (Production Hub)',
                    locations: [
                        { id: 'LOC-1', name: 'Main Lobby & Reception' },
                        { id: 'LOC-2', name: 'Assembly Line Floor A1' }
                    ]
                },
                {
                    id: 'AR-2',
                    name: 'Factory B (Chemical Wing)',
                    locations: [
                        { id: 'LOC-3', name: 'Control Room Wing B' }
                    ]
                },
                {
                    id: 'AR-3',
                    name: 'Factory C (Logistics & HQ)',
                    locations: [
                        { id: 'LOC-4', name: 'Warehouse Loading Dock' }
                    ]
                }
            ];
            const defaultItems = [
                { id: 'SG-101', locationId: 'LOC-1', placement: 'Pintu Masuk Utama', status: 'Aktif', photoUrl: 'https://images.unsplash.com/photo-1572021335469-31706a17aaef?w=80&fit=crop&q=60', replacedDate: '2026-06-15' },
                { id: 'SG-102', locationId: 'LOC-1', placement: 'Resepsionis Belakang', status: 'Perlu Diganti', photoUrl: 'https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?w=80&fit=crop&q=60', replacedDate: '2026-03-10' }
            ];
            this.signageAreas = defaultAreas;
            this.signageItems = defaultItems;
            localStorage.setItem('omnisuite_signage_areas', JSON.stringify(defaultAreas));
            localStorage.setItem('omnisuite_signage_items', JSON.stringify(defaultItems));
        }
        if (this.signageAreas.length > 0 && this.signageAreas[0].locations.length > 0) {
            this.activeLocationId = this.signageAreas[0].locations[0].id;
        }
    }
    saveSignageToLocalStorage() {
        localStorage.setItem('omnisuite_signage_areas', JSON.stringify(this.signageAreas));
        localStorage.setItem('omnisuite_signage_items', JSON.stringify(this.signageItems));
    }
    renderLucide() {
        if (window.lucide) {
            window.lucide.createIcons();
        }
    }
    async loadView() {
        const container = document.getElementById('view-content');
        if (!container)
            return;
        container.innerHTML = `<div style="padding: 40px; text-align: center; color: var(--text-muted)">Loading views...</div>`;
        if (this.activeTab === 'dashboard') {
            await this.renderDashboard(container);
        }
        else if (this.activeTab === 'tasks') {
            await this.renderTasks(container);
        }
        else if (this.activeTab === 'inventory') {
            await this.renderInventory(container);
        }
        else if (this.activeTab === 'shareddrive') {
            await this.renderSharedDrive(container);
        }
        else if (this.activeTab === 'settings') {
            this.renderSettings(container);
        }
        this.renderLucide();
    }
    // ── 1. RENDER DASHBOARD ──
    async renderDashboard(container) {
        const tasksList = await this.fetchTasks();
        const invList = await this.fetchInventory();
        const doneCount = tasksList.filter(t => t.status === 'Selesai').length;
        const pendingCount = tasksList.length - doneCount;
        const totalQty = invList.reduce((acc, curr) => acc + (curr.qty || 0), 0);
        const lowStock = invList.filter(i => i.qty < 5).length;
        const pct = tasksList.length > 0 ? Math.round((doneCount / tasksList.length) * 100) : 0;
        const strokeDash = 345 - (345 * pct) / 100;
        container.innerHTML = `
      <div class="grid-4">
        <div class="card metric-card">
          <div class="metric-info">
            <span>Finished Tasks</span>
            <h3>${doneCount} <span style="font-size: 14px; color: var(--text-dark)">/ ${tasksList.length}</span></h3>
          </div>
          <div class="metric-icon-wrap icon-emerald">
            <i data-lucide="check-circle-2"></i>
          </div>
        </div>

        <div class="card metric-card">
          <div class="metric-info">
            <span>Pending Tasks</span>
            <h3>${pendingCount}</h3>
          </div>
          <div class="metric-icon-wrap icon-amber">
            <i data-lucide="clock"></i>
          </div>
        </div>

        <div class="card metric-card">
          <div class="metric-info">
            <span>Inventory Items</span>
            <h3>${totalQty}</h3>
          </div>
          <div class="metric-icon-wrap icon-blue">
            <i data-lucide="boxes"></i>
          </div>
        </div>

        <div class="card metric-card">
          <div class="metric-info">
            <span>Low Stock</span>
            <h3 style="color: #ff6b6b">${lowStock}</h3>
          </div>
          <div class="metric-icon-wrap icon-red">
            <i data-lucide="alert-triangle"></i>
          </div>
        </div>
      </div>

      <div class="grid-3-1">
        <div class="card" style="display: flex; flex-direction: column; justify-content: space-between;">
          <h3 style="font-size: 15px; margin-bottom: 20px; border-bottom: 1px solid var(--border-color); padding-bottom: 10px; color: var(--text-main);">Quick Shortcuts</h3>
          <div class="dashboard-actions-grid">
            <button id="shortcut-tasks-btn" class="action-btn-card">
              <div class="action-icon"><i data-lucide="plus-circle"></i></div>
              <h4>Open Tasks Board</h4>
              <p>Add, filter, move, and edit team daily duties on Kanban cards.</p>
            </button>
            <button id="shortcut-inv-btn" class="action-btn-card">
              <div class="action-icon"><i data-lucide="package"></i></div>
              <h4>Check Stock Room</h4>
              <p>Audit item volumes, categories, and condition warnings.</p>
            </button>
          </div>
        </div>

        <div class="card" style="text-align: center; display: flex; flex-direction: column; align-items: center; justify-content: center; padding: 32px 0;">
          <h3 style="font-size: 14px; color: var(--text-muted); margin-bottom: 16px;">Task Resolution Ring</h3>
          <div style="position: relative; height: 140px; width: 140px; display: flex; align-items: center; justify-content: center; margin-bottom: 16px;">
            <svg style="position: absolute; inset: 0; transform: rotate(-90deg); height: 100%; width: 100%;">
              <circle cx="70" cy="70" r="55" stroke="#e2e8f0" stroke-width="8" fill="transparent" />
              <circle cx="70" cy="70" r="55" stroke="#004B93" stroke-width="8" fill="transparent"
                stroke-dasharray="345"
                stroke-dashoffset="${strokeDash}"
                stroke-linecap="round"
              />
            </svg>
            <div style="text-align: center;">
              <span style="font-size: 24px; font-weight: 800; color: var(--text-main);">${pct}%</span>
              <p style="font-size: 8px; font-weight: 700; color: var(--text-dark); text-transform: uppercase; margin-top: 2px;">Resolution</p>
            </div>
          </div>
          <span style="font-size: 11px; font-weight: 700; color: var(--text-muted)">Excellent Progress this week!</span>
        </div>
      </div>

      <!-- 7-Day Task Calendar Row & Active Tasks List -->
      <div style="display: grid; grid-template-columns: 2fr 1fr; gap: 24px; margin-top: 32px; align-items: start;">
        <!-- Left: 7-Day Calendar -->
        <div class="card" style="display: flex; flex-direction: column;">
          <div style="display: flex; justify-content: space-between; align-items: center; border-bottom: 1px solid var(--border-color); padding-bottom: 12px; margin-bottom: 20px;">
            <div>
              <h3 style="font-size: 15px; color: var(--text-main);">7-Day rolling Calendar View</h3>
              <p style="font-size: 11px; color: var(--text-muted); margin-top: 4px;">Track upcoming task deadlines for the next 7 days. Click on a day to see details.</p>
            </div>
          </div>
          <div id="dashboard-calendar-days" style="display: grid; grid-template-columns: repeat(7, 1fr); gap: 10px;">
            <!-- Days populated dynamically -->
          </div>
        </div>

        <!-- Right: Active Tasks List -->
        <div class="card" style="display: flex; flex-direction: column; max-height: 380px;">
          <div style="display: flex; justify-content: space-between; align-items: center; border-bottom: 1px solid var(--border-color); padding-bottom: 12px; margin-bottom: 16px;">
            <div>
              <h3 style="font-size: 15px; color: var(--text-main);">Active Tasks Checklist</h3>
              <p style="font-size: 11px; color: var(--text-muted); margin-top: 4px;">Todo or In Progress tasks currently active.</p>
            </div>
          </div>
          <div id="active-tasks-list" style="display: flex; flex-direction: column; gap: 10px; overflow-y: auto; padding-right: 4px;">
            <!-- Populated dynamically -->
          </div>
        </div>
      </div>
    `;
        document.getElementById('shortcut-tasks-btn')?.addEventListener('click', () => this.switchTab('tasks'));
        document.getElementById('shortcut-inv-btn')?.addEventListener('click', () => this.switchTab('inventory'));
        this.renderDashboardCalendar();
    }
    renderDashboardCalendar() {
        const daysContainer = document.getElementById('dashboard-calendar-days');
        const activeTasksContainer = document.getElementById('active-tasks-list');
        if (!daysContainer)
            return;
        daysContainer.innerHTML = '';
        const baseDate = new Date(2026, 6, 14);
        for (let i = 0; i < 7; i++) {
            const targetDate = new Date(baseDate.getTime() + i * 24 * 3600 * 1000);
            const year = targetDate.getFullYear();
            const month = targetDate.getMonth();
            const day = targetDate.getDate();
            const dayName = targetDate.toLocaleDateString('en-US', { weekday: 'short' }).toUpperCase();
            const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
            const isToday = i === 0;
            const dayTasks = this.tasks.filter(t => {
                const dStr = t.deadline || t.deadline_date || '';
                return dStr === dateStr;
            });
            let badgeHtml = '';
            if (dayTasks.length > 0) {
                const hasPenting = dayTasks.some(t => {
                    const lvl = t.level || t.level_tugas || 'biasa';
                    return lvl === 'penting';
                });
                badgeHtml = `<span class="calendar-day-tasks-badge ${hasPenting ? 'penting' : ''}" style="margin-top: 4px; font-size: 8px;">${dayTasks.length} Due</span>`;
            }
            const dayHtml = `
        <div class="calendar-day-cell ${isToday ? 'today' : ''}" data-date="${dateStr}" style="display: flex; flex-direction: column; align-items: center; justify-content: center; padding: 12px 6px; border: 1px solid var(--border-color); border-radius: 12px; cursor: pointer; min-height: 80px; background-color: ${isToday ? 'rgba(0,75,147,0.06)' : 'var(--bg-secondary)'}; border-color: ${isToday ? 'var(--accent-blue)' : 'var(--border-color)'};">
          <span style="font-size: 8px; font-weight: 800; color: var(--text-dark); margin-bottom: 4px;">${dayName}</span>
          <span class="calendar-day-num" style="font-size: 15px; font-weight: 800; color: var(--text-main);">${day}</span>
          ${badgeHtml}
        </div>
      `;
            daysContainer.insertAdjacentHTML('beforeend', dayHtml);
        }
        daysContainer.querySelectorAll('.calendar-day-cell').forEach(cell => {
            cell.addEventListener('click', () => {
                const dateStr = cell.getAttribute('data-date');
                if (dateStr) {
                    this.openCalendarDayModal(dateStr);
                }
            });
        });
        if (activeTasksContainer) {
            activeTasksContainer.innerHTML = '';
            const activeTasks = this.tasks.filter(t => t.status !== 'Selesai');
            if (activeTasks.length === 0) {
                activeTasksContainer.innerHTML = `<div style="text-align: center; font-size: 11px; color: var(--text-muted); padding: 16px 0;">No active assignments. All done!</div>`;
            }
            else {
                activeTasks.forEach(task => {
                    const level = task.level || task.level_tugas || 'biasa';
                    const deadline = task.deadline || task.deadline_date || 'N/A';
                    const assignedTo = task.assignedTo || task.assigned_to || 'User 1';
                    const statusClass = task.status === 'Sedang Berjalan' ? 'dipesan' : 'ganti';
                    const taskHtml = `
            <div style="background-color: var(--bg-primary); border: 1px solid var(--border-color); padding: 12px; border-radius: 10px; display: flex; flex-direction: column; gap: 4px;">
              <div style="display: flex; justify-content: space-between; align-items: center;">
                <span style="font-family: monospace; font-size: 9px; font-weight: 700; color: var(--text-dark);">${task.id}</span>
                <span class="status-tag ${statusClass}" style="font-size: 8px; padding: 2px 6px;">${task.status}</span>
              </div>
              <h5 style="font-size: 12px; font-weight: 700; color: var(--text-main);">${task.title}</h5>
              <div style="display: flex; justify-content: space-between; align-items: center; margin-top: 4px;">
                <span class="pic-badge pic-${assignedTo.toLowerCase().replace(' ', '-')}" style="font-size: 9px;">${assignedTo}</span>
                <span style="font-size: 9px; color: var(--text-dark); font-weight: 700;">Due: ${deadline}</span>
              </div>
            </div>
          `;
                    activeTasksContainer.insertAdjacentHTML('beforeend', taskHtml);
                });
            }
        }
    }
    openCalendarDayModal(dateStr) {
        const overlay = document.getElementById('modal-overlay');
        if (!overlay)
            return;
        const dayTasks = this.tasks.filter(t => {
            const dStr = t.deadline || t.deadline_date || '';
            return dStr === dateStr;
        });
        let tasksHtml = '';
        if (dayTasks.length === 0) {
            tasksHtml = `<div style="text-align: center; padding: 24px; color: var(--text-dark); font-size: 12px; font-weight: 600;">No assignments or deadlines scheduled on this date.</div>`;
        }
        else {
            tasksHtml = `
        <div style="display: flex; flex-direction: column; gap: 12px; max-height: 350px; overflow-y: auto; padding-right: 4px;">
          ${dayTasks.map(t => {
                const isDone = t.status === 'Selesai';
                const levelClass = t.level === 'penting' ? 'level-penting' : 'level-biasa';
                const level = t.level || t.level_tugas || 'biasa';
                const startDate = t.startDate || t.start_date || '';
                const assignedTo = t.assignedTo || t.assigned_to || 'User 1';
                return `
              <div style="background-color: var(--bg-primary); border: 1px solid var(--border-color); padding: 16px; border-radius: 12px; position: relative;">
                <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 8px;">
                  <span style="font-size: 8px; font-weight: 800; text-transform: uppercase; background-color: rgba(0, 75, 147, 0.2); border: 1px solid rgba(0, 75, 147, 0.3); padding: 2px 6px; border-radius: 4px; color: var(--accent-blue);">${t.project}</span>
                  <span style="font-family: monospace; font-size: 9px; color: var(--text-dark);">${t.id}</span>
                </div>
                <h4 style="font-size: 13px; font-weight: 700; color: var(--text-main); margin-bottom: 12px;">${t.title}</h4>
                <div style="display: flex; justify-content: space-between; align-items: center;">
                  <span class="pic-badge pic-${assignedTo.toLowerCase().replace(' ', '-')}">${assignedTo}</span>
                  <span class="status-tag ${t.status === 'Selesai' ? 'baik' : (t.status === 'Sedang Berjalan' ? 'dipesan' : 'ganti')}" style="font-size: 9px; padding: 2px 6px;">${t.status}</span>
                </div>
                <div style="margin-top: 8px; display: flex; gap: 8px; align-items: center;">
                  <span class="level-badge ${levelClass}">${level}</span>
                  <span style="font-size: 9px; color: var(--text-dark);">Start: ${startDate}</span>
                </div>
              </div>
            `;
            }).join('')}
        </div>
      `;
        }
        overlay.innerHTML = `
      <div class="modal-content" style="max-width: 500px;">
        <button id="close-modal-btn" class="close-modal-btn"><i data-lucide="x"></i></button>
        <div class="modal-header">
          <h3>Tasks Due: ${dateStr}</h3>
          <p style="font-size: 11px; color: var(--text-dark); margin-top: 4px;">Detailed list of assignments and statuses for this date.</p>
        </div>
        <div style="margin-bottom: 24px;">
          ${tasksHtml}
        </div>
        <div class="form-actions" style="margin-top: 16px; border-top: 1px solid var(--border-color); padding-top: 16px;">
          <button type="button" id="close-cal-modal-btn" class="primary-btn">Close Details</button>
        </div>
      </div>
    `;
        overlay.classList.remove('hidden');
        this.renderLucide();
        const closeModal = () => overlay.classList.add('hidden');
        document.getElementById('close-modal-btn')?.addEventListener('click', closeModal);
        document.getElementById('close-cal-modal-btn')?.addEventListener('click', closeModal);
    }
    // ── 2. RENDER TASK TRACKER ──
    async renderTasks(container) {
        const tasksList = await this.fetchTasks();
        container.innerHTML = `
      <div class="filter-controls-bar">
        <div class="filters-group">
          <select id="task-pic-filter" class="filter-select">
            <option value="All">All PICs</option>
            <option value="User 1">User 1</option>
            <option value="User 2">User 2</option>
            <option value="User 3">User 3</option>
          </select>
          <input type="text" id="task-search-input" placeholder="Search tasks..." class="search-input" />
        </div>
        <button id="add-task-btn" class="primary-btn"><i data-lucide="plus"></i> Add Task</button>
      </div>

      <div class="kanban-grid">
        <div class="kanban-col">
          <div class="col-header">
            <h3>Todo (Belum Selesai)</h3>
            <span id="count-todo" class="col-counter">0</span>
          </div>
          <div id="col-todo-list" class="task-list-container"></div>
        </div>

        <div class="kanban-col">
          <div class="col-header">
            <h3 style="color: #62c3ec">In Progress</h3>
            <span id="count-progress" class="col-counter">0</span>
          </div>
          <div id="col-progress-list" class="task-list-container"></div>
        </div>

        <div class="kanban-col">
          <div class="col-header">
            <h3 style="color: var(--accent-emerald)">Done (Selesai)</h3>
            <span id="count-done" class="col-counter">0</span>
          </div>
          <div id="col-done-list" class="task-list-container"></div>
        </div>
      </div>

      <!-- Task History Log Table -->
      <div class="card table-card" style="margin-top: 32px;">
        <div style="display: flex; justify-content: space-between; align-items: center; border-bottom: 1px solid var(--border-color); padding-bottom: 12px; margin-bottom: 16px;">
          <div>
            <h3 style="font-size: 15px; color: white;">Task History Log Database</h3>
            <p style="font-size: 11px; color: var(--text-muted); margin-top: 4px;">Historical records of all team assignments and completion metrics.</p>
          </div>
          <button id="export-tasks-csv" class="secondary-btn" style="display: flex; align-items: center; gap: 8px; font-size: 11px; padding: 6px 12px;">
            <i data-lucide="download" style="height: 14px; width: 14px;"></i> Export Log
          </button>
        </div>
        <table class="data-table">
          <thead>
            <tr>
              <th>ID</th>
              <th>Task Title</th>
              <th>Project</th>
              <th>PIC</th>
              <th>Start Date</th>
              <th>Deadline</th>
              <th>Priority</th>
              <th>Status</th>
              <th>Created At</th>
            </tr>
          </thead>
          <tbody id="task-logs-table-body"></tbody>
        </table>
      </div>
    `;
        this.filterAndRenderTasks();
        document.getElementById('task-pic-filter')?.addEventListener('change', () => this.filterAndRenderTasks());
        document.getElementById('task-search-input')?.addEventListener('input', () => this.filterAndRenderTasks());
        document.getElementById('add-task-btn')?.addEventListener('click', () => this.openTaskModal());
        document.getElementById('export-tasks-csv')?.addEventListener('click', () => {
            const headers = ['Task ID', 'Title', 'Project', 'PIC', 'Start Date', 'Deadline', 'Level', 'Status', 'Blockers', 'Created At'];
            const csvRows = [headers.join(',')];
            this.tasks.forEach(t => {
                csvRows.push([
                    t.id,
                    `"${t.title.replace(/"/g, '""')}"`,
                    `"${t.project.replace(/"/g, '""')}"`,
                    t.assignedTo,
                    t.startDate,
                    t.deadline,
                    t.level,
                    t.status,
                    `"${(t.blockers || '').replace(/"/g, '""')}"`,
                    t.createdAt
                ].join(','));
            });
            const csvContent = 'data:text/csv;charset=utf-8,' + csvRows.join('\n');
            const link = document.createElement('a');
            link.href = encodeURI(csvContent);
            link.download = `OmniSuite_Task_Logs.csv`;
            link.click();
        });
    }
    filterAndRenderTasks() {
        const picFilter = document.getElementById('task-pic-filter')?.value || 'All';
        const query = document.getElementById('task-search-input')?.value.toLowerCase() || '';
        const todoCol = document.getElementById('col-todo-list');
        const progressCol = document.getElementById('col-progress-list');
        const doneCol = document.getElementById('col-done-list');
        const logsBody = document.getElementById('task-logs-table-body');
        if (!todoCol || !progressCol || !doneCol)
            return;
        todoCol.innerHTML = '';
        progressCol.innerHTML = '';
        doneCol.innerHTML = '';
        if (logsBody)
            logsBody.innerHTML = '';
        let todoCount = 0;
        let progCount = 0;
        let doneCount = 0;
        const filtered = this.tasks.filter(task => {
            const matchesPic = picFilter === 'All' || task.assignedTo === picFilter;
            const matchesQuery = task.title.toLowerCase().includes(query) || task.id.toLowerCase().includes(query);
            return matchesPic && matchesQuery;
        });
        filtered.forEach(task => {
            const cardHtml = this.createTaskCardMarkup(task);
            if (task.status === 'Belum Selesai') {
                todoCol.insertAdjacentHTML('beforeend', cardHtml);
                todoCount++;
            }
            else if (task.status === 'Sedang Berjalan') {
                progressCol.insertAdjacentHTML('beforeend', cardHtml);
                progCount++;
            }
            else {
                doneCol.insertAdjacentHTML('beforeend', cardHtml);
                doneCount++;
            }
        });
        const countTodo = document.getElementById('count-todo');
        const countProgress = document.getElementById('count-progress');
        const countDone = document.getElementById('count-done');
        if (countTodo)
            countTodo.textContent = todoCount.toString();
        if (countProgress)
            countProgress.textContent = progCount.toString();
        if (countDone)
            countDone.textContent = doneCount.toString();
        if (logsBody) {
            if (filtered.length === 0) {
                logsBody.innerHTML = `<tr><td colSpan="9" style="text-align: center; color: var(--text-dark); padding: 24px 0;">No tasks matching filters.</td></tr>`;
            }
            else {
                filtered.forEach(t => {
                    const level = t.level || t.level_tugas || 'biasa';
                    const startDate = t.startDate || t.start_date || '';
                    const deadline = t.deadline || t.deadline_date || '';
                    const assignedTo = t.assignedTo || t.assigned_to || 'User 1';
                    const levelBadge = `<span class="level-badge level-${level}">${level}</span>`;
                    const row = `
            <tr>
              <td style="font-family: monospace; color: var(--text-muted); font-weight: 700;">${t.id}</td>
              <td style="color: white; font-weight: 750;">${t.title}</td>
              <td><span style="background-color: var(--bg-card); border: 1px solid var(--border-color); padding: 4px 8px; border-radius: 6px; font-size: 10px;">${t.project}</span></td>
              <td><span class="pic-badge pic-${assignedTo.toLowerCase().replace(' ', '-')}">${assignedTo}</span></td>
              <td style="font-family: monospace; color: var(--text-muted);">${startDate}</td>
              <td style="font-family: monospace; color: var(--text-muted);">${deadline}</td>
              <td>${levelBadge}</td>
              <td><span class="status-tag ${t.status === 'Selesai' ? 'baik' : (t.status === 'Sedang Berjalan' ? 'dipesan' : 'ganti')}">${t.status}</span></td>
              <td style="font-family: monospace; color: var(--text-dark); font-size: 11px;">${t.createdAt || '-'}</td>
            </tr>
          `;
                    logsBody.insertAdjacentHTML('beforeend', row);
                });
            }
        }
        this.initTaskCardListeners();
        this.renderLucide();
    }
    getDeadlineIndicator(deadlineStr, status) {
        if (status === 'Selesai' || !deadlineStr)
            return '';
        try {
            const today = new Date();
            today.setHours(0, 0, 0, 0);
            const deadline = new Date(deadlineStr);
            deadline.setHours(0, 0, 0, 0);
            const timeDiff = deadline.getTime() - today.getTime();
            const diffDays = Math.ceil(timeDiff / (1000 * 3600 * 24));
            if (diffDays < 0) {
                return `<div class="deadline-indicator overdue">🚨 Overdue: Terlewat ${Math.abs(diffDays)} hari!</div>`;
            }
            else if (diffDays <= 3) {
                return `<div class="deadline-indicator warning">⚠️ Warning: H-3 (${diffDays} hari lagi!)</div>`;
            }
            else if (diffDays <= 7) {
                return `<div class="deadline-indicator info">⏳ Info: H-7 (${diffDays} hari lagi)</div>`;
            }
        }
        catch (e) {
        }
        return '';
    }
    createTaskCardMarkup(task) {
        const level = task.level || task.level_tugas || 'biasa';
        const startDate = task.startDate || task.start_date || '';
        const deadline = task.deadline || task.deadline_date || '';
        const assignedTo = task.assignedTo || task.assigned_to || 'User 1';
        const picClass = `pic-${assignedTo.toLowerCase().replace(' ', '-')}`;
        const isDone = task.status === 'Selesai';
        const levelBadge = `<span class="level-badge level-${level}">${level}</span>`;
        const deadlineAlert = this.getDeadlineIndicator(deadline, task.status);
        return `
      <div class="task-card" draggable="true" data-id="${task.id}">
        <button class="delete-card-btn" data-id="${task.id}">
          <i data-lucide="trash-2" style="height: 14px; width: 14px;"></i>
        </button>
        <div class="task-header">
          <span class="project-tag">${task.project}</span>
          <span class="task-id-label">${task.id}</span>
        </div>
        <h4 class="task-title">${task.title}</h4>
        
        <div style="display: flex; flex-wrap: wrap; gap: 6px; margin: 4px 0;">
          ${levelBadge}
          ${deadlineAlert}
        </div>

        <div class="task-control-grid">
          <div class="control-item">
            <span>Status</span>
            <select class="task-status-select" data-id="${task.id}">
              <option value="Belum Selesai" ${task.status === 'Belum Selesai' ? 'selected' : ''}>Todo</option>
              <option value="Sedang Berjalan" ${task.status === 'Sedang Berjalan' ? 'selected' : ''}>Progress</option>
              <option value="Selesai" ${task.status === 'Selesai' ? 'selected' : ''}>Done</option>
            </select>
          </div>
          <div class="control-item">
            <span>Blockers</span>
            <input type="text" class="task-blocker-input" data-id="${task.id}" value="${task.blockers || ''}" ${isDone ? 'disabled placeholder="No Blockers"' : 'placeholder="Any blocker..."'} />
          </div>
        </div>

        <div class="task-footer">
          <span class="pic-badge ${picClass}">${assignedTo}</span>
          <span class="task-date" style="font-size: 8px; color: var(--text-dark);" title="Start Date: ${startDate} | Deadline: ${deadline}">
            ${startDate} - ${deadline}
          </span>
        </div>
      </div>
    `;
    }
    initTaskCardListeners() {
        document.querySelectorAll('.task-status-select').forEach(el => {
            el.addEventListener('change', async (e) => {
                const select = e.target;
                const id = select.getAttribute('data-id');
                if (id) {
                    const task = this.tasks.find(t => t.id === id);
                    if (task) {
                        task.status = select.value;
                        if (task.status === 'Selesai')
                            task.blockers = '';
                        await this.updateTask(task);
                        this.filterAndRenderTasks();
                    }
                }
            });
        });
        document.querySelectorAll('.task-blocker-input').forEach(el => {
            el.addEventListener('change', async (e) => {
                const input = e.target;
                const id = input.getAttribute('data-id');
                if (id) {
                    const task = this.tasks.find(t => t.id === id);
                    if (task) {
                        task.blockers = input.value;
                        await this.updateTask(task);
                    }
                }
            });
        });
        document.querySelectorAll('.delete-card-btn').forEach(el => {
            el.addEventListener('click', async (e) => {
                const btn = e.target.closest('.delete-card-btn');
                const id = btn === null || btn === void 0 ? void 0 : btn.getAttribute('data-id');
                if (id && confirm("Delete this task?")) {
                    await this.deleteTask(id);
                    this.filterAndRenderTasks();
                }
            });
        });
        // Attach Drag and Drop handlers
        document.querySelectorAll('.task-card').forEach(card => {
            card.addEventListener('dragstart', (e) => {
                e.dataTransfer.setData('text/plain', card.getAttribute('data-id'));
                card.classList.add('dragging');
            });
            card.addEventListener('dragend', () => {
                card.classList.remove('dragging');
            });
        });
        const cols = ['col-todo-list', 'col-progress-list', 'col-done-list'];
        cols.forEach(colId => {
            const colEl = document.getElementById(colId);
            if (colEl) {
                colEl.addEventListener('dragover', (e) => {
                    e.preventDefault();
                    colEl.classList.add('drag-over');
                });
                colEl.addEventListener('dragleave', () => {
                    colEl.classList.remove('drag-over');
                });
                colEl.addEventListener('drop', async (e) => {
                    e.preventDefault();
                    colEl.classList.remove('drag-over');
                    const taskId = e.dataTransfer.getData('text/plain');
                    const task = this.tasks.find(t => t.id === taskId);
                    if (task) {
                        let newStatus = 'Belum Selesai';
                        if (colId === 'col-progress-list')
                            newStatus = 'Sedang Berjalan';
                        else if (colId === 'col-done-list')
                            newStatus = 'Selesai';
                        task.status = newStatus;
                        if (newStatus === 'Selesai')
                            task.blockers = '';
                        await this.updateTask(task);
                        this.filterAndRenderTasks();
                    }
                });
            }
        });
    }
    saveTasksToLocalStorage() {
        localStorage.setItem('omnisuite_tasks', JSON.stringify(this.tasks));
    }
    saveInventoryToLocalStorage() {
        localStorage.setItem('omnisuite_inventory', JSON.stringify(this.inventory));
    }
    async updateTask(task) {
        this.saveTasksToLocalStorage();
        try {
            await fetch(`${this.apiBase}/tasks/${task.id}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(task)
            });
        }
        catch (e) {
            console.warn("Server offline. Task updated in local storage.");
        }
    }
    async deleteTask(id) {
        this.tasks = this.tasks.filter(t => t.id !== id);
        this.saveTasksToLocalStorage();
        try {
            await fetch(`${this.apiBase}/tasks/${id}`, { method: 'DELETE' });
        }
        catch (e) {
            console.warn("Server offline. Task deleted from local storage.");
        }
    }
    openTaskModal() {
        var _a, _b, _c;
        const overlay = document.getElementById('modal-overlay');
        if (!overlay)
            return;
        overlay.innerHTML = `
      <div class="modal-content">
        <button id="close-modal-btn" class="close-modal-btn"><i data-lucide="x"></i></button>
        <div class="modal-header">
          <h3>Create New Task</h3>
        </div>
        <form id="create-task-form">
          <div class="form-group">
            <label>Task Title</label>
            <input type="text" id="m-task-title" required class="form-control" placeholder="Enter task title..." />
          </div>
          <div class="form-group">
            <label>Assigned PIC</label>
            <select id="m-task-pic" class="form-control">
              <option value="User 1">User 1</option>
              <option value="User 2">User 2</option>
              <option value="User 3">User 3</option>
            </select>
          </div>
          <div class="form-group">
            <label>Project Category</label>
            <input type="text" id="m-task-project" required class="form-control" value="Ad-hoc Project" />
          </div>
          
          <div class="grid-4" style="grid-template-columns: 1fr 1fr; gap: 16px; margin: 0 0 20px 0;">
            <div class="form-group" style="margin: 0;">
              <label>Start Date</label>
              <input type="date" id="m-task-start-date" required class="form-control" value="${new Date().toISOString().split('T')[0]}" />
            </div>
            <div class="form-group" style="margin: 0;">
              <label>Deadline Date</label>
              <input type="date" id="m-task-deadline-date" required class="form-control" value="${new Date().toISOString().split('T')[0]}" />
            </div>
          </div>

          <div class="form-group">
            <label>Level Tugas</label>
            <select id="m-task-level" class="form-control">
              <option value="biasa">Biasa (Normal)</option>
              <option value="penting">Penting (Important)</option>
            </select>
          </div>
          
          <div class="form-actions">
            <button type="button" id="cancel-task-btn" class="secondary-btn">Cancel</button>
            <button type="submit" class="primary-btn">Save Task</button>
          </div>
        </form>
      </div>
    `;
        overlay.classList.remove('hidden');
        this.renderLucide();
        const closeModal = () => overlay.classList.add('hidden');
        (_a = document.getElementById('close-modal-btn')) === null || _a === void 0 ? void 0 : _a.addEventListener('click', closeModal);
        (_b = document.getElementById('cancel-task-btn')) === null || _b === void 0 ? void 0 : _b.addEventListener('click', closeModal);
        (_c = document.getElementById('create-task-form')) === null || _c === void 0 ? void 0 : _c.addEventListener('submit', async (e) => {
            e.preventDefault();
            const title = document.getElementById('m-task-title').value;
            const pic = document.getElementById('m-task-pic').value;
            const project = document.getElementById('m-task-project').value;
            const startDate = document.getElementById('m-task-start-date').value;
            const deadline = document.getElementById('m-task-deadline-date').value;
            const level = document.getElementById('m-task-level').value;
            const nowStr = new Date().toISOString().replace('T', ' ').substring(0, 19);
            const newTask = {
                id: `TSK-${Date.now().toString().slice(-4)}`,
                title,
                assignedTo: pic,
                project,
                startDate,
                deadline,
                level,
                createdAt: nowStr,
                status: 'Belum Selesai',
                blockers: ''
            };
            this.tasks.push(newTask);
            this.saveTasksToLocalStorage();
            closeModal();
            this.filterAndRenderTasks();
            try {
                const res = await this.fetchWithTimeout(`${this.apiBase}/tasks`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(newTask)
                });
                if (res.ok) {
                    const savedTask = await res.json();
                    this.tasks = this.tasks.map(t => t.id === newTask.id ? savedTask : t);
                    this.saveTasksToLocalStorage();
                    this.filterAndRenderTasks();
                }
            }
            catch (err) {
                console.warn("Server offline. Task saved locally.");
            }
        });
    }
    // ── 3. RENDER INVENTORY ──
    async renderInventory(container) {
        var _a, _b;
        container.innerHTML = `
      <div class="sub-nav-bar" style="display: flex; gap: 24px; border-bottom: 1px solid var(--border-color); padding-bottom: 12px; margin-bottom: 24px;">
        <button id="subnav-inspection-btn" class="subnav-btn" style="background: none; border: none; font-size: 14px; font-weight: 700; color: ${this.activeSubTab === 'inspection' ? 'var(--accent-blue)' : 'var(--text-muted)'}; cursor: pointer; border-bottom: ${this.activeSubTab === 'inspection' ? '2px solid var(--accent-blue)' : 'none'}; padding-bottom: 10px;">Tabel Inspeksi Signage</button>
        <button id="subnav-stock-btn" class="subnav-btn" style="background: none; border: none; font-size: 14px; font-weight: 700; color: ${this.activeSubTab === 'stock' ? 'var(--accent-blue)' : 'var(--text-muted)'}; cursor: pointer; border-bottom: ${this.activeSubTab === 'stock' ? '2px solid var(--accent-blue)' : 'none'}; padding-bottom: 10px;">Inventaris Media (Stock)</button>
      </div>
      <div id="subview-content"></div>
    `;
        (_a = document.getElementById('subnav-inspection-btn')) === null || _a === void 0 ? void 0 : _a.addEventListener('click', () => {
            this.activeSubTab = 'inspection';
            this.renderInventory(container);
        });
        (_b = document.getElementById('subnav-stock-btn')) === null || _b === void 0 ? void 0 : _b.addEventListener('click', () => {
            this.activeSubTab = 'stock';
            this.renderInventory(container);
        });
        const subviewContent = document.getElementById('subview-content');
        if (!subviewContent)
            return;
        if (this.activeSubTab === 'stock') {
            await this.renderInventoryStock(subviewContent);
        }
        else {
            await this.renderInventoryInspection(subviewContent);
        }
    }
    // Subview 1: Stock room lists
    async renderInventoryStock(container) {
        var _a, _b, _c, _d, _e;
        const invList = await this.fetchInventory();
        const loansList = await this.fetchLoans();
        container.innerHTML = `
      <div class="filter-controls-bar">
        <div class="filters-group">
          <input type="text" id="inv-search-input" placeholder="Search inventory..." class="search-input" />
          <select id="inv-category-filter" class="filter-select">
            <option value="All">All Categories</option>
            <option value="Signage">Signage</option>
            <option value="Stiker">Stiker</option>
          </select>
          <select id="inv-status-filter" class="filter-select">
            <option value="All">All Status</option>
            <option value="Baik">Baik</option>
            <option value="Perlu Ganti">Perlu Ganti</option>
          </select>
          <select id="inv-sort" class="filter-select">
            <option value="id-asc">Sort by ID (Asc)</option>
            <option value="name-asc">Sort by Name (A-Z)</option>
            <option value="name-desc">Sort by Name (Z-A)</option>
            <option value="qty-asc">Sort by Stock (Low to High)</option>
            <option value="qty-desc">Sort by Stock (High to Low)</option>
          </select>
        </div>
        <button id="add-inv-btn" class="primary-btn"><i data-lucide="plus"></i> Add Item</button>
      </div>

      <div class="card table-card">
        <table class="data-table">
          <thead>
            <tr>
              <th>ID</th>
              <th>Item Name</th>
              <th>Specification Detail</th>
              <th>Category</th>
              <th style="text-align: center;">Stock Qty</th>
              <th>Status</th>
              <th style="text-align: center;">Actions</th>
            </tr>
          </thead>
          <tbody id="inventory-table-body"></tbody>
        </table>
      </div>

      <!-- Inventory Loan & Borrow Registry Table -->
      <div class="card table-card" style="margin-top: 32px;">
        <div style="display: flex; justify-content: space-between; align-items: center; border-bottom: 1px solid var(--border-color); padding-bottom: 12px; margin-bottom: 16px;">
          <div>
            <h3 style="font-size: 15px; color: var(--text-main);">Inventory Loan & Borrow Registry</h3>
            <p style="font-size: 11px; color: var(--text-muted); margin-top: 4px;">Track assets checked out by PICs and return compliance logs.</p>
          </div>
        </div>
        <table class="data-table">
          <thead>
            <tr>
              <th>ID</th>
              <th>Item Name</th>
              <th>Borrower (PIC)</th>
              <th style="text-align: center;">Qty</th>
              <th>Loan Date</th>
              <th>Target Return</th>
              <th>Status</th>
              <th>Purpose</th>
              <th style="text-align: center;">Actions</th>
            </tr>
          </thead>
          <tbody id="loans-table-body"></tbody>
        </table>
      </div>
    `;
        this.filterAndRenderInventoryStock();
        (_a = document.getElementById('inv-search-input')) === null || _a === void 0 ? void 0 : _a.addEventListener('input', () => this.filterAndRenderInventoryStock());
        (_b = document.getElementById('inv-category-filter')) === null || _b === void 0 ? void 0 : _b.addEventListener('change', () => this.filterAndRenderInventoryStock());
        (_c = document.getElementById('inv-status-filter')) === null || _c === void 0 ? void 0 : _c.addEventListener('change', () => this.filterAndRenderInventoryStock());
        (_d = document.getElementById('inv-sort')) === null || _d === void 0 ? void 0 : _d.addEventListener('change', () => this.filterAndRenderInventoryStock());
        (_e = document.getElementById('add-inv-btn')) === null || _e === void 0 ? void 0 : _e.addEventListener('click', () => this.openInventoryModal());
    }
    filterAndRenderInventoryStock() {
        const query = (document.getElementById('inv-search-input')?.value.toLowerCase()) || '';
        const categoryFilter = (document.getElementById('inv-category-filter')?.value) || 'All';
        const statusFilter = (document.getElementById('inv-status-filter')?.value) || 'All';
        const sortVal = (document.getElementById('inv-sort')?.value) || 'id-asc';
        const tbody = document.getElementById('inventory-table-body');
        const loansBody = document.getElementById('loans-table-body');
        if (!tbody)
            return;
        tbody.innerHTML = '';
        let filtered = this.inventory.filter(item => {
            const matchesQuery = item.name.toLowerCase().includes(query) || item.id.toLowerCase().includes(query);
            const matchesCategory = categoryFilter === 'All' || item.category === categoryFilter;
            const matchesStatus = statusFilter === 'All' || item.status === statusFilter;
            return matchesQuery && matchesCategory && matchesStatus;
        });
        // Apply Sorting
        filtered.sort((a, b) => {
            if (sortVal === 'name-asc') return a.name.localeCompare(b.name);
            if (sortVal === 'name-desc') return b.name.localeCompare(a.name);
            if (sortVal === 'qty-asc') return a.qty - b.qty;
            if (sortVal === 'qty-desc') return b.qty - a.qty;
            return a.id.localeCompare(b.id);
        });
        if (filtered.length === 0) {
            tbody.innerHTML = `
        <tr>
          <td colSpan="7" style="text-align: center; color: var(--text-dark); padding: 32px 0;">No stock records found.</td>
        </tr>
      `;
        }
        else {
            filtered.forEach(item => {
                const statusClass = item.status === 'Baik' ? 'baik' : (item.status === 'Perlu Ganti' ? 'ganti' : 'dipesan');
                const row = `
          <tr>
            <td style="font-family: monospace; color: var(--text-muted); font-weight: 700;">${item.id}</td>
            <td style="color: var(--text-main); font-weight: 700;">${item.name}</td>
            <td style="color: var(--text-muted);">${item.spec || '-'}</td>
            <td><span style="background-color: var(--bg-primary); border: 1px solid var(--border-color); padding: 4px 8px; border-radius: 6px; font-size: 10px;">${item.category}</span></td>
            <td style="text-align: center; font-weight: 700; color: var(--text-main);">${item.qty}</td>
            <td><span class="status-tag ${statusClass}">${item.status}</span></td>
            <td style="text-align: center;">
              <div style="display: flex; gap: 8px; justify-content: center;">
                <button class="loan-inv-btn secondary-btn" data-id="${item.id}" title="Loan Item" style="padding: 4px 8px; color: var(--accent-blue); border-color: rgba(0, 75, 147, 0.2);"><i data-lucide="shopping-bag" style="height: 14px; width: 14px;"></i></button>
                <button class="edit-inv-btn secondary-btn" data-id="${item.id}" style="padding: 4px 8px;"><i data-lucide="edit-3" style="height: 14px; width: 14px;"></i></button>
                <button class="delete-inv-btn secondary-btn" data-id="${item.id}" style="padding: 4px 8px; color: var(--accent-red); border-color: rgba(190, 30, 45, 0.2);"><i data-lucide="trash-2" style="height: 14px; width: 14px;"></i></button>
              </div>
            </td>
          </tr>
        `;
                tbody.insertAdjacentHTML('beforeend', row);
            });
        }
        if (loansBody) {
            loansBody.innerHTML = '';
            if (this.loans.length === 0) {
                loansBody.innerHTML = `<tr><td colSpan="9" style="text-align: center; color: var(--text-dark); padding: 24px 0;">No active loans registered.</td></tr>`;
            }
            else {
                this.loans.forEach(loan => {
                    const isReturned = loan.status === 'Returned';
                    const statusTag = isReturned
                        ? `<span class="status-tag baik">Returned</span>`
                        : `<span class="status-tag ganti">Active Loan</span>`;
                    const actionBtn = isReturned
                        ? `<span style="font-size: 11px; color: var(--text-dark); font-weight: 700;">Returned</span>`
                        : `<button class="return-loan-btn primary-btn" data-id="${loan.id}" style="padding: 4px 8px; font-size: 10px;"><i data-lucide="undo-2" style="height: 12px; width: 12px;"></i> Return</button>`;
                    const row = `
            <tr>
              <td style="font-family: monospace; color: var(--text-muted); font-weight: 700;">${loan.id}</td>
              <td style="color: var(--text-main); font-weight: 700;">${loan.itemName}</td>
              <td><span class="pic-badge pic-user-1">${loan.borrower}</span></td>
              <td style="text-align: center; color: var(--text-main); font-weight: 700;">${loan.qty}</td>
              <td style="font-family: monospace; color: var(--text-muted);">${loan.loanDate}</td>
              <td style="font-family: monospace; color: var(--text-muted);">${loan.returnDate}</td>
              <td>${statusTag}</td>
              <td style="color: var(--text-muted); font-size: 11px;">${loan.purpose || '-'}</td>
              <td style="text-align: center;">${actionBtn}</td>
            </tr>
          `;
                    loansBody.insertAdjacentHTML('beforeend', row);
                });
                loansBody.querySelectorAll('.return-loan-btn').forEach(btn => {
                    btn.addEventListener('click', async (e) => {
                        const id = e.currentTarget.getAttribute('data-id');
                        if (id) {
                            await this.returnLoanedItem(id);
                        }
                    });
                });
            }
        }
        this.initInventoryRowListeners();
        this.renderLucide();
    }
    // Subview 2: Signage Inspection view
    async renderInventoryInspection(container) {
        var _a, _b;
        container.innerHTML = `
      <div style="display: grid; grid-template-columns: 280px 1fr; gap: 24px; align-items: start;">
        <!-- Left accordion: Area & Lokasi -->
        <div class="card" style="padding: 20px;">
          <div style="display: flex; justify-content: space-between; align-items: center; border-bottom: 1px solid var(--border-color); padding-bottom: 10px; margin-bottom: 16px;">
            <div>
              <h4 style="font-size: 13px; font-weight: 800; color: var(--text-main);"><i data-lucide="map-pin" style="height: 14px; width: 14px; display: inline-block; vertical-align: middle; margin-right: 4px;"></i> Area & Lokasi</h4>
              <p style="font-size: 9px; color: var(--text-muted);">Filter area kerja Anda</p>
            </div>
            <button id="add-signage-area-btn" style="background: none; border: none; color: var(--accent-blue); cursor: pointer;" title="Tambah Area"><i data-lucide="plus-circle" style="height: 18px; width: 18px;"></i></button>
          </div>
          <div id="signage-accordion-container" style="display: flex; flex-direction: column; gap: 8px;">
            <!-- Accordion items loaded dynamically -->
          </div>
        </div>

        <!-- Right content: Table audit logs -->
        <div class="card" style="padding: 24px;">
          <div style="display: flex; justify-content: space-between; align-items: center; border-bottom: 1px solid var(--border-color); padding-bottom: 12px; margin-bottom: 20px;">
            <div>
              <h3 id="inspected-loc-title" style="font-size: 15px; color: var(--text-main);">Select a Location</h3>
              <p style="font-size: 11px; color: var(--text-muted); margin-top: 4px;">Logs audit status signage di lokasi terpilih</p>
            </div>
            <button id="add-new-signage-btn" class="primary-btn" style="padding: 8px 16px; font-size: 11px; display: inline-flex; align-items: center; gap: 6px;">
              <i data-lucide="plus"></i> + Tambah Signage
            </button>
          </div>

          <table class="data-table">
            <thead>
              <tr>
                <th>Signage ID</th>
                <th>Penempatan Spesifik</th>
                <th>Status Inspeksi</th>
                <th style="text-align: center;">Pratinjau Foto</th>
                <th>Tanggal Diganti</th>
                <th style="text-align: center;">Actions</th>
              </tr>
            </thead>
            <tbody id="signage-inspection-table-body">
              <!-- Signages rows populated dynamically -->
            </tbody>
          </table>
        </div>
      </div>
    `;
        this.filterAndRenderSignage();
        (_a = document.getElementById('add-signage-area-btn')) === null || _a === void 0 ? void 0 : _a.addEventListener('click', () => this.addSignageAreaPrompt());
        (_b = document.getElementById('add-new-signage-btn')) === null || _b === void 0 ? void 0 : _b.addEventListener('click', () => this.openAddSignageModal());
    }
    filterAndRenderSignage() {
        const accordion = document.getElementById('signage-accordion-container');
        const tbody = document.getElementById('signage-inspection-table-body');
        const titleLabel = document.getElementById('inspected-loc-title');
        if (!accordion || !tbody)
            return;
        // 1. Populate Left Accordion
        accordion.innerHTML = '';
        this.signageAreas.forEach(area => {
            let locsHtml = '';
            area.locations.forEach(loc => {
                const isActive = loc.id === this.activeLocationId;
                locsHtml += `
          <div class="location-nav-item ${isActive ? 'active' : ''}" data-id="${loc.id}">
            <span>• ${loc.name}</span>
            <button class="delete-loc-btn" data-area-id="${area.id}" data-loc-id="${loc.id}" style="background: none; border: none; color: var(--text-dark); cursor: pointer; padding: 2px;"><i data-lucide="trash" style="height: 10px; width: 10px;"></i></button>
          </div>
        `;
            });
            const areaHtml = `
        <div class="area-nav-item">
          <div class="area-nav-header">
            <span>${area.name}</span>
            <div style="display: flex; gap: 4px; align-items: center;">
              <button class="add-loc-btn" data-area-id="${area.id}" style="background: none; border: none; color: var(--accent-blue); cursor: pointer; padding: 2px;"><i data-lucide="plus" style="height: 11px; width: 11px;"></i></button>
              <button class="delete-area-btn" data-id="${area.id}" style="background: none; border: none; color: var(--accent-red); cursor: pointer; padding: 2px;"><i data-lucide="trash-2" style="height: 11px; width: 11px;"></i></button>
            </div>
          </div>
          <div class="location-nav-list">
            ${locsHtml || '<span style="font-size: 10px; color: var(--text-dark); padding: 4px 8px; display: block;">No Locations.</span>'}
          </div>
        </div>
      `;
            accordion.insertAdjacentHTML('beforeend', areaHtml);
        });
        // Bind left accordion click listeners
        accordion.querySelectorAll('.location-nav-item').forEach(el => {
            el.addEventListener('click', (e) => {
                const target = e.currentTarget;
                const id = target.getAttribute('data-id');
                if (id) {
                    this.activeLocationId = id;
                    this.filterAndRenderSignage();
                }
            });
        });
        accordion.querySelectorAll('.add-loc-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                e.stopPropagation();
                const areaId = e.currentTarget.getAttribute('data-area-id');
                if (areaId)
                    this.addSignageLocationPrompt(areaId);
            });
        });
        accordion.querySelectorAll('.delete-area-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                e.stopPropagation();
                const id = e.currentTarget.getAttribute('data-id');
                if (id && confirm("Delete this Area and all locations under it?")) {
                    this.signageAreas = this.signageAreas.filter(a => a.id !== id);
                    this.saveSignageToLocalStorage();
                    this.filterAndRenderSignage();
                }
            });
        });
        accordion.querySelectorAll('.delete-loc-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                e.stopPropagation();
                const areaId = e.currentTarget.getAttribute('data-area-id');
                const locId = e.currentTarget.getAttribute('data-loc-id');
                if (areaId && locId && confirm("Delete this location audit logs?")) {
                    const area = this.signageAreas.find(a => a.id === areaId);
                    if (area) {
                        area.locations = area.locations.filter(l => l.id !== locId);
                        this.signageItems = this.signageItems.filter(i => i.locationId !== locId);
                        this.saveSignageToLocalStorage();
                        this.filterAndRenderSignage();
                    }
                }
            });
        });
        // 2. Populate Right Inspection Table
        tbody.innerHTML = '';
        let activeLocName = 'Select a Location';
        for (const a of this.signageAreas) {
            const match = a.locations.find(l => l.id === this.activeLocationId);
            if (match) {
                activeLocName = match.name;
                break;
            }
        }
        if (titleLabel)
            titleLabel.innerHTML = `<i data-lucide="layout" style="height: 16px; width: 16px; display: inline-block; vertical-align: middle; margin-right: 6px;"></i> ${activeLocName}`;
        const items = this.signageItems.filter(i => i.locationId === this.activeLocationId);
        if (items.length === 0) {
            tbody.innerHTML = `
        <tr>
          <td colSpan="6" style="text-align: center; color: var(--text-dark); padding: 32px 0;">No signage audit records in this location.</td>
        </tr>
      `;
        }
        else {
            items.forEach(item => {
                const isGood = item.status === 'Aktif';
                const row = `
          <tr>
            <td style="font-family: monospace; color: var(--text-muted); font-weight: 700;">${item.id}</td>
            <td style="color: var(--text-main); font-weight: 700;">${item.placement}</td>
            <td>
              <select class="signage-status-select" data-id="${item.id}" style="background-color: ${isGood ? 'rgba(16, 185, 129, 0.08)' : 'rgba(190, 30, 45, 0.08)'}; border: 1px solid ${isGood ? 'rgba(16, 185, 129, 0.2)' : 'rgba(190, 30, 45, 0.2)'}; color: ${isGood ? 'var(--accent-emerald)' : '#ff6b6b'}; border-radius: 6px; padding: 4px 8px; font-size: 11px; font-weight: 700;">
                <option value="Aktif" ${isGood ? 'selected' : ''}>Aktif</option>
                <option value="Perlu Diganti" ${!isGood ? 'selected' : ''}>Perlu Diganti</option>
              </select>
            </td>
            <td style="text-align: center;">
              <img src="${item.photoUrl}" style="height: 36px; width: 36px; object-fit: cover; border-radius: 6px; border: 1px solid var(--border-color);" alt="Signage View" onerror="this.src='https://images.unsplash.com/photo-1572021335469-31706a17aaef?w=40&fit=crop&q=60'" />
            </td>
            <td style="font-family: monospace; color: var(--text-muted);">${item.replacedDate}</td>
            <td style="text-align: center;">
              <button class="delete-signage-btn secondary-btn" data-id="${item.id}" style="padding: 4px 8px; color: var(--accent-red); border-color: rgba(190, 30, 45, 0.2);"><i data-lucide="trash-2" style="height: 14px; width: 14px;"></i></button>
            </td>
          </tr>
        `;
                tbody.insertAdjacentHTML('beforeend', row);
            });
            tbody.querySelectorAll('.signage-status-select').forEach(select => {
                select.addEventListener('change', (e) => {
                    const target = e.target;
                    const id = target.getAttribute('data-id');
                    if (id) {
                        const item = this.signageItems.find(s => s.id === id);
                        if (item) {
                            item.status = target.value;
                            this.saveSignageToLocalStorage();
                            this.filterAndRenderSignage();
                        }
                    }
                });
            });
            tbody.querySelectorAll('.delete-signage-btn').forEach(btn => {
                btn.addEventListener('click', (e) => {
                    const id = e.currentTarget.getAttribute('data-id');
                    if (id && confirm("Delete this signage audit entry?")) {
                        this.signageItems = this.signageItems.filter(s => s.id !== id);
                        this.saveSignageToLocalStorage();
                        this.filterAndRenderSignage();
                    }
                });
            });
        }
        this.renderLucide();
    }
    addSignageAreaPrompt() {
        const name = prompt("Enter new Area name:");
        if (name) {
            const newArea = {
                id: `AR-${Date.now().toString().slice(-4)}`,
                name,
                locations: []
            };
            this.signageAreas.push(newArea);
            this.saveSignageToLocalStorage();
            this.filterAndRenderSignage();
        }
    }
    addSignageLocationPrompt(areaId) {
        const name = prompt("Enter location name under this area:");
        const area = this.signageAreas.find(a => a.id === areaId);
        if (name && area) {
            const newLoc = {
                id: `LOC-${Date.now().toString().slice(-4)}`,
                name
            };
            area.locations.push(newLoc);
            this.activeLocationId = newLoc.id;
            this.saveSignageToLocalStorage();
            this.filterAndRenderSignage();
        }
    }
    openAddSignageModal() {
        var _a, _b, _c;
        if (!this.activeLocationId) {
            alert("Please select a specific location on the left panel first!");
            return;
        }
        const overlay = document.getElementById('modal-overlay');
        if (!overlay)
            return;
        overlay.innerHTML = `
      <div class="modal-content">
        <button id="close-modal-btn" class="close-modal-btn"><i data-lucide="x"></i></button>
        <div class="modal-header">
          <h3>+ Tambah Audit Signage</h3>
          <p style="font-size: 11px; color: var(--text-muted); margin-top: 4px;">Record signage details for inspection logs.</p>
        </div>
        <form id="add-signage-form">
          <div class="form-group">
            <label>Signage ID</label>
            <input type="text" id="m-sig-id" disabled class="form-control" value="SG-${Date.now().toString().slice(-3)}" />
          </div>
          <div class="form-group">
            <label>Specific Placement (Penempatan Spesifik)</label>
            <input type="text" id="m-sig-placement" required class="form-control" placeholder="E.g. Lobby Entrance Column B..." />
          </div>
          <div class="form-group">
            <label>Inspection Status (Status Inspeksi)</label>
            <select id="m-sig-status" class="form-control">
              <option value="Aktif">Aktif</option>
              <option value="Perlu Diganti">Perlu Diganti</option>
            </select>
          </div>
          <div class="form-group">
            <label>Photo Preview URL</label>
            <input type="text" id="m-sig-photo" class="form-control" value="https://images.unsplash.com/photo-1572021335469-31706a17aaef?w=80&fit=crop&q=60" />
          </div>
          <div class="form-group">
            <label>Last Replaced Date (Tanggal Diganti)</label>
            <input type="date" id="m-sig-date" required class="form-control" value="${new Date().toISOString().split('T')[0]}" />
          </div>
          
          <div class="form-actions">
            <button type="button" id="cancel-sig-btn" class="secondary-btn">Cancel</button>
            <button type="submit" class="primary-btn">Save Audit Entry</button>
          </div>
        </form>
      </div>
    `;
        overlay.classList.remove('hidden');
        this.renderLucide();
        const closeModal = () => overlay.classList.add('hidden');
        (_a = document.getElementById('close-modal-btn')) === null || _a === void 0 ? void 0 : _a.addEventListener('click', closeModal);
        (_b = document.getElementById('cancel-sig-btn')) === null || _b === void 0 ? void 0 : _b.addEventListener('click', closeModal);
        (_c = document.getElementById('add-signage-form')) === null || _c === void 0 ? void 0 : _c.addEventListener('submit', (e) => {
            e.preventDefault();
            const id = document.getElementById('m-sig-id').value;
            const placement = document.getElementById('m-sig-placement').value;
            const status = document.getElementById('m-sig-status').value;
            const photoUrl = document.getElementById('m-sig-photo').value;
            const replacedDate = document.getElementById('m-sig-date').value;
            const newItem = {
                id,
                locationId: this.activeLocationId,
                placement,
                status,
                photoUrl,
                replacedDate
            };
            this.signageItems.push(newItem);
            this.saveSignageToLocalStorage();
            closeModal();
            this.filterAndRenderSignage();
        });
    }
    initInventoryRowListeners() {
        document.querySelectorAll('.loan-inv-btn').forEach(el => {
            el.addEventListener('click', (e) => {
                const btn = e.target.closest('.loan-inv-btn');
                const id = btn === null || btn === void 0 ? void 0 : btn.getAttribute('data-id');
                if (id) {
                    this.openLoanModal(id);
                }
            });
        });
        document.querySelectorAll('.edit-inv-btn').forEach(el => {
            el.addEventListener('click', (e) => {
                const btn = e.target.closest('.edit-inv-btn');
                const id = btn === null || btn === void 0 ? void 0 : btn.getAttribute('data-id');
                if (id) {
                    const item = this.inventory.find(i => i.id === id);
                    if (item)
                        this.openInventoryModal(item);
                }
            });
        });
        document.querySelectorAll('.delete-inv-btn').forEach(el => {
            el.addEventListener('click', async (e) => {
                const btn = e.target.closest('.delete-inv-btn');
                const id = btn === null || btn === void 0 ? void 0 : btn.getAttribute('data-id');
                if (id && confirm("Delete this inventory item?")) {
                    await this.deleteInventoryItem(id);
                    this.filterAndRenderInventoryStock();
                }
            });
        });
    }
    openLoanModal(itemId) {
        var _a, _b, _c;
        const overlay = document.getElementById('modal-overlay');
        if (!overlay)
            return;
        const item = this.inventory.find(i => i.id === itemId);
        if (!item)
            return;
        overlay.innerHTML = `
      <div class="modal-content">
        <button id="close-modal-btn" class="close-modal-btn"><i data-lucide="x"></i></button>
        <div class="modal-header">
          <h3>Loan Asset Item</h3>
          <p style="font-size: 11px; color: var(--text-muted); margin-top: 4px;">Submit borrow checkout for: ${item.name} (Max stock: ${item.qty})</p>
        </div>
        <form id="loan-item-form">
          <div class="form-group">
            <label>Borrower Name (PIC)</label>
            <select id="m-loan-pic" class="form-control">
              <option value="User 1">User 1</option>
              <option value="User 2">User 2</option>
              <option value="User 3">User 3</option>
            </select>
          </div>
          <div class="form-group">
            <label>Quantity to Borrow</label>
            <input type="number" id="m-loan-qty" min="1" max="${item.qty}" required class="form-control" value="1" />
          </div>
          <div class="form-group">
            <label>Target Return Date</label>
            <input type="date" id="m-loan-return-date" required class="form-control" value="${new Date(Date.now() + 86400000 * 2).toISOString().split('T')[0]}" />
          </div>
          <div class="form-group">
            <label>Purpose / Event</label>
            <input type="text" id="m-loan-purpose" required class="form-control" placeholder="E.g. Corporate banner placement..." />
          </div>
          
          <div class="form-actions">
            <button type="button" id="cancel-loan-btn" class="secondary-btn">Cancel</button>
            <button type="submit" class="primary-btn">Confirm Checkout</button>
          </div>
        </form>
      </div>
    `;
        overlay.classList.remove('hidden');
        this.renderLucide();
        const closeModal = () => overlay.classList.add('hidden');
        (_a = document.getElementById('close-modal-btn')) === null || _a === void 0 ? void 0 : _a.addEventListener('click', closeModal);
        (_b = document.getElementById('cancel-loan-btn')) === null || _b === void 0 ? void 0 : _b.addEventListener('click', closeModal);
        (_c = document.getElementById('loan-item-form')) === null || _c === void 0 ? void 0 : _c.addEventListener('submit', async (e) => {
            e.preventDefault();
            const borrower = document.getElementById('m-loan-pic').value;
            const qtyStr = document.getElementById('m-loan-qty').value;
            const qty = parseInt(qtyStr, 10);
            const returnDate = document.getElementById('m-loan-return-date').value;
            const purpose = document.getElementById('m-loan-purpose').value;
            if (qty > item.qty) {
                alert("Requested quantity exceeds current available stock!");
                return;
            }
            item.qty -= qty;
            this.saveInventoryToLocalStorage();
            const newLoan = {
                id: `LN-${Date.now().toString().slice(-4)}`,
                itemId: item.id,
                itemName: item.name,
                borrower,
                qty,
                loanDate: new Date().toISOString().split('T')[0],
                returnDate,
                status: 'Borrowed',
                purpose
            };
            this.loans.push(newLoan);
            this.saveLoansToLocalStorage();
            closeModal();
            this.filterAndRenderInventoryStock();
            try {
                await fetch(`${this.apiBase}/inventory/${item.id}`, {
                    method: 'PUT',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(item)
                });
                await fetch(`${this.apiBase}/loans`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(newLoan)
                });
            }
            catch (err) {
                console.warn("Server offline. Loan synced locally.");
            }
        });
    }
    async returnLoanedItem(loanId) {
        const loan = this.loans.find(l => l.id === loanId);
        if (!loan || loan.status === 'Returned')
            return;
        const item = this.inventory.find(i => i.id === loan.itemId);
        if (item) {
            item.qty += loan.qty;
            this.saveInventoryToLocalStorage();
        }
        loan.status = 'Returned';
        this.saveLoansToLocalStorage();
        this.filterAndRenderInventoryStock();
        try {
            if (item) {
                await fetch(`${this.apiBase}/inventory/${item.id}`, {
                    method: 'PUT',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(item)
                });
            }
            await fetch(`${this.apiBase}/loans/${loan.id}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(loan)
            });
        }
        catch (e) {
            console.warn("Server offline. Item returned locally.");
        }
    }
    async deleteInventoryItem(id) {
        this.inventory = this.inventory.filter(i => i.id !== id);
        this.saveInventoryToLocalStorage();
        try {
            await fetch(`${this.apiBase}/inventory/${id}`, { method: 'DELETE' });
        }
        catch (e) {
            console.warn("Server offline. Inventory item deleted locally.");
        }
    }
    openInventoryModal(editItem) {
        var _a, _b, _c;
        const overlay = document.getElementById('modal-overlay');
        if (!overlay)
            return;
        const isEdit = !!editItem;
        overlay.innerHTML = `
      <div class="modal-content">
        <button id="close-modal-btn" class="close-modal-btn"><i data-lucide="x"></i></button>
        <div class="modal-header">
          <h3>${isEdit ? 'Modify Stock details' : 'New Stock Item'}</h3>
        </div>
        <form id="save-inv-form">
          <div class="form-group">
            <label>Item ID</label>
            <input type="text" id="m-inv-id" disabled class="form-control" value="${isEdit ? editItem.id : 'INV-' + Date.now().toString().slice(-3)}" />
          </div>
          <div class="form-group">
            <label>Item Name</label>
            <input type="text" id="m-inv-name" required class="form-control" placeholder="Enter item name..." value="${isEdit ? editItem.name : ''}" />
          </div>
          <div class="form-group">
            <label>Specification Detail</label>
            <input type="text" id="m-inv-spec" class="form-control" placeholder="Spec or dimensions..." value="${isEdit ? (editItem.spec || '') : ''}" />
          </div>
          <div class="form-group">
            <label>Category</label>
            <select id="m-inv-cat" class="form-control">
              <option value="Signage" ${isEdit && editItem.category === 'Signage' ? 'selected' : ''}>Signage</option>
              <option value="Stiker" ${isEdit && editItem.category === 'Stiker' ? 'selected' : ''}>Stiker</option>
              <option value="ID Card" ${isEdit && editItem.category === 'ID Card' ? 'selected' : ''}>ID Card</option>
              <option value="Merchandise" ${isEdit && editItem.category === 'Merchandise' ? 'selected' : ''}>Merchandise</option>
            </select>
          </div>
          
          <div class="grid-4" style="grid-template-columns: 1fr 1fr; gap: 16px; margin: 0;">
            <div class="form-group">
              <label>Stock Qty</label>
              <input type="number" id="m-inv-qty" min="0" required class="form-control" value="${isEdit ? editItem.qty : 1}" />
            </div>
            <div class="form-group">
              <label>Condition Status</label>
              <select id="m-inv-status" class="form-control">
                <option value="Baik" ${isEdit && editItem.status === 'Baik' ? 'selected' : ''}>Baik</option>
                <option value="Perlu Ganti" ${isEdit && editItem.status === 'Perlu Ganti' ? 'selected' : ''}>Perlu Ganti</option>
                <option value="Dipesan" ${isEdit && editItem.status === 'Dipesan' ? 'selected' : ''}>Dipesan</option>
              </select>
            </div>
          </div>

          <div class="form-actions">
            <button type="button" id="cancel-inv-btn" class="secondary-btn">Cancel</button>
            <button type="submit" class="primary-btn">Save Item</button>
          </div>
        </form>
      </div>
    `;
        overlay.classList.remove('hidden');
        this.renderLucide();
        const closeModal = () => overlay.classList.add('hidden');
        (_a = document.getElementById('close-modal-btn')) === null || _a === void 0 ? void 0 : _a.addEventListener('click', closeModal);
        (_b = document.getElementById('cancel-inv-btn')) === null || _b === void 0 ? void 0 : _b.addEventListener('click', closeModal);
        (_c = document.getElementById('save-inv-form')) === null || _c === void 0 ? void 0 : _c.addEventListener('submit', async (e) => {
            e.preventDefault();
            const id = document.getElementById('m-inv-id').value;
            const name = document.getElementById('m-inv-name').value;
            const spec = document.getElementById('m-inv-spec').value;
            const category = document.getElementById('m-inv-cat').value;
            const qty = parseInt(document.getElementById('m-inv-qty').value, 10);
            const status = document.getElementById('m-inv-status').value;
            const payload = { id, name, spec, category, qty, status };
            if (isEdit) {
                this.inventory = this.inventory.map(i => i.id === id ? payload : i);
            }
            else {
                this.inventory.push(payload);
            }
            this.saveInventoryToLocalStorage();
            closeModal();
            this.filterAndRenderInventoryStock();
            try {
                const url = isEdit ? `${this.apiBase}/inventory/${id}` : `${this.apiBase}/inventory`;
                const method = isEdit ? 'PUT' : 'POST';
                const res = await fetch(url, {
                    method: method,
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(payload)
                });
                if (res.ok) {
                    const saved = await res.json();
                    this.inventory = this.inventory.map(i => i.id === id ? saved : i);
                    this.saveInventoryToLocalStorage();
                    this.filterAndRenderInventoryStock();
                }
            }
            catch (err) {
                console.warn("Server offline. Inventory item saved locally.");
            }
        });
    }
    // ── 4. RENDER SETTINGS ──
    renderSettings(container) {
        var _a, _b, _c, _d, _e;
        container.innerHTML = `
      <div class="card" style="max-width: 600px; margin: 0 auto; display: flex; flex-direction: column; gap: 20px;">
        <div style="border-bottom: 1px solid var(--border-color); padding-bottom: 12px;">
          <h3 style="font-size: 16px; color: var(--text-main);">Firebase Google Cloud Configuration</h3>
          <p style="font-size: 11px; color: var(--text-muted); margin-top: 4px;">Set system environmental files to establish a secure database bridge with Google Cloud Firestore.</p>
        </div>

        <div style="font-size: 12px; line-height: 1.6; color: var(--text-muted); padding: 12px; background-color: rgba(0, 0, 0, 0.02); border-radius: 8px; border: 1px solid var(--border-color);">
          <strong style="color: var(--text-main); display: block; margin-bottom: 4px;">Connection Guide:</strong>
          To link with Google Cloud Firestore:
          <ol style="margin-left: 20px; margin-top: 6px; display: flex; flex-direction: column; gap: 4px;">
            <li>Place your service-account JSON key inside the server's root folder.</li>
            <li>Define system properties before spinning up the Sinatra process:
              <br /><code style="background-color: var(--bg-primary); padding: 2px 6px; border-radius: 4px; display: inline-block; font-size: 10px; margin-top: 4px; color: #ff6b6b;">set GOOGLE_APPLICATION_CREDENTIALS="path/to/key.json"</code>
              <br /><code style="background-color: var(--bg-primary); padding: 2px 6px; border-radius: 4px; display: inline-block; font-size: 10px; margin-top: 2px; color: #ff6b6b;">set FIRESTORE_PROJECT_ID="your-project-id"</code>
            </li>
            <li>Run Sinatra backend server and it will establish real-time sync with Google Cloud Firestore!</li>
          </ol>
        </div>

        <div style="display: flex; justify-content: space-between; align-items: center; border-top: 1px solid var(--border-color); padding-top: 16px;">
          <span style="font-size: 11px; color: var(--text-dark); font-weight: 700;">System Offline Mock Status: <span style="color: var(--accent-emerald)">ACTIVE</span></span>
          <button id="test-conn-btn" class="primary-btn"><i data-lucide="refresh-cw"></i> Test Connection</button>
        </div>
      </div>

      <!-- Data Management Card -->
      <div class="card" style="max-width: 600px; margin: 24px auto 0 auto; display: flex; flex-direction: column; gap: 20px;">
        <div style="border-bottom: 1px solid var(--border-color); padding-bottom: 12px;">
          <h3 style="font-size: 16px; color: var(--text-main);">Data Management Control Center</h3>
          <p style="font-size: 11px; color: var(--text-muted); margin-top: 4px;">Import, export, or reset all active system logs and inventory files.</p>
        </div>

        <div style="display: flex; flex-direction: column; gap: 12px;">
          <div style="display: flex; gap: 12px; flex-wrap: wrap;">
            <button id="db-export-json-btn" class="primary-btn" style="padding: 10px 16px; font-size: 11px;">
              <i data-lucide="download"></i> Export Database (JSON)
            </button>
            <label class="secondary-btn" style="display: inline-flex; align-items: center; gap: 8px; cursor: pointer; padding: 10px 16px; font-size: 11px; margin: 0;">
              <i data-lucide="upload"></i> Import Database (JSON)
              <input type="file" id="db-import-file" style="display: none;" accept=".json" />
            </label>
          </div>
          <div style="display: flex; gap: 12px; flex-wrap: wrap;">
            <button id="db-reset-btn" class="secondary-btn" style="color: var(--accent-amber); border-color: rgba(245, 158, 11, 0.2); font-size: 11px; display: inline-flex; align-items: center; gap: 6px;">
              <i data-lucide="rotate-ccw"></i> Reset Defaults
            </button>
            <button id="db-clear-btn" class="secondary-btn" style="color: var(--accent-red); border-color: rgba(190, 30, 45, 0.2); font-size: 11px; display: inline-flex; align-items: center; gap: 6px;">
              <i data-lucide="trash-2"></i> Wipe Storage
            </button>
          </div>
        </div>
      </div>
    `;
        (_a = document.getElementById('test-conn-btn')) === null || _a === void 0 ? void 0 : _a.addEventListener('click', async () => {
            await this.checkDatabaseStatus();
            alert("Database connection status re-evaluated. Check the indicator at the bottom-left sidebar panel.");
        });
        // Export JSON
        (_b = document.getElementById('db-export-json-btn')) === null || _b === void 0 ? void 0 : _b.addEventListener('click', () => {
            const dbBackup = {
                tasks: this.tasks,
                inventory: this.inventory,
                loans: this.loans,
                signageAreas: this.signageAreas,
                signageItems: this.signageItems
            };
            const jsonContent = 'data:text/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(dbBackup, null, 2));
            const link = document.createElement('a');
            link.href = jsonContent;
            link.download = `OmniSuite_Backup_${Date.now()}.json`;
            link.click();
        });
        // Import JSON
        (_c = document.getElementById('db-import-file')) === null || _c === void 0 ? void 0 : _c.addEventListener('change', (e) => {
            var _a;
            const fileInput = e.target;
            const file = (_a = fileInput.files) === null || _a === void 0 ? void 0 : _a[0];
            if (!file)
                return;
            const reader = new FileReader();
            reader.onload = async (evt) => {
                var _a;
                try {
                    const parsed = JSON.parse((_a = evt.target) === null || _a === void 0 ? void 0 : _a.result);
                    if (parsed.tasks) {
                        this.tasks = parsed.tasks;
                        this.saveTasksToLocalStorage();
                    }
                    if (parsed.inventory) {
                        this.inventory = parsed.inventory;
                        this.saveInventoryToLocalStorage();
                    }
                    if (parsed.loans) {
                        this.loans = parsed.loans;
                        this.saveLoansToLocalStorage();
                    }
                    if (parsed.signageAreas) {
                        this.signageAreas = parsed.signageAreas;
                    }
                    if (parsed.signageItems) {
                        this.signageItems = parsed.signageItems;
                    }
                    this.saveSignageToLocalStorage();
                    alert("Database successfully imported! Reloading views...");
                    this.loadView();
                }
                catch (err) {
                    alert("Invalid backup JSON file.");
                }
            };
            reader.readAsText(file);
        });
        // Reset Defaults
        (_d = document.getElementById('db-reset-btn')) === null || _d === void 0 ? void 0 : _d.addEventListener('click', () => {
            if (confirm("Reset active database tables to factory seeded values? This will wipe recent edits.")) {
                localStorage.removeItem('omnisuite_tasks');
                localStorage.removeItem('omnisuite_inventory');
                localStorage.removeItem('omnisuite_loans');
                localStorage.removeItem('omnisuite_signage_areas');
                localStorage.removeItem('omnisuite_signage_items');
                this.loadTasksFromLocalStorage();
                this.loadInventoryFromLocalStorage();
                this.loadLoansFromLocalStorage();
                this.loadSignageFromLocalStorage();
                alert("Database reset to factory seeds completed!");
                this.loadView();
            }
        });
        // Wipe Storage
        (_e = document.getElementById('db-clear-btn')) === null || _e === void 0 ? void 0 : _e.addEventListener('click', () => {
            if (confirm("Are you sure you want to completely clear browser localStorage? This wipes all system records.")) {
                localStorage.clear();
                this.tasks = [];
                this.inventory = [];
                this.loans = [];
                this.signageAreas = [];
                this.signageItems = [];
                alert("Local storage wiped clean!");
                this.loadView();
            }
        });
    }
    async renderSharedDrive(container) {
        var _a, _b, _c, _d, _e;
        container.innerHTML = `
      <div class="card" style="padding: 24px; min-height: 400px; display: flex; flex-direction: column;">
        <div style="display: flex; justify-content: space-between; align-items: center; border-bottom: 1px solid var(--border-color); padding-bottom: 16px; margin-bottom: 24px;">
          <div>
            <h3 style="font-size: 18px; color: var(--text-main); font-weight: 700; display: flex; align-items: center; gap: 8px;">
              <i data-lucide="image" style="color: var(--accent-blue);"></i> Foto Resepsi & Kunjungan Tamu
            </h3>
            <p style="font-size: 12px; color: var(--text-muted); margin-top: 4px;">Lihat dan unggah foto kunjungan resmi di shared drive perusahaan</p>
          </div>
          <div style="display: flex; gap: 12px;">
            <button id="refresh-sd-btn" class="secondary-btn" style="display: flex; align-items: center; gap: 6px; font-size: 12px; padding: 8px 16px;">
              <i data-lucide="refresh-cw" style="height: 14px; width: 14px;"></i> Refresh
            </button>
            <button id="upload-sd-btn" class="primary-btn" style="display: flex; align-items: center; gap: 6px; font-size: 12px; padding: 8px 16px; background-color: var(--accent-blue); border: none;">
              <i data-lucide="upload-cloud" style="height: 14px; width: 14px;"></i> + Unggah Foto Baru
            </button>
            <input type="file" id="sd-file-input" style="display: none;" accept="image/*" />
          </div>
        </div>

        <div id="sd-path-display" style="background-color: var(--bg-primary); border: 1px solid var(--border-color); padding: 8px 16px; border-radius: 8px; font-family: monospace; font-size: 11px; color: var(--text-muted); margin-bottom: 24px; display: inline-flex; align-items: center; gap: 8px; width: fit-content;">
          <i data-lucide="folder" style="height: 12px; width: 12px;"></i> Loading path...
        </div>

        <div id="sd-files-grid" style="display: grid; grid-template-columns: repeat(auto-fill, minmax(200px, 1fr)); gap: 20px; flex-grow: 1;">
          <!-- Populated dynamically -->
        </div>
      </div>
    `;
        const grid = document.getElementById('sd-files-grid');
        const pathDisplay = document.getElementById('sd-path-display');
        const refreshBtn = document.getElementById('refresh-sd-btn');
        const uploadBtn = document.getElementById('upload-sd-btn');
        const fileInput = document.getElementById('sd-file-input');
        const loadFiles = async () => {
            if (!grid || !pathDisplay)
                return;
            grid.innerHTML = `<div style="grid-column: 1/-1; text-align: center; padding: 48px; color: var(--text-muted);">Loading files...</div>`;
            try {
                const res = await this.fetchWithTimeout(`${this.apiBase}/shared-drive/files`, { timeout: 5000 });
                if (res.ok) {
                    const data = await res.json();
                    pathDisplay.innerHTML = `<i data-lucide="folder" style="height: 12px; width: 12px;"></i> ${data.path}`;
                    this.renderLucide();
                    if (data.files.length === 0) {
                        grid.innerHTML = `
              <div style="grid-column: 1/-1; display: flex; flex-direction: column; align-items: center; justify-content: center; padding: 64px 24px; text-align: center;">
                <div style="background-color: rgba(255, 255, 255, 0.05); padding: 20px; border-radius: 50%; margin-bottom: 16px;">
                  <i data-lucide="folder-open" style="height: 48px; width: 48px; color: var(--text-muted);"></i>
                </div>
                <h4 style="font-size: 14px; font-weight: 700; color: var(--text-main); margin-bottom: 6px;">Folder Kosong atau Tidak Dapat Diakses</h4>
                <p style="font-size: 12px; color: var(--text-muted); max-width: 320px; margin-bottom: 16px;">Pastikan backend server aktif dan dapat mengakses shared drive.</p>
                <button id="sd-retry-btn" class="primary-btn" style="font-size: 11px; padding: 6px 16px;"><i data-lucide="refresh-cw"></i> Coba Muat Ulang</button>
              </div>
            `;
                        document.getElementById('sd-retry-btn')?.addEventListener('click', loadFiles);
                        this.renderLucide();
                    }
                    else {
                        grid.innerHTML = '';
                        data.files.forEach((file) => {
                            const fileCard = `
                <div class="card" style="padding: 10px; display: flex; flex-direction: column; gap: 8px; border: 1px solid var(--border-color); border-radius: 12px; overflow: hidden; background-color: var(--bg-secondary);">
                  <div style="width: 100%; aspect-ratio: 4/3; border-radius: 8px; overflow: hidden; background-color: var(--bg-primary); display: flex; align-items: center; justify-content: center; position: relative;">
                    <img src="${file.url}" style="width: 100%; height: 100%; object-fit: cover;" onerror="this.src='https://images.unsplash.com/photo-1579546929518-9e396f3cc809?w=300&fit=crop&q=60'; this.onerror=null;" />
                  </div>
                  <div style="display: flex; flex-direction: column; gap: 2px;">
                    <span style="font-size: 11px; font-weight: 700; color: var(--text-main); white-space: nowrap; overflow: hidden; text-overflow: ellipsis;" title="${file.name}">${file.name}</span>
                    <span style="font-size: 9px; color: var(--text-muted);">${(file.size / 1024).toFixed(1)} KB | ${file.mtime}</span>
                  </div>
                </div>
              `;
                            grid.insertAdjacentHTML('beforeend', fileCard);
                        });
                    }
                }
                else {
                    throw new Error("API call failed");
                }
            }
            catch (err) {
                if (grid) {
                    grid.innerHTML = `
            <div style="grid-column: 1/-1; display: flex; flex-direction: column; align-items: center; justify-content: center; padding: 64px 24px; text-align: center;">
              <div style="background-color: rgba(190, 30, 45, 0.1); padding: 20px; border-radius: 50%; margin-bottom: 16px;">
                <i data-lucide="alert-circle" style="height: 48px; width: 48px; color: var(--accent-red);"></i>
              </div>
              <h4 style="font-size: 14px; font-weight: 700; color: var(--text-main); margin-bottom: 6px;">Gagal Memuat Shared Drive</h4>
              <p style="font-size: 12px; color: var(--text-muted); max-width: 320px; margin-bottom: 16px;">Error: ${err instanceof Error ? err.message : 'Unknown connection error'}</p>
              <button id="sd-retry-btn" class="primary-btn" style="font-size: 11px; padding: 6px 16px;"><i data-lucide="refresh-cw"></i> Coba Muat Ulang</button>
            </div>
          `;
                    document.getElementById('sd-retry-btn')?.addEventListener('click', loadFiles);
                    this.renderLucide();
                }
            }
        };
        refreshBtn?.addEventListener('click', loadFiles);
        uploadBtn?.addEventListener('click', () => fileInput.click());
        fileInput?.addEventListener('change', async () => {
            if (!fileInput.files || fileInput.files.length === 0)
                return;
            const file = fileInput.files[0];
            const formData = new FormData();
            formData.append('file', file);
            if (grid)
                grid.innerHTML = `<div style="grid-column: 1/-1; text-align: center; padding: 48px; color: var(--text-muted);">Uploading image...</div>`;
            try {
                const res = await fetch(`${this.apiBase}/shared-drive/upload`, {
                    method: 'POST',
                    body: formData
                });
                if (res.ok) {
                    fileInput.value = '';
                    await loadFiles();
                }
                else {
                    alert('Upload failed!');
                    await loadFiles();
                }
            }
            catch (err) {
                alert('Error uploading file: ' + err);
                await loadFiles();
            }
        });
        await loadFiles();
    }
}
// Instantiate App
window.addEventListener('DOMContentLoaded', () => {
    window.app = new OmniSuite();
});
