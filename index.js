import express from "express";
import fetch from "node-fetch";
import cors from "cors";
import dotenv from "dotenv";
import path from "path";
import { fileURLToPath } from "url";

dotenv.config();

const app = express();
app.use(cors());
app.use(express.json());

// __dirname fix for ES modules
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// ===== STATIC FRONTEND =====
const publicPath = path.join(__dirname, "public");

// Serve static files
app.use(express.static(publicPath));

// Root -> index.html
app.get("/", (req, res) => {
  res.sendFile(path.join(publicPath, "index.html"));
});

// ===== HEALTH CHECK =====
app.get("/health", (req, res) => {
  res.json({ status: "Backend running 🚀" });
});

// ===== FAST2SMS =====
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
        message,
        numbers: phone
      })
    });

    const data = await response.json();
    console.log("SMS:", data);
  } catch (err) {
    console.error("SMS error:", err);
  }
}

// ===== EMERGENCY WORDS =====
const emergencyKeywords = [
  "chest pain",
  "difficulty breathing",
  "shortness of breath",
  "heart attack",
  "bleeding",
  "unconscious",
  "severe pain",
  "emergency"
];

// ===== CHAT API =====
app.post("/api/chat", async (req, res) => {
  try {
    const { message } = req.body;

    if (!message) {
      return res.status(400).json({ error: "Message required" });
    }

    const isEmergency = emergencyKeywords.some(k =>
      message.toLowerCase().includes(k)
    );

    if (isEmergency) {
      return res.json({
        reply:
          "🚨 This may be a medical emergency. Please contact a doctor immediately.",
        emergency: true
      });
    }

    const aiResponse = await fetch(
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
                "You are a medical assistant. Give safe advice and suggest consulting a doctor."
            },
            { role: "user", content: message }
          ]
        })
      }
    );

    const data = await aiResponse.json();

    const reply =
      data?.choices?.[0]?.message?.content ||
      "AI response unavailable.";

    res.json({ reply });

  } catch (error) {
    console.error("Chat error:", error);
    res.status(500).json({ error: "Server error" });
  }
});

// ===== APPOINTMENT API =====
app.post("/api/appointment", async (req, res) => {
  try {
    const { name, phone, doctor, time } = req.body;

    if (!name || !phone || !time) {
      return res.status(400).json({
        message: "All appointment fields required"
      });
    }

    const sms =
      `Hello ${name}\n` +
      `Doctor: ${doctor}\n` +
      `Time: ${time}\n` +
      `Appointment confirmed`;

    await sendSMS(phone, sms);

    res.json({ message: "Appointment booked successfully" });

  } catch (err) {
    console.error("Appointment error:", err);
    res.status(500).json({ message: "Appointment failed" });
  }
});

// ===== SERVER START =====
const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});