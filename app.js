const state = { map: null, markers: {}, currentFilter: 'all', currentSearch: '', selectedId: null, markersGroup: null };

const dom = {
    loading: document.getElementById('loading-screen'), map: document.getElementById('map'),
    detailPanel: document.getElementById('detail-panel'), dpCategory: document.getElementById('dp-category'),
    dpName: document.getElementById('dp-name'), dpAddress: document.getElementById('dp-address'),
    dpHours: document.getElementById('dp-hours'), dpFee: document.getElementById('dp-fee'),
    dpPhone: document.getElementById('dp-phone'), dpDescription: document.getElementById('dp-description'),
    dpHorseTotal: document.getElementById('dp-horse-total'), dpInstructorCount: document.getElementById('dp-instructor-count'),
    dpBreeds: document.getElementById('dp-breeds'), dpPrograms: document.getElementById('dp-programs'),
    dpFacilities: document.getElementById('dp-facilities'), dpParking: document.getElementById('dp-parking'),
    dpWebsite: document.getElementById('dp-website'), dpDirection: document.getElementById('dp-direction'),
    dpClose: document.getElementById('dp-close'),
    sidebar: document.getElementById('sidebar'), sidebarClose: document.getElementById('sidebar-close'),
    menuToggle: document.getElementById('menu-toggle'), listContainer: document.getElementById('list-container'),
    searchInput: document.getElementById('search-input'), searchClear: document.getElementById('search-clear'),
    resultCount: document.getElementById('result-count'), filterBtns: document.querySelectorAll('.filter-btn'),
    myLocationBtn: document.getElementById('my-location-btn'),
    toast: document.getElementById('toast'), toastMessage: document.getElementById('toast-message')
};

function init() {
    initMap(); initMarkers(); initEventListeners(); initSidebar();
    setTimeout(() => dom.loading.classList.add('hidden'), 800);
    updateResultCount();
}

function initMap() {
    state.map = L.map('map', { center: [36.5, 127.8], zoom: 7.5, zoomControl: false, attributionControl: false });
    L.control.zoom({ position: 'bottomright' }).addTo(state.map);
    L.control.attribution({ position: 'bottomleft', prefix: false }).addTo(state.map);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { attribution: '&copy; OpenStreetMap', maxZoom: 19, minZoom: 6 }).addTo(state.map);
    state.markersGroup = L.layerGroup().addTo(state.map);
}

function getType(center) {
    const name = center.name;
    const keywords = ['시민', '시립', '공공', '시', '도립', '군'];
    const publicCenters = [1,2,4,5,6,7,8,9,11,12,13,14,15,16,17,18,19,20,21,22];
    return publicCenters.includes(center.id) ? '공공' : '민간';
}

function createMarkerIcon(center) {
    const type = getType(center);
    const cls = type === '공공' ? 'marker-public' : 'marker-private';
    return L.divIcon({
        className: `custom-marker ${cls}`,
        html: '<i class="fas fa-horse-head"></i>',
        iconSize: [36, 36], iconAnchor: [18, 36], popupAnchor: [0, -40]
    });
}

function escapeHtml(text) {
    if (!text) return '';
    const d = document.createElement('div');
    d.textContent = text;
    return d.innerHTML;
}

function createPopupContent(center) {
    const h = center.horses;
    return `
        <div class="popup-content">
            <h3>${escapeHtml(center.name)}</h3>
            <div class="popup-address"><i class="fas fa-map-pin" style="font-size:.75rem;color:var(--text-light)"></i> ${escapeHtml(center.address)}</div>
            <div class="popup-horses"><i class="fas fa-horse"></i> 말 ${h.total}마리 | <i class="fas fa-chalkboard-user"></i> 강사 ${center.instructors}명</div>
            <div class="popup-hours"><i class="far fa-clock"></i> ${center.hours.weekday}</div>
            <button class="popup-btn" onclick="showDetailPanel(${center.id})"><i class="fas fa-info-circle"></i> 상세정보</button>
        </div>`;
}

function initMarkers() {
    equestrianCenters.forEach(center => {
        const marker = L.marker([center.lat, center.lng], { icon: createMarkerIcon(center) });
        marker.bindPopup(createPopupContent(center), { className: 'custom-popup', closeButton: true, maxWidth: 300, minWidth: 260 });
        marker.on('click', function() { showDetailPanel(center.id); highlightSidebarItem(center.id); state.selectedId = center.id; });
        center._marker = marker;
        state.markers[center.id] = marker;
        state.markersGroup.addLayer(marker);
    });
}

function showDetailPanel(id) {
    const c = equestrianCenters.find(m => m.id === id);
    if (!c) return;
    const type = getType(c);
    dom.dpCategory.textContent = type; dom.dpCategory.className = `category-badge ${type}`;
    dom.dpName.textContent = c.name;
    dom.dpAddress.querySelector('span').textContent = c.address;
    dom.dpHorseTotal.textContent = c.horses.total.toLocaleString();
    dom.dpInstructorCount.textContent = c.instructors;
    dom.dpBreeds.innerHTML = c.horses.breeds.map(b => `<span class="breed-tag">${b}</span>`).join('');
    dom.dpHours.innerHTML = `
        <div class="hours-item"><span class="hours-label">평일</span><span>${c.hours.weekday}</span></div>
        <div class="hours-item"><span class="hours-label">주말</span><span>${c.hours.weekend}</span></div>
        <div class="hours-item"><span class="hours-label">휴장일</span><span style="color:var(--accent)">${c.hours.holiday}</span></div>
        ${c.hours.note ? `<div class="hours-item"><span class="hours-label">비고</span><span>${c.hours.note}</span></div>` : ''}`;
    dom.dpFee.textContent = c.fee;
    dom.dpPhone.textContent = c.phone;
    dom.dpDescription.textContent = c.description;
    dom.dpPrograms.innerHTML = c.horses.programs.map(p => `<div class="prog-item"><i class="fas fa-check-circle" style="color:var(--primary);font-size:.7rem;margin-right:4px"></i>${p}</div>`).join('');
    dom.dpFacilities.innerHTML = c.facilities.map(f => `<div class="fac-item"><i class="fas fa-check" style="color:var(--primary);font-size:.65rem;margin-right:4px"></i>${f}</div>`).join('');
    dom.dpParking.textContent = c.parking;
    dom.dpWebsite.href = c.website;
    dom.dpDirection.onclick = () => showDirection(c.id);
    dom.detailPanel.classList.remove('hidden');
}

function hideDetailPanel() { dom.detailPanel.classList.add('hidden'); }

function getFiltered() {
    let r = [...equestrianCenters];
    if (state.currentFilter !== 'all') r = r.filter(c => getType(c) === state.currentFilter);
    if (state.currentSearch.trim()) {
        const q = state.currentSearch.trim().toLowerCase();
        r = r.filter(c => c.name.toLowerCase().includes(q) || c.address.toLowerCase().includes(q) || (c.region && c.region.toLowerCase().includes(q)));
    }
    return r;
}

function highlightText(text, query) {
    if (!query.trim()) return escapeHtml(text);
    const q = query.trim().toLowerCase();
    const idx = text.toLowerCase().indexOf(q);
    if (idx === -1) return escapeHtml(text);
    return `${escapeHtml(text.substring(0, idx))}<span class="matched">${escapeHtml(text.substring(idx, idx + q.length))}</span>${escapeHtml(text.substring(idx + q.length))}`;
}

function initSidebar() { renderSidebarList(getFiltered()); }

function renderSidebarList(items) {
    if (items.length === 0) {
        dom.listContainer.innerHTML = '<div class="empty-state" style="padding:40px 20px;text-align:center"><i class="fas fa-search" style="font-size:2rem;color:var(--text-light);margin-bottom:12px;display:block"></i><p style="color:var(--text-secondary);font-size:.9rem">검색 결과가 없습니다.</p></div>';
        return;
    }
    let html = '';
    items.forEach(c => {
        const type = getType(c);
        const cls = type === '공공' ? 'public' : 'private';
        const active = state.selectedId === c.id ? 'active' : '';
        const nameD = state.currentSearch ? highlightText(c.name, state.currentSearch) : escapeHtml(c.name);
        html += `<div class="list-item ${active}" data-id="${c.id}" onclick="onListItemClick(${c.id})">
            <div class="list-item-icon ${cls}"><i class="fas fa-horse-head"></i></div>
            <div class="list-item-info"><div class="list-item-name">${nameD}</div><div class="list-item-address">${escapeHtml(c.address)}</div></div>
            <span class="list-item-category ${cls}">${type}</span></div>`;
    });
    dom.listContainer.innerHTML = html;
    updateResultCount();
}

function onListItemClick(id) {
    const c = equestrianCenters.find(m => m.id === id);
    if (!c) return;
    state.map.setView([c.lat, c.lng], 12, { animate: true });
    c._marker.openPopup();
    showDetailPanel(id);
    state.selectedId = id;
    highlightSidebarItem(id);
    if (window.innerWidth <= 768) dom.sidebar.classList.add('collapsed');
}

function highlightSidebarItem(id) {
    document.querySelectorAll('.list-item').forEach(el => el.classList.toggle('active', parseInt(el.dataset.id) === id));
}

function updateResultCount() { dom.resultCount.textContent = `총 ${getFiltered().length}곳`; }

function showDirection(id) {
    const c = equestrianCenters.find(m => m.id === id);
    if (!c) return;
    window.open(`https://www.google.com/maps/dir/?api=1&destination=${c.lat},${c.lng}`, '_blank');
    showToast('Google Maps에서 길찾기를 시작합니다.');
}

function applyFilter(category) {
    state.currentFilter = category; state.selectedId = null; hideDetailPanel();
    dom.filterBtns.forEach(b => b.classList.toggle('active', b.dataset.filter === category));
    state.markersGroup.clearLayers();
    getFiltered().forEach(c => state.markersGroup.addLayer(state.markers[c.id]));
    renderSidebarList(getFiltered());
    showToast(`총 ${getFiltered().length}곳을 찾았습니다.`);
}

function handleSearch() {
    state.currentSearch = dom.searchInput.value; state.selectedId = null; hideDetailPanel();
    dom.searchClear.classList.toggle('hidden', !state.currentSearch.trim());
    state.markersGroup.clearLayers();
    getFiltered().forEach(c => state.markersGroup.addLayer(state.markers[c.id]));
    renderSidebarList(getFiltered());
}

function clearSearch() { dom.searchInput.value = ''; dom.searchClear.classList.add('hidden'); handleSearch(); }

function goToMyLocation() {
    if (!navigator.geolocation) { showToast('위치 정보를 지원하지 않습니다.'); return; }
    showToast('위치를 확인하는 중...');
    navigator.geolocation.getCurrentPosition(
        p => {
            const { latitude, longitude } = p.coords;
            state.map.setView([latitude, longitude], 13, { animate: true });
            state.map.eachLayer(layer => { if (layer._isMyLocation) state.map.removeLayer(layer); });
            L.marker([latitude, longitude], {
                icon: L.divIcon({ className: 'my-location-marker', html: '<div style="width:16px;height:16px;background:#4285f4;border:3px solid white;border-radius:50%;box-shadow:0 2px 6px rgba(0,0,0,.3)"></div>', iconSize: [16, 16], iconAnchor: [8, 8] })
            }).addTo(state.map)._isMyLocation = true;
            showToast('현재 위치를 찾았습니다.');
        },
        e => {
            const msgs = { 1: '위치 권한이 거부되었습니다.', 2: '위치를 사용할 수 없습니다.', 3: '시간이 초과되었습니다.' };
            showToast(msgs[e.code] || '위치를 찾을 수 없습니다.');
        },
        { enableHighAccuracy: true, timeout: 10000 }
    );
}

let toastTimer = null;
function showToast(msg) {
    dom.toastMessage.textContent = msg; dom.toast.classList.remove('hidden');
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(() => dom.toast.classList.add('hidden'), 3000);
}

function initEventListeners() {
    dom.menuToggle.addEventListener('click', () => dom.sidebar.classList.toggle('collapsed'));
    dom.sidebarClose.addEventListener('click', () => dom.sidebar.classList.add('collapsed'));
    dom.filterBtns.forEach(b => b.addEventListener('click', () => applyFilter(b.dataset.filter)));
    dom.searchInput.addEventListener('input', handleSearch);
    dom.searchClear.addEventListener('click', clearSearch);
    dom.myLocationBtn.addEventListener('click', goToMyLocation);
    dom.dpClose.addEventListener('click', () => { hideDetailPanel(); state.selectedId = null; highlightSidebarItem(-1); });
    state.map.on('click', () => { hideDetailPanel(); state.selectedId = null; highlightSidebarItem(-1); });
    if (window.innerWidth <= 768) dom.sidebar.classList.add('collapsed');
    window.addEventListener('resize', () => { if (window.innerWidth <= 768) dom.sidebar.classList.add('collapsed'); });
}

window.showDetailPanel = showDetailPanel;
window.onListItemClick = onListItemClick;
window.showDirection = showDirection;

document.addEventListener('DOMContentLoaded', init);