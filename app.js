let appData = null;
let currentSeries = null;
let queue = [];
let currentIndex = 0;
let currentItem = null;
let answerVisible = false;
let mode = "all";

const els = {
  appTitle: document.getElementById("appTitle"),
  seriesView: document.getElementById("seriesView"),
  quizView: document.getElementById("quizView")
};

const storageKey = (seriesId) => `nandokugo-progress-${seriesId}`;

function loadProgress(seriesId) {
  const raw = localStorage.getItem(storageKey(seriesId));
  if (!raw) {
    return { index: 0, wrongKanji: [] };
  }
  try {
    const parsed = JSON.parse(raw);
    return {
      index: Number.isInteger(parsed.index) ? parsed.index : 0,
      wrongKanji: Array.isArray(parsed.wrongKanji) ? parsed.wrongKanji : []
    };
  } catch {
    return { index: 0, wrongKanji: [] };
  }
}

function saveProgress() {
  if (!currentSeries) return;
  const progress = loadProgress(currentSeries.id);
  progress.index = currentIndex;
  localStorage.setItem(storageKey(currentSeries.id), JSON.stringify(progress));
}

function addWrong(kanji) {
  const progress = loadProgress(currentSeries.id);
  if (!progress.wrongKanji.includes(kanji)) {
    progress.wrongKanji.push(kanji);
  }
  localStorage.setItem(storageKey(currentSeries.id), JSON.stringify(progress));
}

function removeWrong(kanji) {
  const progress = loadProgress(currentSeries.id);
  progress.wrongKanji = progress.wrongKanji.filter(x => x !== kanji);
  localStorage.setItem(storageKey(currentSeries.id), JSON.stringify(progress));
}

function resetProgress(seriesId) {
  localStorage.removeItem(storageKey(seriesId));
  renderSeriesView();
}

function shuffleArray(array) {
  const result = [...array];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

function renderSeriesView() {
  els.quizView.classList.add("hidden");
  els.seriesView.classList.remove("hidden");

  els.seriesView.innerHTML = `
    <h2>回を選択</h2>
    <p class="small">今後、第1回・第3回を data.json に追加すれば、この画面に自動で表示されます。</p>
    <div class="series-list">
      ${appData.series.map(series => {
        const progress = loadProgress(series.id);
        const total = series.items.length;
        const done = Math.min(progress.index, total);
        const wrong = progress.wrongKanji.length;
        return `
          <div class="series-card">
            <h2>${escapeHtml(series.title)} ${escapeHtml(series.subtitle || "")}</h2>
            <p>問題数：${total}問</p>
            <p>進捗：${done}/${total}</p>
            <p>間違えた語：${wrong}語</p>
            <div class="controls">
              <button onclick="startSeries('${series.id}', 'all', false)">最初から</button>
              <button class="secondary" onclick="startSeries('${series.id}', 'all', true)">続きから</button>
              <button class="secondary" onclick="startSeries('${series.id}', 'wrong', false)" ${wrong === 0 ? "disabled" : ""}>間違えた語</button>
              <button class="danger" onclick="resetProgress('${series.id}')">リセット</button>
            </div>
          </div>
        `;
      }).join("")}
    </div>
  `;
}

function startSeries(seriesId, selectedMode, continueMode) {
  currentSeries = appData.series.find(s => s.id === seriesId);
  mode = selectedMode;
  const progress = loadProgress(seriesId);

  if (mode === "wrong") {
    const wrongSet = new Set(progress.wrongKanji);
    queue = currentSeries.items.filter(item => wrongSet.has(item.kanji));
    currentIndex = 0;
  } else {
    queue = currentSeries.items;
    currentIndex = continueMode ? Math.min(progress.index, queue.length - 1) : 0;
  }

  if (queue.length === 0) {
    alert("出題できる問題がありません。");
    return;
  }

  els.seriesView.classList.add("hidden");
  els.quizView.classList.remove("hidden");
  showQuestion();
}

function showQuestion() {
  if (currentIndex >= queue.length) {
    renderFinished();
    return;
  }

  currentItem = queue[currentIndex];
  answerVisible = false;
  saveProgress();
  renderQuiz();
}

function renderQuiz() {
  const progress = loadProgress(currentSeries.id);
  const wrongCount = progress.wrongKanji.length;

  els.quizView.innerHTML = `
    <div class="progress">
      <div>${escapeHtml(currentSeries.title)} ${escapeHtml(currentSeries.subtitle || "")}</div>
      <div>${currentIndex + 1} / ${queue.length}</div>
      <div>間違えた語：${wrongCount}</div>
    </div>

    <div class="question">
      <div>
        <div class="small">この漢字の読みと意味を答える</div>
        <div class="kanji">${escapeHtml(currentItem.kanji)}</div>
      </div>
    </div>

    ${answerVisible ? `
      <div class="answer">
        <div class="answer-row"><span class="label">読み</span>${escapeHtml(currentItem.reading)}</div>
        <div class="answer-row"><span class="label">意味</span>${escapeHtml(currentItem.meaning)}</div>
      </div>
      <div class="answer-controls">
        <button class="success" onclick="markCorrect()">正解</button>
        <button class="danger" onclick="markWrong()">間違い</button>
      </div>
    ` : `
      <div class="answer-controls">
        <button onclick="showAnswer()">答えを見る</button>
      </div>
    `}

    <div class="footer-controls">
      <button class="secondary" onclick="prevQuestion()" ${currentIndex === 0 ? "disabled" : ""}>前へ</button>
      <button class="secondary" onclick="nextQuestion()">次へ</button>
      <button class="secondary" onclick="renderSeriesView()">回選択へ戻る</button>
      <button class="secondary" onclick="shuffleCurrent()">シャッフル</button>
    </div>
  `;
}

function renderFinished() {
  saveProgress();
  els.quizView.innerHTML = `
    <h2>終了</h2>
    <p>このモードの問題が終了しました。</p>
    <div class="footer-controls">
      <button onclick="startSeries('${currentSeries.id}', 'all', false)">最初からやり直す</button>
      <button class="secondary" onclick="renderSeriesView()">回選択へ戻る</button>
    </div>
  `;
}

function showAnswer() {
  answerVisible = true;
  renderQuiz();
}

function markCorrect() {
  removeWrong(currentItem.kanji);
  nextQuestion();
}

function markWrong() {
  addWrong(currentItem.kanji);
  nextQuestion();
}

function nextQuestion() {
  currentIndex += 1;
  saveProgress();
  showQuestion();
}

function prevQuestion() {
  currentIndex = Math.max(0, currentIndex - 1);
  showQuestion();
}

function shuffleCurrent() {
  queue = shuffleArray(queue);
  currentIndex = 0;
  showQuestion();
}

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

async function init() {
  const response = await fetch("data.json");
  appData = await response.json();
  els.appTitle.textContent = appData.appTitle || "難読語 一問一答";
  renderSeriesView();
}

init().catch(error => {
  console.error(error);
  els.seriesView.innerHTML = `
    <h2>読み込みエラー</h2>
    <p>data.json を読み込めませんでした。ローカルで直接開いている場合は、簡易サーバー上で開いてください。</p>
  `;
});
