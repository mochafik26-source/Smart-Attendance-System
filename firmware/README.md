# ESP32 Firmware

`SmartAttendance/SmartAttendance.ino` is the firmware for the ESP32 + MFRC522 (RC522) RFID reader + optional SSD1306 OLED used by this project.

## Configuration

Before uploading, edit these at the top of `SmartAttendance.ino`:

```cpp
#define WIFI_SSID "YOUR_WIFI_NAME"
#define WIFI_PASSWORD "YOUR_WIFI_PASSWORD"
#define SERVER_BASE_URL "http://192.168.1.100:3000"
```

`SERVER_BASE_URL` must be the local IP of the machine running `npm run dev` (not `localhost`), on the same Wi-Fi network as the ESP32.

## Wiring

### RC522 -> ESP32 (3.3V only)

| RC522 | ESP32 |
|-------|-------|
| SDA   | GPIO 5  |
| SCK   | GPIO 18 |
| MOSI  | GPIO 23 |
| MISO  | GPIO 19 |
| RST   | GPIO 27 |
| GND   | GND |
| 3.3V  | 3.3V |

### OLED (optional, I2C SSD1306 128x64)

| OLED | ESP32 |
|------|-------|
| SDA  | GPIO 21 |
| SCL  | GPIO 22 |
| VCC  | 3.3V |
| GND  | GND |

### Feedback

| Part | ESP32 |
|------|-------|
| LED (with resistor) / buzzer signal | GPIO 2 (LED), GPIO 4 (buzzer) |
| GND | GND |

Set `USE_OLED 0` if you are not using an OLED, and `BUZZER_PIN -1` if you are not using a buzzer.

> RST is GPIO 27 (not GPIO 22) so it does not conflict with the OLED's I2C SCL.

## Required Arduino IDE libraries

- MFRC522
- Adafruit SSD1306
- Adafruit GFX Library
- WiFi (comes with ESP32 board support)

## How it communicates with the app

1. Card read -> `POST /api/sensor` with `{ "uid": "XXXXXXXX" }`
2. Dashboard polls `GET /api/sensor` every 2s and decides if the UID is valid.
3. Dashboard sends `POST /api/controle` with `{ "led": true }` or `{ "led": false }`.
4. Firmware polls `GET /api/controle` and turns LED/buzzer on or off accordingly.

The dashboard page must be open in a browser for attendance to be processed.
