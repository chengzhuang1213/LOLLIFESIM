const DATA = window.ESPORTS_DATA || { teams: {}, players: {}, championTags: [] };

const START_YEAR = 2011;
const START_AGE = 13;
const END_YEAR = 2025;
const MIN_ACADEMY_AGE = 15;
const MAX_ACADEMY_AGE = 18;
const ROSTER_ROLES = ["top", "jungle", "mid", "adc", "support"];
const PRO_STAGES = ["春季赛", "MSI期间", "夏季赛期间", "世界赛期间", "转会期"];
const GROWTH_CURVES = ["早熟型", "线性型", "大器晚成型"];
const RANKS = ["青铜", "白银", "黄金", "铂金", "翡翠", "钻石", "国服大师", "国服宗师", "国服王者", "韩服大师", "韩服宗师", "韩服王者"];
const RANK_THRESHOLDS = [-50, -25, 0, 25, 50, 75, 100, 130, 165, 205, 250, 300];
const ACADEMY_MIN_RANK_INDEX = RANKS.indexOf("国服王者");
const ACADEMY_SIGN_RANK_INDEX = RANKS.indexOf("国服大师");

const ROLES = {
  top: { label: "上单", weights: { talent: 1.18, discipline: 1.02, ambition: 1.08, social: 0.88, mental: 1.1 } },
  jungle: { label: "打野", weights: { talent: 1.05, discipline: 1, ambition: 1.05, social: 1.08, mental: 1.14 } },
  mid: { label: "中单", weights: { talent: 1.22, discipline: 0.98, ambition: 1.12, social: 0.92, mental: 1.08 } },
  adc: { label: "ADC", weights: { talent: 1.28, discipline: 1.04, ambition: 1.06, social: 0.86, mental: 1.1 } },
  support: { label: "辅助", weights: { talent: 0.9, discipline: 1.02, ambition: 0.98, social: 1.32, mental: 1.16 } }
};

const STAT_META = [
  ["talent", "天赋"],
  ["discipline", "自制力"],
  ["ambition", "野心"],
  ["social", "情商"],
  ["mental", "心态"]
];

const TALENTS = [
  { name: "天才少年", type: "good", effect: "天赋成长更快，试训更容易被注意", mod: { talentGrowth: 0.12 } },
  { name: "游戏鬼才", type: "good", effect: "更容易触发理解突破", mod: { talentGrowth: 0.1, clutch: 3 } },
  { name: "大赛型选手", type: "good", effect: "关键比赛额外加成", mod: { clutch: 8 } },
  { name: "电竞圣体", type: "good", effect: "训练收益提升", mod: { training: 0.1 } },
  { name: "自律怪", type: "good", effect: "自制力成长更快，摆烂概率降低", mod: { disciplineGrowth: 0.12, lazy: -0.08 } },
  { name: "压力怪", type: "bad", effect: "大赛容易失常", mod: { clutch: -8 } },
  { name: "摆烂大师", type: "bad", effect: "训练概率偷懒", mod: { lazy: 0.18 } },
  { name: "玻璃心", type: "bad", effect: "连败容易崩溃", mod: { tilt: 0.2 } },
  { name: "三分钟热度", type: "bad", effect: "成长速度下降", mod: { training: -0.12 } }
];

const TEAM_REQUIREMENTS = {
  JDG: 90,
  BLG: 88,
  TES: 86,
  RNG: 84,
  EDG: 82,
  IG: 78,
  FPX: 76,
  WE: 72,
  OMG: 70,
  LGD: 68
};

const TEAM_TIERS = {
  S: ["JDG", "BLG", "TES", "RNG", "EDG"],
  A: ["IG", "FPX", "WE"],
  B: ["OMG", "LGD"]
};

const ALPHA_EVENT_TYPES = {
  rank_event: "排位事件",
  academy_event: "青训事件",
  training_event: "训练事件",
  transfer_event: "转会事件",
  team_event: "队内事件",
  tournament_event: "赛事事件",
  state_event: "状态事件",
  life_event: "人生事件"
};

const EVENT_TYPE_CHILDREN = {
  rank_event: ["上分", "掉分", "被发现", "连胜", "连败", "职业选手OB"],
  academy_event: ["试训", "青训签约", "青训失败", "青训超募", "一队考察", "挖角"],
  training_event: ["坚持Rank", "主动复盘", "加练", "摆烂", "放纵"],
  transfer_event: ["续约", "降薪续约", "豪门邀请", "弱队邀请", "等待报价", "无人问津"],
  team_event: ["争首发", "教练评价", "队友矛盾", "队友帮助", "队内地位"],
  tournament_event: ["校赛", "网吧赛", "青训赛", "LPL", "MSI", "Worlds"],
  state_event: ["接近巅峰", "达到巅峰", "开始下滑", "进入谷底"],
  life_event: ["高考", "家长压力", "退学", "职业合同", "退役决定"]
};

let state = null;
let autoTimer = null;

const els = {
  canvas: document.querySelector("#riftCanvas"),
  homeView: document.querySelector("#homeView"),
  gameView: document.querySelector("#gameView"),
  playerName: document.querySelector("#playerName"),
  roleSelect: document.querySelector("#roleSelect"),
  homeStartBtn: document.querySelector("#homeStartBtn"),
  testGeneralBtn: document.querySelector("#testGeneralBtn"),
  testStarBtn: document.querySelector("#testStarBtn"),
  reviewBtn: document.querySelector("#reviewBtn"),
  reviewHint: document.querySelector("#reviewHint"),
  homeBtn: document.querySelector("#homeBtn"),
  newLifeBtn: document.querySelector("#newLifeBtn"),
  startBtn: document.querySelector("#startBtn"),
  nextBtn: document.querySelector("#nextBtn"),
  autoBtn: document.querySelector("#autoBtn"),
  ageLabel: document.querySelector("#ageLabel"),
  pathLabel: document.querySelector("#pathLabel"),
  rankLabel: document.querySelector("#rankLabel"),
  lockedName: document.querySelector("#lockedName"),
  lockedRole: document.querySelector("#lockedRole"),
  statsGrid: document.querySelector("#statsGrid"),
  powerLabel: document.querySelector("#powerLabel"),
  talentCount: document.querySelector("#talentCount"),
  talentList: document.querySelector("#talentList"),
  careerLabel: document.querySelector("#careerLabel"),
  careerBox: document.querySelector("#careerBox"),
  timeline: document.querySelector("#timeline"),
  trophyRack: document.querySelector("#trophyRack")
};

function rand(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function pick(list) {
  return list[rand(0, list.length - 1)];
}

function chance(rate) {
  return Math.random() < rate;
}

function clamp(value, min = 0, max = 100) {
  return Math.max(min, Math.min(max, value));
}

function ageFromYear(year) {
  return START_AGE + (year - START_YEAR);
}

function sumMods(key) {
  return (state?.talents || []).reduce((total, talent) => total + (talent.mod[key] || 0), 0);
}

function createStats() {
  const stats = {};
  STAT_META.forEach(([key]) => {
    stats[key] = rand(30, 60);
  });
  const spikeKey = pick(["talent", "discipline", "ambition", "social", "mental"]);
  stats[spikeKey] = clamp(stats[spikeKey] + rand(7, 15), 0, 99);
  return stats;
}

function createTalents() {
  const pool = [...TALENTS];
  const count = rand(1, 3);
  return Array.from({ length: count }, () => pool.splice(rand(0, pool.length - 1), 1)[0]);
}

function createHiddenGrowthProfile(testRoute = "") {
  const peakAge = testRoute === "star" ? rand(21, 25) : testRoute === "general" ? rand(20, 26) : rand(17, 26);
  const ceilingRoll = testRoute === "star" ? 0.99 : testRoute === "general" ? 0.7 : Math.random();
  let careerCeiling = "普通人";
  let careerCeilingRank = 0;
  if (ceilingRoll >= 0.95) {
    careerCeiling = "明星选手";
    careerCeilingRank = 4;
  } else if (ceilingRoll >= 0.8) {
    careerCeiling = "LPL水平";
    careerCeilingRank = 3;
  } else if (ceilingRoll >= 0.6) {
    careerCeiling = "青训水平";
    careerCeilingRank = 2;
  } else if (ceilingRoll >= 0.5) {
    careerCeiling = "主播";
    careerCeilingRank = 1;
  }
  return {
    peakAge,
    collapseAge: rand(peakAge + 1, 30),
    growthCurve: pick(GROWTH_CURVES),
    careerCeiling,
    careerCeilingRank,
    curveNoticeAge: null
  };
}

function familySupportProfile() {
  const roll = Math.random();
  if (roll < 0.12) return { level: "极低", score: 15, studyPressure: 82, text: "父母强烈反对电竞，经常限制你的游戏时间。" };
  if (roll < 0.3) return { level: "较低", score: 35, studyPressure: 68, text: "家里更希望你把精力放在学业上。" };
  if (roll < 0.68) return { level: "普通", score: 55, studyPressure: 52, text: "家里不太理解电竞，但只要成绩别太差，也不会过多干涉。" };
  if (roll < 0.9) return { level: "较高", score: 75, studyPressure: 38, text: "父母愿意给你一定空间，也会关注你的比赛。" };
  return { level: "极高", score: 92, studyPressure: 24, text: "父母支持你的电竞兴趣，甚至愿意陪你参加试训。" };
}

function initialRankSeed() {
  const roll = Math.random();
  if (roll >= 0.992) return { rankPoints: 104, label: "国服大师", bonus: 16 };
  if (roll >= 0.965) return { rankPoints: 82, label: "钻石", bonus: 12 };
  if (roll >= 0.91) return { rankPoints: 58, label: "翡翠", bonus: 8 };
  if (roll >= 0.74) return { rankPoints: 34, label: "铂金", bonus: 4 };
  if (roll >= 0.45) return { rankPoints: 10, label: "黄金", bonus: 0 };
  if (roll >= 0.18) return { rankPoints: -15, label: "白银", bonus: -3 };
  return { rankPoints: -40, label: "青铜", bonus: -6 };
}

function testRankSeed(testRoute = "") {
  if (testRoute === "star") return { rankPoints: 108, label: "国服大师", bonus: 22 };
  if (testRoute === "general") return { rankPoints: 84, label: "钻石", bonus: 14 };
  return initialRankSeed();
}

function boostTestStats(stats, testRoute = "") {
  if (testRoute === "star") {
    return {
      talent: rand(78, 88),
      discipline: rand(66, 78),
      ambition: rand(76, 88),
      social: rand(58, 74),
      mental: rand(72, 86)
    };
  }
  if (testRoute === "general") {
    return {
      talent: rand(54, 64),
      discipline: rand(50, 62),
      ambition: rand(52, 64),
      social: rand(46, 60),
      mental: rand(52, 64)
    };
  }
  return stats;
}

function rawWeightedPower(stats = state.stats) {
  const weights = ROLES[state.role].weights;
  const totalWeight = STAT_META.reduce((sum, [key]) => sum + (weights[key] || 1), 0);
  return Math.round(STAT_META.reduce((total, [key]) => total + stats[key] * (weights[key] || 1), 0) / totalWeight);
}

function weightedPower(stats = state.stats) {
  const base = rawWeightedPower(stats);
  const proBonus = state?.league === "LPL" ? 4 : 0;
  const rankBonus = Math.max(0, Math.floor(((state?.rankPoints || 0) + (state?.competitionScore || 0) * 0.55) / 28)) * 1.2;
  const trophyBonus = (state?.trophies?.length || 0) * 1.5 + (state?.worldsTitles || 0) * 4;
  const destinyLimit = 68 + (state?.careerCeilingRank || 0) * 8;
  return clamp(Math.round(Math.min(base + proBonus + rankBonus + trophyBonus, destinyLimit)), 0, 99);
}

function rankIndex() {
  if (!state) return 0;
  const score = state.rankPoints + state.competitionScore * 0.35;
  let index = 0;
  RANK_THRESHOLDS.forEach((threshold, thresholdIndex) => {
    if (score >= threshold) index = thresholdIndex;
  });
  return clamp(index, 0, RANKS.length - 1);
}

function currentRank() {
  return RANKS[rankIndex()];
}

function curveGrowthMultiplier() {
  const age = state.age;
  const distanceToPeak = state.peakAge - age;
  let multiplier = 1;
  if (state.growthCurve === "早熟型") multiplier = age <= 17 ? 1.32 : age <= state.peakAge ? 1.1 : 0.82;
  if (state.growthCurve === "大器晚成型") multiplier = age < state.peakAge - 3 ? 0.72 : age <= state.peakAge ? 1.22 : 0.9;
  if (distanceToPeak <= 1 && distanceToPeak >= 0) multiplier += 0.22;
  if (age > state.peakAge) multiplier -= Math.min(0.34, (age - state.peakAge) * 0.08);
  if (age >= state.collapseAge) multiplier -= 0.55 + Math.min(0.28, (age - state.collapseAge) * 0.08);
  return Math.max(0.18, multiplier);
}

function applyStatShift(changes) {
  Object.entries(changes).forEach(([key, amount]) => {
    if (state.stats[key] == null) return;
    state.stats[key] = clamp(state.stats[key] + amount, 0, 99);
  });
}

function impactText(changes = {}) {
  return Object.entries(changes)
    .map(([key, value]) => {
      const label = STAT_META.find(([statKey]) => statKey === key)?.[1] || key;
      return `${label}${value > 0 ? "+" : ""}${value}`;
    })
    .join("，");
}

function markEvent(type, text) {
  const label = ALPHA_EVENT_TYPES[type] || type;
  if (state) {
    state.eventCounts[type] = (state.eventCounts[type] || 0) + 1;
  }
  return `【${label}】${text}`;
}

function typedShift(type, text, changes = {}, extra = "") {
  applyStatShift(changes);
  const impact = impactText(changes);
  return `${markEvent(type, text)}${impact || extra ? `（${[impact, extra].filter(Boolean).join("；")}）` : ""}`;
}

function detectEventTypes(text = "") {
  const value = String(text);
  const types = [];
  const add = (type) => {
    if (!types.includes(type)) types.push(type);
  };
  if (/排位|上分|掉分|连胜|连败|王者|大师|国服|OB|Rank/.test(value)) add("rank_event");
  if (/青训|试训|超募|职业体系/.test(value)) add("academy_event");
  if (/训练|复盘|加练|偷懒|摆烂|放假|状态|Rank/.test(value)) add("training_event");
  if (/转会|合同|报价|签约|续约|自由人|谈判|转投|豪门|弱队/.test(value)) add("transfer_event");
  if (/队友|教练|首发|替补|板凳|队伍|基地|矛盾|评价|指导/.test(value)) add("team_event");
  if (/校赛|网吧赛|LPL|MSI|世界赛|Worlds|春季赛|夏季赛|第五局|远古龙|冠军|四强|小组赛/.test(value)) add("tournament_event");
  if (/巅峰|下滑|谷底|恢复|疲惫|年轻选手|吸氧|反应速度|最佳状态/.test(value)) add("state_event");
  if (/父母|家庭|高考|学业|退学|退役|结局|人生|大学|职业梦|窗口|未完待续/.test(value)) add("life_event");
  return types;
}

function applyEventTypeLabels(text = "") {
  const value = String(text);
  if (!value || value.includes("【")) return value;
  const types = detectEventTypes(value);
  if (!types.length) return value;
  return `${types.map((type) => `【${ALPHA_EVENT_TYPES[type] || type}】`).join("")}${value}`;
}

function toSecondPerson(text = "") {
  if (!state) return text;
  return String(text)
    .replaceAll(state.name, "你")
    .replace(/他的/g, "你的")
    .replace(/他在/g, "你在")
    .replace(/他把/g, "你把")
    .replace(/他从/g, "你从")
    .replace(/他没/g, "你没")
    .replace(/他/g, "你");
}

function log(turn, event, delta = "", ending = false) {
  const li = document.createElement("li");
  if (ending) li.classList.add("ending");
  const cleanEvent = toSecondPerson(applyEventTypeLabels(event));
  const cleanDelta = toSecondPerson(applyEventTypeLabels(delta));
  li.innerHTML = `
    <div class="turn">${turn}</div>
    <div class="event">${cleanEvent}</div>
    ${cleanDelta ? `<div class="delta">${cleanDelta}</div>` : ""}
  `;
  els.timeline.prepend(li);
}

function rosterFor(teamId, year = state?.year) {
  return DATA.teams[teamId]?.rosters?.[year] || null;
}

function validateRoster(year, teamId) {
  const errors = [];
  const roster = DATA.teams[teamId]?.rosters?.[year];
  if (roster == null) return errors;
  if (typeof roster !== "object" || Array.isArray(roster)) return [`${teamId}_${year}: roster must be an object or null`];

  const seen = new Map();
  ROSTER_ROLES.forEach((role) => {
    const playerId = roster[role];
    if (!playerId) {
      errors.push(`${teamId}_${year}: missing ${role}`);
      return;
    }
    if (playerId !== String(playerId).toLowerCase()) errors.push(`${teamId}_${year}: player id "${playerId}" should be lowercase`);
    if (!DATA.players[playerId]) errors.push(`${teamId}_${year}: player id "${playerId}" does not exist`);
    if (seen.has(playerId)) errors.push(`${teamId}_${year}: duplicated player "${playerId}" in ${seen.get(playerId)} and ${role}`);
    seen.set(playerId, role);
  });
  Object.keys(roster).forEach((role) => {
    if (!ROSTER_ROLES.includes(role)) errors.push(`${teamId}_${year}: unknown role "${role}"`);
  });
  return errors;
}

function validateAllRosters() {
  return Object.keys(DATA.teams).flatMap((teamId) => {
    const rosters = DATA.teams[teamId].rosters || {};
    return Object.keys(rosters).flatMap((year) => validateRoster(Number(year), teamId));
  });
}

function availableTeamsForYear(year = state.year) {
  return Object.keys(DATA.teams).filter((teamId) => rosterFor(teamId, year));
}

function teamTier(teamId) {
  return Object.entries(TEAM_TIERS).find(([, teams]) => teams.includes(teamId))?.[0] || "B";
}

function teamRequirement(teamId, league = "academy") {
  const base = TEAM_REQUIREMENTS[teamId] || 70;
  return league === "LPL" ? base : Math.max(58, base - 18);
}

function createAcademyMetrics() {
  return {
    scrimRating: 50,
    rankState: 50,
    coachTrust: 50,
    teammateRelation: 50,
    lplConsideration: 45,
    crisis: 0
  };
}

function academyMetric(key) {
  return state?.academyMetrics?.[key] ?? createAcademyMetrics()[key] ?? 50;
}

function shiftAcademyMetrics(changes = {}) {
  state.academyMetrics = state.academyMetrics || createAcademyMetrics();
  Object.entries(changes).forEach(([key, value]) => {
    const min = key === "crisis" ? 0 : 0;
    const max = key === "crisis" ? 10 : 100;
    state.academyMetrics[key] = clamp((state.academyMetrics[key] ?? createAcademyMetrics()[key] ?? 50) + value, min, max);
  });
}

function eligibleTeamsForOffer(league = "academy", year = state.year) {
  recalculateDestiny();
  if (state.testRoute === "star") {
    const teams = availableTeamsForYear(year);
    if (league === "academy") return teams.filter((teamId) => ["S", "A"].includes(teamTier(teamId)));
    if (league === "LPL") return teams.filter((teamId) => teamTier(teamId) === "S");
  }
  if (state.testRoute === "general") {
    const teams = availableTeamsForYear(year);
    if (league === "academy") return teams.filter((teamId) => ["A", "B"].includes(teamTier(teamId)));
    if (league === "LPL") return teams.filter((teamId) => ["A", "B"].includes(teamTier(teamId)));
  }
  if (league === "academy" && state.careerCeilingRank < 2) return [];
  if (league === "LPL" && state.careerCeilingRank < 3) return [];
  const score = league === "academy" ? academyRecruitScore() : lplOfferScore() + (state.destinyScore - 60) * 0.28;
  return availableTeamsForYear(year).filter((teamId) => score >= teamRequirement(teamId, league));
}

function pickOfferTeam(league = "academy", year = state.year) {
  const teams = eligibleTeamsForOffer(league, year);
  if (!teams.length) return null;
  const recruitType = league === "academy" ? academyRecruitType() : null;
  if (recruitType === "super") {
    const sTeams = teams.filter((teamId) => teamTier(teamId) === "S");
    if (sTeams.length) return pick(sTeams);
  }
  if (recruitType === "priority") {
    const topTeams = teams.filter((teamId) => ["S", "A"].includes(teamTier(teamId)));
    if (topTeams.length) return pick(topTeams);
  }
  return pick(teams);
}

function playerHandle(playerId) {
  return DATA.players[playerId]?.handle || DATA.players[playerId]?.name || playerId;
}

function rosterText(teamId, year = state.year) {
  const roster = rosterFor(teamId, year);
  if (!roster) return `${teamId}在${year}年还不存在。`;
  return `当前阵容：${ROSTER_ROLES.map((role) => `${role} ${playerHandle(roster[role])}`).join(" / ")}`;
}

function currentTeammate() {
  const roster = rosterFor(state.team);
  if (!roster) return "";
  return playerHandle(pick(Object.values(roster)));
}

function replacementText() {
  if (!state.replacedPlayer) return "";
  return `${playerHandle(state.replacedPlayer)}离开首发位置，你正式顶上${ROLES[state.role].label}。`;
}

function joinTeam(teamId, league) {
  const roster = rosterFor(teamId);
  state.team = teamId;
  state.league = league;
  state.replacedPlayer = league === "LPL" ? roster?.[state.role] || null : null;
  if (league === "青训") {
    state.academyEntryAge = state.age;
    state.academyGrowthMod = academyGrowthModifier(state.age);
  }
}

function academyGrowthModifier(age) {
  if (age <= 15) return 1.34;
  if (age === 16) return 1.12;
  if (age === 17) return 0.92;
  return 0.74;
}

function createChampionPool(role) {
  const base = {
    top: ["solo", "splitpush", "teamfight"],
    jungle: ["jungle", "skirmish", "engage"],
    mid: ["mechanics", "macro", "teamfight"],
    adc: ["marksman", "bot", "lateGame"],
    support: ["support", "vision", "engage"]
  };
  return [...(base[role] || []), pick(["mechanics", "teamfight", "discipline"])];
}

function formatTurn() {
  if (!state) return `${START_YEAR}年 ${START_AGE}岁 上半年`;
  const ageText = `${state.year}年 ${state.age}岁`;
  if (state.phase === "pro") return `${ageText} ${state.season}`;
  return `${ageText} ${state.half}`;
}

function train() {
  const gains = {};
  const talentEdge = Math.max(0, state.stats.talent - 50) / 100;
  const disciplineEdge = Math.max(0, state.stats.discipline - 45) / 100;
  const ambitionEdge = Math.max(0, state.stats.ambition - 52) / 120;
  const trainingBoost = sumMods("training") || 0;
  const lazyRate = clamp(0.22 - disciplineEdge - trainingBoost + Math.max(0, sumMods("lazy") || 0), 0.02, 0.5);
  const lazyTurn = chance(lazyRate);

  STAT_META.forEach(([key]) => {
    gains[key] = 0;
    if (lazyTurn && key !== "mental") return;
    let chanceToGrow = 0.18 + talentEdge * 0.22 + disciplineEdge * 0.18 + trainingBoost;
    if (key === "talent") chanceToGrow += sumMods("talentGrowth") || 0;
    if (key === "discipline") chanceToGrow += sumMods("disciplineGrowth") || 0;
    if (key === "ambition") chanceToGrow += state.phase === "pro" ? 0.08 : 0.02;
    if (key === "social") chanceToGrow += state.team ? 0.07 : 0;
    if (key === "mental") chanceToGrow += ambitionEdge * 0.08;
    if (state.team && state.age <= (state.academyEntryAge || 0) + 1) chanceToGrow *= state.academyGrowthMod || 1;
    chanceToGrow *= curveGrowthMultiplier();
    if (!chance(chanceToGrow)) return;
    gains[key] = chance(0.88) ? 1 : 2;
    state.stats[key] = clamp(state.stats[key] + gains[key], 0, 99);
  });

  if (lazyTurn) {
    state.stats.discipline = clamp(state.stats.discipline - rand(1, 3), 0, 99);
    gains.discipline = (gains.discipline || 0) - 1;
  }
  return { gains, lazyTurn };
}

function trainingStory(gains, lazyTurn) {
  if (lazyTurn) {
    if (state.stats.discipline <= 42) return typedShift("training_event", "你连续玩了几天别的游戏，训练计划被打乱，状态往下掉。", { discipline: -1, talent: -1 });
    return markEvent("training_event", "你这段时间训练偷懒，虽然没有彻底崩盘，但成长明显慢了下来。");
  }
  const total = Object.values(gains).reduce((sum, value) => sum + Math.max(0, value), 0);
  if (state.stats.discipline >= 66 && total > 0) return markEvent("training_event", "放假期间你坚持Rank和复盘，训练收益开始体现在细节里。");
  if (state.stats.ambition >= 66 && chance(0.45)) return typedShift("training_event", "你主动研究版本和强队录像，想把自己从普通高手逼到职业标准。", { ambition: 1, talent: 1 });
  if (total >= 3) return markEvent("training_event", "你这段时间训练质量很高，几个短板都有明显进步。");
  return "";
}

function playRanked() {
  const before = rankIndex();
  const power = weightedPower();
  const result = power + rand(-18, 18) + (state.stats.mental - 50) / 12 + (state.stats.talent - 50) / 14 + sumMods("clutch") * 0.2;
  let delta = 0;
  let text = "";

  if (result >= 90) {
    delta = rand(14, 26);
    state.rankPoints += delta;
    state.competitionScore += rand(2, 5);
    text = pick(["你打出一波夸张连胜，排位分像压不住一样往上涨。", "你在高分局连续接管比赛，开始有人在OB里提到你的ID。"]);
    applyStatShift({ talent: 1, ambition: 1 });
  } else if (result >= 68) {
    delta = rand(6, 12);
    state.rankPoints += delta;
    text = pick(["你稳定上分，虽然不算惊艳，但每一天都比昨天更接近职业门槛。", "你靠着几场关键团战把分打了回来，状态慢慢变热。"]);
    applyStatShift({ mental: 1 });
  } else if (result >= 44) {
    delta = rand(-3, 3);
    state.rankPoints += delta;
    text = "排位起伏不大，你有赢有输，也继续在普通玩家和职业梦想之间摇摆。";
  } else {
    delta = -rand(5, 12);
    state.rankPoints += delta;
    state.losses += 1;
    text = pick(["你遭遇连败，几把关键局都在最后一波团战里崩掉。", "你掉分严重，开始怀疑自己是不是没有想象中那么有天赋。"]);
    applyStatShift({ mental: state.stats.mental <= 42 ? -2 : -1 });
  }

  const after = rankIndex();
  if (after > before && after >= 5) {
    state.competitionScore += (after - before) * 3;
    text += ` 你打上${RANKS[after]}，青训关注度明显提升。`;
  }
  if (after >= 9 && chance(0.22)) {
    state.competitionScore += 8;
    text += " 一名职业选手在直播OB时提到你，说这个新人对线很敢打。";
  }
  return markEvent("rank_event", `${text} 排位变化：${delta > 0 ? "+" : ""}${delta}。`);
}

function weightedPick(items) {
  const total = items.reduce((sum, item) => sum + item.weight, 0);
  let roll = Math.random() * total;
  for (const item of items) {
    roll -= item.weight;
    if (roll <= 0) return item.value;
  }
  return items[items.length - 1].value;
}

function rememberEarlyEvent(id) {
  state.recentEarlyEvents.push(id);
  if (state.recentEarlyEvents.length > 5) state.recentEarlyEvents.shift();
}

function chooseEarlyEvent(candidates) {
  const fresh = candidates.filter((event) => !state.recentEarlyEvents.includes(event.id));
  const pool = fresh.length ? fresh : candidates;
  const chosen = weightedPick(pool.map((event) => ({ value: event, weight: event.weight })));
  rememberEarlyEvent(chosen.id);
  return chosen.run();
}

function campusEvents() {
  return [
    {
      id: "campus-class-cup",
      weight: 12,
      run() {
        state.competitionScore += rand(2, 5);
        return typedShift("tournament_event", "班级举办英雄联盟比赛，你一路闯入决赛，第一次发现自己在同龄人里真的很能打。", { ambition: 1, mental: 1 });
      }
    },
    {
      id: "campus-esports-club",
      weight: 10,
      run() {
        state.competitionScore += rand(1, 4);
        return typedShift("life_event", "学校电竞社邀请你参加社团活动，你在几场内战里打出了名气。", { social: 1, talent: 1 });
      }
    },
    {
      id: "campus-teacher-caught",
      weight: 8,
      run() {
        state.rankPoints = Math.max(-35, state.rankPoints - rand(2, 5));
        return typedShift("life_event", "晚自习你偷看比赛录像，被老师抓了个正着。接下来几周，你能碰电脑的时间明显变少。", { discipline: -1, mental: -1 });
      }
    },
    {
      id: "campus-classmate-challenge",
      weight: 10,
      run() {
        state.competitionScore += rand(1, 3);
        return typedShift("rank_event", "同学不服你在班里的名气，约你放学后Solo。你赢得干净利落，第二天整个年级都知道了。", { talent: 1 });
      }
    },
    {
      id: "campus-night-study",
      weight: 8,
      run() {
        return typedShift("life_event", "晚自习结束后，你和几个同学躲在走廊讨论LPL比赛，职业梦第一次变得像一件可以认真想的事。", { ambition: 1 });
      }
    }
  ];
}

function internetCafeEvents() {
  if (state.year > 2016) return [];
  return [
    {
      id: "cafe-solo-king",
      weight: 12,
      run() {
        state.competitionScore += rand(3, 7);
        return typedShift("tournament_event", "你连续三个月霸占网吧Solo榜第一，老板开始免你的部分网费。", { talent: 1, ambition: 1 });
      }
    },
    {
      id: "cafe-night-run",
      weight: 8,
      run() {
        state.rankPoints += rand(3, 8);
        return typedShift("rank_event", "周末你在网吧通宵冲分，天亮时终于打出一波连胜。", { mental: 1, discipline: -1 });
      }
    },
    {
      id: "cafe-local-master",
      weight: 9,
      run() {
        return typedShift("rank_event", "网吧里一个高分路人看了你几局，指出你对线太急。你嘴上不服，回家后却偷偷改了打法。", { talent: 1, mental: 1 });
      }
    },
    {
      id: "cafe-tournament-one-and-done",
      weight: 7,
      run() {
        state.competitionScore += 1;
        return typedShift("tournament_event", "你第一次参加网吧赛，第一轮就被更老练的队伍打回家。那天你意识到Rank强不等于比赛强。", { mental: 1, ambition: 1 });
      }
    }
  ];
}

function historyEvents() {
  const timeline = {
    2011: "S1的故事还很遥远，但网吧里越来越多人开始谈论《英雄联盟》。你感觉一股新的浪潮正在靠近。",
    2012: "IPL5和远古赛事的录像在玩家之间流传，你第一次意识到这游戏真的能打成比赛。",
    2013: "Faker横空出世。你看着劫的双影操作，第一次觉得职业选手像另一个物种。",
    2014: "三星白统治世界。那种近乎冷酷的运营让你明白，比赛不是只靠操作。",
    2015: "LPL热度越来越高，身边讨论职业比赛的人明显多了起来。",
    2016: "越来越多俱乐部开始重视青训，你听说高分路人真的可能被试训。",
    2017: "鸟巢的遗憾让很多玩家沉默，你也第一次认真想过LPL到底离冠军有多远。",
    2018: "IG拿下LPL首个世界冠军。那天之后，很多少年都觉得梦突然变近了。",
    2019: "FPX夺冠，团队和体系成为所有人讨论的关键词。",
    2021: "EDG夺得世界冠军。你看着屏幕上的银龙骑士，心里某个地方被狠狠点燃。"
  };
  if (!timeline[state.year]) return [];
  return [{
    id: `history-${state.year}`,
    weight: 10,
    run() {
      return markEvent("life_event", timeline[state.year]);
    }
  }];
}

function familyEvents() {
  const family = state.familySupportLevel;
  const events = [
    {
      id: "family-entertainment",
      weight: family === "普通" ? 12 : 7,
      run() {
        return typedShift("life_event", "父母认为游戏只是娱乐，只要你别影响成绩，就暂时不会多管。", { mental: 1 });
      }
    },
    {
      id: "family-tutoring",
      weight: family === "极低" || family === "较低" ? 14 : 6,
      run() {
        state.rankPoints = Math.max(-40, state.rankPoints - rand(2, 6));
        return typedShift("life_event", "家里给你报了补习班，你的Rank时间被压缩，但成绩压力暂时缓了一些。", { discipline: 1, ambition: -1 });
      }
    },
    {
      id: "family-keyboard",
      weight: family === "极低" ? 14 : 3,
      run() {
        state.rankPoints = Math.max(-45, state.rankPoints - rand(4, 8));
        return typedShift("life_event", "父亲没收了你的键盘。你第一次感觉职业梦和家庭之间隔着一堵墙。", { mental: -2, ambition: 1 });
      }
    },
    {
      id: "family-new-pc",
      weight: family === "极高" || family === "较高" ? 14 : 4,
      run() {
        state.rankPoints += rand(2, 6);
        return typedShift("life_event", "父母为你换了更好的电脑。你嘴上说只是玩得顺一点，心里却开始认真规划训练时间。", { discipline: 1, talent: 1 });
      }
    },
    {
      id: "family-exam-pressure",
      weight: state.age >= 16 ? 12 : 5,
      run() {
        return typedShift("life_event", "高考压力第一次真实地压到你面前。你发现自己不能只用一句热爱解释所有选择。", { mental: -1, discipline: 1 });
      }
    }
  ];
  return events;
}

function friendEvents() {
  const friend = pick(state.friends);
  return [
    {
      id: "friend-summer-stack",
      weight: 10,
      run() {
        state.rankPoints += rand(2, 6);
        return typedShift("life_event", `暑假里，${friend}每天拉你五排。你们打到凌晨，也把彼此的青春熬得很亮。`, { social: 1, mental: 1 });
      }
    },
    {
      id: "friend-quit",
      weight: 8,
      run() {
        return typedShift("life_event", `${friend}决定准备高考。你们已经很久没有一起开黑了。`, { mental: -1, ambition: 1 });
      }
    },
    {
      id: "friend-master",
      weight: 7,
      run() {
        state.competitionScore += rand(1, 3);
        return typedShift("rank_event", `${friend}先你一步打上国服大师。你有点不服，也开始更认真地研究自己的问题。`, { ambition: 1, talent: 1 });
      }
    },
    {
      id: "friend-pro-rumor",
      weight: state.age >= 16 ? 6 : 2,
      run() {
        state.competitionScore += rand(2, 5);
        return typedShift("academy_event", `${friend}说有个高分路人被俱乐部试训了。这个消息在你心里盘旋了很久。`, { ambition: 1 });
      }
    }
  ];
}

function choiceEvents() {
  if (state.age < 15) return [];
  return [
    {
      id: "choice-summer-rank",
      weight: 8,
      run() {
        state.rankPoints += rand(5, 10);
        return typedShift("life_event", "暑假开始，你选择疯狂Rank。开学时你黑眼圈很重，但段位确实上去了。", { talent: 1, discipline: -1, ambition: 1 });
      }
    },
    {
      id: "choice-balanced",
      weight: 8,
      run() {
        return typedShift("life_event", "高二这一年，你决定两头兼顾。每天留一点时间学习，也留一点时间训练。", { discipline: 1, mental: 1 });
      }
    },
    {
      id: "choice-exam-first",
      weight: 7,
      run() {
        state.rankPoints = Math.max(-30, state.rankPoints - rand(2, 5));
        return typedShift("life_event", "你暂时把高考放在第一位。职业梦没有消失，只是被你塞进了更深的抽屉。", { discipline: 1, ambition: -1 });
      }
    }
  ];
}

function academyPrepEvents() {
  if (state.age < MIN_ACADEMY_AGE) return [];
  return [
    {
      id: "academy-video",
      weight: 7,
      run() {
        state.competitionScore += rand(1, 4);
        return typedShift("academy_event", "你把几场高分局录像剪出来投给青训邮箱。没有回音，但你第一次主动向职业体系伸手。", { ambition: 1 });
      }
    },
    {
      id: "academy-fail-small",
      weight: 7,
      run() {
        return typedShift("academy_event", "一次线上试训结束后，教练说你距离职业标准还有一段距离。回家的路上，你第一次怀疑自己是否真的适合这条路。", { mental: -1, ambition: 1 });
      }
    },
    {
      id: "academy-local-scout",
      weight: 5,
      run() {
        state.competitionScore += rand(3, 6);
        return typedShift("academy_event", "城市赛结束后，有人问了你的联系方式。你不知道那算不算机会，但那天晚上睡得很晚。", { ambition: 1, social: 1 });
      }
    }
  ];
}

function preAcademyOpportunityEvents() {
  if (state.age < MIN_ACADEMY_AGE || state.team || state.proRouteClosed) return [];
  const rank = rankIndex();
  if (rank < 6) return [];
  const rankLabel = currentRank();
  const opportunity = rank >= ACADEMY_MIN_RANK_INDEX
    ? `${rankLabel}的段位让你被一支青训队注意，对方私信邀请你参加线上试训。`
    : `你打上${rankLabel}后，有青训助教开始关注你的Rank记录。`;
  const familyLow = ["极低", "较低"].includes(state.familySupportLevel);
  const resistance = familyLow
    ? "但家里并不支持你把电竞当成未来，学业压力和父母的反对同时压了过来。"
    : state.familySupportLevel === "普通"
      ? "但家里只把游戏当作娱乐，并不相信一次试训能改变人生。"
      : "家里愿意给你一次机会，但也要求你证明这不是一时冲动。";

  return [{
    id: `linked-opportunity-${rankLabel}`,
    weight: rank >= ACADEMY_MIN_RANK_INDEX ? 18 : 8,
    run() {
      return linkedOpportunityResult(opportunity, resistance, familyLow, rank);
    }
  }];
}

function linkedOpportunityResult(opportunity, resistance, familyLow, rank) {
  const attrs = [
    ["social", state.stats.social],
    ["discipline", state.stats.discipline],
    ["mental", state.stats.mental],
    ["ambition", state.stats.ambition],
    ["talent", state.stats.talent]
  ].sort((a, b) => a[1] - b[1]);
  const weak = attrs[0][0];
  const highAmbition = state.stats.ambition >= 62;
  const highSocial = state.stats.social >= 62;
  const canConvert = rank >= ACADEMY_MIN_RANK_INDEX && !familyLow && weightedPower() >= 62 && (highAmbition || highSocial || state.stats.discipline >= 64);

  if (canConvert) {
    state.competitionScore += rand(8, 14);
    applyStatShift({ ambition: 1, mental: 1, social: 1 });
    return markEvent("academy_event", `${opportunity}\n\n${resistance}\n\n你认真和家里沟通，也把自己的训练记录和成绩摆出来。家里没有完全放心，但答应让你试一次。\n\n这次机会没有立刻变成合同，却让你的名字进入了青训观察名单。`);
  }

  if (weak === "social") {
    if (highAmbition || familyLow) {
      state.rankPoints += rand(6, 12);
      state.competitionScore += rand(2, 5);
      applyStatShift({ social: -2, mental: -1, ambition: 1 });
      return markEvent("academy_event", `${opportunity}\n\n${resistance}\n\n但你没有告诉家里。连续几晚偷练后，父亲发现了你的训练记录，电脑被锁进了书房。\n\n你的实力被更多人看见了，但那封试训邀请最终过期了。`);
    }
    applyStatShift({ social: -1, mental: -1 });
    return markEvent("academy_event", `${opportunity}\n\n${resistance}\n\n你试着解释，却越说越急，最后和家里吵了一架。\n\n试训没有去成，你也第一次意识到，职业路不只需要会打游戏。`);
  }

  if (weak === "discipline") {
    state.rankPoints += rand(4, 8);
    applyStatShift({ discipline: -2, mental: -1 });
    return markEvent("academy_event", `${opportunity}\n\n${resistance}\n\n你选择偷偷加练，短期内段位还在涨，但作息彻底失控，成绩也开始下滑。\n\n青训队还在观察你，家里却已经准备切断你的训练时间。`);
  }

  if (weak === "mental") {
    state.rankPoints = Math.max(-50, state.rankPoints - rand(6, 12));
    applyStatShift({ mental: -2, ambition: -1 });
    return markEvent("academy_event", `${opportunity}\n\n${resistance}\n\n被否定后，你开始怀疑自己是不是把一切想得太简单。之后几天Rank连败，原本快到手的机会也变得模糊。`);
  }

  if (weak === "ambition") {
    applyStatShift({ ambition: -2, discipline: 1 });
    return markEvent("academy_event", `${opportunity}\n\n${resistance}\n\n你犹豫了很久，最后没有点开那封试训回复。机会没有消失得很戏剧化，只是安静地过期了。`);
  }

  state.competitionScore += rand(1, 3);
  applyStatShift({ talent: -1, mental: -1, discipline: 1 });
  return markEvent("academy_event", `${opportunity}\n\n${resistance}\n\n你还是参加了试训。对线期看起来不错，但一到训练赛中后期，视野、沟通和决策短板全都暴露出来。\n\n教练说你的段位很高，但暂时不像职业选手。`);
}

function teenEventPool() {
  if (state.age <= 15) {
    return [
      ...campusEvents().map((event) => ({ ...event, weight: event.weight * 1.45 })),
      ...familyEvents().map((event) => ({ ...event, weight: event.weight * 0.95 })),
      ...internetCafeEvents().map((event) => ({ ...event, weight: event.weight })),
      ...historyEvents(),
      ...friendEvents().map((event) => ({ ...event, weight: event.weight * 0.8 }))
    ];
  }
  return [
    { id: "rank-main", weight: 20, run: playRanked },
    ...preAcademyOpportunityEvents(),
    ...academyPrepEvents().map((event) => ({ ...event, weight: event.weight * 1.25 })),
    ...campusEvents(),
    ...familyEvents().map((event) => ({ ...event, weight: event.weight * 0.8 })),
    ...friendEvents(),
    ...historyEvents(),
    ...choiceEvents()
  ];
}

function eventForTeen() {
  const pool = teenEventPool();
  if (!pool.length) return { text: playRanked(), apply: () => "排位" };
  const text = chooseEarlyEvent(pool);
  return { text, apply: () => "" };
}

function academyRecruitScore() {
  const rank = rankIndex();
  const highRankBonus = rank >= ACADEMY_MIN_RANK_INDEX ? (rank - ACADEMY_MIN_RANK_INDEX + 1) * 12 : 0;
  const familyBoost = state.familySupport >= 75 ? 4 : state.familySupport <= 30 ? -5 : 0;
  return Math.round(
    weightedPower() * 1.12 +
    rank * 8 +
    highRankBonus +
    state.stats.talent * 0.38 +
    state.stats.discipline * 0.2 +
    state.stats.ambition * 0.14 +
    state.stats.social * 0.1 +
    state.competitionScore * 0.75 +
    familyBoost +
    (state.initialRankBonus || 0) -
    Math.max(0, state.age - 16) * 7
  );
}

function academyRecruitType(score = academyRecruitScore()) {
  if (rankIndex() < ACADEMY_SIGN_RANK_INDEX) return null;
  if (score >= 150 && weightedPower() >= 64) return "super";
  if (score >= 126) return "priority";
  if (score >= 108) return "normal";
  return null;
}

function offerScore() {
  return weightedPower() + rankIndex() * 4 + state.stats.talent * 0.24 + state.stats.ambition * 0.2 + state.stats.social * 0.12 + state.competitionScore * 0.35;
}

function lplOfferScore() {
  const ageBonus = state.age <= 18 ? 8 : state.age <= 20 ? 5 : state.age <= 22 ? 2 : -Math.max(0, state.age - 22) * 2;
  return Math.round(
    weightedPower() * 0.75 +
    Math.max(0, rankIndex() - ACADEMY_MIN_RANK_INDEX) * 4 +
    state.competitionScore * 0.08 +
    state.stats.social * 0.12 +
    state.stats.mental * 0.08 +
    (academyMetric("scrimRating") - 50) * 0.32 +
    (academyMetric("rankState") - 50) * 0.24 +
    (academyMetric("coachTrust") - 50) * 0.32 +
    (academyMetric("teammateRelation") - 50) * 0.22 +
    (academyMetric("lplConsideration") - 50) * 0.36 +
    ageBonus +
    rand(-10, 12)
  );
}

function createProMetrics() {
  return {
    starter: true,
    standing: 8,
    points: 0,
    personalRating: 55,
    fame: 20,
    publicPressure: 10,
    teamForm: 50,
    seasonKda: 2.6,
    firstTeamAwards: 0
  };
}

function proMetric(key) {
  return state?.proMetrics?.[key] ?? createProMetrics()[key];
}

function shiftProMetrics(changes = {}) {
  state.proMetrics = state.proMetrics || createProMetrics();
  Object.entries(changes).forEach(([key, value]) => {
    const max = key === "seasonKda" ? 9.99 : key === "standing" ? 17 : 100;
    const min = key === "standing" ? 1 : 0;
    state.proMetrics[key] = clamp((state.proMetrics[key] ?? createProMetrics()[key] ?? 0) + value, min, max);
  });
}

function proRoleHonorName() {
  return { top: "一阵上单", jungle: "一阵打野", mid: "一阵中单", adc: "一阵AD", support: "一阵辅助" }[state.role] || "一阵选手";
}

function setContractChoice(title, body, choices) {
  state.currentChoiceEvent = { title, body };
  state.pendingChoice = choices;
}

function academyContractFamilyStory(teamId) {
  const level = state.familySupportLevel;
  if (level === "极低") {
    if (chance(0.72)) {
      applyStatShift({ mental: -2, ambition: -1 });
      state.academyOfferCooldown = state.turn + rand(2, 3);
      return {
        signed: false,
        text: `就在你准备签下名字前，父母冲进房间把你带走了。${teamId}的工作人员没有多说什么，只让你以后有机会再联系。回家的路上，你一直低着头，手里的合同最终没有签上名字。`
      };
    }
    applyStatShift({ social: -1, mental: -1, ambition: 1 });
    return {
      signed: true,
      text: `父母极力反对，但这一次你没有退。你几乎是颤着手签下合同，和家里的关系也因此变得紧张。`
    };
  }
  if (level === "较低") {
    if (chance(0.42)) {
      applyStatShift({ mental: -1, discipline: 1 });
      state.academyOfferCooldown = state.turn + rand(1, 2);
      return {
        signed: false,
        text: `父母认为你还太小，坚持要求你先把学业稳住。你和${teamId}约定之后再联系，但这次青训合同只能暂时放下。`
      };
    }
    applyStatShift({ ambition: 1, mental: -1 });
    return {
      signed: true,
      text: `家里并不放心，但你拿着自己的Rank记录和试训评价说服了他们。签约那天，父母没有笑，只是沉默地帮你收拾行李。`
    };
  }
  if (level === "普通") {
    applyStatShift({ discipline: 1 });
    return {
      signed: true,
      text: `父母反复确认这不是一时冲动。听完教练的说明后，他们终于点头。你签下合同，第一次感觉职业这两个字离自己这么近。`
    };
  }
  if (level === "较高") {
    applyStatShift({ mental: 1, social: 1 });
    return {
      signed: true,
      text: `父母虽然紧张，但还是支持你的决定。他们陪你整理证件，又一遍遍叮嘱你到了基地要听教练的话。`
    };
  }
  applyStatShift({ mental: 1, ambition: 1, social: 1 });
  return {
    signed: true,
    text: `父母听说后非常高兴，连夜陪你坐车来到${teamId}俱乐部。签下名字的那一刻，你看见他们比你还激动。`
  };
}

function completeAcademySigning(teamId, recruitType) {
  const family = academyContractFamilyStory(teamId);
  if (!family.signed) {
    return `${markEvent("life_event", family.text)} ${markEvent("academy_event", `你错过了${teamId}这次青训合同，只能继续靠Rank等待下一次机会。`)}`;
  }
  state.academyMetrics = createAcademyMetrics();
  state.path = "青训路线";
  joinTeam(teamId, "青训");
  state.phase = "academy";
  state.league = "青训";
  state.career = `${state.team} 青训选手`;
  const mate = currentTeammate();
  return `${markEvent("life_event", family.text)} ${markEvent("academy_event", academyDebutText(recruitType))} ${mate ? markEvent("team_event", `第一次走进${state.team}基地时，${mate}正在训练室复盘比赛，只抬头说了一句：新人？加油。`) : ""} ${rosterText(state.team)}`;
}

function declineAcademySigning(teamId) {
  state.academyOfferCooldown = state.turn + rand(2, 4);
  applyStatShift({ ambition: -1, mental: chance(0.5) ? -1 : 0 });
  return `${markEvent("academy_event", `你没有立刻签下${teamId}的青训合同，决定继续Rank等待更适合自己的机会。`)} ${markEvent("life_event", "这次拒绝让你保留了选择权，也让职业道路多了一点不确定。")}`;
}

function offerAcademyContractChoice(teamId, recruitType, lead) {
  setContractChoice("青训合同", `${lead}\n\n${teamId}送来青训合同，请选择是否签约。`, [
    { label: `是，签约${teamId}`, contractType: "academy", resolve: () => completeAcademySigning(teamId, recruitType) },
    { label: "否，暂时不签", contractType: "academy", resolve: () => declineAcademySigning(teamId) }
  ]);
}

function completeLplSigning(teamId, lead) {
  joinTeam(teamId, "LPL");
  state.phase = "pro";
  state.league = "LPL";
  state.career = `${state.team} LPL选手`;
  state.contractYears = rand(1, 2);
  state.proMetrics = createProMetrics();
  applyStatShift({ ambition: 1, mental: 1 });
  return `${markEvent("academy_event", lead)} ${markEvent("transfer_event", `你选择签下合同，正式加入${state.team}一队。`)} ${markEvent("team_event", replacementText())}`;
}

function declineLplSigning(teamId) {
  state.lplOfferCooldown = state.turn + rand(2, 4);
  applyStatShift({ ambition: 1, mental: chance(0.45) ? -1 : 0 });
  return `${markEvent("transfer_event", `你拒绝了${teamId}的一队合同，选择继续等待机会。`)} ${markEvent("academy_event", "你回到青训队继续Rank。队友觉得你很有野心，也有人觉得你太冒险。")}`;
}

function offerLplContractChoice(teamId, lead) {
  setContractChoice("LPL合同", `${lead}\n\n${teamId}送来一队合同，请选择是否签约。`, [
    { label: `是，加入${teamId}`, contractType: "lpl", resolve: () => completeLplSigning(teamId, lead) },
    { label: "否，继续等待机会", contractType: "lpl", resolve: () => declineLplSigning(teamId) }
  ]);
}

function scoutCheck() {
  if (state.phase !== "teen" || state.team || state.proRouteClosed) return null;
  if (state.age < MIN_ACADEMY_AGE || state.age > MAX_ACADEMY_AGE) return null;
  if (state.academyOfferCooldown && state.turn < state.academyOfferCooldown) return null;
  if (!state.testRoute && rankIndex() < ACADEMY_SIGN_RANK_INDEX) return null;
  const recruitScore = academyRecruitScore();
  const recruitType = state.testRoute === "star" ? "super" : state.testRoute === "general" ? "priority" : academyRecruitType(recruitScore);
  const guaranteed = recruitType === "super";
  const probability = recruitType === "priority" ? 0.62 : recruitType === "normal" ? 0.26 : 0;
  if (!state.testRoute && !guaranteed && !chance(probability)) return null;
  const teamId = pickOfferTeam("academy");
  if (!teamId) return null;
  const lead = recruitType === "super"
    ? `你的天赋成功吸引到了${teamId}俱乐部，他们主动送上青训合同。`
    : `你凭借在国服打出的名声被${teamId}青训注意，对方邀请你参加青训试训。试训效果很好，俱乐部很快送来了合同。`;
  offerAcademyContractChoice(teamId, recruitType, lead);
  return markEvent("academy_event", `${lead} ${teamId}送来合同，请你决定是否签约。`);
}

function academyDebutText(recruitType) {
  if (recruitType === "super" || weightedPower() >= 70 || rankIndex() >= ACADEMY_MIN_RANK_INDEX) {
    return `${state.age}岁，你在试训赛里打出压制级表现。俱乐部认为你有一队潜力，但仍要求你先在青训队继续冲Rank。`;
  }
  return `${state.age}岁，你通过青训试训。虽然还不是绝对核心，但俱乐部愿意给你基地训练和Rank观察机会。`;
}

function branchAtEighteen() {
  if (state.pendingChoice) return "";
  if (state.age < 18 || state.half !== "下半年" || state.team || state.proRouteClosed) return "";
  const proScore = weightedPower() + rankIndex() * 8 + state.competitionScore;
  if (proScore >= 88) {
    state.path = "路人王路线";
    state.phase = "streamless";
    state.career = "峡谷路人王";
    state.proRouteClosed = true;
    return "18岁结束，你没有进入青训，但长期高分Rank让你成为服务器里有名的路人王。";
  }
  state.path = "学业路线";
  state.phase = "school";
  state.career = "回归学业";
  state.proRouteClosed = true;
  return "18岁结束，你仍未进入任何青训。职业梦想破碎，你把更多精力放回现实生活。";
}

function academyPromotionOffer() {
  if (rankIndex() < ACADEMY_MIN_RANK_INDEX) return "";
  if (state.lplOfferCooldown && state.turn < state.lplOfferCooldown) return "";
  const strength = lplOfferScore();
  const ownTeamThreshold = teamRequirement(state.team, "LPL") - 10;
  const ownTeam = strength >= ownTeamThreshold;
  const poachTeams = eligibleTeamsForOffer("LPL")
    .filter((teamId) => teamId !== state.team)
    .sort((a, b) => teamRequirement(b, "LPL") - teamRequirement(a, "LPL"));
  const poachTeam = poachTeams[0];
  let target = state.team;
  let lead = "";

  if (poachTeam && strength >= teamRequirement(poachTeam, "LPL") + rand(-6, 8) && chance(state.stats.ambition >= 65 ? 0.55 : 0.3)) {
    target = poachTeam;
    lead = `${target}注意到你在青训队Rank里的表现，经理私下联系了你，想把你挖去一队试训。`;
  } else if (ownTeam) {
    lead = `${state.team}一队教练看完你的Rank和训练赛记录，决定把你提上一队轮换考察。`;
  } else {
    return markEvent("academy_event", `你终于打到${currentRank()}，但综合评估还不够稳定。教练信任、训练赛评价和队友反馈都还没有把你推上一队名单。`);
  }

  offerLplContractChoice(target, lead);
  return markEvent("transfer_event", `${lead} ${target}送来一队合同，请你决定是否签约。`);
}

function academyOutcomeScore(kind) {
  const crisisPenalty = academyMetric("crisis") * 4;
  const base = {
    scrim: weightedPower() * 0.62 + state.stats.talent * 0.18 + state.stats.mental * 0.14 + academyMetric("rankState") * 0.12 + academyMetric("coachTrust") * 0.1,
    rank: state.stats.discipline * 0.3 + state.stats.mental * 0.18 + weightedPower() * 0.28 + academyMetric("scrimRating") * 0.14 + academyMetric("rankState") * 0.16,
    friction: state.stats.social * 0.42 + state.stats.mental * 0.22 + academyMetric("teammateRelation") * 0.26 + academyMetric("coachTrust") * 0.1,
    mental: state.stats.mental * 0.42 + state.stats.discipline * 0.16 + academyMetric("scrimRating") * 0.18 + academyMetric("rankState") * 0.14 + academyMetric("teammateRelation") * 0.1
  }[kind] || 60;
  return base - crisisPenalty + rand(-32, 32);
}

function academyOutcome(score) {
  if (score >= 78) return "good";
  if (score >= 50) return "mid";
  return "bad";
}

function academyScrimEvent() {
  const outcome = academyOutcome(academyOutcomeScore("scrim"));
  if (outcome === "good") {
    state.competitionScore += rand(3, 7);
    shiftAcademyMetrics({ scrimRating: 8, coachTrust: 7, lplConsideration: 7, crisis: -1 });
    return typedShift("tournament_event", "连续几天训练赛，你的对线几乎没有失误。复盘时，教练第一次点名表扬了你。", { talent: 1, mental: 1 }, "训练赛评价上升；教练信任上升；LPL考察度上升");
  }
  if (outcome === "mid") {
    shiftAcademyMetrics({ scrimRating: 1, coachTrust: 1 });
    return markEvent("tournament_event", "你的训练赛表现不算突出，但也没有拖队伍后腿。教练只是在笔记本上写下了你的名字。");
  }
  state.losses += 1;
  shiftAcademyMetrics({ scrimRating: -8, coachTrust: -7, lplConsideration: -6, crisis: 1 });
  return typedShift("tournament_event", "训练赛里你连续几次错过关键开团时机。复盘结束后，教练没有批评你，只是让你再看看录像。", { mental: -1 }, "训练赛评价下降；教练信任下降；LPL考察度下降");
}

function academyRankEvent() {
  const outcome = academyOutcome(academyOutcomeScore("rank"));
  if (outcome === "good") {
    const gain = rand(10, 20);
    state.rankPoints += gain;
    state.competitionScore += rand(2, 5);
    shiftAcademyMetrics({ rankState: 8, lplConsideration: 4, crisis: -1 });
    return typedShift("rank_event", `训练结束后，你仍然坚持打到深夜。这个月，你的分数一路上涨，段位向${RANKS[Math.min(rankIndex() + 1, RANKS.length - 1)]}逼近。`, { talent: 1, discipline: 1 }, `Rank分+${gain}；其他队伍球探关注概率上升`);
  }
  if (outcome === "mid") {
    const gain = rand(0, 6);
    state.rankPoints += gain;
    shiftAcademyMetrics({ rankState: 1 });
    const changes = chance(0.45) ? { discipline: 1 } : {};
    return typedShift("rank_event", "你维持着稳定的排位强度。分数没有大幅变化，但状态还算在线。", changes, gain ? `Rank分+${gain}` : "段位基本不变");
  }
  const drop = rand(6, 14);
  state.rankPoints = Math.max(-50, state.rankPoints - drop);
  state.losses += 1;
  shiftAcademyMetrics({ rankState: -8, coachTrust: -2, crisis: 2 });
  return typedShift("rank_event", "连续几天训练赛失利后，你不太愿意打开客户端。排位分数也跟着一路下滑。", { mental: -1 }, `Rank分-${drop}；状态危机概率上升`);
}

function academyFrictionEvent() {
  const outcome = academyOutcome(academyOutcomeScore("friction"));
  if (outcome === "good") {
    shiftAcademyMetrics({ teammateRelation: 8, coachTrust: 5, lplConsideration: 4, crisis: -1 });
    return typedShift("team_event", "训练赛失利后，队友把责任推到你身上。你没有立刻反驳，而是在复盘时把问题一条条说清楚。最后，队长拍了拍你的肩膀。", { social: 1, mental: 1 }, "队友关系上升；教练信任上升");
  }
  if (outcome === "mid") {
    shiftAcademyMetrics({ teammateRelation: -2 });
    return markEvent("team_event", "你和队友对一波团战的处理意见不同。争论持续了几分钟，最后谁也没有再提。");
  }
  shiftAcademyMetrics({ teammateRelation: -9, coachTrust: -6, lplConsideration: -6, crisis: 1 });
  return typedShift("team_event", "训练赛结束后，你在语音里和队友吵了起来。第二天，训练室里的气氛明显冷了下来。", { social: -1, mental: -1 }, "队友关系下降；可能被标记为难融入团队");
}

function academyMentalEvent() {
  const outcome = academyOutcome(academyOutcomeScore("mental"));
  if (outcome === "good") {
    shiftAcademyMetrics({ rankState: 4, scrimRating: 4, coachTrust: 2, crisis: -2 });
    return typedShift("state_event", "训练赛连胜、Rank也一路上涨。你开始相信，自己真的有机会站上LPL舞台。", { mental: 1, ambition: 1 }, "Rank好事件权重上升；训练赛好事件权重上升");
  }
  if (outcome === "mid") {
    shiftAcademyMetrics({ crisis: -1 });
    return markEvent("state_event", "最近的状态没有明显起伏。你只是按部就班地训练、排位、复盘。");
  }
  shiftAcademyMetrics({ rankState: -4, scrimRating: -4, crisis: 2 });
  if (state.stats.discipline >= 65) shiftAcademyMetrics({ crisis: -1, coachTrust: 1 });
  return typedShift("state_event", "连续失利后，你开始害怕进入下一场训练赛。明明看得懂局势，手却越来越不听使唤。", { mental: -2 }, state.stats.discipline >= 65 ? "高自制力让你没有彻底失控" : "Rank坏事件权重上升；训练赛坏事件权重上升");
}

function academyEventKind() {
  const weights = [
    ["scrim", 32 + Math.max(0, academyMetric("rankState") - 55) * 0.25 - academyMetric("crisis") * 1.2],
    ["rank", 30 + Math.max(0, state.stats.discipline - 60) * 0.18 + Math.max(0, academyMetric("scrimRating") - 55) * 0.2],
    ["friction", 16 + Math.max(0, 52 - academyMetric("scrimRating")) * 0.28 + academyMetric("crisis") * 1.4],
    ["mental", 18 + academyMetric("crisis") * 2 + Math.max(0, 52 - state.stats.mental) * 0.2]
  ].map(([kind, weight]) => ({ kind, weight: Math.max(4, weight) }));
  const total = weights.reduce((sum, item) => sum + item.weight, 0);
  let roll = Math.random() * total;
  for (const item of weights) {
    roll -= item.weight;
    if (roll <= 0) return item.kind;
  }
  return "scrim";
}

function academyDevelopmentEvent() {
  const kind = academyEventKind();
  if (kind === "scrim") return academyScrimEvent();
  if (kind === "rank") return academyRankEvent();
  if (kind === "friction") return academyFrictionEvent();
  return academyMentalEvent();
}

function academyRankTurn() {
  const promotion = academyPromotionOffer();
  if (promotion) return promotion;
  return academyDevelopmentEvent();
}

function applyAgeDecline() {
  if (state.age <= state.peakAge) return "";
  const heavy = state.age >= state.collapseAge;
  const decay = heavy ? rand(2, 5) : chance(0.55) ? 1 : 0;
  if (!decay) return "";
  const targets = heavy ? ["talent", "mental", "discipline"] : [pick(["talent", "mental", "discipline"])];
  targets.forEach((key) => {
    state.stats[key] = clamp(state.stats[key] - decay, 0, 99);
  });
  const text = heavy ? "你发现自己已经跟不上年轻选手的节奏，曾经引以为傲的反应速度正在离你远去。" : "最近长时间训练后，你恢复得越来越慢，教练开始建议你减少额外Rank。";
  return markEvent("state_event", text);
}

function curveNotice() {
  if (!state || state.curveNoticeAge === state.age) return "";
  if (state.age === state.peakAge - 1) {
    state.curveNoticeAge = state.age;
    return markEvent("state_event", "最近的你状态极佳，很多以前需要反复练习的东西突然变成了本能。");
  }
  if (state.age === state.peakAge) {
    state.curveNoticeAge = state.age;
    return markEvent("state_event", state.team ? `加入${state.team}后，你感觉自己进入了职业生涯最佳状态，赛场上的一切都变得异常清晰。` : "今年的你仿佛无所不能，所有对位选手看起来都不再那么可怕。");
  }
  if (state.age === state.collapseAge) {
    state.curveNoticeAge = state.age;
    return markEvent("state_event", "连续三场高强度比赛后，你感到明显疲惫，赛后甚至需要吸氧才能缓过来。");
  }
  return "";
}

function stageOpponent() {
  const teams = availableTeamsForYear(state.year).filter((team) => team !== state.team);
  return teams.length ? pick(teams) : "JDG";
}

function sameRoleOpponent(teamId) {
  const roster = rosterFor(teamId);
  return roster?.[state.role] ? playerHandle(roster[state.role]) : "对位选手";
}

function startingStatusEvent(stageName, strength) {
  const score = strength + proMetric("personalRating") * 0.22 + proMetric("teamForm") * 0.12 - proMetric("publicPressure") * 0.22 + rand(-24, 18);
  if (score >= 116) {
    state.proMetrics.starter = true;
    shiftProMetrics({ personalRating: 4, fame: 5, publicPressure: -2 });
    return markEvent("team_event", `${stageName}名单公布，你的名字出现在首发位置。被你顶替的原首发离开了一队训练室。`);
  }
  if (score >= 82) {
    shiftProMetrics({ personalRating: -1, publicPressure: 2 });
    return typedShift("team_event", "教练组决定轮换阵容。这一周，你坐在替补席上等待机会。", { mental: -1 }, "少量登场；需要通过训练赛争回首发");
  }
  state.proMetrics.starter = false;
  shiftProMetrics({ personalRating: -6, fame: -2, publicPressure: 6 });
  return typedShift("team_event", "连续几场失利后，教练组决定让另一名选手首发。你第一次发现，LPL的位置并不属于任何人。", { mental: -2, ambition: -1 }, "失去首发；触发训练赛和转会压力");
}

function regularMatchEvent(stageName, strength) {
  const opponent = stageOpponent();
  const score = strength + proMetric("teamForm") * 0.28 + proMetric("personalRating") * 0.25 + rand(-34, 28);
  if (!state.proMetrics.starter && chance(0.62)) {
    shiftProMetrics({ personalRating: -1, publicPressure: 1 });
    return markEvent("tournament_event", `${stageName}对阵${opponent}，你大部分时间坐在替补席上，只在第三局短暂登场。镜头扫过你时，你努力让自己看起来平静。`);
  }
  if (score >= 128) {
    shiftProMetrics({ points: 8, personalRating: 7, fame: 7, publicPressure: -2, seasonKda: 0.38 });
    applyStatShift({ mental: 1, talent: 1 });
    return markEvent("tournament_event", `对阵${opponent}的比赛里，你在决胜局完成关键绕后。队伍拿下胜利，解说第一次叫出了你的ID。`);
  }
  if (score >= 86) {
    shiftProMetrics({ points: 4, personalRating: 2, fame: 2, seasonKda: 0.12 });
    return markEvent("tournament_event", `对阵${opponent}，你发挥稳定，没有成为焦点。队伍经过三局鏖战，最终拿下比赛。`);
  }
  shiftProMetrics({ points: -2, personalRating: -6, fame: -1, publicPressure: 7, seasonKda: -0.28 });
  applyStatShift({ mental: -1 });
  return markEvent("tournament_event", `面对${opponent}时，你在关键团战出现失误。赛后，失利片段被反复剪进集锦。`);
}

function realMatchupEvent(stageName, strength) {
  if (!chance(0.45)) return "";
  const opponent = stageOpponent();
  const rival = sameRoleOpponent(opponent);
  const score = strength + state.stats.mental * 0.25 + proMetric("personalRating") * 0.2 + rand(-42, 32);
  if (score >= 145) {
    shiftProMetrics({ personalRating: 9, fame: 10, publicPressure: -2, seasonKda: 0.45 });
    return markEvent("tournament_event", `${stageName}对阵${opponent}，你和${rival}正面对位。第二局你抓住一次走位失误完成单杀，这一幕很快被剪成名场面。`);
  }
  if (score >= 115) {
    shiftProMetrics({ personalRating: 4, fame: 5, seasonKda: 0.18 });
    return markEvent("tournament_event", `${stageName}，你第一次坐到${rival}的对面。对线开始前手心全是汗，但你最终和他打成五五开。`);
  }
  if (score >= 82) {
    shiftProMetrics({ personalRating: 1, fame: 2 });
    return markEvent("tournament_event", `${stageName}面对${opponent}，${rival}给了你很大压力。你没有赢下对位，但至少勉强抗住了。`);
  }
  shiftProMetrics({ personalRating: -7, publicPressure: 6, seasonKda: -0.32 });
  applyStatShift({ mental: -1 });
  return markEvent("tournament_event", `${stageName}对阵${opponent}，${rival}压得你几乎无法呼吸。你第一次明白顶级选手和LPL新人之间的距离。`);
}

function bo5Event(stageName, strength) {
  if (!/MSI|世界赛|Worlds|季后赛|春季赛|夏季赛/.test(stageName) || !chance(0.34)) return "";
  const score = strength + state.stats.mental * 0.48 + sumMods("clutch") + rand(-40, 34);
  if (score >= 145) {
    shiftProMetrics({ personalRating: 8, fame: 8, points: 5, publicPressure: -3, seasonKda: 0.32 });
    applyStatShift({ mental: 1, ambition: 1 });
    return markEvent("tournament_event", "第五局远古龙团前，你深吸一口气。你没有急着交技能，而是等到对方核心露头，亲手把系列赛拖向胜利。");
  }
  if (score >= 96) {
    shiftProMetrics({ personalRating: 1, points: -1 });
    return markEvent("tournament_event", "你没有犯错，但也没能改变比赛。队伍最终遗憾止步四强。");
  }
  shiftProMetrics({ personalRating: -8, publicPressure: 9, points: -4, seasonKda: -0.35 });
  applyStatShift({ mental: -2 });
  return markEvent("tournament_event", "决胜局被单杀后，你的节奏彻底乱了。这场失利会在很长一段时间里跟着你。");
}

function teamSeasonEvent(stageName) {
  const score = proMetric("teamForm") + state.stats.social * 0.12 + rand(-26, 26);
  if (score >= 70) {
    shiftProMetrics({ teamForm: 8, points: 6, publicPressure: -2 });
    return markEvent("team_event", "赛季中段，队伍的打法突然如鱼得水。你们一路连胜，提前锁定季后赛席位。");
  }
  if (score >= 42) {
    shiftProMetrics({ teamForm: 1, points: 1 });
    return markEvent("team_event", "队伍始终在胜负之间徘徊。每一场比赛都像在争夺最后一张门票。");
  }
  shiftProMetrics({ teamForm: -8, points: -6, publicPressure: 5 });
  return markEvent("team_event", "赛场风向改变后，队伍最擅长的体系逐渐失效。即使你个人发挥不错，胜利仍然越来越少。");
}

function seasonChampion(stageName) {
  const teams = availableTeamsForYear(state.year).filter((team) => team !== state.team);
  const favorites = teams.filter((team) => ["JDG", "BLG", "TES", "RNG", "EDG", "IG"].includes(team));
  return stageName === "春季赛" && proMetric("points") >= 34 && chance(0.28) ? state.team : pick(favorites.length ? favorites : teams);
}

function seasonStanding() {
  const score = proMetric("points") + proMetric("teamForm") * 0.28 + proMetric("personalRating") * 0.18 + rand(-8, 8);
  return clamp(17 - Math.floor(score / 5), 1, 17);
}

function seasonSettlement(stageName) {
  const standing = seasonStanding();
  state.proMetrics.standing = standing;
  const champion = seasonChampion(stageName);
  const semifinalOpponent = champion === state.team ? stageOpponent() : champion;
  const kda = Math.max(1.1, proMetric("seasonKda") + weightedPower() / 52 + rand(-20, 28) / 100).toFixed(2);
  let result = "";
  if (standing <= 1) {
    result = `${state.team}最终拿下${stageName}冠军`;
    if (!state.trophies.includes("LPL冠军")) state.trophies.push("LPL冠军");
    if (stageName === "春季赛") state.qualifiedMSI = true;
    if (stageName === "夏季赛期间") state.qualifiedWorlds = true;
  } else if (standing <= 4) {
    result = `你所在的${state.team}排名第${standing}，最后半决赛不敌${semifinalOpponent}`;
    if (stageName === "夏季赛期间") state.qualifiedWorlds = chance(0.42);
  } else if (standing <= 8) {
    result = `你所在的${state.team}排名第${standing}，勉强进入季后赛但很快出局`;
    if (stageName === "夏季赛期间") state.qualifiedWorlds = chance(0.16);
  } else {
    result = `你所在的${state.team}排名第${standing}，无缘季后赛`;
  }
  const awardScore = proMetric("personalRating") + state.stats.mental * 0.15 + rand(-8, 8);
  const award = awardScore >= 76 && state.proMetrics.starter ? `${state.year}年${stageName.replace("期间", "")}${proRoleHonorName()}` : "";
  if (award && !state.trophies.includes(award)) {
    state.trophies.push(award);
    state.proMetrics.firstTeamAwards += 1;
  }
  const awardText = award ? `你个人数据亮眼，${kda}的KDA傲视同位置，被评为${proRoleHonorName()}。` : `你的赛季KDA定格在${kda}，外界对你的评价仍在摇摆。`;
  state.proMetrics.points = 0;
  state.proMetrics.seasonKda = 2.6;
  return markEvent("tournament_event", `${state.year}年${stageName}结束，${champion}成为赛季冠军。${result}。${awardText}`);
}

function missedInternationalEvent(stageName) {
  if (stageName === "MSI期间") {
    if (chance(0.58)) return typedShift("training_event", `MSI期间，你没有获得参赛资格。你决心加练，把所有时间都投进Rank和复盘。`, { discipline: 1, talent: 1 }, "休赛期训练收益上升");
    return typedShift("life_event", "MSI期间，你没有获得参赛资格。短暂放假后，你发现自己很难完全从比赛失利里走出来。", { mental: -1 });
  }
  const outside = worldEvent();
  const base = outside ? `世界赛期间，你没有获得参赛资格。${outside}` : "世界赛期间，你没有获得参赛资格，只能把遗憾留到明年。";
  return chance(0.5) ? typedShift("training_event", `${base} 你留在基地加练，盯着直播里的强队研究每一波团。`, { ambition: 1, discipline: 1 }) : markEvent("tournament_event", base);
}

function lplRegularStage(stageName, strength) {
  const parts = [startingStatusEvent(stageName, strength)];
  const matchCount = rand(1, 3);
  for (let index = 0; index < matchCount; index += 1) parts.push(regularMatchEvent(stageName, strength));
  const matchup = realMatchupEvent(stageName, strength);
  if (matchup) parts.push(matchup);
  const bo5 = bo5Event(stageName, strength);
  if (bo5) parts.push(bo5);
  parts.push(teamSeasonEvent(stageName));
  parts.push(seasonSettlement(stageName));
  return parts.join(" ");
}

function lplStageEvent(stageName, strength) {
  if (stageName === "转会期") {
    if (state.stats.ambition >= 66 && chance(0.3)) {
      const teams = eligibleTeamsForOffer("LPL").sort((a, b) => teamRequirement(b, "LPL") - teamRequirement(a, "LPL"));
      const next = teams.find((team) => team !== state.team) || state.team;
      if (next !== state.team) {
        joinTeam(next, "LPL");
        state.career = `${state.team} LPL选手`;
        return `${markEvent("transfer_event", `你不满足于只当普通首发，选择转投${state.team}争夺更高舞台。`)} ${markEvent("team_event", replacementText())}`;
      }
    }
    if (state.stats.discipline <= 42 && chance(0.35)) return typedShift("transfer_event", "你拿到合同后有些松懈，训练量下降，状态明显变钝。", { discipline: -3, talent: -1, mental: -1 });
    return typedShift("transfer_event", "你没有更换队伍。这个休赛期的训练质量，将决定下赛季还能不能继续首发。", chance(0.55) ? { discipline: 1, talent: 1 } : { social: 1 });
  }
  if (stageName === "MSI期间" && !state.qualifiedMSI) return missedInternationalEvent(stageName);
  if (stageName === "世界赛期间" && !state.qualifiedWorlds) {
    return missedInternationalEvent(stageName);
  }
  if (stageName === "MSI期间" || stageName === "世界赛期间") return runInternational(stageName);
  if (strength < 72 && proMetric("publicPressure") >= 70 && chance(0.25)) {
    endLife("LPL选手", markEvent("life_event", "你在LPL逐渐失去位置，最终没能留在首发名单里。"));
    return null;
  }
  return lplRegularStage(stageName, strength);
}

function worldEvent() {
  if (!chance(0.28)) return "";
  const teams = availableTeamsForYear(state.year).filter((team) => team !== state.team);
  if (!teams.length) return "";
  const winner = pick(teams);
  const roster = rosterFor(winner);
  const star = roster ? playerHandle(pick(Object.values(roster))) : "明星选手";
  return `${winner}在世界赛打出惊人表现，${star}成为这段历史里的主角。`;
}

function runInternational(stageName) {
  const score = weightedPower() + state.stats.mental * 0.45 + rand(-34, 22) + sumMods("clutch");
  if (score >= 156 && stageName === "世界赛期间" && chance(0.03 + Math.max(0, state.careerCeilingRank - 3) * 0.035)) {
    state.worldsTitles += 1;
    state.trophies.push("世界冠军");
    if (chance(0.32)) state.trophies.push("FMVP");
    if (state.worldsTitles >= 3) endLife("三冠王", markEvent("life_event", "你成为LPL历史级传奇，名字被写进每一代玩家的青春里。"));
    else if (state.trophies.includes("FMVP")) endLife("FMVP", markEvent("life_event", "世界冠军加FMVP，你从网吧少年变成了赛区门面。"));
    else endLife("世界冠军", markEvent("life_event", "你真的做到了。那年金色的雨落在你肩上。"));
    return null;
  }
  if (score >= 132) return markEvent("tournament_event", `${stageName}，四分之一决赛面对T1，你们苦战五局，最终遗憾落败。Faker在赛后与你握手致意。`);
  if (score >= 104) return markEvent("tournament_event", `${stageName}，你在国际赛场证明自己，但队伍最终止步淘汰赛。`);
  return markEvent("tournament_event", `${stageName}，你第一次感受到世界级比赛的压迫感，许多平时能做出的判断都慢了半拍。`);
}

function proSeasonTurn() {
  const strength = weightedPower() + state.stats.mental * 0.32 + state.stats.discipline * 0.22 + state.stats.ambition * 0.18 + state.stats.social * 0.12 + rand(-18, 18) + sumMods("clutch");
  const stageName = PRO_STAGES[state.seasonIndex] || state.season || "春季赛";
  if (state.league === "LPL") return lplStageEvent(stageName, strength);
  return markEvent("life_event", `${stageName}，你还没有明确的职业身份，只能继续等待机会。`);
}

function nonProTurn() {
  if (state.phase === "school") {
    if (state.age >= 22 && chance(0.32)) {
      endLife("电竞爱好者", markEvent("life_event", "你大学毕业，依旧会在周末和朋友开黑。电竞没有成为职业，但一直是热爱。"));
      return null;
    }
    return markEvent("life_event", pick(["你把更多精力放在学业上，偶尔上号仍然很强。", "你看着LPL比赛，偶尔会想如果当年再进一步会怎样。"]));
  }
  if (state.phase === "streamless") {
    if (state.age >= 24 && chance(0.35)) {
      endLife(rankIndex() >= 9 ? "路人传奇" : "网吧传奇", markEvent("life_event", "你没进职业，但在自己的服务器里留下了很响的ID。"));
      return null;
    }
    return playRanked();
  }
  return markEvent("life_event", "你继续在现实生活和游戏热爱之间寻找平衡。");
}

function destinyRankFromScore(score = state.destinyScore ?? 0) {
  if (score >= 86) return 4;
  if (score >= 72) return 3;
  if (score >= 56) return 2;
  if (score >= 42) return 1;
  return 0;
}

function destinyLabel(rank = destinyRankFromScore()) {
  return ["普通人", "主播", "青训水平", "LPL水平", "明星选手"][rank] || "普通人";
}

function recalculateDestiny() {
  if (!state) return "";
  let score = state.destinyBase;
  score += (weightedPower() - 62) * 0.72;
  score += Math.max(0, state.stats.talent - 58) * 0.2;
  score += Math.max(0, state.stats.ambition - 58) * 0.16;
  score += Math.max(0, state.stats.discipline - 58) * 0.14;
  score += Math.max(0, state.stats.social - 60) * 0.1;
  score += Math.max(0, rankIndex() - 5) * 4;
  score += state.competitionScore * 0.12;
  if (state.league === "LPL") score += 12;
  if (state.trophies.includes("LPL冠军")) score += 6;
  if (state.worldsTitles) score += state.worldsTitles * 12;
  if (state.losses >= 5) score -= 5;
  if (state.age > state.peakAge) score -= (state.age - state.peakAge) * 4;
  if (state.age >= state.collapseAge) score -= 12;

  const previousRank = state.careerCeilingRank ?? destinyRankFromScore(score);
  state.destinyScore = clamp(Math.round(score), 0, 100);
  state.careerCeilingRank = destinyRankFromScore(state.destinyScore);
  state.careerCeiling = destinyLabel(state.careerCeilingRank);
  if (state.careerCeilingRank > previousRank) return markEvent("life_event", "你用表现改变了外界对你的上限判断。");
  if (state.careerCeilingRank < previousRank) return markEvent("life_event", "连续的低迷让一些原本属于你的机会慢慢消失。");
  return "";
}

function forcedEndingTitle() {
  if (state.worldsTitles >= 3) return "三冠王";
  if (state.worldsTitles >= 1) return "世界冠军";
  if (state.trophies.includes("LPL冠军") || weightedPower() >= 86) return "联赛明星";
  if (state.league === "LPL") return "LPL选手";
  if (rankIndex() >= 9) return "路人传奇";
  return "电竞爱好者";
}

function shouldForceUnfinishedEnding() {
  return !state.ended && (state.year >= END_YEAR || state.age >= 27) && state.age < state.collapseAge && weightedPower() >= 72;
}

function advanceTime() {
  if (state.phase === "teen" || state.phase === "academy" || state.phase === "school" || state.phase === "streamless") {
    if (state.half === "上半年") {
      state.half = "下半年";
    } else {
      state.half = "上半年";
      state.year += 1;
      state.age = ageFromYear(state.year);
    }
    return formatTurn();
  }

  state.seasonIndex = ((state.seasonIndex ?? -1) + 1) % PRO_STAGES.length;
  if (state.seasonIndex === 0) {
    state.year += 1;
    state.age = ageFromYear(state.year);
    state.qualifiedMSI = false;
    state.qualifiedWorlds = false;
  }
  state.season = PRO_STAGES[state.seasonIndex];
  return formatTurn();
}

function nextTurn() {
  if (!state || state.ended) return;
  const turnName = advanceTime();
  state.turn += 1;
  const details = [];
  const { gains, lazyTurn } = train();
  const trainingText = trainingStory(gains, lazyTurn);
  if (trainingText) details.push(trainingText);
  const declineText = applyAgeDecline();
  if (declineText) details.push(declineText);

  let eventText = "";
  if (state.phase === "teen") {
    const event = eventForTeen();
    eventText = event.text;
    const scout = eventText.includes("【青训事件】") ? null : scoutCheck();
    const branch = branchAtEighteen();
    if (scout) eventText += ` ${scout}`;
    if (branch) eventText += ` ${markEvent("life_event", branch)}`;
  } else if (state.phase === "academy") {
    const academy = academyRankTurn();
    if (!academy) return render();
    eventText = academy;
  } else if (state.phase === "pro") {
    const pro = proSeasonTurn();
    if (!pro) return render();
    eventText = pro;
  } else {
    const casual = nonProTurn();
    if (!casual) return render();
    eventText = casual;
  }

  const hiddenCurveText = curveNotice();
  if (hiddenCurveText) eventText += ` ${hiddenCurveText}`;
  const destinyText = recalculateDestiny();
  if (destinyText) eventText += ` ${destinyText}`;
  const growthAmount = Object.values(gains).reduce((sum, value) => sum + value, 0);
  if (growthAmount >= 5) eventText += ` ${markEvent("training_event", "这段时间的训练开始集中兑现，你能明显感觉到自己变强了。")}`;

  if ((state.year >= END_YEAR || state.age >= 27) && !state.ended) {
    if (shouldForceUnfinishedEnding()) {
      endLife("未完待续-强制结束", markEvent("life_event", `2025赛季结束，27岁的你仍然觉得自己还能继续打。系统在这里强制收束本次模拟。当前评价：${forcedEndingTitle()}。`));
    } else {
      const tragicProdigy = state.peakAge <= 18 && state.collapseAge <= 20 && state.league && !state.worldsTitles;
      const lateBloomer = state.peakAge >= 24 && (state.worldsTitles || state.trophies.includes("LPL冠军"));
      const ending = tragicProdigy ? "伤仲永" : lateBloomer ? "大器晚成" : forcedEndingTitle();
      endLife(ending, markEvent("life_event", "2025赛季结束，27岁的你迎来本次模拟的终点。"));
    }
  }

  const deltaText = STAT_META.map(([key, label]) => gains[key] ? `${label}${gains[key] > 0 ? "+" : ""}${gains[key]}` : null).filter(Boolean).join("，");
  log(turnName, eventText, [deltaText, ...details].filter(Boolean).join("；"));
  render();
}

function endLife(title, text) {
  state.ended = true;
  state.ending = title;
  state.career = title;
  stopAuto();
  els.nextBtn.disabled = true;
  els.autoBtn.disabled = true;
  log(`${state.year}年 ${state.age}岁 结局`, `${text} 结局：${title}`, state.trophies.length ? `荣誉：${state.trophies.join("、")}` : "没有冠军也算一种人生", true);
}

function newLife(testRoute = "") {
  stopAuto();
  const hiddenGrowth = createHiddenGrowthProfile(testRoute);
  const destinyBase = [30, 48, 62, 78, 92][hiddenGrowth.careerCeilingRank] + rand(-6, 6);
  const chosenRole = els.roleSelect.value;
  const rankSeed = testRankSeed(testRoute);
  const family = familySupportProfile();
  state = {
    name: els.playerName.value.trim() || "少年",
    role: chosenRole,
    year: START_YEAR,
    age: START_AGE,
    half: "上半年",
    season: "春季赛",
    seasonIndex: -1,
    turn: 0,
    phase: "teen",
    path: "未分化",
    career: "热爱英雄联盟的学生",
    stats: boostTestStats(createStats(), testRoute),
    talents: createTalents(),
    rankPoints: rankSeed.rankPoints,
    initialRankLabel: rankSeed.label,
    initialRankBonus: rankSeed.bonus,
    competitionScore: 0,
    familySupport: family.score,
    familySupportLevel: family.level,
    familySupportText: family.text,
    studyPressure: family.studyPressure,
    team: null,
    league: null,
    academyEntryAge: null,
    academyGrowthMod: 1,
    academyMetrics: createAcademyMetrics(),
    proMetrics: createProMetrics(),
    proRouteClosed: false,
    replacedPlayer: null,
    contractYears: 0,
    championPool: createChampionPool(chosenRole),
    eventCounts: {},
    recentEarlyEvents: [],
    friends: ["阿杰", "小王", "老李"],
    testRoute,
    ...hiddenGrowth,
    destinyBase,
    destinyScore: destinyBase,
    destinyNotices: {},
    trophies: [],
    worldsTitles: 0,
    qualifiedMSI: false,
    qualifiedWorlds: false,
    losses: 0,
    ended: false,
    ending: null
  };
  els.timeline.innerHTML = "";
  els.homeView.hidden = true;
  els.gameView.hidden = false;
  els.nextBtn.disabled = false;
  els.autoBtn.disabled = false;
  els.startBtn.textContent = "重新开局";
  const testText = testRoute === "star" ? "测试：明星选手路线。" : testRoute === "general" ? "测试：一般选手路线。" : "";
  log(formatTurn(), `你开始认真玩《英雄联盟》，主玩${ROLES[state.role].label}。`, `开局定位：${state.initialRankLabel}。家庭支持：${familySupportLabel(state.familySupportLevel)}。${state.familySupportText}${testText}`);
  render();
}

function render() {
  if (!state) {
    els.statsGrid.innerHTML = "";
    els.talentList.innerHTML = "";
    els.careerBox.textContent = "选择位置后开始人生。";
    return;
  }
  els.lockedName.textContent = state.name;
  els.lockedRole.textContent = ROLES[state.role].label;
  els.ageLabel.textContent = state.phase === "pro" ? `${state.year}年 ${state.age}岁 ${state.season}` : `${state.year}年 ${state.age}岁 ${state.half}`;
  els.pathLabel.textContent = state.path;
  els.rankLabel.textContent = currentRank();
  els.powerLabel.textContent = `总评 ${weightedPower()}`;
  els.talentCount.textContent = `${state.talents.length}个`;
  els.careerLabel.textContent = state.ending || state.career;
  els.statsGrid.innerHTML = STAT_META.map(([key, label]) => `
    <article class="stat-card">
      <div class="stat-row"><strong>${label}</strong><span>${state.stats[key]}</span></div>
      <div class="bar"><span style="width:${state.stats[key]}%"></span></div>
    </article>
  `).join("");
  els.talentList.innerHTML = state.talents.map((talent) => `
    <span class="talent-tag ${talent.type === "bad" ? "bad" : ""}" title="${talent.effect}">${talent.name}</span>
  `).join("");
  const proLine = state.team ? `所属：${state.team} / ${state.league || "青训观察"}` : "所属：无俱乐部";
  const rosterLine = state.team && rosterFor(state.team) ? `<br>${rosterText(state.team)}` : "";
  els.careerBox.innerHTML = `
    <strong>${state.name}</strong>，${ROLES[state.role].label}<br>
    时间：${formatTurn()}<br>
    ${proLine}<br>
    家庭支持：${state.familySupportLevel || "普通"}<br>
    当前身份：${state.career}${rosterLine}
  `;
  els.trophyRack.innerHTML = state.trophies.map((trophy) => `<span class="trophy">${trophy}</span>`).join("");
}

function toggleAuto() {
  if (autoTimer) {
    stopAuto();
    return;
  }
  els.autoBtn.textContent = "停止自动";
  autoTimer = window.setInterval(() => {
    if (!state || state.ended) {
      stopAuto();
      return;
    }
    nextTurn();
  }, 260);
}

function stopAuto() {
  if (autoTimer) window.clearInterval(autoTimer);
  autoTimer = null;
  if (els.autoBtn) els.autoBtn.textContent = "自动到结局";
}

function drawRift() {
  const canvas = els.canvas;
  if (!canvas?.getContext) return;
  const ctx = canvas.getContext("2d");
  const width = canvas.width;
  const height = canvas.height;
  ctx.clearRect(0, 0, width, height);
  const bg = ctx.createLinearGradient(0, 0, width, height);
  bg.addColorStop(0, "#082019");
  bg.addColorStop(0.55, "#10271f");
  bg.addColorStop(1, "#10110f");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, width, height);
  ctx.strokeStyle = "rgba(220,180,72,.28)";
  ctx.lineWidth = 18;
  ctx.beginPath();
  ctx.moveTo(width * 0.2, height);
  ctx.lineTo(width * 0.92, height * 0.18);
  ctx.stroke();
  ctx.strokeStyle = "rgba(60,180,145,.16)";
  ctx.lineWidth = 14;
  ctx.beginPath();
  ctx.moveTo(width * 0.1, 0);
  ctx.lineTo(width * 0.62, height);
  ctx.stroke();
  for (let i = 0; i < 38; i += 1) {
    ctx.fillStyle = i % 3 === 0 ? "rgba(236,194,72,.14)" : "rgba(94,201,128,.13)";
    ctx.beginPath();
    ctx.arc(rand(20, width - 20), rand(40, height - 40), rand(2, 12), 0, Math.PI * 2);
    ctx.fill();
  }
}

const uiNodes = {
  currentTurnLine: document.querySelector("#currentTurnLine"),
  eventTitle: document.querySelector("#eventTitle"),
  eventBody: document.querySelector("#eventBody"),
  eventDelta: document.querySelector("#eventDelta"),
  choiceBar: document.querySelector("#choiceBar"),
  mainAdvanceBtn: document.querySelector("#mainAdvanceBtn"),
  fullTimelineBtn: document.querySelector("#fullTimelineBtn"),
  timelineFilters: document.querySelector("#timelineFilters"),
  familyBox: document.querySelector("#familyBox"),
  goalLabel: document.querySelector("#goalLabel")
};

const CLEAN_ROLES = {
  top: "上单",
  jungle: "打野",
  mid: "中单",
  adc: "ADC",
  support: "辅助"
};

const CLEAN_RANKS = ["青铜", "白银", "黄金", "铂金", "翡翠", "钻石", "国服大师", "国服宗师", "国服王者", "韩服大师", "韩服宗师", "韩服王者"];
const CLEAN_STAT_META = [
  ["talent", "天赋", "决定上限、操作灵感和突然开窍的概率。"],
  ["discipline", "自制力", "影响训练收益、摆烂概率、签约后放纵概率。"],
  ["ambition", "野心", "影响争取机会、转会选择和冲击更高舞台的欲望。"],
  ["social", "情商", "影响队内关系、试训沟通和关键机会的人缘。"],
  ["mental", "心态", "影响连败恢复、BO5表现和大赛稳定性。"]
];

let timelineExpanded = true;
let timelineFilter = "all";
let baseLog = log;
let baseRender = render;
let baseNextTurn = nextTurn;
let baseNewLife = newLife;

function cleanRoleLabel(role) {
  return CLEAN_ROLES[role] || role || "中单";
}

function cleanRankLabel() {
  const index = Math.max(0, Math.min(CLEAN_RANKS.length - 1, rankIndex()));
  return CLEAN_RANKS[index] || "定位中";
}

function rankClassName(rank) {
  if (/韩服|王者/.test(rank)) return "rank-challenger";
  if (/宗师/.test(rank)) return "rank-grandmaster";
  if (/大师/.test(rank)) return "rank-master";
  if (/钻石/.test(rank)) return "rank-diamond";
  if (/翡翠/.test(rank)) return "rank-emerald";
  if (/铂金/.test(rank)) return "rank-platinum";
  if (/黄金/.test(rank)) return "rank-gold";
  if (/白银/.test(rank)) return "rank-silver";
  return "rank-bronze";
}

function familySupportLabel(level = "普通") {
  return {
    "极低": "极力反对",
    "较低": "反对",
    "普通": "中立",
    "较高": "支持",
    "极高": "大力支持"
  }[level] || "中立";
}

function familySupportClassName(level = "普通") {
  return {
    "极低": "support-hostile",
    "较低": "support-against",
    "普通": "support-neutral",
    "较高": "support-good",
    "极高": "support-great"
  }[level] || "support-neutral";
}

function cleanSeasonLabel() {
  const stages = ["春季赛", "MSI", "夏季赛", "Worlds", "转会期"];
  if (state?.phase !== "pro") return state?.half || "上半年";
  return stages[Math.max(0, state.seasonIndex || 0)] || "春季赛";
}

function turnLineText() {
  if (!state) return "2011年 · 13岁 · 上半年";
  return state.phase === "pro"
    ? `${state.year}年 · ${state.age}岁 · ${cleanSeasonLabel()}`
    : `${state.year}年 · ${state.age}岁 · ${state.half || "上半年"}`;
}

function stripVersionText(text = "") {
  return String(text)
    .replace(/[^。！？.!?]*版本[^。！？.!?]*[。！？.!?]?/g, "")
    .replace(/[；;]\s*[；;]/g, "；")
    .replace(/\s+/g, " ")
    .trim();
}

function secondPersonText(text = "") {
  const name = state?.name || "";
  return stripVersionText(String(text))
    .replaceAll(name, "你")
    .replace(/他(?=的|在|把|从|没|终|第|也|仍|还|已|会|能|想|被|进入|成为|开始|发现|选择|决定|感觉|拿到|收到|完成|失去|获得|加入|离开|面对|意识)/g, "你")
    .replaceAll("他的", "你的")
    .trim();
}

function eventTitleFrom(entry) {
  if (!entry || !state) return "【人生开端】";
  if (entry.ending) return "【人生结局】";
  const text = `${entry.event || ""} ${entry.delta || ""}`;
  if (state.turn === 0) return "【人生开端】";
  if (/试训|青训|职业|合同|俱乐部|LPL|转会|报价/.test(text)) return "【职业转折】";
  if (/冠军|决赛|Worlds|MSI|春季赛|夏季赛|比赛|赛/.test(text)) return "【赛场回声】";
  if (/父母|家庭|学习|学校|补习/.test(text)) return "【家庭与学业】";
  if (/巅峰|下滑|谷底|疲惫|状态/.test(text)) return "【状态变化】";
  if (/Rank|排位|上分|段位/.test(text)) return "【排位岁月】";
  return "【人生事件】";
}

function archiveTitleFrom(entry) {
  return eventTitleFrom(entry).replace(/[【】]/g, "");
}

function categoryFromText(text = "", ending = false) {
  if (ending) return "life";
  if (/试训|青训|青训资格|青训合同|淘汰/.test(text)) return "academy";
  if (/Rank|排位|段位|上分|掉分|王者|大师|宗师|钻石|青铜|白银|黄金|铂金/.test(text)) return "rank";
  if (/转会|合同|续约|自由人|报价|签约|错过|BLG|JDG|LGD|EDG|RNG|TES|IG|FPX|WE|OMG/.test(text)) return "transfer";
  if (/队友|教练|首发|替补|基地|队伍|队内/.test(text)) return "team";
  if (/比赛|赛事|冠军|决赛|校赛|网吧赛|LPL|MSI|Worlds|世界赛|春季赛|夏季赛/.test(text)) return "match";
  if (/巅峰|下滑|谷底|恢复|疲惫|状态|吸氧|反应/.test(text)) return "state";
  return "life";
}

function categoryLabel(category) {
  return {
    life: "人生",
    rank: "排位",
    academy: "青训",
    match: "比赛",
    transfer: "转会",
    team: "队伍",
    state: "状态"
  }[category] || "人生";
}

function formatDeltaPills(deltaMap = {}) {
  const entries = CLEAN_STAT_META.map(([key, label]) => [label, deltaMap[key] || 0]).filter(([, value]) => value !== 0);
  if (!entries.length) return `<span class="delta-pill">本回合属性无明显变化</span>`;
  return entries.map(([label, value]) => {
    const sign = value > 0 ? "+" : "";
    const type = value > 0 ? "positive" : "negative";
    return `<span class="delta-pill ${type}">${label} ${sign}${value}</span>`;
  }).join("");
}

function escapeHtml(value = "") {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll("\"", "&quot;")
    .replaceAll("'", "&#39;");
}

function eventIcon(title = "") {
  if (/排位|Rank/.test(title)) return "↗";
  if (/青训|试训|邀请/.test(title)) return "◎";
  if (/队内|基地|阵容|队伍/.test(title)) return "◆";
  if (/比赛|赛事|首秀|冠军|LPL|MSI|Worlds/.test(title)) return "★";
  if (/转会|合同|签约/.test(title)) return "⇄";
  if (/状态|巅峰|下滑|谷底/.test(title)) return "◇";
  return "•";
}

function splitSentences(text = "") {
  return String(text)
    .replace(/\s+/g, " ")
    .split(/(?<=[。！？.!?])\s*/)
    .map((part) => part.trim())
    .filter(Boolean);
}

function chunkSentences(sentences, size = 3) {
  const chunks = [];
  for (let index = 0; index < sentences.length; index += size) {
    chunks.push(sentences.slice(index, index + size).join(" "));
  }
  return chunks;
}

function parseRoster(text = "") {
  const match = text.match(/当前阵容：(.+)$/);
  if (!match) return [];
  return match[1].split("/").map((item) => item.trim()).filter(Boolean);
}

function stripRoster(text = "") {
  return text.replace(/当前阵容：.+$/g, "").trim();
}

function extractResultText(text = "", fallback = "") {
  const results = [];
  const rank = text.match(/排位变化：\s*([+-]?\d+)/);
  if (rank) {
    const value = rank[1].trim();
    results.push(`排名 ${value.startsWith("-") || value.startsWith("+") ? value : `+${value}`}`);
  }
  const attrs = [...text.matchAll(/(天赋|自制力|野心|情商|心态)\s*([+-]\d+)/g)].map((match) => `${match[1]} ${match[2]}`);
  if (attrs.length) results.push(attrs.join(" · "));
  if (/青训/.test(text) && /发来邀请|邀请|送来合同|送上青训合同|青训合同|签下/.test(text)) {
    const team = text.match(/(EDG|RNG|WE|IG|LGD|OMG|FPX|JDG|BLG|TES)/)?.[1];
    if (team) results.push(`获得 ${team} 青训邀请`);
  } else if (/一队合同|正式加入|LPL选手/.test(text)) {
    const team = text.match(/(EDG|RNG|WE|IG|LGD|OMG|FPX|JDG|BLG|TES)/)?.[1];
    if (team) results.push(`加入 ${team} 一队`);
  }
  if (/MVP/.test(text)) results.push("首战 MVP");
  return [...new Set(results)].join(" · ");
}

function stageEventCards(text = "", options = {}) {
  const clean = stripRoster(secondPersonText(text));
  const roster = parseRoster(secondPersonText(text));
  const parts = [];
  const regex = /【([^】]+)】/g;
  let match;
  let lastIndex = 0;
  let currentTitle = options.title || "人生事件";
  while ((match = regex.exec(clean))) {
    const body = clean.slice(lastIndex, match.index).trim();
    if (body) parts.push({ title: currentTitle, text: body });
    currentTitle = match[1];
    lastIndex = regex.lastIndex;
  }
  const tail = clean.slice(lastIndex).trim();
  if (tail) parts.push({ title: currentTitle, text: tail });
  const normalized = parts.length ? parts : [{ title: options.title || "人生事件", text: clean || fallbackEventText() }];
  return normalized.flatMap((part) => {
    const chunks = chunkSentences(splitSentences(part.text), 3);
    return (chunks.length ? chunks : [part.text]).map((chunk, index) => ({
      title: part.title,
      text: chunk,
      result: index === chunks.length - 1 ? extractResultText(chunk, options.result) : "",
      roster: /队内|基地|阵容/.test(part.title) ? roster : []
    }));
  });
}

function renderStageCards(text = "", options = {}) {
  return stageEventCards(text, options).map((card) => {
    const teamClass = card.roster?.length ? " team-event" : "";
    return `
      <article class="stage-event-card${teamClass}">
        <div class="stage-event-icon">${eventIcon(card.title)}</div>
        <div>
          <div class="stage-event-title">${escapeHtml(card.title)}</div>
          <div class="stage-event-text">${escapeHtml(card.text)}</div>
          ${card.result ? `<div class="stage-result">${escapeHtml(card.result)}</div>` : ""}
          ${card.roster?.length ? `<div class="stage-roster">${card.roster.map((item) => `<span>${escapeHtml(item)}</span>`).join("")}</div>` : ""}
        </div>
      </article>
    `;
  }).join("");
}

function nextTurnButtonText() {
  if (!state || state.turn === 0) return "开始游戏";
  if (state.phase === "pro") return `进入下一阶段 →`;
  if (state.phase === "academy") return `继续青训Rank →`;
  if (state.half === "上半年") return `进入 ${state.year}年·下半年 →`;
  return `进入 ${state.year + 1}年·上半年 →`;
}

function clubText() {
  return state?.team ? state.team : "无俱乐部";
}

function academyStatusText() {
  if (!state) return "";
  if (state.team && state.academyEntryAge) return `${state.team}已签下你`;
  if (state.team) return `${state.team}已考察你`;
  if (state.academyInterest?.team) return `${state.academyInterest.team}${state.academyInterest.status}`;
  return "";
}

function potentialAcademyTeam() {
  if (state?.academyInterest?.team) return state.academyInterest.team;
  const candidates = availableTeamsForYear(state?.year || START_YEAR).filter((teamId) => ["EDG", "WE", "IG", "LGD", "OMG", "RNG", "FPX", "JDG", "BLG", "TES"].includes(teamId));
  return candidates.length ? pick(candidates) : "某支队伍";
}

function updateAcademyInterestFromEvent(text = "") {
  if (!state || state.team || state.proRouteClosed || state.age < MIN_ACADEMY_AGE) return;
  if (!/青训|试训|俱乐部|联系方式|教练|邮箱/.test(text)) return;
  const team = potentialAcademyTeam();
  const status = /试训|教练|考察/.test(text) ? "已考察你" : "接触中";
  state.academyInterest = { team, status };
}

function renderTimelineList() {
  if (!state || !els.timeline) return;
  const entries = state.history || [];
  const filtered = timelineFilter === "all" ? entries : entries.filter((entry) => entry.category === timelineFilter);
  const visible = timelineExpanded ? filtered : filtered.slice(0, 8);
  els.timeline.classList.toggle("expanded", timelineExpanded);
  els.timeline.innerHTML = visible.map((entry) => `
    <li class="${entry.ending ? "ending" : ""}">
      <div class="turn">${entry.turn}<span class="category">${categoryLabel(entry.category)}</span></div>
      <div class="archive-title">【${entry.title || archiveTitleFrom(entry)}】</div>
      <div class="event">${secondPersonText(entry.event)}</div>
      ${entry.delta ? `<div class="delta">${secondPersonText(entry.delta)}</div>` : ""}
    </li>
  `).join("");
  if (uiNodes.fullTimelineBtn) {
    uiNodes.fullTimelineBtn.textContent = timelineExpanded ? "显示最近记录" : "完整记录";
  }
  els.timeline.scrollTop = 0;
}

function renderCurrentEvent() {
  if (!state) return;
  if (state.pendingChoice && state.currentChoiceEvent) {
    if (uiNodes.currentTurnLine) uiNodes.currentTurnLine.textContent = turnLineText();
    if (uiNodes.eventTitle) uiNodes.eventTitle.textContent = `【${state.currentChoiceEvent.title}】`;
    if (uiNodes.eventBody) uiNodes.eventBody.innerHTML = renderStageCards(state.currentChoiceEvent.body, { title: state.currentChoiceEvent.title });
    if (uiNodes.eventDelta) uiNodes.eventDelta.innerHTML = `<span class="delta-pill">等待你的选择</span>`;
    if (uiNodes.mainAdvanceBtn) {
      uiNodes.mainAdvanceBtn.disabled = true;
      uiNodes.mainAdvanceBtn.textContent = "请选择这一回合的行动";
    }
    return;
  }
  const entry = state.history?.[0];
  if (uiNodes.currentTurnLine) uiNodes.currentTurnLine.textContent = entry?.turn || turnLineText();
  if (uiNodes.eventTitle) uiNodes.eventTitle.textContent = eventTitleFrom(entry);
  if (uiNodes.eventBody) uiNodes.eventBody.innerHTML = renderStageCards(entry?.event || fallbackEventText(), { title: archiveTitleFrom(entry), result: secondPersonText(entry?.delta || "") });
  if (uiNodes.eventDelta) uiNodes.eventDelta.innerHTML = formatDeltaPills(entry?.statDelta || state.lastStatDelta || {});
  if (uiNodes.mainAdvanceBtn) {
    uiNodes.mainAdvanceBtn.disabled = !!state.ended || !!state.pendingChoice;
    uiNodes.mainAdvanceBtn.textContent = state.ended ? "人生已经结束" : nextTurnButtonText();
  }
}

function shouldOfferChoice() {
  return state && !state.ended && state.phase === "teen" && state.turn > 0 && state.turn % 4 === 0 && state.choiceResolvedTurn !== state.turn;
}

function ensureChoiceEvent() {
  if (!state || state.pendingChoice || !shouldOfferChoice()) return;
  state.currentChoiceEvent = {
    title: state.age < 16 ? "暑假的选择" : "人生岔路",
    body: state.age < 16
      ? "你收到了同学的网吧赛邀请，同时父母为你报了补习班。\n这个暑假怎么过，会悄悄改变你之后的人生节奏。"
      : "排位、学业和朋友都在争夺你的时间。\n你必须决定这一回合把精力放在哪里。"
  };
  state.pendingChoice = [
    { label: "疯狂Rank", desc: "你把课余时间全部投入排位。", delta: { talent: 2, ambition: 1, discipline: -1 }, rank: 8 },
    { label: "参加补习班", desc: "你暂时把重心拉回学业和家庭期待。", delta: { discipline: 2, social: 1, ambition: -1 }, rank: -2 },
    { label: "和朋友去网吧", desc: "你和朋友打了一整晚，快乐是真的，训练也是真的散。", delta: { social: 2, mental: 1, discipline: -2 }, rank: 3 }
  ];
}

function renderChoices() {
  if (!uiNodes.choiceBar || !state) return;
  ensureChoiceEvent();
  if (!state.pendingChoice) {
    uiNodes.choiceBar.hidden = true;
    uiNodes.choiceBar.innerHTML = "";
    return;
  }
  uiNodes.choiceBar.hidden = false;
  uiNodes.choiceBar.innerHTML = state.pendingChoice.map((choice, index) => (
    `<button class="choice-button" type="button" data-choice-index="${index}">${choice.label}</button>`
  )).join("");
}

function applyChoice(index) {
  if (!state?.pendingChoice) return;
  const choice = state.pendingChoice[index];
  if (!choice) return;
  if (typeof choice.resolve === "function") {
    const before = { ...state.stats };
    const promptTitle = state.currentChoiceEvent?.title || "签约选择";
    const resultText = choice.resolve();
    const delta = {};
    Object.keys(before).forEach((key) => {
      const change = (state.stats?.[key] || 0) - before[key];
      if (change) delta[key] = change;
    });
    state.currentChoiceEvent = null;
    state.pendingChoice = null;
    state.lastStatDelta = delta;
    state.choiceResolvedTurn = state.turn;
    log(formatTurn(), resultText, "", false);
    if (state.history?.[0]) {
      state.history[0].title = promptTitle;
      state.history[0].category = choice.contractType === "lpl" ? "transfer" : "academy";
    }
    render();
    return;
  }
  Object.entries(choice.delta).forEach(([key, value]) => {
    state.stats[key] = clamp(state.stats[key] + value, 1, 99);
  });
  state.rankPoints += choice.rank;
  state.lastStatDelta = choice.delta;
  state.choiceResolvedTurn = state.turn;
  const promptTitle = state.currentChoiceEvent?.title || "人生选择";
  const promptBody = state.currentChoiceEvent?.body || "";
  state.currentChoiceEvent = null;
  state.pendingChoice = null;
  log(formatTurn(), `${promptBody}\n\n你选择了「${choice.label}」。${choice.desc} 这个选择悄悄改变了你接下来的人生节奏。`, `选择：${choice.label}`, false);
  if (state.history?.[0]) {
    state.history[0].title = promptTitle;
    state.history[0].category = "life";
  }
  render();
}

function renderStoryShell() {
  if (!state) return;
  const role = cleanRoleLabel(state.role);
  const rank = cleanRankLabel();
  if (els.lockedName) els.lockedName.textContent = state.name;
  if (els.lockedRole) els.lockedRole.textContent = role;
  if (els.pathLabel) els.pathLabel.textContent = state.path || "未分化";
  if (els.rankLabel) {
    els.rankLabel.textContent = rank;
    els.rankLabel.className = `rank-badge ${rankClassName(rank)}`;
  }
  if (els.careerLabel) els.careerLabel.textContent = state.ending || state.career || "热爱英雄联盟的学生";
  if (els.powerLabel) els.powerLabel.textContent = `总评 ${weightedPower()}`;
  if (els.statsGrid) {
    els.statsGrid.innerHTML = CLEAN_STAT_META.map(([key, label, help]) => {
      const value = state.stats[key] || 0;
      const change = state.lastStatDelta?.[key] || 0;
      const sign = change > 0 ? "+" : "";
      const type = change > 0 ? "positive" : change < 0 ? "negative" : "";
      return `
        <article class="stat-card" title="${help}">
          <div class="stat-row"><strong>${label}</strong><span>${value}</span><span class="stat-change ${type}">${change ? `${sign}${change}` : ""}</span></div>
          <div class="bar"><span style="width:${value}%"></span></div>
        </article>
      `;
    }).join("");
  }
  if (els.talentCount) els.talentCount.textContent = `${state.talents.length}个`;
  if (els.talentList) {
    els.talentList.innerHTML = state.talents.map((talent) => `
      <span class="talent-tag ${talent.type === "bad" ? "bad" : ""}" title="${talent.effect}">${talent.name}</span>
    `).join("");
  }
  if (els.careerBox) {
    const careerRows = [
      `<div class="career-row"><span class="label">当前身份</span><strong>${state.career || "热爱英雄联盟的学生"}</strong></div>`
    ];
    const academyStatus = academyStatusText();
    if (academyStatus) careerRows.push(`<div class="career-row highlight"><span class="label">青训动态</span><strong>${academyStatus}</strong></div>`);
    if (state.team) careerRows.push(`<div class="career-row"><span class="label">俱乐部</span><strong>${clubText()}</strong></div>`);
    els.careerBox.innerHTML = careerRows.join("");
  }
  if (uiNodes.familyBox) {
    uiNodes.familyBox.innerHTML = `
      <div class="memory-item support-badge ${familySupportClassName(state.familySupportLevel)}">${familySupportLabel(state.familySupportLevel)}</div>
      <div class="memory-item small">${secondPersonText(state.familySupportText || "家里暂时没有过多干涉你的游戏时间。")}</div>
    `;
  }
  if (uiNodes.goalLabel) {
    if (state.ended) {
      uiNodes.goalLabel.textContent = "查看人生轨迹，总结这次重开";
    } else if (state.phase === "pro") {
      uiNodes.goalLabel.textContent = "稳住首发，争取季后赛和世界赛资格";
    } else if (state.phase === "academy") {
      uiNodes.goalLabel.textContent = "在青训队冲Rank，达到国服王者后等待一队提拔或挖角";
    } else if (state.age < MIN_ACADEMY_AGE) {
      uiNodes.goalLabel.textContent = "提升段位，等待被队伍注意";
    } else if (!state.proRouteClosed && state.age <= MAX_ACADEMY_AGE) {
      uiNodes.goalLabel.textContent = "冲击更高段位，争取青训试训";
    } else {
      uiNodes.goalLabel.textContent = "决定学业、路人王或普通人生方向";
    }
  }
  if (els.trophyRack) {
    const memories = (state.history || [])
      .filter((entry) => entry.category !== "state")
      .slice(0, 4)
      .map((entry) => entry.title || archiveTitleFrom(entry));
    const items = state.trophies.length ? state.trophies : memories;
    els.trophyRack.innerHTML = items.length
      ? items.map((item) => `<span class="trophy">${item}</span>`).join("")
      : `<div class="memory-list"><div class="memory-item">开始认真玩英雄联盟</div></div>`;
  }
  renderCurrentEvent();
  renderChoices();
  renderTimelineList();
}

function fallbackEventText() {
  if (!state || state.turn === 0) return "你开始认真玩《英雄联盟》。";
  if (state.phase === "pro") {
    const stage = cleanSeasonLabel();
    if (stage === "转会期") return markEvent("transfer_event", "这个转会期暂时没有新的决定。你留在基地训练，等待俱乐部下一步安排。");
    if (stage === "MSI" || stage === "Worlds") return markEvent("tournament_event", `${stage}期间，你没有新的正式比赛，只能通过训练和复盘保持状态。`);
    return markEvent("tournament_event", `${stage}，你跟随队伍完成训练和备战。这个阶段没有发生足以改变生涯轨迹的大事。`);
  }
  if (state.phase === "academy") return markEvent("academy_event", "你继续留在青训队训练、Rank和等待考察。日子平淡，但职业路还没有结束。");
  if (state.phase === "school") return markEvent("life_event", "你把这段时间投入到学业和现实生活里。");
  if (state.phase === "streamless") return markEvent("rank_event", "你继续在高分段Rank，用自己的方式留在峡谷里。");
  return markEvent("life_event", "这一回合没有发生足以改变人生轨迹的大事。");
}

log = function enhancedLog(turn, event, delta = "", ending = false) {
  if (!state) return baseLog(turn, event, delta, ending);
  const cleanEvent = secondPersonText(event || fallbackEventText());
  const cleanDelta = secondPersonText(delta);
  updateAcademyInterestFromEvent(`${cleanEvent} ${cleanDelta}`);
  const category = categoryFromText(`${cleanEvent} ${cleanDelta}`, ending);
  const entry = {
    turn,
    event: cleanEvent,
    summary: cleanEvent.split(/[。！？]/).filter(Boolean)[0] || cleanEvent,
    delta: cleanDelta,
    statDelta: state.lastStatDelta || {},
    category,
    title: archiveTitleFrom({ event: cleanEvent, delta: cleanDelta, ending, category }),
    ending
  };
  state.history = state.history || [];
  state.history.unshift(entry);
  renderCurrentEvent();
  renderTimelineList();
};

render = function enhancedRender() {
  try {
    baseRender();
  } catch (error) {
    console.warn("Legacy render skipped:", error);
  }
  renderStoryShell();
};

nextTurn = function enhancedNextTurn() {
  if (!state || state.ended || state.pendingChoice) return;
  const before = state.stats ? { ...state.stats } : {};
  baseNextTurn();
  if (!state) return;
  const delta = {};
  Object.keys(before).forEach((key) => {
    const change = (state.stats?.[key] || 0) - before[key];
    if (change) delta[key] = change;
  });
  state.lastStatDelta = delta;
  if (state.history?.[0]) state.history[0].statDelta = delta;
  render();
};

newLife = function enhancedNewLife(testRoute = "") {
  timelineExpanded = true;
  timelineFilter = "all";
  baseNewLife(testRoute);
  if (!state) return;
  state.history = state.history || [];
  state.lastStatDelta = {};
  state.pendingChoice = null;
  state.currentChoiceEvent = null;
  state.academyInterest = null;
  render();
};

uiNodes.mainAdvanceBtn?.addEventListener("click", () => nextTurn());
uiNodes.fullTimelineBtn?.addEventListener("click", () => {
  timelineExpanded = !timelineExpanded;
  renderTimelineList();
});
uiNodes.timelineFilters?.addEventListener("click", (event) => {
  const button = event.target.closest("[data-filter]");
  if (!button) return;
  timelineFilter = button.dataset.filter || "all";
  uiNodes.timelineFilters.querySelectorAll("[data-filter]").forEach((item) => {
    item.classList.toggle("active", item === button);
  });
  renderTimelineList();
});
uiNodes.choiceBar?.addEventListener("click", (event) => {
  const button = event.target.closest("[data-choice-index]");
  if (!button) return;
  applyChoice(Number(button.dataset.choiceIndex));
});

els.homeBtn?.addEventListener("click", () => {
  stopAuto();
  if (els.gameView) els.gameView.hidden = true;
  if (els.homeView) els.homeView.hidden = false;
  drawRift();
});
els.homeStartBtn?.addEventListener("click", () => newLife());
els.startBtn?.addEventListener("click", () => newLife());
els.newLifeBtn?.addEventListener("click", () => newLife());
els.testGeneralBtn?.addEventListener("click", () => newLife("general"));
els.testStarBtn?.addEventListener("click", () => newLife("star"));
els.nextBtn?.addEventListener("click", nextTurn);
els.autoBtn?.addEventListener("click", toggleAuto);
els.reviewBtn?.addEventListener("click", () => {
  if (els.reviewHint) els.reviewHint.textContent = "敬请期待";
});

const rosterValidationErrors = validateAllRosters();
if (rosterValidationErrors.length) {
  console.warn("Roster validation warnings:", rosterValidationErrors);
}

window.validateRoster = validateRoster;
window.validateAllRosters = validateAllRosters;
window.EVENT_TYPE_CHILDREN = EVENT_TYPE_CHILDREN;
window.__lifeSimDebug = () => state ? {
  year: state.year,
  age: state.age,
  half: state.half,
  season: state.season,
  phase: state.phase,
  path: state.path,
  career: state.career,
  team: state.team,
  league: state.league,
  rank: currentRank(),
  rankPoints: state.rankPoints,
  familySupportLevel: state.familySupportLevel,
  academyMetrics: state.academyMetrics ? { ...state.academyMetrics } : null,
  proMetrics: state.proMetrics ? { ...state.proMetrics } : null,
  lplOfferScore: state.phase === "academy" ? lplOfferScore() : null,
  stats: { ...state.stats },
  trophies: [...(state.trophies || [])],
  recentHistory: (state.history || []).slice(0, 5).map((entry) => ({ turn: entry.turn, title: entry.title, event: entry.event })),
  testRoute: state.testRoute,
  pendingChoiceTitle: state.currentChoiceEvent?.title || "",
  pendingChoiceLabels: state.pendingChoice?.map((choice) => choice.label) || [],
  recentEarlyEvents: [...(state.recentEarlyEvents || [])]
} : null;

drawRift();
render();
