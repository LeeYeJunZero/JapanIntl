const form = document.querySelector('[data-inquiry]');
const draft = form.querySelector('[data-draft]');
const status = form.querySelector('[data-inquiry-status]');
const labels = {current:'현재 학년', school:'희망 학교', grade:'희망 지원 학년', intake:'입학 시기', english:'영어 학습 경험', goal:'상담 주제', question:'궁금한 점'};
const params = new URLSearchParams(location.search);
for (const name of Object.keys(labels)) {
  const field = form.elements.namedItem(name);
  const value = params.get(name);
  if (value) field.value = value.slice(0, field.maxLength > 0 ? field.maxLength : 150);
}
function update() {
  const lines = Object.entries(labels).map(([name, label]) => `${label}: ${form.elements.namedItem(name).value.trim() || '상담 시 확인'}`);
  draft.value = ['재팬 인터스쿨 과외 상담 문의', ...lines].join('\n');
  const isiOS = /iPad|iPhone|iPod/.test(navigator.userAgent);
  form.querySelector('[data-sms]').href = `sms:${form.dataset.phone}${isiOS ? '&' : '?'}body=${encodeURIComponent(draft.value)}`;
  status.textContent = '';
}
form.addEventListener('input', update);
const API = 'https://firstteacher-api.firstteacher-api.workers.dev';
form.addEventListener('submit', async event => {
  event.preventDefault();
  const v = name => form.elements.namedItem(name).value.trim();
  const btn = form.querySelector('[data-send]');
  btn.disabled = true;
  status.textContent = '보내는 중…';
  try {
    const res = await fetch(API + '/api/inquiry', {
      method: 'POST', headers: {'Content-Type': 'application/json'},
      body: JSON.stringify({name: v('name'), phone: v('phone'), grade: v('grade'), subject: v('goal') || '일본 국제학교 상담',
        school: v('school'), agree: form.elements.namedItem('agree').checked, website: v('website'),
        message: '유입: 월드스쿨 일본 국제학교 ' + location.pathname + '\n' + draft.value})
    });
    const j = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(j.error || '전송에 실패했습니다.');
    status.textContent = '상담 신청이 접수되었습니다. 확인 후 연락드리겠습니다.';
  } catch (err) {
    status.textContent = `${err.message} 계속 안 되면 문자 문의 버튼을 이용해 주세요.`;
  } finally {
    btn.disabled = false;
  }
});
form.querySelector('[data-copy]').addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(draft.value);
    status.textContent = '복사했습니다. 문자 앱에 붙여 넣어 보내 주세요.';
  } catch {
    draft.focus();
    draft.select();
    status.textContent = '문의 내용을 선택했습니다. 직접 복사해 문자로 보내 주세요.';
  }
});
update();
