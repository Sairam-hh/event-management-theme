/* Stackly — shared site behavior: auth, role guard, validation, dead-link routing */
(function(){
  const AUTH_KEY = 'stackly_auth';
  const ERROR_PAGE = 'error.html';

  /* ---------- auth helpers ---------- */
  function getAuth(){ try{return JSON.parse(localStorage.getItem(AUTH_KEY))||null}catch(e){return null} }
  function setAuth(u){ localStorage.setItem(AUTH_KEY, JSON.stringify(u)); }
  function clearAuth(){ localStorage.removeItem(AUTH_KEY); }
  window.Stackly = { getAuth, setAuth, clearAuth };

  /* ---------- toast ---------- */
  function toast(msg, type){
    const t = document.createElement('div');
    t.className = 'stk-toast ' + (type||'info');
    t.textContent = msg;
    document.body.appendChild(t);
    requestAnimationFrame(()=>t.classList.add('show'));
    setTimeout(()=>{ t.classList.remove('show'); setTimeout(()=>t.remove(), 400); }, 3200);
  }
  window.Stackly.toast = toast;

  /* inject toast + error styles once */
  if(!document.getElementById('stk-style')){
    const s=document.createElement('style'); s.id='stk-style';
    s.textContent=`
      .stk-toast{position:fixed;bottom:28px;left:50%;transform:translate(-50%,20px);background:rgba(11,13,24,.95);color:#e9ecf5;border:1px solid rgba(255,255,255,.1);padding:14px 22px;border-radius:14px;z-index:9999;opacity:0;transition:.35s;backdrop-filter:blur(12px);box-shadow:0 12px 40px rgba(0,0,0,.4);font-size:.92rem;max-width:90vw;text-align:center}
      .stk-toast.show{opacity:1;transform:translate(-50%,0)}
      .stk-toast.error{border-color:rgba(255,79,157,.45);box-shadow:0 12px 40px rgba(255,79,157,.25)}
      .stk-toast.success{border-color:rgba(34,197,94,.45);box-shadow:0 12px 40px rgba(34,197,94,.25)}
      .stk-err{color:#ff6b9a;font-size:.78rem;margin:6px 4px 0;display:block;min-height:14px}
      .field.invalid input{border-color:#ff4f9d!important;box-shadow:0 0 0 4px rgba(255,79,157,.15)!important}
      .form-field.invalid input,.form-field.invalid textarea,.form-field.invalid select{border-color:#ff4f9d!important}
    `;
    document.head.appendChild(s);
  }

  document.addEventListener('DOMContentLoaded', init);

  function init(){
    const auth = getAuth();
    const path = (location.pathname.split('/').pop()||'index.html').toLowerCase();

    /* ---------- 1. Dashboard visibility in nav + footer ---------- */
    document.querySelectorAll('a[href$="dashboard.html"]').forEach(a=>{
      const li = a.closest('li');
      if(!auth){ (li||a).remove(); }
    });

    /* ---------- 2. Account block in nav-cta ---------- */
    const navCta = document.querySelector('.nav-cta');
    if(navCta && auth){
      navCta.querySelectorAll('a.btn-ghost, a.btn-primary').forEach(b=>{
        const h=(b.getAttribute('href')||'').toLowerCase();
        if(h.includes('login')||h.includes('signup')) b.remove();
      });
      if(!navCta.querySelector('.stk-user')){
        const wrap=document.createElement('div'); wrap.className='stk-user';
        wrap.style.cssText='display:flex;align-items:center;gap:10px';
        wrap.innerHTML=`<a href="dashboard.html" class="btn btn-ghost" style="padding:9px 14px"><i class="fa-solid fa-gauge-high"></i> Dashboard</a>
        <button class="btn btn-primary" id="stkLogout" style="padding:9px 14px"><i class="fa-solid fa-arrow-right-from-bracket"></i> Log out</button>`;
        const ham = navCta.querySelector('.hamburger');
        if(ham) navCta.insertBefore(wrap, ham); else navCta.appendChild(wrap);
        document.getElementById('stkLogout').onclick=()=>{ clearAuth(); toast('Logged out','success'); setTimeout(()=>location.href='index.html',500); };
      }
    }

    /* ---------- 3. Protected dashboard ---------- */
    if(path==='dashboard.html' && !auth){
      toast('Please log in to access the dashboard.','error');
      setTimeout(()=>location.href='login.html', 600);
      return;
    }
    if(path==='dashboard.html' && auth){
      const banner=document.querySelector('.dash-banner h1 span');
      if(banner) banner.textContent = auth.firstName || 'there';
      const sub=document.querySelector('.dash-banner p');
      if(sub && auth.role==='admin') sub.innerHTML = '<i class="fa-solid fa-shield-halved"></i> Admin access · '+sub.innerHTML;
      const logoutLink=document.querySelector('.dash-side a[href$="login.html"]');
      if(logoutLink) logoutLink.addEventListener('click',e=>{ e.preventDefault(); clearAuth(); location.href='login.html'; });
    }

    /* ---------- 4. Update event date dynamically (always future) ---------- */
    const now=new Date();
    const nextMarch=new Date(now.getFullYear(), 2, 17);
    if(nextMarch <= new Date(now.getTime()+30*864e5)) nextMarch.setFullYear(nextMarch.getFullYear()+1);
    const endDay = nextMarch.getDate()+2;
    const yr = nextMarch.getFullYear();
    const futureLabel = `March ${nextMarch.getDate()}–${endDay}, ${yr} · San Francisco`;
    document.querySelectorAll('.hero-badge').forEach(b=>{
      if(/March\s*\d+[–-]\d+,\s*\d{4}/.test(b.textContent)){
        const dot=b.querySelector('.dot');
        b.innerHTML='';
        if(dot) b.appendChild(dot);
        b.appendChild(document.createTextNode(' '+futureLabel));
      }
    });
    /* tab buttons / heading day numbers stay generic-friendly; only badge */
    /* expose future event date for index countdown */
    window.STACKLY_EVENT_DATE = new Date(yr, 2, nextMarch.getDate(), 9, 0, 0);

    /* ---------- 5. Fix dead social/social-card links → error.html ---------- */
    document.querySelectorAll('.socials a[href="#"], .soc-card[href="#"]').forEach(a=>{
      a.setAttribute('href', ERROR_PAGE);
      a.removeAttribute('target');
    });
    /* social-btn buttons in auth pages */
    document.querySelectorAll('.social-btn').forEach(b=>{
      b.addEventListener('click', e=>{ e.preventDefault(); location.href = ERROR_PAGE; });
    });
    /* Forgot password link */
    document.querySelectorAll('a').forEach(a=>{
      if(/forgot password/i.test(a.textContent) && (a.getAttribute('href')||'')==='#'){
        a.setAttribute('href','forgot-password.html');
      }
    });
    /* "Explore track" arrows → error.html */
    document.querySelectorAll('.event-arrow').forEach(d=>{
      if(d.tagName!=='A'){
        const a=document.createElement('a');
        a.className=d.className; a.innerHTML=d.innerHTML; a.href=ERROR_PAGE;
        a.style.cssText='display:inline-flex;align-items:center;gap:8px;cursor:pointer';
        d.replaceWith(a);
      }
    });
    /* "View all 120 speakers" → error */
    document.querySelectorAll('a.btn.btn-ghost').forEach(a=>{
      if((a.getAttribute('href')||'')==='#') a.setAttribute('href', ERROR_PAGE);
    });

    /* ---------- 6. Login form validation ---------- */
    // const loginForm = document.getElementById('loginForm');
    // if(loginForm){
    //   loginForm.removeAttribute('onsubmit');
    //   const email = loginForm.querySelector('input[type=email]');
    //   const pw = loginForm.querySelector('input[type=password]');
    //   attachError(email); attachError(pw);
    //   loginForm.addEventListener('submit', e=>{
    //     e.preventDefault();
    //     let ok = true;
    //     if(!isEmail(email.value.trim())){ setErr(email,'Enter a valid email address.'); ok=false; } else clearErr(email);
    //     if(!pw.value){ setErr(pw,'Password is required.'); ok=false; } else clearErr(pw);
    //     if(!ok){ toast('Please fix the errors below.','error'); return; }
        /* demo auth: admin@stackly.com → admin role */
        const selectedRole =
            document.querySelector('input[name="role"]:checked')?.value || 'user';

          setAuth({
            email: email.value.trim(),
            firstName: email.value.split('@')[0],
            role: selectedRole
          });

          const btn = loginForm.querySelector('button[type=submit]');
          btn.classList.add('loading');

          setTimeout(()=>{
            toast('Welcome back!','success');

            setTimeout(()=>{
              location.href =
                selectedRole === 'admin'
                  ? 'admin-dashboard.html'
                  : 'user-dashboard.html';
            },500);

          },800);
                });
              }

    /* ---------- 7. Signup / Claim Pass validation ---------- */
    

    /* ---------- 8. Contact form: validate, no broken redirect ---------- */
    const contactForm = document.querySelector('.contact-form');
    if(contactForm){
      contactForm.removeAttribute('onsubmit');
      contactForm.addEventListener('submit', e=>{
        e.preventDefault();
        const fields = contactForm.querySelectorAll('.form-field');
        let ok = true;
        fields.forEach(f=>{
          const el = f.querySelector('input,textarea,select');
          if(!el || !el.hasAttribute('required')) return;
          const v=(el.value||'').trim();
          f.classList.remove('invalid');
          if(!v){ f.classList.add('invalid'); ok=false; }
          else if(el.type==='email' && !isEmail(v)){ f.classList.add('invalid'); ok=false; }
        });
        if(!ok){ toast('Please complete all required fields correctly.','error'); return; }
        toast('Message sent — we\u2019ll reply within 24h.','success');
        contactForm.reset();
      });
    }

    /* ---------- 9. Image upload size validation (<100KB) ---------- */
    document.querySelectorAll('input[type=file][accept*="image"], input[type=file].image-upload').forEach(inp=>{
      inp.addEventListener('change', ()=>{
        const f = inp.files && inp.files[0];
        if(!f) return;
        if(f.size > 100*1024){
          toast('Image size must be below 100KB.','error');
          inp.value='';
        }
      });
    });
  }

  /* ---------- helpers ---------- */
  function attachError(input){
    if(!input || input.dataset.errBound) return;
    input.dataset.errBound='1';
    const err=document.createElement('span'); err.className='stk-err';
    input.parentElement.appendChild(err);
    input.addEventListener('input', ()=>clearErr(input));
  }
  function setErr(input,msg){
    const f = input.closest('.field')||input.parentElement;
    f.classList.add('invalid');
    const err = f.querySelector('.stk-err'); if(err) err.textContent = msg;
  }
  function clearErr(input){
    const f = input.closest('.field')||input.parentElement;
    f.classList.remove('invalid');
    const err = f.querySelector('.stk-err'); if(err) err.textContent = '';
  }
  function isEmail(v){ return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v); }
  function strongPw(v){ return v.length>=8 && /[A-Z]/.test(v) && /[a-z]/.test(v) && /\d/.test(v) && /[^A-Za-z0-9]/.test(v); }
})();
