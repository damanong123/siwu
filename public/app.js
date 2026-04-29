const API_BASE_URL = 'http://localhost:3000/api';

let currentUser = null;

document.addEventListener('DOMContentLoaded', () => {
    initEventListeners();
    checkSession();
});

function initEventListeners() {
    document.getElementById('login-tab').addEventListener('click', () => {
        switchTab('login');
    });

    document.getElementById('register-tab').addEventListener('click', () => {
        switchTab('register');
    });

    document.getElementById('loginForm').addEventListener('submit', handleLogin);
    document.getElementById('registerForm').addEventListener('submit', handleRegister);

    document.getElementById('logout-btn').addEventListener('click', handleLogout);

    document.getElementById('btn-found-items').addEventListener('click', showFoundItems);
    document.getElementById('btn-lost-items').addEventListener('click', showLostItemsForm);
    document.getElementById('btn-report-found').addEventListener('click', showReportFoundForm);
    document.getElementById('btn-my-items').addEventListener('click', showMyItems);
    document.getElementById('btn-points-shop').addEventListener('click', showPointsShop);
}

function checkSession() {
    const savedUser = localStorage.getItem('currentUser');
    if (savedUser) {
        currentUser = JSON.parse(savedUser);
        showMainContainer();
    }
}

function switchTab(tab) {
    const loginTab = document.getElementById('login-tab');
    const registerTab = document.getElementById('register-tab');
    const loginForm = document.getElementById('login-form');
    const registerForm = document.getElementById('register-form');

    if (tab === 'login') {
        loginTab.classList.add('active');
        registerTab.classList.remove('active');
        loginForm.classList.remove('hidden');
        registerForm.classList.add('hidden');
    } else {
        loginTab.classList.remove('active');
        registerTab.classList.add('active');
        loginForm.classList.add('hidden');
        registerForm.classList.remove('hidden');
    }
}

async function handleLogin(e) {
    e.preventDefault();

    const studentId = document.getElementById('login-studentId').value;
    const password = document.getElementById('login-password').value;

    try {
        const response = await fetch(`${API_BASE_URL}/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ studentId, password })
        });

        const data = await response.json();

        if (response.ok) {
            currentUser = data.user;
            localStorage.setItem('currentUser', JSON.stringify(currentUser));
            showMainContainer();
            showMessage('登录成功！', 'success');
        } else {
            showMessage(data.message, 'error');
        }
    } catch (error) {
        showMessage('连接服务器失败，请检查服务器是否启动', 'error');
    }
}

async function handleRegister(e) {
    e.preventDefault();

    const username = document.getElementById('register-username').value;
    const studentId = document.getElementById('register-studentId').value;
    const password = document.getElementById('register-password').value;

    try {
        const response = await fetch(`${API_BASE_URL}/register`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ username, studentId, password })
        });

        const data = await response.json();

        if (response.ok) {
            showMessage('注册成功！请登录', 'success');
            switchTab('login');
            document.getElementById('login-studentId').value = studentId;
            document.getElementById('registerForm').reset();
        } else {
            showMessage(data.message, 'error');
        }
    } catch (error) {
        showMessage('连接服务器失败，请检查服务器是否启动', 'error');
    }
}

function handleLogout() {
    currentUser = null;
    localStorage.removeItem('currentUser');
    showAuthContainer();
    showMessage('已退出登录', 'info');
}

function showAuthContainer() {
    document.getElementById('auth-container').classList.remove('hidden');
    document.getElementById('main-container').classList.add('hidden');
}

function showMainContainer() {
    document.getElementById('auth-container').classList.add('hidden');
    document.getElementById('main-container').classList.remove('hidden');

    updateUserInfo();
    showWelcomeMessage();
}

function updateUserInfo() {
    if (currentUser) {
        document.getElementById('user-name').textContent = currentUser.username;
        document.getElementById('user-studentId').textContent = `(${currentUser.studentId})`;
        document.getElementById('user-points').textContent = currentUser.points;
        document.getElementById('user-wallet').textContent = currentUser.wallet;
    }
}

function showWelcomeMessage() {
    const contentArea = document.getElementById('content-area');
    contentArea.innerHTML = `
        <div class="welcome-message">
            <h2>欢迎回来，${currentUser.username}！</h2>
            <p>请选择上方功能按钮开始使用</p>
        </div>
    `;
}

async function showFoundItems() {
    const contentArea = document.getElementById('content-area');

    try {
        const response = await fetch(`${API_BASE_URL}/items?type=found&status=available`);
        const items = await response.json();

        let html = '<h2>待认领物品</h2><br>';

        if (items.length === 0) {
            html += '<p>暂无待认领物品</p>';
        } else {
            html += '<div class="items-grid">';
            items.forEach(item => {
                html += createItemCard(item, 'found');
            });
            html += '</div>';
        }

        contentArea.innerHTML = html;

        attachItemEventListeners();
    } catch (error) {
        showMessage('获取物品列表失败', 'error');
    }
}

async function showLostItemsForm() {
    const contentArea = document.getElementById('content-area');

    contentArea.innerHTML = `
        <div class="form-section">
            <h2>发布寻物启事</h2>
            <form id="lostItemForm">
                <div class="form-group">
                    <label for="lost-item-name">物品名称</label>
                    <input type="text" id="lost-item-name" required>
                </div>
                <div class="form-group">
                    <label for="lost-item-description">物品描述</label>
                    <textarea id="lost-item-description" required></textarea>
                </div>
                <div class="form-group">
                    <label for="lost-item-location">丢失地点</label>
                    <input type="text" id="lost-item-location" required>
                </div>
                <button type="submit" class="btn btn-primary">发布寻物启事</button>
            </form>
        </div>
    `;

    document.getElementById('lostItemForm').addEventListener('submit', async (e) => {
        e.preventDefault();

        const name = document.getElementById('lost-item-name').value;
        const description = document.getElementById('lost-item-description').value;
        const location = document.getElementById('lost-item-location').value;

        try {
            const response = await fetch(`${API_BASE_URL}/items/lost`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    name,
                    description,
                    location,
                    ownerId: currentUser.id,
                    ownerName: currentUser.username,
                    ownerStudentId: currentUser.studentId
                })
            });

            const data = await response.json();

            if (response.ok) {
                showMessage('寻物启事发布成功！', 'success');
                e.target.reset();
            } else {
                showMessage(data.message, 'error');
            }
        } catch (error) {
            showMessage('发布失败，请检查服务器连接', 'error');
        }
    });
}

async function showReportFoundForm() {
    const contentArea = document.getElementById('content-area');

    contentArea.innerHTML = `
        <div class="form-section">
            <h2>登记捡到物品</h2>
            <form id="foundItemForm">
                <div class="form-group">
                    <label for="found-item-name">物品名称</label>
                    <input type="text" id="found-item-name" required>
                </div>
                <div class="form-group">
                    <label for="found-item-description">物品描述</label>
                    <textarea id="found-item-description" required></textarea>
                </div>
                <div class="form-group">
                    <label for="found-item-location">捡到地点</label>
                    <input type="text" id="found-item-location" required>
                </div>
                <button type="submit" class="btn btn-primary">登记物品（获得5积分）</button>
            </form>
        </div>
    `;

    document.getElementById('foundItemForm').addEventListener('submit', async (e) => {
        e.preventDefault();

        const name = document.getElementById('found-item-name').value;
        const description = document.getElementById('found-item-description').value;
        const location = document.getElementById('found-item-location').value;

        try {
            const response = await fetch(`${API_BASE_URL}/items/found`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    name,
                    description,
                    location,
                    finderId: currentUser.id,
                    finderName: currentUser.username,
                    finderStudentId: currentUser.studentId
                })
            });

            const data = await response.json();

            if (response.ok) {
                currentUser.points = data.newPoints;
                localStorage.setItem('currentUser', JSON.stringify(currentUser));
                updateUserInfo();
                showMessage('物品登记成功！获得5积分', 'success');
                e.target.reset();
            } else {
                showMessage(data.message, 'error');
            }
        } catch (error) {
            showMessage('登记失败，请检查服务器连接', 'error');
        }
    });
}

async function showMyItems() {
    const contentArea = document.getElementById('content-area');

    try {
        const response = await fetch(`${API_BASE_URL}/users/${currentUser.id}/items`);
        const items = await response.json();

        let html = '<h2>我的物品</h2><br>';

        if (items.length === 0) {
            html += '<p>暂无相关物品记录</p>';
        } else {
            html += '<div class="items-grid">';
            items.forEach(item => {
                html += createItemCard(item, item.type === 'found' ? 'my-found' : 'my-lost');
            });
            html += '</div>';
        }

        contentArea.innerHTML = html;

        attachItemEventListeners();
    } catch (error) {
        showMessage('获取物品列表失败', 'error');
    }
}

async function showPointsShop() {
    const contentArea = document.getElementById('content-area');

    try {
        const response = await fetch(`${API_BASE_URL}/points-shop`);
        const items = await response.json();

        let html = `
            <h2>积分商城</h2>
            <p>当前积分：<strong>${currentUser.points}</strong></p>
            <br>
        `;

        if (items.length === 0) {
            html += '<p>商城暂无商品</p>';
        } else {
            html += '<div class="shop-grid">';
            items.forEach(item => {
                html += `
                    <div class="shop-item">
                        <h3>${item.name}</h3>
                        <p>${item.description}</p>
                        <p class="points">${item.points} 积分</p>
                        <p class="stock">库存：${item.stock} 件</p>
                        <button 
                            class="btn btn-primary exchange-btn" 
                            data-item-id="${item.id}"
                            ${currentUser.points < item.points || item.stock <= 0 ? 'disabled' : ''}
                        >
                            兑换
                        </button>
                    </div>
                `;
            });
            html += '</div>';
        }

        contentArea.innerHTML = html;

        document.querySelectorAll('.exchange-btn').forEach(btn => {
            btn.addEventListener('click', async () => {
                const itemId = parseInt(btn.dataset.itemId);

                try {
                    const response = await fetch(`${API_BASE_URL}/points-shop/exchange`, {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({
                            userId: currentUser.id,
                            itemId
                        })
                    });

                    const data = await response.json();

                    if (response.ok) {
                        currentUser.points = data.newPoints;
                        localStorage.setItem('currentUser', JSON.stringify(currentUser));
                        updateUserInfo();
                        showMessage('兑换成功！', 'success');
                        showPointsShop();
                    } else {
                        showMessage(data.message, 'error');
                    }
                } catch (error) {
                    showMessage('兑换失败，请检查服务器连接', 'error');
                }
            });
        });
    } catch (error) {
        showMessage('获取商城商品失败', 'error');
    }
}

function createItemCard(item, type) {
    let html = `
        <div class="item-card" data-item-id="${item.id}">
            <h3>${item.name}</h3>
            <span class="item-type ${item.type}">${item.type === 'found' ? '招领' : '寻物'}</span>
            <span class="item-status ${item.status}">${getStatusText(item.status)}</span>
            <p><strong>描述：</strong>${item.description}</p>
            <p><strong>地点：</strong>${item.location}</p>
            <p><strong>发布时间：</strong>${item.createdAt}</p>
    `;

    if (item.type === 'found') {
        html += `<p><strong>捡到者：</strong>${item.finderName} (${item.finderStudentId})</p>`;

        if (item.status === 'claimed') {
            html += `<p><strong>认领者：</strong>${item.ownerName} (${item.ownerStudentId})</p>`;
            html += `<p><strong>认领证明：</strong>${item.claimProof}</p>`;

            if (item.ownerId === currentUser.id) {
                html += `
                    <div class="item-actions">
                        <button class="btn btn-primary reward-btn" data-item-id="${item.id}">
                            打赏捡到者
                        </button>
                    </div>
                `;
            }
        } else if (item.status === 'available' && item.finderId !== currentUser.id) {
            html += `
                <div class="item-actions">
                    <button class="btn btn-primary claim-btn" data-item-id="${item.id}">
                        认领物品
                    </button>
                </div>
            `;
        }
    } else {
        html += `<p><strong>失主：</strong>${item.ownerName} (${item.ownerStudentId})</p>`;
    }

    html += '</div>';
    return html;
}

function getStatusText(status) {
    const statusMap = {
        'available': '待认领',
        'claimed': '已认领',
        'looking': '寻找中'
    };
    return statusMap[status] || status;
}

function attachItemEventListeners() {
    document.querySelectorAll('.claim-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            const itemId = parseInt(btn.dataset.itemId);
            showClaimModal(itemId);
        });
    });

    document.querySelectorAll('.reward-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            const itemId = parseInt(btn.dataset.itemId);
            showRewardModal(itemId);
        });
    });
}

function showClaimModal(itemId) {
    const modal = document.createElement('div');
    modal.className = 'modal';
    modal.innerHTML = `
        <div class="modal-content" style="position: relative;">
            <button class="close-btn">&times;</button>
            <h2>认领物品</h2>
            <form id="claimForm">
                <div class="form-group">
                    <label for="claim-proof">请提供物品证明（描述物品特征）</label>
                    <textarea id="claim-proof" required placeholder="例如：钱包内有身份证，名字是张三..."></textarea>
                </div>
                <button type="submit" class="btn btn-primary">确认认领</button>
            </form>
        </div>
    `;

    document.body.appendChild(modal);

    modal.querySelector('.close-btn').addEventListener('click', () => {
        modal.remove();
    });

    modal.addEventListener('click', (e) => {
        if (e.target === modal) {
            modal.remove();
        }
    });

    modal.querySelector('#claimForm').addEventListener('submit', async (e) => {
        e.preventDefault();

        const claimProof = document.getElementById('claim-proof').value;

        try {
            const response = await fetch(`${API_BASE_URL}/items/${itemId}/claim`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    ownerId: currentUser.id,
                    ownerName: currentUser.username,
                    ownerStudentId: currentUser.studentId,
                    claimProof
                })
            });

            const data = await response.json();

            if (response.ok) {
                showMessage('认领成功！', 'success');
                modal.remove();
                showFoundItems();
            } else {
                showMessage(data.message, 'error');
            }
        } catch (error) {
            showMessage('认领失败，请检查服务器连接', 'error');
        }
    });
}

async function showRewardModal(itemId) {
    try {
        const response = await fetch(`${API_BASE_URL}/items/${itemId}`);
        const item = await response.json();

        if (!response.ok) {
            showMessage('获取物品信息失败', 'error');
            return;
        }

        const modal = document.createElement('div');
        modal.className = 'modal';
        modal.innerHTML = `
            <div class="modal-content" style="position: relative;">
                <button class="close-btn">&times;</button>
                <h2>打赏捡到者</h2>
                <p><strong>捡到者：</strong>${item.finderName} (${item.finderStudentId})</p>
                <p><strong>物品：</strong>${item.name}</p>
                <form id="rewardForm">
                    <div class="form-group">
                        <label for="reward-amount">打赏金额（元）</label>
                        <input type="number" id="reward-amount" min="1" step="1" required placeholder="请输入打赏金额">
                    </div>
                    <button type="submit" class="btn btn-primary">确认打赏</button>
                </form>
            </div>
        `;

        document.body.appendChild(modal);

        modal.querySelector('.close-btn').addEventListener('click', () => {
            modal.remove();
        });

        modal.addEventListener('click', (e) => {
            if (e.target === modal) {
                modal.remove();
            }
        });

        modal.querySelector('#rewardForm').addEventListener('submit', async (e) => {
            e.preventDefault();

            const amount = parseFloat(document.getElementById('reward-amount').value);

            try {
                const response = await fetch(`${API_BASE_URL}/rewards`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        fromUserId: currentUser.id,
                        fromUserName: currentUser.username,
                        toUserId: item.finderId,
                        toUserName: item.finderName,
                        itemId,
                        amount
                    })
                });

                const data = await response.json();

                if (response.ok) {
                    showMessage(`打赏成功！${amount}元已发送给 ${item.finderName}`, 'success');
                    modal.remove();
                    showMyItems();
                } else {
                    showMessage(data.message, 'error');
                }
            } catch (error) {
                showMessage('打赏失败，请检查服务器连接', 'error');
            }
        });
    } catch (error) {
        showMessage('获取物品信息失败', 'error');
    }
}

function showMessage(message, type) {
    const container = document.getElementById('message-container');
    container.classList.remove('hidden');

    const messageEl = document.createElement('div');
    messageEl.className = `message ${type}`;
    messageEl.textContent = message;

    container.appendChild(messageEl);

    setTimeout(() => {
        messageEl.style.animation = 'slideIn 0.3s ease reverse';
        setTimeout(() => {
            messageEl.remove();
            if (container.children.length === 0) {
                container.classList.add('hidden');
            }
        }, 300);
    }, 3000);
}