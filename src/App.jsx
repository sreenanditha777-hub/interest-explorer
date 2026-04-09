import { useState, useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import {
  RadarChart, Radar, PolarGrid, PolarAngleAxis, PolarRadiusAxis,
  ResponsiveContainer,
} from "recharts";

// ─── CONFIG ──────────────────────────────────────────────────────────────────
const GAS_URL =
  "https://script.google.com/macros/s/AKfycbz1LrzkqG-ZU_ZsiX7_bq8Q5CRXgQdi6GU8KzP1CNzFvEja5gFjqyUjlnfUV75ynR5T/exec";

const ADMIN_USER = "admin";
const ADMIN_PASS = "SHCPsych2025";

// ─── GLOBAL CSS ──────────────────────────────────────────────────────────────
// KEY FIX: #print-root is rendered via a React Portal directly into document.body,
// so it is a SIBLING of #app-root, not a child. Therefore hiding #app-root with
// display:none does NOT cascade to hide #print-root. The portal-based approach
// is the only reliable way to achieve this in a React single-page app.
const GSTYLE = `
@import url('https://fonts.googleapis.com/css2?family=Playfair+Display:ital,wght@0,600;0,700;0,800;1,600&family=Source+Sans+3:wght@300;400;500;600;700&display=swap');
*{box-sizing:border-box;margin:0;padding:0}
body{background:#F4EFE6;font-family:'Source Sans 3',sans-serif;color:#1C1A14}
::-webkit-scrollbar{width:5px}
::-webkit-scrollbar-track{background:#ede8df}
::-webkit-scrollbar-thumb{background:#A07830;border-radius:3px}
@keyframes fadeUp{from{opacity:0;transform:translateY(14px)}to{opacity:1;transform:translateY(0)}}
@keyframes spin{to{transform:rotate(360deg)}}
.fade-up{animation:fadeUp .4s ease forwards}
.fade-up-2{animation:fadeUp .4s .08s ease forwards;opacity:0}

/* Print styles */
@media print {
  .no-print { display:none !important; }
  body { background:#fff !important;
         -webkit-print-color-adjust:exact !important;
         print-color-adjust:exact !important; }
  /* Hide the whole app shell */
  #app-root { display:none !important; }
  /* Show the portal-rendered print report — it lives outside #app-root */
  #print-root { display:block !important; }
}
@media screen {
  /* Hidden in normal browser view */
  #print-root { display:none !important; }
}
`;

// ─── COLOURS ─────────────────────────────────────────────────────────────────
const P = {
  navy:"#1D3557", blue:"#2A5298",
  gold:"#A07830", amber:"#C89840", rust:"#9E3B1A",
  cream:"#F4EFE6", paper:"#FBF8F2", off:"#EDE8DF",
  border:"#D8D0C0", muted:"#7A6E5C", text:"#1C1A14", white:"#FFFFFF",
  green:"#1B7050", red:"#9E3B1A",
};
const TC = {
  Investigative:"#2A5298", Artistic:"#7B2D8B",
  Social:"#1B7050",        Enterprising:"#A07830",
  Conventional:"#3D5C90",  Realistic:"#7A4020",
};

// ─── QUESTION DATA ────────────────────────────────────────────────────────────
const AB = [
  ["Accounting","Biologist"],["Algebra","Chemistry"],
  ["Creating a budget","Dentist"],
  ["Geometry","Determining the cause of a disease"],
  ["Making statistical charts","Examining blood samples under a microscope"],
  ["Mathematician","Medical doctor"],["Mathematics","Paramedic"],
  ["Statistics","Performing scientific experiments"],
  ["Using a calculator","Watching an open-heart operation"],
  ["Using math to solve problems","X-ray technician"],
];
const CD = [
  ["Drama","Author of novels"],["Actor / Actress","Editing a paper"],
  ["Art","English composition"],["Artist","Journalism"],
  ["Cartoonist","Literature"],["Illustrator","Making a speech"],
  ["Musician","Newspaper reporter"],["Performing in a musical","Poet"],
  ["Sculptor","Writing"],["Singing in a choir","Writing a one-act play"],
];
const EF = [
  ["To learn how to keep accounts","Counselling distressed individuals"],
  ["Preparing a budget","Day care worker"],
  ["To study price lists","Helping others overcome their problems"],
  ["To learn banking procedures","Providing spiritual counselling"],
  ["To calculate the interest on loans","School counsellor"],
  ["Accountant","School nurse"],
  ["To open & operate a savings account","Taking care of your cousins"],
  ["Make detailed record of figures","Social worker"],
  ["To save money","Teaching children with learning problems"],
  ["To keep a detailed account of money spent","Volunteering for community service"],
];
const GH = [
  ["Being a teaching assistant","Debating a political opponent"],
  ["College professor","Discussing politics"],["Education","Government"],
  ["High school teacher","Governor of a state"],
  ["Instructing people in a new method","Judge"],
  ["Leading a discussion group","Lawyer"],
  ["Preparing lesson plans","Political science"],
  ["School principal","Politician"],
  ["Teaching","Providing legal advice to a client"],
  ["Training new employees","Persuading a jury"],
];
const IJ = [
  ["Advertising executive","Managing business / office work"],
  ["Business management","Office manager"],
  ["Displaying merchandise in a store","Project manager"],
  ["Earning an income based on commission","Planning and organising a detailed event"],
  ["Hotel manager","Scheduling tasks for a project"],
  ["Marketing","Tracking inventory"],["Sales","Using an electronic organiser"],
  ["Sales manager","Using computer spreadsheets"],
  ["Tracking a company's profits and losses","Word processing"],
  ["Trading stocks","Working with new office equipment"],
];
const KL = [
  ["Computer programming","Agriculture"],["Computer science","Training animals"],
  ["Constructing a web site","Working outdoors"],
  ["Fixing computer hardware problems","Environmental science"],
  ["Installing computer software","Fish and wildlife management"],
  ["Managing a computer database","Forester"],
  ["Networking computer systems","Landscape designer"],
  ["Providing technical support","Nature study"],
  ["Setting up a new computer","Planting grasses in a park reserve"],
  ["Using computer-aided design software","Raising flowers and vegetables"],
];
const MN = [
  ["Architectural drafting","Examining a crime scene"],
  ["Building contractor","Firefighter"],
  ["Building projects","Learning the proper use of firearms"],
  ["Carpenter","Military training"],["Civil engineer","Police officer"],
  ["Designing bridges and roads","Private investigator"],
  ["Industrial arts","Providing security for a concert"],
  ["Mechanical drafting","Rescuing climbers on a mountain"],
  ["Reading a blueprint","Secret Service agent"],
  ["Woodworking","Security guard"],
];

// ─── COLUMN METADATA ─────────────────────────────────────────────────────────
const COLS = {
  A:{name:"Working with Numbers",theme:"Investigative",icon:"🔢",
    interests:"People who like working with numbers often enjoy mathematical courses and activities. They enjoy organising numbers and solving complex problems. They may like to interpret formulas, analyse data, and use computers. They may prefer to work independently and are sometimes described as observant, analytical, and intellectually curious. Typically, they favour working with ideas rather than with people.",
    majors:["Math / Statistics","Economics","Physics","Astronomy","Engineering","Finance","Robotics","Physical Sciences","Actuarial Science","Information Systems"],
    occupations:["Statistician","Actuary","Bookkeeper","Astronomer","Architect","Accountant","Draftsperson","Credit Manager","Tax Preparer","Economist","Bank Teller"],
    activities:["Developing spreadsheets","Being a math tutor","Keeping statistics for sports teams","Writing computer programs","Volunteering as treasurer or bookkeeper"],
  },
  B:{name:"Health and Science",theme:"Investigative",icon:"🔬",
    interests:"People who express interest in health and science typically enjoy physical and biological sciences. They often like to work in medical settings or in research and design laboratories. They usually enjoy gathering information and solving problems through thinking. They may be described as self-motivated, reserved, intellectually curious, and task-oriented.",
    majors:["Biology","Nursing","Dentistry","Physiology","Chemistry","Radiology / X-ray Technology","Physical Therapy","Dental Hygiene","Mortuary Science","Genetics"],
    occupations:["Surgeon","Nurse","Lab Assistant","Medical Researcher","Veterinarian","Physical Therapist","Dentist","EMT","Biologist","Pediatrician","Dental Hygienist","Neurologist"],
    activities:["Doing lab experiments","Being a sports trainer","Participating in a science club","Volunteering at a veterinary clinic","Volunteering at a hospital or nursing home"],
  },
  C:{name:"Music and Arts",theme:"Artistic",icon:"🎨",
    interests:"People who express interest in music and arts typically value artistic expression and performance. They often like to work in unstructured settings, such as studios and theatres, that allow self-expression. They usually enjoy playing musical instruments, decorating, or designing. They are drawn to beauty. They are sometimes described as non-conformist, free-spirited, sensitive, and expressive.",
    majors:["Theater Arts","Music","Choir","Dance","Design","Sculpting","Floriculture","Choreography","Painting","Art History","Interior Design","Commercial Art","Photography","Fashion Design"],
    occupations:["Composer","Painter","Musician","Painting Restorer","Entertainer","Sculptor","Floral Designer","Movie Set Designer","Commercial Artist","Interior Decorator","Photojournalist","Exhibit Builder","Fashion Designer"],
    activities:["Collecting art","Sculpting","Acting in a play","Illustrating stories","Listening to music","Decorating","Drawing","Performing music","Volunteering at an art museum"],
  },
  D:{name:"Writing and Mass Communications",theme:"Artistic",icon:"✍️",
    interests:"People who report an interest in writing and mass communications enjoy expressing themselves through written or verbal presentations. They often prefer to work independently, using creativity and imagination. They usually enjoy writing and may work in news, advertising, or public relations. They may be described as independent, expressive, and intuitive.",
    majors:["Literature","Communications","Composition","Creative Writing","Technical Writing","Journalism","Broadcasting","Library Science"],
    occupations:["Novelist","Columnist","Librarian","Book Reviewer","Playwright","Journalist","Literary Editor","Reporter","News Editor"],
    activities:["Writing poetry","Reading","Being a sports announcer","Working on the school newspaper / yearbook","Writing articles for a magazine or newspaper","Working in a library"],
  },
  E:{name:"Cultural Relations",theme:"Social",icon:"🌍",
    interests:"People who express interest in cultural relations typically enjoy learning about and helping diverse groups of people. They often like to work in settings that promote a healthy understanding of cultures, ethnicities, or gender. They usually enjoy variety and working with people. They may prefer learning through experience and describe themselves as idealistic, cooperative, tactful, and insightful.",
    majors:["Urban Studies","Sociology","International Relations","Women's Studies","Anthropology","Foreign Studies","Cultural Studies"],
    occupations:["Foreign Correspondent","Community Organiser","Translator","Public Administrator","United Nations Employee","Public Relations Officer"],
    activities:["Being a foreign exchange student","Having a pen pal","Volunteering at a community centre","Attending festivals or cultural events"],
  },
  F:{name:"Helping Others",theme:"Social",icon:"🤝",
    interests:"People who express interest in helping others typically enjoy working in groups, sharing responsibilities, and being actively involved. They like nurturing and caring for others. They may prefer to solve problems through decisions based on their feelings and interactions with others. They are typically concerned for others' welfare and describe themselves as humanistic, ethical, cooperative, and generous.",
    majors:["Psychology","Human Development","Rehabilitation Services","Sociology","Family / Child Science","Music Therapy","Social Work","Nursing","Audiology / Speech Therapy","Recreation / Leisure Services"],
    occupations:["Psychologist","Religious Worker","Parole Officer","Guidance Counsellor","Social Worker","Occupational Therapist","Community Service Employee","Childcare Worker","Rehabilitation Counsellor","Speech Pathologist"],
    activities:["Volunteering at a centre for the disabled","Organising social events","Taking care of children","Volunteering at a nursing home","Working for a crisis hotline"],
  },
  G:{name:"Teaching and Training",theme:"Social",icon:"👩‍🏫",
    interests:"People who express interest in teaching and training enjoy guiding and helping others. They often take a group approach to problem solving and enjoy leading discussions and organising educational materials. They may work in secular and religious education or in human resources. They are typically concerned with education and understanding others and may be described as social, responsible, and friendly.",
    majors:["Social Science","Elementary Education","Human Development","Secondary Education"],
    occupations:["Elementary School Teacher","High School Teacher","Human Resources Professional","College Professor","Corporate Trainer","Coach","School Superintendent"],
    activities:["Tutoring","Coaching","Planning learning activities","Teaching in a community or religious organisation"],
  },
  H:{name:"Law and Politics",theme:"Enterprising",icon:"⚖️",
    interests:"People who have an interest in law and politics often enjoy persuading and leading people. They usually seek positions of leadership and power and enjoy fast-paced settings. They often have legal, governmental, or financial occupations and enjoy making speeches or engaging in debates. They may be described as ambitious, competitive, energetic, talkative, and influential.",
    majors:["Pre-law","Law Enforcement","Foreign Policy","Public Administration","Political Science","Criminology","Personnel / Labour Relations","History","Government","Social Sciences","Philosophy"],
    occupations:["Criminal Lawyer","Corporate Lawyer","District Attorney","Paralegal","Judge","Lobbyist","Politician"],
    activities:["Volunteering with a political party","Viewing trials and legal proceedings","Attending legislative sessions","Participating in a debate"],
  },
  I:{name:"Business, Sales and Marketing",theme:"Enterprising",icon:"📈",
    interests:"People who express interest in business, sales, and marketing typically enjoy persuading and influencing people. They often like buying and selling, entertaining and managing people, and making presentations. They may work in business or political organisations. They typically value status and may be described as ambitious, energetic, talkative, and competitive.",
    majors:["Marketing","Sales Management","Project Management","Retail / Merchandising","Advertising","Business Administration","Real Estate","Travel / Tourism","Business Management","Insurance"],
    occupations:["Buyer","Flight Attendant","Salesperson","Wholesaler","Hotel Manager","Retailer","Restaurant Manager","Stockbroker","Businessperson","Retail Clerk","Travel Agent","Auctioneer"],
    activities:["Selling products","Working for a business","Fund-raising","Learning about the stock market"],
  },
  J:{name:"Office and Project Management",theme:"Conventional",icon:"📁",
    interests:"People who express interest in office and project management typically enjoy organising office procedures and developing efficient systems. They tend to be persistent and patient with detailed work. They prefer working in a structured organisation with a clear chain of command. They generally value precision and may describe themselves as conscientious, practical, orderly, and systematic.",
    majors:["Business","Finance","Paralegal Studies","Word Processing","Secretarial Procedures","Statistics","Office Management","Data Management","Purchasing / Materials Management"],
    occupations:["Cashier","Court Reporter","Tax Preparer","Project Manager","Accountant","Research Assistant","Office Manager","Administrative Assistant","Proofreader","IRS Agent","Quality-Control Specialist"],
    activities:["Using spreadsheets","Keeping records","Planning a trip or event","Organising a party or event","Working in an office or bank","Working on detailed projects"],
  },
  K:{name:"Working with Computers",theme:"Conventional",icon:"💻",
    interests:"People who express interest in working with computers enjoy learning about computer systems, operations, and development. They often prefer logical analysis and independent work. They may be employed in a variety of work environments. They typically enjoy handling data and ideas and may be described as introverted, analytical, and independent.",
    majors:["Information Systems","Computer Networking","Internet Programming","Computer Science","Computer Technology","Graphic Design","Artificial Intelligence","Computer Engineering"],
    occupations:["Computer Programmer","Computer Engineer","Computer Technician","Graphic Designer","Software Developer","Database Administrator"],
    activities:["Writing computer programs","Operating a computer","Playing board games","Going online"],
  },
  L:{name:"Outdoor Environment, Plants and Animals",theme:"Realistic",icon:"🌿",
    interests:"People who enjoy the outdoor environment, plants, and animals often like active, hands-on work and concrete problem solving. They usually enjoy working in and relating to nature. They often work at nurseries, farms, and nature centres and in other outdoor environments. They typically prefer working alone and may be described as stable, practical, modest, introverted, and physically fit.",
    majors:["Agriculture","Horticulture","Architecture","Ecology","Forestry","Natural Resources","Animal Science","Soil Science","Botany","Landscape","Fish / Wildlife Management"],
    occupations:["Farmer","Geologist","Zoologist","Animal Trainer","Animal Groomer","Landscape Gardener","Forest Ranger","Breeder","Park Ranger","Rancher","Surveyor","Horticulturalist"],
    activities:["Hiking / camping","Training animals","Gardening","Volunteering at a state or national park","Hunting / fishing"],
  },
  M:{name:"Construction and Engineering",theme:"Realistic",icon:"🔧",
    interests:"People who enjoy construction and engineering often like to plan and build structures and buildings. They like to work with designs, tools, or machinery. They usually prefer concrete problem solving and creating tangible products. They often work in construction, mining and energy, or engineering and technical firms. They value structure and may be described as stable, practical, traditional, introverted, and reliable.",
    majors:["Mechanical Engineering","Mechanics","Electrical Engineering","Material Sciences","Engineering Graphics","Architectural Drafting","Industrial Engineering","Heating / Air Conditioning","Industrial Arts","Metals","Building Trades"],
    occupations:["Civil Engineer","Cabinetmaker","Construction Manager","Mechanical Engineer","Industrial Engineer","Welder","Construction Contractor","Electrician","Carpenter"],
    activities:["Building or repairing things","Operating heavy equipment","Woodworking","Working on cars"],
  },
  N:{name:"Protective Services",theme:"Realistic",icon:"🛡️",
    interests:"People with an interest in protective services often enjoy adventurous physical activities that require risk taking and action. They like working in structured organisations with clear lines of authority. They typically prefer work environments that require quick decisions and responses in potentially dangerous situations. They value poise and discipline and may be described as physically fit, traditional, and adventurous.",
    majors:["Military Science","Criminal Justice","ROTC","Law Enforcement","Fitness Training","Police Academy"],
    occupations:["Police Officer","Criminal Investigator","Fish and Game Warden","Corrections Officer","Security Guard","Secret Service Agent","Military Personnel","Firefighter"],
    activities:["Driving recreational vehicles","Serving in the armed forces","Working as a lifeguard","Skydiving","Auto racing"],
  },
};

// ─── DOMAINS ──────────────────────────────────────────────────────────────────
const DOMAINS = {
  Investigative:{ cols:["A","B"], sub:"Analyzing",           max:20 },
  Artistic:     { cols:["C","D"], sub:"Creative Expression", max:20 },
  Social:       { cols:["E","F","G"], sub:"People-Oriented", max:30 },
  Enterprising: { cols:["H","I"], sub:"Business-Oriented",   max:20 },
  Conventional: { cols:["J","K"], sub:"Organizing",          max:20 },
  Realistic:    { cols:["L","M","N"], sub:"Active, Hands-On",max:30 },
};

// ─── QUESTION PAGES ───────────────────────────────────────────────────────────
const Q_PAGES = [
  { page:1, label:"Page 1 of 3",
    sections:[{lCol:"A",rCol:"B",pairs:AB},{lCol:"C",rCol:"D",pairs:CD}] },
  { page:2, label:"Page 2 of 3",
    sections:[{lCol:"E",rCol:"F",pairs:EF},{lCol:"G",rCol:"H",pairs:GH},{lCol:"I",rCol:"J",pairs:IJ}] },
  { page:3, label:"Page 3 of 3",
    sections:[{lCol:"K",rCol:"L",pairs:KL},{lCol:"M",rCol:"N",pairs:MN}] },
];

// ─── SCORING ──────────────────────────────────────────────────────────────────
function calcScores(resp) {
  const col = {};
  Q_PAGES.forEach(p => p.sections.forEach(s => {
    s.pairs.forEach((pair, i) => {
      if (resp[`${s.lCol}${i+1}`]) col[s.lCol] = (col[s.lCol]||0)+1;
      if (resp[`${s.rCol}${i+1}`]) col[s.rCol] = (col[s.rCol]||0)+1;
    });
  }));
  const dom = {};
  Object.entries(DOMAINS).forEach(([d,{cols}]) => {
    dom[d] = cols.reduce((s,c) => s+(col[c]||0), 0);
  });
  return { col, dom };
}
function topThree(dom) {
  return Object.entries(dom).sort((a,b)=>b[1]-a[1]).slice(0,3).map(([d])=>d);
}
function topCols(col, n=3) {
  return Object.entries(col).sort((a,b)=>b[1]-a[1]).slice(0,n).map(([c])=>c);
}
function hollandCodeFor(dom) { return topThree(dom).map(d=>d[0]).join(""); }

// ─── SHARED UI ATOMS ──────────────────────────────────────────────────────────
const fs = {
  heading:{ fontFamily:"'Playfair Display',serif", color:P.navy },
  label:  { fontSize:11, fontWeight:600, letterSpacing:"0.09em", textTransform:"uppercase", color:P.muted },
  body:   { fontSize:14, lineHeight:1.7, color:P.text },
};
const INP = {
  width:"100%", padding:"10px 13px", border:`1.5px solid ${P.border}`,
  borderRadius:7, fontSize:13.5, fontFamily:"'Source Sans 3',sans-serif",
  background:P.white, color:P.text, outline:"none", transition:"border .2s",
};

function Pill({ children, color=P.navy, small }) {
  return (
    <span style={{ display:"inline-block", padding:small?"2px 8px":"4px 12px",
      borderRadius:99, background:`${color}18`, color, fontSize:small?10:12,
      fontWeight:700, letterSpacing:"0.07em", textTransform:"uppercase",
      border:`1px solid ${color}30` }}>
      {children}
    </span>
  );
}

function Btn({ children, onClick, variant="primary", disabled, extraStyle={} }) {
  const variants = {
    primary:{ background:`linear-gradient(135deg,${P.navy},${P.blue})`, color:P.white, boxShadow:"0 3px 12px rgba(29,53,87,.28)" },
    gold:   { background:`linear-gradient(135deg,${P.gold},${P.amber})`, color:P.white, boxShadow:"0 3px 12px rgba(160,120,48,.3)" },
    outline:{ background:"transparent", color:P.navy, border:`1.5px solid ${P.border}`, boxShadow:"none" },
    ghost:  { background:"transparent", color:P.muted, border:"none", boxShadow:"none", padding:"8px 14px" },
    green:  { background:`linear-gradient(135deg,${P.green},#1E8B60)`, color:P.white, boxShadow:"0 3px 12px rgba(27,112,80,.25)" },
  };
  return (
    <button onClick={onClick} disabled={disabled} style={{
      display:"inline-flex", alignItems:"center", gap:8, padding:"10px 22px",
      borderRadius:8, fontSize:13.5, fontWeight:600,
      cursor:disabled?"not-allowed":"pointer", border:"none", transition:"all .2s",
      fontFamily:"'Source Sans 3',sans-serif", opacity:disabled?0.5:1,
      ...variants[variant], ...extraStyle,
    }}>
      {children}
    </button>
  );
}

function Card({ children, extraStyle={}, className="" }) {
  return (
    <div className={className} style={{ background:P.paper, border:`1px solid ${P.border}`,
      borderRadius:14, padding:28, boxShadow:"0 2px 18px rgba(29,53,87,.06)", ...extraStyle }}>
      {children}
    </div>
  );
}

function SectionHead({ title, sub, accent=false }) {
  return (
    <div style={{ marginBottom:20 }}>
      <h2 style={{ ...fs.heading, fontSize:26, fontWeight:700, marginBottom:4 }}>{title}</h2>
      {sub && <p style={{ fontSize:14, color:P.muted }}>{sub}</p>}
      <div style={{ width:40, height:3, background:accent?P.gold:P.navy, borderRadius:2, marginTop:10 }} />
    </div>
  );
}

function Spinner() {
  return (
    <div style={{ width:22, height:22, borderRadius:"50%",
      border:`3px solid ${P.border}`, borderTopColor:P.gold,
      animation:"spin .7s linear infinite", flexShrink:0 }} />
  );
}

// ─── HEADER ───────────────────────────────────────────────────────────────────
function Header({ step, totalSteps, onAdminClick }) {
  return (
    <div style={{ background:`linear-gradient(135deg,${P.navy} 0%,#24487A 100%)`,
      padding:"16px 28px", display:"flex", alignItems:"center",
      position:"relative", boxShadow:"0 2px 20px rgba(0,0,0,.22)" }}>
      <div style={{ display:"flex", alignItems:"center", gap:12 }}>
        <img src="/logow.png" alt="logo" style={{ height:50 }} />
      </div>
      <div style={{ position:"absolute", left:"50%", transform:"translateX(-50%)",
        textAlign:"center", pointerEvents:"none" }}>
        <div style={{ fontSize:10, letterSpacing:".14em", textTransform:"uppercase",
          color:"rgba(255,255,255,.6)", marginBottom:2 }}>
          Sacred Heart College (Autonomous) · Kochi
        </div>
        <div style={{ fontSize:14, fontWeight:600, color:P.white }}>
          P.G. Dept. of Psychology — Strong Interest Explorer
        </div>
      </div>
      <div style={{ marginLeft:"auto", display:"flex", alignItems:"center", gap:12 }}>
        {step > 0 && step < totalSteps && (
          <div style={{ display:"flex", gap:5 }}>
            {Array.from({ length:totalSteps-1 }, (_,i) => (
              <div key={i} style={{ width:i===step-1?22:7, height:7, borderRadius:4,
                background:i<step?P.gold:"rgba(255,255,255,.22)", transition:"all .3s" }} />
            ))}
          </div>
        )}
        <button onClick={onAdminClick} style={{ padding:"6px 14px", borderRadius:7,
          border:"1px solid rgba(255,255,255,.3)", background:"rgba(255,255,255,.1)",
          color:"rgba(255,255,255,.85)", fontSize:11, fontWeight:600, cursor:"pointer",
          fontFamily:"'Source Sans 3',sans-serif", letterSpacing:".05em" }}>
          🔒 Admin
        </button>
      </div>
    </div>
  );
}

// ─── WELCOME ──────────────────────────────────────────────────────────────────
function Welcome({ onNext }) {
  const [u, setU] = useState({ name:"", age:"", gender:"" });
  const ok = u.name.trim() && u.age.trim() && u.gender;
  return (
    <div style={{ maxWidth:900, margin:"0 auto", padding:"48px 24px 64px" }} className="fade-up">
      <div style={{ textAlign:"center", marginBottom:48 }}>
        <div style={{ display:"inline-flex", alignItems:"center", gap:8, padding:"5px 16px",
          background:`${P.navy}10`, border:`1px solid ${P.border}`, borderRadius:99,
          fontSize:11, fontWeight:600, letterSpacing:".1em", textTransform:"uppercase",
          color:P.navy, marginBottom:20 }}>Career Interest Assessment</div>
        <h1 style={{ ...fs.heading, fontSize:52, fontWeight:800, lineHeight:1.1, marginBottom:16 }}>
          Strong Interest<br /><span style={{ color:P.gold }}>Explorer</span>
        </h1>
        <p style={{ fontSize:16, color:P.muted, maxWidth:480, margin:"0 auto 32px", lineHeight:1.7 }}>
          Discover your interest profile across six career themes based on Holland's RIASEC model.
          Takes 10–15 minutes.
        </p>
        <div style={{ display:"flex", justifyContent:"center", gap:28, flexWrap:"wrap" }}>
          {[["📝","140 items"],["⏱️","10–15 min"],["🎯","6 RIASEC themes"],["📊","Full career report"]].map(([ic,lb])=>(
            <div key={lb} style={{ display:"flex", alignItems:"center", gap:6,
              fontSize:13, color:P.muted, fontWeight:500 }}>{ic} {lb}</div>
          ))}
        </div>
      </div>
      <Card extraStyle={{ maxWidth:460, margin:"0 auto" }} className="fade-up-2">
        <SectionHead title="Your Details" sub="Used only for departmental records" />
        <div style={{ display:"flex", flexDirection:"column", gap:16 }}>
          {[["Full Name","name","text","e.g. Priya Sharma"],["Age","age","number","e.g. 21"]].map(([lbl,key,type,ph])=>(
            <div key={key}>
              <label style={{ ...fs.label, display:"block", marginBottom:6 }}>{lbl}</label>
              <input type={type} placeholder={ph} value={u[key]} style={INP}
                onFocus={e=>e.target.style.borderColor=P.gold}
                onBlur={e=>e.target.style.borderColor=P.border}
                onChange={e=>setU({...u,[key]:e.target.value})} />
            </div>
          ))}
          <div>
            <label style={{ ...fs.label, display:"block", marginBottom:6 }}>Gender</label>
            <select value={u.gender} style={{ ...INP, cursor:"pointer" }}
              onFocus={e=>e.target.style.borderColor=P.gold}
              onBlur={e=>e.target.style.borderColor=P.border}
              onChange={e=>setU({...u,gender:e.target.value})}>
              <option value="">Select gender</option>
              {["Male","Female","Non-binary","Prefer not to say"].map(g=>(
                <option key={g}>{g}</option>
              ))}
            </select>
          </div>
        </div>
        <div style={{ marginTop:24 }}>
          <Btn variant="gold" onClick={()=>onNext(u)} disabled={!ok}
            extraStyle={{ width:"100%", justifyContent:"center" }}>
            Begin Assessment →
          </Btn>
        </div>
      </Card>
    </div>
  );
}

// ─── INSTRUCTIONS ─────────────────────────────────────────────────────────────
function Instructions({ onNext }) {
  return (
    <div style={{ maxWidth:700, margin:"0 auto", padding:"40px 24px 64px" }} className="fade-up">
      <Card>
        <SectionHead title="Taking the Strong Interest Explorer" accent />
        <p style={{ ...fs.body, marginBottom:24 }}>
          The next three pages list many different <strong>jobs, school subjects, and activities</strong>.
          If you like an item, place a check in the box next to the item.
          If you do not like an item, leave the box empty.
        </p>
        <div style={{ display:"flex", flexDirection:"column", gap:10, marginBottom:24 }}>
          {[
            ["✅","Check the item if you like it — leave it blank if you do not."],
            ["🔢","It does not matter how many or how few items you check."],
            ["⚡","Give the first answer that comes to mind and work quickly, but consider each item."],
            ["🎓","Do not worry about whether you would be good at it or are trained for it. This is not a test of abilities."],
            ["💰","Don't think about salary or career advancement."],
            ["🔄","There are no right or wrong answers. Your interests can change and develop over time."],
          ].map(([ic,tx])=>(
            <div key={tx} style={{ display:"flex", gap:12, alignItems:"flex-start",
              padding:"10px 14px", background:`${P.navy}05`, borderRadius:8,
              border:`1px solid ${P.border}` }}>
              <span style={{ fontSize:16, flexShrink:0 }}>{ic}</span>
              <span style={{ ...fs.body, fontSize:14 }}>{tx}</span>
            </div>
          ))}
        </div>
        <div style={{ padding:"14px 18px", background:`${P.gold}12`, border:`1px solid ${P.gold}40`,
          borderRadius:10, fontSize:13, color:P.navy, marginBottom:28, lineHeight:1.6 }}>
          <strong>Note:</strong> A "high" score simply means that you <em>like</em> the area.
          A "low" score does not mean you should avoid an area — low interest may be due to lack of experience.
        </div>
        <Btn variant="primary" onClick={onNext}>Start Assessment →</Btn>
      </Card>
    </div>
  );
}

// ─── QUESTIONNAIRE ────────────────────────────────────────────────────────────
function QuestionPage({ qPage, resp, toggle }) {
  const pageData = Q_PAGES[qPage];
  const totalOnPage = pageData.sections.length * 20;
  const doneOnPage = pageData.sections.reduce((sum, s) =>
    sum + s.pairs.reduce((ps,_,i) =>
      ps + (resp[`${s.lCol}${i+1}`]?1:0) + (resp[`${s.rCol}${i+1}`]?1:0), 0), 0);

  return (
    <div>
      <div style={{ background:P.off, borderBottom:`1px solid ${P.border}`,
        padding:"10px 24px", display:"flex", alignItems:"center", justifyContent:"space-between" }}>
        <span style={fs.label}>{pageData.label}</span>
        <span style={{ fontSize:13, color:P.gold, fontWeight:600 }}>
          {doneOnPage} / {totalOnPage} checked on this page
        </span>
      </div>
      <div style={{ maxWidth:1200, margin:"0 auto", padding:"24px 20px 48px" }}>
        <div style={{
          display:"grid",
          gridTemplateColumns:pageData.sections.length===3?"repeat(3,1fr)":"repeat(2,1fr)",
          gap:20, alignItems:"start",
        }}>
          {pageData.sections.map(sec=>(
            <ColPairPanel key={sec.lCol+sec.rCol} sec={sec} resp={resp} toggle={toggle} />
          ))}
        </div>
      </div>
    </div>
  );
}

function ColPairPanel({ sec, resp, toggle }) {
  const lMeta=COLS[sec.lCol], rMeta=COLS[sec.rCol];
  const lColor=TC[lMeta.theme], rColor=TC[rMeta.theme];
  const items = sec.pairs.flatMap((pair,i) => [
    { num:2*i+1, text:pair[0], col:sec.lCol, key:`${sec.lCol}${i+1}`, color:lColor },
    { num:2*i+2, text:pair[1], col:sec.rCol, key:`${sec.rCol}${i+1}`, color:rColor },
  ]);
  const lChecked = sec.pairs.filter((_,i)=>resp[`${sec.lCol}${i+1}`]).length;
  const rChecked = sec.pairs.filter((_,i)=>resp[`${sec.rCol}${i+1}`]).length;

  return (
    <div style={{ background:P.paper, border:`1px solid ${P.border}`,
      borderRadius:12, overflow:"hidden", boxShadow:"0 1px 10px rgba(0,0,0,.05)" }}>
      <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr" }}>
        {[[sec.lCol,lMeta,lColor,lChecked],[sec.rCol,rMeta,rColor,rChecked]].map(([c,meta,color,cnt])=>(
          <div key={c} style={{ padding:"10px 12px", background:`${color}12`,
            borderBottom:`2px solid ${color}`,
            borderRight:c===sec.lCol?`1px solid ${P.border}`:"none" }}>
            <div style={{ display:"flex", alignItems:"center", gap:6, marginBottom:2 }}>
              <span style={{ fontSize:14 }}>{meta.icon}</span>
              <div style={{ width:22, height:22, borderRadius:6, background:color,
                color:P.white, display:"flex", alignItems:"center", justifyContent:"center",
                fontSize:11, fontWeight:800, flexShrink:0 }}>{c}</div>
              <span style={{ fontSize:11, fontWeight:700, color:P.navy, lineHeight:1.2 }}>{meta.name}</span>
            </div>
            <div style={{ fontSize:10, color:P.muted }}>{meta.theme} · {cnt}/10 checked</div>
          </div>
        ))}
      </div>
      {items.map((item,idx)=>{
        const chk=!!resp[item.key];
        return (
          <div key={item.key} onClick={()=>toggle(item.key)}
            style={{ display:"flex", alignItems:"center", gap:7, padding:"6px 10px",
              cursor:"pointer", transition:"background .12s",
              background:chk?`${item.color}10`:"transparent",
              borderBottom:idx<19?`1px solid ${P.border}44`:"none" }}>
            <span style={{ fontSize:10, color:P.muted, minWidth:18, textAlign:"right",
              flexShrink:0, fontVariantNumeric:"tabular-nums" }}>{item.num}</span>
            <div style={{ width:17, height:17, borderRadius:4, flexShrink:0,
              background:chk?item.color:`${item.color}18`,
              border:`1px solid ${item.color}55`,
              display:"flex", alignItems:"center", justifyContent:"center" }}>
              <span style={{ fontSize:8, fontWeight:800, color:chk?P.white:item.color }}>{item.col}</span>
            </div>
            <span style={{ flex:1, fontSize:12.5, lineHeight:1.35,
              color:chk?P.text:"#5a5450", fontWeight:chk?500:400 }}>{item.text}</span>
            <div style={{ width:16, height:16, borderRadius:4, flexShrink:0,
              transition:"all .12s", background:chk?item.color:"transparent",
              border:`1.5px solid ${chk?item.color:P.border}`,
              display:"flex", alignItems:"center", justifyContent:"center" }}>
              {chk&&<span style={{ color:P.white, fontSize:10, fontWeight:700, lineHeight:1 }}>✓</span>}
            </div>
          </div>
        );
      })}
      <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr",
        borderTop:`1px solid ${P.border}`, background:P.off }}>
        {[[sec.lCol,lColor,lChecked],[sec.rCol,rColor,rChecked]].map(([c,color,cnt])=>(
          <div key={c} style={{ padding:"8px 11px", display:"flex", alignItems:"center",
            justifyContent:"space-between",
            borderRight:c===sec.lCol?`1px solid ${P.border}`:"none" }}>
            <span style={{ ...fs.label, fontSize:10 }}>Total Column {c}</span>
            <span style={{ fontSize:20, fontWeight:800, color,
              fontFamily:"'Playfair Display',serif" }}>{cnt}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

// ─── RESULTS ──────────────────────────────────────────────────────────────────
function Results({ user, col, dom }) {
  const [tab, setTab]       = useState(0);
  const [learn, setLearn]   = useState({});
  const t3    = topThree(dom);
  const hCode = hollandCodeFor(dom);
  const t3c   = topCols(col);
  const tabs  = ["📊 Your Interests Chart","🎯 Interest Profiles","🗺️ Career Choices & Next Steps"];

  return (
    <div>
      {/* Banner */}
      <div style={{ background:`linear-gradient(135deg,${P.navy} 0%,#274B82 100%)`,
        padding:"28px 32px", color:P.white }}>
        <div style={{ maxWidth:1100, margin:"0 auto", display:"flex",
          alignItems:"center", justifyContent:"space-between", flexWrap:"wrap", gap:20 }}>
          <div>
            <div style={{ fontSize:11, letterSpacing:".12em", textTransform:"uppercase",
              color:P.amber, fontWeight:600, marginBottom:6 }}>Your Interest Profile</div>
            <h2 style={{ fontFamily:"'Playfair Display',serif", fontSize:32,
              fontWeight:700, marginBottom:4 }}>{user.name}</h2>
            <div style={{ fontSize:14, color:"rgba(255,255,255,.7)" }}>
              Age {user.age} · {user.gender}
            </div>
          </div>
          <div style={{ textAlign:"center" }}>
            <div style={{ fontSize:10, letterSpacing:".1em", textTransform:"uppercase",
              color:"rgba(255,255,255,.55)", marginBottom:8 }}>Holland Code</div>
            <div style={{ display:"flex", gap:8 }}>
              {t3.map((d,i)=>(
                <div key={d} style={{ width:52, height:52, borderRadius:12,
                  background:i===0?P.gold:i===1?P.amber+"99":P.amber+"55",
                  display:"flex", flexDirection:"column", alignItems:"center",
                  justifyContent:"center",
                  boxShadow:i===0?`0 4px 14px ${P.gold}55`:"none" }}>
                  <span style={{ fontSize:22, fontWeight:800,
                    fontFamily:"'Playfair Display',serif", color:P.white, lineHeight:1 }}>{d[0]}</span>
                  <span style={{ fontSize:8, color:"rgba(255,255,255,.7)", marginTop:2 }}>#{i+1}</span>
                </div>
              ))}
            </div>
          </div>
          <div>
            {t3.map((d,i)=>(
              <div key={d} style={{ display:"flex", alignItems:"center", gap:8, marginBottom:i<2?6:0 }}>
                <span style={{ fontSize:14 }}>{["🥇","🥈","🥉"][i]}</span>
                <span style={{ fontSize:14,
                  color:i===0?P.white:"rgba(255,255,255,.75)",
                  fontWeight:i===0?600:400 }}>{d} — {dom[d]} pts</span>
              </div>
            ))}
          </div>
          <button onClick={()=>window.print()} className="no-print"
            style={{ padding:"9px 18px", background:"rgba(255,255,255,.15)",
              border:"1px solid rgba(255,255,255,.3)", borderRadius:8, color:P.white,
              fontSize:13, fontWeight:600, cursor:"pointer",
              fontFamily:"'Source Sans 3',sans-serif" }}>
            🖨️ Print / Save PDF
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div style={{ background:P.paper, borderBottom:`1px solid ${P.border}`,
        padding:"0 24px", display:"flex", gap:0, overflowX:"auto" }} className="no-print">
        {tabs.map((t,i)=>(
          <button key={t} onClick={()=>setTab(i)} style={{
            padding:"14px 22px", border:"none", background:"transparent", cursor:"pointer",
            fontSize:13, fontWeight:600, color:i===tab?P.navy:P.muted,
            borderBottom:`2px solid ${i===tab?P.gold:"transparent"}`,
            transition:"all .2s", whiteSpace:"nowrap",
            fontFamily:"'Source Sans 3',sans-serif" }}>
            {t}
          </button>
        ))}
      </div>

      <div style={{ maxWidth:1100, margin:"0 auto", padding:"32px 20px 64px" }}>
        {tab===0 && <ChartTab col={col} dom={dom} t3={t3} />}
        {tab===1 && <ProfilesTab col={col} t3c={t3c} learn={learn} setLearn={setLearn} />}
        {tab===2 && <CareerPlanTab col={col} dom={dom} t3={t3} learn={learn} user={user} />}
      </div>

      {/*
        THE PRINT REPORT IS RENDERED VIA A REACT PORTAL.
        createPortal attaches #print-root directly to document.body, making it
        a SIBLING — not a child — of #app-root. Because CSS cascading only flows
        downward through the DOM, hiding #app-root with display:none has zero
        effect on this sibling element. The @media print rule then reveals it.
      */}
      <PrintReport user={user} col={col} dom={dom} t3={t3} hCode={hCode} learn={learn} />
    </div>
  );
}

// ─── CHART TAB ────────────────────────────────────────────────────────────────
function ChartTab({ col, dom, t3 }) {
  const ALL_COLS = ["A","B","C","D","E","F","G","H","I","J","K","L","M","N"];
  const radarData = Object.entries(DOMAINS).map(([d,{max}])=>({
    subject:d, value:Math.round(((dom[d]||0)/max)*10), fullMark:10,
  }));

  return (
    <div className="fade-up">
      <Card extraStyle={{ marginBottom:24, overflowX:"auto" }}>
        <SectionHead title="YOUR INTERESTS"
          sub="Scores from columns A–N. Highlighted cells show your score." accent />
        <div style={{ display:"grid", gridTemplateColumns:"repeat(14,1fr)", gap:2, marginBottom:4 }}>
          {Object.entries(DOMAINS).map(([d,{cols,sub}])=>(
            <div key={d} style={{ gridColumn:`span ${cols.length}`, background:TC[d],
              borderRadius:"6px 6px 0 0", padding:"6px 4px", textAlign:"center" }}>
              <div style={{ fontSize:10, fontWeight:700, color:P.white, lineHeight:1.2 }}>{d}</div>
              <div style={{ fontSize:8, color:"rgba(255,255,255,.75)" }}>({sub})</div>
            </div>
          ))}
        </div>
        <div style={{ display:"grid", gridTemplateColumns:"repeat(14,1fr)", gap:2, marginBottom:2 }}>
          {ALL_COLS.map(c=>{
            const meta=COLS[c], color=TC[meta.theme];
            return (
              <div key={c} style={{ background:`${color}15`, border:`1px solid ${color}40`,
                borderRadius:"0 0 4px 4px", padding:"4px 2px", textAlign:"center" }}>
                <div style={{ fontSize:11, fontWeight:800, color,
                  fontFamily:"'Playfair Display',serif" }}>{c}</div>
                <div style={{ fontSize:7.5, color:P.muted, lineHeight:1.2, marginTop:1 }}>
                  {meta.name.split(" ").slice(0,2).join(" ")}
                </div>
              </div>
            );
          })}
        </div>
        {Array.from({length:11},(_,row)=>{
          const score=10-row;
          return (
            <div key={score} style={{ display:"grid", gridTemplateColumns:"repeat(14,1fr)", gap:2, marginBottom:2 }}>
              {ALL_COLS.map(c=>{
                const s=col[c]||0, isCircled=s===score, color=TC[COLS[c].theme];
                return (
                  <div key={c} style={{ height:26, borderRadius:4,
                    display:"flex", alignItems:"center", justifyContent:"center",
                    background:isCircled?color:`${color}08`,
                    border:isCircled?`2px solid ${color}`:`1px solid ${color}20`,
                    position:"relative", zIndex:isCircled?2:1 }}>
                    <span style={{ fontSize:12, fontWeight:isCircled?800:400,
                      color:isCircled?P.white:`${color}55` }}>{score}</span>
                  </div>
                );
              })}
            </div>
          );
        })}
        <div style={{ display:"grid", gridTemplateColumns:"repeat(14,1fr)", gap:2, marginTop:4 }}>
          {ALL_COLS.map(c=>(
            <div key={c} style={{ textAlign:"center", fontSize:11, fontWeight:700,
              color:TC[COLS[c].theme], padding:"4px 0" }}>{c}</div>
          ))}
        </div>
        <p style={{ fontSize:12, color:P.muted, marginTop:14, fontStyle:"italic" }}>
          ↑ Highlighted cells = your score in each column. Higher scores suggest more interest.
        </p>
      </Card>

      <div style={{ display:"grid", gridTemplateColumns:"repeat(3,1fr)", gap:12, marginBottom:24 }}>
        {Object.entries(DOMAINS).map(([d,{max,sub}])=>{
          const s=dom[d]||0, pct=Math.round((s/max)*100), color=TC[d], isTop=t3.includes(d);
          return (
            <div key={d} style={{ background:isTop?`${color}10`:P.paper,
              border:`1.5px solid ${isTop?color+"55":P.border}`, borderRadius:12, padding:"14px 16px" }}>
              <div style={{ display:"flex", justifyContent:"space-between", alignItems:"flex-start", marginBottom:8 }}>
                <div>
                  <div style={{ fontSize:13, fontWeight:700, color:P.navy }}>{d}</div>
                  <div style={{ fontSize:11, color:P.muted }}>{sub}</div>
                </div>
                <div style={{ fontSize:22, fontWeight:800, color,
                  fontFamily:"'Playfair Display',serif" }}>{s}</div>
              </div>
              <div style={{ height:5, background:`${color}20`, borderRadius:99 }}>
                <div style={{ height:"100%", width:`${pct}%`, background:color, borderRadius:99 }} />
              </div>
              <div style={{ display:"flex", justifyContent:"space-between", marginTop:4 }}>
                <span style={{ fontSize:10, color:P.muted }}>Score: {s}/{max}</span>
                {isTop && <Pill color={color} small>Top Interest</Pill>}
              </div>
            </div>
          );
        })}
      </div>

      <Card>
        <SectionHead title="Interest Profile Radar"
          sub="Scores normalised to a 10-point scale across all six themes" />
        <ResponsiveContainer width="100%" height={320}>
          <RadarChart data={radarData} margin={{top:10,right:40,bottom:10,left:40}}>
            <PolarGrid stroke={P.border} />
            <PolarAngleAxis dataKey="subject"
              tick={{ fontSize:13, fill:P.navy,
                fontFamily:"'Source Sans 3',sans-serif", fontWeight:600 }} />
            <PolarRadiusAxis domain={[0,10]} tick={false} axisLine={false} />
            <Radar dataKey="value" stroke={P.gold} fill={P.gold}
              fillOpacity={0.22} strokeWidth={2.5} />
          </RadarChart>
        </ResponsiveContainer>
      </Card>
    </div>
  );
}

// ─── PROFILES TAB ─────────────────────────────────────────────────────────────
function ProfilesTab({ col, t3c, learn, setLearn }) {
  const [open, setOpen] = useState(t3c[0]);
  const sorted = Object.keys(COLS).sort((a,b)=>(col[b]||0)-(col[a]||0));

  return (
    <div className="fade-up">
      <Card extraStyle={{ marginBottom:20 }}>
        <SectionHead title="Learning about Your Interests"
          sub="Read each profile. Circle careers that interest you and decide if you want to learn more." accent />
        <p style={{ ...fs.body, fontSize:13 }}>
          For each area below, review the <strong>Interests description</strong>, note{" "}
          <strong>College Majors &amp; Technical Training Programmes</strong> and{" "}
          <strong>Occupations</strong> that appeal to you, then decide:{" "}
          <strong style={{ color:P.gold }}>Do you want to learn more about this area?</strong>
        </p>
      </Card>
      <div style={{ display:"flex", gap:6, flexWrap:"wrap", marginBottom:20 }}>
        {sorted.map(c=>{
          const meta=COLS[c], color=TC[meta.theme], s=col[c]||0, lv=learn[c];
          return (
            <button key={c} onClick={()=>setOpen(c)} style={{
              display:"flex", alignItems:"center", gap:6, padding:"7px 12px",
              border:`1.5px solid ${c===open?color:P.border}`,
              borderRadius:8, background:c===open?`${color}12`:P.white,
              cursor:"pointer", transition:"all .2s",
              fontFamily:"'Source Sans 3',sans-serif" }}>
              <div style={{ width:22, height:22, borderRadius:6, background:color,
                display:"flex", alignItems:"center", justifyContent:"center",
                fontSize:11, fontWeight:800, color:P.white }}>{c}</div>
              <span style={{ fontSize:12, fontWeight:600,
                color:c===open?P.navy:P.muted }}>{s}</span>
              {lv && <span style={{ fontSize:9,
                color:lv==="yes"?P.green:lv==="maybe"?P.gold:P.red,
                fontWeight:700, textTransform:"uppercase" }}>
                {lv==="yes"?"✓YES":lv==="maybe"?"~MAY":"✕NO"}
              </span>}
            </button>
          );
        })}
      </div>
      {open && (
        <ColProfileCard col={open} score={col[open]||0} learn={learn} setLearn={setLearn} />
      )}
    </div>
  );
}

function ColProfileCard({ col, score, learn, setLearn }) {
  const meta=COLS[col], color=TC[meta.theme], lv=learn[col];
  return (
    <Card extraStyle={{ borderTop:`4px solid ${color}` }} className="fade-up">
      <div style={{ display:"flex", alignItems:"flex-start", gap:16, marginBottom:20, flexWrap:"wrap" }}>
        <div style={{ width:48, height:48, borderRadius:12, background:color,
          display:"flex", alignItems:"center", justifyContent:"center",
          fontSize:22, flexShrink:0 }}>{meta.icon}</div>
        <div style={{ flex:1 }}>
          <div style={{ display:"flex", alignItems:"center", gap:10, flexWrap:"wrap", marginBottom:4 }}>
            <h3 style={{ ...fs.heading, fontSize:24, fontWeight:700 }}>{meta.name}</h3>
            <Pill color={color}>{meta.theme}</Pill>
            <Pill color={color} small>Column {col}</Pill>
          </div>
          <div style={{ display:"flex", alignItems:"center", gap:12 }}>
            <span style={{ fontSize:13, color:P.muted }}>Your score:</span>
            <div style={{ display:"flex", gap:3 }}>
              {Array.from({length:10},(_,i)=>(
                <div key={i} style={{ width:18, height:18, borderRadius:4,
                  background:i<score?color:`${color}20`,
                  border:`1px solid ${i<score?color:`${color}40`}` }} />
              ))}
            </div>
            <span style={{ fontSize:18, fontWeight:800, color,
              fontFamily:"'Playfair Display',serif" }}>{score}/10</span>
          </div>
        </div>
      </div>
      <div style={{ padding:"14px 16px", background:`${color}08`, border:`1px solid ${color}20`,
        borderRadius:10, marginBottom:20 }}>
        <div style={{ ...fs.label, marginBottom:6 }}>Interests</div>
        <p style={fs.body}>{meta.interests}</p>
      </div>
      <div style={{ display:"grid", gridTemplateColumns:"repeat(3,1fr)", gap:14, marginBottom:24 }}>
        {[
          {title:"College Majors & Technical Training Programmes", items:meta.majors},
          {title:"Occupations", items:meta.occupations},
          {title:"Activities (job, extracurricular, or volunteer)", items:meta.activities},
        ].map(({title,items})=>(
          <div key={title} style={{ background:P.white, border:`1px solid ${P.border}`,
            borderRadius:10, padding:14 }}>
            <div style={{ ...fs.label, marginBottom:10, fontSize:10 }}>{title}</div>
            {items.map(item=>(
              <div key={item} style={{ fontSize:12.5, color:P.text, padding:"4px 0",
                borderBottom:`1px solid ${P.border}55`, lineHeight:1.4 }}>• {item}</div>
            ))}
          </div>
        ))}
      </div>
      <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between",
        padding:"14px 18px", background:P.off, border:`1px solid ${P.border}`,
        borderRadius:10, flexWrap:"wrap", gap:12 }}>
        <span style={{ fontSize:14, fontWeight:600, color:P.navy }}>
          Do you want to learn more about this area?
        </span>
        <div style={{ display:"flex", gap:8 }}>
          {[["yes","YES",P.green],["maybe","MAYBE",P.gold],["no","NO",P.red]].map(([val,label,clr])=>(
            <button key={val}
              onClick={()=>setLearn(l=>({...l,[col]:l[col]===val?undefined:val}))}
              style={{ padding:"7px 20px", borderRadius:8,
                border:`2px solid ${lv===val?clr:P.border}`,
                background:lv===val?clr:P.white,
                color:lv===val?P.white:P.muted,
                fontSize:13, fontWeight:700, cursor:"pointer", transition:"all .2s",
                fontFamily:"'Source Sans 3',sans-serif", letterSpacing:".06em" }}>
              {label}
            </button>
          ))}
        </div>
      </div>
    </Card>
  );
}

// ─── CAREER PLAN TAB ──────────────────────────────────────────────────────────
function CareerPlanTab({ col, dom, t3, learn, user }) {
  const yesCols   = Object.entries(learn).filter(([,v])=>v==="yes").map(([c])=>c);
  const maybeCols = Object.entries(learn).filter(([,v])=>v==="maybe").map(([c])=>c);
  const allSel    = [...yesCols,...maybeCols];
  const planCols  = allSel.length > 0 ? allSel : topCols(col);

  return (
    <div className="fade-up">
      <Card extraStyle={{ marginBottom:24, borderLeft:`4px solid ${P.gold}` }}>
        <SectionHead title="Career Choices & Future Actions"
          sub="Personalised next steps based on your interest profile — pages 13–14 of the manual" accent />
        <p style={{ ...fs.body, marginBottom:16 }}>
          Your next step is <strong>active learning</strong> — gathering information about the jobs,
          subjects, and activities that match your interests.
        </p>
        {allSel.length===0 ? (
          <div style={{ padding:"12px 16px", background:`${P.amber}15`,
            border:`1px solid ${P.amber}40`, borderRadius:8, fontSize:13, color:P.navy }}>
            💡 Go to <strong>"Interest Profiles"</strong> and click <strong>YES</strong> or{" "}
            <strong>MAYBE</strong> to personalise this plan. Showing your top-scoring columns for now.
          </div>
        ) : (
          <div style={{ display:"flex", gap:8, flexWrap:"wrap" }}>
            {yesCols.map(c=>(
              <div key={c} style={{ display:"flex", alignItems:"center", gap:6, padding:"5px 12px",
                background:`${P.green}15`, border:`1px solid ${P.green}40`, borderRadius:8 }}>
                <span style={{ fontSize:11, fontWeight:700, color:P.green }}>YES</span>
                <span style={{ fontSize:12, color:P.navy, fontWeight:500 }}>{c} – {COLS[c].name}</span>
              </div>
            ))}
            {maybeCols.map(c=>(
              <div key={c} style={{ display:"flex", alignItems:"center", gap:6, padding:"5px 12px",
                background:`${P.gold}15`, border:`1px solid ${P.gold}40`, borderRadius:8 }}>
                <span style={{ fontSize:11, fontWeight:700, color:P.gold }}>MAYBE</span>
                <span style={{ fontSize:12, color:P.navy, fontWeight:500 }}>{c} – {COLS[c].name}</span>
              </div>
            ))}
          </div>
        )}
      </Card>

      {planCols.map(c=><InterestPlanCard key={c} colKey={c} score={col[c]||0} />)}
      <OccupationExplorer planCols={planCols} />
      <SchoolResearchCard planCols={planCols} user={user} />
      <GatherInfoCard />

      <div style={{ padding:"14px 18px", background:`${P.navy}08`,
        border:`1px solid ${P.border}`, borderRadius:10, fontSize:12,
        color:P.muted, lineHeight:1.7, textAlign:"center" }}>
        <strong style={{ color:P.navy }}>Important:</strong> This is an exploratory tool, not a diagnostic
        instrument. Results reflect current interests which may change with experience.
        Discuss your results with a faculty counsellor for comprehensive career guidance.
      </div>
    </div>
  );
}

function InterestPlanCard({ colKey, score }) {
  const meta=COLS[colKey], color=TC[meta.theme];
  const SK=`sie_plan_${colKey}`;
  const [notes, setNotes] = useState(()=>{
    try{ return JSON.parse(localStorage.getItem(SK))||{activities:"",majors:"",occupations:""}; }
    catch{ return {activities:"",majors:"",occupations:""}; }
  });
  const save = n => {
    setNotes(n);
    try{ localStorage.setItem(SK,JSON.stringify(n)); }catch{}
  };
  return (
    <Card extraStyle={{ marginBottom:20, borderLeft:`4px solid ${color}` }}>
      <div style={{ display:"flex", alignItems:"center", gap:12, marginBottom:16 }}>
        <span style={{ fontSize:20 }}>{meta.icon}</span>
        <div>
          <h4 style={{ ...fs.heading, fontSize:20, fontWeight:700 }}>{meta.name}</h4>
          <div style={{ display:"flex", gap:8, marginTop:4 }}>
            <Pill color={color}>{meta.theme}</Pill>
            <Pill color={color} small>Score: {score}/10</Pill>
          </div>
        </div>
      </div>
      <div style={{ display:"grid", gridTemplateColumns:"repeat(2,1fr)", gap:16, marginBottom:16 }}>
        <div>
          <div style={{ ...fs.label, marginBottom:8 }}>Suggested activities to explore</div>
          {meta.activities.map(a=>(
            <div key={a} style={{ fontSize:12.5, padding:"5px 0",
              borderBottom:`1px solid ${P.border}55`, color:P.text }}>• {a}</div>
          ))}
        </div>
        <div>
          <div style={{ ...fs.label, marginBottom:8 }}>Suggested occupations to research</div>
          {meta.occupations.slice(0,6).map(o=>(
            <div key={o} style={{ fontSize:12.5, padding:"5px 0",
              borderBottom:`1px solid ${P.border}55`, color:P.text }}>• {o}</div>
          ))}
        </div>
      </div>
      <div style={{ background:P.off, border:`1px solid ${P.border}`, borderRadius:10, padding:16 }}>
        <div style={{ fontSize:12, fontWeight:600, color:P.navy, marginBottom:12 }}>
          📋 My notes for this interest area
          <span style={{ fontSize:10, color:P.green, fontWeight:400, marginLeft:8 }}>● Auto-saved</span>
        </div>
        <div style={{ display:"flex", flexDirection:"column", gap:10 }}>
          {[
            ["Activities I want to try:","activities"],
            ["College major or technical programme I want to research:","majors"],
            ["Occupation(s) I want to explore:","occupations"],
          ].map(([lbl,key])=>(
            <div key={key}>
              <label style={{ ...fs.label, fontSize:10, display:"block", marginBottom:4 }}>{lbl}</label>
              <input value={notes[key]} onChange={e=>save({...notes,[key]:e.target.value})}
                placeholder="Write your thoughts here…"
                style={{ ...INP, padding:"8px 12px", fontSize:13 }} />
            </div>
          ))}
        </div>
      </div>
    </Card>
  );
}

function OccupationExplorer({ planCols }) {
  const [sel, setSel] = useState({});
  return (
    <Card extraStyle={{ marginBottom:24 }}>
      <SectionHead title="Select Occupations to Research"
        sub="From your interest areas — tick at least one per area (page 14 of the manual)" />
      <div style={{ display:"grid", gridTemplateColumns:"repeat(2,1fr)", gap:16 }}>
        {planCols.map(c=>{
          const meta=COLS[c], color=TC[meta.theme];
          return (
            <div key={c} style={{ background:P.off, border:`1px solid ${P.border}`,
              borderRadius:10, padding:14 }}>
              <div style={{ display:"flex", alignItems:"center", gap:8, marginBottom:10 }}>
                <span style={{ fontSize:14 }}>{meta.icon}</span>
                <span style={{ fontSize:13, fontWeight:700, color }}>Col {c} – {meta.name}</span>
              </div>
              {meta.occupations.map(o=>{
                const k=`${c}:${o}`, chk=!!sel[k];
                return (
                  <div key={o} onClick={()=>setSel(s=>({...s,[k]:!s[k]}))}
                    style={{ display:"flex", alignItems:"center", gap:8, padding:"5px 8px",
                      cursor:"pointer", borderRadius:6,
                      background:chk?`${color}10`:"transparent", transition:"background .14s" }}>
                    <div style={{ width:14, height:14, borderRadius:3, flexShrink:0,
                      background:chk?color:P.white,
                      border:`1.5px solid ${chk?color:P.border}`,
                      display:"flex", alignItems:"center", justifyContent:"center" }}>
                      {chk&&<span style={{ color:P.white, fontSize:9, fontWeight:800 }}>✓</span>}
                    </div>
                    <span style={{ fontSize:12.5, color:P.text }}>{o}</span>
                  </div>
                );
              })}
            </div>
          );
        })}
      </div>
      {Object.values(sel).some(Boolean)&&(
        <div style={{ marginTop:16, padding:"12px 16px", background:`${P.green}10`,
          border:`1px solid ${P.green}35`, borderRadius:8 }}>
          <div style={{ fontSize:12, fontWeight:600, color:P.green, marginBottom:6 }}>
            Selected occupations to research:
          </div>
          {Object.entries(sel).filter(([,v])=>v).map(([k])=>{
            const [c,occ]=k.split(":");
            return (
              <div key={k} style={{ fontSize:13, color:P.text, padding:"2px 0" }}>
                • {occ}{" "}
                <span style={{ color:P.muted, fontSize:11 }}>(Col {c} – {COLS[c].name})</span>
              </div>
            );
          })}
        </div>
      )}
    </Card>
  );
}

// ─── SCHOOL RESEARCH CARD ─────────────────────────────────────────────────────
const SCHOOL_SK = "sie_schools_v1";

function SchoolResearchCard({ planCols, user }) {
  const empty=()=>({school:"",programme:"",source:""});
  const [schools, setSchools] = useState(()=>{
    try{
      const s=JSON.parse(localStorage.getItem(SCHOOL_SK));
      return s&&s.length===3?s:[empty(),empty(),empty()];
    }catch{ return [empty(),empty(),empty()]; }
  });
  const [savedMsg, setSavedMsg] = useState("");

  const update=(i,k,v)=>{
    const next=schools.map((r,j)=>j===i?{...r,[k]:v}:r);
    setSchools(next);
    try{ localStorage.setItem(SCHOOL_SK,JSON.stringify(next)); }catch{}
  };
  const handleSave=()=>{
    try{
      localStorage.setItem(SCHOOL_SK,JSON.stringify(schools));
      setSavedMsg("Saved ✓"); setTimeout(()=>setSavedMsg(""),2500);
    }catch{ setSavedMsg("Save failed"); }
  };
  const handleDownload=()=>{
    const date=new Date().toLocaleDateString("en-IN",{day:"2-digit",month:"long",year:"numeric"});
    let txt=`STRONG INTEREST EXPLORER — SCHOOL RESEARCH RECORD\n`;
    txt+=`Name: ${user?.name||"—"}   Age: ${user?.age||"—"}   Date: ${date}\n`;
    txt+=`Sacred Heart College (Autonomous), Kochi — P.G. Dept. of Psychology\n\n`;
    txt+=`Interest areas explored: ${planCols.map(c=>`${c} (${COLS[c].name})`).join(", ")}\n\n`;
    txt+=`${"─".repeat(60)}\n`;
    schools.forEach((r,i)=>{
      txt+=`\nSchool ${i+1}:\n`;
      txt+=`  Institution       : ${r.school||"—"}\n`;
      txt+=`  Programme Offered : ${r.programme||"—"}\n`;
      txt+=`  Source of Info    : ${r.source||"—"}\n`;
    });
    const blob=new Blob([txt],{type:"text/plain"});
    const url=URL.createObjectURL(blob);
    const a=document.createElement("a");
    a.href=url;
    a.download=`SIE_Schools_${(user?.name||"").replace(/\s+/g,"_")||"Record"}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <Card extraStyle={{ marginBottom:24 }}>
      <div style={{ display:"flex", alignItems:"flex-start", justifyContent:"space-between",
        flexWrap:"wrap", gap:12, marginBottom:4 }}>
        <SectionHead title="School Research"
          sub="Choose 3 schools and look for programmes that match your interests (page 14)" />
        <div style={{ display:"flex", gap:8, flexWrap:"wrap" }} className="no-print">
          {savedMsg && (
            <span style={{ fontSize:12, color:P.green, fontWeight:600, alignSelf:"center" }}>
              {savedMsg}
            </span>
          )}
          <Btn variant="outline" onClick={handleSave}
            extraStyle={{ padding:"8px 16px", fontSize:12 }}>💾 Save</Btn>
          <Btn variant="outline" onClick={handleDownload}
            extraStyle={{ padding:"8px 16px", fontSize:12 }}>⬇ Download</Btn>
          <Btn variant="outline" onClick={()=>window.print()}
            extraStyle={{ padding:"8px 16px", fontSize:12 }}>🖨️ Print / PDF</Btn>
        </div>
      </div>
      <p style={{ fontSize:13, color:P.muted, marginBottom:18, lineHeight:1.6 }}>
        If no programme specifically matches your interest (e.g. physical therapy), look for your broader
        interest area (e.g. Health and Science).{" "}
        <strong style={{ color:P.green }}>● Auto-saved in this browser.</strong>
      </p>
      <div style={{ marginBottom:16, padding:"12px 16px", background:`${P.gold}08`,
        border:`1px solid ${P.gold}30`, borderRadius:10 }}>
        <div style={{ ...fs.label, fontSize:10, color:P.gold, marginBottom:8 }}>
          Suggested programmes from your interest areas
        </div>
        <div style={{ display:"flex", gap:20, flexWrap:"wrap" }}>
          {planCols.map(c=>(
            <div key={c}>
              <div style={{ fontSize:11, fontWeight:700, color:TC[COLS[c].theme], marginBottom:3 }}>
                Col {c} – {COLS[c].name}
              </div>
              {COLS[c].majors.slice(0,4).map(m=>(
                <div key={m} style={{ fontSize:12, color:P.muted }}>• {m}</div>
              ))}
            </div>
          ))}
        </div>
      </div>
      <div style={{ display:"flex", flexDirection:"column", gap:12 }}>
        {schools.map((row,i)=>(
          <div key={i} style={{ display:"grid", gridTemplateColumns:"1fr 1fr 1fr", gap:10,
            padding:"14px 16px", background:P.off, border:`1px solid ${P.border}`, borderRadius:10 }}>
            {[["School","school","Name of institution"],
              ["Programme Offered","programme","e.g. B.Sc. Psychology"],
              ["Source of Information","source","e.g. College website"]].map(([lbl,k,ph])=>(
              <div key={k}>
                <div style={{ ...fs.label, fontSize:10, marginBottom:5 }}>{lbl} {i+1}</div>
                <input value={row[k]} placeholder={ph} style={INP}
                  onFocus={e=>e.target.style.borderColor=P.gold}
                  onBlur={e=>e.target.style.borderColor=P.border}
                  onChange={e=>update(i,k,e.target.value)} />
              </div>
            ))}
          </div>
        ))}
      </div>
    </Card>
  );
}

function GatherInfoCard() {
  const methods=[
    {icon:"🏫",title:"Classes",desc:"Schools and community education programmes publish booklets or catalogues listing their courses. Ask your instructor or counsellor for listings in your areas of interest."},
    {icon:"🙋",title:"Volunteer & Extracurricular Activities",desc:"Schools, community centres, and libraries post lists of volunteer activities. Hospitals, churches, and synagogues are also good resources."},
    {icon:"🗣️",title:"Informational Interviews",desc:"Talk to people about their careers. Neighbours, teachers, and relatives are all good candidates. You want to learn about a career — not interview for a job."},
    {icon:"👀",title:"Job Shadowing",desc:"Following and observing someone as they perform daily tasks is an exciting way to learn about a job. Your counsellor can help you arrange this."},
    {icon:"💼",title:"Internships",desc:"Internships allow people to learn about occupations through actual work experience. Speak to your instructor or counsellor about available internships."},
  ];
  return (
    <Card extraStyle={{ marginBottom:24 }}>
      <SectionHead title="How to Gather Information"
        sub="Five methods described in the manual (pages 13–14)" accent />
      <div style={{ display:"grid", gridTemplateColumns:"repeat(2,1fr)", gap:12 }}>
        {methods.map(m=>(
          <div key={m.title} style={{ padding:"14px 16px", background:P.off,
            border:`1px solid ${P.border}`, borderRadius:10 }}>
            <div style={{ display:"flex", alignItems:"center", gap:8, marginBottom:8 }}>
              <span style={{ fontSize:20 }}>{m.icon}</span>
              <span style={{ fontSize:14, fontWeight:700, color:P.navy }}>{m.title}</span>
            </div>
            <p style={{ fontSize:12.5, color:P.muted, lineHeight:1.65 }}>{m.desc}</p>
          </div>
        ))}
      </div>
    </Card>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
//  PRINT REPORT
//
//  THE FIX: This component renders via React's createPortal() into document.body.
//  That means #print-root is appended as a DIRECT CHILD of <body> — a SIBLING of
//  #app-root, not a descendant.
//
//  DOM structure during print:
//    <body>
//      <div id="app-root">   ← display:none via @media print
//      <div id="print-root"> ← display:block via @media print  ✓ NOT a child of app-root
//
//  CSS display:none does NOT cascade to siblings — only to descendants. So hiding
//  #app-root has zero effect on #print-root, and the full report prints correctly.
//
//  CONTENT: All three sections of the assessment:
//    1. Cover page — letterhead, candidate, Holland Code, domain score bars
//    2. Section A — YOUR INTERESTS column scores grid (A–N)
//    3. Section B — Domain scores table (RIASEC) + normalised bar chart
//    4. Section C — All 14 interest profiles (description, majors, occupations, activities)
//    5. Section D — Career planning notes (from localStorage), school research table
//    6. Disclaimer
// ─────────────────────────────────────────────────────────────────────────────
function PrintReport({ user, col, dom, t3, hCode, learn }) {
  const ALL_COLS = ["A","B","C","D","E","F","G","H","I","J","K","L","M","N"];
  const date = new Date().toLocaleDateString("en-IN",{day:"2-digit",month:"long",year:"numeric"});

  // Read school data from localStorage
  let schools = [{school:"",programme:"",source:""},{school:"",programme:"",source:""},{school:"",programme:"",source:""}];
  try{
    const s=JSON.parse(localStorage.getItem(SCHOOL_SK));
    if(s&&s.length===3) schools=s;
  }catch{}

  // Read planning notes from localStorage
  const planNotes = {};
  ALL_COLS.forEach(c=>{
    try{ planNotes[c]=JSON.parse(localStorage.getItem(`sie_plan_${c}`))||{activities:"",majors:"",occupations:""}; }
    catch{ planNotes[c]={activities:"",majors:"",occupations:""}; }
  });

  const yesCols   = Object.entries(learn||{}).filter(([,v])=>v==="yes").map(([c])=>c);
  const maybeCols = Object.entries(learn||{}).filter(([,v])=>v==="maybe").map(([c])=>c);

  // ── Inline styles (all inline — no className dependencies in print context) ──
  const S = {
    page:   { fontFamily:"Arial, 'Source Sans 3', sans-serif", fontSize:10,
              color:"#1C1A14", background:"#fff", padding:"24px 28px", maxWidth:800, margin:"0 auto" },
    serif:  { fontFamily:"Georgia, 'Playfair Display', serif", color:"#1D3557" },
    h1:     { fontFamily:"Georgia, 'Playfair Display', serif", color:"#1D3557",
              fontSize:20, fontWeight:"bold", marginBottom:3 },
    h2:     { fontFamily:"Georgia, 'Playfair Display', serif", color:"#1D3557",
              fontSize:14, fontWeight:"bold", marginBottom:6,
              paddingBottom:4, borderBottom:"1px solid #D8D0C0" },
    h3:     { fontFamily:"Georgia, 'Playfair Display', serif", color:"#1D3557",
              fontSize:12, fontWeight:"bold", marginBottom:4 },
    tbl:    { width:"100%", borderCollapse:"collapse", marginTop:6, marginBottom:12 },
    TH:     { padding:"5px 8px", background:"#1D3557", color:"#fff",
              fontSize:9, fontWeight:"bold", textAlign:"left", border:"1px solid #D8D0C0" },
    TD:     { padding:"5px 8px", border:"1px solid #D8D0C0", fontSize:10, verticalAlign:"top" },
    div:    { marginBottom:14 },
    pb:     { pageBreakBefore:"always" },
    avoid:  { pageBreakInside:"avoid" },
    subtle: { fontSize:9, color:"#7A6E5C" },
    badge:  (color) => ({ display:"inline-block", padding:"1px 6px", borderRadius:3,
              background:color+"22", color:color, fontSize:9,
              fontWeight:"bold", border:`1px solid ${color}44` }),
  };

  const content = (
    <div id="print-root" style={S.page}>

      {/* ══ PAGE 1: COVER ══════════════════════════════════════════════════ */}
      {/* Letterhead */}
      <div style={{ textAlign:"center", borderBottom:"2px solid #A07830",
        paddingBottom:12, marginBottom:14 }}>
        <div style={{ ...S.h1, fontSize:22 }}>Strong Interest Explorer</div>
        <div style={{ ...S.subtle, fontSize:10 }}>
          Sacred Heart College (Autonomous), Kochi · Post Graduate Department of Psychology
        </div>
      </div>

      {/* Candidate + Holland Code */}
      <div style={{ display:"flex", justifyContent:"space-between",
        marginBottom:14, flexWrap:"wrap", gap:10, ...S.avoid }}>
        <div>
          <div style={{ ...S.serif, fontSize:18, fontWeight:"bold", marginBottom:3 }}>{user?.name}</div>
          <div style={S.subtle}>Age: {user?.age} · Gender: {user?.gender} · Date: {date}</div>
        </div>
        <div style={{ textAlign:"right" }}>
          <div style={{ ...S.subtle, textTransform:"uppercase", letterSpacing:".08em", marginBottom:3 }}>
            Holland Code
          </div>
          <div style={{ ...S.serif, fontSize:30, fontWeight:"bold",
            color:"#A07830", letterSpacing:6 }}>{hCode}</div>
          <div style={S.subtle}>Top interest themes: {t3.join(" · ")}</div>
        </div>
      </div>

      {/* Domain score bars (visual summary) */}
      <div style={{ ...S.avoid, marginBottom:16 }}>
        <div style={S.h2}>RIASEC Domain Scores — At a Glance</div>
        {Object.entries(DOMAINS)
          .sort((a,b)=>(dom[b[0]]||0)-(dom[a[0]]||0))
          .map(([d,{max,sub}],i)=>{
            const s=dom[d]||0;
            const pct=Math.round((s/max)*100);
            const color=TC[d];
            const isTop=t3.includes(d);
            return (
              <div key={d} style={{ display:"flex", alignItems:"center", gap:8,
                marginBottom:5, padding:"4px 0",
                borderBottom:"1px solid #E2D9CC" }}>
                <div style={{ width:160, fontSize:10, fontWeight:isTop?"bold":"normal",
                  color:"#1C1A14", flexShrink:0 }}>
                  {d}
                  {isTop && <span style={{ ...S.badge(color), marginLeft:5 }}>
                    Top {t3.indexOf(d)+1}
                  </span>}
                </div>
                <div style={{ flex:1, height:10, background:"#E2D9CC", borderRadius:3 }}>
                  <div style={{ height:"100%", width:`${pct}%`,
                    background:color, borderRadius:3 }} />
                </div>
                <div style={{ width:60, textAlign:"right", fontSize:10,
                  fontWeight:"bold", color }}>
                  {s}/{max} ({pct}%)
                </div>
              </div>
            );
          })}
      </div>

      {/* ══ PAGE 2: SECTION A — YOUR INTERESTS GRID ════════════════════════ */}
      <div style={S.pb}>
        <div style={S.h2}>SECTION A — YOUR INTERESTS: Column Scores (A – N)</div>
        <div style={{ ...S.subtle, marginBottom:8 }}>
          Each column measures a specific interest sub-scale. Higher scores indicate stronger interest in that area.
          Scores of 7–10 suggest high interest; 0–3 suggest low or unexplored interest.
        </div>
        {/* Domain spanning header */}
        <table style={{ ...S.tbl, marginBottom:2 }}>
          <thead>
            <tr>
              {Object.entries(DOMAINS).map(([d,{cols,sub}])=>(
                <th key={d}
                  colSpan={cols.length}
                  style={{ ...S.TH, background:TC[d], textAlign:"center",
                    padding:"5px 4px", fontSize:9 }}>
                  {d} ({sub})
                </th>
              ))}
            </tr>
            <tr>
              {ALL_COLS.map(c=>(
                <th key={c} style={{ ...S.TH,
                  background:TC[COLS[c].theme]+"33",
                  color:TC[COLS[c].theme], textAlign:"center",
                  padding:"4px 2px", fontSize:10 }}>
                  {c}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            <tr>
              {ALL_COLS.map(c=>(
                <td key={c} style={{ ...S.TD, textAlign:"center",
                  fontWeight:"bold", fontSize:16,
                  color:TC[COLS[c].theme],
                  background:TC[COLS[c].theme]+"15" }}>
                  {col[c]||0}
                </td>
              ))}
            </tr>
            <tr>
              {ALL_COLS.map(c=>(
                <td key={c} style={{ ...S.TD, fontSize:8, textAlign:"center",
                  color:"#7A6E5C", lineHeight:1.25 }}>
                  {COLS[c].name.split(" ").slice(0,2).join(" ")}
                </td>
              ))}
            </tr>
          </tbody>
        </table>

        {/* Domain totals table */}
        <div style={{ marginTop:12, ...S.avoid }}>
          <div style={{ ...S.h3 }}>Domain Totals</div>
          <table style={S.tbl}>
            <thead>
              <tr>
                {["Domain","Theme","Sub-Scales Included","Score","Max","% of Max","Rank"].map(h=>(
                  <th key={h} style={S.TH}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {Object.entries(DOMAINS)
                .sort((a,b)=>(dom[b[0]]||0)-(dom[a[0]]||0))
                .map(([d,{cols,sub,max}],i)=>(
                  <tr key={d} style={{ background:i%2===0?"#F4EFE6":"#fff" }}>
                    <td style={{ ...S.TD, fontWeight:"bold", color:TC[d] }}>{d}</td>
                    <td style={S.TD}>{sub}</td>
                    <td style={S.TD}>{cols.join(", ")}</td>
                    <td style={{ ...S.TD, fontWeight:"bold", color:TC[d], textAlign:"center" }}>
                      {dom[d]||0}
                    </td>
                    <td style={{ ...S.TD, color:"#7A6E5C", textAlign:"center" }}>{max}</td>
                    <td style={{ ...S.TD, textAlign:"center" }}>
                      {Math.round(((dom[d]||0)/max)*100)}%
                    </td>
                    <td style={S.TD}>
                      {t3.includes(d) && (
                        <span style={{ fontSize:9, fontWeight:"bold", color:"#A07830",
                          textTransform:"uppercase" }}>
                          Top {t3.indexOf(d)+1}
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* ══ PAGE 3: SECTION B — ALL INTEREST PROFILES ══════════════════════ */}
      <div style={S.pb}>
        <div style={S.h2}>
          SECTION B — INTEREST PROFILES: All 14 Sub-Scales
        </div>
        <div style={{ ...S.subtle, marginBottom:10 }}>
          Columns are listed in order of your scores (highest first). For each area, review the
          Interests description and circle College Majors and Occupations that appeal to you.
        </div>
        {/* Sort columns by score descending */}
        {Object.keys(COLS)
          .sort((a,b)=>(col[b]||0)-(col[a]||0))
          .map((c,idx)=>{
            const meta=COLS[c], color=TC[meta.theme], s=col[c]||0;
            const lv=learn?.[c];
            return (
              <div key={c} style={{ ...S.avoid, marginBottom:10, padding:"8px 10px",
                border:`1px solid ${color}44`, borderLeft:`3px solid ${color}`,
                borderRadius:3, background: s>=7?"#fafafa":"#fff" }}>
                <div style={{ display:"flex", justifyContent:"space-between",
                  alignItems:"flex-start", marginBottom:5 }}>
                  <div style={{ ...S.h3, marginBottom:0 }}>
                    <span style={{ ...S.badge(color), marginRight:6 }}>Col {c}</span>
                    {meta.name}
                    <span style={{ fontSize:9, color:"#7A6E5C",
                      fontWeight:"normal", marginLeft:8 }}>({meta.theme})</span>
                  </div>
                  <div style={{ display:"flex", alignItems:"center", gap:8, flexShrink:0 }}>
                    <div style={{ display:"flex", gap:1 }}>
                      {Array.from({length:10},(_,i)=>(
                        <div key={i} style={{ width:8, height:8, borderRadius:1,
                          background:i<s?color:"#E2D9CC" }} />
                      ))}
                    </div>
                    <span style={{ fontSize:12, fontWeight:"bold", color }}>
                      {s}/10
                    </span>
                    {lv && (
                      <span style={{ fontSize:9, fontWeight:"bold",
                        color:lv==="yes"?"#1B7050":lv==="maybe"?"#A07830":"#9E3B1A",
                        textTransform:"uppercase" }}>
                        {lv==="yes"?"✓ YES":lv==="maybe"?"~ MAYBE":"✕ NO"}
                      </span>
                    )}
                  </div>
                </div>
                <p style={{ fontSize:9.5, color:"#4a4848", lineHeight:1.55, marginBottom:6 }}>
                  {meta.interests}
                </p>
                <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr 1fr", gap:8 }}>
                  {[
                    ["College Majors & Programmes", meta.majors.slice(0,6)],
                    ["Occupations",                 meta.occupations.slice(0,6)],
                    ["Activities",                  meta.activities],
                  ].map(([title,items])=>(
                    <div key={title}>
                      <div style={{ fontSize:8, fontWeight:"bold", color,
                        textTransform:"uppercase", letterSpacing:".05em", marginBottom:3 }}>
                        {title}
                      </div>
                      {items.map(it=>(
                        <div key={it} style={{ fontSize:9, color:"#1C1A14",
                          padding:"1px 0", borderBottom:"1px solid #E2D9CC" }}>
                          • {it}
                        </div>
                      ))}
                    </div>
                  ))}
                </div>
                {/* Do you want to learn more? response */}
                <div style={{ marginTop:5, fontSize:9, color:"#7A6E5C", fontStyle:"italic" }}>
                  Do you want to learn more about this area?{" "}
                  <span style={{ fontWeight:"bold", fontStyle:"normal",
                    color:lv==="yes"?"#1B7050":lv==="maybe"?"#A07830":lv==="no"?"#9E3B1A":"#7A6E5C" }}>
                    {lv ? lv.toUpperCase() : "(not answered)"}
                  </span>
                </div>
              </div>
            );
          })}
      </div>

      {/* ══ PAGE 4: SECTION C — CAREER CHOICES & NEXT STEPS ═══════════════ */}
      <div style={S.pb}>
        <div style={S.h2}>SECTION C — CAREER CHOICES &amp; NEXT STEPS</div>

        {/* Interest areas flagged YES/MAYBE */}
        {(yesCols.length > 0 || maybeCols.length > 0) && (
          <div style={{ ...S.avoid, marginBottom:12, padding:"8px 10px",
            background:"#F4EFE6", border:"1px solid #D8D0C0", borderRadius:4 }}>
            <div style={{ ...S.h3 }}>Areas You Flagged for Further Exploration</div>
            {yesCols.length>0 && (
              <div style={{ fontSize:10, marginBottom:4 }}>
                <strong style={{ color:"#1B7050" }}>YES — definitely explore:</strong>{" "}
                {yesCols.map(c=>`Col ${c} (${COLS[c].name})`).join(", ")}
              </div>
            )}
            {maybeCols.length>0 && (
              <div style={{ fontSize:10 }}>
                <strong style={{ color:"#A07830" }}>MAYBE — consider exploring:</strong>{" "}
                {maybeCols.map(c=>`Col ${c} (${COLS[c].name})`).join(", ")}
              </div>
            )}
          </div>
        )}

        {/* Planning notes for top 3 domains */}
        <div style={{ ...S.h3, marginBottom:6 }}>Planning Worksheets — Top 3 Interest Areas</div>
        {t3.map((d,i)=>{
          const topCol=DOMAINS[d].cols.reduce(
            (b,c)=>(col[c]||0)>(col[b]||0)?c:b, DOMAINS[d].cols[0]
          );
          const notes=planNotes[topCol]||{activities:"",majors:"",occupations:""};
          const color=TC[d];
          return (
            <div key={d} style={{ ...S.avoid, marginBottom:8, padding:"8px 10px",
              border:`1px solid ${color}44`, borderLeft:`3px solid ${color}`,
              borderRadius:3 }}>
              <div style={{ ...S.h3, color, marginBottom:4 }}>
                #{i+1} {d} — Column {topCol}: {COLS[topCol].name} (Score: {col[topCol]||0}/10)
              </div>
              <table style={{ ...S.tbl, marginBottom:0 }}>
                <tbody>
                  {[
                    ["Activities I want to try", notes.activities],
                    ["College major / technical programme to research", notes.majors],
                    ["Occupation(s) to explore", notes.occupations],
                  ].map(([lbl,val])=>(
                    <tr key={lbl}>
                      <td style={{ ...S.TD, width:"40%", fontWeight:"bold",
                        background:"#f5f1eb", fontSize:9 }}>{lbl}</td>
                      <td style={{ ...S.TD, fontSize:10,
                        color:val?P.text:"#aaa", fontStyle:val?"normal":"italic" }}>
                        {val||"(not filled in)"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          );
        })}

        {/* School research table */}
        <div style={{ ...S.avoid, marginTop:12 }}>
          <div style={S.h2}>School Research (page 14 of the manual)</div>
          <div style={{ ...S.subtle, marginBottom:6 }}>
            If no programme specifically matches your interest (e.g. physical therapy), look for
            the broader interest area (e.g. Health and Science).
          </div>
          <table style={S.tbl}>
            <thead>
              <tr>
                {["School / Institution","Programme Offered","Source of Information"].map(h=>(
                  <th key={h} style={S.TH}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {schools.map((r,i)=>(
                <tr key={i} style={{ background:i%2===0?"#F4EFE6":"#fff" }}>
                  <td style={S.TD}>{r.school    || "—"}</td>
                  <td style={S.TD}>{r.programme || "—"}</td>
                  <td style={S.TD}>{r.source    || "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Next steps methods */}
        <div style={{ ...S.avoid, marginTop:12 }}>
          <div style={S.h3}>How to Gather Information (pages 13–14)</div>
          <table style={S.tbl}>
            <tbody>
              {[
                ["Classes","Schools and community education programmes publish catalogues listing their courses."],
                ["Volunteer / Extracurricular Activities","Schools, community centres, and libraries post lists of activities. Hospitals and churches are also good resources."],
                ["Informational Interviews","Talk to people about their careers. Neighbours, teachers, and relatives are good candidates."],
                ["Job Shadowing","Follow and observe someone performing their daily tasks to learn about a job first-hand."],
                ["Internships","Learn about occupations through actual work experience. Ask your instructor about available internships."],
              ].map(([t,d])=>(
                <tr key={t} style={{ borderBottom:"1px solid #E2D9CC" }}>
                  <td style={{ ...S.TD, fontWeight:"bold", width:"22%",
                    background:"#f5f1eb", fontSize:9 }}>{t}</td>
                  <td style={{ ...S.TD, fontSize:9 }}>{d}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* ── Disclaimer ── */}
      <div style={{ fontSize:9, color:"#7A6E5C", borderTop:"1px solid #D8D0C0",
        paddingTop:8, lineHeight:1.6, marginTop:8 }}>
        <strong>Note:</strong> This is an exploratory tool, not a diagnostic instrument.
        Results reflect current interests which may change with experience.
        A high score means you <em>like</em> the area — not that you should necessarily pursue it.
        Please discuss these results with a faculty counsellor for comprehensive career guidance.
        Administered by the Post Graduate Department of Psychology,
        Sacred Heart College (Autonomous), Kochi.
      </div>
    </div>
  );

  // Use createPortal to mount #print-root as a sibling of #app-root in document.body
  return createPortal(content, document.body);
}

// ─── ADMIN LOGIN ──────────────────────────────────────────────────────────────
function AdminLogin({ onLogin, onBack }) {
  const [u, setU]     = useState("");
  const [pw, setPw]   = useState("");
  const [err, setErr] = useState("");

  const attempt = () => {
    if (u === ADMIN_USER && pw === ADMIN_PASS) { onLogin(); }
    else { setErr("Incorrect username or password."); setPw(""); }
  };

  return (
    <div style={{ minHeight:"100vh", background:P.cream,
      display:"flex", alignItems:"center", justifyContent:"center" }}>
      <div style={{ background:P.paper, border:`1px solid ${P.border}`, borderRadius:16,
        padding:40, width:360, boxShadow:"0 8px 40px rgba(29,53,87,.14)" }}>
        <div style={{ textAlign:"center", marginBottom:28 }}>
          <div style={{ fontSize:36, marginBottom:10 }}>🔒</div>
          <h2 style={{ ...fs.heading, fontSize:24, fontWeight:700, marginBottom:4 }}>Admin Login</h2>
          <p style={{ fontSize:13, color:P.muted }}>Department of Psychology — Dashboard</p>
        </div>
        <div style={{ display:"flex", flexDirection:"column", gap:14 }}>
          <div>
            <label style={{ ...fs.label, display:"block", marginBottom:5 }}>Username</label>
            <input type="text" value={u} placeholder="Username" style={INP}
              onChange={e=>setU(e.target.value)}
              onKeyDown={e=>e.key==="Enter"&&attempt()} />
          </div>
          <div>
            <label style={{ ...fs.label, display:"block", marginBottom:5 }}>Password</label>
            <input type="password" value={pw} placeholder="Password" style={INP}
              onChange={e=>setPw(e.target.value)}
              onKeyDown={e=>e.key==="Enter"&&attempt()} />
          </div>
          {err && (
            <div style={{ fontSize:12, color:P.red, textAlign:"center",
              padding:"8px", background:`${P.red}10`, borderRadius:6 }}>{err}</div>
          )}
          <Btn variant="primary" onClick={attempt}
            extraStyle={{ width:"100%", justifyContent:"center" }}>
            Sign In →
          </Btn>
          <button onClick={onBack} style={{ background:"none", border:"none",
            fontSize:13, color:P.muted, cursor:"pointer", textAlign:"center" }}>
            ← Back to Assessment
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── ADMIN DASHBOARD ──────────────────────────────────────────────────────────
function AdminDashboard({ onLogout }) {
  const [data, setData]         = useState([]);
  const [loading, setLoading]   = useState(true);
  const [fetchErr, setFetchErr] = useState("");
  const [search, setSearch]     = useState("");
  const [sortKey, setSortKey]   = useState("Timestamp");
  const [sortDir, setSortDir]   = useState("desc");
  const [selected, setSelected] = useState(null);

  // GET request — fetch all rows from the Google Sheet via doGet
  useEffect(()=>{
    (async()=>{
      setLoading(true);
      setFetchErr("");
      try{
        const res  = await fetch(`${GAS_URL}?action=getAll`);
        const json = await res.json();
        if (Array.isArray(json.data)) {
          setData(json.data);
        } else {
          setFetchErr(
            "The server returned data in an unexpected format. " +
            "Ensure your doGet function returns { data: [...] }."
          );
        }
      }catch(err){
        setFetchErr(
          "Could not reach Google Sheets. " +
          "Check your GAS_URL, ensure the script is deployed as a Web App with access set to 'Anyone', " +
          "and that the doGet function is present."
        );
      }
      setLoading(false);
    })();
  },[]);

  const ALL_COL_KEYS = ["A","B","C","D","E","F","G","H","I","J","K","L","M","N"];
  const DOM_KEYS     = ["Investigative","Artistic","Social","Enterprising","Conventional","Realistic"];

  const filtered = data
    .filter(r => !search ||
      [r.Name,r.Gender,r.HollandCode,r.Top1,r.Top2,r.Top3]
        .join(" ").toLowerCase().includes(search.toLowerCase()))
    .sort((a,b)=>{
      const va=a[sortKey]||"", vb=b[sortKey]||"";
      const n=Number(va), m=Number(vb);
      if(!isNaN(n)&&!isNaN(m)) return sortDir==="asc"?n-m:m-n;
      return sortDir==="asc"
        ? String(va).localeCompare(String(vb))
        : String(vb).localeCompare(String(va));
    });

  const sort = k => {
    if(sortKey===k) setSortDir(d=>d==="asc"?"desc":"asc");
    else { setSortKey(k); setSortDir("desc"); }
  };

  const genderMap   = data.reduce((a,r)=>{ a[r.Gender]=(a[r.Gender]||0)+1; return a; },{});
  const domainCount = data.reduce((a,r)=>{ if(r.Top1) a[r.Top1]=(a[r.Top1]||0)+1; return a; },{});
  const topDomain   = Object.entries(domainCount).sort((a,b)=>b[1]-a[1])[0];
  const lastDate    = data.length
    ? [...data].sort((a,b)=>new Date(b.Timestamp)-new Date(a.Timestamp))[0]?.Timestamp
    : null;

  const exportCSV = () => {
    if(!data.length) return;
    const keys = Object.keys(data[0]);
    const rows = [
      keys.join(","),
      ...data.map(r=>keys.map(k=>`"${(r[k]||"").toString().replace(/"/g,'""')}"`).join(",")),
    ];
    const blob=new Blob([rows.join("\n")],{type:"text/csv"});
    const url=URL.createObjectURL(blob);
    const a=document.createElement("a");
    a.href=url;
    a.download=`SIE_Responses_${new Date().toISOString().slice(0,10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const thS = k => ({
    padding:"10px 12px", textAlign:"left", fontSize:11, fontWeight:700,
    textTransform:"uppercase", letterSpacing:".07em", color:P.muted,
    borderBottom:`2px solid ${P.border}`, cursor:"pointer", whiteSpace:"nowrap",
    background:sortKey===k?`${P.gold}18`:"transparent", userSelect:"none",
  });
  const tdS = {
    padding:"9px 12px", fontSize:13, color:P.text,
    borderBottom:`1px solid ${P.border}55`, whiteSpace:"nowrap",
  };

  return (
    <div style={{ minHeight:"100vh", background:P.cream }}>
      {/* Header */}
      <div style={{ background:`linear-gradient(135deg,${P.navy},#1a3a6b)`,
        padding:"14px 28px", display:"flex", alignItems:"center", gap:16 }}>
        <div style={{ ...fs.heading, fontSize:18, fontWeight:700, color:P.white }}>
          🔒 Admin Dashboard
        </div>
        <div style={{ fontSize:12, color:"rgba(255,255,255,.6)" }}>
          Strong Interest Explorer — Response Data
        </div>
        <div style={{ marginLeft:"auto", display:"flex", gap:10, alignItems:"center" }}>
          <button onClick={exportCSV} style={{ padding:"7px 16px", borderRadius:7,
            border:"1px solid rgba(255,255,255,.35)", background:"rgba(255,255,255,.1)",
            color:P.white, fontSize:12, fontWeight:600, cursor:"pointer",
            fontFamily:"'Source Sans 3',sans-serif" }}>
            ⬇ Export CSV
          </button>
          <button onClick={onLogout} style={{ padding:"7px 16px", borderRadius:7,
            border:"1px solid rgba(255,255,255,.25)", background:"rgba(255,255,255,.08)",
            color:"rgba(255,255,255,.8)", fontSize:12, fontWeight:600, cursor:"pointer",
            fontFamily:"'Source Sans 3',sans-serif" }}>
            Sign Out
          </button>
        </div>
      </div>

      <div style={{ maxWidth:1300, margin:"0 auto", padding:"28px 24px 64px" }}>
        {/* Summary cards */}
        <div style={{ display:"grid", gridTemplateColumns:"repeat(4,1fr)", gap:14, marginBottom:24 }}>
          {[
            { label:"Total Responses", value:data.length, icon:"📝", color:P.navy },
            { label:"Most Common Top Interest",
              value:topDomain?`${topDomain[0]} (${topDomain[1]})`:"-",
              icon:"🏆", color:P.gold },
            { label:"Gender Split",
              value:Object.entries(genderMap).map(([g,n])=>`${g}: ${n}`).join(" · ")||"—",
              icon:"👥", color:TC.Social },
            { label:"Last Submission",
              value:lastDate?lastDate.toString().slice(0,10):"—",
              icon:"🕐", color:TC.Conventional },
          ].map(({label,value,icon,color})=>(
            <div key={label} style={{ background:P.paper, border:`1px solid ${P.border}`,
              borderRadius:12, padding:"16px 18px" }}>
              <div style={{ display:"flex", alignItems:"center", gap:8, marginBottom:8 }}>
                <span style={{ fontSize:18 }}>{icon}</span>
                <span style={{ fontSize:11, fontWeight:600, color:P.muted,
                  textTransform:"uppercase", letterSpacing:".06em" }}>{label}</span>
              </div>
              <div style={{ fontSize:15, fontWeight:700, color }}>{value||"—"}</div>
            </div>
          ))}
        </div>

        {/* Loading */}
        {loading && (
          <div style={{ display:"flex", alignItems:"center", gap:14, padding:"40px 0",
            justifyContent:"center" }}>
            <Spinner />
            <span style={{ color:P.muted, fontSize:14 }}>
              Loading responses from Google Sheets…
            </span>
          </div>
        )}

        {/* Error */}
        {!loading && fetchErr && (
          <div style={{ padding:"16px 20px", background:`${P.red}10`,
            border:`1px solid ${P.red}40`, borderRadius:10, fontSize:13,
            color:P.red, marginBottom:20, lineHeight:1.6 }}>
            ⚠️ {fetchErr}
          </div>
        )}

        {/* Data table */}
        {!loading && !fetchErr && data.length > 0 && (
          <>
            <div style={{ display:"flex", gap:12, alignItems:"center",
              marginBottom:16, flexWrap:"wrap" }}>
              <input value={search} onChange={e=>setSearch(e.target.value)}
                placeholder="Search by name, gender, Holland code…"
                style={{ ...INP, maxWidth:360 }}
                onFocus={e=>e.target.style.borderColor=P.gold}
                onBlur={e=>e.target.style.borderColor=P.border} />
              <span style={{ fontSize:13, color:P.muted }}>
                {filtered.length} of {data.length} records
              </span>
            </div>

            <Card extraStyle={{ padding:0, overflow:"hidden", marginBottom:24 }}>
              <div style={{ overflowX:"auto" }}>
                <table style={{ width:"100%", borderCollapse:"collapse", minWidth:1100 }}>
                  <thead>
                    <tr style={{ background:P.off }}>
                      {[
                        "Timestamp","Name","Age","Gender",
                        "HollandCode","Top1","Top2","Top3",
                        ...ALL_COL_KEYS,
                        ...DOM_KEYS,
                      ].map(k=>(
                        <th key={k} style={thS(k)} onClick={()=>sort(k)}>
                          {k}{sortKey===k?(sortDir==="asc"?" ↑":" ↓"):""}
                        </th>
                      ))}
                      <th style={thS("")}>Detail</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filtered.map((row,i)=>(
                      <tr key={i}
                        style={{ background:i%2===0?P.paper:P.off }}
                        onMouseEnter={e=>e.currentTarget.style.background=`${P.gold}10`}
                        onMouseLeave={e=>e.currentTarget.style.background=i%2===0?P.paper:P.off}>
                        {[
                          "Timestamp","Name","Age","Gender",
                          "HollandCode","Top1","Top2","Top3",
                          ...ALL_COL_KEYS,
                          ...DOM_KEYS,
                        ].map(k=>(
                          <td key={k} style={{
                            ...tdS,
                            ...(ALL_COL_KEYS.includes(k)
                              ?{ color:TC[COLS[k]?.theme]||P.text, fontWeight:700, textAlign:"center" }
                              :{}),
                            ...(DOM_KEYS.includes(k)
                              ?{ color:TC[k]||P.text, fontWeight:700, textAlign:"center" }
                              :{}),
                          }}>
                            {k==="Timestamp"
                              ? (row[k]||"").toString().slice(0,16)
                              : row[k] ?? "—"}
                          </td>
                        ))}
                        <td style={tdS}>
                          <button onClick={()=>setSelected(row)}
                            style={{ fontSize:11, padding:"4px 10px", borderRadius:6,
                              border:`1px solid ${P.border}`, background:P.white,
                              cursor:"pointer", color:P.navy, fontWeight:600 }}>
                            View
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>
          </>
        )}

        {!loading && !fetchErr && data.length===0 && (
          <div style={{ textAlign:"center", padding:"56px 0", color:P.muted }}>
            <div style={{ fontSize:40, marginBottom:14 }}>📭</div>
            <div style={{ fontSize:16, fontWeight:600 }}>No responses yet.</div>
            <div style={{ fontSize:13, marginTop:6 }}>
              Responses will appear here once participants submit the assessment.
            </div>
          </div>
        )}
      </div>

      {/* Detail modal */}
      {selected && (
        <div style={{ position:"fixed", inset:0, background:"rgba(0,0,0,.52)",
          display:"flex", alignItems:"center", justifyContent:"center",
          zIndex:999, backdropFilter:"blur(4px)", padding:20 }}
          onClick={()=>setSelected(null)}>
          <div style={{ background:P.paper, borderRadius:16, padding:32,
            maxWidth:680, width:"100%", maxHeight:"85vh", overflowY:"auto",
            boxShadow:"0 20px 60px rgba(0,0,0,.3)" }}
            onClick={e=>e.stopPropagation()}>
            <div style={{ display:"flex", justifyContent:"space-between",
              alignItems:"center", marginBottom:20 }}>
              <div>
                <div style={{ ...fs.heading, fontSize:24, fontWeight:700 }}>{selected.Name}</div>
                <div style={{ fontSize:13, color:P.muted }}>
                  Age {selected.Age} · {selected.Gender} ·{" "}
                  {(selected.Timestamp||"").toString().slice(0,16)}
                </div>
              </div>
              <div style={{ textAlign:"center", marginRight:12 }}>
                <div style={{ ...fs.heading, fontSize:28, fontWeight:800,
                  color:P.gold, letterSpacing:4 }}>{selected.HollandCode}</div>
                <div style={{ fontSize:11, color:P.muted }}>Holland Code</div>
              </div>
              <button onClick={()=>setSelected(null)}
                style={{ background:"none", border:"none", fontSize:24,
                  cursor:"pointer", color:P.muted, lineHeight:1 }}>✕</button>
            </div>
            {/* Domain tiles */}
            <div style={{ display:"grid", gridTemplateColumns:"repeat(3,1fr)",
              gap:10, marginBottom:20 }}>
              {DOM_KEYS.map(d=>(
                <div key={d} style={{ padding:"10px 12px", background:`${TC[d]}10`,
                  border:`1px solid ${TC[d]}40`, borderRadius:10 }}>
                  <div style={{ fontSize:11, fontWeight:700, color:TC[d], marginBottom:2 }}>{d}</div>
                  <div style={{ fontSize:20, fontWeight:800, color:TC[d],
                    fontFamily:"'Playfair Display',serif" }}>{selected[d]||0}</div>
                  <div style={{ fontSize:10, color:P.muted }}>/ {DOMAINS[d].max}</div>
                </div>
              ))}
            </div>
            {/* Column scores */}
            <div style={{ display:"grid", gridTemplateColumns:"repeat(7,1fr)", gap:6 }}>
              {ALL_COL_KEYS.map(c=>(
                <div key={c} style={{ padding:"8px 6px", textAlign:"center",
                  background:`${TC[COLS[c].theme]}10`,
                  border:`1px solid ${TC[COLS[c].theme]}30`, borderRadius:8 }}>
                  <div style={{ fontSize:11, fontWeight:800, color:TC[COLS[c].theme] }}>{c}</div>
                  <div style={{ fontSize:16, fontWeight:800, color:TC[COLS[c].theme] }}>
                    {selected[c]||0}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ─── ROOT APP ─────────────────────────────────────────────────────────────────
export default function App() {
  const [step,       setStep]      = useState(0);
  const [user,       setUser]      = useState(null);
  const [resp,       setResp]      = useState({});
  const [scores,     setScores]    = useState(null);
  const [submitting, setSubmitting]= useState(false);
  const [showAdminLogin, setShowAdminLogin] = useState(false);
  const [adminAuthed,    setAdminAuthed]    = useState(false);

  const TOTAL_STEPS = 6;
  const qPage    = step - 2;
  const toggle   = id => setResp(r=>({...r,[id]:!r[id]}));
  const answered = Object.values(resp).filter(Boolean).length;
  const progress = Math.round((answered/140)*100);

  // ── POST to Google Sheets ──────────────────────────────────────────────────
  const handleSubmit = async () => {
    setSubmitting(true);
    const { col, dom } = calcScores(resp);
    const t3 = topThree(dom);

    // Payload keys MUST match Google Sheet headers exactly (case-sensitive)
    const payload = {
      Timestamp:     new Date().toISOString(),
      Name:          user.name,
      Age:           user.age,
      Gender:        user.gender,
      // 14 column scores
      A: col.A||0, B: col.B||0, C: col.C||0, D: col.D||0,
      E: col.E||0, F: col.F||0, G: col.G||0, H: col.H||0,
      I: col.I||0, J: col.J||0, K: col.K||0, L: col.L||0,
      M: col.M||0, N: col.N||0,
      // 6 domain scores
      Investigative: dom.Investigative||0,
      Artistic:      dom.Artistic||0,
      Social:        dom.Social||0,
      Enterprising:  dom.Enterprising||0,
      Conventional:  dom.Conventional||0,
      Realistic:     dom.Realistic||0,
      // Derived
      HollandCode: hollandCodeFor(dom),
      Top1: t3[0]||"",
      Top2: t3[1]||"",
      Top3: t3[2]||"",
    };

    try {
      // mode:"no-cors" is required for GAS cross-origin POSTs.
      // The response is opaque (unreadable) but the data IS written to the sheet.
      await fetch(GAS_URL, {
        method: "POST",
        mode:   "no-cors",
        body:   JSON.stringify(payload),
      });
    } catch (_) {
      // Never block the user — show results regardless of network outcome
    }

    setScores({ col, dom });
    setStep(5);
    setSubmitting(false);
    window.scrollTo({ top:0, behavior:"smooth" });
  };

  // ── Admin routing ──────────────────────────────────────────────────────────
  if (adminAuthed) {
    return (
      <AdminDashboard onLogout={()=>{ setAdminAuthed(false); setShowAdminLogin(false); }} />
    );
  }
  if (showAdminLogin) {
    return (
      <AdminLogin
        onLogin={()=>setAdminAuthed(true)}
        onBack={()=>setShowAdminLogin(false)}
      />
    );
  }

  const showProgress = step >= 2 && step <= 4;

  return (
    <div id="app-root" style={{ minHeight:"100vh", background:P.cream,
      fontFamily:"'Source Sans 3',sans-serif" }}>
      <style>{GSTYLE}</style>

      <Header
        step={step}
        totalSteps={TOTAL_STEPS}
        onAdminClick={()=>setShowAdminLogin(true)}
      />

      {showProgress && (
        <div style={{ background:P.paper, borderBottom:`1px solid ${P.border}`,
          padding:"8px 24px" }}>
          <div style={{ maxWidth:1200, margin:"0 auto",
            display:"flex", alignItems:"center", gap:16 }}>
            <div style={{ flex:1, height:5, background:P.border, borderRadius:99, overflow:"hidden" }}>
              <div style={{ height:"100%", width:`${progress}%`,
                background:`linear-gradient(90deg,${P.gold},${P.rust})`,
                borderRadius:99, transition:"width .4s" }} />
            </div>
            <span style={{ fontSize:12, color:P.gold, fontWeight:700, whiteSpace:"nowrap" }}>
              {progress}% · {answered}/140
            </span>
            {[1,2,3].map(pg=>(
              <button key={pg} onClick={()=>setStep(pg+1)}
                style={{ padding:"4px 12px", borderRadius:99,
                  border:`1px solid ${P.border}`,
                  background:step===pg+1?P.navy:P.white,
                  color:step===pg+1?P.white:P.muted,
                  fontSize:11, fontWeight:600, cursor:"pointer",
                  fontFamily:"'Source Sans 3',sans-serif" }}>
                Page {pg}
              </button>
            ))}
          </div>
        </div>
      )}

      {step===0 && <Welcome onNext={u=>{ setUser(u); setStep(1); }} />}
      {step===1 && <Instructions onNext={()=>setStep(2)} />}

      {step>=2 && step<=4 && (
        <div>
          <QuestionPage qPage={qPage} resp={resp} toggle={toggle} />
          <div style={{ maxWidth:1200, margin:"0 auto", padding:"0 20px 48px",
            display:"flex", justifyContent:"space-between", gap:12 }}>
            <Btn variant="outline"
              onClick={()=>setStep(s=>s-1)}
              extraStyle={{ visibility:step===2?"hidden":"visible" }}>
              ← Previous page
            </Btn>
            <span style={{ fontSize:13, color:P.muted, alignSelf:"center" }}>
              Page {qPage+1} of 3
            </span>
            {step<4
              ? <Btn variant="primary"
                  onClick={()=>{ setStep(s=>s+1); window.scrollTo({top:0,behavior:"smooth"}); }}>
                  Next page →
                </Btn>
              : <Btn variant="gold" onClick={handleSubmit}>
                  Submit &amp; View Results →
                </Btn>
            }
          </div>
        </div>
      )}

      {step===5 && scores && (
        <Results user={user} col={scores.col} dom={scores.dom} />
      )}

      {submitting && (
        <div style={{ position:"fixed", inset:0, background:"rgba(29,53,87,.65)",
          display:"flex", alignItems:"center", justifyContent:"center",
          zIndex:999, backdropFilter:"blur(4px)" }}>
          <div style={{ background:P.paper, borderRadius:16, padding:"40px 48px",
            textAlign:"center", boxShadow:"0 20px 60px rgba(0,0,0,.3)" }}>
            <div style={{ fontSize:36, marginBottom:12 }}>⏳</div>
            <h3 style={{ ...fs.heading, fontSize:22, fontWeight:700, marginBottom:8 }}>
              Calculating your profile…
            </h3>
            <p style={{ fontSize:14, color:P.muted }}>Please wait a moment</p>
          </div>
        </div>
      )}
    </div>
  );
}