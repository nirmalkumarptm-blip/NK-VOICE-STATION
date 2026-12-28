const $ = (id) => document.getElementById(id);

const scriptText = $("scriptText");
const wordCount = $("wordCount");
const statusMessage = $("statusMessage");
let selectedLanguage = "ta-IN";
let selectedGender = "male";
let activePreview = null;

function updateWordCount() {
  const value = scriptText.value.trim();
  const count = value ? value.split(/\s+/).length : 0;
  wordCount.textContent = count + (count === 1 ? " word" : " words");
}
scriptText.addEventListener("input", updateWordCount);

$("clearButton").addEventListener("click", () => {
  scriptText.value = "";
  updateWordCount();
  scriptText.focus();
});

$("tamilButton").addEventListener("click", () => {
  selectedLanguage = "ta-IN";
  $("tamilButton").classList.add("active");
  $("englishButton").classList.remove("active");
  $("languageSelect").value = "ta-IN";
});
$("englishButton").addEventListener("click", () => {
  selectedLanguage = "en-IN";
  $("englishButton").classList.add("active");
  $("tamilButton").classList.remove("active");
  $("languageSelect").value = "en-IN";
});
$("languageSelect").addEventListener("change", (event) => {
  selectedLanguage = event.target.value;
  $("tamilButton").classList.toggle("active", selectedLanguage === "ta-IN");
  $("englishButton").classList.toggle("active", selectedLanguage === "en-IN");
});

document.querySelectorAll(".voice-type").forEach((button) => {
  button.addEventListener("click", () => {
    document.querySelectorAll(".voice-type").forEach((item) => item.classList.remove("selected"));
    button.classList.add("selected");
    selectedGender = button.dataset.gender;
  });
});

[
  ["speedRange", "speedValue", (value) => Number(value).toFixed(1) + "x"],
  ["pitchRange", "pitchValue", (value) => Number(value).toFixed(1)],
  ["volumeRange", "volumeValue", (value) => value + "%"]
].forEach(([rangeId, outputId, format]) => {
  const range = $(rangeId);
  const output = $(outputId);
  const update = () => output.textContent = format(range.value);
  range.addEventListener("input", update);
  update();
});

function stopPreview() {
  if ("speechSynthesis" in window) window.speechSynthesis.cancel();
  activePreview = null;
  $("previewButton").disabled = false;
  $("previewButton").innerHTML = "<span>▶</span> Preview voice";
}

$("previewButton").addEventListener("click", () => {
  if (activePreview || window.speechSynthesis?.speaking) {
    stopPreview();
    statusMessage.textContent = "Preview stopped.";
    return;
  }
  const text = scriptText.value.trim();
  if (!text) {
    statusMessage.textContent = "First, type or paste a script to preview.";
    scriptText.focus();
    return;
  }
  if (!("speechSynthesis" in window) || !window.SpeechSynthesisUtterance) {
    statusMessage.textContent = "This browser does not support speech preview. Try an updated Chrome or Edge browser.";
    return;
  }

  stopPreview();
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = selectedLanguage;
  utterance.rate = Number($("speedRange").value);
  utterance.pitch = Number($("pitchRange").value);
  utterance.volume = Number($("volumeRange").value) / 100;

  const voices = window.speechSynthesis.getVoices();
  const matching = voices.filter((voice) => voice.lang.toLowerCase().startsWith(selectedLanguage.toLowerCase().slice(0, 2)));
  if (matching.length) {
    const preferred = matching.find((voice) => selectedGender === "female"
      ? /female|woman|zira|samantha|heera|veena/i.test(voice.name)
      : /male|man|david|ravi|hemant/i.test(voice.name));
    utterance.voice = preferred || matching[0];
  }

  utterance.onstart = () => {
    activePreview = utterance;
    $("previewButton").disabled = false;
    $("previewButton").innerHTML = "<span>■</span> Stop preview";
    statusMessage.textContent = "Playing your browser's installed voice. Voice quality and Tamil support depend on your device.";
  };
  utterance.onend = () => {
    stopPreview();
    statusMessage.textContent = "Preview finished. This is a browser voice, not the dedicated AI voice engine.";
  };
  utterance.onerror = () => {
    stopPreview();
    statusMessage.textContent = "The browser could not play this voice. Try another browser voice or language.";
  };
  $("previewButton").disabled = true;
  $("previewButton").innerHTML = "Preparing preview…";
  window.speechSynthesis.speak(utterance);
});
const pageNames = {
  studio: ["Voice Studio", "Create a voiceover from your script."],
  mithi: ["Mithi AI Engine", "Generate real Tamil and English AI speech with the official Mithi v1 Edge engine."],
  library: ["Voice Library", "Explore the Tamil and English voice collection."],
  characters: ["Character Studio", "Give every character a distinct, consistent voice."],
  narration: ["Narration Studio", "Create a narrator voice for stories and documentaries."],
  editor: ["Audio Editor", "Arrange and refine your generated audio."],
  projects: ["My Projects", "Continue working on your saved creator projects."],
  history: ["History", "Review your recent voice sessions."],
  settings: ["Settings", "Manage your workspace preferences."]
};

function showPage(page) {
  const isStudio = page === "studio";
  $("studioPage").classList.toggle("hidden", !isStudio);
  $("placeholderPage").classList.toggle("hidden", isStudio);
  $("currentSection").textContent = pageNames[page]?.[0] || "Voice Studio";
  $("placeholderTitle").textContent = pageNames[page]?.[0] || "Voice Studio";
  $("placeholderText").textContent = pageNames[page]?.[1] || "";
  $("comingSoonCard").classList.toggle("hidden", page === "mithi" || page === "library");
  $("voiceLibraryContent").classList.toggle("hidden", page !== "library");
  $("mithiEngineCard").classList.toggle("hidden", page !== "mithi");
  document.querySelectorAll(".nav-item[data-page]").forEach((item) => {
    item.classList.toggle("active", item.dataset.page === page);
  });
  closeMobileMenu();
}

document.querySelectorAll(".nav-item[data-page]").forEach((item) => {
  item.addEventListener("click", () => showPage(item.dataset.page));
});
$("backToStudio").addEventListener("click", () => showPage("studio"));
$("openMithiFromLibrary").addEventListener("click", () => showPage("mithi"));

const sidebar = $("sidebar");
const overlay = $("mobileOverlay");
function closeMobileMenu() {
  sidebar.classList.remove("open");
  overlay.classList.remove("show");
}
$("menuButton").addEventListener("click", () => {
  sidebar.classList.toggle("open");
  overlay.classList.toggle("show");
});
overlay.addEventListener("click", closeMobileMenu);

window.speechSynthesis?.getVoices();
updateWordCount();
