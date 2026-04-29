const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = 3000;

app.use(cors());
app.use(bodyParser.json());
app.use(express.static('public'));

const DATA_DIR = path.join(__dirname, 'data');

if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

const USERS_FILE = path.join(DATA_DIR, 'users.json');
const ITEMS_FILE = path.join(DATA_DIR, 'items.json');
const REWARDS_FILE = path.join(DATA_DIR, 'rewards.json');
const POINTS_SHOP_FILE = path.join(DATA_DIR, 'points_shop.json');
const REWARD_HISTORY_FILE = path.join(DATA_DIR, 'reward_history.json');
const RECHARGE_HISTORY_FILE = path.join(DATA_DIR, 'recharge_history.json');

function initializeDataFiles() {
  if (!fs.existsSync(USERS_FILE)) {
    fs.writeFileSync(USERS_FILE, JSON.stringify([
      { id: 1, username: '张三', password: '123456', studentId: '2021001', points: 15, wallet: 0 },
      { id: 2, username: '李四', password: '123456', studentId: '2021002', points: 0, wallet: 0 },
      { id: 3, username: '王五', password: '123456', studentId: '2021003', points: 5, wallet: 0 }
    ], null, 2));
  }

  if (!fs.existsSync(ITEMS_FILE)) {
    fs.writeFileSync(ITEMS_FILE, JSON.stringify([
      {
        id: 1,
        name: '黑色钱包',
        description: '一个黑色皮质钱包，内有身份证和少量现金',
        type: 'found',
        finderId: 1,
        finderName: '张三',
        finderStudentId: '2021001',
        status: 'available',
        createdAt: '2026-04-20',
        location: '图书馆二楼自习室',
        ownerId: null,
        ownerName: null,
        ownerStudentId: null,
        claimProof: null,
        claimedAt: null
      },
      {
        id: 2,
        name: '白色耳机',
        description: 'AirPods Pro，白色，略有使用痕迹',
        type: 'found',
        finderId: 3,
        finderName: '王五',
        finderStudentId: '2021003',
        status: 'available',
        createdAt: '2026-04-25',
        location: '食堂三楼',
        ownerId: null,
        ownerName: null,
        ownerStudentId: null,
        claimProof: null,
        claimedAt: null
      },
      {
        id: 3,
        name: '蓝色水杯',
        description: '蓝色不锈钢保温杯，上面有卡通贴纸',
        type: 'lost',
        ownerId: 2,
        ownerName: '李四',
        ownerStudentId: '2021002',
        status: 'looking',
        createdAt: '2026-04-28',
        location: '教学楼A区',
        finderId: null,
        finderName: null,
        finderStudentId: null
      }
    ], null, 2));
  }

  if (!fs.existsSync(POINTS_SHOP_FILE)) {
    fs.writeFileSync(POINTS_SHOP_FILE, JSON.stringify([
      {
        id: 1,
        name: '精美笔记本',
        description: 'A5大小，彩色封面，100页',
        points: 10,
        stock: 10,
        image: 'https://trae-api-cn.mchost.guru/api/ide/v1/text_to_image?prompt=notebook&image_size=square'
      },
      {
        id: 2,
        name: '卡通钥匙扣',
        description: '可爱卡通造型，多种款式随机',
        points: 10,
        stock: 15,
        image: 'https://trae-api-cn.mchost.guru/api/ide/v1/text_to_image?prompt=keychain&image_size=square'
      }
    ], null, 2));
  }

  if (!fs.existsSync(REWARD_HISTORY_FILE)) {
    fs.writeFileSync(REWARD_HISTORY_FILE, JSON.stringify([], null, 2));
  }

  if (!fs.existsSync(RECHARGE_HISTORY_FILE)) {
    fs.writeFileSync(RECHARGE_HISTORY_FILE, JSON.stringify([], null, 2));
  }
}

initializeDataFiles();

function readData(filePath) {
  try {
    const data = fs.readFileSync(filePath, 'utf8');
    return JSON.parse(data);
  } catch (error) {
    return [];
  }
}

function writeData(filePath, data) {
  fs.writeFileSync(filePath, JSON.stringify(data, null, 2));
}

function getNextId(data) {
  if (data.length === 0) return 1;
  return Math.max(...data.map(item => item.id)) + 1;
}

app.post('/api/register', (req, res) => {
  const { username, password, studentId } = req.body;
  const users = readData(USERS_FILE);

  if (users.find(u => u.studentId === studentId)) {
    return res.status(400).json({ message: '该学号已注册' });
  }

  if (users.find(u => u.username === username)) {
    return res.status(400).json({ message: '用户名已存在' });
  }

  const newUser = {
    id: getNextId(users),
    username,
    password,
    studentId,
    points: 0,
    wallet: 0
  };

  users.push(newUser);
  writeData(USERS_FILE, users);

  res.status(201).json({
    message: '注册成功',
    user: {
      id: newUser.id,
      username: newUser.username,
      studentId: newUser.studentId,
      points: newUser.points,
      wallet: newUser.wallet
    }
  });
});

app.post('/api/login', (req, res) => {
  const { studentId, password } = req.body;
  const users = readData(USERS_FILE);

  const user = users.find(u => u.studentId === studentId && u.password === password);

  if (!user) {
    return res.status(401).json({ message: '学号或密码错误' });
  }

  res.json({
    message: '登录成功',
    user: {
      id: user.id,
      username: user.username,
      studentId: user.studentId,
      points: user.points,
      wallet: user.wallet
    }
  });
});

app.get('/api/items', (req, res) => {
  const { type, status } = req.query;
  let items = readData(ITEMS_FILE);

  if (type) {
    items = items.filter(item => item.type === type);
  }

  if (status) {
    items = items.filter(item => item.status === status);
  }

  res.json(items);
});

app.get('/api/items/:id', (req, res) => {
  const items = readData(ITEMS_FILE);
  const item = items.find(i => i.id === parseInt(req.params.id));

  if (!item) {
    return res.status(404).json({ message: '物品不存在' });
  }

  res.json(item);
});

app.post('/api/items/found', (req, res) => {
  const { name, description, location, finderId, finderName, finderStudentId } = req.body;
  const items = readData(ITEMS_FILE);
  const users = readData(USERS_FILE);

  const newItem = {
    id: getNextId(items),
    name,
    description,
    type: 'found',
    finderId,
    finderName,
    finderStudentId,
    status: 'available',
    createdAt: new Date().toISOString().split('T')[0],
    location,
    ownerId: null,
    ownerName: null,
    ownerStudentId: null,
    claimProof: null,
    claimedAt: null
  };

  items.push(newItem);
  writeData(ITEMS_FILE, items);

  const userIndex = users.findIndex(u => u.id === finderId);
  if (userIndex !== -1) {
    users[userIndex].points += 5;
    writeData(USERS_FILE, users);
  }

  res.status(201).json({
    message: '物品登记成功，获得5积分',
    item: newItem,
    newPoints: userIndex !== -1 ? users[userIndex].points : 0
  });
});

app.post('/api/items/lost', (req, res) => {
  const { name, description, location, ownerId, ownerName, ownerStudentId } = req.body;
  const items = readData(ITEMS_FILE);

  const newItem = {
    id: getNextId(items),
    name,
    description,
    type: 'lost',
    ownerId,
    ownerName,
    ownerStudentId,
    status: 'looking',
    createdAt: new Date().toISOString().split('T')[0],
    location,
    finderId: null,
    finderName: null,
    finderStudentId: null
  };

  items.push(newItem);
  writeData(ITEMS_FILE, items);

  res.status(201).json({
    message: '寻物启事发布成功',
    item: newItem
  });
});

app.post('/api/items/:id/claim', (req, res) => {
  const { ownerId, ownerName, ownerStudentId, claimProof } = req.body;
  const items = readData(ITEMS_FILE);
  const itemIndex = items.findIndex(i => i.id === parseInt(req.params.id));

  if (itemIndex === -1) {
    return res.status(404).json({ message: '物品不存在' });
  }

  const item = items[itemIndex];

  if (item.status !== 'available') {
    return res.status(400).json({ message: '该物品已被认领' });
  }

  items[itemIndex] = {
    ...item,
    ownerId,
    ownerName,
    ownerStudentId,
    claimProof,
    status: 'claimed',
    claimedAt: new Date().toISOString().split('T')[0]
  };

  writeData(ITEMS_FILE, items);

  res.json({
    message: '认领成功',
    item: items[itemIndex]
  });
});

app.post('/api/rewards', (req, res) => {
  const { fromUserId, fromUserName, toUserId, toUserName, itemId, amount } = req.body;
  const users = readData(USERS_FILE);
  const history = readData(REWARD_HISTORY_FILE);

  const fromUserIndex = users.findIndex(u => u.id === fromUserId);
  const toUserIndex = users.findIndex(u => u.id === toUserId);

  if (fromUserIndex === -1 || toUserIndex === -1) {
    return res.status(404).json({ message: '用户不存在' });
  }

  if (users[fromUserIndex].wallet < amount) {
    return res.status(400).json({ message: '余额不足，请先充值' });
  }

  const newReward = {
    id: getNextId(history),
    fromUserId,
    fromUserName,
    toUserId,
    toUserName,
    itemId,
    amount,
    createdAt: new Date().toISOString().split('T')[0]
  };

  history.push(newReward);
  writeData(REWARD_HISTORY_FILE, history);

  users[fromUserIndex].wallet -= amount;
  users[toUserIndex].wallet += amount;
  writeData(USERS_FILE, users);

  res.json({
    message: '打赏成功',
    reward: newReward,
    senderWallet: users[fromUserIndex].wallet,
    receiverWallet: users[toUserIndex].wallet
  });
});

app.post('/api/recharge', (req, res) => {
  const { userId, amount } = req.body;
  const users = readData(USERS_FILE);
  const history = readData(RECHARGE_HISTORY_FILE);

  const userIndex = users.findIndex(u => u.id === userId);

  if (userIndex === -1) {
    return res.status(404).json({ message: '用户不存在' });
  }

  if (amount <= 0) {
    return res.status(400).json({ message: '充值金额必须大于0' });
  }

  const newRecharge = {
    id: getNextId(history),
    userId,
    amount,
    createdAt: new Date().toISOString().split('T')[0]
  };

  history.push(newRecharge);
  writeData(RECHARGE_HISTORY_FILE, history);

  users[userIndex].wallet += amount;
  writeData(USERS_FILE, users);

  res.json({
    message: '充值成功',
    recharge: newRecharge,
    newWallet: users[userIndex].wallet
  });
});

app.get('/api/users/:id/recharge-history', (req, res) => {
  const userId = parseInt(req.params.id);
  const history = readData(RECHARGE_HISTORY_FILE);

  const userHistory = history.filter(r => r.userId === userId);
  res.json(userHistory);
});

app.get('/api/points-shop', (req, res) => {
  const items = readData(POINTS_SHOP_FILE);
  res.json(items);
});

app.post('/api/points-shop/exchange', (req, res) => {
  const { userId, itemId } = req.body;
  const users = readData(USERS_FILE);
  const shopItems = readData(POINTS_SHOP_FILE);

  const userIndex = users.findIndex(u => u.id === userId);
  const shopItemIndex = shopItems.findIndex(i => i.id === itemId);

  if (userIndex === -1 || shopItemIndex === -1) {
    return res.status(404).json({ message: '用户或商品不存在' });
  }

  const user = users[userIndex];
  const shopItem = shopItems[shopItemIndex];

  if (user.points < shopItem.points) {
    return res.status(400).json({ message: '积分不足' });
  }

  if (shopItem.stock <= 0) {
    return res.status(400).json({ message: '库存不足' });
  }

  users[userIndex].points -= shopItem.points;
  shopItems[shopItemIndex].stock -= 1;

  writeData(USERS_FILE, users);
  writeData(POINTS_SHOP_FILE, shopItems);

  res.json({
    message: '兑换成功',
    newPoints: users[userIndex].points,
    newStock: shopItems[shopItemIndex].stock
  });
});

app.get('/api/users/:id', (req, res) => {
  const users = readData(USERS_FILE);
  const user = users.find(u => u.id === parseInt(req.params.id));

  if (!user) {
    return res.status(404).json({ message: '用户不存在' });
  }

  res.json({
    id: user.id,
    username: user.username,
    studentId: user.studentId,
    points: user.points,
    wallet: user.wallet
  });
});

app.get('/api/users/:id/rewards', (req, res) => {
  const userId = parseInt(req.params.id);
  const history = readData(REWARD_HISTORY_FILE);

  const userRewards = history.filter(r => r.toUserId === userId || r.fromUserId === userId);
  res.json(userRewards);
});

app.get('/api/users/:id/items', (req, res) => {
  const userId = parseInt(req.params.id);
  const items = readData(ITEMS_FILE);

  const userItems = items.filter(
    item => item.finderId === userId || item.ownerId === userId
  );
  res.json(userItems);
});

app.listen(PORT, () => {
  console.log(`服务器运行在 http://localhost:${PORT}`);
});