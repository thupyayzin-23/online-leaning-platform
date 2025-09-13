const LOCAL_USERS_KEY = 'nl_users_v1';
const LOCAL_CURRENT_KEY = 'nl_current_v1';
const LOCAL_ENROLLMENTS_KEY = 'nl_enroll_v1';
const LOCAL_PROGRESS_KEY = 'nl_progress_v1';
const LOCAL_THEME_KEY = 'nl_theme_v1';

let COURSES = []; // will be loaded
const app = {
  el: {
    search: null, filterCategory: null, filterPrice: null,
    catalogGrid: null, popularGrid: null, home: null, catalog: null,
    courseDetail: null, detailContent: null, modalAuth: null, modalQuiz: null,
    authArea: null, userArea: null, userName: null
  },
  init() {
    // elements
    this.el.search = document.getElementById('search');
    this.el.filterCategory = document.getElementById('filterCategory');
    this.el.filterPrice = document.getElementById('filterPrice');
    this.el.catalogGrid = document.getElementById('catalogGrid');
    this.el.popularGrid = document.getElementById('popularCourses');
    this.el.home = document.getElementById('home');
    this.el.catalog = document.getElementById('catalog');
    this.el.courseDetail = document.getElementById('courseDetail');
    this.el.detailContent = document.getElementById('detailContent');
    this.el.modalAuth = document.getElementById('modalAuth');
    this.el.modalQuiz = document.getElementById('modalQuiz');
    this.el.authArea = document.getElementById('authArea');
    this.el.userArea = document.getElementById('userArea');
    this.el.userName = document.getElementById('userName');

    // listeners
    document.getElementById('browseCourses').addEventListener('click', ()=>this.showRoute('catalog'));
    document.getElementById('openSignup').addEventListener('click', ()=>this.openAuth(true));
    document.getElementById('btnSignup').addEventListener('click', ()=>this.openAuth(true));
    document.getElementById('btnLogin').addEventListener('click', ()=>this.openAuth(false));
    document.getElementById('closeAuth').addEventListener('click', ()=>this.closeAuth());
    document.getElementById('tabLogin').addEventListener('click', ()=>this.toggleAuthTab(false));
    document.getElementById('tabSignup').addEventListener('click', ()=>this.toggleAuthTab(true));
    document.getElementById('doSignup').addEventListener('click', ()=>this.doSignup());
    document.getElementById('doLogin').addEventListener('click', ()=>this.doLogin());
    document.getElementById('backToCatalog').addEventListener('click', ()=>this.showRoute('catalog'));
    document.getElementById('btnLogout').addEventListener('click', ()=>this.logout());
    document.getElementById('btnDashboard').addEventListener('click', ()=>this.showRoute('dashboard'));
    document.getElementById('closeQuiz').addEventListener('click', ()=>this.closeQuiz());
    document.getElementById('toggleTheme').addEventListener('click', ()=>this.toggleTheme());
    document.getElementById('filterCategory').addEventListener('change', ()=>this.renderCatalog());
    document.getElementById('filterPrice').addEventListener('change', ()=>this.renderCatalog());
    document.getElementById('search').addEventListener('input', ()=>this.renderCatalog());
    document.getElementById('browseCourses').addEventListener('click', ()=>this.showRoute('catalog'));
    document.getElementById('openSignup').addEventListener('click', ()=>this.openAuth(true));

    // auth UI states
    this.updateAuthUI();

    // theme
    this.applyThemeFromStorage();

    // try to load courses.json (fetch), but fallback to embedded
    this.loadCourses()
      .then(()=> {
        this.populateFilters();
        this.renderPopular();
        this.renderCatalog();
      })
      .catch(err => {
        console.error('Failed loading courses', err);
      });

    // route links
    document.querySelectorAll('[data-route]').forEach(a => {
      a.addEventListener('click', (e)=>{
        e.preventDefault(); this.showRoute(a.getAttribute('data-route'));
      });
    });

    // quick open login/signup
    document.getElementById('tabLogin').classList.add('active');
  },

  async loadCourses(){
    // attempt fetch courses.json
    try {
      const resp = await fetch('courses.json');
      if(resp.ok){
        COURSES = await resp.json();
        return;
      }
    } catch(e){
      console.warn('No external courses.json found, using fallback embedded data.');
    }
    // fallback: small embedded list (we instruct user to place full courses.json for richer catalog)
    COURSES = [
      // Minimal fallback sample if external file missing (ensures app runs)
      {
        id:'sample-1', title:'Sample HTML & CSS', category:'Programming', subcategory:'HTML/CSS', price:0, rating:4.5, duration:'3h',
        description:'Learn HTML & CSS basics', image:'', lessons:[]
      }
    ];
  },

  populateFilters(){
    const cats = Array.from(new Set(COURSES.map(c => c.category))).sort();
    const sel = this.el.filterCategory;
    sel.innerHTML = '<option value="">All Categories</option>';
    cats.forEach(c => {
      const opt = document.createElement('option'); opt.value = c; opt.textContent = c; sel.appendChild(opt);
    });
  },

  renderCard(course){
    const div = document.createElement('div'); div.className = 'card';
    div.innerHTML = `
      <img alt="${escapeHtml(course.title)}" src="${course.image || 'https://via.placeholder.com/640x360?text=Course'}" />
      <h3>${escapeHtml(course.title)}</h3>
      <p>${escapeHtml(course.description || '').slice(0,120)}${(course.description||'').length>120?'...':''}</p>
      <div class="meta">
        <span>${course.subcategory || course.category}</span>
        <span>${course.price && course.price>0 ? '$'+course.price : 'Free'}</span>
      </div>
      <div style="margin-top:.6rem;display:flex;gap:.5rem">
        <button class="btnDetail">View</button>
        <button class="btnEnroll">Enroll</button>
      </div>
    `;
    div.querySelector('.btnDetail').addEventListener('click', ()=>this.openCourseDetail(course.id));
    div.querySelector('.btnEnroll').addEventListener('click', ()=>this.handleEnroll(course.id));
    return div;
  },

  renderPopular(){
    const top = COURSES.slice(0,6);
    this.el.popularGrid.innerHTML = '';
    top.forEach(c => this.el.popularGrid.appendChild(this.renderCard(c)));
  },

  renderCatalog(){
    const q = this.el.search.value.toLowerCase().trim();
    const cat = this.el.filterCategory.value;
    const price = this.el.filterPrice.value;
    let filtered = COURSES.filter(c=>{
      if(cat && c.category !== cat) return false;
      if(price){
        if(price === 'free' && c.price && c.price>0) return false;
        if(price === 'paid' && (!c.price || c.price==0)) return false;
      }
      if(q){
        return (c.title + ' ' + (c.description||'') + ' ' + (c.subcategory||'')).toLowerCase().includes(q);
      }
      return true;
    });
    this.el.catalogGrid.innerHTML = '';
    if(filtered.length===0) this.el.catalogGrid.innerHTML = '<div class="card">No courses found.</div>';
    filtered.forEach(c => this.el.catalogGrid.appendChild(this.renderCard(c)));
  },

  openCourseDetail(id){
    const course = COURSES.find(x=>x.id===id);
    if(!course) return alert('Course not found');
    this.showRoute('courseDetail');
    const lessonsHtml = (course.lessons || []).map(l=>`
      <div class="card">
        <h4>${escapeHtml(l.title)}</h4>
        <div class="flex">
          <button class="btnPlay" data-video="${l.videoId}">Play</button>
          <button class="btnQuiz" data-lesson="${l.id}">Quiz</button>
        </div>
      </div>
    `).join('') || '<div class="card">No lessons added yet.</div>';

    this.el.detailContent.innerHTML = `
      <div class="card">
        <h2>${escapeHtml(course.title)}</h2>
        <p>${escapeHtml(course.description)}</p>
        <div class="meta"><span>${course.subcategory || course.category}</span><span>${course.price? '$'+course.price:'Free'}</span></div>
        <div style="margin-top:1rem">
          <div id="videoPlayer" class="card" style="padding:0"></div>
        </div>
        <div style="margin-top:1rem">${lessonsHtml}</div>
      </div>
    `;

    // bind play and quiz
    this.el.detailContent.querySelectorAll('.btnPlay').forEach(btn=>{
      btn.addEventListener('click', ()=> {
        const videoId = btn.dataset.video;
        const player = document.getElementById('videoPlayer');
        player.innerHTML = `<iframe width="100%" height="360" src="https://www.youtube.com/embed/${videoId}" frameborder="0" allowfullscreen></iframe>`;
      });
    });

    this.el.detailContent.querySelectorAll('.btnQuiz').forEach(btn=>{
      btn.addEventListener('click', ()=>{
        const lessonId = btn.dataset.lesson;
        const lesson = (course.lessons||[]).find(l=>l.id===lessonId);
        if(!lesson || !lesson.quiz || lesson.quiz.length===0) return alert('No quiz for this lesson.');
        this.openQuizModal({courseId:course.id, lesson});
      });
    });
  },

  handleEnroll(courseId){
    const current = this.getCurrentUser();
    if(!current){
      this.openAuth(true);
      return;
    }
    const enrollments = this.getEnrollments();
    if(!enrollments[current.email]) enrollments[current.email] = [];
    if(enrollments[current.email].includes(courseId)){
      alert('Already enrolled');
      return;
    }
    enrollments[current.email].push(courseId);
    localStorage.setItem(LOCAL_ENROLLMENTS_KEY, JSON.stringify(enrollments));
    alert('Enrolled! Check your Dashboard.');
  },

  openAuth(showSignup = false){
    this.el.modalAuth.classList.remove('hidden');
    this.toggleAuthTab(showSignup);
  },
  closeAuth(){ this.el.modalAuth.classList.add('hidden'); },

  toggleAuthTab(signup){
    document.getElementById('tabSignup').classList.toggle('active', signup);
    document.getElementById('tabLogin').classList.toggle('active', !signup);
    document.getElementById('signupForm').classList.toggle('hidden', !signup);
    document.getElementById('loginForm').classList.toggle('hidden', signup);
  },

  doSignup(){
    const name = document.getElementById('signupName').value.trim();
    const email = document.getElementById('signupEmail').value.trim().toLowerCase();
    const password = document.getElementById('signupPassword').value;
    if(!name || !email || !password) return alert('Please fill all fields');
    const users = this.getUsers();
    if(users.find(u=>u.email===email)) return alert('Email already used');
    users.push({name, email, password});
    localStorage.setItem(LOCAL_USERS_KEY, JSON.stringify(users));
    localStorage.setItem(LOCAL_CURRENT_KEY, JSON.stringify({name,email}));
    this.closeAuth();
    this.updateAuthUI();
    alert('Account created and logged in!');
  },

  doLogin(){
    const email = document.getElementById('loginEmail').value.trim().toLowerCase();
    const password = document.getElementById('loginPassword').value;
    const users = this.getUsers();
    const u = users.find(x=>x.email===email && x.password===password);
    if(!u) return alert('Invalid credentials');
    localStorage.setItem(LOCAL_CURRENT_KEY, JSON.stringify({name:u.name,email:u.email}));
    this.closeAuth();
    this.updateAuthUI();
    alert('Logged in!');
  },

  logout(){
    localStorage.removeItem(LOCAL_CURRENT_KEY);
    this.updateAuthUI();
    this.showRoute('home');
  },

  updateAuthUI(){
    const cur = this.getCurrentUser();
    if(cur){
      this.el.authArea.classList.add('hidden');
      this.el.userArea.classList.remove('hidden');
      this.el.userName.textContent = cur.name;
    } else {
      this.el.authArea.classList.remove('hidden');
      this.el.userArea.classList.add('hidden');
      this.el.userName.textContent = '';
    }
  },

  getUsers(){ return JSON.parse(localStorage.getItem(LOCAL_USERS_KEY) || '[]'); },
  getCurrentUser(){ return JSON.parse(localStorage.getItem(LOCAL_CURRENT_KEY) || 'null'); },
  getEnrollments(){ return JSON.parse(localStorage.getItem(LOCAL_ENROLLMENTS_KEY) || '{}'); },
  getProgress(){ return JSON.parse(localStorage.getItem(LOCAL_PROGRESS_KEY) || '{}'); },

  showRoute(route){
    // hide all pages
    document.querySelectorAll('.page').forEach(p=>p.classList.add('hidden'));
    if(route === 'catalog') {
      this.el.catalog.classList.remove('hidden');
    } else if(route === 'courseDetail') {
      this.el.courseDetail.classList.remove('hidden');
    } else if(route === 'dashboard') {
      this.el.dashboard = document.getElementById('dashboard');
      this.el.dashboard.classList.remove('hidden');
      this.renderDashboard();
    } else {
      this.el.home.classList.remove('hidden');
    }
  },

  renderDashboard(){
    const cur = this.getCurrentUser();
    const list = document.getElementById('enrolledList');
    list.innerHTML = '';
    if(!cur) {
      list.innerHTML = '<div class="card">Please log in to view your dashboard.</div>';
      return;
    }
    const enrollments = this.getEnrollments();
    const my = enrollments[cur.email] || [];
    if(my.length===0){
      list.innerHTML = '<div class="card">You have not enrolled in any courses yet.</div>';
      return;
    }
    my.forEach(cid=>{
      const course = COURSES.find(c=>c.id===cid);
      if(!course) return;
      const card = document.createElement('div');
      card.className = 'card';
      const progress = this.getProgress();
      const p = progress[cur.email] && progress[cur.email][cid] ? progress[cur.email][cid] : 0;
      card.innerHTML = `
        <h3>${escapeHtml(course.title)}</h3>
        <p>${escapeHtml(course.description || '').slice(0,120)}</p>
        <div class="meta"><span>${course.subcategory||course.category}</span><span>${p}% complete</span></div>
        <div style="margin-top:.8rem">
          <button class="btnOpen">Open Course</button>
        </div>
      `;
      card.querySelector('.btnOpen').addEventListener('click', ()=>this.openCourseDetail(course.id));
      list.appendChild(card);
    });
  },

  openQuizModal({courseId, lesson}){
    const content = document.getElementById('quizContent');
    // one quiz with one question for simplicity per lesson (but supports array)
    const q = lesson.quiz[0];
    content.innerHTML = `
      <h3>${escapeHtml(lesson.title)} — Quiz</h3>
      <p>${escapeHtml(q.q)}</p>
      <div id="quizOptions"></div>
      <div style="margin-top:.6rem"><button id="submitQuiz">Submit</button></div>
    `;
    const optsDiv = content.querySelector('#quizOptions');
    q.options.forEach((opt, i)=>{
      const btn = document.createElement('div');
      btn.className = 'small-pill'; btn.style.cursor='pointer'; btn.style.margin='6px 0';
      btn.textContent = opt;
      btn.dataset.idx = i;
      btn.addEventListener('click', ()=> {
        // toggle selection
        optsDiv.querySelectorAll('.small-pill').forEach(n=>n.classList.remove('selected'));
        btn.classList.add('selected');
      });
      optsDiv.appendChild(btn);
    });
    document.getElementById('submitQuiz').addEventListener('click', ()=>{
      const selected = content.querySelector('.small-pill.selected');
      if(!selected) return alert('Choose an option');
      const picked = parseInt(selected.dataset.idx,10);
      const correct = q.answer;
      let msg;
      if(picked === correct){
        msg = 'Correct! Well done.';
        
        this.addProgressForLesson(courseId, lesson.id, 100);
      } else {
        msg = 'Wrong answer. Try reviewing the lesson.';
        this.addProgressForLesson(courseId, lesson.id, 50);
      }
      alert(msg);
      this.closeQuiz();
    });
    this.el.modalQuiz.classList.remove('hidden');
  },

  closeQuiz(){ this.el.modalQuiz.classList.add('hidden'); },

  addProgressForLesson(courseId, lessonId, percent){
    const cur = this.getCurrentUser();
    if(!cur) return;
    const all = this.getProgress();
    if(!all[cur.email]) all[cur.email] = {};
    if(!all[cur.email][courseId]) all[cur.email][courseId] = 0;
    // simple: set to max(existing, percent) and store as integer percent of course completed (mock)
    all[cur.email][courseId] = Math.max(all[cur.email][courseId], percent);
    localStorage.setItem(LOCAL_PROGRESS_KEY, JSON.stringify(all));
  },

  toggleTheme(){
    const cur = document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
    this.applyTheme(cur);
  },

  applyTheme(mode){
    if(mode === 'dark') document.documentElement.setAttribute('data-theme','dark');
    else document.documentElement.removeAttribute('data-theme');
    localStorage.setItem(LOCAL_THEME_KEY, mode);
  },

  applyThemeFromStorage(){
    const mode = localStorage.getItem(LOCAL_THEME_KEY) || 'light';
    this.applyTheme(mode);
  }
};

// small helpers
function escapeHtml(s){ if(!s) return ''; return s.replace(/[&<>"']/g, (m)=>({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[m])); }

// initialize app
document.addEventListener('DOMContentLoaded', ()=> {
  app.init();
});