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
let tinyAudioUrl = null;
$("tinyGenerateButton").addEventListener("click", async () => {
  const text = scriptText.value.trim();
  const status = $("tinyStatus");
  const button = $("tinyGenerateButton");
  if (!text) { status.textContent = "First, enter Tamil text in Your script."; scriptText.focus(); return; }
  if (!/[\\u0B80-\\u0BFF]/.test(text)) { status.textContent = "Indic Tiny TTS Tamil expects Tamil-script text."; return; }
  button.disabled = true;
  button.textContent = "Generating…";
  status.textContent = "Connecting to your local Tamil voice engine…";
  try {
    const response = await fetch("http://127.0.0.1:8765/tts", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text, voice: $("tinyVoiceSelect").value })
    });
    if (!response.ok) {
      const detail = await response.text();
      throw new Error(detail || "Local engine returned an error.");
    }
    const audioBlob = await response.blob();
    if (tinyAudioUrl) URL.revokeObjectURL(tinyAudioUrl);
    tinyAudioUrl = URL.createObjectURL(audioBlob);
    $("tinyAudioPlayer").src = tinyAudioUrl;
    $("tinyAudioPlayer").classList.remove("hidden");
    $("tinyDownloadLink").href = tinyAudioUrl;
    $("tinyDownloadLink").classList.remove("hidden");
    status.textContent = "Tamil audio generated locally. Play it or download the WAV file.";
  } catch (error) {
    status.textContent = "Could not reach local engine. Follow LOCAL_TTS_SETUP.md and start run-local-tts.bat. Details: " + error.message;
  } finally {
    button.disabled = false;
    button.textContent = "Generate Tamil audio";
  }
});

const pageNames = {
  studio: ["Voice Studio", "Create a voiceover from your script."],
  mithi: ["Mithi AI Engine", "Generate real Tamil and English AI speech with the official Mithi v1 Edge engine."],
  library: ["Voice Library", "Explore the Tamil and English voice collection."],
  characters: ["Character Studio", "Give every character a distinct, consistent voice."],
  dialogue: ["Multi-Character Dialogue", "Build a scene line by line and assign every line to a saved character."],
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
  $("comingSoonCard").classList.toggle("hidden", page === "mithi" || page === "library" || page === "characters" || page === "dialogue" || page === "narration");
  $("voiceLibraryContent").classList.toggle("hidden", page !== "library");
  $("characterStudio").classList.toggle("hidden", page !== "characters");
  $("dialogueStudio").classList.toggle("hidden", page !== "dialogue");
  $("narrationStudio").classList.toggle("hidden", page !== "narration");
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


/* Character Studio: persistent local cast and per-character voice settings */
const characterStorageKey = "nkvs_character_cast_v1";
const accentOptions = ["Standard Tamil","Chennai Tamil","Madurai Tamil","Kongu Tamil","Thirunelveli Tamil","Thanjavur Tamil","Sri Lankan Tamil","Jaffna Tamil","English"];
const styleOptions = ["Natural","Storytelling","Friendly","Energetic","Deep cinematic","Documentary","Horror","Emotional","Sad","Happy","Angry","Whispering","Professional"];
const maleVoiceOptions = ["Satvik","Anirban","Nakul","Vasant","Siddhant"];
const femaleVoiceOptions = ["Charvi","Ahana","Vaidehi","Malini","Jahnavi"];
const defaultCast = [
  {name:"Hero",role:"Hero",gender:"male",voice:"Satvik",accent:"Standard Tamil",style:"Deep cinematic"},
  {name:"Heroine",role:"Heroine",gender:"female",voice:"Charvi",accent:"Standard Tamil",style:"Emotional"},
  {name:"Villain",role:"Villain",gender:"male",voice:"Nakul",accent:"Chennai Tamil",style:"Deep cinematic"}
];
let characterCast = loadCharacterCast();

function loadCharacterCast() {
  try {
    const saved = JSON.parse(localStorage.getItem(characterStorageKey));
    return Array.isArray(saved) ? saved : defaultCast.map(item => ({...item}));
  } catch {
    return defaultCast.map(item => ({...item}));
  }
}
function saveCharacterCast() {
  try {
    localStorage.setItem(characterStorageKey, JSON.stringify(characterCast));
    $("characterCount").textContent = characterCast.length + (characterCast.length === 1 ? " character" : " characters") + " · saved";
  } catch {
    $("characterCount").textContent = "Could not save on this device";
  }
  if (typeof refreshDialogueSpeakers === "function") refreshDialogueSpeakers();
}
function escapeCharacterText(value) {
  return String(value ?? "").replace(/[&<>"']/g, char => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[char]));
}
function makeOptions(items, selected) {
  return items.map(item => '<option value="' + escapeCharacterText(item) + '"' + (item === selected ? " selected" : "") + '>' + escapeCharacterText(item) + '</option>').join("");
}
function renderCharacterCast() {
  const host = $("characterList");
  $("characterCount").textContent = characterCast.length + (characterCast.length === 1 ? " character" : " characters");
  if (!characterCast.length) {
    host.innerHTML = '<div class="character-empty">No characters yet. Select “Add character” to create your cast.</div>';
    return;
  }
  host.innerHTML = characterCast.map((character, index) => {
    const voices = character.gender === "female" ? femaleVoiceOptions : maleVoiceOptions;
    if (!voices.includes(character.voice)) character.voice = voices[0];
    return '<article class="character-card" data-character-index="' + index + '">' +
      '<div class="character-card-head"><div><strong>Character ' + String(index + 1).padStart(2,"0") + '</strong><span> · ' + escapeCharacterText(character.role || "Custom") + '</span></div>' +
      '<button class="remove-character" type="button" data-remove-character="' + index + '">Remove</button></div>' +
      '<div class="character-fields">' +
      '<div class="character-field"><label>CHARACTER NAME</label><input data-character-field="name" value="' + escapeCharacterText(character.name) + '" maxlength="40" placeholder="Enter name"></div>' +
      '<div class="character-field"><label>ROLE</label><select data-character-field="role">' + makeOptions(["Hero","Heroine","Villain","Friend","Father","Mother","Narrator","Custom"],character.role) + '</select></div>' +
      '<div class="character-field"><label>VOICE GENDER</label><select data-character-field="gender">' + makeOptions(["male","female"],character.gender) + '</select></div>' +
      '<div class="character-field"><label>ASSIGNED VOICE</label><select data-character-field="voice">' + makeOptions(voices,character.voice) + '</select></div>' +
      '<div class="character-field"><label>REGIONAL ACCENT</label><select data-character-field="accent">' + makeOptions(accentOptions,character.accent) + '</select></div>' +
      '<div class="character-field"><label>DELIVERY STYLE</label><select data-character-field="style">' + makeOptions(styleOptions,character.style) + '</select></div>' +
      '</div></article>';
  }).join("");
}
$("characterList").addEventListener("change", event => {
  const field = event.target.dataset.characterField;
  if (!field) return;
  const card = event.target.closest("[data-character-index]");
  const index = Number(card.dataset.characterIndex);
  characterCast[index][field] = event.target.value;
  if (field === "gender") {
    characterCast[index].voice = event.target.value === "female" ? femaleVoiceOptions[0] : maleVoiceOptions[0];
    renderCharacterCast();
  }
  saveCharacterCast();
});
$("characterList").addEventListener("input", event => {
  if (event.target.dataset.characterField !== "name") return;
  const index = Number(event.target.closest("[data-character-index]").dataset.characterIndex);
  characterCast[index].name = event.target.value;
  saveCharacterCast();
});
$("characterList").addEventListener("click", event => {
  const button = event.target.closest("[data-remove-character]");
  if (!button) return;
  characterCast.splice(Number(button.dataset.removeCharacter), 1);
  renderCharacterCast();
  saveCharacterCast();
});
$("addCharacterButton").addEventListener("click", () => {
  characterCast.push({name:"New Character",role:"Custom",gender:"male",voice:"Satvik",accent:"Standard Tamil",style:"Natural"});
  renderCharacterCast();
  saveCharacterCast();
});
renderCharacterCast();


/* Multi-character dialogue timeline */
const dialogueStorageKey = "nkvs_dialogue_timeline_v1";
let dialogueLines = loadDialogueLines();
function loadDialogueLines() {
  try {
    const saved = JSON.parse(localStorage.getItem(dialogueStorageKey));
    return Array.isArray(saved) ? saved : [];
  } catch {
    return [];
  }
}
function saveDialogueLines() {
  try {
    localStorage.setItem(dialogueStorageKey, JSON.stringify(dialogueLines));
    $("dialogueLineCount").textContent = dialogueLines.length + (dialogueLines.length === 1 ? " line" : " lines") + " · saved";
  } catch {
    $("dialogueLineCount").textContent = "Local save unavailable";
  }
}
function refreshDialogueSpeakers() {
  const select = $("dialogueSpeaker");
  const previous = select.value;
  if (!characterCast.length) {
    select.innerHTML = '<option value="">Add characters in Character Studio first</option>';
    select.disabled = true;
    return;
  }
  select.disabled = false;
  select.innerHTML = characterCast.map((character,index) =>
    '<option value="' + index + '">' + escapeCharacterText(character.name || ("Character " + (index + 1))) +
    ' · ' + escapeCharacterText(character.role || "Custom") + ' · ' + escapeCharacterText(character.voice || "Unassigned") + '</option>'
  ).join("");
  if (previous !== "" && Number(previous) < characterCast.length) select.value = previous;
}
function renderDialogueLines() {
  const host = $("dialogueList");
  $("dialogueLineCount").textContent = dialogueLines.length + (dialogueLines.length === 1 ? " line" : " lines");
  if (!dialogueLines.length) {
    host.innerHTML = '<div class="dialogue-empty">Your scene is empty. Add the first character dialogue above.</div>';
    return;
  }
  host.innerHTML = dialogueLines.map((line,index) =>
    '<article class="dialogue-line" data-dialogue-index="' + index + '">' +
      '<div class="dialogue-line-number">' + String(index + 1).padStart(2,"0") + '</div>' +
      '<div><div class="dialogue-line-speaker">' + escapeCharacterText(line.speakerName) + '</div>' +
      '<div class="dialogue-line-meta">' + escapeCharacterText(line.voice) + ' · ' + escapeCharacterText(line.gender) + ' · ' + escapeCharacterText(line.accent) + ' · ' + escapeCharacterText(line.style) + '</div>' +
      '<div class="dialogue-line-text">' + escapeCharacterText(line.text) + '</div></div>' +
      '<div class="dialogue-line-actions">' +
        '<button type="button" data-dialogue-action="up" ' + (index === 0 ? "disabled" : "") + '>↑</button>' +
        '<button type="button" data-dialogue-action="down" ' + (index === dialogueLines.length - 1 ? "disabled" : "") + '>↓</button>' +
        '<button type="button" data-dialogue-action="mithi">Send to Mithi</button><button type="button" data-dialogue-action="copy">Copy</button>' +
        '<button type="button" data-dialogue-action="remove">Delete</button>' +
      '</div></article>'
  ).join("");
}
$("dialogueText").addEventListener("input", () => {
  $("dialogueCharCount").textContent = $("dialogueText").value.length + " / 4000";
});
$("addDialogueButton").addEventListener("click", () => {
  const text = $("dialogueText").value.trim();
  if (!text) {
    $("dialogueText").focus();
    $("dialogueCharCount").textContent = "Enter dialogue text first";
    return;
  }
  if (!characterCast.length) {
    $("dialogueCharCount").textContent = "Add a character in Character Studio first";
    return;
  }
  const character = characterCast[Number($("dialogueSpeaker").value)] || characterCast[0];
  dialogueLines.push({
    id: Date.now().toString(36) + Math.random().toString(36).slice(2,7),
    speakerName: character.name || "Character",
    role: character.role || "Custom",
    gender: character.gender || "male",
    voice: character.voice || "Unassigned",
    accent: character.accent || "Standard Tamil",
    style: character.style || "Natural",
    text
  });
  $("dialogueText").value = "";
  $("dialogueCharCount").textContent = "0 / 4000";
  renderDialogueLines();
  saveDialogueLines();
});
$("dialogueList").addEventListener("click", async event => {
  const button = event.target.closest("[data-dialogue-action]");
  if (!button) return;
  const card = button.closest("[data-dialogue-index]");
  const index = Number(card.dataset.dialogueIndex);
  const action = button.dataset.dialogueAction;
  if (action === "remove") dialogueLines.splice(index,1);
  if (action === "up" && index > 0) [dialogueLines[index-1],dialogueLines[index]] = [dialogueLines[index],dialogueLines[index-1]];
  if (action === "down" && index < dialogueLines.length-1) [dialogueLines[index+1],dialogueLines[index]] = [dialogueLines[index],dialogueLines[index+1]];
  if (action === "mithi") {
    const line = dialogueLines[index];
    showPage("mithi");
    try {
      await navigator.clipboard.writeText(line.text);
      $("dialogueLineCount").textContent = "Copied " + line.speakerName + " dialogue. Paste it into the Mithi panel inside NK VOICE STATION and generate here.";
    } catch {
      $("dialogueLineCount").textContent = "Clipboard permission blocked. Mithi is open inside NK VOICE STATION; copy this line and paste it there.";
    }
    return;
  }
  if (action === "copy") {
    const line = dialogueLines[index];
    const copyText = line.text;
    try {
      await navigator.clipboard.writeText(copyText);
      button.textContent = "Copied";
    } catch {
      button.textContent = "Select & copy";
      const selection = window.getSelection();
      const range = document.createRange();
      range.selectNodeContents(card.querySelector(".dialogue-line-text"));
      selection.removeAllRanges();
      selection.addRange(range);
    }
    return;
  }
  renderDialogueLines();
  saveDialogueLines();
});
$("clearDialogueButton").addEventListener("click", () => {
  if (!dialogueLines.length) return;
  if (!window.confirm("Clear all dialogue lines in this scene?")) return;
  dialogueLines = [];
  renderDialogueLines();
  saveDialogueLines();
});
$("exportCharacterScriptsButton").addEventListener("click", () => {
  if (!dialogueLines.length) {
    $("dialogueLineCount").textContent = "Add dialogue before exporting";
    return;
  }
  const grouped = new Map();
  dialogueLines.forEach(line => {
    const key = line.speakerName || "Character";
    if (!grouped.has(key)) grouped.set(key, []);
    grouped.get(key).push(line);
  });
  const script = Array.from(grouped.entries()).map(([name, lines]) => {
    const first = lines[0];
    return "CHARACTER: " + name +
      "\nROLE: " + (first.role || "Custom") +
      "\nGENDER: " + (first.gender || "male") +
      "\nVOICE: " + (first.voice || "Unassigned") +
      "\nACCENT: " + (first.accent || "Standard Tamil") +
      "\nSTYLE: " + (first.style || "Natural") +
      "\n\n" + lines.map(line => line.text).join("\n\n") + "\n\n" +
      "=".repeat(48);
  }).join("\n\n");
  const blob = new Blob([script], {type:"text/plain;charset=utf-8"});
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = "nk-voice-station-character-scripts.txt";
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
  $("dialogueLineCount").textContent = grouped.size + " character scripts exported";
});
$("exportDialogueButton").addEventListener("click", () => {
  if (!dialogueLines.length) {
    $("dialogueLineCount").textContent = "Add dialogue before exporting";
    return;
  }
  const storyText = dialogueLines.map(line => line.speakerName + ": " + line.text).join("\n\n");
  const blob = new Blob([storyText], {type:"text/plain;charset=utf-8"});
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = "nk-voice-station-dialogue.txt";
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
});

/* Narration Studio: independent narrator profile and script workspace */
const narratorStorageKey = "nkvs_narration_setup_v1";
function loadNarratorSetup() {
  try { return JSON.parse(localStorage.getItem(narratorStorageKey)) || {}; }
  catch { return {}; }
}
function saveNarratorSetup(showMessage = true) {
  const setup = {
    gender: $("narratorGender").value,
    type: $("narratorType").value,
    accent: $("narratorAccent").value,
    speed: $("narratorSpeed").value,
    volume: $("narratorVolume").value
  };
  try {
    localStorage.setItem(narratorStorageKey, JSON.stringify(setup));
    if (showMessage) $("narrationStatus").textContent = "Narrator setup saved on this device.";
  } catch {
    $("narrationStatus").textContent = "Could not save this setup in browser storage.";
  }
}
const savedNarratorSetup = loadNarratorSetup();
$("narratorGender").value = savedNarratorSetup.gender || "male";
$("narratorType").value = savedNarratorSetup.type || "Deep cinematic";
$("narratorAccent").value = savedNarratorSetup.accent || "Standard Tamil";
$("narratorSpeed").value = savedNarratorSetup.speed || "1";
$("narratorVolume").value = savedNarratorSetup.volume || "100";
function updateNarratorControls() {
  $("narratorSpeedValue").textContent = Number($("narratorSpeed").value).toFixed(1) + "x";
  $("narratorVolumeValue").textContent = $("narratorVolume").value + "%";
}
function updateNarrationCount() {
  $("narrationCharCount").textContent = $("narrationText").value.length + " / 12000";
}
["narratorGender","narratorType","narratorAccent","narratorSpeed","narratorVolume"].forEach(id => {
  $(id).addEventListener("change", () => { updateNarratorControls(); saveNarratorSetup(false); });
  $(id).addEventListener("input", () => { updateNarratorControls(); saveNarratorSetup(false); });
});
$("narrationText").addEventListener("input", updateNarrationCount);
$("clearNarrationButton").addEventListener("click", () => {
  $("narrationText").value = "";
  updateNarrationCount();
  $("narrationText").focus();
});
$("saveNarratorPresetButton").addEventListener("click", () => saveNarratorSetup(true));
async function copyNarrationText() {
  const text = $("narrationText").value.trim();
  if (!text) {
    $("narrationStatus").textContent = "First enter your narration script.";
    return false;
  }
  try {
    await navigator.clipboard.writeText(text);
    $("narrationStatus").textContent = "Narration script copied. Open the Mithi panel inside NK VOICE STATION and paste it there.";
    return true;
  } catch {
    $("narrationStatus").textContent = "Clipboard access was blocked. Use Copy script again or select the text manually.";
    return false;
  }
}
$("copyNarrationButton").addEventListener("click", copyNarrationText);
$("sendNarrationToMithiButton").addEventListener("click", async () => {
  const text = $("narrationText").value.trim();
  if (!text) {
    $("narrationStatus").textContent = "First enter your narration script.";
    return;
  }
  showPage("mithi");
  const copied = await copyNarrationText();
  if (copied) {
    $("narrationStatus").textContent = "Copied. Paste the script into the Mithi panel inside NK VOICE STATION and generate here. Choose a " + $("narratorGender").value + " voice that matches " + $("narratorType").value + ". Accent and speed settings are saved here but are not automatically applied inside Mithi.";
  }
});
updateNarratorControls();
updateNarrationCount();

refreshDialogueSpeakers();
renderDialogueLines();

window.speechSynthesis?.getVoices();
updateWordCount();
