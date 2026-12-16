/* Faculty: quiz attempt review with auto-grade + manual override */
async function viewFacultyQuiz(quizId) {
  shell('faculty', '#/faculty/quiz-management', [{ label: 'Quiz Management', href: '#/faculty/quiz-management' }, { label: 'Review Attempts' }]);
  const view = document.getElementById('view');
  view.innerHTML = `<div class="loading-page"><div><div class="spinner"></div></div></div>`;
  const { attempts } = await API.get(`/api/quizzes/${quizId}/attempts`);
  const quiz = attempts.length ? attempts[0].quiz : null;

  view.innerHTML = `
    <a class="btn btn-ghost btn-sm mb16" href="#/faculty/quiz-management" style="padding-left:0">${icon('arrow-left', 15)} Back</a>
    <div class="page-head">
      <div><h1>${esc(quiz?.title || 'Quiz Attempts')}</h1>
      <div class="page-sub">${attempts.filter(a => a.completedAt).length} attempt(s) · auto-graded with manual override</div></div>
    </div>
    <div class="card table-wrap"><table class="table">
      <thead><tr><th>Student</th><th>Completed</th><th>Time taken</th><th>Auto Score</th><th>Final</th><th></th></tr></thead>
      <tbody>${attempts.length ? attempts.map(a => {
        const pct = pctOf(a.effectiveScore ?? a.score, a.maxScore);
        return `<tr>
          <td><div class="flex">${avatarHtml(a.student || { name: '?' }, 'sm')}
            <div><div class="cell-title">${esc(a.student?.name || '')}</div><div class="cell-sub">${esc(a.student?.email || '')}</div></div></div></td>
          <td class="text-3">${timeAgo(a.completedAt)}</td>
          <td>${Math.floor(a.timeTaken / 60)}m ${a.timeTaken % 60}s</td>
          <td>${a.score}/${a.maxScore}</td>
          <td>${badge(pct + '%', pct >= 70 ? 'success' : pct >= 40 ? 'warning' : 'danger')}
            ${a.overrideScore != null ? `<div class="small mt8" style="color:var(--warning)">override: ${a.overrideScore}${a.overrideNote ? ' · ' + esc(a.overrideNote) : ''}</div>` : ''}</td>
          <td><div class="row-actions">
            <button class="btn btn-secondary btn-sm" onclick="location.hash='#/student/result/${a._id}'">Review</button>
            <button class="btn btn-primary btn-sm" data-override="${a._id}" data-max="${a.maxScore}" data-cur="${a.effectiveScore ?? a.score}">Override</button>
          </div></td>
        </tr>`;
      }).join('') : '<tr><td colspan="6" class="text-3">No attempts yet</td></tr>'}</tbody>
    </table></div>`;

  view.querySelectorAll('[data-override]').forEach(btn => {
    btn.onclick = () => {
      const m = modal(`
        <div class="modal-head"><h3>Manual Grade Override</h3><button class="x" data-x>${icon('x', 18)}</button></div>
        <div class="modal-body">
          ${alertBox('info', 'Auto-graded score: <b>' + btn.dataset.cur + '</b> / ' + btn.dataset.max + '. Use this for subjective re-evaluation.')}
          <form id="ovForm" novalidate>
            <div class="field"><label>Final score (0 – ${btn.dataset.max}) <span class="req">*</span></label>
              <input class="input" type="number" name="overrideScore" min="0" max="${btn.dataset.max}" step="0.5" required value="${btn.dataset.cur}"/>
              <div class="field-error" id="ovErr" hidden></div></div>
            <div class="field"><label>Note (optional)</label><input class="input" name="overrideNote" placeholder="Reason for override…"/></div>
          </form>
        </div>
        <div class="modal-foot">
          <button class="btn btn-secondary" data-cancel>Cancel</button>
          <button class="btn btn-primary" data-save>${icon('check-circle', 15)} Apply override</button>
        </div>`);
      m.querySelector('[data-x]').onclick = () => closeModal(m);
      m.querySelector('[data-cancel]').onclick = () => closeModal(m);
      m.querySelector('[data-save]').onclick = async () => {
        const f = new FormData(m.querySelector('#ovForm'));
        const val = Number(f.get('overrideScore'));
        const errEl = m.querySelector('#ovErr');
        if (isNaN(val) || val < 0 || val > Number(btn.dataset.max)) {
          errEl.textContent = `Score must be between 0 and ${btn.dataset.max}`; errEl.hidden = false; return;
        }
        try {
          await API.patch(`/api/attempts/${btn.dataset.override}/override`, { overrideScore: val, overrideNote: f.get('overrideNote') });
          closeModal(m); toast('Grade overridden ✓', 'success');
          viewFacultyQuiz(quizId);
        } catch (err) { toast(err.message, 'error'); }
      };
    };
  });
}
