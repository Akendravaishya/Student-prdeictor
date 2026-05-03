/* =============================================
   GradeScope — Student Performance Predictor
   script.js
   ============================================= */

// ── Default Values ──────────────────────────────────────────────────────────
const DEFAULTS = {
  study:  15,
  attend: 80,
  assign: 85,
  prev:   70,
  sleep:  7,
  stress: 4,
  part:   6,
  extra:  3,
};

// ── Input Configuration ──────────────────────────────────────────────────────
const INPUTS = [
  { id: 'study',  valId: 'studyVal',  format: v => v + 'h'     },
  { id: 'attend', valId: 'attendVal', format: v => v + '%'     },
  { id: 'assign', valId: 'assignVal', format: v => v + '%'     },
  { id: 'prev',   valId: 'prevVal',   format: v => v           },
  { id: 'sleep',  valId: 'sleepVal',  format: v => v + 'h'     },
  { id: 'stress', valId: 'stressVal', format: v => v + '/10'   },
  { id: 'part',   valId: 'partVal',   format: v => v + '/10'   },
  { id: 'extra',  valId: 'extraVal',  format: v => v + '/10'   },
];

// ── Chart Instance ────────────────────────────────────────────────────────────
let factorChart = null;

// ── Prediction Engine ─────────────────────────────────────────────────────────
function getValues() {
  return {
    study:  parseFloat(document.getElementById('study').value),
    attend: parseFloat(document.getElementById('attend').value),
    assign: parseFloat(document.getElementById('assign').value),
    prev:   parseFloat(document.getElementById('prev').value),
    sleep:  parseFloat(document.getElementById('sleep').value),
    stress: parseFloat(document.getElementById('stress').value),
    part:   parseFloat(document.getElementById('part').value),
    extra:  parseFloat(document.getElementById('extra').value),
  };
}

function computeFactorScores(v) {
  // Normalize each input to a 0–100 contribution score
  const studyScore  = Math.min(100, (v.study / 30) * 100);
  const attendScore = v.attend;
  const assignScore = v.assign;
  const prevScore   = v.prev;

  // Wellbeing composite (sleep, stress, participation, extra-curricular balance)
  const sleepScore  = Math.min(100, ((v.sleep - 3) / 7) * 100);
  const stressScore = ((10 - v.stress) / 9) * 100;
  const partScore   = (v.part / 10) * 100;
  const extraScore  = ((10 - Math.min(v.extra, 8)) / 10) * 100;
  const wellbeing   = (sleepScore * 0.4) + (stressScore * 0.35) + (partScore * 0.15) + (extraScore * 0.10);

  return {
    study:     Math.round(studyScore),
    attend:    Math.round(attendScore),
    assign:    Math.round(assignScore),
    prev:      Math.round(prevScore),
    wellbeing: Math.round(wellbeing),
  };
}

function computeFinalScore(factors) {
  const weights = { study: 0.25, attend: 0.20, assign: 0.20, prev: 0.25, wellbeing: 0.10 };
  const raw = (factors.study     * weights.study)
            + (factors.attend    * weights.attend)
            + (factors.assign    * weights.assign)
            + (factors.prev      * weights.prev)
            + (factors.wellbeing * weights.wellbeing);
  return Math.round(Math.min(100, Math.max(0, raw)));
}

function getGrade(score) {
  if (score >= 90) return 'A';
  if (score >= 80) return 'B';
  if (score >= 70) return 'C';
  if (score >= 60) return 'D';
  return 'F';
}

function getPercentile(score) {
  if (score >= 95) return '99th';
  if (score >= 90) return '93rd';
  if (score >= 85) return '84th';
  if (score >= 80) return '73rd';
  if (score >= 75) return '62nd';
  if (score >= 70) return '48th';
  if (score >= 65) return '35th';
  if (score >= 60) return '22nd';
  return '10th';
}

function getRisk(score) {
  if (score >= 80) return { label: 'Low',      cls: 'risk-low'  };
  if (score >= 70) return { label: 'Moderate', cls: 'risk-mod'  };
  if (score >= 60) return { label: 'High',     cls: 'risk-high' };
  return              { label: 'Critical',  cls: 'risk-crit' };
}

function getMeterLabel(score) {
  if (score >= 90) return 'Excellent';
  if (score >= 80) return 'Good';
  if (score >= 70) return 'Average';
  if (score >= 60) return 'Below average';
  return 'At risk';
}

// ── Tips Engine ───────────────────────────────────────────────────────────────
function buildTips(v, factors) {
  const tips = [];

  if (v.study < 10) {
    tips.push({ type: 'danger', icon: '📖', title: 'Increase study time', text: 'Under 10 hours/week is insufficient for most courses. Target 20–25 hours to see a significant grade improvement.' });
  } else if (v.study < 20) {
    tips.push({ type: 'warn', icon: '📖', title: 'Study more consistently', text: 'Pushing beyond 20 hours/week with focused, distraction-free sessions can lift you by a full grade boundary.' });
  }

  if (v.attend < 75) {
    tips.push({ type: 'danger', icon: '🏫', title: 'Critical attendance issue', text: 'Below 75% attendance is the strongest predictor of failing. Prioritize being present — you cannot learn what you miss.' });
  } else if (v.attend < 90) {
    tips.push({ type: 'warn', icon: '🏫', title: 'Improve your attendance', text: 'Getting attendance above 90% noticeably improves understanding and keeps you in the loop on assessments.' });
  }

  if (v.assign < 80) {
    tips.push({ type: 'danger', icon: '📝', title: 'Complete missing assignments', text: 'Assignment completion below 80% is costing you easy marks. Aim for 95%+ — every submission counts.' });
  } else if (v.assign < 95) {
    tips.push({ type: 'info', icon: '📝', title: 'Almost there on assignments', text: 'You\'re doing well — pushing to 95–100% completion could be the difference between grade boundaries.' });
  }

  if (v.prev < 60) {
    tips.push({ type: 'danger', icon: '📊', title: 'Review past exam performance', text: 'A previous average under 60 suggests gaps in understanding. Meet your teacher or tutor to identify weak areas early.' });
  }

  if (v.sleep < 6) {
    tips.push({ type: 'danger', icon: '💤', title: 'Sleep deprivation hurts memory', text: 'Under 6 hours of sleep severely impairs recall and concentration. Target 7–9 hours — it\'s one of the highest-leverage changes you can make.' });
  } else if (v.sleep < 7) {
    tips.push({ type: 'warn', icon: '💤', title: 'Slightly low on sleep', text: 'Add 30–60 more minutes per night. Even small sleep improvements compound over weeks into better focus and retention.' });
  }

  if (v.stress > 7) {
    tips.push({ type: 'danger', icon: '🧘', title: 'Manage high stress levels', text: 'Chronic high stress impairs concentration and memory consolidation. Consider time-blocking, exercise, journaling, or speaking with a counsellor.' });
  } else if (v.stress > 5) {
    tips.push({ type: 'warn', icon: '🧘', title: 'Moderate stress detected', text: 'Try a short daily mindfulness or breathing routine. Even 10 minutes can reduce cortisol and improve study focus.' });
  }

  if (v.part < 4) {
    tips.push({ type: 'info', icon: '✋', title: 'Participate more in class', text: 'Active participation forces active recall — the most effective learning technique. Ask questions, answer prompts, join discussions.' });
  }

  if (v.extra > 7) {
    tips.push({ type: 'warn', icon: '⚖️', title: 'Extra-curricular overload', text: 'Very high extra-curricular commitment can crowd out study time and recovery. Consider temporarily scaling back during exam periods.' });
  }

  if (tips.length === 0) {
    tips.push({ type: 'good', icon: '⭐', title: 'You\'re on a great track!', text: 'Your academic habits look strong. Maintain consistency — results compound over weeks. Keep attendance high and stay rested.' });
  }

  return tips;
}

// ── DOM Update ────────────────────────────────────────────────────────────────
function updateResults(score, grade, pct, risk, factors, tips) {
  document.getElementById('scoreDisplay').textContent = score;
  document.getElementById('gradeDisplay').textContent = grade;
  document.getElementById('gradeDisplay').style.color = gradeColor(grade);
  document.getElementById('pctDisplay').textContent   = pct;

  const riskEl = document.getElementById('riskDisplay');
  riskEl.textContent  = risk.label;
  riskEl.className    = 'score-value risk-val ' + risk.cls;

  const meterFill  = document.getElementById('meterFill');
  const meterLabel = document.getElementById('meterLabel');
  const meterBar   = document.getElementById('meterBar');
  meterFill.style.width = score + '%';
  meterLabel.textContent = getMeterLabel(score);
  meterBar.setAttribute('aria-valuenow', score);

  updateChart(factors);

  const list = document.getElementById('tipsList');
  list.innerHTML = '';
  tips.forEach(tip => {
    const li = document.createElement('li');
    li.className = 'tip-item tip-' + tip.type;
    li.innerHTML = `
      <span class="tip-icon" aria-hidden="true">${tip.icon}</span>
      <div class="tip-text"><strong>${tip.title}:</strong> ${tip.text}</div>
    `;
    list.appendChild(li);
  });
}

function gradeColor(grade) {
  const map = { A: '#34d399', B: '#60a5fa', C: '#fbbf24', D: '#fb923c', F: '#f87171' };
  return map[grade] || '#e8eaf0';
}

// ── Chart.js Setup ────────────────────────────────────────────────────────────
function initChart() {
  const ctx = document.getElementById('factorChart').getContext('2d');
  factorChart = new Chart(ctx, {
    type: 'bar',
    data: {
      labels: ['Study habits', 'Attendance', 'Assignments', 'Prior score', 'Wellbeing'],
      datasets: [{
        label: 'Score (out of 100)',
        data: [0, 0, 0, 0, 0],
        backgroundColor: [
          'rgba(52,211,153,0.75)',
          'rgba(96,165,250,0.75)',
          'rgba(167,139,250,0.75)',
          'rgba(251,191,36,0.75)',
          'rgba(251,146,60,0.75)',
        ],
        borderColor: [
          '#34d399', '#60a5fa', '#a78bfa', '#fbbf24', '#fb923c',
        ],
        borderWidth: 1.5,
        borderRadius: 6,
        borderSkipped: false,
      }],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      animation: { duration: 400, easing: 'easeOutQuart' },
      plugins: {
        legend: { display: false },
        tooltip: {
          callbacks: {
            label: ctx => ' Score: ' + ctx.parsed.y + ' / 100',
          },
          backgroundColor: '#181c27',
          borderColor: 'rgba(255,255,255,0.1)',
          borderWidth: 1,
          titleColor: '#e8eaf0',
          bodyColor: '#9199b0',
          padding: 10,
        },
      },
      scales: {
        x: {
          ticks: { color: '#5c637a', font: { family: "'DM Sans', sans-serif", size: 11 }, autoSkip: false },
          grid:  { color: 'rgba(255,255,255,0.04)' },
          border: { color: 'rgba(255,255,255,0.06)' },
        },
        y: {
          min: 0,
          max: 100,
          ticks: { color: '#5c637a', font: { family: "'DM Mono', monospace", size: 11 }, stepSize: 25 },
          grid:  { color: 'rgba(255,255,255,0.04)' },
          border: { color: 'rgba(255,255,255,0.06)' },
        },
      },
    },
  });
}

function updateChart(factors) {
  if (!factorChart) return;
  factorChart.data.datasets[0].data = [
    factors.study,
    factors.attend,
    factors.assign,
    factors.prev,
    factors.wellbeing,
  ];
  factorChart.update('active');
}

// ── Slider Track Fill ─────────────────────────────────────────────────────────
function updateSliderFill(input) {
  const min = parseFloat(input.min);
  const max = parseFloat(input.max);
  const val = parseFloat(input.value);
  const pct = ((val - min) / (max - min)) * 100;
  input.style.background = `linear-gradient(to right, #6c8ef7 ${pct}%, #1f2433 ${pct}%)`;
}

// ── Main Compute & Render ─────────────────────────────────────────────────────
function compute() {
  const v       = getValues();
  const factors = computeFactorScores(v);
  const score   = computeFinalScore(factors);
  const grade   = getGrade(score);
  const pct     = getPercentile(score);
  const risk    = getRisk(score);
  const tips    = buildTips(v, factors);
  updateResults(score, grade, pct, risk, factors, tips);
}

// ── Event Listeners ───────────────────────────────────────────────────────────
function attachListeners() {
  INPUTS.forEach(({ id, valId, format }) => {
    const input  = document.getElementById(id);
    const output = document.getElementById(valId);

    const refresh = () => {
      output.textContent = format(input.value);
      updateSliderFill(input);
      compute();
    };

    input.addEventListener('input', refresh);
    output.textContent = format(input.value);
    updateSliderFill(input);
  });

  document.getElementById('resetBtn').addEventListener('click', () => {
    INPUTS.forEach(({ id, valId, format }) => {
      const input  = document.getElementById(id);
      const output = document.getElementById(valId);
      input.value         = DEFAULTS[id];
      output.textContent  = format(DEFAULTS[id]);
      updateSliderFill(input);
    });
    compute();
  });
}

// ── Init ──────────────────────────────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
  const tryInit = () => {
    if (typeof Chart !== 'undefined') {
      initChart();
      attachListeners();
      compute();
    } else {
      setTimeout(tryInit, 50);
    }
  };
  tryInit();
});
