document.addEventListener('DOMContentLoaded', () => {
    // Current active views and elements
    const navItems = document.querySelectorAll('.nav-item');
    const tabViews = document.querySelectorAll('.tab-view');
    const pageTitle = document.getElementById('page-title');
    const pageSubtitle = document.getElementById('page-subtitle');

    // Stats elements
    const statTotal = document.getElementById('stat-total');
    const statWhatsapp = document.getElementById('stat-whatsapp');
    const statEmail = document.getElementById('stat-email');
    const statSpeed = document.getElementById('stat-speed');

    // Status elements
    const globalStatusBadge = document.getElementById('global-status-badge');
    const globalStatusText = document.getElementById('global-status-text');
    const statusWhatsappBrowser = document.getElementById('status-whatsapp-browser');
    const statusGmailBrowser = document.getElementById('status-gmail-browser');

    // Session elements
    const sessionStatusWa = document.getElementById('session-status-wa');
    const sessionStatusGm = document.getElementById('session-status-gm');

    // Progress elements
    const progressBar = document.getElementById('progress-bar');
    const progressPercent = document.getElementById('progress-percent');
    const progressRatio = document.getElementById('progress-ratio');
    const activeContactPanel = document.getElementById('active-contact-panel');
    const currentName = document.getElementById('current-name');
    const currentCompany = document.getElementById('current-company');
    const currentPhone = document.getElementById('current-phone');
    const currentEmail = document.getElementById('current-email');

    // Control Buttons
    const btnStart = document.getElementById('btn-start');
    const btnStop = document.getElementById('btn-stop');
    const btnDispatchLaunch = document.getElementById('btn-dispatch-launch');
    const messagingMode = document.getElementById('messaging-mode');

    // Session Buttons
    const btnLoginWhatsapp = document.getElementById('btn-login-whatsapp');
    const btnLoginGmail = document.getElementById('btn-login-gmail');

    // Templates
    const txtWaTemplate = document.getElementById('txt-wa-template');
    const txtEmailTemplate = document.getElementById('txt-email-template');
    const txtEmailSubject = document.getElementById('txt-email-subject');
    const txtEmailCc = document.getElementById('txt-email-cc');
    const btnSaveTemplates = document.getElementById('btn-save-templates');

    // Settings Form
    const settingsForm = document.getElementById('settings-form');
    const whatsappSenderNum = document.getElementById('whatsapp-sender-num');
    const gmailSenderId = document.getElementById('gmail-sender-id');
    const gmailAppPassword = document.getElementById('gmail-app-password');
    const btnVerifyEmail = document.getElementById('btn-verify-email');
    const verifyEmailStatus = document.getElementById('verify-email-status');
    const toggleAttachment = document.getElementById('toggle-attachment');
    const toggleMl = document.getElementById('toggle-ml');
    const minDelay = document.getElementById('min-delay');
    const maxDelay = document.getElementById('max-delay');
    const btnSaveSettings = document.getElementById('btn-save-settings');
    const activePdfName = document.getElementById('active-pdf-name');

    // Terminal Log
    const logTerminal = document.getElementById('log-terminal');
    const btnClearLogs = document.getElementById('btn-clear-logs');

    // File upload elements
    const dropZoneContacts = document.getElementById('drop-zone-contacts');
    const inputContactsFile = document.getElementById('input-contacts-file');
    const dropZoneAttachment = document.getElementById('drop-zone-attachment');
    const inputAttachmentFile = document.getElementById('input-attachment-file');

    // Page state variables
    let isSendingState = false;
    let loggedLogs = [];

    // Contacts state
    let allContacts = [];
    let contactsColumns = [];
    let verifiedEmailResults = {};



    // Dashboard confirmation elements
    const dashboardLoginConfirm = document.getElementById('dashboard-login-confirm');
    const dashboardLoginConfirmLabel = document.getElementById('dashboard-login-confirm-label');
    const btnDashboardConfirmWhatsapp = document.getElementById('btn-dashboard-confirm-whatsapp');
    const btnDashboardConfirmGmail = document.getElementById('btn-dashboard-confirm-gmail');

    // Logs confirmation elements
    const logsLoginConfirm = document.getElementById('logs-login-confirm');
    const logsLoginConfirmLabel = document.getElementById('logs-login-confirm-label');
    const btnLogsConfirmWhatsapp = document.getElementById('btn-logs-confirm-whatsapp');
    const btnLogsConfirmGmail = document.getElementById('btn-logs-confirm-gmail');

    // Remote browser DOM elements
    const remoteBrowserContainer = document.getElementById('remote-browser-container');
    const remoteBrowserTitle = document.getElementById('remote-browser-title');
    const remoteBrowserScreenshot = document.getElementById('remote-browser-screenshot');
    const remoteBrowserSpinner = document.getElementById('remote-browser-spinner');
    const remoteBrowserText = document.getElementById('remote-browser-text');
    const btnRemoteSendText = document.getElementById('btn-remote-send-text');
    const btnRemoteKeyEnter = document.getElementById('btn-remote-key-enter');
    const btnRemoteKeyTab = document.getElementById('btn-remote-key-tab');
    const btnRemoteKeyBackspace = document.getElementById('btn-remote-key-backspace');
    const btnRemoteKeyEscape = document.getElementById('btn-remote-key-escape');
    const btnRemoteRefresh = document.getElementById('btn-remote-refresh');
    const remoteBrowserUrl = document.getElementById('remote-browser-url');
    const btnRemoteNavigate = document.getElementById('btn-remote-navigate');

    let currentRemoteService = null;
    let remoteScreenshotInterval = null;

    // --- VIEW NAVIGATION CONTROLLER ---
    navItems.forEach(item => {
        item.addEventListener('click', (e) => {
            e.preventDefault();
            const targetId = item.getAttribute('href').substring(1);

            // Toggle active menu class
            navItems.forEach(nav => nav.classList.remove('active'));
            item.classList.add('active');

            // Toggle active content tab view
            tabViews.forEach(view => {
                view.classList.remove('active-view');
                view.style.display = 'none';
            });
            const targetView = document.getElementById(`view-${targetId}`);
            if (targetView) {
                targetView.classList.add('active-view');
                targetView.style.display = 'block';
            }

            // Update page headers dynamically
            const titleMap = {
                'dashboard': ['Dashboard Overview', 'Real-time stats and control center'],
                'sessions': ['Browser Login Manager', 'Authenticate WhatsApp Web and Gmail sessions'],
                'contacts': ['Contact List', 'View, search and manage all contacts loaded from Excel'],
                'templates': ['Configure Message Templates', 'Customize text campaigns for WhatsApp and Gmail'],
                'settings': ['Campaign Configuration', 'Adjust system parameters, uploads, and attachment rules'],
                'logs': ['Terminal Output Stream', 'Monitor Selenium automation outputs in real-time'],
                'history': ['Sent Email Tracker', 'Track which logged-in account has sent which email']
            };

            pageTitle.innerText = titleMap[targetId] ? titleMap[targetId][0] : 'Bulk Sender';
            pageSubtitle.innerText = titleMap[targetId] ? titleMap[targetId][1] : '';

            // Auto-load contacts or history when navigating to tabs
            if (targetId === 'contacts') {
                loadContacts();
            } else if (targetId === 'history') {
                loadMailHistory();
            }
        });
    });

    // --- SAFE FETCH HELPER ---
    const safeFetchJson = async (url, options = {}) => {
        const response = await fetch(url, options);
        const contentType = response.headers.get('content-type') || '';
        
        let data = null;
        if (contentType.includes('application/json')) {
            try {
                data = await response.json();
            } catch (err) {
                throw new Error(`Invalid JSON returned from server: ${err.message}`);
            }
        } else {
            if (!response.ok) {
                if (response.status === 504) {
                    throw new Error('Server timeout (504 Gateway Time-out): Backend Python process took too long or is deadlocked. Please check server logs or restart the service.');
                } else if (response.status === 502) {
                    throw new Error('Server unavailable (502 Bad Gateway): The Flask backend process is not running or crashed.');
                } else if (response.status === 413) {
                    throw new Error('File too large (413 Request Entity Too Large): File exceeds server maximum upload limit.');
                } else if (response.status === 401) {
                    throw new Error('Authentication required. Please refresh and log in.');
                }
                throw new Error(`Server returned HTTP ${response.status} (${response.statusText || 'Error'})`);
            }
            throw new Error('Server returned an unexpected non-JSON response.');
        }

        if (!response.ok) {
            const errorMsg = (data && data.error) ? data.error : `HTTP ${response.status}: ${response.statusText}`;
            throw new Error(errorMsg);
        }

        return data;
    };

    // --- POLLING CONTROLLER ---
    // Fetch Status details from API
    const fetchStatus = async () => {
        try {
            const response = await fetch('/api/status');
            if (!response.ok) return;
            const data = await response.json();

            isSendingState = data.is_sending;

            // Update System Status badge
            if (isSendingState) {
                globalStatusBadge.className = 'status-indicator sending';
                globalStatusText.innerText = 'Sending Batch...';

                // Toggle dispatch buttons state
                btnStart.disabled = true;
                btnStop.disabled = false;
                btnDispatchLaunch.disabled = true;
                btnDispatchLaunch.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Dispatching...';
            } else {
                globalStatusBadge.className = 'status-indicator idle';
                globalStatusText.innerText = 'System Idle';

                btnStart.disabled = false;
                btnStop.disabled = true;
                btnDispatchLaunch.disabled = false;
                btnDispatchLaunch.innerHTML = '<i class="fa-solid fa-paper-plane"></i> Launch Sending Process';
            }

            // Update Browser Connected status
            updateBrowserStatusBadge(statusWhatsappBrowser, sessionStatusWa, data.whatsapp_browser_active);
            updateBrowserStatusBadge(statusGmailBrowser, sessionStatusGm, data.gmail_browser_active);

            // Update Progress Details
            const progress = data.progress;
            const currentCount = progress.current;
            const totalCount = progress.total;
            const percentage = totalCount > 0 ? Math.round((currentCount / totalCount) * 100) : 0;

            progressBar.style.width = `${percentage}%`;
            progressPercent.innerText = `${percentage}%`;
            progressRatio.innerText = `${currentCount} / ${totalCount} processed`;

            // Update stats cards
            statTotal.innerText = totalCount;
            statWhatsapp.innerText = progress.whatsapp_success;
            statEmail.innerText = progress.email_success;

            // Update active contact dashboard details
            if (isSendingState && (progress.name || progress.company || progress.phone || progress.email)) {
                activeContactPanel.style.display = 'block';
                currentName.innerText = progress.name || 'Unknown';
                if (currentCompany) currentCompany.innerText = progress.company || 'None';
                currentPhone.innerText = progress.phone || 'None';
                currentEmail.innerText = progress.email || 'None';
            } else if (!isSendingState) {
                // Keep info displayed if completed or hide it
            }

            // Update login confirm banner visibility
            if (data.login_status) {
                updateLoginConfirmBanner(data.login_status);
            }

        } catch (error) {
            console.error('Error fetching status:', error);
        }
    };

    // Status badge utility
    const updateBrowserStatusBadge = (badgeElem, textElem, isActive) => {
        if (isActive) {
            badgeElem.className = 'badge badge-success';
            badgeElem.innerHTML = '<i class="fa-solid fa-check"></i> Connected';
            if (textElem) {
                textElem.className = 'session-status online';
                textElem.innerText = 'Connected / Ready';
            }
        } else {
            badgeElem.className = 'badge badge-danger';
            badgeElem.innerHTML = '<i class="fa-solid fa-times"></i> Offline';
            if (textElem) {
                textElem.className = 'session-status offline';
                textElem.innerText = 'Disconnected';
            }
        }
    };

    // --- REMOTE BROWSER CONTROLLER ---
    const showRemoteBrowser = (service) => {
        if (currentRemoteService === service) return;
        currentRemoteService = service;
        if (remoteBrowserTitle) {
            remoteBrowserTitle.innerText = service === 'whatsapp' ? 'WhatsApp' : 'Gmail';
        }
        if (remoteBrowserContainer) {
            remoteBrowserContainer.style.display = 'block';
        }

        // Start polling screenshots
        if (remoteScreenshotInterval) clearInterval(remoteScreenshotInterval);
        refreshRemoteScreenshot();
        remoteScreenshotInterval = setInterval(refreshRemoteScreenshot, 2000);
    };

    const hideRemoteBrowser = () => {
        currentRemoteService = null;
        if (remoteScreenshotInterval) {
            clearInterval(remoteScreenshotInterval);
            remoteScreenshotInterval = null;
        }
        if (remoteBrowserContainer) {
            remoteBrowserContainer.style.display = 'none';
        }
        if (remoteBrowserScreenshot) {
            remoteBrowserScreenshot.src = '';
        }
    };

    const refreshRemoteScreenshot = () => {
        if (!currentRemoteService) return;
        if (remoteBrowserSpinner) remoteBrowserSpinner.style.display = 'flex';

        const tempImg = new Image();
        tempImg.onload = () => {
            if (remoteBrowserScreenshot) {
                remoteBrowserScreenshot.src = tempImg.src;
            }
            if (remoteBrowserSpinner) remoteBrowserSpinner.style.display = 'none';
        };
        tempImg.onerror = () => {
            if (remoteBrowserSpinner) remoteBrowserSpinner.style.display = 'none';
        };
        tempImg.src = `/api/screenshot/${currentRemoteService}?t=${Date.now()}`;
    };

    const sendRemoteClick = async (x, y, width, height) => {
        if (!currentRemoteService) return;
        try {
            if (remoteBrowserSpinner) remoteBrowserSpinner.style.display = 'flex';
            const response = await fetch(`/api/click/${currentRemoteService}`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ x, y, width, height })
            });
            await response.json();
            setTimeout(refreshRemoteScreenshot, 600);
        } catch (error) {
            console.error('Error sending remote click:', error);
            if (remoteBrowserSpinner) remoteBrowserSpinner.style.display = 'none';
        }
    };

    const sendRemoteKeys = async (text, key = '') => {
        if (!currentRemoteService) return;
        try {
            if (remoteBrowserSpinner) remoteBrowserSpinner.style.display = 'flex';
            const response = await fetch(`/api/send-keys/${currentRemoteService}`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ text, key })
            });
            await response.json();
            setTimeout(refreshRemoteScreenshot, 600);
        } catch (error) {
            console.error('Error sending remote keys:', error);
            if (remoteBrowserSpinner) remoteBrowserSpinner.style.display = 'none';
        }
    };

    const sendRemoteNavigation = async (url) => {
        if (!currentRemoteService) return;
        try {
            if (remoteBrowserSpinner) remoteBrowserSpinner.style.display = 'flex';
            const response = await fetch(`/api/navigate/${currentRemoteService}`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ url })
            });
            await response.json();
            setTimeout(refreshRemoteScreenshot, 1000);
        } catch (error) {
            console.error('Error sending remote navigation:', error);
            if (remoteBrowserSpinner) remoteBrowserSpinner.style.display = 'none';
        }
    };

    // --- LOGIN CONFIRM BANNER CONTROLLER ---
    const updateLoginConfirmBanner = (loginStatus) => {
        const waWaiting = loginStatus.whatsapp === 'waiting' || loginStatus.whatsapp === 'confirmed';
        const gmWaiting = loginStatus.gmail === 'waiting' || loginStatus.gmail === 'confirmed';
        const anyWaiting = waWaiting || gmWaiting;

        // Show or hide the banners across pages
        const displayStyle = anyWaiting ? 'block' : 'none';
        if (dashboardLoginConfirm) dashboardLoginConfirm.style.display = displayStyle;
        if (logsLoginConfirm) logsLoginConfirm.style.display = displayStyle;

        if (!anyWaiting) {
            hideRemoteBrowser();
            return;
        }

        if (loginStatus.whatsapp === 'waiting') {
            showRemoteBrowser('whatsapp');
        } else if (loginStatus.gmail === 'waiting') {
            showRemoteBrowser('gmail');
        } else {
            hideRemoteBrowser();
        }

        // Auto-navigate to Logs tab only if user is not on Dashboard, Logs, or Sessions already
        const activeView = document.querySelector('.tab-view.active-view');
        const activeId = activeView ? activeView.id : '';
        if (activeId !== 'view-dashboard' && activeId !== 'view-logs' && activeId !== 'view-sessions') {
            const logsNavBtn = document.getElementById('nav-logs');
            const logsView = document.getElementById('view-logs');
            if (logsView && !logsView.classList.contains('active-view')) {
                logsNavBtn && logsNavBtn.click();
            }
        }

        let labelText = '';
        if (loginStatus.whatsapp === 'confirmed' || loginStatus.gmail === 'confirmed') {
            labelText = '✅ Login confirmed — loading session, please wait...';
        } else {
            const parts = [];
            if (waWaiting) parts.push('WhatsApp');
            if (gmWaiting) parts.push('Gmail');
            labelText = `🔐 Chrome is open — log in to ${parts.join(' & ')} in the Chrome window, then click the Confirm button.`;
        }

        if (dashboardLoginConfirmLabel) dashboardLoginConfirmLabel.innerText = labelText;
        if (logsLoginConfirmLabel) logsLoginConfirmLabel.innerText = labelText;

        // Show/hide individual buttons
        const waBtnDisplay = loginStatus.whatsapp === 'waiting' ? 'inline-flex' : 'none';
        if (btnDashboardConfirmWhatsapp) btnDashboardConfirmWhatsapp.style.display = waBtnDisplay;
        if (btnLogsConfirmWhatsapp) btnLogsConfirmWhatsapp.style.display = waBtnDisplay;

        const gmBtnDisplay = loginStatus.gmail === 'waiting' ? 'inline-flex' : 'none';
        if (btnDashboardConfirmGmail) btnDashboardConfirmGmail.style.display = gmBtnDisplay;
        if (btnLogsConfirmGmail) btnLogsConfirmGmail.style.display = gmBtnDisplay;
    };

    const confirmLogin = async (service, btnElem) => {
        // Disable all confirm buttons for this service across pages
        const allButtonsForService = document.querySelectorAll(`[id$="confirm-${service}"]`);
        allButtonsForService.forEach(btn => {
            btn.disabled = true;
            btn.dataset.originalHtml = btn.innerHTML;
            btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Confirming...';
        });

        try {
            const response = await fetch(`/api/confirm-login/${service}`, { method: 'POST' });
            const result = await response.json();

            if (result.success) {
                allButtonsForService.forEach(btn => {
                    btn.innerHTML = '<i class="fa-solid fa-check"></i> Confirmed!';
                });
            } else {
                alert(`Could not confirm login: ${result.error}`);
                allButtonsForService.forEach(btn => {
                    btn.disabled = false;
                    btn.innerHTML = btn.dataset.originalHtml || (service === 'whatsapp' ? '<i class="fa-brands fa-whatsapp"></i> Confirm WhatsApp Login' : '<i class="fa-solid fa-envelope"></i> Confirm Gmail Login');
                });
            }
        } catch (err) {
            alert(`Network error: ${err.message}`);
            allButtonsForService.forEach(btn => {
                btn.disabled = false;
                btn.innerHTML = btn.dataset.originalHtml || (service === 'whatsapp' ? '<i class="fa-brands fa-whatsapp"></i> Confirm WhatsApp Login' : '<i class="fa-solid fa-envelope"></i> Confirm Gmail Login');
            });
        }
    };



    if (btnDashboardConfirmWhatsapp) {
        btnDashboardConfirmWhatsapp.addEventListener('click', () => confirmLogin('whatsapp', btnDashboardConfirmWhatsapp));
    }
    if (btnDashboardConfirmGmail) {
        btnDashboardConfirmGmail.addEventListener('click', () => confirmLogin('gmail', btnDashboardConfirmGmail));
    }
    if (btnLogsConfirmWhatsapp) {
        btnLogsConfirmWhatsapp.addEventListener('click', () => confirmLogin('whatsapp', btnLogsConfirmWhatsapp));
    }
    if (btnLogsConfirmGmail) {
        btnLogsConfirmGmail.addEventListener('click', () => confirmLogin('gmail', btnLogsConfirmGmail));
    }

    // Fetch logs from API
    const fetchLogs = async () => {
        try {
            const response = await fetch('/api/logs');
            const data = await response.json();

            const newLogs = data.logs || [];

            // Check if there are new logs to draw
            if (newLogs.length > loggedLogs.length) {
                const logsToAppend = newLogs.slice(loggedLogs.length);

                logsToAppend.forEach(line => {
                    const logElem = document.createElement('div');
                    logElem.className = 'log-line';

                    // Style special system lines
                    if (line.includes('❌') || line.toLowerCase().includes('error')) {
                        logElem.classList.add('error');
                    } else if (line.includes('⚠️') || line.toLowerCase().includes('warning')) {
                        logElem.classList.add('warning');
                    } else if (line.includes('✅') || line.includes('[SYSTEM]')) {
                        logElem.classList.add('system');
                    }

                    logElem.innerText = line;
                    logTerminal.appendChild(logElem);
                });

                // Keep terminal scrolled to bottom
                logTerminal.scrollTop = logTerminal.scrollHeight;
                loggedLogs = newLogs;
            }
        } catch (error) {
            console.error('Error fetching logs:', error);
        }
    };

    // --- CONFIG & DATA CONTROLLER ---
    // Load Settings on initial page load
    const loadSettings = async () => {
        try {
            const response = await fetch('/api/settings');
            const data = await response.json();

            const config = data.config || {};

            // Map settings values to form elements
            whatsappSenderNum.value = config.whatsapp_sender || '';
            gmailSenderId.value = config.gmail_sender || '';
            if (gmailAppPassword) gmailAppPassword.value = config.gmail_app_password || '';
            toggleAttachment.checked = config.send_with_attachment !== false;
            toggleMl.checked = config.use_ml_optimization !== false;
            minDelay.value = config.min_wait_seconds || 60;
            maxDelay.value = config.max_wait_seconds || 60;

            activePdfName.innerText = config.attachment_path || 'None';

            // Set message templates textareas
            txtWaTemplate.value = data.whatsapp_template || '';
            txtEmailTemplate.value = data.email_template || '';
            if (txtEmailSubject) txtEmailSubject.value = data.email_subject || '';
            if (txtEmailCc) txtEmailCc.value = data.email_cc || '';

        } catch (error) {
            console.error('Error loading settings:', error);
        }
    };

    // Save Template modifications
    btnSaveTemplates.addEventListener('click', async () => {
        try {
            btnSaveTemplates.disabled = true;
            btnSaveTemplates.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Saving...';

            // Read templates text from textareas
            const payload = {
                'whatsapp_template': txtWaTemplate.value,
                'email_template': txtEmailTemplate.value,
                'email_subject': txtEmailSubject ? txtEmailSubject.value : '',
                'email_cc': txtEmailCc ? txtEmailCc.value : ''
            };

            // Reuse post settings endpoint to save templates
            const response = await fetch('/api/settings', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload)
            });

            const result = await response.json();
            if (result.success) {
                alert('Templates updated successfully!');
            } else {
                alert(`Error saving templates: ${result.error}`);
            }
        } catch (error) {
            alert(`Error saving templates: ${error.message}`);
        } finally {
            btnSaveTemplates.disabled = false;
            btnSaveTemplates.innerHTML = '<i class="fa-solid fa-floppy-disk"></i> Save Message Templates';
        }
    });

    // Save Settings panel configuration
    btnSaveSettings.addEventListener('click', async () => {
        try {
            btnSaveSettings.disabled = true;
            btnSaveSettings.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Applying...';

            const payload = {
                'whatsapp_sender': whatsappSenderNum.value,
                'gmail_sender': gmailSenderId.value,
                'gmail_app_password': gmailAppPassword ? gmailAppPassword.value : '',
                'send_with_attachment': toggleAttachment.checked,
                'use_ml_optimization': toggleMl.checked,
                'min_wait_seconds': parseInt(minDelay.value) || 60,
                'max_wait_seconds': parseInt(maxDelay.value) || 60
            };

            const response = await fetch('/api/settings', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload)
            });

            const result = await response.json();
            if (result.success) {
                alert('Settings applied successfully!');
                await loadSettings(); // Reload settings display
            } else {
                alert(`Error updating settings: ${result.error}`);
            }
        } catch (error) {
            alert(`Error applying settings: ${error.message}`);
        } finally {
            btnSaveSettings.disabled = false;
            btnSaveSettings.innerHTML = '<i class="fa-solid fa-check"></i> Apply Settings';
        }
    });

    if (btnVerifyEmail) {
        btnVerifyEmail.addEventListener('click', async () => {
            try {
                btnVerifyEmail.disabled = true;
                btnVerifyEmail.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Verifying...';
                if (verifyEmailStatus) {
                    verifyEmailStatus.style.color = '#888';
                    verifyEmailStatus.innerText = 'Connecting to Gmail SMTP...';
                }

                const payload = {
                    'gmail_sender': gmailSenderId.value,
                    'gmail_app_password': gmailAppPassword ? gmailAppPassword.value : ''
                };

                const response = await fetch('/api/verify-email', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(payload)
                });
                const result = await response.json();

                if (verifyEmailStatus) {
                    if (result.success) {
                        verifyEmailStatus.style.color = '#2ecc71';
                        verifyEmailStatus.innerText = '✅ Connection successful!';
                    } else {
                        verifyEmailStatus.style.color = '#e74c3c';
                        verifyEmailStatus.innerText = `❌ ${result.error || 'Failed'}`;
                    }
                }
            } catch (error) {
                if (verifyEmailStatus) {
                    verifyEmailStatus.style.color = '#e74c3c';
                    verifyEmailStatus.innerText = `❌ Error: ${error.message}`;
                }
            } finally {
                btnVerifyEmail.disabled = false;
                btnVerifyEmail.innerHTML = '<i class="fa-solid fa-plug-circle-check"></i> Verify Email Connection';
            }
        });
    }

    // --- CHROMEDRIVER / LOGIN ACTIONS ---
    btnLoginWhatsapp.addEventListener('click', () => triggerLogin('whatsapp', btnLoginWhatsapp));
    btnLoginGmail.addEventListener('click', () => triggerLogin('gmail', btnLoginGmail));

    // --- REMOTE BROWSER EVENT BINDINGS ---
    if (remoteBrowserScreenshot) {
        remoteBrowserScreenshot.addEventListener('click', (e) => {
            const rect = remoteBrowserScreenshot.getBoundingClientRect();
            const x = Math.round(e.clientX - rect.left);
            const y = Math.round(e.clientY - rect.top);
            const width = Math.round(rect.width);
            const height = Math.round(rect.height);
            sendRemoteClick(x, y, width, height);
        });
    }

    if (btnRemoteSendText) {
        btnRemoteSendText.addEventListener('click', () => {
            const text = remoteBrowserText.value;
            if (text) {
                sendRemoteKeys(text);
                remoteBrowserText.value = '';
            }
        });
    }

    if (remoteBrowserText) {
        remoteBrowserText.addEventListener('keydown', (e) => {
            if (e.key === 'Enter') {
                e.preventDefault();
                btnRemoteSendText.click();
            }
        });
    }

    if (btnRemoteKeyEnter) {
        btnRemoteKeyEnter.addEventListener('click', () => sendRemoteKeys('', 'Enter'));
    }
    if (btnRemoteKeyTab) {
        btnRemoteKeyTab.addEventListener('click', () => sendRemoteKeys('', 'Tab'));
    }
    if (btnRemoteKeyBackspace) {
        btnRemoteKeyBackspace.addEventListener('click', () => sendRemoteKeys('', 'Backspace'));
    }
    if (btnRemoteKeyEscape) {
        btnRemoteKeyEscape.addEventListener('click', () => sendRemoteKeys('', 'Escape'));
    }
    if (btnRemoteRefresh) {
        btnRemoteRefresh.addEventListener('click', refreshRemoteScreenshot);
    }
    if (btnRemoteNavigate) {
        btnRemoteNavigate.addEventListener('click', () => {
            const url = remoteBrowserUrl.value;
            if (url) {
                sendRemoteNavigation(url);
            }
        });
    }
    if (remoteBrowserUrl) {
        remoteBrowserUrl.addEventListener('keydown', (e) => {
            if (e.key === 'Enter') {
                e.preventDefault();
                btnRemoteNavigate.click();
            }
        });
    }
    document.querySelectorAll('.quick-url-link').forEach(link => {
        link.addEventListener('click', (e) => {
            e.preventDefault();
            const url = link.getAttribute('data-url');
            if (url) {
                if (remoteBrowserUrl) remoteBrowserUrl.value = url;
                sendRemoteNavigation(url);
            }
        });
    });

    const triggerLogin = async (service, buttonElem) => {
        try {
            buttonElem.disabled = true;
            const origHTML = buttonElem.innerHTML;
            buttonElem.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Launching Chrome...';

            const result = await safeFetchJson(`/api/login/${service}`, { method: 'POST' });

            if (result.success) {
                alert(`Chrome launched successfully for ${service}! Scroll down to the 'Remote Server Browser View' to complete your login.`);
            } else {
                alert(`Error launching driver: ${result.error}`);
            }

            buttonElem.disabled = false;
            buttonElem.innerHTML = origHTML;
        } catch (error) {
            alert(`Error launching Chrome: ${error.message}`);
            buttonElem.disabled = false;
            buttonElem.innerHTML = service === 'whatsapp' ? '<i class="fa-solid fa-qrcode"></i> Launch WhatsApp Chrome' : '<i class="fa-solid fa-envelope"></i> Launch Gmail Chrome';
        }
    };

    // --- DISPATCH ACTIONS ---
    const startDispatch = async (choiceVal) => {
        try {
            const response = await fetch('/api/start', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ choice: choiceVal })
            });
            const result = await response.json();

            if (result.success) {
                // Switch view to logs automatically so user can watch the progress
                document.getElementById('nav-logs').click();
            } else {
                alert(`Failed to start: ${result.error}`);
            }
        } catch (error) {
            alert(`Error: ${error.message}`);
        }
    };

    // Bind starts
    btnStart.addEventListener('click', () => startDispatch(messagingMode.value));
    btnDispatchLaunch.addEventListener('click', () => startDispatch(messagingMode.value));

    // Bind stop
    btnStop.addEventListener('click', async () => {
        try {
            btnStop.disabled = true;
            btnStop.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Stopping...';
            const response = await fetch('/api/stop', { method: 'POST' });
            const result = await response.json();
            if (!result.success) {
                alert(`Error stopping: ${result.error}`);
            }
        } catch (error) {
            alert(`Error stopping: ${error.message}`);
        } finally {
            btnStop.disabled = false;
            btnStop.innerHTML = '<i class="fa-solid fa-stop"></i> Stop';
        }
    });

    // Clear console log
    btnClearLogs.addEventListener('click', () => {
        logTerminal.innerHTML = '<div class="log-line system">[SYSTEM] Console logger cleared. Output logs will resume...</div>';
        loggedLogs = [];
    });

    // --- FILE UPLOADER DRAG & DROP CONTROLS ---
    const handleDragOver = (e) => {
        e.preventDefault();
        e.currentTarget.classList.add('dragover');
    };

    const handleDragLeave = (e) => {
        e.currentTarget.classList.remove('dragover');
    };

    // Drag-over drop zone handlers
    [dropZoneContacts, dropZoneAttachment].forEach(zone => {
        zone.addEventListener('dragover', handleDragOver);
        zone.addEventListener('dragleave', handleDragLeave);
    });

    // Contact drop/click upload
    dropZoneContacts.addEventListener('click', () => inputContactsFile.click());
    inputContactsFile.addEventListener('change', (e) => handleFileUpload(e.target.files[0], 'contacts'));
    dropZoneContacts.addEventListener('drop', (e) => {
        e.preventDefault();
        dropZoneContacts.classList.remove('dragover');
        if (e.dataTransfer.files.length > 0) {
            handleFileUpload(e.dataTransfer.files[0], 'contacts');
        }
    });

    // Attachment drop/click upload
    dropZoneAttachment.addEventListener('click', () => inputAttachmentFile.click());
    inputAttachmentFile.addEventListener('change', (e) => handleFileUpload(e.target.files[0], 'attachment'));
    dropZoneAttachment.addEventListener('drop', (e) => {
        e.preventDefault();
        dropZoneAttachment.classList.remove('dragover');
        if (e.dataTransfer.files.length > 0) {
            handleFileUpload(e.dataTransfer.files[0], 'attachment');
        }
    });

    // File Uploader handler
    const handleFileUpload = async (file, type) => {
        if (!file) return;

        const formData = new FormData();
        formData.append('file', file);

        const dropZone = type === 'contacts' ? dropZoneContacts : dropZoneAttachment;
        const origHTML = dropZone.innerHTML;
        dropZone.innerHTML = `<i class="fa-solid fa-spinner fa-spin drop-icon"></i><p>Uploading <strong>${file.name}</strong>...</p>`;

        try {
            const url = type === 'contacts' ? '/api/upload/contacts' : '/api/upload/attachment';
            const result = await safeFetchJson(url, {
                method: 'POST',
                body: formData
            });

            if (result.success) {
                if (type === 'contacts') {
                    verifiedEmailResults = {};
                    const rowCount = result.rows ? ` (${result.rows} contacts imported)` : '';
                    alert(`✅ Upload Successful: ${file.name}${rowCount}\n\nColumns auto-mapped → Name, Company, Phone, Email.\nNavigating to Contacts tab...`);
                    // Auto-navigate to Contacts tab and reload the list
                    const navContacts = document.getElementById('nav-contacts');
                    if (navContacts) navContacts.click();
                } else {
                    alert(`Upload Successful: ${file.name}`);
                    activePdfName.innerText = file.name;
                }
            } else {
                alert(`Upload Failed: ${result.error}`);
            }
        } catch (error) {
            alert(`Error uploading file: ${error.message}`);
        } finally {
            dropZone.innerHTML = origHTML;
        }
    };

    // --- CONTACTS TABLE CONTROLLER ---
    const contactsSearch = document.getElementById('contacts-search');
    const btnRefreshContacts = document.getElementById('btn-refresh-contacts');
    const btnVerifyContacts = document.getElementById('btn-verify-contacts');
    const contactsCountBadge = document.getElementById('contacts-count-badge');
    const contactsHeaderMeta = document.getElementById('contacts-header-meta');
    const contactsLoading = document.getElementById('contacts-loading');
    const contactsTable = document.getElementById('contacts-table');
    const contactsThead = document.getElementById('contacts-thead');
    const contactsTbody = document.getElementById('contacts-tbody');
    const contactsEmpty = document.getElementById('contacts-empty');

    const loadContacts = async () => {
        // Show loading state
        contactsLoading.style.display = 'flex';
        contactsTable.style.display = 'none';
        contactsEmpty.style.display = 'none';
        contactsHeaderMeta.innerText = 'Loading...';
        contactsCountBadge.innerText = '…';

        try {
            const response = await fetch('/api/contacts');
            const data = await response.json();

            if (data.error && data.total === 0) {
                contactsLoading.style.display = 'none';
                contactsEmpty.style.display = 'flex';
                contactsHeaderMeta.innerText = data.error;
                contactsCountBadge.innerText = '0 contacts';
                return;
            }

            allContacts = data.contacts || [];
            contactsColumns = data.columns || [];

            renderContactsTable(allContacts);
            if (typeof updateLivePreview === 'function') updateLivePreview();
        } catch (err) {
            contactsLoading.style.display = 'none';
            contactsEmpty.style.display = 'flex';
            contactsHeaderMeta.innerText = 'Failed to load contacts.';
            contactsCountBadge.innerText = '0 contacts';
        }
    };

    const escapeHtml = (str) => {
        return String(str ?? '')
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#39;');
    };

    const renderContactsTable = (contacts) => {
        contactsLoading.style.display = 'none';

        if (!contacts || contacts.length === 0) {
            contactsTable.style.display = 'none';
            contactsEmpty.style.display = 'flex';
            contactsCountBadge.innerText = '0 contacts';
            contactsHeaderMeta.innerText = 'No contacts match your search.';
            return;
        }

        contactsEmpty.style.display = 'none';
        contactsTable.style.display = 'table';

        const displayCount = contacts.length;
        const totalCount = allContacts.length;
        contactsCountBadge.innerText = `${displayCount} contact${displayCount !== 1 ? 's' : ''}`;
        
        let verificationMeta = '';
        const verifiedKeys = Object.keys(verifiedEmailResults);
        if (verifiedKeys.length > 0) {
            let validCount = 0;
            let invalidCount = 0;
            
            allContacts.forEach(contact => {
                const email = contact.Email || contact.email || '';
                const emailLower = String(email).trim().toLowerCase();
                
                if (!emailLower) {
                    invalidCount++;
                } else {
                    const verification = verifiedEmailResults[emailLower];
                    if (verification !== undefined && verification.valid) {
                        validCount++;
                    } else {
                        invalidCount++;
                    }
                }
            });
            
            verificationMeta = ` (<span style="color: #2ecc71; font-weight: 600;">${validCount} valid</span>, <span style="color: #e74c3c; font-weight: 600;">${invalidCount} invalid</span>)`;
        }

        const baseText = displayCount === totalCount
            ? `${totalCount} total records`
            : `Showing ${displayCount} of ${totalCount} records`;
            
        contactsHeaderMeta.innerHTML = baseText + verificationMeta;

        // Build thead
        contactsThead.innerHTML = '';
        const headerRow = document.createElement('tr');
        const thIdx = document.createElement('th');
        thIdx.innerText = '#';
        thIdx.className = 'col-index';
        headerRow.appendChild(thIdx);

        contactsColumns.forEach(col => {
            const th = document.createElement('th');
            th.innerText = col;
            headerRow.appendChild(th);
        });

        const thActions = document.createElement('th');
        thActions.innerText = 'Actions';
        thActions.className = 'col-actions';
        headerRow.appendChild(thActions);
        contactsThead.appendChild(headerRow);

        // Build tbody
        contactsTbody.innerHTML = '';
        contacts.forEach((row, displayIdx) => {
            // Find the real index in allContacts
            const realIdx = allContacts.indexOf(row);

            const tr = document.createElement('tr');
            tr.className = 'contact-row';
            tr.setAttribute('data-real-index', realIdx);

            const tdIdx = document.createElement('td');
            tdIdx.className = 'col-index';
            tdIdx.innerText = realIdx + 1;
            tr.appendChild(tdIdx);

            contactsColumns.forEach(col => {
                const td = document.createElement('td');
                const val = row[col] !== undefined ? String(row[col]) : '';
                td.innerText = val;

                // Add semantic colour chips for company/phone/email columns
                const colLower = col.toLowerCase();
                const safeVal = escapeHtml(val);
                if (colLower.includes('email') && val.includes('@')) {
                    let badge = '';
                    const verification = verifiedEmailResults[val.toLowerCase()];
                    if (verification !== undefined) {
                        if (verification.valid) {
                            badge = ` <span style="background: rgba(46, 204, 113, 0.1); color: #2ecc71; padding: 2px 6px; border-radius: 4px; font-size: 0.75rem; margin-left: 5px; font-weight: 600;"><i class="fa-solid fa-check"></i> Valid</span>`;
                        } else {
                            badge = ` <span style="background: rgba(231, 76, 60, 0.1); color: #e74c3c; padding: 2px 6px; border-radius: 4px; font-size: 0.75rem; margin-left: 5px; font-weight: 600;" title="${escapeHtml(verification.reason)}"><i class="fa-solid fa-triangle-exclamation"></i> Invalid</span>`;
                        }
                    }
                    td.innerHTML = `<span class="contact-chip chip-email"><i class="fa-solid fa-envelope"></i> ${safeVal}</span>${badge}`;
                } else if ((colLower.includes('phone') || colLower.includes('mobile') || colLower.includes('number')) && val) {
                    td.innerHTML = `<span class="contact-chip chip-phone"><i class="fa-solid fa-phone"></i> ${safeVal}</span>`;
                } else if (colLower.includes('company') && val) {
                    td.innerHTML = `<span class="contact-chip chip-company"><i class="fa-solid fa-building"></i> ${safeVal}</span>`;
                }

                tr.appendChild(td);
            });

            const tdAction = document.createElement('td');
            tdAction.className = 'col-actions';

            const editBtn = document.createElement('button');
            editBtn.className = 'btn-edit-contact';
            editBtn.title = 'Edit this contact';
            editBtn.innerHTML = '<i class="fa-solid fa-pen"></i>';
            editBtn.addEventListener('click', () => openEditContactModal(realIdx, row));
            tdAction.appendChild(editBtn);

            const delBtn = document.createElement('button');
            delBtn.className = 'btn-delete-contact';
            delBtn.title = 'Delete this contact';
            delBtn.innerHTML = '<i class="fa-solid fa-trash-can"></i>';
            delBtn.addEventListener('click', () => deleteContact(realIdx, tr));
            tdAction.appendChild(delBtn);
            tr.appendChild(tdAction);

            contactsTbody.appendChild(tr);
        });
    };

    const deleteContact = async (realIdx, rowElem) => {
        if (!confirm(`Delete contact #${realIdx + 1}? This will permanently remove them from contacts.xlsx.`)) return;

        rowElem.style.opacity = '0.4';
        rowElem.style.pointerEvents = 'none';

        try {
            const response = await fetch(`/api/contacts/${realIdx}`, { method: 'DELETE' });
            const result = await response.json();

            if (result.success) {
                // Remove from local state and re-render
                allContacts.splice(realIdx, 1);
                // Update row indices after removal
                applyContactsSearch();
            } else {
                alert(`Failed to delete: ${result.error}`);
                rowElem.style.opacity = '1';
                rowElem.style.pointerEvents = '';
            }
        } catch (err) {
            alert(`Network error: ${err.message}`);
            rowElem.style.opacity = '1';
            rowElem.style.pointerEvents = '';
        }
    };

    const applyContactsSearch = () => {
        const query = (contactsSearch ? contactsSearch.value : '').toLowerCase().trim();
        const filterVal = document.getElementById('contacts-email-filter')?.value || 'all';

        let filtered = allContacts;

        // 1. Apply text search query
        if (query) {
            filtered = filtered.filter(row => {
                return contactsColumns.some(col => {
                    const val = row[col] !== undefined ? String(row[col]).toLowerCase() : '';
                    return val.includes(query);
                });
            });
        }

        // 2. Apply email status filter (valid / invalid)
        if (filterVal !== 'all') {
            filtered = filtered.filter(contact => {
                const email = contact.Email || contact.email || '';
                const emailLower = String(email).trim().toLowerCase();
                
                if (!emailLower) {
                    return filterVal === 'invalid';
                }
                
                const verification = verifiedEmailResults[emailLower];
                const isValid = (verification !== undefined && verification.valid);
                
                if (filterVal === 'valid') {
                    return isValid;
                } else if (filterVal === 'invalid') {
                    return !isValid;
                }
                return true;
            });
        }

        renderContactsTable(filtered);
    };

    if (contactsSearch) {
        contactsSearch.addEventListener('input', applyContactsSearch);
    }

    const contactsEmailFilter = document.getElementById('contacts-email-filter');
    if (contactsEmailFilter) {
        contactsEmailFilter.addEventListener('change', applyContactsSearch);
    }

    if (btnRefreshContacts) {
        btnRefreshContacts.addEventListener('click', () => {
            if (contactsSearch) contactsSearch.value = '';
            if (contactsEmailFilter) contactsEmailFilter.value = 'all';
            loadContacts();
        });
    }

    if (btnVerifyContacts) {
        btnVerifyContacts.addEventListener('click', async () => {
            try {
                btnVerifyContacts.disabled = true;
                const originalHTML = btnVerifyContacts.innerHTML;
                btnVerifyContacts.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Verifying...';

                const response = await fetch('/api/verify-recipient-emails', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' }
                });

                const result = await response.json();
                if (result.success) {
                    // Store results in verifiedEmailResults
                    verifiedEmailResults = {};
                    result.results.forEach(res => {
                        if (res.email) {
                            verifiedEmailResults[res.email.toLowerCase()] = {
                                valid: res.valid,
                                reason: res.reason
                            };
                        }
                    });

                    // Re-render the contacts table
                    renderContactsTable(allContacts);

                    const totalVerified = result.results.length;
                    const validCount = result.results.filter(r => r.valid).length;
                    alert(`Verification complete! Checked ${totalVerified} emails.\nValid: ${validCount}\nInvalid: ${totalVerified - validCount}`);
                } else {
                    alert(`Error verifying emails: ${result.error}`);
                }
            } catch (error) {
                alert(`Network error verifying emails: ${error.message}`);
            } finally {
                btnVerifyContacts.disabled = false;
                btnVerifyContacts.innerHTML = '<i class="fa-solid fa-envelope-circle-check"></i> Verify Emails';
            }
        });
    }

    // --- ADD CONTACT MODAL CONTROLLER ---
    const btnAddContact = document.getElementById('btn-add-contact');
    const modalAddContact = document.getElementById('modal-add-contact');
    const btnCloseAddContact = document.getElementById('btn-close-add-contact');
    const btnCancelAddContact = document.getElementById('btn-cancel-add-contact');
    const formAddContact = document.getElementById('form-add-contact');
    const dynamicContactFields = document.getElementById('dynamic-contact-fields');
    const btnSaveNewContact = document.getElementById('btn-save-new-contact');

    const CONTACT_MODAL_FIELDS = ['Name', 'Company', 'Phone', 'Email'];

    const renderContactModalFields = (container, idPrefix, rowData = {}) => {
        const placeholders = {
            Name: 'Client full name...',
            Company: 'Client company name...',
            Phone: '+91XXXXXXXXXX...',
            Email: 'email@example.com'
        };
        const nodes = CONTACT_MODAL_FIELDS.map(col => {
            const formGroup = document.createElement('div');
            formGroup.className = 'form-group';

            const fieldId = `${idPrefix}-${col.toLowerCase().replace(/\s+/g, '-')}`;
            const label = document.createElement('label');
            label.innerText = col;
            label.htmlFor = fieldId;

            const input = document.createElement('input');
            input.type = col.toLowerCase().includes('email') ? 'email' : 'text';
            input.className = 'form-control';
            input.id = fieldId;
            input.name = col;
            input.placeholder = placeholders[col] || '';
            if (rowData && rowData[col] !== undefined) {
                input.value = rowData[col];
            }

            formGroup.appendChild(label);
            formGroup.appendChild(input);
            return formGroup;
        });
        container.replaceChildren(...nodes);
    };

    const openAddContactModal = () => {
        if (!modalAddContact || !dynamicContactFields) return;
        renderContactModalFields(dynamicContactFields, 'input-contact');
        modalAddContact.style.display = 'flex';
    };

    const closeAddContactModal = () => {
        if (modalAddContact) {
            modalAddContact.style.display = 'none';
        }
    };

    if (btnAddContact) {
        btnAddContact.addEventListener('click', openAddContactModal);
    }
    if (btnCloseAddContact) {
        btnCloseAddContact.addEventListener('click', closeAddContactModal);
    }
    if (btnCancelAddContact) {
        btnCancelAddContact.addEventListener('click', closeAddContactModal);
    }

    if (formAddContact) {
        formAddContact.addEventListener('submit', async (e) => {
            e.preventDefault();
            const formData = new FormData(formAddContact);
            const payload = {};
            formData.forEach((value, key) => {
                payload[key] = value;
            });

            try {
                if (btnSaveNewContact) {
                    btnSaveNewContact.disabled = true;
                    btnSaveNewContact.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Saving...';
                }

                const response = await fetch('/api/contacts', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(payload)
                });
                const result = await response.json();

                if (result.success) {
                    closeAddContactModal();
                    if (contactsSearch) contactsSearch.value = '';
                    await loadContacts();
                } else {
                    alert(`Error adding contact: ${result.error}`);
                }
            } catch (err) {
                alert(`Network error adding contact: ${err.message}`);
            } finally {
                if (btnSaveNewContact) {
                    btnSaveNewContact.disabled = false;
                    btnSaveNewContact.innerHTML = '<i class="fa-solid fa-floppy-disk"></i> Save Contact';
                }
            }
        });
    }

    // --- EXPORT CONTACTS CONTROLLER ---
    const btnExportContacts = document.getElementById('btn-export-contacts');
    if (btnExportContacts) {
        btnExportContacts.addEventListener('click', () => {
            window.location.href = '/api/contacts/export';
        });
    }

    // --- EDIT CONTACT MODAL CONTROLLER ---
    const modalEditContact = document.getElementById('modal-edit-contact');
    const btnCloseEditContact = document.getElementById('btn-close-edit-contact');
    const btnCancelEditContact = document.getElementById('btn-cancel-edit-contact');
    const formEditContact = document.getElementById('form-edit-contact');
    const dynamicEditContactFields = document.getElementById('dynamic-edit-contact-fields');
    const editContactRowIndex = document.getElementById('edit-contact-row-index');
    const btnSaveEditContact = document.getElementById('btn-save-edit-contact');

    const openEditContactModal = (realIdx, rowData) => {
        if (!modalEditContact || !dynamicEditContactFields) return;
        editContactRowIndex.value = realIdx;
        renderContactModalFields(dynamicEditContactFields, 'input-edit-contact', rowData);
        modalEditContact.style.display = 'flex';
    };

    const closeEditContactModal = () => {
        if (modalEditContact) {
            modalEditContact.style.display = 'none';
        }
    };

    if (btnCloseEditContact) btnCloseEditContact.addEventListener('click', closeEditContactModal);
    if (btnCancelEditContact) btnCancelEditContact.addEventListener('click', closeEditContactModal);

    if (formEditContact) {
        formEditContact.addEventListener('submit', async (e) => {
            e.preventDefault();
            const realIdx = editContactRowIndex.value;
            const formData = new FormData(formEditContact);
            const payload = {};
            formData.forEach((value, key) => {
                if (key !== 'row_index') payload[key] = value;
            });

            try {
                if (btnSaveEditContact) {
                    btnSaveEditContact.disabled = true;
                    btnSaveEditContact.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Updating...';
                }

                const response = await fetch(`/api/contacts/${realIdx}`, {
                    method: 'PUT',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(payload)
                });
                const result = await response.json();

                if (result.success) {
                    closeEditContactModal();
                    await loadContacts();
                } else {
                    alert(`Error updating contact: ${result.error}`);
                }
            } catch (err) {
                alert(`Network error updating contact: ${err.message}`);
            } finally {
                if (btnSaveEditContact) {
                    btnSaveEditContact.disabled = false;
                    btnSaveEditContact.innerHTML = '<i class="fa-solid fa-floppy-disk"></i> Update Contact';
                }
            }
        });
    }

    // --- VARIABLE CHIPS & LIVE PREVIEW CONTROLLER ---
    const chipButtons = document.querySelectorAll('.chip-tag');
    const previewWaBody = document.getElementById('preview-wa-body');
    const previewEmailBody = document.getElementById('preview-email-body');

    chipButtons.forEach(chip => {
        chip.addEventListener('click', () => {
            const container = chip.closest('.variable-chips-container');
            if (!container) return;
            const targetId = container.getAttribute('data-target');
            const targetTextarea = document.getElementById(targetId);
            if (!targetTextarea) return;

            const tagToInsert = chip.getAttribute('data-tag');
            const start = targetTextarea.selectionStart || targetTextarea.value.length;
            const end = targetTextarea.selectionEnd || targetTextarea.value.length;
            const val = targetTextarea.value;

            targetTextarea.value = val.substring(0, start) + tagToInsert + val.substring(end);
            targetTextarea.focus();
            targetTextarea.selectionStart = targetTextarea.selectionEnd = start + tagToInsert.length;

            // Trigger input event to update live preview
            targetTextarea.dispatchEvent(new Event('input'));
        });
    });

    const updateLivePreview = () => {
        const sampleContact = (allContacts && allContacts.length > 0)
            ? allContacts[0]
            : { Name: 'John Doe', Company: 'Acme Corp', Email: 'john@example.com', Phone: '+919876543210' };

        const renderText = (templateText) => {
            if (!templateText) return '<em>No message content...</em>';
            let res = escapeHtml(templateText);
            Object.keys(sampleContact).forEach(key => {
                const val = escapeHtml(sampleContact[key] || '');
                res = res.replace(new RegExp(`\\{${key}\\}`, 'gi'), val);
            });
            return res;
        };

        if (previewWaBody && txtWaTemplate) {
            previewWaBody.innerHTML = renderText(txtWaTemplate.value);
        }
        if (previewEmailBody && txtEmailTemplate) {
            let emailContent = renderText(txtEmailTemplate.value);
            if (txtEmailSubject && txtEmailSubject.value) {
                const subjRendered = renderText(txtEmailSubject.value);
                emailContent = `<strong>Subject: ${subjRendered}</strong><br><hr style="border:0;border-top:1px solid rgba(255,255,255,0.1);margin:8px 0;"><br>` + emailContent;
            }
            previewEmailBody.innerHTML = emailContent;
        }
    };

    if (txtWaTemplate) txtWaTemplate.addEventListener('input', updateLivePreview);
    if (txtEmailTemplate) txtEmailTemplate.addEventListener('input', updateLivePreview);
    if (txtEmailSubject) txtEmailSubject.addEventListener('input', updateLivePreview);
    if (txtEmailCc) txtEmailCc.addEventListener('input', updateLivePreview);

    // --- AUTH & MAIL HISTORY TRACKER CONTROLLER ---
    const fetchUserInfo = async () => {
        try {
            const res = await fetch('/api/user_info');
            const data = await res.json();
            const userDisp = document.getElementById('user-display-name');
            if (userDisp) {
                userDisp.innerText = data.logged_in ? data.username : 'Account';
            }
        } catch (e) {
            console.error("Failed to fetch user info", e);
        }
    };

    const loadMailHistory = async () => {
        const historyTbody = document.getElementById('history-table-body');
        if (!historyTbody) return;
        try {
            historyTbody.innerHTML = `<tr><td colspan="8" style="text-align: center; padding: 20px; color: #94a3b8;"><i class="fa-solid fa-spinner fa-spin"></i> Loading sent history...</td></tr>`;
            const res = await fetch('/api/mail_history');
            const data = await res.json();
            if (data.success && data.emails) {
                if (data.emails.length === 0) {
                    historyTbody.innerHTML = `<tr><td colspan="8" style="text-align: center; padding: 20px; color: #94a3b8;">No sent emails logged for this account yet.</td></tr>`;
                    return;
                }
                historyTbody.innerHTML = data.emails.map(item => {
                    const dt = item.timestamp ? new Date(item.timestamp).toLocaleString() : '-';
                    const statusBadge = item.status === 'success'
                        ? `<span style="background:rgba(34,197,94,0.15); color:#86efac; padding:3px 8px; border-radius:12px; font-size:0.8rem; font-weight:600;"><i class="fa-solid fa-check"></i> Success</span>`
                        : `<span style="background:rgba(239,68,68,0.15); color:#fca5a5; padding:3px 8px; border-radius:12px; font-size:0.8rem; font-weight:600;" title="${escapeHtml(item.error_message || '')}"><i class="fa-solid fa-triangle-exclamation"></i> Failed</span>`;
                    return `
                        <tr style="border-bottom: 1px solid rgba(255,255,255,0.05);">
                            <td style="padding: 12px; font-size: 0.85rem; color:#cbd5e1;">${escapeHtml(dt)}</td>
                            <td style="padding: 12px; font-weight:600; color:#c084fc;">${escapeHtml(item.username || '-')}</td>
                            <td style="padding: 12px; font-size: 0.85rem; color:#94a3b8;">${escapeHtml(item.sender_email || '-')}</td>
                            <td style="padding: 12px; font-weight:500;">${escapeHtml(item.recipient_name || '-')}</td>
                            <td style="padding: 12px; color:#cbd5e1;">${escapeHtml(item.recipient_company || '-')}</td>
                            <td style="padding: 12px; font-size: 0.85rem; color:#818cf8;">${escapeHtml(item.recipient_email || '-')}</td>
                            <td style="padding: 12px; font-size: 0.85rem; max-width: 200px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;">${escapeHtml(item.subject || '-')}</td>
                            <td style="padding: 12px;">${statusBadge}</td>
                        </tr>
                    `;
                }).join('');
            } else {
                historyTbody.innerHTML = `<tr><td colspan="8" style="text-align: center; padding: 20px; color: #fca5a5;">Failed to load sent history.</td></tr>`;
            }
        } catch (e) {
            historyTbody.innerHTML = `<tr><td colspan="8" style="text-align: center; padding: 20px; color: #fca5a5;">Error loading tracking data.</td></tr>`;
        }
    };

    const btnRefreshHist = document.getElementById('btn-refresh-history');
    if (btnRefreshHist) {
        btnRefreshHist.addEventListener('click', loadMailHistory);
    }

    const btnExportHist = document.getElementById('btn-export-history');
    if (btnExportHist) {
        btnExportHist.addEventListener('click', () => {
            window.location.href = '/api/history/export';
        });
    }

    // --- INITIALIZATION CAMPAIGN ---
    fetchUserInfo();
    loadSettings();
    updateLivePreview();

    // Status polling intervals
    setInterval(fetchStatus, 1000);
    setInterval(fetchLogs, 1000);
});

