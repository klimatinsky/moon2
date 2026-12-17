// === Orbit Canvas (вид сверху) ===
const orbitCanvas = document.getElementById('orbitCanvas');
const orbitCtx = orbitCanvas.getContext('2d');

// === Phase Canvas (вид с Земли) ===
const phaseCanvas = document.getElementById('phaseCanvas');
const phaseCtx = phaseCanvas.getContext('2d');

// === Controls ===
const speedControl = document.getElementById('speedControl');
const scaleControl = document.getElementById('scaleControl');
const pauseBtn = document.getElementById('pauseBtn');
const phaseNameEl = document.getElementById('phaseName');
const dayInfoEl = document.getElementById('dayInfo');
const angleInfoEl = document.getElementById('angleInfo');

// === State ===
let angle = 0; // Угол Луны вокруг Земли (в радианах)
let earthAngle = 0; // Угол Земли вокруг Солнца
let speed = 1;
let scale = 1;
let paused = false;
let day = 0;

// === Constants ===
const SUN_X = 300;
const SUN_Y = 300;
const EARTH_ORBIT_RADIUS = 200;
const MOON_ORBIT_RADIUS = 50;
const SUN_RADIUS = 35;
const EARTH_RADIUS = 15;
const MOON_RADIUS = 8;

// === Stars background ===
const stars = [];
for (let i = 0; i < 200; i++) {
    stars.push({
        x: Math.random() * 600,
        y: Math.random() * 600,
        size: Math.random() * 1.5 + 0.5,
        brightness: Math.random()
    });
}

// === Event Listeners ===
speedControl.addEventListener('input', (e) => {
    speed = parseFloat(e.target.value);
});

scaleControl.addEventListener('input', (e) => {
    scale = parseFloat(e.target.value);
});

pauseBtn.addEventListener('click', () => {
    paused = !paused;
    pauseBtn.textContent = paused ? '▶ Продолжить' : '⏸ Пауза';
});

// === Drawing Functions ===

function drawStars(ctx, width, height) {
    stars.forEach(star => {
        const flicker = 0.5 + 0.5 * Math.sin(Date.now() * 0.001 + star.brightness * 10);
        ctx.fillStyle = `rgba(255, 255, 255, ${0.3 + 0.7 * flicker * star.brightness})`;
        ctx.beginPath();
        ctx.arc(star.x, star.y, star.size, 0, Math.PI * 2);
        ctx.fill();
    });
}

function drawSun(ctx, x, y, radius) {
    // Glow
    const gradient = ctx.createRadialGradient(x, y, 0, x, y, radius * 2.5);
    gradient.addColorStop(0, 'rgba(255, 250, 0, 0.8)');
    gradient.addColorStop(0.3, 'rgba(255, 180, 0, 0.4)');
    gradient.addColorStop(0.7, 'rgba(255, 100, 0, 0.1)');
    gradient.addColorStop(1, 'rgba(255, 50, 0, 0)');
    ctx.fillStyle = gradient;
    ctx.beginPath();
    ctx.arc(x, y, radius * 2.5, 0, Math.PI * 2);
    ctx.fill();

    // Sun body
    const bodyGradient = ctx.createRadialGradient(x - 5, y - 5, 0, x, y, radius);
    bodyGradient.addColorStop(0, '#fffbe6');
    bodyGradient.addColorStop(0.5, '#ffd700');
    bodyGradient.addColorStop(1, '#ff8c00');
    ctx.fillStyle = bodyGradient;
    ctx.beginPath();
    ctx.arc(x, y, radius * scale, 0, Math.PI * 2);
    ctx.fill();
}

function drawEarth(ctx, x, y, radius) {
    // Glow
    const glow = ctx.createRadialGradient(x, y, radius, x, y, radius * 2);
    glow.addColorStop(0, 'rgba(74, 144, 217, 0.3)');
    glow.addColorStop(1, 'rgba(74, 144, 217, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(x, y, radius * 2, 0, Math.PI * 2);
    ctx.fill();

    // Earth body
    const bodyGradient = ctx.createRadialGradient(x - 3, y - 3, 0, x, y, radius);
    bodyGradient.addColorStop(0, '#6ab7ff');
    bodyGradient.addColorStop(0.4, '#4a90d9');
    bodyGradient.addColorStop(0.7, '#2d6b3f');
    bodyGradient.addColorStop(1, '#1a4a2a');
    ctx.fillStyle = bodyGradient;
    ctx.beginPath();
    ctx.arc(x, y, radius * scale, 0, Math.PI * 2);
    ctx.fill();

    // Atmosphere
    ctx.strokeStyle = 'rgba(100, 180, 255, 0.4)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(x, y, radius * scale + 2, 0, Math.PI * 2);
    ctx.stroke();
}

function drawMoon(ctx, x, y, radius) {
    const bodyGradient = ctx.createRadialGradient(x - 2, y - 2, 0, x, y, radius);
    bodyGradient.addColorStop(0, '#e8e8e8');
    bodyGradient.addColorStop(0.7, '#b0b0b0');
    bodyGradient.addColorStop(1, '#808080');
    ctx.fillStyle = bodyGradient;
    ctx.beginPath();
    ctx.arc(x, y, radius * scale, 0, Math.PI * 2);
    ctx.fill();

    // Craters
    ctx.fillStyle = 'rgba(100, 100, 100, 0.3)';
    ctx.beginPath();
    ctx.arc(x - 2, y - 1, 2 * scale, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(x + 3, y + 2, 1.5 * scale, 0, Math.PI * 2);
    ctx.fill();
}

function drawOrbit(ctx, centerX, centerY, radius) {
    ctx.strokeStyle = 'rgba(100, 150, 255, 0.2)';
    ctx.lineWidth = 1;
    ctx.setLineDash([5, 5]);
    ctx.beginPath();
    ctx.arc(centerX, centerY, radius * scale, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
}

function drawSunLight(ctx, sunX, sunY, moonX, moonY) {
    // Draw light rays from sun to moon direction
    const dx = moonX - sunX;
    const dy = moonY - sunY;
    const dist = Math.sqrt(dx * dx + dy * dy);
    
    ctx.strokeStyle = 'rgba(255, 255, 100, 0.05)';
    ctx.lineWidth = 1;
    for (let i = -3; i <= 3; i++) {
        const offsetX = i * 20;
        const offsetY = i * 10;
        ctx.beginPath();
        ctx.moveTo(sunX + offsetX, sunY + offsetY);
        ctx.lineTo(moonX, moonY);
        ctx.stroke();
    }
}

// === Main Orbit View ===
function drawOrbitView() {
    const ctx = orbitCtx;
    const w = orbitCanvas.width;
    const h = orbitCanvas.height;

    ctx.clearRect(0, 0, w, h);

    // Background
    ctx.fillStyle = '#050510';
    ctx.fillRect(0, 0, w, h);

    // Stars
    drawStars(ctx, w, h);

    // Earth orbit around Sun
    drawOrbit(ctx, SUN_X, SUN_Y, EARTH_ORBIT_RADIUS);

    // Calculate positions
    const earthX = SUN_X + Math.cos(earthAngle) * EARTH_ORBIT_RADIUS * scale;
    const earthY = SUN_Y + Math.sin(earthAngle) * EARTH_ORBIT_RADIUS * scale;

    // Moon orbit around Earth
    drawOrbit(ctx, earthX, earthY, MOON_ORBIT_RADIUS);

    const moonX = earthX + Math.cos(angle) * MOON_ORBIT_RADIUS * scale;
    const moonY = earthY + Math.sin(angle) * MOON_ORBIT_RADIUS * scale;

    // Draw light direction indicator
    drawSunLight(ctx, SUN_X, SUN_Y, moonX, moonY);

    // Draw bodies
    drawSun(ctx, SUN_X, SUN_Y, SUN_RADIUS);
    drawEarth(ctx, earthX, earthY, EARTH_RADIUS);
    drawMoon(ctx, moonX, moonY, MOON_RADIUS);

    // Labels
    ctx.fillStyle = '#ffd700';
    ctx.font = '12px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Солнце', SUN_X, SUN_Y + SUN_RADIUS * scale + 18);
    
    ctx.fillStyle = '#6ab7ff';
    ctx.fillText('Земля', earthX, earthY + EARTH_RADIUS * scale + 16);
    
    ctx.fillStyle = '#cccccc';
    ctx.fillText('Луна', moonX, moonY - MOON_RADIUS * scale - 8);

    // Direction arrow on moon orbit
    const arrowAngle = angle + 0.2;
    const arrowX = earthX + Math.cos(arrowAngle) * MOON_ORBIT_RADIUS * scale;
    const arrowY = earthY + Math.sin(arrowAngle) * MOON_ORBIT_RADIUS * scale;
    ctx.fillStyle = 'rgba(200, 200, 200, 0.5)';
    ctx.beginPath();
    ctx.moveTo(arrowX, arrowY);
    ctx.lineTo(arrowX - 5 * Math.cos(arrowAngle - 0.5), arrowY - 5 * Math.sin(arrowAngle - 0.5));
    ctx.lineTo(arrowX - 5 * Math.cos(arrowAngle + 0.5), arrowY - 5 * Math.sin(arrowAngle + 0.5));
    ctx.closePath();
    ctx.fill();
}

// === Moon Phase View ===
function drawMoonPhase() {
    const ctx = phaseCtx;
    const w = phaseCanvas.width;
    const h = phaseCanvas.height;
    const cx = w / 2;
    const cy = h / 2;
    const radius = 120;

    ctx.clearRect(0, 0, w, h);

    // Background
    ctx.fillStyle = '#050510';
    ctx.fillRect(0, 0, w, h);

    // Stars
    for (let i = 0; i < 50; i++) {
        const sx = (Math.sin(i * 127.1) * 0.5 + 0.5) * w;
        const sy = (Math.cos(i * 311.7) * 0.5 + 0.5) * h;
        ctx.fillStyle = `rgba(255, 255, 255, ${0.2 + Math.random() * 0.3})`;
        ctx.beginPath();
        ctx.arc(sx, sy, 1, 0, Math.PI * 2);
        ctx.fill();
    }

    // Moon phase calculation
    // angle = 0: новолуние (Луна между Землёй и Солнцем, но справа если солнце слева)
    // Угол 0 = новолуние, PI/2 = первая четверть, PI = полнолуние, 3PI/2 = последняя четверть
    
    // Нормализуем угол в диапазон 0-2PI
    let phaseAngle = angle % (Math.PI * 2);
    if (phaseAngle < 0) phaseAngle += Math.PI * 2;

    // Рисуем тёмную сторону Луны (фон)
    ctx.fillStyle = '#1a1a1a';
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.fill();

    // Рисуем освещённую часть
    // Свет падает справа (от Солнца) когда Луна в новолунии (angle=0)
    // и слева когда полнолуние (angle=PI)
    
    ctx.fillStyle = '#e8e8d0';
    ctx.beginPath();

    // Определяем форму освещённой части
    // Используем два эллипса для создания серпа
    
    const illumination = Math.cos(phaseAngle); // от 1 (полная) до -1 (новая)
    
    if (phaseAngle <= Math.PI) {
        // Растущая Луна (освещена правая часть)
        // Правая половина - всегда освещена (полуокружность)
        ctx.arc(cx, cy, radius, -Math.PI / 2, Math.PI / 2, false);
        // Внутренний эллипс
        const ellipseWidth = Math.abs(illumination) * radius;
        if (illumination >= 0) {
            // Выпуклость вправо (больше половины освещено)
            ctx.ellipse(cx, cy, ellipseWidth, radius, 0, Math.PI / 2, -Math.PI / 2, true);
        } else {
            // Вогнутость (меньше половины освещено)
            ctx.ellipse(cx, cy, ellipseWidth, radius, 0, Math.PI / 2, -Math.PI / 2, false);
        }
    } else {
        // Убывающая Луна (освещена левая часть)
        // Левая половина
        ctx.arc(cx, cy, radius, Math.PI / 2, -Math.PI / 2, false);
        // Внутренний эллипс
        const ellipseWidth = Math.abs(illumination) * radius;
        if (illumination >= 0) {
            // Выпуклость влево (больше половины освещено)
            ctx.ellipse(cx, cy, ellipseWidth, radius, 0, -Math.PI / 2, Math.PI / 2, true);
        } else {
            // Вогнутость (меньше половины освещено)
            ctx.ellipse(cx, cy, ellipseWidth, radius, 0, -Math.PI / 2, Math.PI / 2, false);
        }
    }

    ctx.closePath();
    ctx.fill();

    // Добавляем текстуру кратеров на освещённую часть
    ctx.save();
    ctx.clip();
    ctx.fillStyle = 'rgba(150, 150, 130, 0.3)';
    // Кратеры
    const craters = [
        {x: -30, y: -40, r: 15},
        {x: 40, y: 20, r: 12},
        {x: -10, y: 50, r: 10},
        {x: 25, y: -60, r: 8},
        {x: -50, y: 10, r: 11},
        {x: 60, y: -20, r: 9},
        {x: -20, y: -10, r: 7},
        {x: 10, y: 30, r: 13},
    ];
    craters.forEach(c => {
        ctx.beginPath();
        ctx.arc(cx + c.x, cy + c.y, c.r, 0, Math.PI * 2);
        ctx.fill();
    });
    ctx.restore();

    // Граница Луны
    ctx.strokeStyle = 'rgba(200, 200, 200, 0.3)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.stroke();

    // Подписи направлений
    ctx.fillStyle = 'rgba(150, 180, 255, 0.6)';
    ctx.font = '14px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('← Запад', 60, cy);
    ctx.fillText('Восток →', w - 60, cy);
    ctx.fillText('Солнечный свет →', cx, h - 20);

    // Стрелка направления света
    ctx.strokeStyle = 'rgba(255, 255, 100, 0.3)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(cx - 150, cy);
    ctx.lineTo(cx + 150, cy);
    ctx.stroke();
    // Наконечник стрелки
    ctx.fillStyle = 'rgba(255, 255, 100, 0.3)';
    ctx.beginPath();
    ctx.moveTo(cx + 150, cy);
    ctx.lineTo(cx + 140, cy - 5);
    ctx.lineTo(cx + 140, cy + 5);
    ctx.closePath();
    ctx.fill();

    // Обновляем информацию о фазе
    updatePhaseInfo(phaseAngle);
}

function updatePhaseInfo(phaseAngle) {
    const degrees = Math.round((phaseAngle * 180) / Math.PI);
    dayInfoEl.textContent = `День: ${Math.round(day)}`;
    angleInfoEl.textContent = `Угол: ${degrees}°`;

    let phaseName = '';
    let phaseEmoji = '';

    if (degrees < 22.5 || degrees >= 337.5) {
        phaseName = 'Новолуние';
        phaseEmoji = '🌑';
    } else if (degrees < 67.5) {
        phaseName = 'Растущий серп';
        phaseEmoji = '🌒';
    } else if (degrees < 112.5) {
        phaseName = 'Первая четверть';
        phaseEmoji = '🌓';
    } else if (degrees < 157.5) {
        phaseName = 'Растущая Луна';
        phaseEmoji = '🌔';
    } else if (degrees < 202.5) {
        phaseName = 'Полнолуние';
        phaseEmoji = '🌕';
    } else if (degrees < 247.5) {
        phaseName = 'Убывающая Луна';
        phaseEmoji = '🌖';
    } else if (degrees < 292.5) {
        phaseName = 'Последняя четверть';
        phaseEmoji = '🌗';
    } else {
        phaseName = 'Убывающий серп';
        phaseEmoji = '🌘';
    }

    phaseNameEl.textContent = `${phaseEmoji} ${phaseName}`;
}

// === Animation Loop ===
function animate() {
    if (!paused) {
        // Луна делает оборот за ~27.3 дня, Земля за ~365 дней
        // Для наглядности ускоряем
        const moonSpeed = 0.02 * speed;
        const earthSpeed = moonSpeed / 13.37; // соотношение периодов

        angle += moonSpeed;
        earthAngle += earthSpeed;
        day += moonSpeed / (Math.PI * 2) * 27.3;
    }

    drawOrbitView();
    drawMoonPhase();

    requestAnimationFrame(animate);
}

// Start animation
animate();
