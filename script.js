// script.js

const loginScreen = document.getElementById('login-screen');
const menuScreen = document.getElementById('menu-screen');
const keyInput = document.getElementById('key-input');
const btnValidate = document.getElementById('btn-validate');
const btnLogout = document.getElementById('btn-logout');
const keyStatus = document.getElementById('key-status');
const keyExpire = document.getElementById('key-expire');
const uidPanel = document.getElementById('uid-panel');
const browserPanel = document.getElementById('browser-panel');
const langPanel = document.getElementById('lang-panel');
const toast = document.getElementById('toast');
const blinker = document.querySelector('.blinker');

const DEVICE_UID = 'Naru-nứng-cac';

// Hiển thị device info
document.getElementById('device-uid').textContent = DEVICE_UID;
uidPanel.textContent = DEVICE_UID;

const browserInfo = navigator.userAgent;
const langInfo = navigator.language || navigator.userLanguage || 'vi';

browserPanel.textContent = browserInfo;
langPanel.textContent = langInfo;
document.getElementById('device-browser').textContent = browserInfo;

// Hiển thị toast góc phải rồi ẩn
function showToast(msg, ms = 2200){
  toast.textContent = msg;
  toast.classList.remove('hidden');
  setTimeout(() => toast.classList.add('hidden'), ms);
}

// Lưu key và expire (ms timestamp) vào localStorage
function saveKey(key, days){
  const now = Date.now();
  const expireAt = now + days * 24 * 60 * 60 * 1000;
  localStorage.setItem('naru_key', key);
  localStorage.setItem('naru_expire', expireAt);
}

// Xóa key và trạng thái chức năng
function clearKey(){
  localStorage.removeItem('naru_key');
  localStorage.removeItem('naru_expire');
  const funcs = document.querySelectorAll('[data-func]');
  funcs.forEach(i => { 
    i.checked = false; 
    localStorage.removeItem('func_' + i.dataset.func); 
  });
  keyInput.value = '';
}

// Kiểm tra key còn hạn hay không
function isKeyValid(){
  const key = localStorage.getItem('naru_key');
  const expire = Number(localStorage.getItem('naru_expire') || 0);
  if(!key || !expire) return false;
  return Date.now() < expire;
}

// Định dạng thời gian đếm ngược
function formatRemainingTime(ms){
  if(ms <= 0) return "Đã hết hạn";
  const totalSeconds = Math.floor(ms / 1000);
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  if(days > 0){
    return `${days} ngày ${hours} giờ ${minutes} phút`;
  }
  return `${String(hours).padStart(2,'0')}:${String(minutes).padStart(2,'0')}:${String(seconds).padStart(2,'0')}`;
}

// Cập nhật UI key + thời gian còn lại
function updateKeyUI(){
  const key = localStorage.getItem('naru_key') || '—';
  const expire = Number(localStorage.getItem('naru_expire') || 0);
  keyStatus.textContent = 'Key: ' + key;

  if(expire){
    const d = new Date(expire);
    const now = Date.now();
    const remain = expire - now;
    keyExpire.textContent = `Hạn dùng: ${d.toLocaleString()} (Còn: ${formatRemainingTime(remain)})`;
  } else keyExpire.textContent = 'Hạn dùng: —';
}

let countdownInterval = null;
function startCountdown(){
  if(countdownInterval) clearInterval(countdownInterval);
  countdownInterval = setInterval(() => {
    const expire = Number(localStorage.getItem('naru_expire') || 0);
    const now = Date.now();
    if(expire <= now){
      clearInterval(countdownInterval);
      showToast('Key đã hết hạn, vui lòng nhập lại');
      clearKey();
      menuScreen.classList.add('hidden');
      loginScreen.classList.remove('hidden');
      blinker.style.animationPlayState = 'running';
      return;
    }
    updateKeyUI();
  }, 1000);
}

// Phân tích key để lấy số ngày
// Định dạng: NARU-<số>[d|w|m|y]
// d: ngày, w: tuần, m: tháng, y: năm
function parseKeyDuration(keyPart){
  const s = keyPart.trim().toLowerCase();
  const match = s.match(/^(\d+)([dwmy]?)$/);
  if(!match) return null;
  const num = parseInt(match[1],10);
  const unit = match[2] || 'd';

  if(num <= 0) return null;

  switch(unit){
    case 'd': return num;
    case 'w': return num * 7;
    case 'm': return num * 30;
    case 'y': return num * 365;
    default: return null;
  }
}

// Lưu trạng thái chức năng vào localStorage
function saveFuncState(name, checked){
  localStorage.setItem('func_' + name, checked ? '1' : '0');
}

// Load trạng thái chức năng từ localStorage
function loadFuncState(name){
  return localStorage.getItem('func_' + name) === '1';
}

// Cập nhật checkbox chức năng theo lưu trữ
function initFuncCheckboxes(){
  const funcs = document.querySelectorAll('[data-func]');
  funcs.forEach(input => {
    const name = input.dataset.func;
    input.checked = loadFuncState(name);
    input.addEventListener('change', () => {
      saveFuncState(name, input.checked);
      showToast(`${input.checked ? 'Bật' : 'Tắt'} chức năng ${name.toUpperCase()}`);
    });
  });
}

// Mở màn hình menu
function openMenu(){
  loginScreen.classList.add('hidden');
  menuScreen.classList.remove('hidden');
  blinker.style.animationPlayState = 'paused'; // dừng nhấp nháy
  updateKeyUI();
  initFuncCheckboxes();
  startCountdown();
  menuScreen.querySelector('h2').classList.add('rainbow-text');
}

// Xử lý nút Validate key
btnValidate.addEventListener('click', ()=>{
  const raw = (keyInput.value || '').trim().toUpperCase();
  if(!raw){
    showToast('Vui lòng nhập key');
    return;
  }
  if(!raw.startsWith('NARU-')){
    showToast('Key không hợp lệ. Phải bắt đầu bằng NARU-');
    return;
  }

  // Lấy phần sau NARU-
  const suffix = raw.substring(5);
  const days = parseKeyDuration(suffix);

  if(days === null){
    showToast('Phần sau NARU- phải là số ngày/tuần/tháng/năm hợp lệ. Ví dụ: 7, 2w, 1m, 1y');
    return;
  }

  saveKey(raw, days);
  showToast(`Key hợp lệ — cấp ${days} ngày`);
  setTimeout(openMenu, 700);
});

// Xử lý nút logout key
btnLogout.addEventListener('click', ()=>{
  clearKey();
  menuScreen.classList.add('hidden');
  loginScreen.classList.remove('hidden');
  blinker.style.animationPlayState = 'running';