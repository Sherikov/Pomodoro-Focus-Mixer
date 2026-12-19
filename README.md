# 🍅 KodoFocus — Pomodoro Focus Mixer

A modern productivity tool that combines a customizable **Pomodoro Timer** with an ambient **Sound Mixer**. Designed to help you enter a state of deep flow by masking distracting noises with calming soundscapes like Rain, Forest, or Cafe ambiance.

![Project Preview](screenshot.png)

[![Live Preview](https://img.shields.io/badge/Live-Preview-brightgreen?style=for-the-badge&logo=html5)](https://sherikov.github.io/Pomodoro-Focus-Mixer/)

## ✨ Features

- **⏱ Smart Timer:**
  - Classic 15/25/45 minute modes.
  - Animated **CSS `conic-gradient` Circular Progress Bar**.
  - Visual and Audio alerts when time is up.
- **🎧 Audio Mixer (Soundboard):**
  - Multi-track support (Play Rain + Fire + Keyboard).
  - Independent volume controls for each sound.
  - **Looping audio** for uninterrupted focus.

- **💾 Auto-Save:** Uses `LocalStorage` to remember your volume levels and active sounds between sessions.

## 🛠 Tech Stack

- **HTML5**: Semantic structure.
- **CSS3**: CSS Variables, Grid/Flexbox, SVG animations, Custom Range Sliders.
- **JavaScript (Vanilla)**: `Audio()` API, `setInterval` logic, DOM manipulation.

## 📂 Project Structure

```text
Pomodoro-Focus-Mixer/
│
├── index.html              # Main HTML file
├── CSS/
│   ├── style.css           # Styling (Layouts & Animations)
│   └── variables.css       # CSS variables
├── JS/
│   ├── script.js           # Entry point
│   ├── modal.js            # Custom time modal
│   ├── db.js               # Sound database
│   ├── soundSection.js     # Audio mixer & LocalStorage
│   ├── timerSection.js     # Timer logic & LocalStorage
│   └── weatherEffects.js   # Background canvas effects
├── img/                    # SVG icons & clock dial
├── sounds/                 # Ambient MP3 tracks (incl. thunder & timer alert)
└── README.md               # Documentation
```

## 🚀 How to Run

Clone the repository:

```bash
git clone https://github.com/Sherikov/Pomodoro-Focus-Mixer.git
```

Because the project uses ES modules (`<script type="module">`), open it via a local server (for example, **VS Code Live Server**, `npx serve`, or `python -m http.server`). Opening `index.html` directly over `file://` will be blocked by browser CORS policies.

⚠️ Note on Audio Autoplay
Modern browsers block audio from playing automatically to prevent spam. If you reload the page with sounds enabled, they might not play until you interact with the page (click anywhere). The code handles this gracefully by resetting the UI if autoplay is blocked.

🤝 Contributing -**Feel free to fork this project and add more sounds or features!**

- Fork the Project
- Create your Feature Branch (git checkout -b feature/NewSound)
- Commit your Changes (git commit -m 'Add Matrix sound')
- Push to the Branch (git push origin feature/NewSound)
- Open a Pull Request

📄 License
Distributed under the MIT License.
