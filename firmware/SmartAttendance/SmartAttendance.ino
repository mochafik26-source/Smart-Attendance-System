#include <WiFi.h>
#include <HTTPClient.h>
#include <SPI.h>
#include <MFRC522.h>
#include <Wire.h>
#include <Adafruit_GFX.h>
#include <Adafruit_SSD1306.h>

// ===================== CONFIG =====================
#define WIFI_SSID "YOUR_WIFI_NAME"
#define WIFI_PASSWORD "YOUR_WIFI_PASSWORD"

// Use your PC's local IP (same Wi-Fi network as ESP32), not localhost
// Example: "http://192.168.1.10:3000"
#define SERVER_BASE_URL "http://192.168.1.100:3000"

#define RFID_SS_PIN 5
#define RFID_RST_PIN 27

#define LED_PIN 2          // Onboard LED on many ESP32 boards (change if needed)
#define BUZZER_PIN 4       // Optional buzzer (set to -1 to disable)

#define USE_OLED 1         // Set to 0 if you don't have OLED

// OLED settings
#define SCREEN_WIDTH 128
#define SCREEN_HEIGHT 64
#define OLED_RESET -1
#define OLED_ADDR 0x3C
// ==================================================

MFRC522 rfid(RFID_SS_PIN, RFID_RST_PIN);

#if USE_OLED
Adafruit_SSD1306 display(SCREEN_WIDTH, SCREEN_HEIGHT, &Wire, OLED_RESET);
#endif

unsigned long lastScanMs = 0;
const unsigned long scanCooldownMs = 1500; // local debounce

void showMessage(const String &line1, const String &line2 = "", const String &line3 = "") {
  Serial.println(line1);
  if (line2.length()) Serial.println(line2);
  if (line3.length()) Serial.println(line3);

#if USE_OLED
  display.clearDisplay();
  display.setTextSize(1);
  display.setTextColor(SSD1306_WHITE);
  display.setCursor(0, 0);
  display.println(line1);
  if (line2.length()) display.println(line2);
  if (line3.length()) display.println(line3);
  display.display();
#endif
}

void setFeedback(bool on) {
  digitalWrite(LED_PIN, on ? HIGH : LOW);
  if (BUZZER_PIN >= 0) {
    digitalWrite(BUZZER_PIN, on ? HIGH : LOW);
  }
}

String uidToString(MFRC522::Uid *uid) {
  String s = "";
  for (byte i = 0; i < uid->size; i++) {
    if (uid->uidByte[i] < 0x10) s += "0";
    s += String(uid->uidByte[i], HEX);
  }
  s.toUpperCase();
  return s;
}

bool ensureWiFi() {
  if (WiFi.status() == WL_CONNECTED) return true;

  showMessage("WiFi disconnected", "Reconnecting...");
  WiFi.disconnect();
  WiFi.begin(WIFI_SSID, WIFI_PASSWORD);

  unsigned long start = millis();
  while (WiFi.status() != WL_CONNECTED && millis() - start < 15000) {
    delay(500);
    Serial.print(".");
  }
  Serial.println();

  if (WiFi.status() == WL_CONNECTED) {
    showMessage("WiFi connected", WiFi.localIP().toString());
    delay(800);
    return true;
  }

  showMessage("WiFi failed", "Check credentials");
  return false;
}

bool postUIDToServer(const String &uid, int &httpCodeOut) {
  if (!ensureWiFi()) return false;

  HTTPClient http;
  String url = String(SERVER_BASE_URL) + "/api/sensor";
  http.begin(url);
  http.addHeader("Content-Type", "application/json");

  String body = "{\"uid\":\"" + uid + "\"}";
  int code = http.POST(body);
  httpCodeOut = code;

  String response = http.getString();
  http.end();

  Serial.print("POST /api/sensor code: ");
  Serial.println(code);
  Serial.print("Response: ");
  Serial.println(response);

  return code > 0 && code < 400;
}

// Poll /api/controle for a short time to get the browser's decision
// Returns: 1 = granted, 0 = denied, -1 = no decision received
int waitForControlDecision(unsigned long timeoutMs = 5000) {
  unsigned long start = millis();

  while (millis() - start < timeoutMs) {
    if (!ensureWiFi()) {
      delay(500);
      continue;
    }

    HTTPClient http;
    String url = String(SERVER_BASE_URL) + "/api/controle";
    http.begin(url);
    int code = http.GET();

    if (code > 0) {
      String payload = http.getString();
      Serial.print("GET /api/controle: ");
      Serial.println(payload);

      // Simple parsing (keeps code dependency-light)
      if (payload.indexOf("\"led\":true") >= 0) {
        http.end();
        return 1;
      }
      if (payload.indexOf("\"led\":false") >= 0) {
        http.end();
        return 0;
      }
      // {"led":null} or unexpected -> keep waiting
    } else {
      Serial.print("GET /api/controle failed: ");
      Serial.println(code);
    }

    http.end();
    delay(400); // poll interval
  }

  return -1;
}

void setup() {
  Serial.begin(115200);
  delay(500);

  pinMode(LED_PIN, OUTPUT);
  setFeedback(false);

  if (BUZZER_PIN >= 0) {
    pinMode(BUZZER_PIN, OUTPUT);
    digitalWrite(BUZZER_PIN, LOW);
  }

#if USE_OLED
  Wire.begin(21, 22); // SDA, SCL
  if (!display.begin(SSD1306_SWITCHCAPVCC, OLED_ADDR)) {
    Serial.println("OLED init failed");
  } else {
    showMessage("Booting...", "Smart Attendance");
    delay(1000);
  }
#endif

  SPI.begin(18, 19, 23, RFID_SS_PIN); // SCK, MISO, MOSI, SS
  rfid.PCD_Init();
  delay(200);

  showMessage("Connecting WiFi...", WIFI_SSID);
  WiFi.mode(WIFI_STA);
  WiFi.begin(WIFI_SSID, WIFI_PASSWORD);

  unsigned long start = millis();
  while (WiFi.status() != WL_CONNECTED && millis() - start < 20000) {
    delay(500);
    Serial.print(".");
  }
  Serial.println();

  if (WiFi.status() == WL_CONNECTED) {
    showMessage("WiFi connected", WiFi.localIP().toString(), "Scan card...");
  } else {
    showMessage("WiFi failed", "Restart/check creds");
  }
}

void loop() {
  ensureWiFi();

  // Show idle screen occasionally (non-blocking style kept simple)
  // If no new card, just keep scanning.
  if (!rfid.PICC_IsNewCardPresent()) {
    delay(50);
    return;
  }
  if (!rfid.PICC_ReadCardSerial()) {
    delay(50);
    return;
  }

  unsigned long now = millis();
  if (now - lastScanMs < scanCooldownMs) {
    rfid.PICC_HaltA();
    rfid.PCD_StopCrypto1();
    return;
  }
  lastScanMs = now;

  String uid = uidToString(&rfid.uid);
  showMessage("Card detected", "UID: " + uid, "Sending...");

  int postCode = 0;
  bool sent = postUIDToServer(uid, postCode);

  if (!sent) {
    showMessage("Upload failed", "HTTP: " + String(postCode), "Try again");
    setFeedback(false);
    delay(1500);
  } else {
    showMessage("UID sent", "Waiting decision...", "(Open web page)");

    int decision = waitForControlDecision(6000); // wait for browser to process

    if (decision == 1) {
      showMessage("Access Granted", uid, "Attendance marked");
      setFeedback(true);
      delay(1500);
      setFeedback(false);
    } else if (decision == 0) {
      showMessage("Access Denied", uid, "Unknown card");
      // quick blink/buzz pattern for denied
      for (int i = 0; i < 2; i++) {
        setFeedback(true);
        delay(150);
        setFeedback(false);
        delay(150);
      }
    } else {
      showMessage("No response", "Is dashboard open?", "Check server/IP");
      setFeedback(false);
      delay(1500);
    }
  }

  // Halt PICC to be ready for next read
  rfid.PICC_HaltA();
  rfid.PCD_StopCrypto1();

  showMessage("Ready", "Scan card...");
  delay(300);
}
