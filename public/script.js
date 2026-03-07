const chatBox = document.getElementById("chat-box");

// ✅ Use same backend when deployed on Render
const API_BASE = window.location.origin;

/* =========================
   ADD MESSAGE TO CHAT
========================= */
function addMessage(text, sender) {
  const div = document.createElement("div");
  div.className = `message ${sender}`;
  div.innerText = text;
  chatBox.appendChild(div);
  chatBox.scrollTop = chatBox.scrollHeight;
}

/* =========================
   ☎️ EMERGENCY DOCTOR HELPLINE
========================= */
function emergencyHelpline(lang) {
  const messages = {
    en:
      "🚨 Emergency! Contact doctors immediately:\n" +
      "👩‍⚕️ Dr. Monika: +91 96805 25954\n" +
      "👩‍⚕️ Dr. Nishita: +91 98294 47537\n" +
      "👩‍⚕️ Dr. Riya: +91 98294 47538\n" +
      "👩‍⚕️ Dr. Shivani: +91 98294 47539\n" +
      "👩‍⚕️ Dr. Kamna: +91 98294 47540",

    hi:
      "🚨 आपातकाल! तुरंत डॉक्टर से संपर्क करें:\n" +
      "👩‍⚕️ डॉ. मोनिका: +91 96805 25954\n" +
      "👩‍⚕️ डॉ. निशिता: +91 98294 47537\n" +
      "👩‍⚕️ डॉ. रिया: +91 98294 47538\n" +
      "👩‍⚕️ डॉ. शिवानी: +91 98294 47539\n" +
      "👩‍⚕️ डॉ. कमना: +91 98294 47540",

    hinglish:
      "🚨 Emergency hai! Turant doctor se contact karein:\n" +
      "👩‍⚕️ Dr. Monika: +91 96805 25954\n" +
      "👩‍⚕️ Dr. Nishita: +91 98294 47537\n" +
      "👩‍⚕️ Dr. Riya: +91 98294 47538\n" +
      "👩‍⚕️ Dr. Shivani: +91 98294 47539\n" +
      "👩‍⚕️ Dr. Kamna: +91 98294 47540",
  };

  alert(messages[lang] || messages.en);
}

/* =========================
   📍 FIND NEARBY HOSPITALS
========================= */
function findHospital() {

  if (!navigator.geolocation) {
    alert("❌ Location not supported");
    return;
  }

  navigator.geolocation.getCurrentPosition(
    (position) => {

      const { latitude, longitude } = position.coords;

      const url =
        `https://www.google.com/maps/search/hospitals/@${latitude},${longitude},15z`;

      window.open(url, "_blank");

    },
    () => alert("⚠️ Please allow location access")
  );
}

/* =========================
   🔊 TEXT → SPEECH
========================= */
function speak(text, lang) {

  const msg = new SpeechSynthesisUtterance(text);

  const voiceMap = {
    en: "en-US",
    hi: "hi-IN",
    hinglish: "hi-IN",
    mr: "mr-IN",
    ta: "ta-IN",
    te: "te-IN",
    bn: "bn-IN",
    gu: "gu-IN",
    pa: "pa-IN",
    ur: "ur-PK"
  };

  msg.lang = voiceMap[lang] || "en-US";
  msg.rate = 1;
  msg.pitch = 1;

  speechSynthesis.cancel();
  speechSynthesis.speak(msg);
}

/* =========================
   📅 APPOINTMENT MODAL
========================= */
function openAppointmentForm() {
  const modal = document.getElementById("appointmentModal");
  if (modal) modal.style.display = "flex";
}

function closeAppointmentForm() {
  const modal = document.getElementById("appointmentModal");
  if (modal) modal.style.display = "none";
}

/* =========================
   📅 SUBMIT APPOINTMENT
========================= */
async function submitAppointment() {

  const name = document.getElementById("aptName").value.trim();
  const phone = document.getElementById("aptPhone").value.trim();
  const doctor = document.getElementById("aptDoctor").value;
  const time = document.getElementById("aptTime").value;

  if (!name || !phone || !time) {
    alert("⚠️ Please fill all appointment details");
    return;
  }

  try {

    const response = await fetch(`${API_BASE}/api/appointment`, {

      method: "POST",
      headers: { "Content-Type": "application/json" },

      body: JSON.stringify({
        name,
        phone,
        doctor,
        time
      })

    });

    const data = await response.json();

    if (!response.ok) {
      alert(data.message || "❌ Appointment failed");
      return;
    }

    alert("✅ " + data.message);

    closeAppointmentForm();

  } catch (error) {

    console.error(error);
    alert("❌ Server not responding (appointment)");

  }
}

/* =========================
   SEND MESSAGE
========================= */
async function sendMessage() {

  const input = document.getElementById("userInput");
  const message = input.value.trim();
  const lang = document.getElementById("language").value;

  if (!message) return;

  addMessage(message, "user");
  input.value = "";

  const typingDiv = document.createElement("div");
  typingDiv.className = "message bot";
  typingDiv.innerText = "Doctor is typing...";
  chatBox.appendChild(typingDiv);

  try {

    const response = await fetch(`${API_BASE}/api/chat`, {

      method: "POST",

      headers: {
        "Content-Type": "application/json"
      },

      body: JSON.stringify({
        message,
        lang
      })

    });

    const data = await response.json();

    chatBox.removeChild(typingDiv);

    if (data.emergency) {

      addMessage(data.reply, "bot emergency");

      speak(data.reply, lang);

      emergencyHelpline(lang);

      setTimeout(openAppointmentForm, 800);

    } else {

      addMessage(data.reply, "bot");

      speak(data.reply, lang);

    }

  } catch (error) {

    chatBox.removeChild(typingDiv);

    addMessage("❌ Error connecting to server", "bot");

  }
}

/* =========================
   🎤 VOICE RECOGNITION
========================= */

let recognition;

function startVoice() {

  if (!("webkitSpeechRecognition" in window)) {

    alert("❌ Voice recognition not supported in this browser");

    return;

  }

  recognition = new webkitSpeechRecognition();

  const lang = document.getElementById("language").value;

  const langMap = {

    en: "en-IN",
    hi: "hi-IN",
    hinglish: "hi-IN",
    mr: "mr-IN",
    ta: "ta-IN",
    te: "te-IN",
    bn: "bn-IN",
    gu: "gu-IN",
    pa: "pa-IN",
    ur: "ur-PK"

  };

  recognition.lang = langMap[lang] || "en-IN";

  recognition.continuous = false;
  recognition.interimResults = false;

  recognition.onstart = () => {
    addMessage("🎙️ Listening...", "bot");
  };

  recognition.onresult = (event) => {

    const speechText = event.results[0][0].transcript;

    document.getElementById("userInput").value = speechText;

    sendMessage();

  };

  recognition.onerror = (event) => {

    console.error("Voice error:", event.error);

    alert("❌ Voice recognition error");

  };

  recognition.start();

}