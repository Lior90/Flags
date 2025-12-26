const countries = [
    { name: "ישראל", code: "il" },
    { name: "ארצות הברית", code: "us" },
    { name: "צרפת", code: "fr" },
    { name: "בריטניה", code: "gb" },
    { name: "גרמניה", code: "de" },
    { name: "איטליה", code: "it" },
    { name: "ספרד", code: "es" },
    { name: "קנדה", code: "ca" },
    { name: "ברזיל", code: "br" },
    { name: "ארגנטינה", code: "ar" },
    { name: "יפן", code: "jp" },
    { name: "סין", code: "cn" },
    { name: "רוסיה", code: "ru" },
    { name: "אוסטרליה", code: "au" },
    { name: "הודו", code: "in" },
    { name: "מצרים", code: "eg" },
    { name: "יוון", code: "gr" },
    { name: "טורקיה", code: "tr" },
    { name: "שוודיה", code: "se" },
    { name: "שוויץ", code: "ch" },
    { name: "מקסיקו", code: "mx" },
    { name: "דרום קוריאה", code: "kr" },
    { name: "פורטוגל", code: "pt" },
    { name: "הולנד", code: "nl" }
];

let score = 0;
let currentRound = null;
let isRoundActive = true;
// Deck of available countries for correct answers
let availableCountries = [];

const scoreElement = document.getElementById('score');
const countryNameElement = document.getElementById('country-name');
const flagsContainer = document.getElementById('flags-container');
const messageElement = document.getElementById('message');
const speakBtn = document.getElementById('speak-btn');

// --- Audio System ---
let audioCtx = null;

function initAudio() {
    if (!audioCtx) {
        audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    }
    if (audioCtx.state === 'suspended') {
        audioCtx.resume();
    }
}

function playSuccessSound() {
    initAudio();
    const osc = audioCtx.createOscillator();
    const gainNode = audioCtx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(500, audioCtx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(1000, audioCtx.currentTime + 0.1);

    gainNode.gain.setValueAtTime(0.3, audioCtx.currentTime);
    gainNode.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.5);

    osc.connect(gainNode);
    gainNode.connect(audioCtx.destination);

    osc.start();
    osc.stop(audioCtx.currentTime + 0.5);
}

function playErrorSound() {
    initAudio();
    const osc = audioCtx.createOscillator();
    const gainNode = audioCtx.createGain();

    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(200, audioCtx.currentTime);
    osc.frequency.linearRampToValueAtTime(100, audioCtx.currentTime + 0.3);

    gainNode.gain.setValueAtTime(0.3, audioCtx.currentTime);
    gainNode.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.3);

    osc.connect(gainNode);
    gainNode.connect(audioCtx.destination);

    osc.start();
    osc.stop(audioCtx.currentTime + 0.3);
}
// --------------------

function initGame() {
    score = 0;
    // Reset deck
    availableCountries = [...countries];
    updateScore();
    nextRound();
}

function updateScore() {
    scoreElement.textContent = score;
}

function speak(text) {
    // Cancel any previous speech
    window.speechSynthesis.cancel();

    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = 'he-IL'; // Hebrew locale
    utterance.rate = 0.9; // Slightly slower for clarity

    window.speechSynthesis.speak(utterance);
}

function nextRound() {
    if (availableCountries.length === 0) {
        endGame();
        return;
    }

    isRoundActive = true;
    messageElement.textContent = '';
    messageElement.className = 'message hidden';

    // Pick 1 correct answer from the AVAILABLE countries (Deck)
    const correctIndex = Math.floor(Math.random() * availableCountries.length);
    const correctCountry = availableCountries[correctIndex];

    // Remove it from the available pool so it won't repeat as a correct answer
    availableCountries.splice(correctIndex, 1);

    // Pick 3 distractors from the FULL list (excluding the correct one)
    const distractors = countries
        .filter(c => c.code !== correctCountry.code)
        .sort(() => 0.5 - Math.random())
        .slice(0, 3);

    // Combine and shuffle
    const roundOptions = [correctCountry, ...distractors].sort(() => 0.5 - Math.random());

    currentRound = {
        options: roundOptions,
        correct: correctCountry
    };

    renderRound();

    // Speak the name
    speak(correctCountry.name);
}

function renderRound() {
    countryNameElement.textContent = currentRound.correct.name;
    flagsContainer.innerHTML = '';

    // Update speaker button click
    speakBtn.onclick = () => speak(currentRound.correct.name);

    currentRound.options.forEach(country => {
        const btn = document.createElement('button');
        btn.className = 'flag-btn';

        const img = document.createElement('img');
        img.src = `https://flagcdn.com/w320/${country.code}.png`;
        img.alt = `דגל של מדינה`;

        btn.appendChild(img);
        btn.onclick = () => handleGuess(country, btn);

        flagsContainer.appendChild(btn);
    });
}

function handleGuess(selectedCountry, btnElement) {
    if (!isRoundActive) return;

    isRoundActive = false;

    if (selectedCountry.code === currentRound.correct.code) {
        // Correct answer
        playSuccessSound();
        score++;
        updateScore();
        messageElement.textContent = 'כל הכבוד! תשובה נכונה!';
        messageElement.className = 'message success';
        btnElement.style.border = '4px solid #2ecc71';

        setTimeout(nextRound, 800);
    } else {
        // Incorrect answer
        playErrorSound();
        messageElement.textContent = `לא נכון, זוהי ${selectedCountry.name}.`;
        messageElement.className = 'message error';
        btnElement.classList.add('shake');

        // Highlight the correct one
        const buttons = flagsContainer.querySelectorAll('.flag-btn');
        buttons.forEach((b, index) => {
            if (currentRound.options[index].code === currentRound.correct.code) {
                b.style.border = '4px solid #2ecc71';
            }
        });

        // Still advance to keep flow, but maybe slower? 
        // Or should we let them try again? The prompt implies "each turn", usually means move on.
        // Let's stick to moving on but maybe after a slightly longer delay to read the correction.
        setTimeout(nextRound, 1500);
    }
}

function endGame() {
    countryNameElement.textContent = "סיימת את כל המדינות!";
    flagsContainer.innerHTML = '';
    speakBtn.style.display = 'none';
    messageElement.textContent = `ציון סופי: ${score} מתוך ${countries.length}`;
    messageElement.className = 'message success';

    // Add restart button
    const restartBtn = document.createElement('button');
    restartBtn.textContent = "משחק חדש";
    restartBtn.style.padding = "1rem 2rem";
    restartBtn.style.fontSize = "1.5rem";
    restartBtn.style.marginTop = "2rem";
    restartBtn.style.background = "var(--primary-color)";
    restartBtn.style.color = "white";
    restartBtn.style.border = "none";
    restartBtn.style.borderRadius = "10px";
    restartBtn.style.cursor = "pointer";
    restartBtn.onclick = () => {
        speakBtn.style.display = 'flex'; // Restore speaker
        initGame();
    };

    flagsContainer.appendChild(restartBtn);
}


function createBackgroundFlags() {
    const bgContainer = document.getElementById('bg-flags');
    bgContainer.innerHTML = '';

    // Create random flags
    const numFlags = 20;

    for (let i = 0; i < numFlags; i++) {
        const country = countries[Math.floor(Math.random() * countries.length)];
        const img = document.createElement('img');
        img.src = `https://flagcdn.com/w320/${country.code}.png`;
        img.className = 'bg-flag';

        // Random position
        const top = Math.random() * 100;
        const left = Math.random() * 100;
        const size = 60 + Math.random() * 100; // 60px to 160px width
        const rotation = Math.random() * 360;

        img.style.top = `${top}%`;
        img.style.left = `${left}%`;
        img.style.width = `${size}px`;
        img.style.setProperty('--rotation', `${rotation}deg`);

        bgContainer.appendChild(img);
    }
}

// Start the game
createBackgroundFlags();
initGame();
