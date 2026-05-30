const appState = {
  view: "subjects",
  subjects: [],
  currentSubject: null,
  currentQuiz: null,
  questions: [],
  baseQuestions: [],
  currentQuestionIndex: 0,
  userAnswers: [],
};

const app = document.getElementById("app");
const toast = document.getElementById("toast");

const EXPECTED_HEADER = [
  "question",
  "option_a",
  "option_b",
  "option_c",
  "option_d",
  "correct_answer",
  "explanation",
];

function parseCSV(text) {
  const rows = [];
  let currentRow = [];
  let currentField = "";
  let inQuotes = false;
  for (let i = 0; i < text.length; i++) {
    const char = text[i];
    if (inQuotes) {
      if (char === '"') {
        if (text[i + 1] === '"') {
          currentField += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        currentField += char;
      }
    } else {
      if (char === '"') {
        inQuotes = true;
      } else if (char === ",") {
        currentRow.push(currentField.trim());
        currentField = "";
      } else if (char === "\n") {
        currentRow.push(currentField.trim());
        if (currentRow.some((f) => f !== "")) rows.push(currentRow); // skip empty lines
        currentRow = [];
        currentField = "";
      } else {
        currentField += char;
      }
    }
  }
  if (currentField || currentRow.length) {
    currentRow.push(currentField.trim());
    if (currentRow.some((f) => f !== "")) rows.push(currentRow);
  }
  return rows;
}

function escapeHtml(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function showToast(message) {
  if (!toast) return;
  toast.textContent = message;
  toast.classList.add("show");
  window.clearTimeout(showToast.timerId);
  showToast.timerId = window.setTimeout(() => {
    toast.classList.remove("show");
  }, 3000);
}

function triggerFade() {
  if (!app) return;
  app.classList.remove("fade-in");
  void app.offsetWidth;
  app.classList.add("fade-in");
}

function setView(html) {
  if (!app) return;
  app.innerHTML = html;
  triggerFade();
}

function renderLoading(message = "Loading...") {
  setView(`
    <section class="card loading-card">
      <div class="loading-spinner"></div>
      <h2 class="card-title">${escapeHtml(message)}</h2>
      <p class="subtle">Please wait a moment.</p>
    </section>
  `);
}

function renderError({
  title,
  message,
  primaryLabel,
  onPrimary,
  secondaryLabel,
  onSecondary,
}) {
  setView(`
    <section class="card error-card">
      <h2 class="card-title">${escapeHtml(title)}</h2>
      <p class="subtle">${escapeHtml(message)}</p>
      <div class="button-row">
        ${
          primaryLabel
            ? `<button class="btn primary" data-action="primary" type="button">${escapeHtml(
                primaryLabel
              )}</button>`
            : ""
        }
        ${
          secondaryLabel
            ? `<button class="btn ghost" data-action="secondary" type="button">${escapeHtml(
                secondaryLabel
              )}</button>`
            : ""
        }
      </div>
    </section>
  `);

  const primaryButton = app.querySelector("[data-action='primary']");
  if (primaryButton && typeof onPrimary === "function") {
    primaryButton.addEventListener("click", onPrimary);
  }

  const secondaryButton = app.querySelector("[data-action='secondary']");
  if (secondaryButton && typeof onSecondary === "function") {
    secondaryButton.addEventListener("click", onSecondary);
  }
}

function isValidHeader(row) {
  if (!row || row.length !== EXPECTED_HEADER.length) return false;
  return row.every(
    (value, index) => value.trim().toLowerCase() === EXPECTED_HEADER[index]
  );
}

function buildQuestions(csvText, sourceName = "") {
  if (!csvText || csvText.trim() === "") {
    console.warn(`Empty CSV file${sourceName ? `: ${sourceName}` : ""}.`);
    return [];
  }

  const rows = parseCSV(csvText);
  if (!rows.length) {
    console.warn(`No rows found in CSV${sourceName ? `: ${sourceName}` : ""}.`);
    return [];
  }

  const header = rows[0];
  if (!isValidHeader(header)) {
    console.warn(
      `Invalid CSV header${sourceName ? `: ${sourceName}` : ""}. Expected ${EXPECTED_HEADER.join(
        ", "
      )}.`
    );
    return [];
  }

  const questions = [];
  for (let i = 1; i < rows.length; i++) {
    const row = rows[i];
    if (row.length < EXPECTED_HEADER.length) {
      console.warn(
        `Skipping malformed row ${i + 1}${sourceName ? ` in ${sourceName}` : ""}.`
      );
      continue;
    }

    const [
      question,
      optionA,
      optionB,
      optionC,
      optionD,
      correctAnswer,
      explanation,
    ] = row.slice(0, EXPECTED_HEADER.length).map((value) => value.trim());

    if (!question || !optionA || !optionB || !optionC || !optionD) {
      console.warn(
        `Skipping incomplete row ${i + 1}${sourceName ? ` in ${sourceName}` : ""}.`
      );
      continue;
    }

    const normalizedCorrect = correctAnswer.toUpperCase();
    if (!["A", "B", "C", "D"].includes(normalizedCorrect)) {
      console.warn(
        `Skipping row ${i + 1} due to invalid correct answer${
          sourceName ? ` in ${sourceName}` : ""
        }.`
      );
      continue;
    }

    questions.push({
      question,
      options: {
        A: optionA,
        B: optionB,
        C: optionC,
        D: optionD,
      },
      correctAnswer: normalizedCorrect,
      explanation: explanation || "",
    });
  }

  if (!questions.length) {
    console.warn(
      `No valid questions found${sourceName ? ` in ${sourceName}` : ""}.`
    );
  }

  return questions;
}

function shuffleQuestions(questions) {
  const result = questions.map((question) => ({
    ...question,
    options: { ...question.options },
  }));
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

function renderSubjects() {
  appState.view = "subjects";
  appState.currentSubject = null;
  appState.currentQuiz = null;

  if (!appState.subjects.length) {
    setView(`
      <section class="view-header">
        <h2>No subjects yet</h2>
        <p class="subtle">Add CSV files inside the subjects folder and push to update.</p>
      </section>
      <section class="card empty-card">
        <p class="subtle">No subjects were found in the manifest.</p>
      </section>
    `);
    return;
  }

  const cards = appState.subjects
    .map(
      (subject) => `
      <button class="card card-button subject-card" data-subject="${escapeHtml(
        subject.slug
      )}" type="button">
        <div class="card-title">${escapeHtml(subject.name)}</div>
        <div class="card-meta">${subject.quizzes.length} quizzes</div>
      </button>
    `
    )
    .join("");

  setView(`
    <section class="view-header">
      <h2>Choose a subject</h2>
      <p class="subtle">Pick a subject to see available mock tests.</p>
    </section>
    <section class="grid">
      ${cards}
    </section>
  `);

  app.querySelectorAll("[data-subject]").forEach((button) => {
    button.addEventListener("click", () => {
      const slug = button.getAttribute("data-subject");
      const subject = appState.subjects.find((item) => item.slug === slug);
      if (!subject) return;
      appState.currentSubject = subject;
      renderQuizzes();
    });
  });
}

function renderQuizzes() {
  const subject = appState.currentSubject;
  if (!subject) {
    renderSubjects();
    return;
  }

  appState.view = "quizzes";

  const quizzes = subject.quizzes || [];
  const cards = quizzes
    .map(
      (quiz) => `
      <button class="card card-button quiz-tile" data-quiz="${escapeHtml(
        quiz.file
      )}" type="button">
        <div class="card-title">${escapeHtml(quiz.name)}</div>
        <div class="card-meta">${escapeHtml(quiz.file)}</div>
      </button>
    `
    )
    .join("");

  setView(`
    <div class="toolbar">
      <button class="back-btn" data-action="back-subjects" type="button">&larr;</button>
      <div class="toolbar-info">
        <h2 class="card-title">${escapeHtml(subject.name)}</h2>
        <p class="subtle">Select a quiz to begin.</p>
      </div>
    </div>
    ${
      cards
        ? `<section class="grid">${cards}</section>`
        : `<section class="card empty-card"><p class="subtle">No quizzes found in this subject.</p></section>`
    }
  `);

  const backButton = app.querySelector("[data-action='back-subjects']");
  if (backButton) {
    backButton.addEventListener("click", renderSubjects);
  }

  app.querySelectorAll("[data-quiz]").forEach((button) => {
    button.addEventListener("click", () => {
      const file = button.getAttribute("data-quiz");
      const quiz = quizzes.find((item) => item.file === file);
      if (!quiz) return;
      startQuiz(quiz);
    });
  });
}

async function startQuiz(quiz) {
  if (!quiz || !appState.currentSubject) return;
  appState.currentQuiz = quiz;
  renderLoading("Loading quiz...");

  const csvPath = `subjects/${appState.currentSubject.slug}/${quiz.file}`;
  try {
    const response = await fetch(csvPath, { cache: "no-store" });
    if (!response.ok) {
      throw new Error(`Failed to fetch CSV: ${response.status}`);
    }

    const csvText = await response.text();
    const questions = buildQuestions(csvText, quiz.file);

    if (!questions.length) {
      renderError({
        title: "No valid questions",
        message: "This quiz has no valid questions yet. Try another one.",
        primaryLabel: "Back to Quizzes",
        onPrimary: renderQuizzes,
      });
      return;
    }

    appState.baseQuestions = questions;
    appState.questions = shuffleQuestions(questions);
    appState.currentQuestionIndex = 0;
    appState.userAnswers = new Array(appState.questions.length).fill(null);
    renderQuiz();
  } catch (error) {
    console.error(error);
    showToast("\u26A0 Failed to load data. Check your connection.");
    renderError({
      title: "Unable to load quiz",
      message: "We could not load that quiz right now.",
      primaryLabel: "Retry",
      onPrimary: () => startQuiz(quiz),
      secondaryLabel: "Back to Quizzes",
      onSecondary: renderQuizzes,
    });
  }
}

function renderQuiz() {
  const total = appState.questions.length;
  const index = appState.currentQuestionIndex;
  const question = appState.questions[index];
  const selected = appState.userAnswers[index];
  const progress = total ? Math.round(((index + 1) / total) * 100) : 0;

  const options = ["A", "B", "C", "D"]
    .map((letter) => {
      const text = question.options[letter];
      const isSelected = selected === letter ? "selected" : "";
      return `
        <button class="option-btn ${isSelected}" data-letter="${letter}" type="button">
          <span class="option-letter">${letter}</span>
          <span>${escapeHtml(text)}</span>
        </button>
      `;
    })
    .join("");

  setView(`
    <div class="toolbar compact">
      <button class="back-btn" data-action="back-quizzes" type="button">&larr;</button>
      <div class="toolbar-info">
        <div class="eyebrow">${escapeHtml(
          appState.currentSubject?.name
        )} / ${escapeHtml(appState.currentQuiz?.name)}</div>
        <div class="card-meta">Question ${index + 1}/${total}</div>
      </div>
    </div>
    <section class="card quiz-card">
      <div class="progress">
        <span class="progress-fill" style="width: ${progress}%"></span>
      </div>
      <h2 class="question">${escapeHtml(question.question)}</h2>
      <div class="options">
        ${options}
      </div>
      <div class="button-row">
        <button class="btn primary" id="nextBtn" type="button" ${
          selected ? "" : "hidden"
        }>${index + 1 === total ? "Submit" : "Next"}</button>
      </div>
    </section>
  `);

  const backButton = app.querySelector("[data-action='back-quizzes']");
  if (backButton) {
    backButton.addEventListener("click", renderQuizzes);
  }

  const optionButtons = app.querySelectorAll(".option-btn");
  const nextButton = app.querySelector("#nextBtn");

  optionButtons.forEach((button) => {
    button.addEventListener("click", () => {
      const letter = button.getAttribute("data-letter");
      if (!letter) return;
      appState.userAnswers[index] = letter;
      optionButtons.forEach((item) => item.classList.remove("selected"));
      button.classList.add("selected");
      if (nextButton) nextButton.hidden = false;
    });
  });

  if (nextButton) {
    nextButton.addEventListener("click", () => {
      if (index + 1 === total) {
        renderResults();
      } else {
        appState.currentQuestionIndex += 1;
        renderQuiz();
      }
    });
  }
}

function renderResults() {
  appState.view = "results";
  const total = appState.questions.length;
  const score = appState.userAnswers.reduce((count, answer, index) => {
    if (answer === appState.questions[index].correctAnswer) return count + 1;
    return count;
  }, 0);

  const resultItems = appState.questions
    .map((question, index) => {
      const userAnswer = appState.userAnswers[index] || "No Answer";
      const correctAnswer = question.correctAnswer;
      const isCorrect = userAnswer === correctAnswer;
      const explanation = question.explanation
        ? `<div class="explanation"><span>Explanation:</span> ${escapeHtml(
            question.explanation
          )}</div>`
        : "";

      return `
        <details class="result-item">
          <summary>Q${index + 1}: ${escapeHtml(question.question)}</summary>
          <div class="result-body">
            <div class="answer-row">
              <div>
                Your answer:
                <span class="answer-pill ${isCorrect ? "correct" : "wrong"}">${escapeHtml(
        userAnswer
      )}</span>
              </div>
              <div>
                Correct:
                <span class="answer-pill correct">${escapeHtml(correctAnswer)}</span>
              </div>
            </div>
            ${explanation}
          </div>
        </details>
      `;
    })
    .join("");

  setView(`
    <section class="card results-card">
      <h2 class="card-title">Results Summary</h2>
      <div class="score">${score}/${total}</div>
      <p class="subtle">Review every question below.</p>
      <div class="results-list">
        ${resultItems}
      </div>
      <div class="button-row">
        <button class="btn primary" data-action="retake" type="button">Retake Quiz</button>
        <button class="btn ghost" data-action="back-subjects" type="button">Back to Subjects</button>
      </div>
    </section>
  `);

  const retakeButton = app.querySelector("[data-action='retake']");
  if (retakeButton) {
    retakeButton.addEventListener("click", () => {
      appState.questions = shuffleQuestions(appState.baseQuestions);
      appState.currentQuestionIndex = 0;
      appState.userAnswers = new Array(appState.questions.length).fill(null);
      renderQuiz();
    });
  }

  const backButton = app.querySelector("[data-action='back-subjects']");
  if (backButton) {
    backButton.addEventListener("click", renderSubjects);
  }
}

async function init() {
  renderLoading("Loading subjects...");
  try {
    const response = await fetch("subjects.json", { cache: "no-store" });
    if (!response.ok) {
      throw new Error(`Failed to fetch subjects.json: ${response.status}`);
    }

    const data = await response.json();
    if (!data || !Array.isArray(data.subjects)) {
      throw new Error("Invalid subjects.json structure.");
    }

    appState.subjects = data.subjects;
    renderSubjects();
  } catch (error) {
    console.error(error);
    showToast("\u26A0 Failed to load data. Check your connection.");
    renderError({
      title: "Unable to load subjects",
      message:
        "We could not load the subject list. If you are running locally, use a simple static server.",
      primaryLabel: "Retry",
      onPrimary: init,
    });
  }
}

document.addEventListener("DOMContentLoaded", init);
