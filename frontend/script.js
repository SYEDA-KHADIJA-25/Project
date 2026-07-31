// TYPEWRITER ANIMATION
const phrases = ["Your Career", "Your Dream Job", "Your Success"];
let currentPhraseIdx = 0;
let currentCharIdx = 0;
let isDeleting = false;
let typeSpeed = 100;

function type() {
    const el = document.getElementById('typewriter-text');
    if (!el) return;

    const currentPhrase = phrases[currentPhraseIdx];

    if (isDeleting) {
        el.innerText = currentPhrase.substring(0, currentCharIdx - 1);
        currentCharIdx--;
        typeSpeed = 50;
    } else {
        el.innerText = currentPhrase.substring(0, currentCharIdx + 1);
        currentCharIdx++;
        typeSpeed = 150;
    }

    if (!isDeleting && currentCharIdx === currentPhrase.length) {
        typeSpeed = 2000; // Pause at end of phrase
        isDeleting = true;
    } else if (isDeleting && currentCharIdx === 0) {
        isDeleting = false;
        currentPhraseIdx = (currentPhraseIdx + 1) % phrases.length;
        typeSpeed = 500; // Pause before typing next phrase
    }

    setTimeout(type, typeSpeed);
}

// Start typing when DOM loads
document.addEventListener('DOMContentLoaded', () => {
    setTimeout(type, 1000);
});

function showSection(sectionId) {
    if (!getCurrentUser()) {
        applyAuthGate();
        return;
    }

    const targetSection = document.getElementById(sectionId);
    const currentSection = document.querySelector('.section.active');

    // Mobile menu close
    const navLinks = document.getElementById('navLinks');
    if (navLinks && navLinks.classList.contains('show')) {
        navLinks.classList.remove('show');
    }

    if (currentSection && currentSection.id !== sectionId) {
        // Fade out current
        currentSection.style.opacity = '0';
        setTimeout(() => {
            currentSection.classList.remove('active');
            currentSection.style.opacity = '1'; // reset for next time

            targetSection.classList.add('active');
        }, 300); // Wait for transition
    } else if (!currentSection) {
        targetSection.classList.add('active');
    }

    // Update active class on navigation buttons
    const buttons = document.querySelectorAll('.nav-btn');
    buttons.forEach(btn => btn.classList.remove('active'));

    const activeBtn = Array.from(buttons).find(btn => btn.getAttribute('onclick').includes(sectionId));
    if (activeBtn) activeBtn.classList.add('active');

    if (sectionId === 'profile') refreshProfileUI();
    if (sectionId === 'dashboard') refreshDashboardUI();
    if (sectionId === 'history') {
        const active = document.querySelector('.history-filters .filter-btn.active');
        const filterType = active
            ? (active.textContent.includes('Today') ? 'Today'
                : active.textContent.includes('week') ? 'Week'
                : active.textContent.includes('month') ? 'Month'
                : 'All')
            : 'All';
        renderHistory(filterType);
    }
}

function toggleMobileMenu() {
    document.getElementById('navLinks').classList.toggle('show');
}

// SCROLL TO TOP LISTENER
window.addEventListener('scroll', () => {
    const btn = document.getElementById('scrollTopBtn');
    if (window.scrollY > 300) {
        btn.style.display = 'block';
    } else {
        btn.style.display = 'none';
    }
});

// SPLASH SCREEN LOGIC
window.addEventListener('load', () => {
    const splash = document.getElementById('splashScreen');
    if (splash) {
        setTimeout(() => {
            splash.style.opacity = '0';
            setTimeout(() => splash.style.display = 'none', 500);
        }, 1000);
    }
});

// DASHBOARD
document.addEventListener('DOMContentLoaded', () => {
    loadTableData();
});

function refreshDashboardUI() {
    const user = getCurrentUser();
    const nameEl = document.getElementById('dashUserName');
    const dateEl = document.getElementById('currentDate');
    if (nameEl) nameEl.innerText = user?.username || 'Student';
    if (dateEl) {
        dateEl.innerText = new Date().toLocaleDateString('en-US', {
            weekday: 'short', month: 'short', day: 'numeric'
        });
    }

    const DAY = 24 * 60 * 60 * 1000;
    const now = Date.now();
    const todayCount = searchHistory.filter(h => now - h.timeVal < DAY).length;

    const setText = (id, val) => {
        const el = document.getElementById(id);
        if (el) el.innerText = val;
    };
    setText('dashSkillsCount', mySkills.length);
    setText('dashSearchesCount', searchHistory.length);
    setText('dashTodayCount', todayCount);
    setText('dashResumeStatus', window.cachedResumeText ? 'Uploaded' : 'Not uploaded');

    const list = document.getElementById('dashActivityList');
    const empty = document.getElementById('dashActivityEmpty');
    if (!list) return;
    list.innerHTML = '';

    const recent = searchHistory.slice(0, 5);
    if (recent.length === 0) {
        list.style.display = 'none';
        if (empty) empty.style.display = 'block';
        return;
    }

    list.style.display = 'flex';
    if (empty) empty.style.display = 'none';

    recent.forEach(h => {
        const item = document.createElement('div');
        item.className = 'dash-activity-item';
        item.onclick = () => viewHistoryItem(h.skill);
        item.innerHTML = `
            <div>
                <div class="dash-activity-skill">${escapeHtml(h.skill)}</div>
                <div class="dash-activity-meta">${escapeHtml(h.companies || '—')}</div>
            </div>
            <div class="dash-activity-time">${formatRelativeTime(h.timeVal)}</div>
        `;
        list.appendChild(item);
    });
}

// ── SEARCH & TABLE LOGIC (Live ADK Backend) ──────────────────────────
// Empty string = use relative URLs → works on localhost AND ngrok
const ADK_BASE_URL = '';
const ADK_APP_NAME = 'my_agent';
const ADK_USER_ID = 'user';

let currentSearchSkill = null;
let mySkills = JSON.parse(localStorage.getItem('mySkillsList')) || [
    { id: 1, skill: 'Big O Notation', companies: 'Google, Amazon' },
    { id: 2, skill: 'SQL', companies: 'Stripe, Airbnb' },
    { id: 3, skill: 'Python', companies: 'Spotify, Instagram' }
];

async function createSession() {
    const res = await fetch(`${ADK_BASE_URL}/apps/${ADK_APP_NAME}/users/${ADK_USER_ID}/sessions`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({})
    });
    if (!res.ok) throw new Error('Failed to create session (is adk web running?)');
    const data = await res.json();
    return data.id;
}

async function askAgent(sessionId, message) {
    return new Promise((resolve, reject) => {
        let fullText = '';
        fetch(`${ADK_BASE_URL}/run_sse`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                app_name: ADK_APP_NAME,
                user_id: ADK_USER_ID,
                session_id: sessionId,
                new_message: { role: 'user', parts: [{ text: message }] },
                streaming: false
            })
        }).then(res => {
            if (!res.ok) { reject(new Error('Backend returned ' + res.status)); return; }
            const reader = res.body.getReader();
            const decoder = new TextDecoder();
            let buffer = '';
            function read() {
                reader.read().then(({ done, value }) => {
                    if (done) { resolve(fullText.trim()); return; }
                    buffer += decoder.decode(value, { stream: true });
                    const lines = buffer.split('\n');
                    buffer = lines.pop();
                    for (const line of lines) {
                        if (!line.startsWith('data:')) continue;
                        const jsonStr = line.slice(5).trim();
                        if (!jsonStr) continue;
                        try {
                            const event = JSON.parse(jsonStr);
                            fullText = mergeAgentStreamText(fullText, event);
                        } catch (_) {}
                    }
                    read();
                }).catch(reject);
            }
            read();
        }).catch(reject);
    });
}

/** ADK sends partial chunks then a final full message — never append the final twice. */
function mergeAgentStreamText(currentText, event) {
    if (!event || event.error) return currentText;

    // Ignore user echoes / tool-only events
    const author = (event.author || '').toLowerCase();
    if (author === 'user') return currentText;

    const parts = event?.content?.parts;
    if (!parts || !parts.length) return currentText;

    const chunk = parts
        .filter(p => p && typeof p.text === 'string' && p.text.length && !p.functionCall && !p.function_call)
        .map(p => p.text)
        .join('');

    if (!chunk) return currentText;

    // Final aggregated event: replace (do not append)
    if (event.partial === false) {
        return chunk;
    }

    // Streaming chunk (partial true or missing): append deltas, or replace if cumulative
    if (!currentText) return chunk;
    if (chunk.startsWith(currentText)) return chunk; // cumulative snapshot
    if (currentText.endsWith(chunk)) return currentText; // duplicate delta
    if (currentText.includes(chunk) && chunk.length > 40) return currentText;
    return currentText + chunk;
}

function extractSection(text, ...labels) {
    if (!text) return null;
    for (const label of labels) {
        // Matches: LABEL:, **LABEL**, ## LABEL, Industry Use, etc.
        const re = new RegExp(
            '(?:^|\\n)\\s*(?:#{1,3}\\s*|\\*{0,2})?' +
            label.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') +
            '\\s*\\*{0,2}\\s*[:\\-–]?\\s*\\n?([\\s\\S]+?)(?=(?:\\n\\s*(?:#{1,3}\\s*|\\*{0,2})?(?:INDUSTRY|TOOLS|JOB|INTERVIEW|PRO TIP|Industry|Tools|Job|Interview|Pro Tip)\\b)|$)',
            'i'
        );
        const m = text.match(re);
        if (m && m[1].trim()) {
            return m[1]
                .trim()
                .replace(/\*+/g, '')
                .replace(/^#+\s*/gm, '')
                .trim();
        }
    }
    return null;
}

function parseSkillSearchResponse(raw) {
    const clean = t => t ? t.replace(/\*+/g, '').replace(/#+/g, '').trim() : '';
    const ind = clean(extractSection(raw,
        'INDUSTRY CONTEXT', 'Industry Context', 'Industry Use', 'INDUSTRY USE', 'Industry'));
    const tools = clean(extractSection(raw,
        'TOOLS TO LEARN', 'Tools to Learn', 'TOOLS', 'Tools'));
    const comp = clean(extractSection(raw,
        'JOB DEMAND', 'Job Demand', 'Companies', 'COMPANIES HIRING', 'Job Market'));
    const q = clean(extractSection(raw,
        'INTERVIEW CHALLENGE', 'Interview Challenge', 'Interview Question', 'INTERVIEW QUESTION'));
    const tip = clean(extractSection(raw,
        'PRO TIP', 'Pro Tip', 'Tip'));

    // Fallback: if nothing parsed, show a short preview of the raw answer
    const preview = (raw || '').replace(/\*+/g, '').trim().slice(0, 280);
    return {
        industry: ind || preview || 'No details returned. Try View full response.',
        tools: tools || (ind ? '—' : preview || '—'),
        companies: comp || (ind ? '—' : 'Open full response for details'),
        question: q || (ind ? '—' : '—'),
        tip: tip || (ind ? 'Keep building projects with this skill.' : 'Open full response if sections look empty.'),
        companiesForTable: comp || 'See full response'
    };
}

let lastRawResponse = '';

function showFullResponse() {
    const modal = document.getElementById('fullResponseModal');
    document.getElementById('fullResponseText').innerText = lastRawResponse || 'No response yet.';
    modal.style.display = 'block';
}

// Close modal when clicking outside the box
document.getElementById('fullResponseModal')?.addEventListener('click', function (e) {
    if (e.target === this) this.style.display = 'none';
});

function fillAndSearch(skill) {
    document.getElementById('skillSearchInput').value = skill;
    performSearch();
}

function buildSkillSearchPrompt(skill) {
    return `SKILL MAPPING REQUEST for: "${skill}"

Reply ONLY in this exact format (short bullets, no intro, no outro):

INDUSTRY CONTEXT:
- 2-3 lines on how this skill is used in industry

TOOLS TO LEARN:
- 3-5 related tools / libraries / frameworks

JOB DEMAND:
- 4-6 real companies that hire for this skill (comma-separated is fine)

INTERVIEW CHALLENGE:
- One practical interview question for this skill

PRO TIP:
- One short actionable tip for a student learning this skill`;
}

async function performSearch() {
    const val = document.getElementById('skillSearchInput').value.trim();
    if (!val) return;

    document.getElementById('searchResultCard').style.display = 'none';
    const spinner = document.getElementById('searchSpinner');
    spinner.style.display = 'block';

    try {
        const sessionId = await createSession();
        const raw = await askAgent(sessionId, buildSkillSearchPrompt(val));
        lastRawResponse = raw;

        spinner.style.display = 'none';

        const parsed = parseSkillSearchResponse(raw);
        currentSearchSkill = { skill: val, companies: parsed.companiesForTable };

        document.getElementById('resTitle').innerText = val;
        document.getElementById('resIndustry').innerText = parsed.industry;
        document.getElementById('resTools').innerText = parsed.tools;
        document.getElementById('resCompanies').innerText = parsed.companies;
        document.getElementById('resQuestion').innerText = parsed.question;
        document.getElementById('resTip').innerText = parsed.tip;
        document.getElementById('searchResultCard').style.display = 'block';

        addToHistory(val, parsed.companiesForTable);

    } catch (err) {
        spinner.style.display = 'none';
        console.error('Agent error:', err);
        currentSearchSkill = { skill: val, companies: 'N/A' };
        document.getElementById('resTitle').innerText = val;
        document.getElementById('resIndustry').innerText = 'Could not reach the agent backend.';
        document.getElementById('resTools').innerText = 'Make sure python main.py is running.';
        document.getElementById('resCompanies').innerText = 'Check that your API key is correct.';
        document.getElementById('resQuestion').innerText = err.message;
        document.getElementById('resTip').innerText = 'Run: python main.py — then search again.';
        document.getElementById('searchResultCard').style.display = 'block';
    }
}


function addCurrentToTable() {
    if (currentSearchSkill) {
        currentSearchSkill.id = Date.now();
        mySkills.push(currentSearchSkill);
        saveAndRenderTable();
        document.getElementById('searchResultCard').style.display = 'none';
        document.getElementById('skillSearchInput').value = '';
        currentSearchSkill = null;
    }
}

function addManualRow() {
    mySkills.push({ id: Date.now(), skill: 'New Skill', companies: 'Add Companies...' });
    saveAndRenderTable();
}

function deleteRow(id, btnElement, fromProfile = false) {
    if (fromProfile) {
        mySkills = mySkills.filter(s => s.id !== id);
        saveAndRenderTable();
        showToast('✅ Skill removed');
        return;
    }
    const tr = btnElement.closest('tr');
    tr.classList.add('fade-out-row');

    setTimeout(() => {
        mySkills = mySkills.filter(s => s.id !== id);
        saveAndRenderTable();
    }, 400);
}

function saveAndRenderTable() {
    localStorage.setItem('mySkillsList', JSON.stringify(mySkills));
    loadTableData();
}

function loadTableData() {
    const tbody = document.getElementById('skillsTableBody');
    const msg = document.getElementById('emptyTableMsg');
    const table = document.getElementById('skillsTable');

    tbody.innerHTML = '';

    if (mySkills.length === 0) {
        table.style.display = 'none';
        msg.style.display = 'block';
    } else {
        table.style.display = 'table';
        msg.style.display = 'none';

        mySkills.forEach((s, index) => {
            const tr = document.createElement('tr');
            tr.innerHTML = `
                        <td data-label="#">${index + 1}</td>
                        <td data-label="Skill" style="font-weight:600; color:var(--emerald);">${escapeHtml(s.skill)}</td>
                        <td data-label="Companies">${escapeHtml(s.companies)}</td>
                        <td data-label="Action"><button class="btn-delete" onclick="deleteRow(${s.id}, this)">Delete</button></td>
                    `;
            tbody.appendChild(tr);
        });
    }
}
// LOCAL STORAGE & INITIALIZATION
let isDarkMode = localStorage.getItem('darkMode') === 'true';
let searchHistory = JSON.parse(localStorage.getItem('searchHistory')) || [];

function getStoredUsers() {
    try {
        return JSON.parse(localStorage.getItem('sbUsers')) || {};
    } catch (_) {
        return {};
    }
}

function saveStoredUsers(users) {
    localStorage.setItem('sbUsers', JSON.stringify(users));
}

function getCurrentUser() {
    try {
        return JSON.parse(localStorage.getItem('sbCurrentUser'));
    } catch (_) {
        return null;
    }
}

function setCurrentUser(user) {
    if (user) localStorage.setItem('sbCurrentUser', JSON.stringify(user));
    else localStorage.removeItem('sbCurrentUser');
}

function formatMemberSince(iso) {
    if (!iso) return '—';
    try {
        return new Date(iso).toLocaleDateString('en-US', { month: 'short', year: 'numeric' });
    } catch (_) {
        return '—';
    }
}

function avatarInitials(name) {
    if (!name) return 'SB';
    const parts = name.trim().split(/\s+/).filter(Boolean);
    if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
    return name.slice(0, 2).toUpperCase();
}

function updateProfileStats() {
    const skillsEl = document.getElementById('profileSkillsCount');
    const searchesEl = document.getElementById('profileSearchesCount');
    if (skillsEl) skillsEl.innerText = mySkills.length;
    if (searchesEl) searchesEl.innerText = searchHistory.length;
}

function applyAuthGate() {
    const user = getCurrentUser();
    const gate = document.getElementById('appAuthGate');
    const shell = document.getElementById('appShell');
    if (!gate || !shell) return;

    if (user) {
        gate.style.display = 'none';
        shell.style.display = 'flex';
        refreshProfileUI();
        refreshDashboardUI();
    } else {
        gate.style.display = 'flex';
        shell.style.display = 'none';
        // New visitors see Create Account; returning users see Sign In
        const hasAnyAccount = Object.keys(getStoredUsers()).length > 0;
        switchAuthTab(hasAnyAccount ? 'login' : 'register');
    }
}

function refreshProfileUI() {
    const user = getCurrentUser();
    if (!user) return;

    const name = user.username || 'User';
    const email = user.email || '';

    const setText = (id, value) => {
        const el = document.getElementById(id);
        if (el) el.innerText = value;
    };
    const setVal = (id, value) => {
        const el = document.getElementById(id);
        if (el) el.value = value;
    };

    setText('profileNameDisplay', name);
    setVal('profileNameInput', name);
    setText('profileEmailDisplay', email);
    setText('profileUsernameReadonly', name);
    setText('profileEmailReadonly', email);
    setText('profileMemberSince', formatMemberSince(user.createdAt));
    setText('profileAvatar', avatarInitials(name));

    updateProfileStats();
    renderProfileSavedSkills();
}

function switchAuthTab(tab) {
    const loginForm = document.getElementById('loginForm');
    const registerForm = document.getElementById('registerForm');
    const loginTab = document.getElementById('loginTabBtn');
    const registerTab = document.getElementById('registerTabBtn');
    const loginErr = document.getElementById('loginError');
    const regErr = document.getElementById('registerError');

    if (loginErr) loginErr.style.display = 'none';
    if (regErr) regErr.style.display = 'none';

    if (tab === 'register') {
        loginForm.style.display = 'none';
        registerForm.style.display = 'flex';
        loginTab.classList.remove('active');
        registerTab.classList.add('active');
    } else {
        loginForm.style.display = 'flex';
        registerForm.style.display = 'none';
        loginTab.classList.add('active');
        registerTab.classList.remove('active');
    }
}

function handleRegister(event) {
    event.preventDefault();
    const err = document.getElementById('registerError');
    const username = document.getElementById('regUsername').value.trim();
    const email = document.getElementById('regEmail').value.trim().toLowerCase();
    const password = document.getElementById('regPassword').value;
    const confirm = document.getElementById('regPasswordConfirm').value;

    err.style.display = 'none';

    if (username.length < 3) {
        err.innerText = 'Username must be at least 3 characters.';
        err.style.display = 'block';
        return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        err.innerText = 'Please enter a valid email address.';
        err.style.display = 'block';
        return;
    }
    if (password.length < 6) {
        err.innerText = 'Password must be at least 6 characters.';
        err.style.display = 'block';
        return;
    }
    if (password !== confirm) {
        err.innerText = 'Passwords do not match.';
        err.style.display = 'block';
        return;
    }

    const users = getStoredUsers();
    const key = username.toLowerCase();
    if (users[key]) {
        err.innerText = 'That username is already taken.';
        err.style.display = 'block';
        return;
    }
    if (Object.values(users).some(u => u.email === email)) {
        err.innerText = 'An account with this email already exists.';
        err.style.display = 'block';
        return;
    }

    const user = {
        username,
        email,
        password,
        createdAt: new Date().toISOString()
    };
    users[key] = user;
    saveStoredUsers(users);
    setCurrentUser({ username, email, createdAt: user.createdAt });

    document.getElementById('registerForm').reset();
    applyAuthGate();
    showSection('home');
    showToast('Account created. Welcome!');
}

function handleLogin(event) {
    event.preventDefault();
    const err = document.getElementById('loginError');
    const username = document.getElementById('loginUsername').value.trim();
    const password = document.getElementById('loginPassword').value;
    err.style.display = 'none';

    const users = getStoredUsers();
    const user = users[username.toLowerCase()];
    if (!user || user.password !== password) {
        err.innerText = 'Invalid username or password.';
        err.style.display = 'block';
        return;
    }

    setCurrentUser({
        username: user.username,
        email: user.email,
        createdAt: user.createdAt
    });
    document.getElementById('loginForm').reset();
    applyAuthGate();
    showSection('home');
    showToast('Signed in successfully');
}

function handleLogout() {
    setCurrentUser(null);
    cancelEditProfile();
    applyAuthGate();
    showToast('Logged out');
}

document.addEventListener('DOMContentLoaded', () => {
    // Setup Theme
    const themeCheckbox = document.getElementById('themeToggle');
    if (isDarkMode) {
        document.body.classList.add('dark-mode');
        if (themeCheckbox) themeCheckbox.checked = true;
    }

    applyAuthGate();
    if (getCurrentUser()) {
        renderHistory('All');
    }
});

// HISTORY LOGIC
function formatRelativeTime(timeVal) {
    const diff = Date.now() - (timeVal || 0);
    const sec = Math.floor(diff / 1000);
    if (sec < 60) return 'Just now';
    const min = Math.floor(sec / 60);
    if (min < 60) return `${min} min ago`;
    const hr = Math.floor(min / 60);
    if (hr < 24) return `${hr}h ago`;
    const day = Math.floor(hr / 24);
    if (day === 1) return 'Yesterday';
    if (day < 7) return `${day}d ago`;
    return new Date(timeVal).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

function escapeHtml(str) {
    return String(str || '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

function updateHistorySummary(filteredCount) {
    const now = Date.now();
    const DAY = 24 * 60 * 60 * 1000;
    const setNum = (id, n) => {
        const el = document.getElementById(id);
        if (el) el.innerText = n;
    };
    setNum('historyTotalCount', searchHistory.length);
    setNum('historyTodayCount', searchHistory.filter(h => now - h.timeVal < DAY).length);
    setNum('historyWeekCount', searchHistory.filter(h => now - h.timeVal < 7 * DAY).length);

    const showing = document.getElementById('historyShowingLabel');
    if (showing) showing.innerText = `Showing ${filteredCount}`;

    const clearBtn = document.getElementById('clearHistoryBtn');
    if (clearBtn) clearBtn.style.visibility = searchHistory.length ? 'visible' : 'hidden';
}

function renderHistory(filterType) {
    const list = document.getElementById('historyList');
    const msg = document.getElementById('emptyHistoryMsg');
    if (!list) return;
    list.innerHTML = '';

    let filtered = searchHistory;
    const now = Date.now();
    const DAY = 24 * 60 * 60 * 1000;

    if (filterType === 'Today') {
        filtered = searchHistory.filter(h => now - h.timeVal < DAY);
    } else if (filterType === 'Week') {
        filtered = searchHistory.filter(h => now - h.timeVal < 7 * DAY);
    } else if (filterType === 'Month') {
        filtered = searchHistory.filter(h => now - h.timeVal < 30 * DAY);
    }

    updateHistorySummary(filtered.length);

    if (filtered.length === 0) {
        list.style.display = 'none';
        if (msg) msg.style.display = 'block';
    } else {
        list.style.display = 'flex';
        if (msg) msg.style.display = 'none';
        filtered.forEach(h => {
            const skillSafe = escapeHtml(h.skill);
            const skillAttr = String(h.skill || '').replace(/\\/g, '\\\\').replace(/'/g, "\\'");
            const companies = escapeHtml(h.companies || 'N/A');
            const timeLabel = formatRelativeTime(h.timeVal);
            const initials = avatarInitials(h.skill);

            const card = document.createElement('div');
            card.className = 'history-card';
            card.innerHTML = `
                <div class="history-card-icon">${initials}</div>
                <div class="history-card-body">
                    <div class="history-skill">${skillSafe}</div>
                    <div class="history-meta">
                        <span class="history-time">${timeLabel}</span>
                        <span class="history-company">${companies}</span>
                    </div>
                </div>
                <div class="history-actions">
                    <button type="button" class="btn btn-primary btn-small" onclick="viewHistoryItem('${skillAttr}')">View</button>
                    <button type="button" class="btn-delete" onclick="deleteHistoryItem(${h.id}, this)">Delete</button>
                </div>
            `;
            list.appendChild(card);
        });
    }
    updateProfileStats();
}

function filterHistory(type, btnElement) {
    const btns = document.querySelectorAll('.history-filters .filter-btn');
    btns.forEach(b => b.classList.remove('active'));
    if (btnElement) btnElement.classList.add('active');
    renderHistory(type);
}

function viewHistoryItem(skill) {
    showSection('search');
    fillAndSearch(skill);
}

function deleteHistoryItem(id, btnElement) {
    const card = btnElement.closest('.history-card');
    if (card) card.classList.add('slide-out');

    setTimeout(() => {
        searchHistory = searchHistory.filter(h => h.id !== id);
        saveHistory();

        const active = document.querySelector('.history-filters .filter-btn.active');
        const filterType = active
            ? (active.textContent.includes('Today') ? 'Today'
                : active.textContent.includes('week') ? 'Week'
                : active.textContent.includes('month') ? 'Month'
                : 'All')
            : 'All';
        renderHistory(filterType);
        showToast('Search removed');
    }, 350);
}

function clearHistory() {
    if (searchHistory.length === 0) return;
    if (confirm('Clear all search history? This cannot be undone.')) {
        searchHistory = [];
        saveHistory();
        const btns = document.querySelectorAll('.history-filters .filter-btn');
        btns.forEach(b => b.classList.remove('active'));
        if (btns[0]) btns[0].classList.add('active');
        renderHistory('All');
        showToast('History cleared');
    }
}

function saveHistory() {
    localStorage.setItem('searchHistory', JSON.stringify(searchHistory));
}

function addToHistory(skill, companies) {
    searchHistory.unshift({
        id: Date.now(),
        skill: skill,
        companies: companies,
        timeStr: 'Just now',
        timeVal: Date.now()
    });
    saveHistory();
    renderHistory('All');
    refreshDashboardUI();
}

// History is now added directly inside performSearch after agent responds

// Hook into saveAndRenderTable to update profile stats
const originalSaveAndRenderTable = saveAndRenderTable;
saveAndRenderTable = function () {
    originalSaveAndRenderTable();
    updateProfileStats();
    renderProfileSavedSkills();
    refreshDashboardUI();
};

// TOAST LOGIC
function showToast(msg = '✅ Deleted successfully') {
    const toast = document.getElementById('toast');
    toast.innerHTML = `<span>${msg}</span><button class="toast-close" onclick="closeToast()">✕</button>`;
    toast.classList.add('show');
    setTimeout(() => closeToast(), 3000);
}
function closeToast() {
    document.getElementById('toast').classList.remove('show');
}

// PROFILE LOGIC — username only editable
function toggleEditProfile() {
    if (!getCurrentUser()) return;
    document.getElementById('profileNameDisplay').style.display = 'none';
    document.getElementById('profileEditBtn').style.display = 'none';
    document.getElementById('profileNameInput').style.display = 'block';
    document.getElementById('profileSaveBtn').style.display = 'inline-flex';
    document.getElementById('profileCancelBtn').style.display = 'inline-flex';
    document.getElementById('profileNameInput').focus();
}

function cancelEditProfile() {
    const user = getCurrentUser();
    const nameInput = document.getElementById('profileNameInput');
    const nameDisplay = document.getElementById('profileNameDisplay');
    if (nameInput && user) nameInput.value = user.username;
    if (nameDisplay) nameDisplay.style.display = 'block';
    const editBtn = document.getElementById('profileEditBtn');
    const saveBtn = document.getElementById('profileSaveBtn');
    const cancelBtn = document.getElementById('profileCancelBtn');
    if (nameInput) nameInput.style.display = 'none';
    if (editBtn) editBtn.style.display = 'inline-flex';
    if (saveBtn) saveBtn.style.display = 'none';
    if (cancelBtn) cancelBtn.style.display = 'none';
}

function saveProfileData() {
    const user = getCurrentUser();
    if (!user) return;

    const newName = document.getElementById('profileNameInput').value.trim();
    if (newName.length < 3) {
        showToast('Username must be at least 3 characters');
        return;
    }

    const users = getStoredUsers();
    const oldKey = user.username.toLowerCase();
    const newKey = newName.toLowerCase();

    if (newKey !== oldKey && users[newKey]) {
        showToast('That username is already taken');
        return;
    }

    const stored = users[oldKey];
    if (!stored) {
        showToast('Account not found. Please sign in again.');
        handleLogout();
        return;
    }

    delete users[oldKey];
    stored.username = newName;
    users[newKey] = stored;
    saveStoredUsers(users);

    setCurrentUser({
        username: newName,
        email: user.email,
        createdAt: user.createdAt
    });

    cancelEditProfile();
    refreshProfileUI();
    showToast('Username updated');
}

function renderProfileSavedSkills() {
    const grid = document.getElementById('profileSavedSkills');
    const msg = document.getElementById('emptySavedSkillsMsg');
    if (!grid) return;
    grid.innerHTML = '';
    if (mySkills.length === 0) {
        if (msg) msg.style.display = 'block';
    } else {
        if (msg) msg.style.display = 'none';
        mySkills.forEach(s => {
            const chip = document.createElement('div');
            chip.className = 'search-chip';
            chip.innerHTML = `${s.skill} <span style="margin-left:5px;cursor:pointer;" onclick="deleteRow(${s.id}, null, true)">✕</span>`;
            grid.appendChild(chip);
        });
    }
    updateProfileStats();
}

// THEME LOGIC
function toggleTheme() {
    const isDark = document.getElementById('themeToggle').checked;
    if (isDark) {
        document.body.classList.add('dark-mode');
    } else {
        document.body.classList.remove('dark-mode');
    }
    localStorage.setItem('darkMode', isDark);
}


// CV / RESUME UPLOAD
async function uploadResume() {
    const fileInput = document.getElementById('resumeUpload');
    const file = fileInput.files[0];
    if (!file) return;

    const formData = new FormData();
    formData.append("file", file);

    const statusEl = document.getElementById('uploadStatus');
    const analyzeBtn = document.getElementById('analyzeResumeBtn');
    const fileCard = document.getElementById('resumeFileCard');
    const dropzone = document.getElementById('resumeDropzone');

    statusEl.style.color = '#0B6E4F';
    statusEl.innerText = "Uploading...";
    if (analyzeBtn) analyzeBtn.style.display = 'none';

    try {
        const res = await fetch("/upload_resume", {
            method: "POST",
            body: formData
        });

        const data = await res.json();

        if (res.ok) {
            statusEl.style.color = '#0B6E4F';
            statusEl.innerText = `Ready · ${data.pages} page(s) extracted`;
            showToast('Resume uploaded successfully');

            if (fileCard) {
                fileCard.style.display = 'flex';
                document.getElementById('resumeFileName').innerText = data.filename || file.name;
                document.getElementById('resumeFileMeta').innerText = `${data.pages} page(s) · PDF`;
            }
            if (dropzone) dropzone.style.display = 'none';
            if (analyzeBtn) analyzeBtn.style.display = 'inline-flex';

    if (data.resume_text) {
                window.cachedResumeText = data.resume_text;
                // New resume → allow fresh context on next coach message
                isFirstMessageInSession = true;
                refreshDashboardUI();
            }
        } else {
            statusEl.style.color = '#DC5B3E';
            statusEl.innerText = data.detail || 'Error uploading file.';
        }
    } catch (err) {
        statusEl.style.color = '#DC5B3E';
        statusEl.innerText = "Upload failed. Make sure the server is running.";
        console.error('Upload error:', err);
    }
}

function clearResumeUpload() {
    const fileInput = document.getElementById('resumeUpload');
    const statusEl = document.getElementById('uploadStatus');
    const analyzeBtn = document.getElementById('analyzeResumeBtn');
    const fileCard = document.getElementById('resumeFileCard');
    const dropzone = document.getElementById('resumeDropzone');

    if (fileInput) fileInput.value = '';
    window.cachedResumeText = '';
    isFirstMessageInSession = true;
    refreshDashboardUI();

    if (fileCard) fileCard.style.display = 'none';
    if (dropzone) dropzone.style.display = 'block';
    if (analyzeBtn) analyzeBtn.style.display = 'none';
    if (statusEl) {
        statusEl.style.color = '#5B6B63';
        statusEl.innerText = '';
    }
    showToast('Resume removed');
}

// ── CAREER COACH CHAT LOGIC ──────────────────────────
let coachSessionId = null;
let isFirstMessageInSession = true;
window.cachedResumeText = window.cachedResumeText || "";

async function getCoachSession() {
    // Always create a fresh session when starting a new chat
    // This prevents ADK "stale session" database errors
    if (!coachSessionId) {
        coachSessionId = await createSession();
        isFirstMessageInSession = true;
    }
    return coachSessionId;
}

function appendChatMessage(sender, text) {
    const container = document.getElementById('chatMessages');
    const msgDiv = document.createElement('div');
    msgDiv.className = `chat-message ${sender}`;
    msgDiv.innerText = text;
    container.appendChild(msgDiv);
    container.scrollTop = container.scrollHeight;
    return msgDiv;
}

function showTypingIndicator() {
    const container = document.getElementById('chatMessages');
    const typingDiv = document.createElement('div');
    typingDiv.className = 'chat-message coach';
    typingDiv.id = 'coachTypingIndicator';
    typingDiv.innerHTML = `
                <div class="typing-dots">
                    <div class="typing-dot"></div>
                    <div class="typing-dot"></div>
                    <div class="typing-dot"></div>
                </div>
            `;
    container.appendChild(typingDiv);
    container.scrollTop = container.scrollHeight;
}

function removeTypingIndicator() {
    const indicator = document.getElementById('coachTypingIndicator');
    if (indicator) {
        indicator.remove();
    }
}

async function sendCoachMessage() {
    const input = document.getElementById('coachChatInput');
    const message = input.value.trim();
    if (!message) return;

    input.value = '';
    hideCoachSuggestions();
    appendChatMessage('user', message);
    showTypingIndicator();

    try {
        const sId = await getCoachSession();

        // If this is the first message and we have a resume, inject it silently
        let finalPrompt = message;

        const toggle = document.getElementById('interviewModeToggle');
        if (toggle && toggle.checked) {
            finalPrompt = "[INTERVIEW MODE ACTIVE] " + finalPrompt;
        }

        if (isFirstMessageInSession && window.cachedResumeText) {
            finalPrompt = `[SYSTEM CONTEXT: The user has uploaded their resume. Here is the text:\n\n${window.cachedResumeText}\n\nUse this context for all your answers.]\n\nUSER MESSAGE:\n${finalPrompt}`;
            isFirstMessageInSession = false;
        }

        const response = await fetch(`${ADK_BASE_URL}/run_sse`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                app_name: ADK_APP_NAME,
                user_id: ADK_USER_ID,
                session_id: sId,
                new_message: { role: 'user', parts: [{ text: finalPrompt }] },
                streaming: true
            })
        });

        removeTypingIndicator();

        if (!response.ok) {
            appendChatMessage('coach', '⚠️ Error: Failed to get response from Coach backend. Make sure python main.py is running.');
            return;
        }

        // Create placeholder for coach response
        const coachBubble = appendChatMessage('coach', '');

        const reader = response.body.getReader();
        const decoder = new TextDecoder();
        let buffer = '';
        let fullText = '';

        while (true) {
            const { done, value } = await reader.read();
            if (done) break;

            buffer += decoder.decode(value, { stream: true });
            const lines = buffer.split('\n');
            buffer = lines.pop();

            for (const line of lines) {
                if (!line.startsWith('data:')) continue;
                const jsonStr = line.slice(5).trim();
                if (!jsonStr) continue;
                try {
                    const event = JSON.parse(jsonStr);
                    const next = mergeAgentStreamText(fullText, event);
                    if (next !== fullText) {
                        fullText = next;
                        coachBubble.innerHTML = marked.parse(fullText);
                        document.getElementById('chatMessages').scrollTop = document.getElementById('chatMessages').scrollHeight;
                    }
                } catch (_) {}
            }
        }

    } catch (err) {
        removeTypingIndicator();
        appendChatMessage('coach', '⚠️ Connection failed. Please check if your server is running.');
        console.error(err);
    }
}

function hideCoachSuggestions() {
    const suggestions = document.getElementById('coachSuggestions');
    if (suggestions) suggestions.style.display = 'none';
}

function sendCoachQuickReply(text) {
    hideCoachSuggestions();
    document.getElementById('coachChatInput').value = text;
    sendCoachMessage();
}
