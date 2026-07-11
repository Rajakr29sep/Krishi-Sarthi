// ================================
// DOM Elements
// ================================

const chatWindow = document.getElementById("chatWindow");

const transcriptBox = document.getElementById("transcript");

const loader = document.getElementById("loader");

const status = document.getElementById("status");

const languageBtn = document.getElementById("languageBtn");

const startBtn = document.getElementById("startBtn");

const stopBtn = document.getElementById("stopBtn");

const sendBtn = document.getElementById("sendBtn");

const speakBtn = document.getElementById("speakBtn");

const copyBtn = document.getElementById("copyBtn");

const clearBtn = document.getElementById("clearBtn");

const voiceOrb = document.getElementById("voiceOrb");

// ================================
// Variables
// ================================

let language = "hi-IN";

let transcript = "";

let aiReply = "";

// ================================
// Speech Recognition
// ================================

const SpeechRecognition =
  window.SpeechRecognition || window.webkitSpeechRecognition;

if (!SpeechRecognition) {
  alert("Speech Recognition is not supported in this browser. ");
}

const recognition = new SpeechRecognition();

recognition.continuous = true;
recognition.interimResults = true;
recognition.lang = language;

// ================================
// Recognition Events
// ================================

recognition.onstart = () => {
  status.innerHTML = "🎤 Listening";

  voiceOrb.classList.add("listening");
};

recognition.onend = () => {
  status.innerHTML = "Ready";

  voiceOrb.classList.remove("listening");
};

recognition.onresult = (event) => {
  transcript = "";

  for (let i = 0; i < event.results.length; i++) {
    transcript += event.results[i][0].transcript;
  }

  transcriptBox.innerHTML = transcript;
};

// ================================
// Buttons
// ================================

startBtn.onclick = () => {
  recognition.lang = language;

  recognition.start();
};

stopBtn.onclick = () => {
  recognition.stop();

  speechSynthesis.cancel();
};

languageBtn.onclick = () => {
  if (language === "hi-IN") {
    language = "en-IN";

    languageBtn.innerHTML = "🌍 English";
  } else {
    language = "hi-IN";

    languageBtn.innerHTML = "🌍 हिन्दी";
  }
};

sendBtn.onclick = () => {
  recognition.stop();

  setTimeout(sendMessage, 500);
};

speakBtn.onclick = () => {
  if (aiReply) speak(aiReply);
};

// copyBtn.onclick = () => {
//   navigator.clipboard.writeText(transcript);

//   copyBtn.innerHTML = "Copied ✓";

//   setTimeout(() => {
//     copyBtn.innerHTML = "Copy";
//   }, 2000);
// };

clearBtn.onclick = async () => {
  if (!confirm("Clear the entire conversation history?")) return;

  try {
    const response = await fetch("/voice/clear", {
      method: "DELETE",
    });

    const data = await response.json();

    if (data.success) {
      transcript = "";

      aiReply = "";

      transcriptBox.innerHTML = "🎤 Start Speaking...";

      chatWindow.innerHTML = "";

      speechSynthesis.cancel();

      status.innerHTML = "Conversation Cleared";
      window.location.reload();
    }
  } catch (err) {
    console.log(err);

    alert("Unable to clear conversation.");
  }
};

// ================================
// Send to Backend
// ================================

async function sendMessage() {
  if (!transcript.trim()) return;

  loader.classList.remove("hidden");

  addMessage("user", transcript);

  try {
    const response = await fetch("/api/transcript", {
      method: "POST",

      headers: {
        "Content-Type": "application/json",
      },

      body: JSON.stringify({
        text: transcript,
      }),
    });

    const data = await response.json();

    aiReply = data.reply;

    addTypingBubble(aiReply);

    speak(aiReply);
  } catch (err) {
    addMessage("assistant", "Something went wrong.");

    console.log(err);
  }

  loader.classList.add("hidden");

  transcript = "";

  transcriptBox.innerHTML = "🎤 Start Speaking...";
}

// ================================
// Speak
// ================================

function speak(text) {
  speechSynthesis.cancel();

  const utterance = new SpeechSynthesisUtterance(text);

  utterance.lang = language;

  speechSynthesis.speak(utterance);
}

// ================================
// Chat Bubble
// ================================

function addMessage(role, text) {
  const chat = document.createElement("div");

  chat.className = `chat ${role}`;

  const icon = document.createElement("div");

  icon.className = "icon";

  icon.innerHTML = role === "user" ? "<i class='fa fa-user'></i>" : "🤖";

  const bubble = document.createElement("div");

  bubble.className = "bubble";

  bubble.innerHTML = text.replace(/\n/g, "<br>");

  const time = document.createElement("div");

  time.className = "time";

  time.innerHTML = new Date().toLocaleTimeString([], {
    hour: "2-digit",

    minute: "2-digit",
  });

  bubble.appendChild(time);

  if (role === "user") {
    chat.appendChild(bubble);

    chat.appendChild(icon);
  } else {
    chat.appendChild(icon);

    chat.appendChild(bubble);
  }

  chatWindow.appendChild(chat);

  chatWindow.scrollTop = chatWindow.scrollHeight;
}

// ================================
// Typing Animation
// ================================

function addTypingBubble(text) {
  const chat = document.createElement("div");

  chat.className = "chat assistant";

  const icon = document.createElement("div");

  icon.className = "icon";

  icon.innerHTML = "🤖";

  const bubble = document.createElement("div");

  bubble.className = "bubble";

  chat.appendChild(icon);

  chat.appendChild(bubble);

  chatWindow.appendChild(chat);

  let i = 0;

  const timer = setInterval(() => {
    bubble.innerHTML = text.substring(0, i).replace(/\n/g, "<br>");

    chatWindow.scrollTop = chatWindow.scrollHeight;

    i++;

    if (i > text.length) {
      clearInterval(timer);

      const time = document.createElement("div");

      time.className = "time";

      time.innerHTML = new Date().toLocaleTimeString([], {
        hour: "2-digit",

        minute: "2-digit",
      });

      bubble.appendChild(time);
    }
  }, 15);
}

// ================================
// Load History
// ================================

async function loadHistory() {
  try {
    const response = await fetch("/voice/history");

    const history = await response.json();

    history.forEach((msg) => {
      addMessage(msg.role, msg.content);
    });
  } catch (err) {
    console.log(err);
  }
}

// ================================
// Greeting
// ================================

window.onload = () => {
  loadHistory();

  const hour = new Date().getHours();

  let greeting = "";

  if (hour < 12) greeting = "Good Morning ☀️";
  else if (hour < 17) greeting = "Good Afternoon 🌾";
  else greeting = "Good Evening 🌙";

  addMessage("assistant", greeting + ". Welcome back to KrishiSarthi.");
};
