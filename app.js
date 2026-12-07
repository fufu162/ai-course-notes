const root = document.documentElement;
const themeButton = document.querySelector("#theme-toggle");
const searchToggle = document.querySelector("#search-toggle");
const searchWrap = document.querySelector("#search-wrap");
const searchInput = document.querySelector("#note-search");
const searchStatus = document.querySelector("#search-status");
const chapterCards = [...document.querySelectorAll(".chapter-card")];
const navLinks = [...document.querySelectorAll(".chapter-nav a")];
const completeButtons = [...document.querySelectorAll(".complete-button")];
const courseProgress = document.querySelector("#course-progress");
const courseProgressFill = document.querySelector("#course-progress-fill");
const completedCount = document.querySelector("#completed-count");
const readingProgressBar = document.querySelector("#reading-progress-bar");
const noResults = document.querySelector("#no-results");
const sidebar = document.querySelector(".course-sidebar");
const mobileMenuButton = document.querySelector("#mobile-menu-button");
const closeSidebarButton = document.querySelector("#close-sidebar");

const savedTheme = localStorage.getItem("ai-course-theme");
const preferredDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
root.dataset.theme = savedTheme || (preferredDark ? "dark" : "light");

function updateThemeLabel() {
  const isDark = root.dataset.theme === "dark";
  themeButton.setAttribute("aria-label", isDark ? "切换浅色模式" : "切换深色模式");
}

updateThemeLabel();

themeButton.addEventListener("click", () => {
  root.dataset.theme = root.dataset.theme === "dark" ? "light" : "dark";
  localStorage.setItem("ai-course-theme", root.dataset.theme);
  updateThemeLabel();
});

function openSearch() {
  searchToggle.setAttribute("aria-expanded", "true");
  searchWrap.classList.add("is-open");
  window.setTimeout(() => searchInput.focus(), 80);
}

function closeSearch() {
  searchToggle.setAttribute("aria-expanded", "false");
  searchWrap.classList.remove("is-open");
}

searchToggle.addEventListener("click", () => {
  if (searchToggle.getAttribute("aria-expanded") === "true") {
    closeSearch();
  } else {
    openSearch();
  }
});

document.addEventListener("keydown", (event) => {
  if (event.key === "/" && document.activeElement !== searchInput) {
    event.preventDefault();
    openSearch();
  }
  if (event.key === "Escape") {
    closeSearch();
    closeSidebar();
  }
});

const completedChapters = new Set(JSON.parse(localStorage.getItem("ai-course-completed") || "[]"));

function updateProgress() {
  const count = completedChapters.size;
  const percent = Math.round((count / chapterCards.length) * 100);
  courseProgress.textContent = `${percent}%`;
  courseProgressFill.style.width = `${percent}%`;
  completedCount.textContent = count;
}

function syncCompletedButtons() {
  completeButtons.forEach((button) => {
    const chapter = button.dataset.chapter;
    const isComplete = completedChapters.has(chapter);
    button.setAttribute("aria-pressed", String(isComplete));
    button.querySelector(".button-label").textContent = isComplete ? "已完成" : "标记完成";
    button.closest(".chapter-card").classList.toggle("is-complete", isComplete);
  });
}

completeButtons.forEach((button) => {
  button.addEventListener("click", () => {
    const chapter = button.dataset.chapter;
    if (completedChapters.has(chapter)) {
      completedChapters.delete(chapter);
    } else {
      completedChapters.add(chapter);
    }
    localStorage.setItem("ai-course-completed", JSON.stringify([...completedChapters]));
    syncCompletedButtons();
    updateProgress();
  });
});

syncCompletedButtons();
updateProgress();

function normalizeText(value) {
  return value.toLowerCase().replace(/\s+/g, " ").trim();
}

function filterChapters() {
  const query = normalizeText(searchInput.value);
  let visibleCount = 0;

  chapterCards.forEach((card) => {
    const title = normalizeText(card.querySelector("h3").textContent);
    const text = normalizeText(card.textContent);
    const searchable = `${title} ${text} ${normalizeText(card.dataset.search || "")}`;
    const isVisible = !query || searchable.includes(query);
    card.hidden = !isVisible;
    if (isVisible) visibleCount += 1;
  });

  noResults.hidden = visibleCount !== 0;
  searchStatus.textContent = query
    ? `找到 ${visibleCount} 个相关章节`
    : "";
}

searchInput.addEventListener("input", filterChapters);

function closeSidebar() {
  sidebar.classList.remove("open");
  mobileMenuButton.setAttribute("aria-expanded", "false");
  document.body.style.overflow = "";
}

mobileMenuButton.addEventListener("click", () => {
  const isOpen = sidebar.classList.toggle("open");
  mobileMenuButton.setAttribute("aria-expanded", String(isOpen));
  document.body.style.overflow = isOpen ? "hidden" : "";
});

closeSidebarButton.addEventListener("click", closeSidebar);

navLinks.forEach((link) => {
  link.addEventListener("click", () => closeSidebar());
});

const sectionObserver = new IntersectionObserver(
  (entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      navLinks.forEach((link) => {
        link.classList.toggle("active", link.getAttribute("href") === `#${entry.target.id}`);
      });
    });
  },
  { rootMargin: "-18% 0px -68% 0px", threshold: 0 }
);

chapterCards.forEach((card) => sectionObserver.observe(card));

function updateReadingProgress() {
  const scrollable = document.documentElement.scrollHeight - window.innerHeight;
  const progress = scrollable > 0 ? (window.scrollY / scrollable) * 100 : 0;
  readingProgressBar.style.width = `${Math.min(100, Math.max(0, progress))}%`;
}

window.addEventListener("scroll", updateReadingProgress, { passive: true });
window.addEventListener("resize", updateReadingProgress);
updateReadingProgress();

document.querySelector("#continue-button").addEventListener("click", () => {
  const nextChapter = chapterCards.find((card) => !completedChapters.has(card.id));
  const target = nextChapter || chapterCards[0];
  target.scrollIntoView({ behavior: "smooth", block: "start" });
});

if (window.matchMedia("(min-width: 821px)").matches) {
  searchWrap.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
      searchInput.value = "";
      filterChapters();
      searchInput.blur();
    }
  });
}
