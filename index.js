import express from "express";
import fetch from "node-fetch";
import cors from "cors";
import dotenv from "dotenv";

dotenv.config();

const app = express();
app.use(cors());
app.use(express.json());

/* =========================
   📩 FAST2SMS FUNCTION
========================= */
async function sendSMS(phone, message) {
  try {
    const response = await fetch("https://www.fast2sms.com/dev/bulkV2", {
      method: "POST",
      headers: {
        authorization: process.env.FAST2SMS_API_KEY,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        route: "q",
        message: message,
        numbers: phone
      })
    });

    const data = await response.json();
    console.log("📩 SMS Response:", data);
  } catch (err) {
    console.error("❌ SMS Error:", err);
  }
}

/* =========================
   🚨 EMERGENCY KEYWORDS
========================= */
const emergencyKeywords = [
  "chest pain",
  "difficulty breathing",
  "shortness of breath",
  "heart attack",
  "bleeding",
  "unconscious",
  "severe pain",
  "saans",
  "सांस लेने में दिक्कत",
  "बेहोशी",
  "emergency"
];

/* =========================
   🧪 TEST ROUTE
========================= */
app.get("/", (req, res) => {
  res.send("✅ Medical Chatbot Backend is running");
});

/* =========================
   💬 CHAT ROUTE
========================= */
app.post("/chat", async (req, res) => {
  try {
    const { message, lang } = req.body;

    if (!message) {
      return res.status(400).json({ error: "Message missing" });
    }

    // 🚨 Emergency detection
    const isEmergency = emergencyKeywords.some(k =>
      message.toLowerCase().includes(k.toLowerCase())
    );

    if (isEmergency) {
      const warnings = {
        en: "🚨 This may be a medical emergency. Please contact a doctor immediately.",
        hi: "🚨 यह मेडिकल इमरजेंसी हो सकती है। कृपया तुरंत डॉक्टर से संपर्क करें।",
        hinglish: "🚨 Ye medical emergency ho sakti hai. Turant doctor se contact karein."
      };

      return res.json({
        reply: warnings[lang] || warnings.en,
        emergency: true
      });
    }

    // 🤖 AI RESPONSE
    const response = await fetch(
      "https://router.huggingface.co/v1/chat/completions",
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${process.env.HF_TOKEN}`,
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          model: "meta-llama/Meta-Llama-3-8B-Instruct",
          messages: [
            {
              role: "system",
              content:
                "You are a medical assistant. Give safe, educational answers with a disclaimer."
            },
            { role: "user", content: message }
          ]
        })
      }
    );

    const data = await response.json();

    return res.json({
      reply: data.choices[0].message.content,
      emergency: false
    });

  } catch (error) {
    console.error("Chat Error:", error);
    res.status(500).json({ error: "Backend error" });
  }
});

/* =========================
   📅 APPOINTMENT ROUTE + SMS
========================= */
app.post("/appointment", async (req, res) => {
  try {
    const { name, phone, doctor, time } = req.body;

    if (!name || !phone || !time) {
      return res.status(400).json({
        message: "All appointment fields are required"
      });
    }

    console.log("📅 NEW APPOINTMENT");
    console.log({ name, phone, doctor, time });

    // 📩 SMS TEXT
    const smsText =
      `Hello ${name},\n` +
      `Your appointment is confirmed.\n` +
      `Doctor: ${doctor}\n` +
      `Time: ${time}\n\n` +
      `Medical AI Chatbot`;

    // 📤 SEND SMS
    await sendSMS(phone, smsText);

    return res.json({
      message: `✅ Appointment booked & SMS sent to ${phone}`
    });

  } catch (error) {
    console.error("Appointment Error:", error);
    res.status(500).json({
      message: "❌ Appointment booking failed"
    });
  }
});

/* =========================
   🚀 SERVER START
========================= */
const PORT = 5000;
app.listen(PORT, () => {
  console.log(`🚀 Server running on http://localhost:${PORT}`);
});
