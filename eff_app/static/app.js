const dateSelect = document.querySelector("#date-select");
const leagueSelect = document.querySelector("#league-select");
const statusBox = document.querySelector("#status");
const results = document.querySelector("#results");
const overallBody = document.querySelector("#overall-body");
const overallEmpty = document.querySelector("#overall-empty");
const positionGrid = document.querySelector("#position-grid");
const lineupGrid = document.querySelector("#lineup-grid");
const lineupTotal = document.querySelector("#lineup-total");
const lineupHeading = document.querySelector("#lineup-heading");
const lineupEmpty = document.querySelector("#lineup-empty");
const selectedCaption = document.querySelector("#selected-caption");
const gameCount = document.querySelector("#game-count");
const seasonAverageNote = document.querySelector("#season-average-note");
const officialUpdatedAt = document.querySelector("#official-updated-at");
const dataUpdatedAt = document.querySelector("#data-updated-at");
const todayScopeNote = document.querySelector("#today-scope-note");
const matchupsBlock = document.querySelector("#matchups-block");
const matchupsGrid = document.querySelector("#matchups-grid");
const predictionBlock = document.querySelector("#prediction-block");
const predictionGrid = document.querySelector("#prediction-grid");
const predictionTotal = document.querySelector("#prediction-total");
const predictionEmpty = document.querySelector("#prediction-empty");
const teamContextHeading = document.querySelector("#team-context-heading");
const gamesPlayedHeading = document.querySelector("#games-played-heading");
const officialSeasonLink = document.querySelector("#official-season-link");
const scoreBlock = document.querySelector("#score-block");
const scoreTotal = document.querySelector("#score-total");
const scoreGrid = document.querySelector("#score-grid");
const scoreEmpty = document.querySelector("#score-empty");
const ROLE_ORDER = ["C", "PF", "SF", "SG", "PG"];

const bestFiveTabs = document.querySelector("#best-five-tabs");
const bestFivePanels = document.querySelector("#best-five-panels");
const bestFiveSwipeHint = document.querySelector("#best-five-swipe-hint");
const bestFiveDescription = document.querySelector("#best-five-description");
const bestFiveViews = [
  { key: "prediction", button: document.querySelector("#tab-prediction"), panel: predictionBlock },
  { key: "lineup", button: document.querySelector("#tab-lineup"), panel: document.querySelector("#lineup-block") },
  { key: "score", button: document.querySelector("#tab-score"), panel: scoreBlock },
];
let bestFiveScope = "daily";
let availableBestFiveViews = bestFiveViews;
const preferredBestFiveView = { daily: "prediction", today: "prediction", season: "lineup" };

function selectBestFive(key, focus = false) {
  const selected = availableBestFiveViews.find(view => view.key === key) || availableBestFiveViews[0];
  preferredBestFiveView[bestFiveScope] = selected.key;
  for (const view of bestFiveViews) {
    const active = view === selected;
    view.button.setAttribute("aria-selected", String(active));
    view.button.tabIndex = active ? 0 : -1;
    view.panel.hidden = !active;
  }
  const descriptions = {
    prediction: bestFiveScope === "today" ? "試合前平均EFFで選出。試合別記録から算出するため、公式の今季平均と差が出る場合があります。" : "試合前までの平均EFFで選んだ5人と、当日の実績。",
    lineup: bestFiveScope === "daily" ? "当日のEFF合計が最大になる5人。" : "公式シーズン集計の平均EFF合計が最大になる5人。",
    score: "勝利・同チームボーナス込みで選出。カードのレアリティは含みません。",
  };
  bestFiveDescription.textContent = descriptions[selected.key];
  if (focus) selected.button.focus();
}

function configureBestFive(scope) {
  scope = scope === "next" ? "today" : scope;
  bestFiveScope = scope;
  availableBestFiveViews = bestFiveViews.filter(view => scope === "daily"
    || (scope === "today" ? view.key === "prediction" : view.key === "lineup"));
  for (const view of bestFiveViews) view.button.hidden = !availableBestFiveViews.includes(view);
  bestFiveTabs.hidden = availableBestFiveViews.length < 2;
  bestFiveSwipeHint.hidden = availableBestFiveViews.length < 2;
  bestFiveTabs.style.setProperty("--tab-count", availableBestFiveViews.length);
  bestFiveViews[1].button.textContent = scope === "daily" ? "当日EFF" : "今季平均";
  lineupHeading.classList.toggle("sr-only", scope !== "season");
  selectBestFive(preferredBestFiveView[scope]);
}

bestFiveTabs.addEventListener("click", event => {
  const view = bestFiveViews.find(item => item.button === event.target.closest("[role=tab]"));
  if (view) selectBestFive(view.key);
});
bestFiveTabs.addEventListener("keydown", event => {
  const index = availableBestFiveViews.findIndex(view => view.button === event.target);
  if (index < 0) return;
  let next;
  if (event.key === "ArrowRight") next = (index + 1) % availableBestFiveViews.length;
  if (event.key === "ArrowLeft") next = (index + availableBestFiveViews.length - 1) % availableBestFiveViews.length;
  if (event.key === "Home") next = 0;
  if (event.key === "End") next = availableBestFiveViews.length - 1;
  if (next === undefined) return;
  event.preventDefault();
  selectBestFive(availableBestFiveViews[next].key, true);
});
let bestFiveTouch = null;
bestFivePanels.addEventListener("touchstart", event => {
  bestFiveTouch = null;
  if (!window.matchMedia("(max-width: 760px)").matches || event.touches.length !== 1
    || event.target.closest("a,button,input,select,textarea")) return;
  const touch = event.touches[0];
  if (touch.clientX <= 24 || touch.clientX >= window.innerWidth - 24) return;
  bestFiveTouch = { x: touch.clientX, y: touch.clientY, time: Date.now() };
}, { passive: true });
bestFivePanels.addEventListener("touchend", event => {
  const start = bestFiveTouch;
  bestFiveTouch = null;
  if (!start || event.touches.length || !event.changedTouches.length) return;
  const dx = event.changedTouches[0].clientX - start.x;
  const dy = event.changedTouches[0].clientY - start.y;
  if (Math.abs(dx) < 60 || Math.abs(dx) < Math.abs(dy) * 1.5 || Date.now() - start.time > 1000) return;
  const index = availableBestFiveViews.findIndex(view => view.key === preferredBestFiveView[bestFiveScope]);
  const next = index + (dx < 0 ? 1 : -1);
  if (next >= 0 && next < availableBestFiveViews.length) selectBestFive(availableBestFiveViews[next].key);
}, { passive: true });
bestFivePanels.addEventListener("touchcancel", () => { bestFiveTouch = null; }, { passive: true });

function element(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined && text !== null) node.textContent = text;
  return node;
}

async function getJson(url) {
  const response = await fetch(url, { cache: "no-store" });
  const payload = await response.json();
  if (!response.ok) throw new Error(payload.error || "データを読み込めませんでした。");
  if (payload.error) throw new Error(payload.error);
  return payload;
}

function formatDate(date) {
  const [year, month, day] = date.split("-").map(Number);
  return `${year}年${month}月${day}日`;
}

function formatMetric(value) {
  if (value == null || !Number.isFinite(Number(value))) return "—";
  const number = Number(value);
  const rounded = Math.sign(number) * Math.round(Math.abs(number));
  return String(rounded === 0 ? 0 : rounded);
}

function formatUpdatedAt(value) {
  if (!value) return "未取得";
  const date = new Date(value.replace(" ", "T"));
  return Number.isNaN(date.getTime()) ? value : date.toLocaleString("ja-JP");
}

function addOption(select, value, label) {
  const option = document.createElement("option");
  option.value = value;
  option.textContent = label;
  select.append(option);
}

function addTeamContext(parent, teamName, league, matchup, compactRanking = false) {
  if (compactRanking) {
    const context = element("div", "ranking-team-context");
    const teamLine = element("div", "ranking-team-line");
    teamLine.append(element("strong", "ranking-team-name", teamName || "—"));
    if (matchup) {
      const record = element("small", "ranking-team-record");
      if (matchup.result_mark) {
        record.append(element("strong", `team-result-mark ${matchup.result_mark === "○" ? "win" : "loss"}`, matchup.result_mark));
        record.append(document.createTextNode(" "));
      }
      record.append(document.createTextNode(`${matchup.team_wins}勝${matchup.team_losses}敗`));
      teamLine.append(record);
    }
    context.append(teamLine);
    if (matchup?.opponent_name) {
      const score = matchup.team_score !== null && matchup.team_score !== undefined
        && matchup.opponent_score !== null && matchup.opponent_score !== undefined
        ? `${matchup.team_score}–${matchup.opponent_score}`
        : `${matchup.opponent_wins}勝${matchup.opponent_losses}敗`;
      const matchupLine = element("div", "ranking-matchup-line");
      matchupLine.append(element("small", "ranking-opponent", `vs ${matchup.opponent_name}`));
      matchupLine.append(element("small", "ranking-outcome", score));
      context.append(matchupLine);
    }
    parent.append(context);
    return;
  }

  const context = element("div", "team-context");
  context.append(element("strong", "team-context-name", teamName || "—"));
  if (!matchup) {
    parent.append(context);
    return;
  }
  const record = element("small", "team-context-record");
  if (matchup.result_mark) {
    record.append(element("strong", `team-result-mark ${matchup.result_mark === "○" ? "win" : "loss"}`, matchup.result_mark));
    record.append(document.createTextNode(" "));
  }
  record.append(document.createTextNode(`${matchup.team_wins}勝${matchup.team_losses}敗`));
  context.append(record);
  if (matchup.opponent_name) {
    const score = matchup.team_score !== null && matchup.team_score !== undefined
      && matchup.opponent_score !== null && matchup.opponent_score !== undefined
      ? `${matchup.team_score}–${matchup.opponent_score}`
      : `${matchup.opponent_wins}勝${matchup.opponent_losses}敗`;
    const matchupLine = element("div", "team-context-matchup");
    matchupLine.append(element("small", "team-context-opponent", `vs ${matchup.opponent_name}`));
    matchupLine.append(element("small", "team-context-outcome", score));
    context.append(matchupLine);
  }
  parent.append(context);
}

function previousEffNode(player, compact = false, upcoming = false) {
  if (upcoming && player.recent_team_games > 0) {
    const node = element("small", "previous-eff upcoming-appearance");
    const previous = player.previous_game_status === "did_not_play"
      ? "前戦出場なし"
      : player.previous_game_status === "missing_stats"
        ? "前戦の記録なし"
        : player.previous_efficiency == null
          ? "前戦EFF —"
          : `${compact ? "前EFF" : "前試合EFF"} ${formatMetric(player.previous_efficiency)}`;
    const recent = `直近${player.recent_team_games}戦 ${player.recent_team_games_played}試合出場`;
    const missing = player.recent_team_games_missing_stats;
    node.append(
      element("span", player.previous_game_status === "did_not_play" ? "previous-dnp" : "", previous),
      element("span", "", missing ? `${recent}（未取得${missing}戦）` : recent),
    );
    if (player.previous_game_date) node.title = `チームの前試合：${formatDate(player.previous_game_date)}`;
    return node;
  }
  const value = player.previous_efficiency == null ? "—" : formatMetric(player.previous_efficiency);
  const node = element("small", "previous-eff", `${compact ? "前EFF" : "前試合EFF"} ${value}`);
  node.title = player.previous_game_date ? `チームの前試合：${formatDate(player.previous_game_date)}${player.previous_efficiency == null ? "（出場なし、または記録未取得）" : ""}` : "チームの前試合の記録がありません";
  return node;
}

function addOverallRow(player, index, upcoming = false) {
  const row = document.createElement("tr");
  const values = [
    [String(index + 1), ""],
    [player.player_name || "名前不明", "player-cell"],
    [player.position || "—", "mobile-detail"],
    [formatMetric(player.efficiency), "numeric eff-value"],
    [player.points === null ? "—" : formatMetric(player.points), "numeric"],
    [player.total_rebounds === null ? "—" : formatMetric(player.total_rebounds), "numeric"],
    [player.assists === null ? "—" : formatMetric(player.assists), "numeric"],
    [player.minutes || "—", "numeric minutes-column"],
    [String(player.games_played ?? 0), "numeric mobile-hide games-played-column"],
  ];
  for (let index = 0; index < values.length; index += 1) {
    if (index === 2) {
      const cell = element("td", "team-cell");
      addTeamContext(cell, player.team_name, player.league, player.matchup, true);
      row.append(cell);
    }
    const [value, className] = values[index];
    const cell = element("td", className, value);
    if (index === 1) {
      cell.replaceChildren(
        element("strong", "", value),
        element("small", "player-mobile-meta", player.position || "—"),
        previousEffNode(player, true, upcoming),
      );
    }
    row.append(cell);
  }
  return row;
}

function addPositionCard(role, players, upcoming = false) {
  const card = element("section", "position-card");
  const heading = element("h3", "", role);
  heading.append(element("span", "", "EFF"));
  card.append(heading);
  const list = element("ol", "position-list");
  if (!players.length) list.append(element("li", "empty-state", "該当選手なし"));
  players.forEach((player, index) => {
    const item = element("li", "position-row");
    const nameLine = element("div", "position-name-line");
    const name = element("strong", "position-player-name", player.player_name || "名前不明");
    name.title = player.player_name || "名前不明";
    nameLine.append(element("span", "position-rank", String(index + 1)), name);
    const teamLine = element("div", "position-team-line");
    const team = element("span", "position-team-name", player.team_name || "—");
    team.title = player.team_name || "—";
    const teamInfo = element("span", "position-team-info");
    teamInfo.append(team);
    if (player.matchup) teamInfo.append(element("small", "position-record", `${player.matchup.team_wins}勝${player.matchup.team_losses}敗`));
    teamLine.append(teamInfo, element("strong", "position-eff", formatMetric(player.efficiency)));
    const matchupLine = element("div", "position-matchup-line");
    const matchup = player.matchup;
    if (matchup?.opponent_name) {
      const opponent = element("span", "position-opponent", `vs ${matchup.opponent_name}`);
      opponent.title = `vs ${matchup.opponent_name}`;
      matchupLine.append(opponent);
      matchupLine.append(element("small", "position-record", `${matchup.opponent_wins}勝${matchup.opponent_losses}敗`));
    }
    const recentLine = element("div", "position-recent-line");
    const result = element("span", "position-result");
    if (matchup?.result_mark) result.append(element("strong", `team-result-mark ${matchup.result_mark === "○" ? "win" : "loss"}`, matchup.result_mark));
    if (matchup?.team_score != null && matchup?.opponent_score != null) result.append(element("span", "position-game-score", `${matchup.team_score}–${matchup.opponent_score}`));
    recentLine.append(result, previousEffNode(player, true, upcoming));
    item.append(nameLine, teamLine, matchupLine, recentLine);
    list.append(item);
  });
  card.append(list);
  return card;
}

function addLineupSlot(player, effLabel = "EFF") {
  const slot = element("div", "lineup-slot");
  slot.append(element("div", "lineup-role", `配置: ${player.role}`));
  slot.append(element("strong", "lineup-player", player.player_name || "名前不明"));
  addTeamContext(slot, player.team_name, player.league, player.matchup);
  slot.append(element("span", "lineup-eff", `${effLabel} ${formatMetric(player.efficiency)}`));
  if ("pregame_games_played" in player) {
    const average = player.pregame_efficiency == null
      ? "試合前平均なし"
      : `試合前平均 ${formatMetric(player.pregame_efficiency)}（${player.pregame_games_played}試合）`;
    slot.append(element("small", "lineup-pregame", average));
  }
  slot.append(previousEffNode(player));
  return slot;
}

function addPredictionSlot(player, upcoming = false) {
  const slot = element("div", "lineup-slot prediction-slot");
  slot.append(element("div", "lineup-role", `配置: ${player.role}`));
  slot.append(element("strong", "lineup-player", player.player_name || "名前不明"));
  addTeamContext(slot, player.team_name, player.league, player.matchup);
  slot.append(element("span", "lineup-eff", `試合前平均 ${formatMetric(player.efficiency)}`));
  if (!upcoming) slot.append(element("span", "prediction-actual", player.actual_efficiency == null
    ? "当日EFF —" : `当日EFF ${formatMetric(player.actual_efficiency)}`));
  slot.append(previousEffNode(player, false, upcoming));
  return slot;
}

function addMatchupCard(matchup) {
  const card = element("article", "matchup-card");
  card.append(element("div", "matchup-league", matchup.league));
  const teams = element("div", "compact-matchup-teams");
  for (const side of ["home", "away"]) {
    const row = element("div", "compact-matchup-team");
    const name = element("strong", "compact-matchup-name", matchup[`${side}_team_name`]);
    name.title = matchup[`${side}_team_name`];
    row.append(name, element("small", "compact-matchup-record", `${matchup[`${side}_wins`]}勝${matchup[`${side}_losses`]}敗`));
    teams.append(row);
  }
  card.append(teams);
  return card;
}

function renderBestFiveSummary(container, context, value, notes = []) {
  const left = element("div", "summary-context");
  for (const line of context) left.append(element("span", "", line));
  const points = element("strong", "summary-points", value);
  const right = element("div", "summary-notes");
  for (const line of notes) right.append(element("span", "", line));
  container.replaceChildren(left, points, right);
}

function render(payload) {
  const upcoming = ["today", "next"].includes(payload.scope);
  const periodLabel = upcoming
    ? `次の試合 · ${payload.scheduled_date ? formatDate(payload.scheduled_date) : "日付未取得"}`
    : payload.scope === "season" ? "今シーズン平均" : formatDate(payload.date);
  selectedCaption.textContent = `${periodLabel} · ${payload.league === "all" ? "全リーグ" : payload.league}`;
  gameCount.textContent = upcoming
    ? `${payload.game_count}試合`
    : payload.scope === "season" ? `対象 ${payload.game_count}試合` : `${payload.game_count}試合`;
  seasonAverageNote.hidden = !["season", "today", "next"].includes(payload.scope);
  todayScopeNote.hidden = !upcoming;
  teamContextHeading.textContent = payload.scope === "season" ? "チーム" : "チーム・対戦";
  document.body.classList.toggle("daily-mode", payload.scope === "daily");
  gamesPlayedHeading.hidden = payload.scope === "daily";
  const statsUrl = new URL("https://www.bleague.jp/stats/");
  statsUrl.search = new URLSearchParams({ year: String(payload.season_year), tab: "1", target: "player-b1", value: "EFFPG", o: "desc", e: "2", dt: "avg" });
  officialSeasonLink.href = statsUrl.toString();
  matchupsGrid.replaceChildren(...(payload.matchups || []).map(addMatchupCard));
  matchupsBlock.hidden = !upcoming || !(payload.matchups || []).length;
  document.querySelector("#matchups-heading").textContent = `${payload.scheduled_date ? formatDate(payload.scheduled_date) : "対象日"}の対戦・今季成績（${payload.game_count}試合）`;
  const prediction = ["daily", "today", "next"].includes(payload.scope) ? payload.prediction_lineup : null;
  if (prediction) {
    predictionGrid.replaceChildren(...prediction.players.map(player => addPredictionSlot(player, upcoming)));
    predictionGrid.hidden = false;
    predictionEmpty.hidden = true;
    const actual = upcoming ? [] : prediction.actual_efficiency_total == null
      ? ["結果 未試合"]
      : [`結果 ${formatMetric(prediction.actual_efficiency_total)}`, `（出場${prediction.actual_players_played}/5）`];
    renderBestFiveSummary(predictionTotal, ["試合前平均EFF合計"],
      formatMetric(prediction.efficiency_total), actual);
  } else {
    predictionGrid.replaceChildren();
    predictionGrid.hidden = true;
    renderBestFiveSummary(predictionTotal, ["試合前平均EFF合計"], "—");
    predictionEmpty.hidden = false;
  }
  officialUpdatedAt.textContent = formatUpdatedAt(payload.season_updated_at);
  lineupHeading.textContent = ["season", "today", "next"].includes(payload.scope)
    ? "シーズン平均ベスト5"
    : "当日のベスト5";
  overallBody.replaceChildren(...payload.overall.map((player, index) => addOverallRow(player, index, upcoming)));
  overallEmpty.hidden = payload.overall.length !== 0;
  if (payload.best_lineup) {
    renderBestFiveSummary(lineupTotal,
      [["season", "today", "next"].includes(payload.scope) ? "平均EFF合計" : "EFF合計"],
      formatMetric(payload.best_lineup.efficiency_total));
    const lineupEffLabel = ["season", "today", "next"].includes(payload.scope) ? "公式平均EFF" : "EFF";
    lineupGrid.replaceChildren(...payload.best_lineup.players.map(player => addLineupSlot(player, lineupEffLabel)));
    lineupGrid.hidden = false;
    lineupTotal.hidden = false;
    lineupEmpty.hidden = true;
  } else {
    lineupGrid.replaceChildren();
    lineupGrid.hidden = true;
    renderBestFiveSummary(lineupTotal, ["EFF合計"], "—");
    lineupTotal.hidden = false;
    lineupEmpty.hidden = false;
  }
  const score = payload.score_lineup;
  scoreGrid.replaceChildren();
  renderBestFiveSummary(scoreTotal, ["スコア合計"], "—");
  scoreEmpty.hidden = true;
  if (payload.scope === "daily") {
    if (score) {
      renderBestFiveSummary(scoreTotal, ["スコア合計"], formatMetric(score.score_total), [
        `EFF合計 ${formatMetric(score.efficiency_total)}`,
        `勝利チーム${score.winning_players}人（+${score.win_bonus_percent}%）`,
        `同チーム最大${score.largest_team_count}人（+${score.same_team_bonus_percent}%）`,
      ]);
      scoreGrid.replaceChildren(...score.players.map(player => addLineupSlot(player)));
    } else {
      scoreEmpty.textContent = "試合結果が未確定、または5つのポジションを埋められないため、スコアを算出できません。";
      scoreEmpty.hidden = false;
    }
  }
  positionGrid.replaceChildren(...ROLE_ORDER.map(role => addPositionCard(role, payload.by_position[role] || [], upcoming)));
  configureBestFive(payload.scope);
  statusBox.hidden = true;
  results.hidden = false;
}

async function refreshRankings() {
  statusBox.className = "status";
  statusBox.textContent = "ランキングを読み込んでいます…";
  statusBox.hidden = false;
  try {
    const fileName = `${encodeURIComponent(dateSelect.value)}__${encodeURIComponent(leagueSelect.value)}.json`;
    render(await getJson(`./data/rankings/${fileName}`));
  } catch (error) {
    results.hidden = true;
    statusBox.className = "status error";
    statusBox.textContent = error.message;
  }
}

async function start() {
  try {
    const payload = await getJson("./data/dates.json");
    if (!payload.dates.length) throw new Error("試合日のデータがありません。");
    if (dataUpdatedAt) dataUpdatedAt.textContent = formatUpdatedAt(payload.generated_at);
    dateSelect.replaceChildren();
    addOption(dateSelect, "next", "次の試合");
    addOption(dateSelect, "season", "今季平均（全選手）");
    for (const date of payload.dates) addOption(dateSelect, date, formatDate(date));
    dateSelect.value = payload.dates[0];
    leagueSelect.replaceChildren();
    addOption(leagueSelect, "all", "全リーグ");
    for (const league of payload.leagues) addOption(leagueSelect, league, league);
    dateSelect.disabled = false;
    leagueSelect.disabled = false;
    await refreshRankings();
  } catch (error) {
    statusBox.className = "status error";
    statusBox.textContent = `${error.message} · 公開データの更新後に、もう一度お試しください。`;
  }
}

dateSelect.addEventListener("change", refreshRankings);
leagueSelect.addEventListener("change", refreshRankings);
start();
