const logContent = document.getElementById('log-content');
const firewallNode = document.getElementById('firewall-node');
const ruleHttp = document.getElementById('rule-http');
const ruleSmtp = document.getElementById('rule-smtp');
const aiMode = document.getElementById('ai-mode');
const aiStatus = document.getElementById('ai-status');
const incidentList = document.getElementById('incident-list');
const tooltip = document.getElementById('inspection-tooltip');

// Stats Counters
let totalPackets = 0;
let blockedPackets = 0;

function updateStats(blocked = false) {
    totalPackets++;
    if (blocked) blockedPackets++;
    document.getElementById('stat-total').innerText = totalPackets;
    document.getElementById('stat-blocked').innerText = blockedPackets;
    updateGraph();
}

function updateGraph() {
    const graph = document.getElementById('load-graph');
    if (!graph) return;
    const points = graph.getAttribute('points').split(' ');
    const newY = 60 - (Math.random() * 40 + (totalPackets % 20));
    points.shift();
    points.push(`200,${newY}`);
    const newPoints = points.map((p, i) => `${i * 20},${p.split(',')[1]}`);
    graph.setAttribute('points', newPoints.join(' '));
}

function addIncident(type, source) {
    const empty = incidentList.querySelector('.empty-incident');
    if (empty) empty.remove();

    const item = document.createElement('div');
    item.className = 'incident-item';
    const time = new Date().toLocaleTimeString('ar-EG', { hour12: false });

    item.innerHTML = `
        <span class="title">⚠️ حظر تهديد: ${type}</span>
        <span class="meta">المصدر: ${sourceIP} | الوقت: ${time}</span>
    `;

    incidentList.prepend(item);
    if (incidentList.children.length > 5) incidentList.removeChild(incidentList.lastChild);
}

function generateIP() {
    return `192.168.${Math.floor(Math.random() * 255)}.${Math.floor(Math.random() * 255)}`;
}

function addLog(message, type = 'system') {
    const entry = document.createElement('div');
    const time = new Date().toLocaleTimeString('ar-EG', { hour12: false });
    entry.className = `log-entry ${type}`;
    entry.innerHTML = `<span style="opacity: 0.5">[${time}]</span> ${message}`;
    logContent.prepend(entry);
    if (logContent.children.length > 15) logContent.removeChild(logContent.lastChild);
}

function highlightRule(ruleId) {
    document.querySelectorAll('.rule-row').forEach(r => r.classList.remove('active-match'));
    const target = document.getElementById(ruleId);
    if (target) {
        target.classList.add('active-match');
        setTimeout(() => target.classList.remove('active-match'), 2000);
    }
}

// --- NEW: Step-by-Step Explanation Badges ---
function showStepBadge(text, x, y, type = '', duration = 1500) {
    const badge = document.createElement('div');
    badge.className = `step-badge ${type}`;
    badge.innerText = text;
    badge.style.left = `${x}px`;
    badge.style.top = `${y}px`;
    document.querySelector('.simulation-stage').appendChild(badge);

    setTimeout(() => {
        badge.classList.add('badge-fade-out');
        setTimeout(() => badge.remove(), 500);
    }, duration);
}

// AI Mode Listener
aiMode.addEventListener('change', () => {
    if (aiMode.checked) {
        aiStatus.innerText = "فعال";
        aiStatus.style.color = "var(--accent-blue)";
        addLog("تم تفعيل محرك الذكاء الاصطناعي الخاص بالدفاع السلوكي.", "system");
        showStepBadge("تفعيل محرك الذكاء الاصطناعي", 400, 50);
    } else {
        aiStatus.innerText = "خامل";
        aiStatus.style.color = "var(--text-secondary)";
        addLog("تم إيقاف محرك الذكاء الاصطناعي.", "system");
    }
});

async function sendPacket(type) {
    const sourceIP = generateIP();
    let packetColor, protocol, port, isAllowed, dataInfo, ruleRow;

    switch (type) {
        case 'web':
            packetColor = '#00f2ff'; protocol = 'TCP/HTTPS'; port = '443';
            isAllowed = ruleHttp.checked; dataInfo = "GET /index.html";
            ruleRow = isAllowed ? 'rule-row-http' : 'rule-row-default';
            break;
        case 'mail':
            packetColor = '#7000ff'; protocol = 'TCP/SMTP'; port = '25';
            isAllowed = ruleSmtp.checked; dataInfo = "SEND_MAIL_CMD";
            ruleRow = isAllowed ? 'rule-row-smtp' : 'rule-row-default';
            break;
        case 'malware':
            packetColor = '#ff0055'; protocol = 'UDP/EXPLOIT'; port = '666';
            isAllowed = false; dataInfo = "CVE-2024-SHELL";
            ruleRow = 'rule-row-malware';
            break;
    }

    addLog(`<b>[إرسال]</b> مصدر: ${sourceIP} | بروتوكول: ${protocol}`, 'system');

    // Step 1: Request Origin
    showStepBadge(`تحميل بيانات من المصدر: ${sourceIP}`, 100, 100);

    for (let i = 0; i < 3; i++) {
        createRealisticPacket(type, packetColor, isAllowed, dataInfo, i * 200, ruleRow, sourceIP, port);
    }
}

function createRealisticPacket(type, color, isAllowed, dataInfo, delay, ruleRow, sourceIP, port) {
    setTimeout(() => {
        const stage = document.querySelector('.simulation-stage');
        const internetNode = document.getElementById('internet-node');
        const localNode = document.getElementById('local-node');
        const stageRect = stage.getBoundingClientRect();
        const internetRect = internetNode.getBoundingClientRect();
        const firewallRect = firewallNode.getBoundingClientRect();

        const packet = document.createElement('div');
        packet.className = 'packet';
        packet.style.color = color;
        packet.style.backgroundColor = color;
        packet.style.left = `${internetRect.right - stageRect.left - 20}px`;
        packet.style.top = `${internetRect.top - stageRect.top + (internetRect.height / 2) + (Math.random() * 20 - 10)}px`;
        stage.appendChild(packet);

        const firewallX = firewallRect.left - stageRect.left + 20;
        const move1 = packet.animate([
            { left: packet.style.left, opacity: 0 },
            { left: `${firewallX}px`, opacity: 1 }
        ], { duration: 800, easing: 'cubic-bezier(0.4, 0, 0.2, 1)' });

        move1.onfinish = async () => {
            if (delay === 0) {
                // Step 2: Reaching Firewall
                showStepBadge("الحزمة وصلت لجدار الحماية - بدء الفحص", firewallX - 50, firewallRect.top - stageRect.top - 40);

                document.getElementById('inspect-src').innerText = sourceIP;
                document.getElementById('inspect-status').innerText = "ANALYZING...";

                const aiDiv = document.getElementById('ai-confidence-container');
                if (aiMode.checked) {
                    aiDiv.style.display = 'block';
                    document.getElementById('inspect-ai').innerText = (Math.random() * 5 + 94).toFixed(1) + "%";
                } else {
                    aiDiv.style.display = 'none';
                }

                tooltip.style.left = `${firewallRect.left}px`;
                tooltip.style.top = `${firewallRect.top - 100}px`;
                tooltip.classList.add('active');
            }

            firewallNode.classList.add('scanning');
            await new Promise(r => setTimeout(r, 800));
            firewallNode.classList.remove('scanning');
            if (delay === 0) tooltip.classList.remove('active');

            if (isAllowed) {
                firewallNode.style.borderColor = '#39ff14';
                if (delay === 0) {
                    showStepBadge("تمت المطابقة مع قواعد السماح ✅", firewallX + 100, firewallRect.top - stageRect.top - 40, 'allowed');
                    addLog(`✅ الحالة: مسموح.`, 'allow');
                    updateStats(false);
                    highlightRule(ruleRow);
                }
                const localX = localNode.getBoundingClientRect().left - stageRect.left + 50;
                packet.animate([{ left: `${firewallX}px` }, { left: `${localX}px`, opacity: 0 }], { duration: 800 })
                    .onfinish = () => { packet.remove(); firewallNode.style.borderColor = ''; };
            } else {
                firewallNode.classList.add('blocking');
                if (delay === 0) {
                    showStepBadge("تنبيه: تهديد أمني! جاري الحجب ❌", firewallX - 50, firewallRect.top - stageRect.top - 80, 'blocked');
                    addLog(`❌ الحالة: تم الحجب.`, 'block');
                    addIncident(type === 'malware' ? 'Malware Detected' : 'Unauthorized Access', sourceIP);
                    stage.classList.add('shake');
                    firewallNode.classList.add('glitch-active');
                    updateStats(true);
                    highlightRule(ruleRow);
                }
                packet.animate([{ transform: 'scale(1)' }, { transform: 'scale(3) rotate(20deg)', opacity: 0 }], { duration: 300 })
                    .onfinish = () => {
                        packet.remove();
                        setTimeout(() => {
                            firewallNode.classList.remove('blocking');
                            firewallNode.classList.remove('glitch-active');
                            stage.classList.remove('shake');
                        }, 500);
                    };
            }
        };
    }, delay);
}

function showReport() {
    document.getElementById('report-total').innerText = totalPackets;
    document.getElementById('report-blocked').innerText = blockedPackets;
    document.getElementById('report-modal').style.display = 'flex';
}

function hideReport() {
    document.getElementById('report-modal').style.display = 'none';
}

setInterval(updateGraph, 5000);
