// Global Variables
let processCount = 3;
let performanceChartInstance = null;
let processColors = {};

// Color palette for processes
const colorPalette = [
    'process-color-1', 'process-color-2', 'process-color-3', 'process-color-4',
    'process-color-5', 'process-color-6', 'process-color-7', 'process-color-8',
    'process-color-9', 'process-color-10'
];

// Initialize
document.addEventListener('DOMContentLoaded', function() {
    loadTheme();
    initSplashScreen();
    document.getElementById('darkModeToggle').addEventListener('click', toggleDarkMode);
    document.getElementById('homeBtn').addEventListener('click', resetDashboard);
});

// Splash Screen Management
function initSplashScreen() {
    setTimeout(() => {
        const splash = document.getElementById('splashScreen');
        if (splash) {
            splash.style.opacity = '0';
            splash.style.visibility = 'hidden';
            splash.style.transition = 'opacity 0.5s ease, visibility 0.5s ease';
        }
    }, 7000);
}

// Theme Management
function loadTheme() {
    const theme = localStorage.getItem('theme') || 'light';
    document.documentElement.setAttribute('data-theme', theme);
    updateThemeIcon(theme);
}

function toggleDarkMode() {
    const currentTheme = document.documentElement.getAttribute('data-theme');
    const newTheme = currentTheme === 'dark' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', newTheme);
    localStorage.setItem('theme', newTheme);
    updateThemeIcon(newTheme);
    updateChartsTheme();
}

function updateThemeIcon(theme) {
    const icon = document.querySelector('#darkModeToggle i');
    icon.className = theme === 'dark' ? 'bi bi-sun-fill fs-5' : 'bi bi-moon-fill fs-5';
}

function updateChartsTheme() {
    if (performanceChartInstance) {
        performanceChartInstance.destroy();
    }
}

// Process Management
function addProcess() {
    processCount++;
    const tbody = document.getElementById('processTableBody');
    const tr = document.createElement('tr');
    tr.setAttribute('data-process', `P${processCount}`);
    tr.innerHTML = `
        <td><input type="text" class="form-control form-control-sm process-id" value="P${processCount}" readonly></td>
        <td><input type="number" class="form-control form-control-sm arrival-time" value="0" min="0"></td>
        <td><input type="number" class="form-control form-control-sm burst-time" value="4" min="1"></td>
        <td><input type="number" class="form-control form-control-sm priority" value="${processCount}" min="1"></td>
        <td><button class="btn btn-danger btn-sm" onclick="deleteProcess(this)"><i class="bi bi-trash"></i></button></td>
    `;
    tbody.appendChild(tr);
    
    // Animate new row
    tr.style.animation = 'fadeIn 0.3s ease-out';
}

function deleteProcess(btn) {
    const tbody = document.getElementById('processTableBody');
    if (tbody.children.length > 1) {
        btn.closest('tr').remove();
    } else {
        alert('At least one process is required!');
    }
}

function clearAll() {
    const tbody = document.getElementById('processTableBody');
    tbody.innerHTML = '';
    processCount = 0;
    addDefaultProcesses();
}

function addDefaultProcesses() {
    for (let i = 1; i <= 3; i++) {
        addProcess();
        const rows = document.getElementById('processTableBody').children;
        const lastRow = rows[rows.length - 1];
        lastRow.querySelector('.process-id').value = `P${i}`;
        lastRow.querySelector('.arrival-time').value = i - 1;
        lastRow.querySelector('.burst-time').value = i === 1 ? 5 : (i === 2 ? 3 : 8);
        lastRow.querySelector('.priority').value = i;
    }
}

// Get Processes Data
function getProcesses() {
    const processes = [];
    const rows = document.getElementById('processTableBody').querySelectorAll('tr');
    rows.forEach((row, index) => {
        const pid = row.querySelector('.process-id').value;
        const arrivalTime = parseInt(row.querySelector('.arrival-time').value) || 0;
        const burstTime = parseInt(row.querySelector('.burst-time').value) || 1;
        const priority = parseInt(row.querySelector('.priority').value) || 1;
        processes.push({
            pid,
            arrivalTime,
            burstTime,
            priority,
            remainingTime: burstTime,
            completionTime: 0,
            turnaroundTime: 0,
            waitingTime: 0,
            responseTime: -1,
            index: index
        });
        processColors[pid] = colorPalette[index % colorPalette.length];
    });
    return processes;
}

// Algorithm Selection Handler
function onAlgorithmChange() {
    const algorithm = document.getElementById('algorithmSelect').value;
    const timeQuantumContainer = document.getElementById('timeQuantumContainer');
    if (algorithm === 'rr' || algorithm === 'priority_rr') {
        timeQuantumContainer.style.display = 'block';
    } else {
        timeQuantumContainer.style.display = 'none';
    }
}

// ==================== SCHEDULING ALGORITHMS ====================

// 1. First Come First Serve (FCFS)
function fcfs(processes) {
    processes.sort((a, b) => a.arrivalTime - b.arrivalTime);
    let currentTime = 0;
    const timeline = [];
    let contextSwitches = 0;
    
    processes.forEach((p, idx) => {
        if (currentTime < p.arrivalTime) {
            timeline.push({ pid: 'Idle', start: currentTime, end: p.arrivalTime });
            currentTime = p.arrivalTime;
        } else if (idx > 0) {
            contextSwitches++;
        }
        
        p.responseTime = currentTime - p.arrivalTime;
        p.completionTime = currentTime + p.burstTime;
        p.turnaroundTime = p.completionTime - p.arrivalTime;
        p.waitingTime = p.turnaroundTime - p.burstTime;
        
        timeline.push({ pid: p.pid, start: currentTime, end: p.completionTime });
        currentTime = p.completionTime;
    });
    
    return { processes, timeline, contextSwitches };
}

// 2. Shortest Job First (Non-Preemptive)
function sjf(processes) {
    let currentTime = 0;
    const completed = [];
    const timeline = [];
    let contextSwitches = 0;
    let prevPid = null;
    
    const remaining = [...processes];
    
    while (remaining.length > 0) {
        const available = remaining.filter(p => p.arrivalTime <= currentTime);
        
        if (available.length === 0) {
            const nextArrival = Math.min(...remaining.map(p => p.arrivalTime));
            timeline.push({ pid: 'Idle', start: currentTime, end: nextArrival });
            currentTime = nextArrival;
            continue;
        }
        
        available.sort((a, b) => a.burstTime - b.burstTime);
        const p = available[0];
        
        if (prevPid && prevPid !== p.pid) contextSwitches++;
        prevPid = p.pid;
        
        if (p.responseTime === -1) p.responseTime = currentTime - p.arrivalTime;
        
        p.completionTime = currentTime + p.burstTime;
        p.turnaroundTime = p.completionTime - p.arrivalTime;
        p.waitingTime = p.turnaroundTime - p.burstTime;
        
        timeline.push({ pid: p.pid, start: currentTime, end: p.completionTime });
        currentTime = p.completionTime;
        
        completed.push(p);
        remaining.splice(remaining.indexOf(p), 1);
    }
    
    return { processes: completed, timeline, contextSwitches };
}

// 3. Shortest Remaining Time First (Preemptive)
function srtf(processes) {
    let currentTime = 0;
    const completed = [];
    const timeline = [];
    let contextSwitches = 0;
    let prevPid = null;
    
    const remaining = processes.map(p => ({ ...p }));
    let currentProcess = null;
    let segmentStart = 0;
    
    while (remaining.some(p => p.remainingTime > 0)) {
        const available = remaining.filter(p => p.arrivalTime <= currentTime && p.remainingTime > 0);
        
        if (available.length === 0) {
            if (currentProcess) {
                timeline.push({ pid: currentProcess.pid, start: segmentStart, end: currentTime });
                currentProcess = null;
            }
            const nextArrival = Math.min(...remaining.filter(p => p.remainingTime > 0).map(p => p.arrivalTime));
            timeline.push({ pid: 'Idle', start: currentTime, end: nextArrival });
            currentTime = nextArrival;
            segmentStart = currentTime;
            continue;
        }
        
        available.sort((a, b) => a.remainingTime - b.remainingTime);
        const shortest = available[0];
        
        if (currentProcess?.pid !== shortest.pid) {
            if (currentProcess) {
                timeline.push({ pid: currentProcess.pid, start: segmentStart, end: currentTime });
            }
            if (prevPid && prevPid !== shortest.pid) contextSwitches++;
            prevPid = shortest.pid;
            currentProcess = shortest;
            segmentStart = currentTime;
            
            if (shortest.responseTime === -1) shortest.responseTime = currentTime - shortest.arrivalTime;
        }
        
        shortest.remainingTime--;
        currentTime++;
        
        if (shortest.remainingTime === 0) {
            timeline.push({ pid: shortest.pid, start: segmentStart, end: currentTime });
            shortest.completionTime = currentTime;
            shortest.turnaroundTime = shortest.completionTime - shortest.arrivalTime;
            shortest.waitingTime = shortest.turnaroundTime - shortest.burstTime;
            completed.push(shortest);
            currentProcess = null;
            segmentStart = currentTime;
        }
    }
    
    return { processes: completed, timeline, contextSwitches };
}

// 4. Round Robin
function roundRobin(processes, timeQuantum) {
    let currentTime = 0;
    const completed = [];
    const timeline = [];
    let contextSwitches = 0;
    
    const queue = [];
    const remaining = processes.map(p => ({ ...p }));
    let lastExecuted = null;
    
    while (completed.length < processes.length) {
        // Add newly arrived processes
        remaining.filter(p => p.arrivalTime <= currentTime && p.remainingTime > 0 && !queue.includes(p) && !completed.includes(p))
            .forEach(p => queue.push(p));
        
        if (queue.length === 0) {
            const nextArrival = Math.min(...remaining.filter(p => p.remainingTime > 0 && !completed.includes(p)).map(p => p.arrivalTime));
            timeline.push({ pid: 'Idle', start: currentTime, end: nextArrival });
            currentTime = nextArrival;
            continue;
        }
        
        const p = queue.shift();
        
        if (lastExecuted && lastExecuted !== p.pid) contextSwitches++;
        lastExecuted = p.pid;
        
        if (p.responseTime === -1) p.responseTime = currentTime - p.arrivalTime;
        
        const executeTime = Math.min(timeQuantum, p.remainingTime);
        const startTime = currentTime;
        currentTime += executeTime;
        p.remainingTime -= executeTime;
        
        timeline.push({ pid: p.pid, start: startTime, end: currentTime });
        
        // Add newly arrived during execution
        remaining.filter(proc => proc.arrivalTime > startTime && proc.arrivalTime <= currentTime && proc.remainingTime > 0 && !queue.includes(proc) && !completed.includes(proc))
            .forEach(proc => queue.push(proc));
        
        if (p.remainingTime > 0) {
            queue.push(p);
        } else {
            p.completionTime = currentTime;
            p.turnaroundTime = p.completionTime - p.arrivalTime;
            p.waitingTime = p.turnaroundTime - p.burstTime;
            completed.push(p);
        }
    }
    
    return { processes: completed, timeline, contextSwitches };
}

// 5. Non-Preemptive Priority
function priorityNonPreemptive(processes) {
    let currentTime = 0;
    const completed = [];
    const timeline = [];
    let contextSwitches = 0;
    let prevPid = null;
    
    const remaining = [...processes];
    
    while (remaining.length > 0) {
        const available = remaining.filter(p => p.arrivalTime <= currentTime);
        
        if (available.length === 0) {
            const nextArrival = Math.min(...remaining.map(p => p.arrivalTime));
            timeline.push({ pid: 'Idle', start: currentTime, end: nextArrival });
            currentTime = nextArrival;
            continue;
        }
        
        available.sort((a, b) => a.priority - b.priority);
        const p = available[0];
        
        if (prevPid && prevPid !== p.pid) contextSwitches++;
        prevPid = p.pid;
        
        if (p.responseTime === -1) p.responseTime = currentTime - p.arrivalTime;
        
        p.completionTime = currentTime + p.burstTime;
        p.turnaroundTime = p.completionTime - p.arrivalTime;
        p.waitingTime = p.turnaroundTime - p.burstTime;
        
        timeline.push({ pid: p.pid, start: currentTime, end: p.completionTime });
        currentTime = p.completionTime;
        
        completed.push(p);
        remaining.splice(remaining.indexOf(p), 1);
    }
    
    return { processes: completed, timeline, contextSwitches };
}


function priorityPreemptive(processes) {
    let currentTime = 0;
    const completed = [];
    const timeline = [];
    let contextSwitches = 0;
    let prevPid = null;
    
    const remaining = processes.map(p => ({ ...p }));
    let currentProcess = null;
    let segmentStart = 0;
    
    while (remaining.some(p => p.remainingTime > 0)) {
        const available = remaining.filter(p => p.arrivalTime <= currentTime && p.remainingTime > 0);
        
        if (available.length === 0) {
            if (currentProcess) {
                timeline.push({ pid: currentProcess.pid, start: segmentStart, end: currentTime });
                currentProcess = null;
            }
            const nextArrival = Math.min(...remaining.filter(p => p.remainingTime > 0).map(p => p.arrivalTime));
            timeline.push({ pid: 'Idle', start: currentTime, end: nextArrival });
            currentTime = nextArrival;
            segmentStart = currentTime;
            continue;
        }
        
        available.sort((a, b) => a.priority - b.priority);
        const highest = available[0];
        
        if (currentProcess?.pid !== highest.pid) {
            if (currentProcess) {
                timeline.push({ pid: currentProcess.pid, start: segmentStart, end: currentTime });
            }
            if (prevPid && prevPid !== highest.pid) contextSwitches++;
            prevPid = highest.pid;
            currentProcess = highest;
            segmentStart = currentTime;
            
            if (highest.responseTime === -1) highest.responseTime = currentTime - highest.arrivalTime;
        }
        
        highest.remainingTime--;
        currentTime++;
        
        if (highest.remainingTime === 0) {
            timeline.push({ pid: highest.pid, start: segmentStart, end: currentTime });
            highest.completionTime = currentTime;
            highest.turnaroundTime = highest.completionTime - highest.arrivalTime;
            highest.waitingTime = highest.turnaroundTime - highest.burstTime;
            completed.push(highest);
            currentProcess = null;
            segmentStart = currentTime;
        }
    }
    
    return { processes: completed, timeline, contextSwitches };
}

// 7. Priority with Round Robin
function priorityWithRoundRobin(processes, timeQuantum) {
    let currentTime = 0;
    const completed = [];
    const timeline = [];
    let contextSwitches = 0;
    let lastExecuted = null;
    
    const remaining = processes.map(p => ({ ...p }));
    const queues = {};
    
    while (completed.length < processes.length) {
        // Add newly arrived processes to their respective priority queues
        remaining.filter(p => p.arrivalTime <= currentTime && p.remainingTime > 0 && !completed.includes(p))
            .forEach(p => {
                if (!queues[p.priority]) queues[p.priority] = [];
                if (!queues[p.priority].includes(p)) queues[p.priority].push(p);
            });
        
        // Find the highest priority queue with processes
        let selectedQueue = null;
        for (let priority = 1; priority <= Math.max(...Object.keys(queues).map(Number)); priority++) {
            if (queues[priority] && queues[priority].length > 0) {
                selectedQueue = queues[priority];
                break;
            }
        }
        
        if (!selectedQueue) {
            const notCompleted = remaining.filter(p => p.remainingTime > 0 && !completed.includes(p));
            if (notCompleted.length === 0) break;
            const nextArrival = Math.min(...notCompleted.map(p => p.arrivalTime));
            if (currentTime < nextArrival) {
                timeline.push({ pid: 'Idle', start: currentTime, end: nextArrival });
                currentTime = nextArrival;
            }
            continue;
        }
        
        const p = selectedQueue.shift();
        
        if (lastExecuted && lastExecuted !== p.pid) contextSwitches++;
        lastExecuted = p.pid;
        
        if (p.responseTime === -1) p.responseTime = currentTime - p.arrivalTime;
        
        const executeTime = Math.min(timeQuantum, p.remainingTime);
        const startTime = currentTime;
        currentTime += executeTime;
        p.remainingTime -= executeTime;
        
        timeline.push({ pid: p.pid, start: startTime, end: currentTime });
        
        if (p.remainingTime > 0) {
            selectedQueue.push(p);
        } else {
            p.completionTime = currentTime;
            p.turnaroundTime = p.completionTime - p.arrivalTime;
            p.waitingTime = p.turnaroundTime - p.burstTime;
            completed.push(p);
        }
    }
    
    return { processes: completed, timeline, contextSwitches };
}

// ==================== MAIN SIMULATION FUNCTION ====================

function runSimulation() {
    const algorithm = document.getElementById('algorithmSelect').value;
    const processes = getProcesses();
    
    if (processes.length === 0) {
        alert('Please add at least one process!');
        return;
    }
    
    let result;
    const timeQuantum = parseInt(document.getElementById('timeQuantum').value) || 2;
    
    switch (algorithm) {
        case 'fcfs':
            result = fcfs(processes);
            break;
        case 'sjf':
            result = sjf(processes);
            break;
        case 'srtf':
            result = srtf(processes);
            break;
        case 'rr':
            result = roundRobin(processes, timeQuantum);
            break;
        case 'priority_np':
            result = priorityNonPreemptive(processes);
            break;
        case 'priority_p':
            result = priorityPreemptive(processes);
            break;
        case 'priority_rr':
            result = priorityWithRoundRobin(processes, timeQuantum);
            break;
        default:
            result = fcfs(processes);
    }
    
    // Show results sections
    document.getElementById('simulationResults').style.display = 'flex';
    document.getElementById('resultsSection').style.display = 'flex';
    document.getElementById('detailedResults').style.display = 'flex';
    document.getElementById('insightsSection').style.display = 'flex';
    
    // Add fade-in animation
    ['simulationResults', 'resultsSection', 'detailedResults', 'insightsSection'].forEach(id => {
        document.getElementById(id).classList.add('fade-in');
    });
    
    // Render results
    renderGanttChart(result.timeline);
    renderProcessDetails(result.processes);
    renderAnalytics(result.processes, result.timeline, result.contextSwitches, algorithm);
    renderDetailedAnalytics(result.processes);
    renderCharts(result.processes, result.timeline);
    renderInsights(result.processes, result.timeline, result.contextSwitches, algorithm);
    
    // Render statistical summary
    renderStatisticalSummary(result.processes, result.timeline);
    
    // Scroll to results
    document.getElementById('simulationResults').scrollIntoView({ behavior: 'smooth' });
}

// ==================== RENDERING FUNCTIONS ====================

function renderGanttChart(timeline) {
    const container = document.getElementById('ganttChart');
    container.innerHTML = '';
    
    const timelineDiv = document.createElement('div');
    timelineDiv.className = 'gantt-timeline';
    
    // Merge consecutive same-process blocks
    const merged = [];
    let current = null;
    
    timeline.forEach(block => {
        if (!current || current.pid !== block.pid) {
            if (current) merged.push(current);
            current = { ...block };
        } else {
            current.end = block.end;
        }
    });
    if (current) merged.push(current);
    
    merged.forEach(block => {
        const blockDiv = document.createElement('div');
        blockDiv.className = 'gantt-block';
        
        const duration = block.end - block.start;
        const minWidth = 60;
        const width = Math.max(minWidth, duration * 40);
        
        const bar = document.createElement('div');
        bar.className = `gantt-bar ${block.pid === 'Idle' ? 'idle' : processColors[block.pid] || 'process-color-1'}`;
        bar.style.width = `${width}px`;
        bar.textContent = block.pid;
        bar.title = `${block.pid}: ${block.start} - ${block.end} (${duration} units)`;
        
        const timeLabel = document.createElement('div');
        timeLabel.className = 'gantt-time';
        timeLabel.textContent = block.start;
        
        blockDiv.appendChild(bar);
        blockDiv.appendChild(timeLabel);
        timelineDiv.appendChild(blockDiv);
    });
    
    // Add final time
    if (merged.length > 0) {
        const lastBlock = document.createElement('div');
        lastBlock.className = 'gantt-block';
        const lastTime = document.createElement('div');
        lastTime.className = 'gantt-time';
        lastTime.style.marginTop = '58px';
        lastTime.textContent = merged[merged.length - 1].end;
        lastBlock.appendChild(lastTime);
        timelineDiv.appendChild(lastBlock);
    }
    
    container.appendChild(timelineDiv);
}

function renderProcessDetails(processes) {
    const tbody = document.getElementById('processDetailsBody');
    tbody.innerHTML = '';
    
    processes.sort((a, b) => {
        const numA = parseInt(a.pid.substring(1));
        const numB = parseInt(b.pid.substring(1));
        return numA - numB;
    });
    
    processes.forEach(p => {
        const row = document.createElement('tr');
        row.innerHTML = `
            <td><span class="badge ${processColors[p.pid] || 'bg-primary'}">${p.pid}</span></td>
            <td>${p.arrivalTime}</td>
            <td>${p.burstTime}</td>
            <td>${p.completionTime}</td>
            <td>${p.turnaroundTime}</td>
            <td>${p.waitingTime}</td>
        `;
        tbody.appendChild(row);
    });
}

function renderAnalytics(processes, timeline, contextSwitches, algorithm) {
    const avgWT = (processes.reduce((sum, p) => sum + p.waitingTime, 0) / processes.length).toFixed(2);
    const avgTAT = (processes.reduce((sum, p) => sum + p.turnaroundTime, 0) / processes.length).toFixed(2);
    
    const totalTime = Math.max(...processes.map(p => p.completionTime));
    const idleTime = timeline.filter(t => t.pid === 'Idle').reduce((sum, t) => sum + (t.end - t.start), 0);
    const cpuUtilization = (((totalTime - idleTime) / totalTime) * 100).toFixed(2);
    
    document.getElementById('avgWaitingTime').textContent = avgWT;
    document.getElementById('avgTurnaroundTime').textContent = avgTAT;
    document.getElementById('cpuUtilization').textContent = cpuUtilization + '%';
    document.getElementById('totalExecutionTime').textContent = totalTime;
}

function renderDetailedAnalytics(processes) {
    const tbody = document.getElementById('detailedAnalyticsBody');
    tbody.innerHTML = '';
    
    processes.sort((a, b) => {
        const numA = parseInt(a.pid.substring(1));
        const numB = parseInt(b.pid.substring(1));
        return numA - numB;
    });
    
    processes.forEach(p => {
        const tatBt = (p.turnaroundTime / p.burstTime).toFixed(2);
        const wtTat = ((p.waitingTime / p.turnaroundTime) * 100).toFixed(1);
        
        let efficiency = 'Average';
        let efficiencyClass = 'efficiency-average';
        if (p.waitingTime === 0) {
            efficiency = 'Excellent';
            efficiencyClass = 'efficiency-excellent';
        } else if (p.waitingTime > p.burstTime) {
            efficiency = 'Poor';
            efficiencyClass = 'efficiency-poor';
        }
        
        const row = document.createElement('tr');
        row.innerHTML = `
            <td><span class="badge ${processColors[p.pid] || 'bg-primary'}">${p.pid}</span></td>
            <td>${p.arrivalTime}</td>
            <td>${p.burstTime}</td>
            <td>${p.completionTime}</td>
            <td>${p.turnaroundTime}</td>
            <td>${p.waitingTime}</td>
            <td>${tatBt}</td>
            <td>${wtTat}%</td>
            <td><span class="${efficiencyClass}">${efficiency}</span></td>
        `;
        tbody.appendChild(row);
    });
}

function renderCharts(processes, timeline) {
    // Performance Chart (Bar Chart)
    const ctx1 = document.getElementById('performanceChart').getContext('2d');
    
    if (performanceChartInstance) {
        performanceChartInstance.destroy();
    }
    
    const sortedProcesses = [...processes].sort((a, b) => {
        const numA = parseInt(a.pid.substring(1));
        const numB = parseInt(b.pid.substring(1));
        return numA - numB;
    });
    
    const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
    const textColor = isDark ? '#e9ecef' : '#212529';
    
    performanceChartInstance = new Chart(ctx1, {
        type: 'bar',
        data: {
            labels: sortedProcesses.map(p => p.pid),
            datasets: [
                {
                    label: 'Burst Time',
                    data: sortedProcesses.map(p => p.burstTime),
                    backgroundColor: 'rgba(102, 126, 234, 0.8)',
                    borderColor: '#667eea',
                    borderWidth: 1
                },
                {
                    label: 'Waiting Time',
                    data: sortedProcesses.map(p => p.waitingTime),
                    backgroundColor: 'rgba(17, 153, 142, 0.8)',
                    borderColor: '#11998e',
                    borderWidth: 1
                },
                {
                    label: 'Turnaround Time',
                    data: sortedProcesses.map(p => p.turnaroundTime),
                    backgroundColor: 'rgba(240, 147, 251, 0.8)',
                    borderColor: '#f093fb',
                    borderWidth: 1
                }
            ]
        },
        options: {
            responsive: true,
            maintainAspectRatio: true,
            plugins: {
                legend: {
                    labels: { color: textColor }
                },
                tooltip: {
                    mode: 'index',
                    intersect: false
                }
            },
            scales: {
                x: {
                    ticks: { color: textColor },
                    grid: { color: isDark ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.1)' }
                },
                y: {
                    ticks: { color: textColor },
                    grid: { color: isDark ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.1)' },
                    beginAtZero: true
                }
            }
        }
    });
}

function renderInsights(processes, timeline, contextSwitches, algorithm) {
    const algorithmNames = {
        'fcfs': 'FCFS',
        'sjf': 'SJF',
        'srtf': 'SRTF',
        'rr': 'Round Robin',
        'priority_np': 'Priority (NP)',
        'priority_p': 'Priority (P)',
        'priority_rr': 'Priority + RR'
    };
    
    const totalTime = Math.max(...processes.map(p => p.completionTime));
    const throughput = (processes.length / totalTime).toFixed(3);
    const avgResponseTime = (processes.reduce((sum, p) => sum + p.responseTime, 0) / processes.length).toFixed(2);
    
    // Calculate average response ratio (TAT/WT ratio concept)
    const avgResponseRatio = (processes.reduce((sum, p) => {
        const ratio = (p.waitingTime + p.burstTime) / p.burstTime;
        return sum + ratio;
    }, 0) / processes.length).toFixed(2);
    
    document.getElementById('insightAlgorithm').textContent = algorithmNames[algorithm] || algorithm;
    document.getElementById('insightTotalProcesses').textContent = processes.length;
    document.getElementById('insightContextSwitches').textContent = contextSwitches;
    document.getElementById('insightThroughput').textContent = throughput;
    document.getElementById('insightResponseRatio').textContent = avgResponseRatio;
    document.getElementById('insightResponseTime').textContent = avgResponseTime;
}

function renderStatisticalSummary(processes, timeline) {
    // Helper functions for statistics
    const calculateMedian = (arr) => {
        const sorted = [...arr].sort((a, b) => a - b);
        const mid = Math.floor(sorted.length / 2);
        return sorted.length % 2 === 0
            ? (sorted[mid - 1] + sorted[mid]) / 2
            : sorted[mid];
    };
    
    const calculateStdDev = (arr) => {
        const mean = arr.reduce((a, b) => a + b, 0) / arr.length;
        const variance = arr.reduce((sum, val) => sum + Math.pow(val - mean, 2), 0) / arr.length;
        return Math.sqrt(variance);
    };
    
    // Waiting Time Statistics
    const wtValues = processes.map(p => p.waitingTime);
    const wtMin = Math.min(...wtValues);
    const wtMax = Math.max(...wtValues);
    const wtMedian = calculateMedian(wtValues);
    const wtStdDev = calculateStdDev(wtValues);
    
    // Turnaround Time Statistics
    const tatValues = processes.map(p => p.turnaroundTime);
    const tatMin = Math.min(...tatValues);
    const tatMax = Math.max(...tatValues);
    const tatMedian = calculateMedian(tatValues);
    const tatStdDev = calculateStdDev(tatValues);
    
    // Burst Time Statistics
    const btValues = processes.map(p => p.burstTime);
    const btMin = Math.min(...btValues);
    const btMax = Math.max(...btValues);
    const btTotal = btValues.reduce((a, b) => a + b, 0);
    const btAvg = (btTotal / btValues.length).toFixed(2);
    
    // Update DOM
    document.getElementById('wtMin').textContent = wtMin + ' ms';
    document.getElementById('wtMax').textContent = wtMax + ' ms';
    document.getElementById('wtMedian').textContent = wtMedian + ' ms';
    document.getElementById('wtStdDev').textContent = wtStdDev.toFixed(2) + ' ms';
    
    document.getElementById('tatMin').textContent = tatMin + ' ms';
    document.getElementById('tatMax').textContent = tatMax + ' ms';
    document.getElementById('tatMedian').textContent = tatMedian + ' ms';
    document.getElementById('tatStdDev').textContent = tatStdDev.toFixed(2) + ' ms';
    
    document.getElementById('btMin').textContent = btMin + ' ms';
    document.getElementById('btMax').textContent = btMax + ' ms';
    document.getElementById('btTotal').textContent = btTotal + ' ms';
    document.getElementById('btAvg').textContent = btAvg + ' ms';
}

function resetDashboard() {
    document.getElementById('simulationResults').style.display = 'none';
    document.getElementById('resultsSection').style.display = 'none';
    document.getElementById('detailedResults').style.display = 'none';
    document.getElementById('insightsSection').style.display = 'none';
    
    // Reset charts
    if (performanceChartInstance) {
        performanceChartInstance.destroy();
        performanceChartInstance = null;
    }
    
    // Clear Gantt chart
    document.getElementById('ganttChart').innerHTML = '';
    
    // Reset to default processes
    clearAll();
    
    // Scroll to top
    window.scrollTo({ top: 0, behavior: 'smooth' });
}
