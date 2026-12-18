// === Single Canvas ===
const canvas = document.getElementById('mainCanvas');
const ctx = canvas.getContext('2d');

// === Controls ===
const speedControl = document.getElementById('speedControl');
const scaleControl = document.getElementById('scaleControl');
const pauseBtn = document.getElementById('pauseBtn');

// === State ===
let angle = 0;       // Moon angle around Earth (radians)
let earthAngle = 0;  // Earth angle around Sun
let speed = 1;
let scale = 1;
let paused = false;
let day = 0;

// === Layout Constants ===
const W = canvas.width;
const H = canvas.height;

// Solar system area (left portion)
const SUN_X = 280;
const SUN_Y = 310;
const EARTH_ORBIT_RADIUS = 200;
const MOON_ORBIT_RADIUS = 50;
const SUN_RADIUS = 32;
const EARTH_RADIUS = 14;
const MOON_RADIUS = 7;

// Moon phase inset (bottom-right corner)
const INSET_X = W - 170;
const INSET_Y = H - 175;
const INSET_W = 155;
const INSET_H = 160;
const MOON_PHASE_RADIUS = 45;
const MOON_PHASE_CX = INSET_X + INSET_W / 2;
const MOON_PHASE_CY = INSET_Y + 70;

// === Stars ===
const stars = [];
for (let i = 0; i < 300; i++) {
    stars.push({
        x: Math.random() * W,
        y: Math.random() * H,
        size: Math.random() * 1.5 + 0.3,
        brightness: Math.random(),
        twinkleSpeed: Math.random() * 2 + 0.5
    });
}

// === Event Listeners ===
speedControl.addEventListener('input', (e) => { speed = parseFloat(e.target.value); });
scaleControl.addEventListener('input', (e) => { scale = parseFloat(e.target.value); });
pauseBtn.addEventListener('click', () => {
    paused = !paused;
    pauseBtn.textContent = paused ? '▶ Продолжить' : '⏸ Пауза';
});

// === Drawing Helpers ===

function drawStars() {
    const t = Date.now() * 0.001;
    stars.forEach(star => {
        const flicker = 0.5 + 0.5 * Math.sin(t * star.twinkleSpeed + star.brightness * 10);
        ctx.fillStyle = `rgba(255, 255, 255, ${0.2 + 0.6 * flicker * star.brightness})`;
        ctx.beginPath();
        ctx.arc(star.x, star.y, star.size, 0, Math.PI * 2);
        ctx.fill();
    });
}

function drawSun(x, y, radius) {
    // Outer glow
    const glow = ctx.createRadialGradient(x, y, 0, x, y, radius * 3);
    glow.addColorStop(0, 'rgba(255, 250, 0, 0.6)');
    glow.addColorStop(0.3, 'rgba(255, 180, 0, 0.25)');
    glow.addColorStop(0.7, 'rgba(255, 100, 0, 0.05)');
    glow.addColorStop(1, 'rgba(255, 50, 0, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(x, y, radius * 3, 0, Math.PI * 2);
    ctx.fill();

    // Body
    const body = ctx.createRadialGradient(x - 4, y - 4, 0, x, y, radius);
    body.addColorStop(0, '#fffbe6');
    body.addColorStop(0.5, '#ffd700');
    body.addColorStop(1, '#ff8c00');
    ctx.fillStyle = body;
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fill();
}

function drawEarth(x, y, radius) {
    // Glow
    const glow = ctx.createRadialGradient(x, y, radius, x, y, radius * 2.2);
    glow.addColorStop(0, 'rgba(74, 144, 217, 0.25)');
    glow.addColorStop(1, 'rgba(74, 144, 217, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(x, y, radius * 2.2, 0, Math.PI * 2);
    ctx.fill();

    // Body
    const body = ctx.createRadialGradient(x - 3, y - 3, 0, x, y, radius);
    body.addColorStop(0, '#6ab7ff');
    body.addColorStop(0.4, '#4a90d9');
    body.addColorStop(0.7, '#2d6b3f');
    body.addColorStop(1, '#1a4a2a');
    ctx.fillStyle = body;
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fill();

    // Atmosphere
    ctx.strokeStyle = 'rgba(100, 180, 255, 0.35)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(x, y, radius + 2, 0, Math.PI * 2);
    ctx.stroke();
}

function drawMoon(x, y, radius) {
    const body = ctx.createRadialGradient(x - 2, y - 2, 0, x, y, radius);
    body.addColorStop(0, '#e8e8e8');
    body.addColorStop(0.7, '#b0b0b0');
    body.addColorStop(1, '#808080');
    ctx.fillStyle = body;
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fill();

    // Craters
    ctx.fillStyle = 'rgba(100, 100, 100, 0.3)';
    ctx.beginPath();
    ctx.arc(x - 2, y - 1, 1.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(x + 2, y + 2, 1.3, 0, Math.PI * 2);
    ctx.fill();
}

function drawOrbit(centerX, centerY, radius) {
    ctx.strokeStyle = 'rgba(100, 150, 255, 0.15)';
    ctx.lineWidth = 1;
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.arc(centerX, centerY, radius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
}

// === Moon Phase Drawing (inset) ===
function drawMoonPhaseInset(phaseAngle) {
    // Inset background panel
    ctx.fillStyle = 'rgba(10, 10, 30, 0.85)';
    ctx.strokeStyle = 'rgba(100, 150, 255, 0.5)';
    ctx.lineWidth = 1.5;
    roundRect(ctx, INSET_X, INSET_Y, INSET_W, INSET_H, 10);
    ctx.fill();
    ctx.stroke();

    // Title
    ctx.fillStyle = '#a0c0ff';
    ctx.font = 'bold 11px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Фазы Луны', MOON_PHASE_CX, INSET_Y + 16);

    // Dark circle (unlit side)
    ctx.fillStyle = '#1a1a1a';
    ctx.beginPath();
    ctx.arc(MOON_PHASE_CX, MOON_PHASE_CY, MOON_PHASE_RADIUS, 0, Math.PI * 2);
    ctx.fill();

    // Illuminated part
    const illumination = Math.cos(phaseAngle);

    ctx.fillStyle = '#e8e8d0';
    ctx.beginPath();

    if (phaseAngle <= Math.PI) {
        // Waxing — right side lit
        ctx.arc(MOON_PHASE_CX, MOON_PHASE_CY, MOON_PHASE_RADIUS, -Math.PI / 2, Math.PI / 2, false);
        const ew = Math.abs(illumination) * MOON_PHASE_RADIUS;
        if (illumination >= 0) {
            ctx.ellipse(MOON_PHASE_CX, MOON_PHASE_CY, ew, MOON_PHASE_RADIUS, 0, Math.PI / 2, -Math.PI / 2, true);
        } else {
            ctx.ellipse(MOON_PHASE_CX, MOON_PHASE_CY, ew, MOON_PHASE_RADIUS, 0, Math.PI / 2, -Math.PI / 2, false);
        }
    } else {
        // Waning — left side lit
        ctx.arc(MOON_PHASE_CX, MOON_PHASE_CY, MOON_PHASE_RADIUS, Math.PI / 2, -Math.PI / 2, false);
        const ew = Math.abs(illumination) * MOON_PHASE_RADIUS;
        if (illumination >= 0) {
            ctx.ellipse(MOON_PHASE_CX, MOON_PHASE_CY, ew, MOON_PHASE_RADIUS, 0, -Math.PI / 2, Math.PI / 2, true);
        } else {
            ctx.ellipse(MOON_PHASE_CX, MOON_PHASE_CY, ew, MOON_PHASE_RADIUS, 0, -Math.PI / 2, Math.PI / 2, false);
        }
    }
    ctx.closePath();
    ctx.fill();

    // Craters on lit part
    ctx.save();
    ctx.clip();
    ctx.fillStyle = 'rgba(150, 150, 130, 0.25)';
    const craters = [
        { x: -12, y: -16, r: 6 }, { x: 16, y: 8, r: 5 },
        { x: -4, y: 20, r: 4 }, { x: 10, y: -24, r: 3 },
        { x: -20, y: 4, r: 4.5 }, { x: 24, y: -8, r: 3.5 },
        { x: -8, y: -4, r: 3 }, { x: 4, y: 12, r: 5 },
    ];
    craters.forEach(c => {
        ctx.beginPath();
        ctx.arc(MOON_PHASE_CX + c.x, MOON_PHASE_CY + c.y, c.r, 0, Math.PI * 2);
        ctx.fill();
    });
    ctx.restore();

    // Border
    ctx.strokeStyle = 'rgba(200, 200, 200, 0.25)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(MOON_PHASE_CX, MOON_PHASE_CY, MOON_PHASE_RADIUS, 0, Math.PI * 2);
    ctx.stroke();

    // Light direction arrow
    ctx.strokeStyle = 'rgba(255, 255, 100, 0.25)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(MOON_PHASE_CX - 55, MOON_PHASE_CY);
    ctx.lineTo(MOON_PHASE_CX + 55, MOON_PHASE_CY);
    ctx.stroke();
    ctx.fillStyle = 'rgba(255, 255, 100, 0.25)';
    ctx.beginPath();
    ctx.moveTo(MOON_PHASE_CX + 55, MOON_PHASE_CY);
    ctx.lineTo(MOON_PHASE_CX + 49, MOON_PHASE_CY - 3);
    ctx.lineTo(MOON_PHASE_CX + 49, MOON_PHASE_CY + 3);
    ctx.closePath();
    ctx.fill();

    // Phase name and info
    const degrees = Math.round((phaseAngle * 180) / Math.PI);
    let phaseName, phaseEmoji;

    if (degrees < 22.5 || degrees >= 337.5) { phaseName = 'Новолуние'; phaseEmoji = '🌑'; }
    else if (degrees < 67.5) { phaseName = 'Растущий серп'; phaseEmoji = '🌒'; }
    else if (degrees < 112.5) { phaseName = 'Первая четверть'; phaseEmoji = '🌓'; }
    else if (degrees < 157.5) { phaseName = 'Растущая Луна'; phaseEmoji = '🌔'; }
    else if (degrees < 202.5) { phaseName = 'Полнолуние'; phaseEmoji = '🌕'; }
    else if (degrees < 247.5) { phaseName = 'Убывающая Луна'; phaseEmoji = '🌖'; }
    else if (degrees < 292.5) { phaseName = 'Последняя четверть'; phaseEmoji = '🌗'; }
    else { phaseName = 'Убывающий серп'; phaseEmoji = '🌘'; }

    ctx.fillStyle = '#ffd700';
    ctx.font = 'bold 12px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`${phaseEmoji} ${phaseName}`, MOON_PHASE_CX, MOON_PHASE_CY + MOON_PHASE_RADIUS + 20);

    ctx.fillStyle = '#8899cc';
    ctx.font = '10px sans-serif';
    ctx.fillText(`День: ${Math.round(day)}  |  Угол: ${degrees}°`, MOON_PHASE_CX, MOON_PHASE_CY + MOON_PHASE_RADIUS + 36);
}

function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
}

// === Main Draw ===
function draw() {
    ctx.clearRect(0, 0, W, H);

    // Background
    ctx.fillStyle = '#050510';
    ctx.fillRect(0, 0, W, H);

    // Stars
    drawStars();

    // Earth orbit around Sun
    drawOrbit(SUN_X, SUN_Y, EARTH_ORBIT_RADIUS * scale);

    // Positions
    const earthX = SUN_X + Math.cos(earthAngle) * EARTH_ORBIT_RADIUS * scale;
    const earthY = SUN_Y + Math.sin(earthAngle) * EARTH_ORBIT_RADIUS * scale;

    // Moon orbit around Earth
    drawOrbit(earthX, earthY, MOON_ORBIT_RADIUS * scale);

    const moonX = earthX + Math.cos(angle) * MOON_ORBIT_RADIUS * scale;
    const moonY = earthY + Math.sin(angle) * MOON_ORBIT_RADIUS * scale;

    // Sun light rays (subtle)
    ctx.strokeStyle = 'rgba(255, 255, 100, 0.03)';
    ctx.lineWidth = 1;
    for (let i = -4; i <= 4; i++) {
        ctx.beginPath();
        ctx.moveTo(SUN_X + i * 15, SUN_Y + i * 8);
        ctx.lineTo(moonX, moonY);
        ctx.stroke();
    }

    // Draw bodies
    drawSun(SUN_X, SUN_Y, SUN_RADIUS);
    drawEarth(earthX, earthY, EARTH_RADIUS);
    drawMoon(moonX, moonY, MOON_RADIUS);

    // Labels
    ctx.font = '11px sans-serif';
    ctx.textAlign = 'center';

    ctx.fillStyle = '#ffd700';
    ctx.fillText('Солнце', SUN_X, SUN_Y + SUN_RADIUS + 16);

    ctx.fillStyle = '#6ab7ff';
    ctx.fillText('Земля', earthX, earthY + EARTH_RADIUS + 14);

    ctx.fillStyle = '#cccccc';
    ctx.fillText('Луна', moonX, moonY - MOON_RADIUS - 6);

    // Direction arrow on moon orbit
    const arrowAngle = angle + 0.3;
    const arrowX = earthX + Math.cos(arrowAngle) * MOON_ORBIT_RADIUS * scale;
    const arrowY = earthY + Math.sin(arrowAngle) * MOON_ORBIT_RADIUS * scale;
    ctx.fillStyle = 'rgba(200, 200, 200, 0.4)';
    ctx.beginPath();
    ctx.moveTo(arrowX, arrowY);
    ctx.lineTo(arrowX - 5 * Math.cos(arrowAngle - 0.5), arrowY - 5 * Math.sin(arrowAngle - 0.5));
    ctx.lineTo(arrowX - 5 * Math.cos(arrowAngle + 0.5), arrowY - 5 * Math.sin(arrowAngle + 0.5));
    ctx.closePath();
    ctx.fill();

    // Title for main view
    ctx.fillStyle = 'rgba(160, 192, 255, 0.5)';
    ctx.font = '12px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('Вид сверху: Солнечная система', 15, 22);

    // Moon phase inset in bottom-right corner
    let phaseAngle = angle % (Math.PI * 2);
    if (phaseAngle < 0) phaseAngle += Math.PI * 2;
    drawMoonPhaseInset(phaseAngle);
}

// === Animation Loop ===
function animate() {
    if (!paused) {
        const moonSpeed = 0.02 * speed;
        const earthSpeed = moonSpeed / 13.37;

        angle += moonSpeed;
        earthAngle += earthSpeed;
        day += moonSpeed / (Math.PI * 2) * 27.3;
    }

    draw();
    requestAnimationFrame(animate);
}

animate();
