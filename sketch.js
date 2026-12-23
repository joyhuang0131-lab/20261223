// 靜修單字大冒險：角色自訂 → 動態島式可拖曳 3D 地圖（防穿模 + 入口踏墊 + 建築說明）→ 雙關卡 + 寧夏夜市補體力 → 校門口結局
const SCENE_CUSTOMIZE = "CUSTOMIZE";
const SCENE_MAP3D = "MAP3D";
const SCENE_CLASSROOM = "CLASSROOM";
const SCENE_MEMORIAL = "MEMORIAL";
const SCENE_NIGHTMARKET = "NIGHTMARKET";
const SCENE_GATE = "GATE";
const PASS_SCORE = 40;

let avatarConfig = { gender: "female", hairIndex: 0 };
const femaleHairs = ["及肩直髮", "雙馬尾", "高馬尾", "波浪長髮", "短鮑伯"];
const maleHairs = ["清爽短髮", "陽光旁分", "中分逗號", "俐落刺蝟", "微捲層次"];

let questionBank = [];
let usedQuestionIds = new Set();
let usedMemorialIds = new Set();
let csvStatus = "內建題庫備援";

let scene = SCENE_CUSTOMIZE;
let fadeAlpha = 0;
let nextScene = null;

// 體力與分數
let hp = 100;
const maxHp = 100;
let score = 0, answeredCount = 0, correctCount = 0;
let memScore = 0, memAnswered = 0, memCorrect = 0;
let endingSuccess = false;
let failReason = "";

// 2D 玩家與提示精靈
let player = { x: 110, y: 470, speed: 3.8, dir: 1, walkPhase: 0, moving: false };
let helperSprite = { active: false, x: 140, y: 380, phase: 0 };

// 紀念館通關出口大門
const memorialExitGate = { x: 855, y: 315, w: 72, h: 135 };

// 靜修教室提問者（各 2 題）
let npcs = [
  { id: 1, name: "林老師", x: 250, y: 185, color: [72, 118, 196], asked: 0, maxAsk: 2 },
  { id: 2, name: "陳老師", x: 540, y: 185, color: [196, 98, 132], asked: 0, maxAsk: 2 },
  { id: 3, name: "Emma", x: 810, y: 260, color: [44, 152, 128], asked: 0, maxAsk: 2 }
];

// 新文化運動紀念館當地解說員（各 2 題）
let memGuides = [
  { id: 1, name: "解說員・陳大哥", x: 225, y: 250, color: [132, 92, 62], asked: 0, maxAsk: 2 },
  { id: 2, name: "解說員・林小姐", x: 480, y: 220, color: [96, 122, 148], asked: 0, maxAsk: 2 },
  { id: 3, name: "解說員・黃伯伯", x: 740, y: 260, color: [112, 86, 118], asked: 0, maxAsk: 2 }
];

// 寧夏夜市美食攤位（補充體力）
let foodStalls = [
  { id: "boba", name: "黑糖珍奶攤", food: "冰涼珍奶", heal: 20, x: 185, y: 260, color: [110, 74, 52], bought: 0, msg: "喝一口珍奶，精神回來了！" },
  { id: "rice", name: "古早味滷肉飯", food: "控肉滷肉飯", heal: 35, x: 395, y: 235, color: [198, 86, 56], bought: 0, msg: "熱騰騰滷肉飯下肚，體力大補！" },
  { id: "taro", name: "芋圓甜湯攤", food: "燒仙草芋圓", heal: 25, x: 605, y: 235, color: [148, 92, 168], bought: 0, msg: "Q彈芋圓甜湯，專注力提升！" },
  { id: "oyster", name: "夜市蚵仔煎", food: "香酥蚵仔煎", heal: 30, x: 805, y: 265, color: [224, 142, 48], bought: 0, msg: "經典夜市小吃，元氣滿點！" }
];
let marketBannerMsg = "靠近攤位按 [空白鍵] 或點「吃美食」補充體力";

const desks = [];
function initDesks() {
  desks.length = 0;
  const cols = [170, 345, 520, 695];
  const rows = [265, 365, 455];
  for (let r = 0; r < rows.length; r++) {
    for (let c = 0; c < cols.length; c++) {
      desks.push({ x: cols[c], y: rows[r], w: 86, h: 36 });
    }
  }
}

let activeQuiz = null;
let particles = [];

// 無版權輕音樂
let audioCtx = null, bgmEnabled = true, bgmTimer = null, bgmStep = 0;
const bgmNotes = [261.63, 329.63, 392.00, 493.88, 440.00, 392.00, 329.63, 293.66];

const fallbackQuestions = [
  { id: "1", word: "persevere", question: "It takes courage to ______ despite repeated failures.", opts: ["persevere", "hesitate", "abandon", "withdraw"], ans: "A", hint: "per-（貫穿）+ severe，指在困境中堅持。" },
  { id: "2", word: "ambiguous", question: "Her reply was too ______; nobody knew what she meant.", opts: ["ambiguous", "explicit", "candid", "transparent"], ans: "A", hint: "ambi-（兩者），指模稜兩可。" },
  { id: "3", word: "mitigate", question: "Planting trees helps ______ the impact of urban heat.", opts: ["mitigate", "aggravate", "provoke", "amplify"], ans: "A", hint: "減輕、緩和負面影響。" },
  { id: "4", word: "eloquent", question: "The student gave an ______ speech that moved the audience.", opts: ["eloquent", "awkward", "verbose", "muffled"], ans: "A", hint: "雄辯的、有說服力的。" },
  { id: "5", word: "pragmatic", question: "We need a ______ plan that fits our limited budget.", opts: ["pragmatic", "utopian", "reckless", "frivolous"], ans: "A", hint: "務實的、重實際效果。" },
  { id: "6", word: "resilient", question: "Teenagers are often more ______ after setbacks than expected.", opts: ["resilient", "fragile", "brittle", "passive"], ans: "A", hint: "有韌性的、能迅速恢復。" },
  { id: "7", word: "concur", question: "Most researchers ______ that sleep improves memory.", opts: ["concur", "dispute", "contradict", "dissent"], ans: "A", hint: "con-（共同）+ cur，意見一致。" },
  { id: "8", word: "frugal", question: "Living a ______ life helped her save enough for college.", opts: ["frugal", "extravagant", "lavish", "wasteful"], ans: "A", hint: "節儉的、不浪費的。" },
  { id: "9", word: "inevitable", question: "With heavy rain, traffic delays became ______.", opts: ["inevitable", "avoidable", "optional", "uncertain"], ans: "A", hint: "不可避免的。" },
  { id: "10", word: "scrutinize", question: "Editors must ______ every source before publishing.", opts: ["scrutinize", "ignore", "overlook", "skim"], ans: "A", hint: "仔細檢查、審視細節。" }
];

const memorialQuestions = [
  { id: "m1", question: "臺灣新文化運動紀念館的前身，在日治時期是什麼機構？", opts: ["臺北北警察署", "臺灣總督府", "臺北帝國大學", "大稻埕火車站"], ans: "A", hint: "位於寧夏路87號，是市定古蹟與當年管轄大稻埕的警政機關。" },
  { id: "m2", question: "現今這棟「臺北北警察署」第二代新廳舍是在哪一年竣工落成？", opts: ["1933年", "1895年", "1945年", "1972年"], ans: "A", hint: "日治昭和8年（1933）4月15日竣工。" },
  { id: "m3", question: "館內最罕見、常讓訪客駐足參觀的歷史拘留空間是什麼形狀？", opts: ["扇形拘留室", "三角形地窖", "八角形高塔", "地下迷宮"], ans: "A", hint: "監視台位於圓心，方便獄警同時監視多間牢房。" },
  { id: "m4", question: "除了扇形拘留室外，館內還保存了哪一項高度僅約 120 公分的神祕設施？", opts: ["水牢", "防空洞", "電報室", "鐘樓"], ans: "A", hint: "成人無法直立也無法坐臥，相傳曾與刑求有關。" },
  { id: "m5", question: "1920至1930年代，知識青年組成哪一個團體舉辦演講、戲劇與發行雜誌？", opts: ["臺灣文化協會", "中華文化總會", "大稻埕商會", "臺北文學社"], ans: "A", hint: "簡稱「文協」，推動大眾啟蒙與新文化運動。" },
  { id: "m6", question: "關於「蔣渭水」與現今寧夏路新館（1933年落成）的關係，何者正確？", opts: ["他1931年已逝世，未曾住過新館", "他曾在此擔任署長", "他曾被關在新館水牢", "他設計了新館建築"], ans: "A", hint: "他曾被監禁在「舊」臺北北警察署，而不是1933年的新館。" },
  { id: "m7", question: "紀念館建築外觀最具特色的牆面工藝與造型為何？", opts: ["抓紋面磚與圓弧街角", "全玻璃帷幕", "閩南燕尾紅瓦", "純木造茅草屋頂"], ans: "A", hint: "位於寧夏路與錦西街口，呈現流線型轉角。" },
  { id: "m8", question: "臺灣新文化運動紀念館位於臺北市哪一個行政區？", opts: ["大同區（寧夏路87號）", "中正區", "萬華區", "信義區"], ans: "A", hint: "緊鄰寧夏夜市與大稻埕街區。" },
  { id: "m9", question: "常設展「黃金年代的光與影」主要聚焦在哪一段臺灣歷史時期？", opts: ["1920年代", "1860年代", "1960年代", "1990年代"], ans: "A", hint: "被稱為臺灣文化自覺與新思潮蓬勃發展的年代。" },
  { id: "m10", question: "目前參觀臺灣新文化運動紀念館常設展的門票與休館時間為何？", opts: ["免費參觀，每週一休館", "門票 200 元，天天開放", "免費參觀，每週五休館", "僅限團體預約收費"], ans: "A", hint: "週二至週日 09:30–17:30 免費開放。" }
];

// Three.js 3D 地圖 + 動態島式滑鼠拖曳視角 + 雙腿動畫 + 防穿模 + 入口踏墊
let tScene, tCamera, tRenderer, tPlayerGroup, tLegL, tLegR;
let map3DReady = false;
let mapPlayerPos = { x: 0, z: 18 };
let mapTouchMove = { x: 0, z: 0 };
let nearbyBuilding = null;
let atEntranceBuilding = null;
let camYaw = 0;
let camPitch = 0.56;
let isDragging3D = false;
let lastPointerX = 0, lastPointerY = 0;

// 每座建築皆有：碰撞箱（box: minX, maxX, minZ, maxZ）、入口踏墊（door: x, z, r）、說明文字、目標場景
const buildings = [
  {
    id: "school",
    name: "靜修中學",
    desc: "天主教靜修高級中學，擁有紅白歐風校舍與鐘樓。請從南側校門入口進入英文教室闖關。",
    x: 0, z: -28,
    box: { minX: -11.5, maxX: 11.5, minZ: -33, maxZ: -23.2 },
    door: { x: 0, z: -21.2, r: 3.4 },
    targetScene: SCENE_CLASSROOM,
    actionText: "進入靜修教室闖關"
  },
  {
    id: "memorial",
    name: "臺灣新文化運動紀念館",
    desc: "前身為 1933 年落成的臺北北警察署，具圓弧街角與扇形拘留室。請從東側入口進入聽解說闖關。",
    x: -24, z: -6,
    box: { minX: -31.8, maxX: -16.5, minZ: -11.2, maxZ: -0.8 },
    door: { x: -14.2, z: -4.2, r: 3.4 },
    targetScene: SCENE_MEMORIAL,
    actionText: "進入紀念館歷史闖關"
  },
  {
    id: "nightmarket",
    name: "寧夏觀光夜市",
    desc: "大同區知名美食街，匯集滷肉飯、珍奶與蚵仔煎。請從南側牌樓入口進入補充體力。",
    x: 24, z: -4,
    box: { minX: 18.2, maxX: 29.8, minZ: -14.5, maxZ: 0.2 },
    door: { x: 24, z: 2.2, r: 3.4 },
    targetScene: SCENE_NIGHTMARKET,
    actionText: "進入寧夏夜市補體力"
  },
  {
    id: "temple",
    name: "陳德星堂",
    desc: "大稻埕歷史宗祠建築，以燕尾紅瓦與傳統木構聞名（純參觀地標，無闖關入口）。",
    x: 22, z: 22,
    box: { minX: 15.8, maxX: 28.2, minZ: 17.5, maxZ: 26.5 },
    door: { x: 22, z: 28.4, r: 2.6 },
    targetScene: null,
    actionText: ""
  },
  {
    id: "teahouse",
    name: "新芳春茶行",
    desc: "日治時期大稻埕茶商洋樓古蹟，見證臺灣茶業外銷歷史（純參觀地標，無闖關入口）。",
    x: -22, z: 20,
    box: { minX: -27.8, maxX: -16.2, minZ: 15.6, maxZ: 24.4 },
    door: { x: -22, z: 26.2, r: 2.6 },
    targetScene: null,
    actionText: ""
  },
  {
    id: "circle",
    name: "建成圓環",
    desc: "大同區重要環狀地標與綠意廣場，串聯寧夏路與南京西路商圈（純參觀地標）。",
    x: 0, z: 36,
    box: { minX: -6.8, maxX: 6.8, minZ: 29.2, maxZ: 42.8 },
    door: { x: 0, z: 27.2, r: 2.6 },
    targetScene: null,
    actionText: ""
  }
];

function setup() {
  createCanvas(min(windowWidth, 960), min(windowHeight, 620));
  questionBank = fallbackQuestions.slice();
  initDesks();
  textAlign(LEFT, TOP);
  loadExternalCSV();
  bind3DOrbitPointerEvents();
}

function bind3DOrbitPointerEvents() {
  window.addEventListener("pointerdown", (e) => {
    if (scene !== SCENE_MAP3D) return;
    if (e.clientY < 130 || (e.clientX < 320 && e.clientY > 500)) return;
    isDragging3D = true;
    lastPointerX = e.clientX;
    lastPointerY = e.clientY;
  });
  window.addEventListener("pointermove", (e) => {
    if (!isDragging3D || scene !== SCENE_MAP3D) return;
    const dx = e.clientX - lastPointerX;
    const dy = e.clientY - lastPointerY;
    lastPointerX = e.clientX;
    lastPointerY = e.clientY;
    camYaw -= dx * 0.0085;
    camPitch = constrain(camPitch + dy * 0.005, 0.25, 1.15);
  });
  window.addEventListener("pointerup", () => { isDragging3D = false; });
}

function loadExternalCSV() {
  loadTable(
    "data/questions.csv", "csv", "header",
    (table) => {
      const parsed = [];
      for (let r = 0; r < table.getRowCount(); r++) {
        const row = table.getRow(r);
        const qText = (row.getString("question") || "").trim();
        if (!qText) continue;
        parsed.push({
          id: (row.getString("id") || String(r + 1)).trim(),
          word: (row.getString("word") || "").trim(),
          question: qText,
          opts: [row.getString("optA") || "", row.getString("optB") || "", row.getString("optC") || "", row.getString("optD") || ""],
          ans: (row.getString("answer") || "A").trim().toUpperCase(),
          hint: row.getString("hint") || "留意詞性與前後語氣。"
        });
      }
      if (parsed.length >= 10) { questionBank = parsed; csvStatus = `已載入 CSV (${parsed.length} 題)`; }
    },
    () => { csvStatus = "使用內建題庫（CSV 未載入）"; }
  );
}

function windowResized() {
  resizeCanvas(min(windowWidth, 960), min(windowHeight, 620));
  if (tRenderer && tCamera) {
    tCamera.aspect = windowWidth / windowHeight;
    tCamera.updateProjectionMatrix();
    tRenderer.setSize(windowWidth, windowHeight);
  }
}

function draw() {
  clear();
  scale(width / 960, height / 620);

  if (scene === SCENE_CUSTOMIZE) drawCustomizeScene();
  else if (scene === SCENE_MAP3D) { updateAndRenderMap3D(); drawMap3DOverlay(); }
  else if (scene === SCENE_CLASSROOM) drawClassroomScene();
  else if (scene === SCENE_MEMORIAL) drawMemorialScene();
  else if (scene === SCENE_NIGHTMARKET) drawNightMarketScene();
  else if (scene === SCENE_GATE) drawGateScene();

  drawParticles();
  drawHUD();
  drawTouchControls();

  if (nextScene) {
    fadeAlpha = min(255, fadeAlpha + 18);
    fill(15, 18, 28, fadeAlpha); rect(0, 0, 960, 620);
    if (fadeAlpha >= 255) {
      scene = nextScene; nextScene = null;
      const mapEl = document.getElementById("map3d");
      if (scene === SCENE_MAP3D) { mapEl.style.display = "block"; initOrRefreshMap3D(); }
      else mapEl.style.display = "none";
      if (scene === SCENE_CLASSROOM) { player.x = 95; player.y = 485; activeQuiz = null; }
      if (scene === SCENE_MEMORIAL) { player.x = 120; player.y = 460; activeQuiz = null; }
      if (scene === SCENE_NIGHTMARKET) { player.x = 90; player.y = 465; marketBannerMsg = "靠近攤位按 [空白鍵] 或點「吃美食」補充體力"; }
    }
  } else if (fadeAlpha > 0) {
    fadeAlpha = max(0, fadeAlpha - 18);
    fill(15, 18, 28, fadeAlpha); rect(0, 0, 960, 620);
  }
}

function startTransition(target) { if (!nextScene) nextScene = target; }

// --- 場景 0：角色自訂 ---
function drawCustomizeScene() {
  for (let y = 0; y < 620; y++) {
    stroke(lerpColor(color(28, 36, 58), color(62, 76, 114), y / 620));
    line(0, y, 960, y);
  }
  noStroke();
  fill(255, 226, 134); textSize(28); text("靜修單字大冒險｜建立你的角色", 60, 68);
  fill(220, 228, 245); textSize(16);
  text("選好性別與髮型後，探索 3D 靜修周邊（防穿模、專屬入口踏墊、靠近顯示說明）！", 60, 108);

  fill(245, 247, 255, 235); rect(60, 150, 310, 390, 18);
  fill(218, 226, 248); ellipse(215, 455, 170, 38);
  drawUniformPlayer(215, 365, frameCount * 0.08, 1, 2.35);

  const currentList = avatarConfig.gender === "female" ? femaleHairs : maleHairs;
  fill(40, 52, 82); textSize(16);
  text(`目前設定：${avatarConfig.gender === "female" ? "女生（含眼睫毛）" : "男生"} / ${currentList[avatarConfig.hairIndex]}`, 86, 502);

  fill(22, 28, 46, 220); rect(405, 150, 495, 390, 18);
  fill(255); textSize(20); text("1. 選擇性別", 440, 180);
  drawButton(440, 218, 195, 46, "♀ 女生（含睫毛）", avatarConfig.gender === "female" ? [219, 102, 148] : [65, 76, 105]);
  drawButton(655, 218, 195, 46, "♂ 男生", avatarConfig.gender === "male" ? [68, 132, 218] : [65, 76, 105]);

  fill(255); textSize(20); text("2. 選擇髮型（各 5 種）", 440, 288);
  for (let i = 0; i < 5; i++) {
    const bx = i < 3 ? 440 + i * 140 : 440 + (i - 3) * 140, by = i < 3 ? 326 : 382;
    drawButton(bx, by, 128, 44, `${i + 1}. ${currentList[i]}`, avatarConfig.hairIndex === i ? [232, 162, 52] : [60, 72, 102]);
  }
  drawButton(440, 464, 410, 52, "確認外觀，進入 3D 靜修周邊地圖 ▶", [46, 166, 132]);
}

// --- 場景 1：Three.js 3D 地圖 ---
function initOrRefreshMap3D() {
  const container = document.getElementById("map3d");
  if (!map3DReady) {
    tScene = new THREE.Scene();
    tScene.background = new THREE.Color(0x98c4ea);
    tScene.fog = new THREE.Fog(0x98c4ea, 58, 145);
    tCamera = new THREE.PerspectiveCamera(56, windowWidth / windowHeight, 0.1, 320);
    tRenderer = new THREE.WebGLRenderer({ antialias: true });
    tRenderer.setSize(windowWidth, windowHeight);
    container.innerHTML = "";
    container.appendChild(tRenderer.domElement);

    tScene.add(new THREE.HemisphereLight(0xfff8eb, 0x4f6170, 0.95));
    const sun = new THREE.DirectionalLight(0xffe7c2, 0.9);
    sun.position.set(32, 48, 28); tScene.add(sun);

    const ground = new THREE.Mesh(new THREE.PlaneGeometry(180, 180), new THREE.MeshLambertMaterial({ color: 0x6f8f63 }));
    ground.rotation.x = -Math.PI / 2; tScene.add(ground);

    const sidewalkMat = new THREE.MeshLambertMaterial({ color: 0xc8c2b8 });
    const roadMat = new THREE.MeshLambertMaterial({ color: 0x484e57 });
    const dashMat = new THREE.MeshLambertMaterial({ color: 0xf0eee6 });

    const vWalk = new THREE.Mesh(new THREE.PlaneGeometry(14.6, 130), sidewalkMat);
    vWalk.rotation.x = -Math.PI / 2; vWalk.position.y = 0.02; tScene.add(vWalk);
    const vRoad = new THREE.Mesh(new THREE.PlaneGeometry(11.4, 130), roadMat);
    vRoad.rotation.x = -Math.PI / 2; vRoad.position.y = 0.04; tScene.add(vRoad);

    const hWalk = new THREE.Mesh(new THREE.PlaneGeometry(124, 12.6), sidewalkMat);
    hWalk.rotation.x = -Math.PI / 2; hWalk.position.set(0, 0.02, 6); tScene.add(hWalk);
    const hRoad = new THREE.Mesh(new THREE.PlaneGeometry(124, 9.4), roadMat);
    hRoad.rotation.x = -Math.PI / 2; hRoad.position.set(0, 0.04, 6); tScene.add(hRoad);

    for (let z = -34; z <= 48; z += 7) {
      if (Math.abs(z - 6) < 7) continue;
      const dash = new THREE.Mesh(new THREE.PlaneGeometry(0.45, 3.2), dashMat);
      dash.rotation.x = -Math.PI / 2; dash.position.set(0, 0.06, z); tScene.add(dash);
    }
    for (let x = -46; x <= 46; x += 7) {
      if (Math.abs(x) < 7) continue;
      const dash = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 0.45), dashMat);
      dash.rotation.x = -Math.PI / 2; dash.position.set(x, 0.06, 6); tScene.add(dash);
    }

    const treeCoords = [
      [-9.5, -14], [9.5, -14], [-9.5, -4], [9.5, -4], [-9.5, 16], [9.5, 16],
      [-9.5, 26], [9.5, 26], [-18, 13], [18, 13], [-32, 13], [32, 13]
    ];
    for (let [tx, tz] of treeCoords) addTree3D(tx, tz);
    addLamp3D(-8.2, -9); addLamp3D(8.2, -9); addLamp3D(-8.2, 21); addLamp3D(8.2, 21);

    buildSchool3D(0, -28);
    buildMemorialHall3D(-24, -6);
    buildNightMarket3D(24, -4);
    buildTemple3D(22, 22);
    buildTeaHouse3D(-22, 20);
    buildCirclePlaza3D(0, 36);

    // 繪製每座建築的入口踏墊
    for (let b of buildings) {
      const padColor = b.targetScene ? 0x2ecc71 : 0x95a5a6;
      const pad = new THREE.Mesh(
        new THREE.CylinderGeometry(b.door.r * 0.72, b.door.r * 0.78, 0.16, 20),
        new THREE.MeshLambertMaterial({ color: padColor })
      );
      pad.position.set(b.door.x, 0.09, b.door.z);
      tScene.add(pad);
    }
    map3DReady = true;
  }

  if (tPlayerGroup) tScene.remove(tPlayerGroup);
  tPlayerGroup = buildPlayer3D(avatarConfig.gender, avatarConfig.hairIndex);
  tPlayerGroup.position.set(mapPlayerPos.x, 0, mapPlayerPos.z);
  tScene.add(tPlayerGroup);
}

function addTree3D(x, z) {
  const g = new THREE.Group();
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.42, 2.2, 8), new THREE.MeshLambertMaterial({ color: 0x6b4b32 }));
  trunk.position.y = 1.1; g.add(trunk);
  const f1 = new THREE.Mesh(new THREE.SphereGeometry(1.75, 10, 10), new THREE.MeshLambertMaterial({ color: 0x3b7d47 }));
  f1.position.y = 3.1; g.add(f1);
  g.position.set(x, 0, z); tScene.add(g);
}

function addLamp3D(x, z) {
  const g = new THREE.Group();
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.16, 5.2, 8), new THREE.MeshLambertMaterial({ color: 0x2f3640 }));
  pole.position.y = 2.6; g.add(pole);
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.35, 10, 10), new THREE.MeshBasicMaterial({ color: 0xfff3b0 }));
  bulb.position.y = 5.3; g.add(bulb);
  g.position.set(x, 0, z); tScene.add(g);
}

function makeLabelSprite(textStr, bgColor) {
  const c = document.createElement("canvas"); c.width = 256; c.height = 56;
  const ctx = c.getContext("2d");
  ctx.fillStyle = bgColor || "rgba(20, 26, 42, 0.86)"; ctx.fillRect(6, 6, 244, 44);
  ctx.strokeStyle = "rgba(255,255,255,0.45)"; ctx.lineWidth = 3; ctx.strokeRect(6, 6, 244, 44);
  ctx.fillStyle = "#fff"; ctx.font = "bold 20px sans-serif";
  ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText(textStr, 128, 28);
  const spr = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c) }));
  spr.scale.set(9.2, 2.0, 1); return spr;
}

function buildSchool3D(x, z) {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.BoxGeometry(22, 8.5, 8.5), new THREE.MeshLambertMaterial({ color: 0xefe7da })); body.position.y = 4.25; g.add(body);
  const roof = new THREE.Mesh(new THREE.BoxGeometry(23, 1.4, 9.5), new THREE.MeshLambertMaterial({ color: 0xa63c38 })); roof.position.y = 9.1; g.add(roof);
  const tower = new THREE.Mesh(new THREE.BoxGeometry(4.6, 13.5, 4.6), new THREE.MeshLambertMaterial({ color: 0xf6f0e6 })); tower.position.y = 6.75; g.add(tower);
  const cone = new THREE.Mesh(new THREE.ConeGeometry(3.7, 4.2, 4), new THREE.MeshLambertMaterial({ color: 0x8f2e2e })); cone.position.y = 15.6; cone.rotation.y = Math.PI / 4; g.add(cone);
  const label = makeLabelSprite("靜修中學（入口在南側）", "rgba(158, 46, 46, 0.92)"); label.position.set(0, 19.8, 0); g.add(label);
  g.position.set(x, 0, z); tScene.add(g);
}

function buildMemorialHall3D(x, z) {
  const g = new THREE.Group();
  const wallMat = new THREE.MeshLambertMaterial({ color: 0xd4cbc0 });
  const main = new THREE.Mesh(new THREE.BoxGeometry(14, 7, 9), wallMat); main.position.y = 3.5; g.add(main);
  const cornerCyl = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 3.2, 7.6, 16), wallMat); cornerCyl.position.set(6.2, 3.8, 3.2); g.add(cornerCyl);
  const cornice = new THREE.Mesh(new THREE.BoxGeometry(15.2, 1.0, 10.2), new THREE.MeshLambertMaterial({ color: 0x7a7165 })); cornice.position.y = 7.4; g.add(cornice);
  const label = makeLabelSprite("新文化運動紀念館", "rgba(52, 82, 122, 0.92)"); label.position.set(0, 11.2, 0); g.add(label);
  g.position.set(x, 0, z); tScene.add(g);
}

function buildNightMarket3D(x, z) {
  const g = new THREE.Group();
  const archL = new THREE.Mesh(new THREE.BoxGeometry(1.1, 6.2, 1.1), new THREE.MeshLambertMaterial({ color: 0xc93b3b })); archL.position.set(-5, 3.1, 4.5);
  const archR = archL.clone(); archR.position.x = 5;
  const archTop = new THREE.Mesh(new THREE.BoxGeometry(12.2, 1.6, 1.4), new THREE.MeshLambertMaterial({ color: 0xd94436 })); archTop.position.set(0, 6.4, 4.5);
  g.add(archL, archR, archTop);
  for (let i = 0; i < 4; i++) {
    const sL = new THREE.Mesh(new THREE.BoxGeometry(3.2, 2.6, 2.6), new THREE.MeshLambertMaterial({ color: i % 2 === 0 ? 0xffb74d : 0xff7043 })); sL.position.set(-5, 1.3, -i * 3.5);
    const sR = new THREE.Mesh(new THREE.BoxGeometry(3.2, 2.6, 2.6), new THREE.MeshLambertMaterial({ color: i % 2 === 0 ? 0xef5350 : 0xffca28 })); sR.position.set(5, 1.3, -i * 3.5);
    const lantern = new THREE.Mesh(new THREE.SphereGeometry(0.42, 8, 8), new THREE.MeshBasicMaterial({ color: 0xff3b30 })); lantern.position.set(i % 2 === 0 ? -1.8 : 1.8, 5.1, 4.2 - i * 2.8);
    g.add(sL, sR, lantern);
  }
  const label = makeLabelSprite("寧夏夜市（補體力）", "rgba(210, 66, 36, 0.92)"); label.position.set(0, 10.2, 0); g.add(label);
  g.position.set(x, 0, z); tScene.add(g);
}

function buildTemple3D(x, z) {
  const g = new THREE.Group();
  const wall = new THREE.Mesh(new THREE.BoxGeometry(11.5, 5.2, 8.5), new THREE.MeshLambertMaterial({ color: 0xb2322c })); wall.position.y = 2.6; g.add(wall);
  const roof = new THREE.Mesh(new THREE.ConeGeometry(8.8, 3.8, 4), new THREE.MeshLambertMaterial({ color: 0xd96e2b })); roof.position.y = 6.9; roof.rotation.y = Math.PI / 4; g.add(roof);
  const label = makeLabelSprite("陳德星堂", "rgba(162, 74, 24, 0.9)"); label.position.set(0, 11, 0); g.add(label);
  g.position.set(x, 0, z); tScene.add(g);
}

function buildTeaHouse3D(x, z) {
  const g = new THREE.Group();
  const b = new THREE.Mesh(new THREE.BoxGeometry(10.5, 8, 8.2), new THREE.MeshLambertMaterial({ color: 0xd6be9d })); b.position.y = 4; g.add(b);
  const label = makeLabelSprite("新芳春茶行", "rgba(92, 74, 52, 0.9)"); label.position.set(0, 10.8, 0); g.add(label);
  g.position.set(x, 0, z); tScene.add(g);
}

function buildCirclePlaza3D(x, z) {
  const g = new THREE.Group();
  const grass = new THREE.Mesh(new THREE.CylinderGeometry(6.8, 6.8, 0.65, 32), new THREE.MeshLambertMaterial({ color: 0x4b9365 })); grass.position.y = 0.34; g.add(grass);
  const mon = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.45, 5.2, 16), new THREE.MeshLambertMaterial({ color: 0xe6e0d4 })); mon.position.y = 3.0; g.add(mon);
  const label = makeLabelSprite("建成圓環", "rgba(42, 128, 92, 0.9)"); label.position.set(0, 8.2, 0); g.add(label);
  g.position.set(x, 0, z); tScene.add(g);
}

function buildPlayer3D(gender, hairIdx) {
  const g = new THREE.Group();
  const shirt = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.2, 0.7), new THREE.MeshLambertMaterial({ color: 0xf7f8fc })); shirt.position.y = 1.65; g.add(shirt);
  const legMat = new THREE.MeshLambertMaterial({ color: 0x262c3d });
  const shoeMat = new THREE.MeshLambertMaterial({ color: 0x14161c });

  tLegL = new THREE.Group(); tLegL.position.set(-0.28, 1.05, 0);
  const legMeshL = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.85, 0.42), legMat); legMeshL.position.y = -0.42;
  const shoeL = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.22, 0.56), shoeMat); shoeL.position.set(0, -0.92, -0.06);
  tLegL.add(legMeshL, shoeL);

  tLegR = new THREE.Group(); tLegR.position.set(0.28, 1.05, 0);
  const legMeshR = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.85, 0.42), legMat); legMeshR.position.y = -0.42;
  const shoeR = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.22, 0.56), shoeMat); shoeR.position.set(0, -0.92, -0.06);
  tLegR.add(legMeshR, shoeR);
  g.add(tLegL, tLegR);

  const bag = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.95, 0.35), new THREE.MeshLambertMaterial({ color: 0xa63034 })); bag.position.set(0, 1.6, 0.45); g.add(bag);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.58, 16, 16), new THREE.MeshLambertMaterial({ color: 0xfce0c6 })); head.position.y = 2.7; g.add(head);
  const hairMat = new THREE.MeshLambertMaterial({ color: 0x2e2320 });
  const topHair = new THREE.Mesh(new THREE.SphereGeometry(0.61, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.6), hairMat); topHair.position.y = 2.76; g.add(topHair);
  if (gender === "female") {
    if (hairIdx === 0 || hairIdx === 3) { const b = new THREE.Mesh(new THREE.BoxGeometry(1.12, 1.25, 0.45), hairMat); b.position.set(0, 2.25, 0.3); g.add(b); }
    else if (hairIdx === 1) { const tL = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.22, 0.95, 8), hairMat); tL.position.set(-0.68, 2.45, 0.15); tL.rotation.z = 0.28; const tR = tL.clone(); tR.position.x = 0.68; tR.rotation.z = -0.28; g.add(tL, tR); }
    else if (hairIdx === 2) { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.28, 1.0, 8), hairMat); p.position.set(0, 2.6, 0.62); p.rotation.x = 0.5; g.add(p); }
    else if (hairIdx === 4) { const bob = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.65, 0.72), hairMat); bob.position.set(0, 2.55, 0.12); g.add(bob); }
  } else {
    if (hairIdx === 3) { const s = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.55, 6), hairMat); s.position.set(0, 3.4, -0.05); g.add(s); }
    else if (hairIdx === 4) { const c = new THREE.Mesh(new THREE.SphereGeometry(0.28, 10, 10), hairMat); c.position.set(0.25, 3.2, -0.25); g.add(c); }
  }
  return g;
}

function collidesBuilding3D(x, z) {
  const pad = 1.1;
  for (let b of buildings) {
    if (x > b.box.minX - pad && x < b.box.maxX + pad && z > b.box.minZ - pad && z < b.box.maxZ + pad) {
      return true;
    }
  }
  return false;
}

function updateAndRenderMap3D() {
  if (!map3DReady) return;
  let ix = mapTouchMove.x, iz = mapTouchMove.z;
  if (keyIsDown(LEFT_ARROW) || keyIsDown(65)) ix -= 1;
  if (keyIsDown(RIGHT_ARROW) || keyIsDown(68)) ix += 1;
  if (keyIsDown(UP_ARROW) || keyIsDown(87)) iz -= 1;
  if (keyIsDown(DOWN_ARROW) || keyIsDown(83)) iz += 1;

  const moving3D = ix !== 0 || iz !== 0;
  if (moving3D) {
    const len = Math.hypot(ix, iz), spd = 0.38;
    const nx = ix / len, nz = iz / len;
    const worldX = nx * Math.cos(camYaw) + nz * Math.sin(camYaw);
    const worldZ = -nx * Math.sin(camYaw) + nz * Math.cos(camYaw);

    const nextX = constrain(mapPlayerPos.x + worldX * spd, -42, 42);
    const nextZ = constrain(mapPlayerPos.z + worldZ * spd, -24, 44);
    if (!collidesBuilding3D(nextX, mapPlayerPos.z)) mapPlayerPos.x = nextX;
    if (!collidesBuilding3D(mapPlayerPos.x, nextZ)) mapPlayerPos.z = nextZ;

    tPlayerGroup.rotation.y = Math.atan2(-worldX, -worldZ);
    const swing = Math.sin(performance.now() * 0.014) * 0.65;
    if (tLegL && tLegR) { tLegL.rotation.x = swing; tLegR.rotation.x = -swing; }
  } else if (tLegL && tLegR) {
    tLegL.rotation.x *= 0.75; tLegR.rotation.x *= 0.75;
  }

  tPlayerGroup.position.set(mapPlayerPos.x, 0, mapPlayerPos.z);

  const distCam = 22;
  const cx = mapPlayerPos.x + Math.sin(camYaw) * Math.cos(camPitch) * distCam;
  const cy = Math.max(4.5, Math.sin(camPitch) * distCam);
  const cz = mapPlayerPos.z + Math.cos(camYaw) * Math.cos(camPitch) * distCam;
  tCamera.position.lerp(new THREE.Vector3(cx, cy, cz), 0.14);
  tCamera.lookAt(mapPlayerPos.x, 2, mapPlayerPos.z - 2);

  // 偵測靠近的建築與是否站在入口踏墊上
  nearbyBuilding = null;
  atEntranceBuilding = null;
  let bestDist = 16;
  for (let b of buildings) {
    const dCenter = Math.hypot(mapPlayerPos.x - b.x, mapPlayerPos.z - b.z);
    if (dCenter < bestDist) { bestDist = dCenter; nearbyBuilding = b; }
    const dDoor = Math.hypot(mapPlayerPos.x - b.door.x, mapPlayerPos.z - b.door.z);
    if (dDoor < b.door.r && b.targetScene) atEntranceBuilding = b;
  }

  tRenderer.render(tScene, tCamera);
}

function drawMap3DOverlay() {
  fill(18, 22, 34, 195); rect(16, 66, 520, 56, 10);
  fill(255, 232, 150); textSize(14);
  text("動態島式視角：拖曳旋轉  |  WASD/方向鍵移動（防穿模）", 28, 76);
  fill(230); textSize(13);
  text(atEntranceBuilding ? `已踏上入口：${atEntranceBuilding.name}` : "請走到建築的綠色「入口踏墊」才能進入", 28, 98);

  // 靠近建築時顯示說明卡
  if (nearbyBuilding) {
    fill(18, 24, 38, 225); rect(16, 388, 560, 92, 12);
    fill(255, 224, 124); textSize(17); text(`建築說明：${nearbyBuilding.name}`, 32, 400);
    fill(238); textSize(14); text(nearbyBuilding.desc, 32, 428, 530, 44);
  }

  if (atEntranceBuilding && atEntranceBuilding.targetScene) {
    drawButton(600, 418, 340, 54, `${atEntranceBuilding.actionText} (空白鍵)`, [46, 166, 132]);
  }
  drawButton(655, 66, 120, 38, "重設視角", [62, 74, 102]);
  drawButton(785, 66, 158, 38, "返回更換造型", [78, 92, 128]);
}

// --- 場景 2A：靜修教室關卡 ---
function drawClassroomScene() {
  background(214, 180, 138);
  stroke(190, 154, 112); for (let y = 112; y < 620; y += 36) line(0, y, 960, y); noStroke();
  fill(44, 82, 65); rect(175, 24, 520, 82, 6);
  fill(242); textSize(20); text(`靜修中學 英文教室  |  ${answeredCount} / 6 題`, 205, 54);

  for (let d of desks) {
    fill(134, 96, 62); rect(d.x + 18, d.y + d.h + 6, 50, 16, 4);
    fill(168, 124, 80); rect(d.x, d.y, d.w, d.h, 5);
    stroke(122, 86, 52); noFill(); rect(d.x + 4, d.y + 4, d.w - 8, d.h - 8, 3); noStroke();
  }

  updatePlayerMovement(true);
  drawStageNPCs(npcs, "抽題");
  drawUniformPlayer(player.x, player.y, player.moving ? player.walkPhase : 0, player.dir, 1);
  drawHelperIfActive();
  drawButton(772, 68, 170, 38, "← 返回 3D 地圖", [92, 102, 128]);

  if (activeQuiz) drawQuizModal();
  else if (answeredCount >= 6) { endingSuccess = score >= PASS_SCORE; failReason = "教室分數未達門檻"; startTransition(SCENE_GATE); }
}

// --- 場景 2B：臺灣新文化運動紀念館關卡 ---
function drawMemorialScene() {
  background(226, 219, 206);
  fill(92, 84, 74); rect(0, 0, 960, 145);
  fill(212, 202, 186); for (let ax = 120; ax <= 840; ax += 180) arc(ax, 145, 130, 150, PI, TWO_PI);
  fill(56, 72, 92); rect(190, 26, 490, 78, 6);
  fill(252, 238, 198); textSize(19); text(`臺灣新文化運動紀念館  |  歷史問答 ${memAnswered} / 6 題`, 212, 54);

  stroke(130, 120, 108, 120); strokeWeight(3);
  line(480, 145, 140, 480); line(480, 145, 360, 500); line(480, 145, 600, 500); line(480, 145, 820, 480);
  noStroke();
  fill(120, 88, 58);
  rect(185, 355, 120, 32, 4); rect(420, 355, 120, 32, 4); rect(655, 355, 120, 32, 4);
  fill(245, 240, 224); textSize(12);
  text("1933 北警署", 206, 365); text("文協史料展", 448, 365); text("扇形拘留室", 682, 365);

  drawMemorialExitGate();
  updatePlayerMovement(false);
  drawStageNPCs(memGuides, "聽解說抽題");
  drawUniformPlayer(player.x, player.y, player.moving ? player.walkPhase : 0, player.dir, 1);
  drawHelperIfActive();
  drawButton(772, 68, 170, 38, "← 返回 3D 地圖", [92, 102, 128]);
  if (activeQuiz) drawQuizModal();
}

function drawMemorialExitGate() {
  const unlocked = memAnswered >= 6;
  const g = memorialExitGate;
  fill(unlocked ? [62, 128, 104] : [110, 104, 98]); rect(g.x, g.y, g.w, g.h, 8);
  fill(unlocked ? [232, 248, 210] : [58, 56, 54]); rect(g.x + 10, g.y + 14, g.w - 20, g.h - 14, 4);
  fill(255); textSize(12); text(unlocked ? "出口大門\n(可返回3D)" : `完成6題\n開門(${memAnswered}/6)`, g.x + 6, g.y - 34);
  const nearGate = dist(player.x, player.y, g.x + g.w / 2, g.y + g.h / 2) < 95;
  if (unlocked && nearGate && !activeQuiz) { fill(255, 244, 160); textSize(14); text("按 [空白鍵] 通過大門返回 3D", g.x - 165, g.y + 52); }
}

// --- 場景 2C：寧夏夜市美食補體力 ---
function drawNightMarketScene() {
  background(34, 28, 42);
  for (let lx = 60; lx <= 900; lx += 70) {
    stroke(90); line(lx, 118, lx, 142); noStroke();
    fill(lx % 140 === 0 ? [238, 66, 56] : [255, 184, 56]); ellipse(lx, 150, 24, 28);
  }
  fill(176, 48, 44); rect(210, 26, 490, 76, 8);
  fill(255, 242, 196); textSize(20); text("寧夏觀光夜市・美食補給站", 242, 53);
  fill(64, 68, 78); rect(0, 390, 960, 230);

  for (let st of foodStalls) {
    fill(st.color[0], st.color[1], st.color[2]); rect(st.x - 56, st.y - 42, 112, 56, 8);
    fill(252, 245, 230); rect(st.x - 46, st.y - 26, 92, 24, 4);
    fill(30); textSize(13); text(`${st.food} +${st.heal}`, st.x - 38, st.y - 20);
    fill(255); textSize(13); text(`${st.name} (${st.bought})`, st.x - 54, st.y - 62);
    if (dist(player.x, player.y, st.x, st.y + 28) < 95) { fill(255, 240, 150); text("按 [空白鍵] 吃美食", st.x - 58, st.y + 24); }
  }
  fill(22, 26, 38, 220); rect(180, 492, 600, 44, 10);
  fill(255, 235, 175); textSize(16); text(marketBannerMsg, 205, 505);

  updatePlayerMovement(false);
  drawUniformPlayer(player.x, player.y, player.moving ? player.walkPhase : 0, player.dir, 1);
  drawButton(772, 68, 170, 38, "← 返回 3D 地圖", [92, 102, 128]);
}

function eatNearestFoodStall() {
  if (scene !== SCENE_NIGHTMARKET) return;
  let nearest = null, best = 98;
  for (let st of foodStalls) { const d = dist(player.x, player.y, st.x, st.y + 28); if (d < best) { best = d; nearest = st; } }
  if (!nearest) { marketBannerMsg = "請再靠近攤位一點！"; return; }
  const before = hp; hp = min(maxHp, hp + nearest.heal); nearest.bought++;
  marketBannerMsg = `${nearest.msg}（體力 ${before} → ${hp}）`;
  playTone(580, 0.16, "triangle"); spawnParticles(nearest.x, nearest.y, [120, 235, 168]);
}

function drawStageNPCs(list, actionLabel) {
  for (let n of list) {
    const d = dist(player.x, player.y, n.x, n.y);
    drawSpriteCharacter(n.x, n.y, n.color, `${n.name} (${n.asked}/${n.maxAsk})`, 0, player.x < n.x ? -1 : 1);
    if (d < 96 && n.asked < n.maxAsk && !activeQuiz) { fill(255, 246, 178); textSize(14); text(`按 [空白鍵] ${actionLabel}`, n.x - 58, n.y - 74); }
  }
}

function drawHelperIfActive() {
  if (!helperSprite.active) return;
  helperSprite.phase += 0.08;
  helperSprite.x = lerp(helperSprite.x, player.x + 62, 0.08);
  helperSprite.y = lerp(helperSprite.y, player.y - 62 + sin(helperSprite.phase) * 8, 0.08);
  drawHelperSprite(helperSprite.x, helperSprite.y, "小智");
}

function updatePlayerMovement(checkDesks) {
  if (activeQuiz || nextScene) { player.moving = false; return; }
  let dx = 0, dy = 0;
  if (keyIsDown(LEFT_ARROW) || keyIsDown(65)) dx -= 1;
  if (keyIsDown(RIGHT_ARROW) || keyIsDown(68)) dx += 1;
  if (keyIsDown(UP_ARROW) || keyIsDown(87)) dy -= 1;
  if (keyIsDown(DOWN_ARROW) || keyIsDown(83)) dy += 1;

  player.moving = dx !== 0 || dy !== 0;
  if (player.moving) {
    const len = mag(dx, dy);
    const nx = constrain(player.x + (dx / len) * player.speed, 48, 912);
    const ny = constrain(player.y + (dy / len) * player.speed, 155, 520);
    if (!checkDesks || !collidesDesk(nx, player.y)) player.x = nx;
    if (!checkDesks || !collidesDesk(player.x, ny)) player.y = ny;
    if (dx !== 0) player.dir = dx > 0 ? 1 : -1;
    player.walkPhase += 0.25;
  }
}

function collidesDesk(x, y) {
  for (let d of desks) { if (x > d.x - 14 && x < d.x + d.w + 14 && y > d.y - 10 && y < d.y + d.h + 22) return true; }
  return false;
}

function openQuizForNearestNpc() {
  if (activeQuiz) return;
  const isMem = scene === SCENE_MEMORIAL;
  const list = isMem ? memGuides : npcs, bank = isMem ? memorialQuestions : questionBank, used = isMem ? usedMemorialIds : usedQuestionIds;
  let target = null, best = 96;
  for (let n of list) { const d = dist(player.x, player.y, n.x, n.y); if (d < best && n.asked < n.maxAsk) { best = d; target = n; } }
  if (!target) return;
  const avail = bank.filter(q => !used.has(q.id));
  const q = random(avail.length > 0 ? avail : bank);
  used.add(q.id);
  activeQuiz = { mode: isMem ? "memorial" : "classroom", npc: target, q, showHint: false, feedback: "", correct: false, locked: false };
}

function triggerHelper() { helperSprite.active = true; helperSprite.phase = 0; playTone(740, 0.12, "sine"); if (activeQuiz) activeQuiz.showHint = true; }

function drawQuizModal() {
  fill(10, 14, 24, 185); rect(0, 0, 960, 620);
  fill(250, 251, 255); rect(130, 88, 700, 415, 16);
  fill(35, 45, 70); textSize(18); text(`${activeQuiz.npc.name} 的提問（答錯扣 20 體力）`, 160, 112);
  fill(20, 26, 40); textSize(21); text(activeQuiz.q.question, 160, 148, 640, 72);
  const labels = ["A", "B", "C", "D"];
  for (let i = 0; i < 4; i++) {
    const bx = i % 2 === 0 ? 160 : 495, by = i < 2 ? 236 : 302;
    drawButton(bx, by, 310, 52, `${labels[i]}. ${activeQuiz.q.opts[i]}`, [62, 92, 168]);
  }
  drawButton(160, 382, 175, 42, "呼叫小智提示 (H)", [230, 152, 42]);
  if (activeQuiz.showHint) { fill(120, 78, 12); textSize(15); text("💡 提示：" + activeQuiz.q.hint, 352, 392, 455, 65); }
  if (activeQuiz.feedback) { fill(activeQuiz.correct ? [22, 148, 88] : [205, 52, 52]); textSize(18); text(activeQuiz.feedback, 160, 456, 640, 42); }
}

function submitAnswer(choice) {
  if (!activeQuiz || activeQuiz.locked) return;
  activeQuiz.locked = true; activeQuiz.npc.asked++;
  const isCorrect = choice === activeQuiz.q.ans; activeQuiz.correct = isCorrect;
  if (activeQuiz.mode === "memorial") { memAnswered++; if (isCorrect) { memScore += 10; memCorrect++; } }
  else { answeredCount++; if (isCorrect) { score += 10; correctCount++; } }
  if (isCorrect) { activeQuiz.feedback = "答對了！+10 分！"; playTone(660, 0.14, "triangle"); spawnParticles(480, 260, [64, 214, 136]); }
  else { hp = max(0, hp - 20); activeQuiz.feedback = `答錯了！體力 -20（剩餘 ${hp}），可到寧夏夜市補體力。`; playTone(210, 0.25, "sawtooth"); spawnParticles(480, 260, [235, 86, 86]); }
  setTimeout(() => { activeQuiz = null; if (hp <= 0) { endingSuccess = false; failReason = "體力耗盡"; startTransition(SCENE_GATE); } }, 1350);
}

function drawGateScene() {
  background(endingSuccess ? [252, 198, 132] : [64, 72, 96]);
  fill(236, 232, 224); rect(250, 140, 460, 240, 10);
  fill(158, 56, 54); rect(230, 118, 500, 32);
  fill(255); textSize(23); text("靜修中學 校門口", 412, 123);
  fill(40, 48, 66); rect(0, 380, 960, 240);
  drawUniformPlayer(480, 444, frameCount * 0.08, 1, 1.15);

  fill(20, 25, 38, 225); rect(150, 185, 660, 175, 14);
  fill(endingSuccess ? [120, 235, 168] : [255, 132, 132]); textSize(30);
  text(endingSuccess ? "成功結局：準時走出校門！" : `失敗結局：${failReason || "差一點就過關了"}`, 185, 210);
  fill(240); textSize(19);
  text(`教室 ${correctCount}/6 題 (${score} 分)｜紀念館 ${memCorrect}/${memAnswered} 題 (${memScore} 分)｜剩餘體力 ${hp}`, 185, 258, 590, 50);
  drawButton(430, 308, 165, 38, "返回 3D 地圖", [92, 102, 128]);
  drawButton(620, 308, 160, 38, "重新挑戰", [68, 150, 235]);
}

function drawUniformPlayer(x, y, phase, dir, scaleFactor = 1) {
  push(); translate(x, y); scale(dir * scaleFactor, scaleFactor);
  const bob = sin(phase) * 2.8, legSwing = sin(phase) * 7;
  fill(0, 0, 0, 45); ellipse(0, 28, 42, 12);
  fill(36, 42, 58); rect(-11 + legSwing, 12 + bob * 0.4, 9, 13, 3); rect(2 - legSwing, 12 + bob * 0.4, 9, 13, 3);
  fill(24, 26, 32); rect(-12 + legSwing, 22 + bob * 0.4, 11, 5, 2); rect(1 - legSwing, 22 + bob * 0.4, 11, 5, 2);
  fill(46, 34, 30);
  if (avatarConfig.gender === "female") {
    if (avatarConfig.hairIndex === 0) rect(-15, -24 + bob, 30, 32, 8);
    else if (avatarConfig.hairIndex === 1) { ellipse(-18, -14 + bob, 11, 24); ellipse(18, -14 + bob, 11, 24); }
    else if (avatarConfig.hairIndex === 2) ellipse(-13, -24 + bob, 16, 26);
    else if (avatarConfig.hairIndex === 3) { rect(-16, -24 + bob, 32, 36, 10); ellipse(-15, 6 + bob, 10, 14); ellipse(15, 6 + bob, 10, 14); }
    else if (avatarConfig.hairIndex === 4) rect(-15, -25 + bob, 30, 22, 9);
  }
  fill(166, 48, 52); rect(-19, -2 + bob, 9, 20, 3);
  fill(248, 249, 252); rect(-13, -4 + bob, 26, 18, 4);
  fill(36, 42, 58); rect(-14, 12 + bob, 28, 8, 3);
  fill(252, 224, 198); ellipse(0, -18 + bob, 26, 26);
  fill(46, 34, 30);
  if (avatarConfig.gender === "female") {
    arc(0, -21 + bob, 27, 23, PI, TWO_PI);
    if (avatarConfig.hairIndex === 0) rect(-12, -23 + bob, 24, 7, 3);
    if (avatarConfig.hairIndex === 1) { ellipse(-6, -22 + bob, 10, 6); ellipse(6, -22 + bob, 10, 6); }
    if (avatarConfig.hairIndex === 2) arc(2, -21 + bob, 22, 16, PI, TWO_PI);
    if (avatarConfig.hairIndex === 3) triangle(-12, -22 + bob, 12, -22 + bob, 4, -14 + bob);
    if (avatarConfig.hairIndex === 4) rect(-13, -24 + bob, 26, 8, 4);
  } else {
    arc(0, -22 + bob, 27, 21, PI, TWO_PI);
    if (avatarConfig.hairIndex === 0) rect(-12, -25 + bob, 24, 5, 2);
    if (avatarConfig.hairIndex === 1) triangle(-13, -24 + bob, 13, -24 + bob, 8, -16 + bob);
    if (avatarConfig.hairIndex === 2) { arc(-6, -21 + bob, 12, 10, PI, TWO_PI); arc(6, -21 + bob, 12, 10, PI, TWO_PI); }
    if (avatarConfig.hairIndex === 3) { triangle(-10, -28 + bob, -4, -36 + bob, 2, -28 + bob); triangle(-2, -29 + bob, 5, -37 + bob, 10, -28 + bob); }
    if (avatarConfig.hairIndex === 4) { ellipse(-7, -23 + bob, 10, 8); ellipse(0, -25 + bob, 11, 8); ellipse(7, -23 + bob, 10, 8); }
  }
  fill(30); ellipse(5, -18 + bob, 4.2, 5.2);
  if (avatarConfig.gender === "female") { stroke(25); strokeWeight(1.5); line(6, -20.5 + bob, 10.5, -23 + bob); line(4.5, -21 + bob, 7.5, -24.5 + bob); noStroke(); }
  pop();
}

function drawSpriteCharacter(x, y, bodyColor, label, phase, dir) {
  push(); translate(x, y); scale(dir, 1); const bob = sin(phase) * 4;
  fill(0, 0, 0, 45); ellipse(0, 28, 42, 12);
  fill(bodyColor[0], bodyColor[1], bodyColor[2]); rect(-14, -4 + bob, 28, 28, 6);
  fill(252, 224, 198); ellipse(0, -18 + bob, 26, 26); fill(30); ellipse(5, -20 + bob, 4, 5);
  pop();
  fill(255); stroke(0, 0, 0, 140); strokeWeight(3); textSize(13); text(label, x - textWidth(label) / 2, y - 54); noStroke();
}

function drawHelperSprite(x, y, label) {
  fill(255, 226, 94); ellipse(x, y, 30, 30);
  fill(40); ellipse(x - 5, y - 2, 4, 5); ellipse(x + 6, y - 2, 4, 5);
  fill(255, 244, 160); textSize(12); text(label, x - 14, y - 26);
}

function drawHUD() {
  fill(18, 22, 34, 195); rect(16, 14, 540, 42, 10);
  fill(60, 68, 86); rect(28, 25, 130, 20, 6);
  fill(hp > 40 ? [68, 198, 128] : [235, 86, 86]); rect(28, 25, (hp / maxHp) * 130, 20, 6);
  fill(255); textSize(13); text(`HP ${hp}/${maxHp}`, 42, 28);
  text(`總分：${score + memScore}  |  教室：${correctCount}/${answeredCount}  |  紀念館：${memCorrect}/${memAnswered}`, 170, 28);
  drawButton(825, 14, 118, 42, bgmEnabled ? "♪ BGM 開" : "♪ BGM 關", bgmEnabled ? [46, 140, 118] : [90, 96, 112]);
}

function drawTouchControls() {
  if (scene === SCENE_MAP3D) {
    drawButton(24, 548, 64, 50, "◀", [55, 65, 90]); drawButton(96, 548, 64, 50, "▶", [55, 65, 90]);
    drawButton(168, 548, 64, 50, "▲", [55, 65, 90]); drawButton(240, 548, 64, 50, "▼", [55, 65, 90]);
    return;
  }
  if (scene === SCENE_NIGHTMARKET) {
    drawButton(24, 548, 64, 50, "◀", [55, 65, 90]); drawButton(96, 548, 64, 50, "▶", [55, 65, 90]);
    drawButton(168, 548, 64, 50, "▲", [55, 65, 90]); drawButton(240, 548, 64, 50, "▼", [55, 65, 90]);
    drawButton(720, 548, 215, 50, "吃美食補體力", [218, 86, 52]);
    return;
  }
  if ((scene !== SCENE_CLASSROOM && scene !== SCENE_MEMORIAL) || activeQuiz) return;
  drawButton(24, 548, 64, 50, "◀", [55, 65, 90]); drawButton(96, 548, 64, 50, "▶", [55, 65, 90]);
  drawButton(168, 548, 64, 50, "▲", [55, 65, 90]); drawButton(240, 548, 64, 50, "▼", [55, 65, 90]);
  drawButton(720, 548, 105, 50, "抽題", [46, 166, 138]);
  drawButton(835, 548, 100, 50, "提示", [230, 152, 42]);
}

function drawButton(x, y, w, h, label, col) {
  fill(col[0], col[1], col[2]); rect(x, y, w, h, 8);
  fill(255); textSize(15); text(label, x + (w - textWidth(label)) / 2, y + (h - 17) / 2);
}

function drawParticles() {
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i]; p.x += p.vx; p.y += p.vy; p.life -= 1;
    fill(p.col[0], p.col[1], p.col[2], p.life * 4); ellipse(p.x, p.y, 8, 8);
    if (p.life <= 0) particles.splice(i, 1);
  }
}

function spawnParticles(x, y, col) {
  for (let i = 0; i < 18; i++) particles.push({ x, y, vx: random(-5, 5), vy: random(-6, 2), life: 55, col });
}

function ensureAudioAndBGM() {
  try {
    if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    if (audioCtx.state === "suspended") audioCtx.resume();
    if (bgmEnabled && !bgmTimer) {
      bgmTimer = setInterval(() => {
        if (!bgmEnabled || !audioCtx) return;
        const freq = bgmNotes[bgmStep % bgmNotes.length]; bgmStep++;
        const osc = audioCtx.createOscillator(), gain = audioCtx.createGain();
        osc.type = "sine"; osc.frequency.value = freq;
        gain.gain.setValueAtTime(0.035, audioCtx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.0008, audioCtx.currentTime + 0.55);
        osc.connect(gain); gain.connect(audioCtx.destination); osc.start(); osc.stop(audioCtx.currentTime + 0.58);
      }, 620);
    }
  } catch (e) {}
}

function playTone(freq, dur, type) {
  try {
    ensureAudioAndBGM();
    const osc = audioCtx.createOscillator(), gain = audioCtx.createGain();
    osc.type = type; osc.frequency.value = freq;
    gain.gain.setValueAtTime(0.11, audioCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + dur);
    osc.connect(gain); gain.connect(audioCtx.destination); osc.start(); osc.stop(audioCtx.currentTime + dur);
  } catch (e) {}
}

function keyPressed() {
  ensureAudioAndBGM();
  if (key === " " && scene === SCENE_MAP3D && atEntranceBuilding && atEntranceBuilding.targetScene) {
    startTransition(atEntranceBuilding.targetScene);
  } else if (key === " " && scene === SCENE_NIGHTMARKET) {
    eatNearestFoodStall();
  } else if (key === " " && scene === SCENE_MEMORIAL && !activeQuiz && memAnswered >= 6) {
    const g = memorialExitGate;
    if (dist(player.x, player.y, g.x + g.w / 2, g.y + g.h / 2) < 95) { startTransition(SCENE_MAP3D); return; }
  } else if (key === " " && (scene === SCENE_CLASSROOM || scene === SCENE_MEMORIAL) && !activeQuiz) {
    openQuizForNearestNpc();
  }
  if ((key === "h" || key === "H") && (scene === SCENE_CLASSROOM || scene === SCENE_MEMORIAL)) triggerHelper();
}

function mouseReleased() { mapTouchMove = { x: 0, z: 0 }; }

function mousePressed() {
  ensureAudioAndBGM();
  const mx = mouseX * (960 / width), my = mouseY * (620 / height);

  if (hit(mx, my, 825, 14, 118, 42)) { bgmEnabled = !bgmEnabled; return; }

  if (scene === SCENE_CUSTOMIZE) {
    if (hit(mx, my, 440, 218, 195, 46)) { avatarConfig.gender = "female"; avatarConfig.hairIndex = 0; return; }
    if (hit(mx, my, 655, 218, 195, 46)) { avatarConfig.gender = "male"; avatarConfig.hairIndex = 0; return; }
    for (let i = 0; i < 5; i++) {
      const bx = i < 3 ? 440 + i * 140 : 440 + (i - 3) * 140, by = i < 3 ? 326 : 382;
      if (hit(mx, my, bx, by, 128, 44)) { avatarConfig.hairIndex = i; return; }
    }
    if (hit(mx, my, 440, 464, 410, 52)) { startTransition(SCENE_MAP3D); return; }
    return;
  }

  if (scene === SCENE_MAP3D) {
    if (hit(mx, my, 655, 66, 120, 38)) { camYaw = 0; camPitch = 0.56; return; }
    if (hit(mx, my, 785, 66, 158, 38)) { startTransition(SCENE_CUSTOMIZE); return; }
    if (atEntranceBuilding && atEntranceBuilding.targetScene && hit(mx, my, 600, 418, 340, 54)) {
      startTransition(atEntranceBuilding.targetScene); return;
    }
    if (hit(mx, my, 24, 548, 64, 50)) mapTouchMove = { x: -1, z: 0 };
    if (hit(mx, my, 96, 548, 64, 50)) mapTouchMove = { x: 1, z: 0 };
    if (hit(mx, my, 168, 548, 64, 50)) mapTouchMove = { x: 0, z: -1 };
    if (hit(mx, my, 240, 548, 64, 50)) mapTouchMove = { x: 0, z: 1 };
    return;
  }

  if (scene === SCENE_GATE) {
    if (hit(mx, my, 430, 308, 165, 38)) { if (hp <= 0) hp = 60; startTransition(SCENE_MAP3D); return; }
    if (hit(mx, my, 620, 308, 160, 38)) {
      hp = maxHp; score = 0; answeredCount = 0; correctCount = 0; memScore = 0; memAnswered = 0; memCorrect = 0;
      failReason = ""; usedQuestionIds.clear(); usedMemorialIds.clear();
      npcs.forEach(n => (n.asked = 0)); memGuides.forEach(n => (n.asked = 0)); foodStalls.forEach(s => (s.bought = 0));
      activeQuiz = null; mapPlayerPos = { x: 0, z: 18 }; camYaw = 0; camPitch = 0.56;
      startTransition(SCENE_CUSTOMIZE); return;
    }
  }

  if (activeQuiz) {
    const labels = ["A", "B", "C", "D"];
    for (let i = 0; i < 4; i++) {
      const bx = i % 2 === 0 ? 160 : 495, by = i < 2 ? 236 : 302;
      if (hit(mx, my, bx, by, 310, 52)) { submitAnswer(labels[i]); return; }
    }
    if (hit(mx, my, 160, 382, 175, 42)) triggerHelper();
    return;
  }

  if (scene === SCENE_NIGHTMARKET) {
    if (hit(mx, my, 772, 68, 170, 38)) { startTransition(SCENE_MAP3D); return; }
    if (hit(mx, my, 24, 548, 64, 50)) { player.x = max(48, player.x - 32); player.dir = -1; }
    if (hit(mx, my, 96, 548, 64, 50)) { player.x = min(912, player.x + 32); player.dir = 1; }
    if (hit(mx, my, 168, 548, 64, 50)) player.y = max(155, player.y - 32);
    if (hit(mx, my, 240, 548, 64, 50)) player.y = min(520, player.y + 32);
    if (hit(mx, my, 720, 548, 215, 50)) eatNearestFoodStall();
    return;
  }

  if (scene === SCENE_CLASSROOM || scene === SCENE_MEMORIAL) {
    if (hit(mx, my, 772, 68, 170, 38)) { startTransition(SCENE_MAP3D); return; }
    if (scene === SCENE_MEMORIAL && memAnswered >= 6) {
      const g = memorialExitGate;
      if (hit(mx, my, g.x, g.y, g.w, g.h)) { startTransition(SCENE_MAP3D); return; }
    }
    const checkD = scene === SCENE_CLASSROOM;
    if (hit(mx, my, 24, 548, 64, 50) && (!checkD || !collidesDesk(player.x - 32, player.y))) { player.x -= 32; player.dir = -1; }
    if (hit(mx, my, 96, 548, 64, 50) && (!checkD || !collidesDesk(player.x + 32, player.y))) { player.x += 32; player.dir = 1; }
    if (hit(mx, my, 168, 548, 64, 50) && (!checkD || !collidesDesk(player.x, player.y - 32))) player.y -= 32;
    if (hit(mx, my, 240, 548, 64, 50) && (!checkD || !collidesDesk(player.x, player.y + 32))) player.y += 32;
    if (hit(mx, my, 720, 548, 105, 50)) openQuizForNearestNpc();
    if (hit(mx, my, 835, 548, 100, 50)) triggerHelper();
  }
}

function hit(mx, my, x, y, w, h) {
  return mx >= x && mx <= x + w && my >= y && my <= y + h;
}