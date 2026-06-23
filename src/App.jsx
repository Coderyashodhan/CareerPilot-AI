import { useCallback, useEffect, useMemo, useState } from "react";
import "./App.css";
import { API_BASE_URL, api } from "./services/api";

const roles = [
  "Software Engineer",
  "Full Stack Developer",
  "AI Engineer",
  "Data Analyst",
  "Data Scientist",
  "Cloud Engineer",
  "DevOps Engineer",
];

const applicationStatuses = ["Applied", "OA", "Interview", "Rejected", "Selected"];

const functionActions = [
  {
    view: "Profile",
    icon: "user",
    title: "Create Profile",
    desc: "Add college, skills, target role, and links.",
    color: "#4F46E5",
  },
  {
    view: "Resume",
    icon: "fileText",
    title: "Analyze Resume",
    desc: "Upload PDF and get ATS feedback.",
    color: "#10B981",
  },
  {
    view: "Roadmap",
    icon: "map",
    title: "Generate Roadmap",
    desc: "Build a role-based learning plan.",
    color: "#7C3AED",
  },
  {
    view: "Tasks",
    icon: "checkSquare",
    title: "Daily Tasks",
    desc: "Track progress and streaks.",
    color: "#F59E0B",
  },
  {
    view: "Interview",
    icon: "messageSquare",
    title: "Practice Interview",
    desc: "Answer questions and get scores.",
    color: "#06B6D4",
  },
  {
    view: "Internships",
    icon: "briefcase",
    title: "Track Internships",
    desc: "Manage applications and status.",
    color: "#EF4444",
  },
];

const emptyProfile = {
  name: "",
  college: "",
  branch: "",
  graduation_year: "",
  skills: [],
  target_role: "Software Engineer",
  linkedin_url: "",
  github_url: "",
};

const Icon = ({ name, size = 18, className = "", ...props }) => {
  const icons = {
    zap: <><circle cx="13" cy="2" r="3"/><path d="M13 5v6l4 2-9 10V13l-4-2 9-10z"/></>,
    fileText: <><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/></>,
    map: <><polygon points="1 6 1 22 8 18 16 22 23 18 23 2 16 6 8 2 1 6"/><line x1="8" y1="2" x2="8" y2="18"/><line x1="16" y1="6" x2="16" y2="22"/></>,
    checkSquare: <><polyline points="9 11 12 14 22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/></>,
    messageSquare: <><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></>,
    briefcase: <><rect x="2" y="7" width="20" height="14" rx="2"/><path d="M16 7V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v2"/></>,
    user: <><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></>,
    settings: <><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06A2 2 0 1 1 7.04 4.3l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9c.14.49.14 1.01 0 1.5a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></>,
    arrowRight: <><line x1="5" y1="12" x2="19" y2="12"/><polyline points="12 5 19 12 12 19"/></>,
    trendingUp: <><polyline points="23 6 13.5 15.5 8.5 10.5 1 18"/><polyline points="17 6 23 6 23 12"/></>,
    star: <><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></>,
    home: <><path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></>,
    target: <><circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/></>,
    award: <><circle cx="12" cy="8" r="7"/><polyline points="8.21 13.89 7 23 12 20 17 23 15.79 13.88"/></>,
    layers: <><polygon points="12 2 2 7 12 12 22 7 12 2"/><polyline points="2 17 12 22 22 17"/><polyline points="2 12 12 17 22 12"/></>,
    play: <><polygon points="5 3 19 12 5 21 5 3"/></>,
    bell: <><path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/></>,
    x: <><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></>,
    menu: <><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="18" x2="21" y2="18"/></>,
    activity: <><polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/></>,
    cpu: <><rect x="4" y="4" width="16" height="16" rx="2"/><rect x="9" y="9" width="6" height="6"/><line x1="9" y1="1" x2="9" y2="4"/><line x1="15" y1="1" x2="15" y2="4"/><line x1="9" y1="20" x2="9" y2="23"/><line x1="15" y1="20" x2="15" y2="23"/><line x1="20" y1="9" x2="23" y2="9"/><line x1="20" y1="14" x2="23" y2="14"/><line x1="1" y1="9" x2="4" y2="9"/><line x1="1" y1="14" x2="4" y2="14"/></>,
  };
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" className={className} {...props}>
      {icons[name]}
    </svg>
  );
};

const Badge = ({ children }) => (
  <span className="badge">
    <span className="badge-dot" />
    {children}
  </span>
);

const QuickActionGrid = ({ onSelect, compact = false }) => (
  <div className={`quick-actions ${compact ? "compact" : ""}`}>
    {functionActions.map((action) => (
      <button key={action.view} type="button" onClick={() => onSelect(action.view)} style={{ "--action-color": action.color }}>
        <span><Icon name={action.icon} size={compact ? 16 : 18} /></span>
        <strong>{action.title}</strong>
        {!compact && <small>{action.desc}</small>}
      </button>
    ))}
  </div>
);

const useTypingEffect = (strings, speed = 60, pause = 1600) => {
  const [strIdx, setStrIdx] = useState(0);
  const [charIdx, setCharIdx] = useState(0);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    const current = strings[strIdx];
    const delay = !deleting && charIdx === current.length ? pause : deleting ? speed / 2 : speed;
    const timeout = setTimeout(() => {
      if (!deleting && charIdx < current.length) {
        setCharIdx((value) => value + 1);
      } else if (!deleting && charIdx === current.length) {
        setDeleting(true);
      } else if (deleting && charIdx > 0) {
        setCharIdx((value) => value - 1);
      } else {
        setDeleting(false);
        setStrIdx((value) => (value + 1) % strings.length);
      }
    }, delay);
    return () => clearTimeout(timeout);
  }, [charIdx, deleting, pause, speed, strIdx, strings]);

  return strings[strIdx].slice(0, charIdx);
};

const Navbar = ({ onOpen }) => {
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 20);
    onScroll();
    window.addEventListener("scroll", onScroll);
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const navLinks = ["Features", "How it works", "Pricing"];

  return (
    <nav className={`nav ${scrolled ? "nav-scrolled" : ""}`}>
      <div className="nav-inner">
        <a className="brand" href="#top" aria-label="CareerPilot AI home">
          <span className="brand-mark"><Icon name="cpu" size={14} /></span>
          <span className="brand-main">CareerPilot</span>
          <span className="brand-accent">AI</span>
        </a>

        <div className="nav-links">
          {navLinks.map((label) => (
            <a key={label} href={`#${label.toLowerCase().replaceAll(" ", "-")}`}>{label}</a>
          ))}
        </div>

        <div className="nav-actions">
          <button className="ghost-button" onClick={() => onOpen("Dashboard")}>Log in</button>
          <button className="primary-button small" onClick={() => onOpen("Profile")}>Get Started</button>
          <button className="icon-button mobile-menu-button" onClick={() => setMobileOpen((value) => !value)} aria-label="Open menu">
            <Icon name={mobileOpen ? "x" : "menu"} size={18} />
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="mobile-menu">
          {navLinks.map((label) => (
            <a key={label} href={`#${label.toLowerCase().replaceAll(" ", "-")}`} onClick={() => setMobileOpen(false)}>{label}</a>
          ))}
          <button onClick={() => { setMobileOpen(false); onOpen("Dashboard"); }}>Open Dashboard</button>
        </div>
      )}
    </nav>
  );
};

const Hero = ({ onOpen }) => {
  const phrases = useMemo(() => [
    "analyze your resume locally",
    "build a personalized roadmap",
    "prep for interviews",
    "track internships",
    "ship career progress daily",
  ], []);
  const typed = useTypingEffect(phrases);

  return (
    <section id="top" className="hero-section">
      <div className="container">
        <div className="hero-copy">
          <Badge>Your Personal AI Career Navigator</Badge>
          <h1>CareerPilot AI</h1>
          <p className="hero-subtitle">Your Personal AI Career Navigator</p>
          <p>Build ATS-friendly resumes, generate personalized career roadmaps, track daily learning tasks, prepare for interviews, and manage internship applications-all in one AI-powered platform.</p>
          <div className="terminal-line">
            <span>$</span>
            <strong>career --</strong>
            <em>{typed}</em>
            <i />
          </div>
          <div className="hero-actions">
            <button className="primary-button" onClick={() => onOpen("Profile")}><Icon name="zap" size={16} />Get Started Free</button>
            <button className="secondary-button" onClick={() => onOpen("Dashboard")}><Icon name="play" size={16} />View Dashboard</button>
          </div>
          <QuickActionGrid onSelect={onOpen} />
          <small>No credit card required - runs with local Flask and SQLite.</small>
        </div>
        <div className="browser-frame hero-frame">
          <div className="browser-top">
            <span /><span /><span />
            <div>app.careerpilot.ai/dashboard</div>
          </div>
          <DashboardPreview />
        </div>
      </div>
    </section>
  );
};

const DashboardPreview = () => {
  const navItems = [
    ["home", "Dashboard"],
    ["fileText", "Resume"],
    ["map", "Roadmap"],
    ["checkSquare", "Tasks"],
    ["messageSquare", "Interview"],
    ["briefcase", "Internships"],
  ];

  return (
    <div className="preview-shell">
      <aside>
        <div className="preview-logo"><span><Icon name="cpu" size={12} /></span>CareerPilot</div>
        {navItems.map(([icon, label], index) => (
          <div key={label} className={index === 0 ? "active" : ""}><Icon name={icon} size={15} />{label}</div>
        ))}
      </aside>
      <main>
        <h2>Good morning, Arjun</h2>
        <p>You have 3 tasks due today - placement in 42 days</p>
        <div className="preview-metrics">
          {[
            ["ATS Score", "87", "/100", "#10B981"],
            ["Profile", "94", "%", "#4F46E5"],
            ["Applications", "12", "sent", "#F59E0B"],
            ["Interviews", "3", "done", "#06B6D4"],
          ].map(([label, value, unit, color]) => (
            <div key={label}>
              <small>{label}</small>
              <strong>{value}<span>{unit}</span></strong>
              <i><b style={{ width: `${parseInt(value, 10)}%`, background: color }} /></i>
            </div>
          ))}
        </div>
        <div className="preview-columns">
          <section>
            <h3>Today's Tasks</h3>
            {["Submit HackerRank challenge", "Update resume", "Mock interview"].map((task, index) => (
              <p key={task}><span className={index === 0 ? "checked" : ""} />{task}</p>
            ))}
          </section>
          <section>
            <h3>Skill Progress</h3>
            {["DSA", "System Design", "Core CS"].map((skill, index) => (
              <p key={skill}>{skill}<i><b style={{ width: `${[78, 55, 88][index]}%` }} /></i></p>
            ))}
          </section>
        </div>
      </main>
    </div>
  );
};

const Features = () => {
  const features = [
    ["fileText", "Resume Analysis", "Upload PDFs, extract text, detect skills, score ATS quality, and get improvement suggestions.", "Most used"],
    ["map", "Career Roadmaps", "Generate beginner, intermediate, and advanced plans for seven target career roles.", null],
    ["checkSquare", "Daily Growth Tasks", "Convert roadmap items into daily tasks with completion percentage and streak tracking.", null],
    ["messageSquare", "Interview Preparation", "Practice HR, technical, and behavioral questions with saved answers and local scoring.", "New"],
    ["briefcase", "Internship Tracking", "Track applications, statuses, interview rate, and selection rate from one workflow.", null],
    ["activity", "Progress Analytics", "Dashboard metrics combine resume, tasks, interviews, roadmaps, and applications.", null],
  ];

  return (
    <section id="features" className="section muted">
      <div className="container">
        <div className="section-heading">
          <Badge>Features</Badge>
          <h2>Everything you need to land<br />your dream role</h2>
          <p>One platform. Six working modules. Zero paid APIs.</p>
        </div>
        <div className="feature-grid">
          {features.map(([icon, title, desc, tag]) => (
            <article key={title} className="feature-card">
              <div className="feature-card-top">
                <span><Icon name={icon} size={18} /></span>
                {tag && <small>{tag.toUpperCase()}</small>}
              </div>
              <h3>{title}</h3>
              <p>{desc}</p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
};

const HowItWorks = () => {
  const steps = [
    ["01", "user", "Create your profile", "Add your college, branch, skills, target role, and portfolio links."],
    ["02", "fileText", "Upload your resume", "The backend extracts PDF text and generates ATS analysis instantly."],
    ["03", "target", "Generate roadmap", "Get a stage-based plan with skills, resources, projects, and interview topics."],
    ["04", "award", "Track outcomes", "Complete tasks, practice interviews, and manage every internship application."],
  ];

  return (
    <section id="how-it-works" className="section">
      <div className="container">
        <div className="section-heading">
          <Badge>Process</Badge>
          <h2>From zero to placement-ready<br />in four steps</h2>
        </div>
        <div className="steps-grid">
          {steps.map(([number, icon, title, desc]) => (
            <article key={number} className="step-card">
              <div><span><Icon name={icon} size={20} /></span><strong>{number}</strong></div>
              <h3>{title}</h3>
              <p>{desc}</p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
};

const DashboardShowcase = ({ onOpen }) => (
  <section className="section muted">
    <div className="container showcase-grid">
      <div>
        <Badge>Dashboard</Badge>
        <h2>Your career command center</h2>
          <p>Every metric that matters - ATS score, roadmap progress, daily completion, interview score, applications, and streaks - helps you navigate your career path from one place.</p>
        {["Real ATS score tracking", "Roadmap and task progress", "Application funnel analytics", "Interview practice history"].map((item) => (
          <div className="check-row" key={item}><span>+</span>{item}</div>
        ))}
        <button className="soft-button" onClick={() => onOpen("Dashboard")}>Explore the dashboard <Icon name="arrowRight" size={14} /></button>
      </div>
      <div className="browser-frame">
        <div className="browser-top"><span /><span /><span /></div>
        <DashboardPreview />
      </div>
    </div>
  </section>
);

const Testimonials = () => {
  const testimonials = [
    ["Priya Sharma", "SDE Intern", "PS", "#4F46E5", "The roadmap made my placement prep feel structured instead of random."],
    ["Rahul Mehta", "Placed SWE", "RM", "#7C3AED", "The resume score and daily tasks gave me a clear weekly rhythm."],
    ["Aishwarya Nair", "ML Intern", "AN", "#10B981", "I used the tracker to manage applications and never missed a follow-up."],
  ];

  return (
    <section className="section">
      <div className="container">
        <div className="section-heading">
          <Badge>Testimonials</Badge>
          <h2>Career journeys made clearer</h2>
          <p>Students use CareerPilot AI to navigate resumes, interviews, learning plans, and applications with confidence.</p>
        </div>
        <div className="testimonial-grid">
          {testimonials.map(([name, role, avatar, color, text]) => (
            <article className="testimonial-card" key={name}>
              <div className="stars">{[1, 2, 3, 4, 5].map((item) => <Icon key={item} name="star" size={13} />)}</div>
              <p>"{text}"</p>
              <div><span style={{ background: color }}>{avatar}</span><strong>{name}<small>{role}</small></strong></div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
};

const Pricing = ({ onOpen }) => {
  const [annual, setAnnual] = useState(true);
  const plans = [
    ["Free", "0", "", ["Resume ATS Score", "Basic career roadmap", "Daily tasks", "Application tracker"], false],
    ["Pro", annual ? "499" : "799", annual ? "/mo, billed annually" : "/month", ["Unlimited ATS scans", "Full roadmap", "Mock interviews", "Analytics dashboard", "Priority support"], true],
  ];

  return (
    <section id="pricing" className="section muted">
      <div className="container narrow">
        <div className="section-heading">
          <Badge>Pricing</Badge>
          <h2>Simple, honest pricing</h2>
          <p>The implementation runs locally without paid API costs.</p>
          <div className="billing-toggle">
            <button className={!annual ? "active" : ""} onClick={() => setAnnual(false)}>Monthly</button>
            <button className={annual ? "active" : ""} onClick={() => setAnnual(true)}>Annual <span>Save 40%</span></button>
          </div>
        </div>
        <div className="pricing-grid">
          {plans.map(([name, price, period, features, highlight]) => (
            <article key={name} className={`price-card ${highlight ? "highlight" : ""}`}>
              {highlight && <em>MOST POPULAR</em>}
              <h3>{name}</h3>
              <div className="price"><span>INR</span>{price}<small>{period}</small></div>
              {features.map((item) => <p key={item}><span>+</span>{item}</p>)}
              <button onClick={() => onOpen("Profile")}>{highlight ? "Start Pro - 7 days free" : "Get started free"}</button>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
};

const Footer = () => (
  <footer className="footer">
    <div className="container footer-grid">
      <div>
        <div className="footer-brand"><span><Icon name="cpu" size={13} /></span>CareerPilot <b>AI</b></div>
        <p>Your Personal AI Career Navigator for resumes, roadmaps, tasks, interviews, and internship tracking.</p>
      </div>
      {[
        ["Product", "Features", "Dashboard", "Pricing"],
        ["Company", "About", "Careers", "Press"],
        ["Resources", "Resume Templates", "Interview Guides", "Community"],
      ].map(([title, ...items]) => (
        <div key={title}>
          <h4>{title}</h4>
          {items.map((item) => <a key={item} href="#top">{item}</a>)}
        </div>
      ))}
    </div>
  </footer>
);

const Field = ({ label, children, error }) => (
  <label className="field">
    <span>{label}</span>
    {children}
    {error && <small className="field-error">{error}</small>}
  </label>
);

const TextInput = ({ label, value, onChange, placeholder = "", type = "text", error }) => (
  <Field label={label} error={error}>
    <input type={type} value={value ?? ""} placeholder={placeholder} onChange={(event) => onChange(event.target.value)} />
  </Field>
);

const SelectInput = ({ label, value, onChange, options }) => (
  <Field label={label}>
    <select value={value} onChange={(event) => onChange(event.target.value)}>
      {options.map((option) => <option key={option} value={option}>{option}</option>)}
    </select>
  </Field>
);

const TextareaInput = ({ label, value, onChange, placeholder = "" }) => (
  <Field label={label}>
    <textarea value={value} placeholder={placeholder} onChange={(event) => onChange(event.target.value)} rows={7} />
  </Field>
);

const StatusMessage = ({ type = "info", children }) => {
  if (!children) return null;
  return <div className={`status-message ${type}`}>{children}</div>;
};

const ProgressBar = ({ value, color = "#4F46E5" }) => (
  <div className="progress-bar"><span style={{ width: `${Math.max(0, Math.min(100, value || 0))}%`, background: color }} /></div>
);

const MetricCard = ({ label, value, unit = "", icon = "activity", color = "#4F46E5" }) => (
  <article className="metric-card">
    <div><span style={{ color }}><Icon name={icon} size={17} /></span><small>{label}</small></div>
    <strong>{value ?? 0}<em>{unit}</em></strong>
    <ProgressBar value={Number(value) || 0} color={color} />
  </article>
);

const DashboardModal = ({ initialView, onClose }) => {
  const [activeView, setActiveView] = useState(initialView || "Dashboard");
  const [profile, setProfile] = useState(emptyProfile);
  const [dashboard, setDashboard] = useState(null);
  const [resume, setResume] = useState(null);
  const [roadmap, setRoadmap] = useState(null);
  const [tasks, setTasks] = useState([]);
  const [taskStats, setTaskStats] = useState({});
  const [applications, setApplications] = useState([]);
  const [applicationAnalytics, setApplicationAnalytics] = useState({});
  const [interviewHistory, setInterviewHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadData = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [profileData, dashboardData, resumeData, roadmapData, tasksData, appsData, historyData] = await Promise.all([
        api.getProfile(),
        api.getDashboard(),
        api.getLatestResume(),
        api.getLatestRoadmap(),
        api.getTasks(),
        api.getApplications(),
        api.getInterviewHistory(),
      ]);
      setProfile({ ...emptyProfile, ...(profileData.profile || {}) });
      setDashboard(dashboardData.dashboard || null);
      setResume(resumeData.resume || null);
      setRoadmap(roadmapData.roadmap || null);
      setTasks(tasksData.tasks || []);
      setTaskStats(tasksData.stats || {});
      setApplications(appsData.applications || []);
      setApplicationAnalytics(appsData.analytics || {});
      setInterviewHistory(historyData.history || []);
    } catch (err) {
      setError(`${err.message}. Make sure the Flask backend is running at ${API_BASE_URL}.`);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    // Loading remote workspace data is the one intentional state sync on mount.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    loadData();
  }, [loadData]);

  const navItems = [
    ["home", "Dashboard"],
    ["user", "Profile"],
    ["fileText", "Resume"],
    ["map", "Roadmap"],
    ["checkSquare", "Tasks"],
    ["messageSquare", "Interview"],
    ["briefcase", "Internships"],
  ];

  const refreshDashboard = async () => {
    const data = await api.getDashboard();
    setDashboard(data.dashboard || null);
  };

  const contentProps = {
    profile,
    setProfile,
    dashboard,
    resume,
    setResume,
    roadmap,
    setRoadmap,
    tasks,
    setTasks,
    taskStats,
    setTaskStats,
    applications,
    setApplications,
    applicationAnalytics,
    setApplicationAnalytics,
    interviewHistory,
    setInterviewHistory,
    refreshDashboard,
    reload: loadData,
    setActiveView,
  };

  return (
    <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
      <div className="app-modal">
        <aside className="app-sidebar">
          <div className="app-sidebar-brand"><span><Icon name="cpu" size={13} /></span>CareerPilot AI</div>
          <nav>
            {navItems.map(([icon, label]) => (
              <button key={label} className={activeView === label ? "active" : ""} onClick={() => setActiveView(label)}>
                <Icon name={icon} size={16} />{label}
              </button>
            ))}
          </nav>
          <div className="api-chip">API: {API_BASE_URL.replace(/^https?:\/\//, "")}</div>
        </aside>
        <main className="app-main">
          <header className="app-header">
            <div>
              <h2>{activeView}</h2>
              <p>{profile?.name ? `${profile.name} - ${profile.target_role || "CareerPilot user"}` : "Create your profile to personalize the product."}</p>
            </div>
            <button className="icon-button" onClick={onClose} aria-label="Close dashboard"><Icon name="x" size={17} /></button>
          </header>

          {loading && <div className="loading-state">Loading CareerPilot workspace...</div>}
          {!loading && error && <StatusMessage type="error">{error}</StatusMessage>}
          {!loading && !error && (
            <>
              {activeView === "Dashboard" && <DashboardHome {...contentProps} />}
              {activeView === "Profile" && <ProfileView {...contentProps} />}
              {activeView === "Resume" && <ResumeView {...contentProps} />}
              {activeView === "Roadmap" && <RoadmapView {...contentProps} />}
              {activeView === "Tasks" && <TasksView {...contentProps} />}
              {activeView === "Interview" && <InterviewView {...contentProps} />}
              {activeView === "Internships" && <ApplicationsView {...contentProps} />}
            </>
          )}
        </main>
      </div>
    </div>
  );
};

const DashboardHome = ({ dashboard, taskStats, applicationAnalytics, setActiveView }) => {
  const status = dashboard?.application_status || {};
  return (
    <div className="workspace-grid">
      <section className="panel full">
        <div className="panel-heading">
          <div>
            <h3>Choose what you want to do</h3>
            <p>Each button opens a different CareerPilot AI function.</p>
          </div>
        </div>
        <QuickActionGrid onSelect={setActiveView} compact />
      </section>

      <div className="metrics-grid full">
        <MetricCard label="ATS Score" value={dashboard?.ats_score || 0} unit="/100" icon="fileText" color="#10B981" />
        <MetricCard label="Roadmap Progress" value={dashboard?.roadmap_progress || 0} unit="%" icon="map" color="#4F46E5" />
        <MetricCard label="Tasks Completed" value={dashboard?.tasks_completed || 0} icon="checkSquare" color="#F59E0B" />
        <MetricCard label="Interview Score" value={dashboard?.interview_score || 0} unit="/100" icon="messageSquare" color="#06B6D4" />
        <MetricCard label="Applications Sent" value={dashboard?.applications_sent || 0} icon="briefcase" color="#7C3AED" />
        <MetricCard label="Streak Count" value={dashboard?.streak_count || taskStats?.streak || 0} unit=" days" icon="trendingUp" color="#EF4444" />
      </div>

      <section className="panel">
        <h3>Daily Completion</h3>
        <p className="panel-muted">{taskStats?.today_completed || 0} of {taskStats?.today_total || 0} tasks done today.</p>
        <ProgressBar value={dashboard?.daily_completion || taskStats?.daily_completion || 0} color="#10B981" />
        <button className="soft-button" onClick={() => setActiveView("Tasks")}>Open tasks <Icon name="arrowRight" size={14} /></button>
      </section>

      <section className="panel">
        <h3>Application Funnel</h3>
        <p className="panel-muted">Interview rate {applicationAnalytics?.interview_rate || dashboard?.interview_rate || 0}% - success rate {applicationAnalytics?.success_rate || dashboard?.success_rate || 0}%.</p>
        {applicationStatuses.map((item) => (
          <div key={item} className="status-row"><span>{item}</span><b>{status[item] || applicationAnalytics?.by_status?.[item] || 0}</b></div>
        ))}
      </section>
    </div>
  );
};

const ProfileView = ({ profile, setProfile, refreshDashboard, setActiveView }) => {
  const [form, setForm] = useState(() => ({ ...emptyProfile, ...profile, skills: (profile.skills || []).join(", ") }));
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [errors, setErrors] = useState({});

  const update = (key, value) => setForm((current) => ({ ...current, [key]: value }));

  const submit = async (event) => {
    event.preventDefault();
    setSaving(true);
    setMessage("");
    setErrors({});
    try {
      const payload = { ...form, skills: form.skills.split(",").map((skill) => skill.trim()).filter(Boolean) };
      const data = await api.saveProfile(payload);
      setProfile({ ...emptyProfile, ...data.profile });
      setForm({ ...emptyProfile, ...data.profile, skills: (data.profile?.skills || []).join(", ") });
      await refreshDashboard();
      setMessage("Profile saved. Roadmaps, resume scans, and tasks will use this context.");
    } catch (err) {
      setErrors(err.details || {});
      setMessage(err.message);
    } finally {
      setSaving(false);
    }
  };

  const removeProfile = async () => {
    setSaving(true);
    setMessage("");
    try {
      await api.deleteProfile();
      setProfile(emptyProfile);
      setForm({ ...emptyProfile, skills: "" });
      await refreshDashboard();
      setMessage("Profile deleted. A default local profile will be created when data is loaded again.");
    } catch (err) {
      setMessage(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <form className="panel form-panel" onSubmit={submit}>
      <div className="panel-heading">
        <div><h3>User Profile</h3><p>Used to personalize resume analysis, roadmap generation, and interview practice.</p></div>
        <button className="primary-button small" disabled={saving}>{saving ? "Saving..." : "Save Profile"}</button>
      </div>
      <StatusMessage type={errors.name ? "error" : "success"}>{message}</StatusMessage>
      <div className="form-grid">
        <TextInput label="Name" value={form.name} onChange={(value) => update("name", value)} error={errors.name} />
        <TextInput label="College" value={form.college} onChange={(value) => update("college", value)} />
        <TextInput label="Branch" value={form.branch} onChange={(value) => update("branch", value)} />
        <TextInput label="Graduation Year" value={form.graduation_year || ""} onChange={(value) => update("graduation_year", value)} error={errors.graduation_year} />
        <SelectInput label="Target Role" value={form.target_role || "Software Engineer"} onChange={(value) => update("target_role", value)} options={roles} />
        <TextInput label="Skills" value={form.skills} onChange={(value) => update("skills", value)} placeholder="React, Python, SQL" />
        <TextInput label="LinkedIn URL" value={form.linkedin_url} onChange={(value) => update("linkedin_url", value)} error={errors.linkedin_url} />
        <TextInput label="GitHub URL" value={form.github_url} onChange={(value) => update("github_url", value)} error={errors.github_url} />
      </div>
      <div className="form-actions">
        <button type="button" className="soft-button" onClick={() => setActiveView("Roadmap")}>Generate roadmap next <Icon name="arrowRight" size={14} /></button>
        <button type="button" className="ghost-button danger" onClick={removeProfile} disabled={saving}>Delete profile</button>
      </div>
    </form>
  );
};

const ResumeView = ({ profile, resume, setResume, refreshDashboard }) => {
  const [file, setFile] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [message, setMessage] = useState("");

  const upload = async () => {
    if (!file) {
      setMessage("Choose a PDF resume before uploading.");
      return;
    }
    if (!file.name.toLowerCase().endsWith(".pdf")) {
      setMessage("Only PDF files are supported.");
      return;
    }
    setUploading(true);
    setMessage("");
    try {
      const data = await api.uploadResume(file, profile.target_role);
      setResume(data.resume);
      await refreshDashboard();
      setMessage("Resume uploaded, parsed, and analyzed successfully.");
    } catch (err) {
      setMessage(err.message);
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="workspace-grid">
      <section className="panel">
        <h3>Resume Upload</h3>
        <p className="panel-muted">Upload a text-based PDF. The backend extracts text, detects sections, and calculates ATS score locally.</p>
        <label className="upload-box">
          <input type="file" accept="application/pdf,.pdf" onChange={(event) => setFile(event.target.files?.[0] || null)} />
          <Icon name="fileText" size={28} />
          <strong>{file ? file.name : "Choose PDF resume"}</strong>
          <span>Max 8 MB. Scanned image PDFs may not parse.</span>
        </label>
        <button className="primary-button" onClick={upload} disabled={uploading}>{uploading ? "Analyzing..." : "Upload and Analyze"}</button>
        <StatusMessage type={message.includes("success") ? "success" : "error"}>{message}</StatusMessage>
      </section>

      <section className="panel">
        <h3>ATS Result</h3>
        {resume ? (
          <>
            <div className="score-ring">{resume.ats_score}<span>/100</span></div>
            <ProgressBar value={resume.ats_score} color={resume.ats_score >= 75 ? "#10B981" : "#F59E0B"} />
            <p className="panel-muted">Latest file: {resume.original_filename}</p>
          </>
        ) : <p className="panel-muted">No resume analyzed yet.</p>}
      </section>

      {resume && (
        <section className="panel full">
          <h3>Resume Analysis</h3>
          <div className="analysis-grid">
            <ListBlock title="Detected Skills" items={resume.parsed_content?.skills || []} />
            <ListBlock title="Missing Skills" items={resume.missing_skills || []} />
            <ListBlock title="Strengths" items={resume.strengths || []} />
            <ListBlock title="Weaknesses" items={resume.weaknesses || []} />
            <ListBlock title="Suggestions" items={resume.suggestions || []} />
            <ListBlock title="Detected Sections" items={[
              `Education: ${(resume.parsed_content?.education || []).length}`,
              `Projects: ${(resume.parsed_content?.projects || []).length}`,
              `Experience: ${(resume.parsed_content?.experience || []).length}`,
            ]} />
          </div>
        </section>
      )}
    </div>
  );
};

const ListBlock = ({ title, items }) => (
  <div className="list-block">
    <h4>{title}</h4>
    {(items || []).length ? items.map((item) => <p key={item}><span>-</span>{item}</p>) : <p className="panel-muted">Nothing detected yet.</p>}
  </div>
);

const RoadmapView = ({ profile, roadmap, setRoadmap, refreshDashboard, setActiveView }) => {
  const [targetRole, setTargetRole] = useState(profile.target_role || "Software Engineer");
  const [currentSkills, setCurrentSkills] = useState((profile.skills || []).join(", "));
  const [experienceLevel, setExperienceLevel] = useState("Beginner");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");

  const generate = async () => {
    setLoading(true);
    setMessage("");
    try {
      const data = await api.generateRoadmap({ target_role: targetRole, current_skills: currentSkills, experience_level: experienceLevel });
      setRoadmap(data.roadmap);
      await refreshDashboard();
      setMessage("Roadmap generated and stored.");
    } catch (err) {
      setMessage(err.message);
    } finally {
      setLoading(false);
    }
  };

  const generateTasks = async () => {
    setLoading(true);
    try {
      await api.generateTasks();
      await refreshDashboard();
      setActiveView("Tasks");
    } catch (err) {
      setMessage(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="workspace-grid">
      <section className="panel">
        <h3>Career Roadmap Generator</h3>
        <div className="form-grid single">
          <SelectInput label="Target Role" value={targetRole} onChange={setTargetRole} options={roles} />
          <TextInput label="Current Skills" value={currentSkills} onChange={setCurrentSkills} placeholder="Python, React, SQL" />
          <SelectInput label="Experience Level" value={experienceLevel} onChange={setExperienceLevel} options={["Beginner", "Intermediate", "Advanced"]} />
        </div>
        <button className="primary-button" onClick={generate} disabled={loading}>{loading ? "Generating..." : "Generate Roadmap"}</button>
        <StatusMessage type={message.includes("generated") ? "success" : "error"}>{message}</StatusMessage>
      </section>

      <section className="panel">
        <h3>Roadmap Summary</h3>
        {roadmap ? (
          <>
            <p className="panel-muted">{roadmap.target_role} - {roadmap.experience_level}</p>
            <p className="panel-muted">{roadmap.stages?.length || 0} stages saved in SQLite.</p>
            <button className="soft-button" onClick={generateTasks}>Create daily tasks <Icon name="arrowRight" size={14} /></button>
          </>
        ) : <p className="panel-muted">Generate a roadmap to unlock daily tasks.</p>}
      </section>

      {roadmap?.stages?.map((stage) => (
        <section className="panel stage-card" key={stage.name}>
          <h3>{stage.name}</h3>
          <p className="panel-muted">{stage.timeline}</p>
          <ListBlock title="Required Skills" items={stage.required_skills} />
          <ListBlock title="Learning Resources" items={stage.learning_resources} />
          <ListBlock title="Recommended Projects" items={stage.recommended_projects} />
          <ListBlock title="Interview Topics" items={stage.interview_topics} />
        </section>
      ))}
    </div>
  );
};

const TasksView = ({ tasks, setTasks, taskStats, setTaskStats, refreshDashboard }) => {
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [newTask, setNewTask] = useState({ title: "", category: "General", due_date: new Date().toISOString().slice(0, 10) });

  const generate = async () => {
    setLoading(true);
    setMessage("");
    try {
      const data = await api.generateTasks();
      setTasks(data.tasks || []);
      setTaskStats(data.stats || {});
      await refreshDashboard();
      setMessage("Daily tasks generated from roadmap.");
    } catch (err) {
      setMessage(err.message);
    } finally {
      setLoading(false);
    }
  };

  const toggle = async (task) => {
    const data = await api.completeTask(task.id, !task.completed_at);
    setTasks(data.tasks || []);
    setTaskStats(data.stats || {});
    await refreshDashboard();
  };

  const addTask = async (event) => {
    event.preventDefault();
    setLoading(true);
    setMessage("");
    try {
      const data = await api.addTask(newTask);
      setTasks(data.tasks || []);
      setTaskStats(data.stats || {});
      setNewTask({ title: "", category: "General", due_date: new Date().toISOString().slice(0, 10) });
      await refreshDashboard();
      setMessage("Task added.");
    } catch (err) {
      setMessage(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="workspace-grid">
      <section className="panel">
        <h3>Progress Tracking</h3>
        <div className="mini-metrics">
          <strong>{taskStats?.daily_completion || 0}%<span>Daily completion</span></strong>
          <strong>{taskStats?.streak || 0}<span>Day streak</span></strong>
          <strong>{taskStats?.completed || 0}<span>Total complete</span></strong>
        </div>
        <ProgressBar value={taskStats?.daily_completion || 0} color="#10B981" />
        <button className="primary-button" onClick={generate} disabled={loading}>{loading ? "Generating..." : "Generate Daily Tasks"}</button>
        <StatusMessage type={message.includes("generated") || message.includes("added") ? "success" : "error"}>{message}</StatusMessage>
      </section>
      <form className="panel" onSubmit={addTask}>
        <h3>Add Manual Task</h3>
        <TextInput label="Task Title" value={newTask.title} onChange={(value) => setNewTask((current) => ({ ...current, title: value }))} />
        <TextInput label="Category" value={newTask.category} onChange={(value) => setNewTask((current) => ({ ...current, category: value }))} />
        <TextInput label="Due Date" type="date" value={newTask.due_date} onChange={(value) => setNewTask((current) => ({ ...current, due_date: value }))} />
        <button className="soft-button" disabled={loading}>Add Task</button>
      </form>
      <section className="panel task-list-panel">
        <h3>Task History</h3>
        {tasks.length === 0 && <p className="panel-muted">No tasks yet. Generate tasks from your roadmap.</p>}
        {tasks.map((task) => (
          <div className="task-row" key={task.id}>
            <button className={task.completed_at ? "done" : ""} onClick={() => toggle(task)}>{task.completed_at ? <Icon name="checkSquare" size={12} /> : ""}</button>
            <div><strong>{task.title}</strong><span>{task.category} - Due {task.due_date}</span></div>
          </div>
        ))}
      </section>
    </div>
  );
};

const InterviewView = ({ interviewHistory, setInterviewHistory, refreshDashboard }) => {
  const [questionType, setQuestionType] = useState("technical");
  const [question, setQuestion] = useState("");
  const [answer, setAnswer] = useState("");
  const [result, setResult] = useState(null);
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  const start = async () => {
    setLoading(true);
    setMessage("");
    setResult(null);
    try {
      const data = await api.startInterview(questionType);
      setQuestion(data.question);
      setAnswer("");
    } catch (err) {
      setMessage(err.message);
    } finally {
      setLoading(false);
    }
  };

  const submit = async () => {
    setLoading(true);
    setMessage("");
    try {
      const data = await api.saveInterviewAnswer({ question_type: questionType, question, answer });
      setResult(data.analysis);
      setInterviewHistory((current) => [data.interview, ...current]);
      await refreshDashboard();
    } catch (err) {
      setMessage(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="workspace-grid">
      <section className="panel">
        <h3>Interview Practice</h3>
        <SelectInput label="Question Type" value={questionType} onChange={setQuestionType} options={["technical", "hr", "behavioral"]} />
        <button className="primary-button" onClick={start} disabled={loading}>{loading ? "Loading..." : "Random Question"}</button>
        {question && <div className="question-box">{question}</div>}
        <TextareaInput label="Your Answer" value={answer} onChange={setAnswer} placeholder="Write your answer here..." />
        <button className="soft-button" onClick={submit} disabled={!question || loading}>Save and Score Answer</button>
        <StatusMessage type="error">{message}</StatusMessage>
      </section>

      <section className="panel">
        <h3>Latest Feedback</h3>
        {result ? (
          <>
            <div className="score-ring">{result.score}<span>/100</span></div>
            <ListBlock title="Feedback" items={result.feedback} />
            <ListBlock title="Keyword Hits" items={result.keyword_hits} />
          </>
        ) : <p className="panel-muted">Answer a question to get feedback.</p>}
      </section>

      <section className="panel full">
        <h3>Practice History</h3>
        {interviewHistory.length === 0 && <p className="panel-muted">No interview attempts yet.</p>}
        <div className="history-list">
          {interviewHistory.map((item) => (
            <div key={item.id}>
              <strong>{item.score}/100 - {item.question_type}</strong>
              <p>{item.question}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};

const ApplicationsView = ({ applications, setApplications, applicationAnalytics, setApplicationAnalytics, refreshDashboard }) => {
  const [form, setForm] = useState({ company_name: "", role: "", date_applied: new Date().toISOString().slice(0, 10), status: "Applied" });
  const [message, setMessage] = useState("");

  const update = (key, value) => setForm((current) => ({ ...current, [key]: value }));

  const reloadApplications = async () => {
    const data = await api.getApplications();
    setApplications(data.applications || []);
    setApplicationAnalytics(data.analytics || {});
    await refreshDashboard();
  };

  const add = async (event) => {
    event.preventDefault();
    setMessage("");
    try {
      await api.addApplication(form);
      setForm({ company_name: "", role: "", date_applied: new Date().toISOString().slice(0, 10), status: "Applied" });
      await reloadApplications();
      setMessage("Application added.");
    } catch (err) {
      setMessage(err.message);
    }
  };

  const changeStatus = async (application, status) => {
    await api.updateApplication(application.id, { ...application, status });
    await reloadApplications();
  };

  const remove = async (application) => {
    await api.deleteApplication(application.id);
    await reloadApplications();
  };

  return (
    <div className="workspace-grid">
      <form className="panel" onSubmit={add}>
        <h3>Add Application</h3>
        <TextInput label="Company Name" value={form.company_name} onChange={(value) => update("company_name", value)} />
        <TextInput label="Role" value={form.role} onChange={(value) => update("role", value)} />
        <TextInput label="Date Applied" type="date" value={form.date_applied} onChange={(value) => update("date_applied", value)} />
        <SelectInput label="Status" value={form.status} onChange={(value) => update("status", value)} options={applicationStatuses} />
        <button className="primary-button">Add Application</button>
        <StatusMessage type={message.includes("added") ? "success" : "error"}>{message}</StatusMessage>
      </form>

      <section className="panel">
        <h3>Dashboard Analytics</h3>
        <div className="mini-metrics">
          <strong>{applicationAnalytics?.total || 0}<span>Total</span></strong>
          <strong>{applicationAnalytics?.interview_rate || 0}%<span>Interview rate</span></strong>
          <strong>{applicationAnalytics?.success_rate || 0}%<span>Success rate</span></strong>
        </div>
        {applicationStatuses.map((status) => (
          <div className="status-row" key={status}><span>{status}</span><b>{applicationAnalytics?.by_status?.[status] || 0}</b></div>
        ))}
      </section>

      <section className="panel full">
        <h3>Applications</h3>
        {applications.length === 0 && <p className="panel-muted">No applications added yet.</p>}
        <div className="application-list">
          {applications.map((application) => (
            <div key={application.id} className="application-row">
              <div><strong>{application.company_name}</strong><span>{application.role} - {application.date_applied}</span></div>
              <select value={application.status} onChange={(event) => changeStatus(application, event.target.value)}>
                {applicationStatuses.map((status) => <option key={status} value={status}>{status}</option>)}
              </select>
              <button className="ghost-button danger" onClick={() => remove(application)}>Delete</button>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};

export default function App() {
  const [workspaceOpen, setWorkspaceOpen] = useState(false);
  const [initialView, setInitialView] = useState("Dashboard");

  const openWorkspace = (view = "Dashboard") => {
    setInitialView(view);
    setWorkspaceOpen(true);
  };

  return (
    <div className="app-root">
      <Navbar onOpen={openWorkspace} />
      <Hero onOpen={openWorkspace} />
      <Features />
      <HowItWorks />
      <DashboardShowcase onOpen={openWorkspace} />
      <Testimonials />
      <Pricing onOpen={openWorkspace} />
      <Footer />
      {workspaceOpen && <DashboardModal initialView={initialView} onClose={() => setWorkspaceOpen(false)} />}
    </div>
  );
}
