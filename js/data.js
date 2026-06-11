/* ============================================================
 * data.js —— 游戏静态数据：棋盘地块、卡牌、配置
 * 棋盘共 40 格，索引 0~39，从左下角 GO 逆时针排布
 * ============================================================ */

// 地产色组配色（卡通明快配色）
const GROUP_COLORS = {
  brown:  '#8d5524',
  cyan:   '#46c5e0',
  pink:   '#e063b1',
  orange: '#f39c12',
  red:    '#e74c3c',
  yellow: '#f7d325',
  green:  '#27ae60',
  blue:   '#2d6cdf',
  rail:   '#34495e',
  utility:'#7f8c8d'
};

// 地块类型：go / property / rail / utility / chance / chest / tax / jail / gotojail / parking / free
// price 购买价；rent 各等级租金 [无房,1房,2房,3房,4房,旅馆]；house 盖房单价；group 色组
const TILES = [
  { i:0,  type:'go',       name:'起点',     icon:'🏁' },
  { i:1,  type:'property', name:'樱花村',   icon:'🌸', group:'brown',  price:60,  rent:[2,10,30,90,160,250],   house:50 },
  { i:2,  type:'chest',    name:'命运',     icon:'📦' },
  { i:3,  type:'property', name:'枫叶镇',   icon:'🍁', group:'brown',  price:60,  rent:[4,20,60,180,320,450],  house:50 },
  { i:4,  type:'tax',      name:'所得税',   icon:'💸', amount:200 },
  { i:5,  type:'rail',     name:'东方车站', icon:'🚉', group:'rail',   price:200, rent:[25,50,100,200] },
  { i:6,  type:'property', name:'海风港',   icon:'⛵', group:'cyan',   price:100, rent:[6,30,90,270,400,550],  house:50 },
  { i:7,  type:'chance',   name:'机会',     icon:'❓' },
  { i:8,  type:'property', name:'珊瑚湾',   icon:'🐠', group:'cyan',   price:100, rent:[6,30,90,270,400,550],  house:50 },
  { i:9,  type:'property', name:'灯塔角',   icon:'🗼', group:'cyan',   price:120, rent:[8,40,100,300,450,600], house:50 },
  { i:10, type:'jail',     name:'监狱/探监', icon:'🚔' },
  { i:11, type:'property', name:'糖果街',   icon:'🍭', group:'pink',   price:140, rent:[10,50,150,450,625,750], house:100 },
  { i:12, type:'utility',  name:'自来水厂', icon:'💧', group:'utility',price:150 },
  { i:13, type:'property', name:'气球城',   icon:'🎈', group:'pink',   price:140, rent:[10,50,150,450,625,750], house:100 },
  { i:14, type:'property', name:'马戏团',   icon:'🎪', group:'pink',   price:160, rent:[12,60,180,500,700,900], house:100 },
  { i:15, type:'rail',     name:'南方车站', icon:'🚉', group:'rail',   price:200, rent:[25,50,100,200] },
  { i:16, type:'property', name:'晴空塔',   icon:'🏯', group:'orange', price:180, rent:[14,70,200,550,750,950], house:100 },
  { i:17, type:'chest',    name:'命运',     icon:'📦' },
  { i:18, type:'property', name:'霓虹街',   icon:'🌃', group:'orange', price:180, rent:[14,70,200,550,750,950], house:100 },
  { i:19, type:'property', name:'美食城',   icon:'🍜', group:'orange', price:200, rent:[16,80,220,600,800,1000],house:100 },
  { i:20, type:'parking',  name:'免费停车', icon:'🅿️' },
  { i:21, type:'property', name:'电影街',   icon:'🎬', group:'red',    price:220, rent:[18,90,250,700,875,1050],house:150 },
  { i:22, type:'chance',   name:'机会',     icon:'❓' },
  { i:23, type:'property', name:'游乐园',   icon:'🎡', group:'red',    price:220, rent:[18,90,250,700,875,1050],house:150 },
  { i:24, type:'property', name:'摩天轮',   icon:'🎠', group:'red',    price:240, rent:[20,100,300,750,925,1100],house:150 },
  { i:25, type:'rail',     name:'西方车站', icon:'🚉', group:'rail',   price:200, rent:[25,50,100,200] },
  { i:26, type:'property', name:'科技园',   icon:'🛰️', group:'yellow', price:260, rent:[22,110,330,800,975,1150],house:150 },
  { i:27, type:'property', name:'机器人城', icon:'🤖', group:'yellow', price:260, rent:[22,110,330,800,975,1150],house:150 },
  { i:28, type:'utility',  name:'电力公司', icon:'⚡', group:'utility',price:150 },
  { i:29, type:'property', name:'星际站',   icon:'🚀', group:'yellow', price:280, rent:[24,120,360,850,1025,1200],house:150 },
  { i:30, type:'gotojail',  name:'入狱',    icon:'👮' },
  { i:31, type:'property', name:'雪山堡',   icon:'🏔️', group:'green',  price:300, rent:[26,130,390,900,1100,1275],house:200 },
  { i:32, type:'property', name:'极光宫',   icon:'🌌', group:'green',  price:300, rent:[26,130,390,900,1100,1275],house:200 },
  { i:33, type:'chest',    name:'命运',     icon:'📦' },
  { i:34, type:'property', name:'冰晶塔',   icon:'❄️', group:'green',  price:320, rent:[28,150,450,1000,1200,1400],house:200 },
  { i:35, type:'rail',     name:'北方车站', icon:'🚉', group:'rail',   price:200, rent:[25,50,100,200] },
  { i:36, type:'chance',   name:'机会',     icon:'❓' },
  { i:37, type:'property', name:'黄金宫',   icon:'🏛️', group:'blue',   price:350, rent:[35,175,500,1100,1300,1500],house:200 },
  { i:38, type:'tax',      name:'奢侈税',   icon:'💎', amount:100 },
  { i:39, type:'property', name:'天空之城', icon:'🏰', group:'blue',   price:400, rent:[50,200,600,1400,1700,2000],house:200 },
];

// 机会卡
const CHANCE_CARDS = [
  { text:'前进到起点，领取奖励！', action:'move', to:0 },
  { text:'银行分红，获得 ¥50',     action:'money', amount:50 },
  { text:'缴纳超速罚款 ¥30',       action:'money', amount:-30 },
  { text:'前进到「天空之城」',     action:'move', to:39 },
  { text:'被送进监狱！',           action:'gotojail' },
  { text:'后退 3 格',              action:'moverel', step:-3 },
  { text:'中了彩票，获得 ¥150',    action:'money', amount:150 },
  { text:'房屋维修，每栋房付 ¥40', action:'repair', perHouse:40 },
];

// 命运卡
const CHEST_CARDS = [
  { text:'继承遗产，获得 ¥100',    action:'money', amount:100 },
  { text:'医疗费支出 ¥50',         action:'money', amount:-50 },
  { text:'获得「免狱卡」一张',     action:'getoutjail' },
  { text:'生日快乐！每位玩家送你 ¥20', action:'collect', amount:20 },
  { text:'缴纳学费 ¥50',           action:'money', amount:-50 },
  { text:'前进到起点',             action:'move', to:0 },
  { text:'退税，获得 ¥20',         action:'money', amount:20 },
  { text:'被送进监狱！',           action:'gotojail' },
];

// 玩家棋子（卡通形象）
const TOKENS = [
  { emoji:'🎩', color:'#e74c3c', name:'红帽' },
  { emoji:'🐕', color:'#2d6cdf', name:'蓝犬' },
  { emoji:'🚗', color:'#27ae60', name:'绿车' },
  { emoji:'🐈', color:'#f39c12', name:'橙猫' },
];

const CONFIG = {
  startMoney: 1500,
  goReward: 200,
  jailIndex: 10,
  jailFine: 50,
  maxHouses: 5, // 4房+旅馆
};
